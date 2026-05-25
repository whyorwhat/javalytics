from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
import numpy as np
from models.analysis_model import ClusterMetric


def choose_best_k(x, max_k: int = 8) -> int:
    """
    Each project will have a number of clusters that maximize silhouette
    """
    n_samples = len(x)

    # Silhouette needs at least 2 clusters and fewer clusters than samples
    if n_samples < 3:
        return 1

    distinct_points = np.unique(x, axis=0)
    n_distinct = len(distinct_points)

    # Cannot create more clusters than distinct vectors
    if n_distinct < 2:
        return 1

    upper_k = min(max_k, n_samples - 1, n_distinct)

    best_k = 1
    best_score = -1.0

    for k in range(2, upper_k + 1):
        model = KMeans(
            n_clusters=k,
            n_init="auto",
        )

        labels = model.fit_predict(x)

        # Silhouette requires at least 2 labels and less labels than samples
        n_labels = len(set(labels))
        if n_labels < 2 or n_labels >= n_samples:
            continue

        score = silhouette_score(x, labels)

        if score > best_score:
            best_score = score
            best_k = k

    return best_k


def cluster_feature_vectors(
    class_name: str,
    feature_vectors,
    max_k: int = 30
) -> list[ClusterMetric]:
    if feature_vectors.empty or "method_name" not in feature_vectors:
        return []

    method_names = feature_vectors["method_name"].tolist()
    x = feature_vectors.drop(columns=["method_name"]).values

    if len(method_names) == 0:
        return []

    if len(method_names) == 1:
        return [
            ClusterMetric(
                class_name=class_name,
                cluster_id=0,
                method_names=method_names,
            )
        ]

    cluster_count = choose_best_k(x, max_k=max_k)

    if cluster_count == 1:
        # no need to call KMeans if there is only one cluster
        return [
            ClusterMetric(
                class_name=class_name,
                cluster_id=0,
                method_names=sorted(method_names),
            )
        ]

    model = KMeans(
        n_clusters=cluster_count,
        n_init="auto",
    )

    labels = model.fit_predict(x)

    grouped: dict[int, list[str]] = {}
    for method_name, label in zip(method_names, labels):
        grouped.setdefault(int(label), []).append(method_name)

    return [
        ClusterMetric(
            class_name=class_name,
            cluster_id=cluster_id,
            method_names=sorted(methods),
        )
        for cluster_id, methods in sorted(grouped.items())
    ]