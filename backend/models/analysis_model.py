from pydantic import BaseModel, Field
from typing import Literal

class ClassMetric(BaseModel):
    """
    Metrics for a single Java class
    """
    name: str
    package: str | None = None
    source_path: str | None = None
    is_test: bool = False

    loc: int = 0
    methods: int = 0
    attributes: int = 0
    conditions: int = 0
    loops: int = 0
    exceptions: int = 0
    imports: int = 0
    used_classes: list[str] = Field(default_factory=list)

    cyclomatic_complexity: int = 1
    coupling: float = 0.0

    bug_probability: float | None = None
    is_buggy_prediction: bool = False
    cluster_id: int | None = None
    is_god_class: bool = False

    churn: int = 0  # number of commits in which the class changed
    co_change_coupling: int = 0  # strongest repeated co-change relationship with another class
    risk_score: float = 0.0
    risk_level: str = "low"


class PackageMetric(BaseModel):
    """
    Aggregated metrics for a Java package
    """
    name: str
    class_count: int = 0
    total_loc: int = 0
    total_churn: int = 0
    avg_bug_probability: float | None = None

class ClusterMetric(BaseModel):
    class_name: str
    cluster_id: int
    method_names: list[str] = Field(default_factory=list)

class ClassCouplingMetric(BaseModel):
    source_class: str
    target_class: str
    coupling: int = 0


class AnalysisSummary(BaseModel):
    """
    Aggregated metrics for an analysis result
    """
    total_classes: int = 0
    total_packages: int = 0
    total_loc: int = 0
    avg_complexity: float = 0.0
    god_classes: int = 0
    avg_bug_probability: float | None = None

# Input from frontend
class StartAnalysisRequest(BaseModel):
    """
    Request sent by the frontend to start a backend analysis job
    """
    project_id: str
    commit_hash: str
    analysis_type: Literal["design_smells", "bug_prediction"]

class AnalysisCreate(BaseModel):
    """
    Analysis object saved into database
    """
    project_id: str
    commit_hash: str
    analysis_type: Literal["design_smells", "bug_prediction"]

    summary: AnalysisSummary
    classes: list[ClassMetric] = Field(default_factory=list)
    packages: list[PackageMetric] = Field(default_factory=list)
    clusters: list[ClusterMetric] = Field(default_factory=list)
    class_couplings: list[ClassCouplingMetric] = Field(default_factory=list)
