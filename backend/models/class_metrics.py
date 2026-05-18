from pydantic import BaseModel

class ClassMetrics(BaseModel):
    class_name: str
    package_name: str

    loc: int
    methods: int
    attributes: int

    coupling: float

    cyclomatic_complexity: float

    bug_probability: float

    num_conditions: int
    num_loops: int
    num_catches: int
    imported_dependencies: int