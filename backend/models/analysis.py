from pydantic import BaseModel
from typing import List
from models.class_metrics import ClassMetrics

class Analysis(BaseModel):

    project_id: str

    commit_hash: str

    total_classes: int
    total_packages: int

    class_metrics: List[ClassMetrics]