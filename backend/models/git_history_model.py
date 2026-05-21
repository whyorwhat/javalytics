from pydantic import BaseModel, Field

class ChangedJavaFile(BaseModel):
    """
    Java file changed in a commit with parsed class/package info
    """

    path: str
    class_name: str | None = None
    package_name: str | None = None
    declaration_type: str | None = None     # class, interface, enum


class CommitHistoryItem(BaseModel):
    """
    One commit with changed Java files
    """

    commit_hash: str
    datetime: str
    files_changed_count: int
    files: list[ChangedJavaFile] = Field(default_factory=list)


class CommitHistoryResponse(BaseModel):
    """
    Commit history for one imported project
    """

    project_id: str
    commits: list[CommitHistoryItem] = Field(default_factory=list)