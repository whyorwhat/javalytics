import subprocess
from pathlib import Path
import javalang
from fastapi import HTTPException
from app.config import REPOSITORY_ROOT
from models.git_history_model import ChangedJavaFile, CommitHistoryItem,CommitHistoryResponse


def run_git_command(repository_path: Path, args: list[str]) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(repository_path), *args],
            check=True,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail="Git command line is not available.") from exc
    except subprocess.CalledProcessError as exc:
        detail = (exc.stderr or "Git command failed.").strip()
        raise HTTPException(status_code=500, detail=detail) from exc

    return result.stdout


def parse_java_file_metadata(file_content: str) -> tuple[str | None, str | None, str | None]:
    """
    Extract package name, top-level class/interface/enum name, and declaration type
    Inner classes are ignored.
    """
    try:
        tree = javalang.parse.parse(file_content)
    except Exception:
        return None, None, None

    package_name = tree.package.name if tree.package else None

    for type_decl in tree.types:
        if isinstance(type_decl, javalang.tree.ClassDeclaration):
            return package_name, type_decl.name, "class"

        if isinstance(type_decl, javalang.tree.InterfaceDeclaration):
            return package_name, type_decl.name, "interface"

        if isinstance(type_decl, javalang.tree.EnumDeclaration):
            return package_name, type_decl.name, "enum"

    return package_name, None, None


def get_file_content_at_commit(
    repository_path: Path,
    commit_hash: str,
    file_path: str,
) -> str | None:
    try:
        return run_git_command(
            repository_path,
            ["show", f"{commit_hash}:{file_path}"],
        )
    except HTTPException:
        return None


def get_changed_files_for_commit(repository_path: Path, commit_hash: str) -> list[str]:
    output = run_git_command(
        repository_path,
        [
            "diff-tree",
            "--no-commit-id",
            "--name-only",
            "-r",
            commit_hash,
        ],
    )

    return [
        line.strip()
        for line in output.splitlines()
        if line.strip()
    ]


def get_commit_history(project_id: str, limit: int = 100) -> CommitHistoryResponse:
    repository_path = REPOSITORY_ROOT / project_id

    if not repository_path.exists():
        raise HTTPException(status_code=404, detail="Repository checkout not found.")

    log_output = run_git_command(
        repository_path,
        [
            "log",
            f"-n{limit}",
            "--pretty=format:%H|%cI",
        ],
    )

    commits: list[CommitHistoryItem] = []

    for line in log_output.splitlines():
        if not line.strip():
            continue

        commit_hash, commit_datetime = line.split("|", 1)

        changed_paths = get_changed_files_for_commit(repository_path, commit_hash)

        java_paths = [
            path
            for path in changed_paths
            if path.endswith(".java")
        ]

        changed_java_files: list[ChangedJavaFile] = []

        for file_path in java_paths:
            content = get_file_content_at_commit(
                repository_path,
                commit_hash,
                file_path,
            )

            package_name = None
            class_name = None
            declaration_type = None

            if content:
                package_name, class_name, declaration_type = parse_java_file_metadata(content)

            if not class_name:
                class_name = Path(file_path).stem

            changed_java_files.append(
                ChangedJavaFile(
                    path=file_path,
                    class_name=class_name,
                    package_name=package_name,
                    declaration_type=declaration_type,
                )
            )

        commits.append(
            CommitHistoryItem(
                commit_hash=commit_hash,
                datetime=commit_datetime,
                files_changed_count=len(changed_paths),
                files=changed_java_files,
            )
        )

    return CommitHistoryResponse(
        project_id=project_id,
        commits=commits,
    )