from pydantic import BaseModel
from java_class_model import JavaClass
from analysis_model import ClassCoupling, Cluster, GodClassResult


class DesignSmellDashboard(BaseModel):
    classes: list[JavaClass]
    clusters: list[Cluster]
    god_classes: list[GodClassResult]
    couplings: list[ClassCoupling]