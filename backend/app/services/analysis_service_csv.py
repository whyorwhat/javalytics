"""
Temporary metrics extraction.
This will be replaced by the actual extraction process using javalang.
"""

from pathlib import Path
import pandas as pd
from models.analysis_model import AnalysisCreate, AnalysisSummary, ClassMetric, ClusterMetric, PackageMetric
from app.services.analysis_service import save_analysis

CSV_ROOT = Path("data/csv")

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
        analysis = build_design_smell_analysis(data.project_id, data.commit_hash)
    elif data.analysis_type == "bug_prediction":
        analysis = build_bug_prediction_analysis(data.project_id, data.commit_hash)
    else:
        raise ValueError("Unsupported analysis type")

    return await save_analysis(analysis)


def build_design_smell_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes_df = pd.read_csv(CSV_ROOT / "design_smells_classes.csv").fillna("")
    clusters_df = pd.read_csv(CSV_ROOT / "design_smells_clusters.csv").fillna("")

    classes_df = normalize_class_columns(classes_df)

    classes = [
        ClassMetric(**row)
        for row in classes_df.to_dict(orient="records")
    ]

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
            total_packages=0,
            total_loc=sum(c.loc for c in classes),
            god_classes=sum(1 for c in classes if c.is_god_class),
        ),
        classes=classes,
        clusters=clusters,
    )


def build_bug_prediction_analysis(project_id: str, commit_hash: str) -> AnalysisCreate:
    classes_df = pd.read_csv(CSV_ROOT / "bug_prediction_classes.csv").fillna("")
    classes_df = normalize_class_columns(classes_df)

    # convert every CSV row into a ClassMetric object
    classes = [
        ClassMetric(**row)
        for row in classes_df.to_dict(orient="records")
    ]

    packages = []
    if "package" in classes_df.columns and "bug_probability" in classes_df.columns:
        for package_name, group in classes_df.groupby("package"):
            packages.append(
                PackageMetric(
                    name=package_name or "unknown",
                    class_count=len(group),
                    total_loc=int(group["loc"].sum()) if "loc" in group else 0,
                    avg_bug_probability=float(group["bug_probability"].mean()),
                )
            )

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
