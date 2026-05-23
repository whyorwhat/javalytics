import hashlib
import os
from pathlib import Path
from dotenv import load_dotenv
from elasticsearch import Elasticsearch
from fastapi import HTTPException
from app.config import REPOSITORY_ROOT

load_dotenv(".env")

INDEX_NAME = os.getenv("ELASTICSEARCH_CODE_INDEX", "javalytics_code_files")
IGNORED_DIRS = {".git", ".idea", ".vscode", "__pycache__", "build", "dist", "node_modules", "target"}
TEXT_EXTENSIONS = {
    ".css", ".gradle", ".html", ".java", ".js", ".json", ".jsx", ".kt", ".md",
    ".properties", ".py", ".scala", ".sh", ".sql", ".ts", ".tsx", ".txt", ".xml",
    ".yaml", ".yml",
}


def repo_root(project_id: str) -> Path:
    path = (REPOSITORY_ROOT / project_id).resolve()
    if not path.is_dir() or REPOSITORY_ROOT.resolve() not in path.parents:
        raise HTTPException(status_code=404, detail="Repository not found.")
    return path


def repo_path(project_id: str, path: str = "") -> Path:
    root = repo_root(project_id)
    target = (root / path).resolve()
    # Resolve before checking parents so "../" cannot escape the imported repo.
    if target != root and root not in target.parents:
        raise HTTPException(status_code=400, detail="Invalid repository path.")
    return target


def language(path: str) -> str:
    return {
        ".css": "css",
        ".html": "html",
        ".java": "java",
        ".js": "javascript",
        ".json": "json",
        ".jsx": "javascript",
        ".kt": "kotlin",
        ".md": "markdown",
        ".py": "python",
        ".scala": "scala",
        ".sh": "shell",
        ".sql": "sql",
        ".ts": "typescript",
        ".tsx": "typescript",
        ".xml": "xml",
        ".yaml": "yaml",
        ".yml": "yaml",
    }.get(Path(path).suffix.lower(), "plaintext")


def es() -> Elasticsearch:
    return Elasticsearch(
        os.getenv("ELASTICSEARCH_URL", "https://localhost:9200"),
        basic_auth=(os.getenv("ELASTICSEARCH_USERNAME", "elastic"), os.getenv("ELASTICSEARCH_PASSWORD")),
        verify_certs=os.getenv("ELASTICSEARCH_VERIFY_CERTS", "true").lower() == "true",
        request_timeout=10,
    )


def list_directory(project_id: str, path: str = "") -> dict:
    root = repo_root(project_id)
    directory = repo_path(project_id, path)
    if not directory.is_dir():
        raise HTTPException(status_code=400, detail="Path is not a directory.")

    items = []
    for child in directory.iterdir():
        if child.name in IGNORED_DIRS:
            continue
        items.append({
            "name": child.name,
            "path": child.relative_to(root).as_posix(),
            "type": "directory" if child.is_dir() else "file",
        })

    return {
        "path": path,
        "items": sorted(items, key=lambda item: (item["type"] != "directory", item["name"].lower())),
    }


def read_file(project_id: str, path: str) -> dict:
    file_path = repo_path(project_id, path)
    if not file_path.is_file():
        raise HTTPException(status_code=400, detail="Path is not a file.")

    return {
        "path": path,
        "language": language(path),
        "content": file_path.read_text(encoding="utf-8", errors="replace"),
    }


def index_repository_code(project_id: str):
    root = repo_root(project_id)
    client = es()
    if not client.indices.exists(index=INDEX_NAME):
        client.indices.create(index=INDEX_NAME)

    for current_root, dirnames, filenames in os.walk(root):
        # Mutating dirnames in place tells os.walk not to descend into generated
        # folders, which keeps indexing fast and avoids a lot of useless matches.
        dirnames[:] = [name for name in dirnames if name not in IGNORED_DIRS]
        for filename in filenames:
            file_path = Path(current_root) / filename
            relative_path = file_path.relative_to(root).as_posix()
            if file_path.suffix.lower() not in TEXT_EXTENSIONS or file_path.stat().st_size > 1_000_000:
                continue

            content = file_path.read_text(encoding="utf-8", errors="replace")
            document_id = hashlib.sha1(f"{project_id}:{relative_path}".encode()).hexdigest()
            client.index(
                index=INDEX_NAME,
                id=document_id,
                document={
                    "project_id": project_id,
                    "path": relative_path,
                    "name": file_path.name,
                    "language": language(relative_path),
                    "content": content,
                },
            )

    client.indices.refresh(index=INDEX_NAME)


def search_code(project_id: str, query: str, limit: int = 25) -> dict:
    response = es().search(
        index=INDEX_NAME,
        size=min(limit, 50),
        query={
            "bool": {
                "filter": [{"term": {"project_id": project_id}}],
                "must": [{"multi_match": {"query": query, "fields": ["path^3", "name^4", "content"]}}],
            }
        },
        highlight={"fields": {"content": {"fragment_size": 140, "number_of_fragments": 1}}},
    )

    return {
        "results": [
            {
                "path": hit["_source"]["path"],
                "language": hit["_source"]["language"],
                "preview": " ".join(hit.get("highlight", {}).get("content", [])),
            }
            for hit in response["hits"]["hits"]
        ]
    }
