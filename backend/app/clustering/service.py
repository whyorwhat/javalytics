from pathlib import Path
from app.config import REPOSITORY_ROOT
from models.analysis_model import ClassMetric, ClusterMetric
from app.utils.utils import full_class_name, is_ignored_java_file
from app.clustering.feature_vectors import build_feature_vectors
from app.clustering.k_means import cluster_feature_vectors


def find_java_file_for_class(
    repository_path: Path,
    class_metric: ClassMetric,
) -> Path | None:
    expected_name = f"{class_metric.name}.java"

    for java_file in repository_path.rglob(expected_name):
        if not is_ignored_java_file(java_file):
            return java_file

    return None


def generate_kmeans_class_clusters(
    classes: list[ClassMetric],
    project_id: str,
) -> list[ClusterMetric]:
    repository_path = REPOSITORY_ROOT / project_id
    if not repository_path.exists():
        return []

    clusters: list[ClusterMetric] = []

    for class_metric in classes:
        java_file = find_java_file_for_class(repository_path, class_metric)
        if not java_file:
            continue

        class_name = full_class_name(class_metric.package, class_metric.name)

        try:
            feature_vectors = build_feature_vectors(java_file)

            # skip tiny classes to avoid useless clusters with classes with 1–2 methods
            if len(feature_vectors) < 3:
                continue

            clusters.extend(
                cluster_feature_vectors(
                    class_name=class_name,
                    feature_vectors=feature_vectors,
                )
            )
        except Exception:
            # todo: add log
            continue

    return clusters