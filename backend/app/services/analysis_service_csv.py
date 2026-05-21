"""
Temporary metrics extraction.
This will be replaced by the actual extraction process using javalang.
"""

from pathlib import Path
import re
import pandas as pd
from bson import ObjectId
from app.config import REPOSITORY_ROOT
from database.mongodb import projects_collection
from models.analysis_model import AnalysisCreate, AnalysisSummary, ClassMetric, ClusterMetric, PackageMetric
from app.services.analysis_service import save_analysis

CSV_ROOT = Path("data/csv")
PACKAGE_RE = re.compile(r"^\s*package\s+([\w.]+)\s*;", re.MULTILINE)
IMPORT_RE = re.compile(r"^\s*import\s+(?:static\s+)?([\w.*]+)\s*;", re.MULTILINE)
TYPE_RE = re.compile(r"\b(?:class|interface|enum|record)\s+([A-Za-z_]\w*)")
METHOD_RE = re.compile(
    r"(?:public|protected|private|static|final|synchronized|abstract|native|\s)+"
    r"[\w<>\[\], ?]+\s+([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:throws\s+[\w.,\s]+)?\{"
)
FIELD_RE = re.compile(r"^\s*(?:public|protected|private|static|final|transient|volatile|\s)+[\w<>\[\], ?]+\s+[A-Za-z_]\w*\s*(?:=.*)?;", re.MULTILINE)

def normalize_class_columns(df: pd.DataFrame) -> pd.DataFrame:
    return df.rename(columns={
        "class_name": "name",
        "package_name": "package",
        "num_methods": "methods",
        "num_attributes": "attributes",
        "num_conditions": "conditions",
        "num_loops": "loops",
        "num_catches": "exceptions",
        "imported_dependencies": "imports",
    })

async def run_analysis_from_csv(data) -> str:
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

            lookup[simple_key] = lookup.get(simple_key, 0) + 1
            lookup[full_key] = lookup.get(full_key, 0) + 1

    return lookup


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

        class_metric.change_frequency = change_frequency_lookup.get(
            full_name,
            change_frequency_lookup.get(class_metric.name, 0),
        )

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
                package_parts = relative_parts[index + len(root):]
                return ".".join(package_parts)

    return ".".join(part for part in relative_parts if part not in {"java", "main", "test"})


def strip_comments(source: str) -> str:
    source = re.sub(r"/\*.*?\*/", "", source, flags=re.DOTALL)
    return re.sub(r"//.*", "", source)


def java_source_metrics(java_file: Path, repository_path: Path) -> list[ClassMetric]:
    try:
        source = java_file.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return []

    clean_source = strip_comments(source)
    package_match = PACKAGE_RE.search(clean_source)
    package_name = package_match.group(1) if package_match else infer_package_from_path(java_file, repository_path)
    imports = IMPORT_RE.findall(clean_source)
    class_names = TYPE_RE.findall(clean_source) or [java_file.stem]
    loc = sum(1 for line in clean_source.splitlines() if line.strip())
    methods = len(METHOD_RE.findall(clean_source))
    attributes = len(FIELD_RE.findall(clean_source))
    conditions = len(re.findall(r"\bif\s*\(|\bswitch\s*\(|\?", clean_source))
    loops = len(re.findall(r"\bfor\s*\(|\bwhile\s*\(|\bdo\s*\{", clean_source))
    exceptions = len(re.findall(r"\bcatch\s*\(|\bthrow\s+", clean_source))
    cyclomatic_complexity = max(1, 1 + conditions + loops + exceptions)
    coupling = len({import_name.rsplit(".", 1)[0] for import_name in imports if not import_name.endswith(".*")})

    return [
        ClassMetric(
            name=class_name,
            package=package_name,
            loc=loc,
            methods=methods,
            attributes=attributes,
            conditions=conditions,
            loops=loops,
            exceptions=exceptions,
            imports=len(imports),
            cyclomatic_complexity=cyclomatic_complexity,
            coupling=float(coupling),
        )
        for class_name in class_names
    ]


def extract_repository_classes(project_id: str) -> list[ClassMetric]:
    repository_path = REPOSITORY_ROOT / project_id
    if not repository_path.exists():
        return []

    classes = []
    for java_file in repository_path.rglob("*.java"):
        if any(part in {".git", "target", "build", "bin", "out"} for part in java_file.parts):
            continue
        classes.extend(java_source_metrics(java_file, repository_path))

    return classes


def class_lookup_by_name(classes: list[ClassMetric]) -> dict[str, ClassMetric]:
    lookup = {}
    for class_metric in classes:
        lookup.setdefault(class_metric.name, class_metric)
    return lookup


def enrich_classes_with_repository_packages(classes: list[ClassMetric], repository_classes: list[ClassMetric]) -> list[ClassMetric]:
    lookup = class_lookup_by_name(repository_classes)
    enriched = []

    for class_metric in classes:
        repository_metric = lookup.get(class_metric.name)
        if repository_metric and not class_metric.package:
            class_metric.package = repository_metric.package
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


def apply_bug_prediction_scores(classes: list[ClassMetric]) -> list[ClassMetric]:
    if not classes:
        return classes

    max_loc = max((class_metric.loc for class_metric in classes), default=1) or 1
    max_complexity = max((class_metric.cyclomatic_complexity for class_metric in classes), default=1) or 1
    max_methods = max((class_metric.methods for class_metric in classes), default=1) or 1

    for class_metric in classes:
        risk_score = (
            (class_metric.loc / max_loc) * 0.35
            + (class_metric.cyclomatic_complexity / max_complexity) * 0.4
            + (class_metric.methods / max_methods) * 0.25
        )
        class_metric.bug_probability = round(min(0.95, max(0.05, risk_score)), 2)

    return classes


def apply_design_smell_flags(classes: list[ClassMetric]) -> list[ClassMetric]:
    if not classes:
        return classes

    loc_threshold = pd.Series([class_metric.loc for class_metric in classes]).quantile(0.9)
    method_threshold = pd.Series([class_metric.methods for class_metric in classes]).quantile(0.9)
    complexity_threshold = pd.Series([class_metric.cyclomatic_complexity for class_metric in classes]).quantile(0.9)

    for class_metric in classes:
        class_metric.is_god_class = bool(
            class_metric.loc >= loc_threshold
            and class_metric.methods >= method_threshold
            and class_metric.cyclomatic_complexity >= complexity_threshold
        )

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
                avg_bug_probability=(
                    float(group["bug_probability"].dropna().mean())
                    if "bug_probability" in group and not group["bug_probability"].dropna().empty
                    else None
                ),
            )
        )

    return packages


async def build_design_smell_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes_df = pd.read_csv(CSV_ROOT / "design_smells_classes.csv").fillna("")
    clusters_df = pd.read_csv(CSV_ROOT / "design_smells_clusters.csv").fillna("")

    classes_df = normalize_class_columns(classes_df)
    repository_classes = extract_repository_classes(project_id)

    classes = [
        ClassMetric(**row)
        for row in classes_df.to_dict(orient="records")
    ]
    classes = enrich_classes_with_repository_packages(classes, repository_classes)
    using_repository_classes = should_use_repository_classes(classes, repository_classes)
    if using_repository_classes:
        classes = apply_design_smell_flags(repository_classes)

    commit_history = await get_project_commit_history(project_id)
    change_frequency_lookup = build_change_frequency_lookup(commit_history)
    classes = apply_change_frequency(classes, change_frequency_lookup)

    packages = build_packages(classes)

    clusters = [
        ClusterMetric(
            class_name=row["class_name"],
            cluster_id=int(row["cluster_id"]),
            method_names=str(row["method_names"]).split("|"),
        )
        for row in clusters_df.to_dict(orient="records")
    ]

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
        clusters=[] if using_repository_classes else clusters,
    )


async def build_bug_prediction_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes_df = pd.read_csv(CSV_ROOT / "bug_prediction_classes.csv").fillna("")
    classes_df = normalize_class_columns(classes_df)
    repository_classes = extract_repository_classes(project_id)

    # convert every CSV row into a ClassMetric object
    classes = [
        ClassMetric(**row)
        for row in classes_df.to_dict(orient="records")
    ]
    classes = enrich_classes_with_repository_packages(classes, repository_classes)
    if should_use_repository_classes(classes, repository_classes):
        classes = apply_bug_prediction_scores(repository_classes)

    commit_history = await get_project_commit_history(project_id)
    change_frequency_lookup = build_change_frequency_lookup(commit_history)
    classes = apply_change_frequency(classes, change_frequency_lookup)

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
    )
