from datetime import datetime, timezone

from database.mongodb import benchmarks_collection, projects_collection
from app.services.analysis_service_csv import (
    apply_change_frequency,
    apply_bug_prediction_scores,
    apply_class_risk_levels,
    apply_co_change_metrics,
    apply_design_smell_flags,
    build_change_frequency_lookup,
    build_packages,
    extract_repository_classes,
)
from models.analysis_model import ClassMetric, PackageMetric

TARGETS_ID = "project_targets"
REQUIRED_METRICS = {
    "total_loc",
    "class_count",
    "package_count",
    "method_count",
    "avg_complexity",
    "avg_loc_per_class",
    "avg_package_class_size",
    "avg_package_coupling",
    "avg_package_test_balance",
    "avg_package_health_score",
    "avg_god_class_severity",
    "avg_change_impact",
    "god_classes_detected",
    "high_risk_classes",
    "highest_churn",
    "avg_bug_probability",
}


def number(value) -> float:
    return float(value or 0)


def average(values: list[float]) -> float:
    useful_values = [value for value in values if value is not None]
    return sum(useful_values) / len(useful_values) if useful_values else 0


def class_package(class_metric: ClassMetric) -> str:
    return class_metric.package or "Project total"


def package_test_balance(classes: list[ClassMetric], package_name: str, total_loc: int) -> float:
    if total_loc <= 0:
        return 0

    test_loc = sum(
        class_metric.loc
        for class_metric in classes
        if class_package(class_metric) == package_name and class_metric.is_test
    )
    production_loc = max(0, total_loc - test_loc)
    return (test_loc - production_loc) / (test_loc + production_loc) if test_loc + production_loc else 0


def package_coupling_counts(packages: list[PackageMetric], classes: list[ClassMetric]) -> dict[str, int]:
    class_to_package = {}
    package_names = {package.name for package in packages}

    for class_metric in classes:
        package_name = class_package(class_metric)
        class_to_package[class_metric.name] = package_name
        class_to_package[f"{package_name}.{class_metric.name}"] = package_name

    counts = {package.name: 0 for package in packages}
    for source_class in classes:
        source_package = class_package(source_class)
        if source_package not in package_names:
            continue

        for used_class in source_class.used_classes:
            target_package = class_to_package.get(used_class) or class_to_package.get(used_class.split(".")[-1])
            if target_package and target_package in counts and target_package != source_package:
                counts[source_package] += 1
                counts[target_package] += 1

    return counts


def package_incoming_usage(packages: list[PackageMetric], classes: list[ClassMetric]) -> list[int]:
    class_to_package = {}
    for class_metric in classes:
        package_name = class_package(class_metric)
        class_to_package[class_metric.name] = package_name
        class_to_package[f"{package_name}.{class_metric.name}"] = package_name

    source_packages_by_target = {package.name: set() for package in packages}
    for source_class in classes:
        source_package = class_package(source_class)

        for used_class in source_class.used_classes:
            target_package = class_to_package.get(used_class) or class_to_package.get(used_class.split(".")[-1])
            if target_package and target_package in source_packages_by_target and target_package != source_package:
                source_packages_by_target[target_package].add(source_package)

    return [len(source_packages) for source_packages in source_packages_by_target.values()]


def god_class_severity(classes: list[ClassMetric]) -> list[float]:
    method_counts = [number(class_metric.methods) for class_metric in classes]
    avg_methods = average(method_counts)
    variance = average([(method_count - avg_methods) ** 2 for method_count in method_counts])
    threshold = avg_methods + 6 * (variance ** 0.5)
    normalized_threshold = threshold if threshold > 0 else 1

    return [
        number(class_metric.methods) / normalized_threshold
        for class_metric in classes
        if class_metric.is_god_class
    ]


def change_impact_counts(classes: list[ClassMetric]) -> list[int]:
    class_keys = {f"{class_package(class_metric)}.{class_metric.name}" for class_metric in classes}
    incoming = {class_key: 0 for class_key in class_keys}

    for source_class in classes:
        source_key = f"{class_package(source_class)}.{source_class.name}"
        for target_key in source_class.used_classes:
            if target_key in incoming and target_key != source_key:
                incoming[target_key] += 1

    return [count for count in incoming.values() if count > 0]


def normalized_penalty(value: float, max_value: float, weight: float) -> float:
    return (value / max_value) * weight if max_value else 0


def package_health_scores(packages: list[PackageMetric], classes: list[ClassMetric]) -> list[float]:
    if not packages:
        return []

    classes_by_package = {}
    for class_metric in classes:
        classes_by_package.setdefault(class_package(class_metric), []).append(class_metric)

    coupling_counts = package_coupling_counts(packages, classes)
    enriched_packages = []
    for package in packages:
        package_classes = classes_by_package.get(package.name, [])
        avg_complexity = average([number(class_metric.cyclomatic_complexity) for class_metric in package_classes])
        avg_loc_per_class = number(package.total_loc) / number(package.class_count) if package.class_count else 0
        enriched_packages.append({
            "avg_complexity": avg_complexity,
            "avg_loc_per_class": avg_loc_per_class,
            "coupling": coupling_counts.get(package.name, 0),
            "total_churn": number(package.total_churn),
            "avg_bug_probability": number(package.avg_bug_probability),
        })

    max_complexity = max((item["avg_complexity"] for item in enriched_packages), default=0)
    max_size = max((item["avg_loc_per_class"] for item in enriched_packages), default=0)
    max_coupling = max((item["coupling"] for item in enriched_packages), default=0)
    max_churn = max((item["total_churn"] for item in enriched_packages), default=0)

    return [
        max(0, min(100, 100
            - normalized_penalty(item["avg_complexity"], max_complexity, 25)
            - normalized_penalty(item["avg_loc_per_class"], max_size, 15)
            - normalized_penalty(item["coupling"], max_coupling, 20)
            - normalized_penalty(item["total_churn"], max_churn, 15)
            - item["avg_bug_probability"] * 25
        ))
        for item in enriched_packages
    ]


def project_target_metrics(project_id: str, commit_history: dict | None = None) -> dict:
    classes = extract_repository_classes(project_id)
    classes = apply_bug_prediction_scores(classes, project_id)
    classes = apply_design_smell_flags(classes)
    if commit_history:
        classes = apply_change_frequency(classes, build_change_frequency_lookup(commit_history))
        apply_co_change_metrics(classes, commit_history)
    classes = apply_class_risk_levels(classes)

    packages = build_packages(classes)
    total_loc = sum(class_metric.loc for class_metric in classes)
    total_methods = sum(class_metric.methods for class_metric in classes)
    avg_complexity = average([number(class_metric.cyclomatic_complexity) for class_metric in classes])
    package_class_sizes = [
        package.total_loc / package.class_count
        for package in packages
        if package.class_count > 0
    ]
    package_balances = [
        package_test_balance(classes, package.name, package.total_loc)
        for package in packages
        if package.total_loc > 0
    ]
    package_couplings = package_incoming_usage(packages, classes)
    god_class_ranks = god_class_severity(classes)
    impact_counts = change_impact_counts(classes)
    bug_probabilities = [
        number(class_metric.bug_probability)
        for class_metric in classes
        if class_metric.bug_probability is not None
    ]
    health_scores = package_health_scores(packages, classes)

    return {
        "total_loc": total_loc,
        "class_count": len(classes),
        "package_count": len(packages),
        "method_count": total_methods,
        "avg_complexity": avg_complexity,
        "avg_loc_per_class": total_loc / len(classes) if classes else 0,
        "avg_package_class_size": average(package_class_sizes),
        "avg_package_coupling": average(package_couplings),
        "avg_package_test_balance": average(package_balances),
        "avg_package_health_score": average(health_scores),
        "avg_god_class_severity": average(god_class_ranks),
        "avg_change_impact": average(impact_counts),
        "god_classes_detected": sum(1 for class_metric in classes if class_metric.is_god_class),
        "high_risk_classes": sum(
            1
            for class_metric in classes
            if str(class_metric.risk_level).lower() in {"high", "critical"}
        ),
        "highest_churn": max((class_metric.churn for class_metric in classes), default=0),
        "avg_bug_probability": average(bug_probabilities),
    }


async def refresh_project_targets() -> dict:
    async for project in projects_collection.find({}, {"commit_history": 1}):
        project_id = str(project["_id"])
        existing_metrics = await benchmarks_collection.find_one({
            "kind": "project_metrics",
            "project_id": project_id,
        })
        if existing_metrics and REQUIRED_METRICS.issubset((existing_metrics.get("metrics") or {}).keys()):
            continue

        metrics = project_target_metrics(project_id, project.get("commit_history") or {})
        await benchmarks_collection.replace_one(
            {"kind": "project_metrics", "project_id": project_id},
            {
                "kind": "project_metrics",
                "project_id": project_id,
                "metrics": metrics,
                "updated_at": datetime.now(timezone.utc),
            },
            upsert=True,
        )

    rows = [
        row["metrics"]
        async for row in benchmarks_collection.find({"kind": "project_metrics"})
        if row.get("metrics")
    ]

    targets = {
        "project_count": len(rows),
        "total_loc": average([number(row.get("total_loc")) for row in rows]),
        "class_count": average([number(row.get("class_count")) for row in rows]),
        "package_count": average([number(row.get("package_count")) for row in rows]),
        "method_count": average([number(row.get("method_count")) for row in rows]),
        "avg_complexity": average([number(row.get("avg_complexity")) for row in rows]),
        "avg_loc_per_class": average([number(row.get("avg_loc_per_class")) for row in rows]),
        "avg_package_class_size": average([number(row.get("avg_package_class_size")) for row in rows]),
        "avg_package_coupling": average([number(row.get("avg_package_coupling")) for row in rows]),
        "avg_package_test_balance": average([number(row.get("avg_package_test_balance")) for row in rows]),
        "avg_package_health_score": average([number(row.get("avg_package_health_score")) for row in rows]),
        "avg_god_class_severity": average([number(row.get("avg_god_class_severity")) for row in rows]),
        "avg_change_impact": average([number(row.get("avg_change_impact")) for row in rows]),
        "god_classes_detected": average([number(row.get("god_classes_detected")) for row in rows]),
        "high_risk_classes": average([number(row.get("high_risk_classes")) for row in rows]),
        "highest_churn": average([number(row.get("highest_churn")) for row in rows]),
        "avg_bug_probability": average([number(row.get("avg_bug_probability")) for row in rows]),
    }

    document = {
        "_id": TARGETS_ID,
        "kind": "project_targets",
        "targets": targets,
        "updated_at": datetime.now(timezone.utc),
    }
    await benchmarks_collection.replace_one({"_id": TARGETS_ID}, document, upsert=True)
    return document


async def update_project_benchmarks(project_id: str, commit_history: dict | None = None) -> dict:
    metrics = project_target_metrics(project_id, commit_history)
    await benchmarks_collection.replace_one(
        {"kind": "project_metrics", "project_id": project_id},
        {
            "kind": "project_metrics",
            "project_id": project_id,
            "metrics": metrics,
            "updated_at": datetime.now(timezone.utc),
        },
        upsert=True,
    )

    return await refresh_project_targets()


async def get_project_targets() -> dict:
    document = await benchmarks_collection.find_one({"_id": TARGETS_ID})
    if document:
        return {
            "targets": document.get("targets", {}),
            "updated_at": document.get("updated_at"),
        }

    document = await refresh_project_targets()
    return {
        "targets": document.get("targets", {}),
        "updated_at": document.get("updated_at"),
    }
