from pydantic import BaseModel
from java_class_model import JavaClass


class JavaClassBugPrediction(BaseModel):
    class_name: str
    package: str | None = None
    bug_probability: float


class JavaPackageBugPrediction(BaseModel):
    package: str
    avg_bug_probability: float
    class_count: int


class BugPredictionDashboard(BaseModel):
    classes: list[JavaClass]
    class_predictions: list[JavaClassBugPrediction]
    package_predictions: list[JavaPackageBugPrediction]

    precision_recall: list[dict] = []
    feature_importance: dict[str, float] = {}