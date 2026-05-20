from pydantic import BaseModel, Field
from typing import Optional

"""
Raw extracted data from the Java source code
"""


class JavaMethod(BaseModel):
    name: str
    used_methods: list[str] = []
    used_attributes: list[str] = []


class JavaClass(BaseModel):
    name: str
    package: Optional[str] = None
    loc: int = 0
    methods: list[JavaMethod] = []
    attributes: list[str] = []
    imports: list[str] = []

    conditions: int = 0      # if/switch
    loops: int = 0           # for/while/do
    exceptions: int = 0      # catch/throw
    change_frequency: Optional[int] = None

    @property
    def n_methods(self) -> int:
        return len(self.methods)

    @property
    def n_attributes(self) -> int:
        return len(self.attributes)

    @property
    def n_imports(self) -> int:
        return len(self.imports)

    @property
    def cyclomatic_complexity(self) -> int:
        return 1 + self.conditions + self.loops