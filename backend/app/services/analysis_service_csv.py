from pathlib import Path
from itertools import combinations
import math
import re
import pandas as pd
import javalang
from bson import ObjectId
from app.config import REPOSITORY_ROOT
from app.services.bug_prediction.service import predict_bug_predictions
from app.clustering.service import generate_kmeans_class_clusters
from database.mongodb import projects_collection
from models.analysis_model import AnalysisCreate, AnalysisSummary, ClassCouplingMetric, ClassMetric, PackageMetric
from app.services.analysis_service import save_analysis
from app.utils.utils import full_class_name

PACKAGE_RE = re.compile(r"^\s*package\s+([\w.]+)\s*;", re.MULTILINE)
IMPORT_RE = re.compile(r"^\s*import\s+(?:static\s+)?([\w.*]+)\s*;", re.MULTILINE)
TYPE_RE = re.compile(r"\b(?:class|interface|enum|record)\s+([A-Za-z_]\w*)")

JAVA_TYPE_DECLARATIONS = (
    javalang.tree.ClassDeclaration,
    javalang.tree.InterfaceDeclaration,
    javalang.tree.EnumDeclaration,
    javalang.tree.AnnotationDeclaration,
)
JAVA_CONDITION_NODES = (
    javalang.tree.IfStatement,
    javalang.tree.SwitchStatement,
    javalang.tree.TernaryExpression,
)
JAVA_LOOP_NODES = (
    javalang.tree.ForStatement,
    javalang.tree.WhileStatement,
    javalang.tree.DoStatement,
)
JAVA_EXCEPTION_NODES = (
    javalang.tree.CatchClause,
    javalang.tree.ThrowStatement,
)
IGNORED_REPOSITORY_PARTS = {".git", "target", "build", "bin", "out"}

async def run_analysis(data) -> str:
    if data.analysis_type == "design_smells":
        analysis = await build_design_smell_analysis(data.project_id, data.commit_hash)
    elif data.analysis_type == "bug_prediction":
        analysis = await build_bug_prediction_analysis(data.project_id, data.commit_hash)
    else:
        raise ValueError("Unsupported analysis type")

    return await save_analysis(analysis)


async def get_project_commit_history(project_id: str) -> dict:
    project = await projects_collection.find_one(
        {"_id": ObjectId(project_id)},
        {"commit_history": 1},
    )

    if not project:
        return {}

    return project.get("commit_history") or {}


def build_change_frequency_lookup(commit_history: dict) -> dict[str, int]:
    lookup: dict[str, int] = {}

    for commit in commit_history.get("commits", []):
        for changed_file in commit.get("files", []):
            class_name = changed_file.get("class_name")
            package_name = changed_file.get("package_name")

            if not class_name:
                continue

            simple_key = class_name
            full_key = f"{package_name}.{class_name}" if package_name else class_name

            # Store both keys because older imports only kept the simple class
            # name, while newer ones preserve the package qualified name.
            lookup[simple_key] = lookup.get(simple_key, 0) + 1
            lookup[full_key] = lookup.get(full_key, 0) + 1

    return lookup


def changed_class_key(changed_file: dict) -> str | None:
    class_name = changed_file.get("class_name")
    package_name = changed_file.get("package_name")

    if not class_name:
        return None

    return f"{package_name}.{class_name}" if package_name else class_name


def apply_co_change_metrics(
    classes: list[ClassMetric],
    commit_history: dict,
    minimum_coupling: int = 3,
) -> list[ClassCouplingMetric]:
    co_change_counts: dict[tuple[str, str], int] = {}
    strongest_coupling_by_class: dict[str, int] = {}

    for commit in commit_history.get("commits", []):
        # count a class only once per commit, even if multiple files map to it
        changed_classes = sorted({
            class_key
            for changed_file in commit.get("files", [])
            if (class_key := changed_class_key(changed_file))
        })

        for source_class, target_class in combinations(changed_classes, 2):
            pair = (source_class, target_class)
            co_change_counts[pair] = co_change_counts.get(pair, 0) + 1

    # store the strongest repeated co-change "partner"
    for (source_class, target_class), coupling in co_change_counts.items():
        strongest_coupling_by_class[source_class] = max(
            strongest_coupling_by_class.get(source_class, 0),
            coupling,
        )
        strongest_coupling_by_class[target_class] = max(
            strongest_coupling_by_class.get(target_class, 0),
            coupling,
        )

    for class_metric in classes:
        full_name = (
            f"{class_metric.package}.{class_metric.name}"
            if class_metric.package
            else class_metric.name
        )
        # older commit imports may only contain simple names, so keep that fallback
        class_metric.co_change_coupling = strongest_coupling_by_class.get(
            full_name,
            strongest_coupling_by_class.get(class_metric.name, 0),
        )

    return [
        ClassCouplingMetric(
            source_class=source_class,
            target_class=target_class,
            coupling=coupling,
        )
        for (source_class, target_class), coupling in sorted(
            co_change_counts.items(),
            key=lambda item: (-item[1], item[0][0], item[0][1]),
        )
        if coupling >= minimum_coupling
    ]


def percentile_value(values: list[int], ratio: float) -> float:
    sorted_values = sorted(value for value in values if value is not None)
    if not sorted_values:
        return 0

    index = min(len(sorted_values) - 1, math.floor(len(sorted_values) * ratio))
    return sorted_values[index]


def risk_level(risk_score: float) -> str:
    if risk_score >= 75:
        return "critical"
    if risk_score >= 50:
        return "high"
    if risk_score >= 25:
        return "medium"
    return "low"


def apply_class_risk_levels(classes: list[ClassMetric]) -> list[ClassMetric]:
    churn_values = [class_metric.churn for class_metric in classes]
    max_loc = max((class_metric.loc for class_metric in classes), default=0)
    max_co_change_coupling = max((class_metric.co_change_coupling for class_metric in classes), default=0)
    median_churn = percentile_value(churn_values, 0.5)
    high_churn = percentile_value(churn_values, 0.75)
    critical_churn = percentile_value(churn_values, 0.9)

    for class_metric in classes:
        complexity_score = (
            25 if class_metric.cyclomatic_complexity > 40
            else 17 if class_metric.cyclomatic_complexity > 20
            else 8 if class_metric.cyclomatic_complexity > 10
            else 0
        )
        loc_score = min(10, (class_metric.loc / max_loc) * 10) if max_loc > 0 else 0
        co_change_score = (
            min(7.5, (class_metric.co_change_coupling / max_co_change_coupling) * 7.5)
            if max_co_change_coupling > 0
            else 0
        )
        churn_score = (
            5 if class_metric.churn >= critical_churn and critical_churn > 0
            else 3 if class_metric.churn >= high_churn and high_churn > 0
            else 1 if class_metric.churn >= median_churn and median_churn > 0
            else 0
        )
        score = (
            (class_metric.bug_probability or 0) * 60
            + complexity_score
            + loc_score
            + co_change_score
            + churn_score
        )
        class_metric.risk_score = round(min(100, score), 1)
        class_metric.risk_level = risk_level(class_metric.risk_score)

    return classes


def apply_change_frequency(
    classes: list[ClassMetric],
    change_frequency_lookup: dict[str, int],
) -> list[ClassMetric]:
    for class_metric in classes:
        full_name = (
            f"{class_metric.package}.{class_metric.name}"
            if class_metric.package
            else class_metric.name
        )

        churn = change_frequency_lookup.get(
            full_name,
            change_frequency_lookup.get(class_metric.name, 0),
        )
        # churn is counted as frequency of class changes (number of imported
        # git commits in which this class appears)
        class_metric.churn = churn

    return classes


def infer_package_from_path(java_file: Path, repository_path: Path) -> str:
    relative_parts = java_file.relative_to(repository_path).parts[:-1]
    source_roots = (
        ("src", "main", "java"),
        ("src", "test", "java"),
        ("src",),
    )

    for root in source_roots:
        for index in range(len(relative_parts) - len(root) + 1):
            if relative_parts[index:index + len(root)] == root:
                # Handles the usual Maven/Gradle layout, but still leaves us a
                # fallback below for tutorial repos and non-standard examples.
                package_parts = relative_parts[index + len(root):]
                return ".".join(package_parts)

    return ".".join(part for part in relative_parts if part not in {"java", "main", "test"})


def strip_comments(source: str) -> str:
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.DOTALL)
    return re.sub(r"//.*", "", source)


def parse_java_source(source: str):
    try:
        return javalang.parse.parse(source)
    except (javalang.parser.JavaSyntaxError, javalang.tokenizer.LexerError, TypeError):
        return None


def is_ignored_java_file(java_file: Path) -> bool:
    return any(part in IGNORED_REPOSITORY_PARTS for part in java_file.parts)


def extract_type_declarations(tree) -> list:
    return [
        type_decl
        for type_decl in tree.types
        if isinstance(type_decl, JAVA_TYPE_DECLARATIONS)
    ]


def build_repository_class_index(repository_path: Path) -> dict:
    full_names: set[str] = set()

    for java_file in repository_path.rglob("*.java"):
        if is_ignored_java_file(java_file):
            continue

        try:
            source = java_file.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue

        clean_source = strip_comments(source)
        tree = parse_java_source(source)

        if tree:
            package_name = tree.package.name if tree.package else infer_package_from_path(java_file, repository_path)
            class_names = [type_decl.name for type_decl in extract_type_declarations(tree)]
        else:
            # Some real-world files do not parse cleanly with javalang. A regex
            # fallback is less precise, but it keeps the analysis from dropping
            # the whole file on syntax noise.
            package_match = PACKAGE_RE.search(clean_source)
            package_name = package_match.group(1) if package_match else infer_package_from_path(java_file, repository_path)
            class_names = TYPE_RE.findall(clean_source) or [java_file.stem]

        for class_name in class_names:
            qualified_name = full_class_name(package_name, class_name)
            full_names.add(qualified_name)

    return {
        "full_names": full_names,
    }


def resolve_static_imported_class(import_path: str, full_names: set[str]) -> str | None:
    parts = import_path.split(".")
    for end_index in range(len(parts) - 1, 0, -1):
        candidate = ".".join(parts[:end_index])
        if candidate in full_names:
            return candidate
    return None


def extract_project_imports(tree, class_index: dict) -> tuple[dict[str, str], list[str]]:
    explicit_imports: dict[str, str] = {}
    wildcard_packages: list[str] = []
    full_names = class_index["full_names"]

    for import_decl in tree.imports:
        import_path = import_decl.path

        if import_decl.wildcard:
            if import_decl.static:
                imported_class = resolve_static_imported_class(import_path, full_names)
                if imported_class:
                    explicit_imports[imported_class.rsplit(".", 1)[-1]] = imported_class
            elif any(class_name.startswith(f"{import_path}.") for class_name in full_names):
                wildcard_packages.append(import_path)
            continue

        if import_path in full_names:
            explicit_imports[import_path.rsplit(".", 1)[-1]] = import_path
            continue

        if import_decl.static:
            imported_class = resolve_static_imported_class(import_path, full_names)
            if imported_class:
                explicit_imports[imported_class.rsplit(".", 1)[-1]] = imported_class

    return explicit_imports, wildcard_packages


def reference_type_names(reference_type) -> set[str]:
    names = {reference_type.name}

    if reference_type.sub_type:
        sub_type = reference_type.sub_type
        qualified_parts = [reference_type.name]
        while sub_type:
            names.add(sub_type.name)
            qualified_parts.append(sub_type.name)
            names.add(".".join(qualified_parts))
            sub_type = sub_type.sub_type

    for argument in reference_type.arguments or []:
        argument_type = getattr(argument, "type", None)
        if isinstance(argument_type, javalang.tree.ReferenceType):
            names.update(reference_type_names(argument_type))

    return names


def extract_referenced_type_names(type_decl) -> set[str]:
    referenced_names: set[str] = set()

    for _, reference_type in type_decl.filter(javalang.tree.ReferenceType):
        referenced_names.update(reference_type_names(reference_type))

    for _, invocation in type_decl.filter(javalang.tree.MethodInvocation):
        qualifier = invocation.qualifier
        if qualifier and qualifier[0].isupper():
            referenced_names.add(qualifier)

    for _, reference in type_decl.filter(javalang.tree.MemberReference):
        qualifier = reference.qualifier
        if qualifier and qualifier[0].isupper():
            referenced_names.add(qualifier)

    return referenced_names


def resolve_project_reference(
    reference_name: str,
    package_name: str | None,
    explicit_imports: dict[str, str],
    wildcard_packages: list[str],
    class_index: dict,
):
    full_names = class_index["full_names"]
    simple_name = reference_name.rsplit(".", 1)[-1]

    if reference_name in full_names:
        return reference_name

    if simple_name in explicit_imports:
        return explicit_imports[simple_name]

    same_package_candidate = full_class_name(package_name, simple_name)
    if same_package_candidate in full_names:
        return same_package_candidate

    for wildcard_package in wildcard_packages:
        wildcard_candidate = f"{wildcard_package}.{simple_name}"
        if wildcard_candidate in full_names:
            return wildcard_candidate

    return None


def extract_used_project_classes(tree, type_decl, package_name: str | None, class_index: dict | None) -> list[str]:
    if not class_index:
        return []

    explicit_imports, wildcard_packages = extract_project_imports(tree, class_index)
    used_classes = set(explicit_imports.values())

    for reference_name in extract_referenced_type_names(type_decl):
        project_class = resolve_project_reference(
            reference_name,
            package_name,
            explicit_imports,
            wildcard_packages,
            class_index,
        )
        if project_class:
            used_classes.add(project_class)

    own_class = full_class_name(package_name, type_decl.name)
    used_classes.discard(own_class)
    return sorted(used_classes)


def belongs_to_type_declaration(path, type_decl) -> bool:
    """
    walk only inside the same class and skip inner classes to not merge metrics
    """
    return not any(
        isinstance(parent, JAVA_TYPE_DECLARATIONS) and parent is not type_decl
        for parent in path
    )


def count_nodes(type_decl, node_types: tuple) -> int:
    return sum(
        1
        for path, node in type_decl
        if isinstance(node, node_types) and belongs_to_type_declaration(path, type_decl)
    )


def count_boolean_decisions(type_decl) -> int:
    """
    Count boolean operators in the parsed tree
    """
    boolean_operators = {"&&", "||"}

    return sum(
        1
        for path, operation in type_decl
        if (
            isinstance(operation, javalang.tree.BinaryOperation)
            and belongs_to_type_declaration(path, type_decl)
            and operation.operator in boolean_operators
        )
    )


def type_declaration_metrics(type_decl) -> dict[str, int]:
    """
    Compute metrics for each class from the parsed AST
    """

    methods = count_nodes(type_decl, (javalang.tree.MethodDeclaration, javalang.tree.ConstructorDeclaration))
    attributes = count_nodes(type_decl, (javalang.tree.FieldDeclaration,))
    conditions = count_nodes(type_decl, JAVA_CONDITION_NODES)
    loops = count_nodes(type_decl, JAVA_LOOP_NODES)
    exceptions = count_nodes(type_decl, JAVA_EXCEPTION_NODES)
    boolean_decisions = count_boolean_decisions(type_decl)
    cyclomatic_complexity = max(
        1,
        1 + conditions + loops + exceptions + boolean_decisions,
    )

    return {
        "methods": methods,
        "attributes": attributes,
        "conditions": conditions,
        "loops": loops,
        "exceptions": exceptions,
        "cyclomatic_complexity": cyclomatic_complexity,
    }


def default_class_metrics() -> dict[str, int]:
    return {
        "methods": 0,
        "attributes": 0,
        "conditions": 0,
        "loops": 0,
        "exceptions": 0,
        "cyclomatic_complexity": 1,
    }


def metrics_for_class(class_name: str, metrics_by_name: dict[str, dict[str, int]]) -> dict[str, int]:
    return metrics_by_name.get(class_name, default_class_metrics())


def is_test_java_file(java_file: Path, repository_path: Path, package_name: str, class_name: str) -> bool:
    """
    The file path contains both src and test: src/test/java/FooTest.java
    Any parent directory is exactly test or tests: tests/Foo.java
    The Java package contains a segment exactly named test or tests: com.example.tests
    The class name ends with Test or Tests: FooTest
    """
    relative_parts = [part.lower() for part in java_file.relative_to(repository_path).parts]
    package_parts = [part.lower() for part in package_name.split(".") if part]
    class_name_lower = class_name.lower()

    if "src" in relative_parts and "test" in relative_parts:
        return True

    if any(part in {"test", "tests"} for part in relative_parts[:-1]):
        return True

    if any(part in {"test", "tests"} for part in package_parts):
        return True

    return class_name_lower.endswith("test") or class_name_lower.endswith("tests")


def java_source_metrics(java_file: Path, repository_path: Path, class_index: dict | None = None) -> list[ClassMetric]:
    try:
        source = java_file.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return []

    clean_source = strip_comments(source)
    tree = parse_java_source(source)

    if tree:
        package_name = tree.package.name if tree.package else infer_package_from_path(java_file, repository_path)
        imports = [import_decl.path for import_decl in tree.imports]
        type_declarations = extract_type_declarations(tree)
    else:
        package_match = PACKAGE_RE.search(clean_source)
        package_name = package_match.group(1) if package_match else infer_package_from_path(java_file, repository_path)
        imports = IMPORT_RE.findall(clean_source)
        type_declarations = []

    class_names = [type_decl.name for type_decl in type_declarations] or TYPE_RE.findall(clean_source) or [java_file.stem]
    source_path = java_file.relative_to(repository_path).as_posix()
    loc = sum(1 for line in clean_source.splitlines() if line.strip())
    metrics_by_name = {
        type_decl.name: type_declaration_metrics(type_decl)
        for type_decl in type_declarations
    }
    used_classes_by_name = {
        type_decl.name: extract_used_project_classes(tree, type_decl, package_name, class_index)
        for type_decl in type_declarations
    }

    return [
        ClassMetric(
            name=class_name,
            package=package_name,
            source_path=source_path,
            is_test=is_test_java_file(java_file, repository_path, package_name, class_name),
            loc=loc,
            methods=metrics_for_class(class_name, metrics_by_name)["methods"],
            attributes=metrics_for_class(class_name, metrics_by_name)["attributes"],
            conditions=metrics_for_class(class_name, metrics_by_name)["conditions"],
            loops=metrics_for_class(class_name, metrics_by_name)["loops"],
            exceptions=metrics_for_class(class_name, metrics_by_name)["exceptions"],
            imports=len(imports),
            used_classes=used_classes_by_name.get(class_name, []),
            cyclomatic_complexity=metrics_for_class(class_name, metrics_by_name)["cyclomatic_complexity"],
        )
        for class_name in class_names
    ]


def extract_repository_classes(project_id: str) -> list[ClassMetric]:
    repository_path = REPOSITORY_ROOT / project_id
    if not repository_path.exists():
        return []

    class_index = build_repository_class_index(repository_path)
    classes = []
    for java_file in repository_path.rglob("*.java"):
        if is_ignored_java_file(java_file):
            continue
        classes.extend(java_source_metrics(java_file, repository_path, class_index))

    return classes


def class_lookup_by_name(classes: list[ClassMetric]) -> dict[str, ClassMetric]:
    lookup = {}
    for class_metric in classes:
        lookup.setdefault(class_metric.name, class_metric)
        if class_metric.package:
            lookup.setdefault(f"{class_metric.package}.{class_metric.name}", class_metric)
    return lookup


def enrich_classes_with_repository_packages(classes: list[ClassMetric], repository_classes: list[ClassMetric]) -> list[ClassMetric]:
    lookup = class_lookup_by_name(repository_classes)
    enriched = []

    for class_metric in classes:
        full_name = full_class_name(class_metric.package, class_metric.name)
        repository_metric = lookup.get(full_name, lookup.get(class_metric.name))
        if repository_metric and not class_metric.package:
            class_metric.package = repository_metric.package
        if repository_metric and not class_metric.used_classes:
            class_metric.used_classes = repository_metric.used_classes
        enriched.append(class_metric)

    return enriched


def should_use_repository_classes(classes: list[ClassMetric], repository_classes: list[ClassMetric]) -> bool:
    if not repository_classes:
        return False
    if not classes:
        return True

    matched_names = set(class_lookup_by_name(repository_classes)).intersection(class_metric.name for class_metric in classes)
    blank_package_count = sum(1 for class_metric in classes if not class_metric.package)
    total_loc = sum(class_metric.loc for class_metric in classes)
    match_ratio = len(matched_names) / len(classes)
    blank_package_ratio = blank_package_count / len(classes)
    return match_ratio < 0.2 and (blank_package_ratio > 0.8 or total_loc == 0)

def repository_java_files(project_id: str) -> list[Path]:
    repository_path = REPOSITORY_ROOT / project_id

    if not repository_path.exists():
        return []

    return [
        java_file
        for java_file in repository_path.rglob("*.java")
        if not is_ignored_java_file(java_file)
    ]

def apply_bug_prediction_scores(
    classes: list[ClassMetric],
    project_id: str,
) -> list[ClassMetric]:
    if not classes:
        return classes

    java_files = repository_java_files(project_id)
    predictions = predict_bug_predictions(java_files)

    for class_metric in classes:
        full_name = full_class_name(class_metric.package, class_metric.name)

        prediction = predictions.get(
            full_name,
            predictions.get(class_metric.name),
        )

        if prediction:
            class_metric.bug_probability = prediction["bug_probability"]
            class_metric.is_buggy_prediction = prediction["is_buggy_prediction"]
        else:
            class_metric.bug_probability = 0.0
            class_metric.is_buggy_prediction = False

    return classes


def apply_design_smell_flags(classes: list[ClassMetric]) -> list[ClassMetric]:
    if not classes:
        return classes

    method_counts = pd.Series([class_metric.methods for class_metric in classes], dtype="float64")
    method_threshold = method_counts.mean() + 6 * method_counts.std(ddof=0)

    for class_metric in classes:
        class_metric.is_god_class = bool(class_metric.methods > method_threshold)

    return classes


def build_packages(classes: list[ClassMetric]) -> list[PackageMetric]:
    packages = []
    if not classes:
        return packages

    rows = pd.DataFrame([class_metric.model_dump() for class_metric in classes])
    rows["package"] = rows["package"].replace("", "default")

    for package_name, group in rows.groupby("package"):
        packages.append(
            PackageMetric(
                name=package_name or "default",
                class_count=len(group),
                total_loc=int(group["loc"].sum()),
                total_churn=int(group["churn"].sum()) if "churn" in group else 0,
                avg_bug_probability=(
                    float(group["bug_probability"].dropna().mean())
                    if "bug_probability" in group and not group["bug_probability"].dropna().empty
                    else None
                ),
            )
        )

    return packages


def generated_method_names(class_metric: ClassMetric) -> list[str]:
    method_count = max(0, int(class_metric.methods or 0))
    if method_count == 0:
        return []

    return [
        f"method_{index}"
        for index in range(1, min(method_count, 8) + 1)
    ]

async def build_design_smell_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes = extract_repository_classes(project_id)

    classes = apply_design_smell_flags(classes)

    commit_history = await get_project_commit_history(project_id)
    change_frequency_lookup = build_change_frequency_lookup(commit_history)
    classes = apply_change_frequency(classes, change_frequency_lookup)

    packages = build_packages(classes)
    clusters = generate_kmeans_class_clusters(classes, project_id)

    return AnalysisCreate(
        project_id=project_id,
        commit_hash=commit_hash,
        analysis_type="design_smells",
        summary=AnalysisSummary(
            total_classes=len(classes),
            total_packages=len(packages),
            total_loc=sum(c.loc for c in classes),
            god_classes=sum(1 for c in classes if c.is_god_class),
        ),
        classes=classes,
        packages=packages,
        clusters=clusters,
    )


async def build_bug_prediction_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes = extract_repository_classes(project_id)

    classes = apply_bug_prediction_scores(classes, project_id)
    classes = apply_design_smell_flags(classes)

    commit_history = await get_project_commit_history(project_id)
    change_frequency_lookup = build_change_frequency_lookup(commit_history)
    classes = apply_change_frequency(classes, change_frequency_lookup)
    class_couplings = apply_co_change_metrics(classes, commit_history)
    classes = apply_class_risk_levels(classes)

    packages = build_packages(classes)

    return AnalysisCreate(
        project_id=project_id,
        commit_hash=commit_hash,
        analysis_type="bug_prediction",
        summary=AnalysisSummary(
            total_classes=len(classes),
            total_packages=len(packages),
            total_loc=sum(c.loc for c in classes),
            avg_bug_probability=(
                sum(c.bug_probability or 0 for c in classes) / len(classes)
                if classes else None
            ),
        ),
        classes=classes,
        packages=packages,
        class_couplings=class_couplings,
    )
