import os
import shutil
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from uuid import uuid4
import httpx
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError
from app.config import REPOSITORY_ROOT
from models.project_model import ProjectCreate, ProjectSummary
from app.services.project_service import create_project, delete_project
from app.services.git_history_service import get_commit_history
from app.services.repository_browser_service import index_repository_code
from app.services.benchmark_service import update_project_benchmarks
from database.mongodb import projects_collection
from bson import ObjectId

github_api_url = os.getenv("GITHUB_API_URL", "https://api.github.com")


def normalize_public_github_url(raw_url: str) -> tuple[str, str]:
    parsed = urlparse(raw_url.strip())

    # link must be https and from github.com
    if parsed.scheme != "https" or parsed.netloc.lower() != "github.com":
        raise HTTPException(
            status_code=400,
            detail="Only HTTPS and GitHub URLs are supported.",
        )

    # path is "/user/repo-name"
    parts = [part for part in parsed.path.split("/") if part]
    if len(parts) < 2:
        raise HTTPException(status_code=400, detail="GitHub URL must include an owner and repository name.")

    owner = parts[0]
    repository = parts[1].removesuffix(".git")
    if not owner or not repository:
        raise HTTPException(status_code=400, detail="GitHub URL must include an owner and repository name.")

    clone_url = f"https://github.com/{owner}/{repository}.git"
    repository_name = f"{owner}/{repository}"
    return clone_url, repository_name


def get_github_headers() -> dict[str, str]:
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "javalytics",
    }

    token = os.getenv("GITHUB_TOKEN")
    if token:
        # Optional token helps with GitHub rate limits during demos.
        headers["Authorization"] = f"Bearer {token}"

    return headers


def get_commit_count_from_response(response: httpx.Response) -> int:
    """
    Use page number to get the total number of commits
    """
    if response.status_code == 409:
        # GitHub returns 409 for empty repositories.
        return 0

    link_header = response.headers.get("Link", "")
    for link in link_header.split(","):
        if 'rel="last"' not in link:
            continue

        url = link.split(";", 1)[0].strip()[1:-1]
        query = parse_qs(urlparse(url).query)
        return int(query.get("page", [1])[0])

    return len(response.json())


async def get_github_repository_metadata(owner: str, repository: str) -> dict:
    headers = get_github_headers()

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            # Pull the repo info first because it gives us the default branch.
            repo_response = await client.get(
                f"{github_api_url}/repos/{owner}/{repository}",
                headers=headers,
            )

            if repo_response.status_code == 404:
                raise HTTPException(status_code=404, detail="GitHub repository not found.")

            if repo_response.status_code >= 400:
                raise HTTPException(status_code=502, detail="GitHub API request failed.")

            repo_data = repo_response.json()

            # Languages are stored separately by the GitHub API.
            languages_response = await client.get(
                f"{github_api_url}/repos/{owner}/{repository}/languages",
                headers=headers,
            )

            if languages_response.status_code >= 400:
                raise HTTPException(status_code=502, detail="GitHub languages API request failed.")

            # Ask for one commit per page, then read the last page number.
            commits_response = await client.get(
                f"{github_api_url}/repos/{owner}/{repository}/commits",
                headers=headers,
                params={
                    "sha": repo_data["default_branch"],
                    "per_page": 1,
                },
            )

            if commits_response.status_code >= 400 and commits_response.status_code != 409:
                raise HTTPException(status_code=502, detail="GitHub commits API request failed.")
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Could not reach GitHub API.") from exc

    languages = languages_response.json()
    commit_count = get_commit_count_from_response(commits_response)

    return {
        "project_name": repo_data["full_name"],
        "github_url": repo_data["html_url"],
        "default_branch": repo_data["default_branch"],
        "language": repo_data.get("language") or next(iter(languages), "Unknown"),
        "languages": languages,
        "description": repo_data.get("description"),
        "stars": repo_data.get("stargazers_count", 0),
        "forks": repo_data.get("forks_count", 0),
        "commits": commit_count,
        "issues": repo_data.get("open_issues_count", 0),
    }


def get_default_branch(repository_path: Path) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(repository_path), "symbolic-ref", "--short", "refs/remotes/origin/HEAD"],
            check=True,
            capture_output=True,
            text=True,
        )
    except (FileNotFoundError, subprocess.CalledProcessError):
        return "main"

    branch = result.stdout.strip()
    return branch.removeprefix("origin/") or "main"


async def import_public_github_repository(raw_url: str, repository_root: Path = REPOSITORY_ROOT) -> ProjectSummary:
    # validate user input and convert it into a safe clone url
    clone_url, repository_name = normalize_public_github_url(raw_url)
    owner, repository = repository_name.split("/", 1)
    metadata = await get_github_repository_metadata(owner, repository)
    import_id = uuid4().hex    # temporary id used until MongoDB creates the project id
    target_dir = repository_root / import_id
    target_dir.parent.mkdir(parents=True, exist_ok=True)

    try:
        subprocess.run(
            ["git", "clone", clone_url, str(target_dir)],   # get full commit history
            check=True,             # if git fails returns CalledProcessError
            capture_output=True,    # capture errors returning stdout/stderr
            text=True,
            timeout=180,
            env={                   # disable git credential prompts (only public repo are allowed)
                **os.environ,
                "GIT_TERMINAL_PROMPT": "0",
                "GIT_ASKPASS": "echo",
            },
        )
    # git not installed
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail="Git command line is not available.") from exc
    # clone took too long
    except subprocess.TimeoutExpired as exc:
        shutil.rmtree(target_dir, ignore_errors=True)
        raise HTTPException(status_code=504, detail="Repository checkout timed out.") from exc
    # git ran but failed
    except subprocess.CalledProcessError as exc:
        # remove partial folder result
        shutil.rmtree(target_dir, ignore_errors=True)
        stderr = (exc.stderr or "").strip()
        detail = "Could not checkout the repository. Make sure it is public and the URL is correct."
        if stderr:
            detail = f"{detail} Git said: {stderr}"
        raise HTTPException(status_code=400, detail=detail) from exc

    default_branch = metadata["default_branch"] or get_default_branch(target_dir)
    github_url = metadata["github_url"]

    try:
        project_id = await create_project(
            ProjectCreate(
                repository_name=metadata["project_name"],
                github_url=github_url,
                default_branch=default_branch,
                languages=metadata["languages"],
                description=metadata["description"],
                stars=metadata["stars"],
                forks=metadata["forks"],
                commits=metadata["commits"],
                issues=metadata["issues"],
            )
        )
    except DuplicateKeyError as exc:
        # The database has a unique index for GitHub URLs.
        shutil.rmtree(target_dir, ignore_errors=True)
        raise HTTPException(status_code=409, detail="This GitHub repository has already been imported.") from exc
    except Exception:
        shutil.rmtree(target_dir, ignore_errors=True)
        raise

    project_dir = repository_root / project_id
    if project_dir.exists():
        # This should be rare, but it protects an existing checkout from being overwritten.
        shutil.rmtree(target_dir, ignore_errors=True)
        await delete_project(project_id)
        raise HTTPException(status_code=409, detail="A project checkout already exists for this imported project.")

    try:
        target_dir.rename(project_dir)
    except OSError as exc:
        shutil.rmtree(target_dir, ignore_errors=True)
        await delete_project(project_id)
        raise HTTPException(status_code=500, detail="Could not finalize the imported repository checkout.") from exc

    # fetch commit history
    commit_history = get_commit_history(project_id, limit=100)

    # index files into elasticsearch
    # Search in the code browser depends on this index.
    index_repository_code(project_id)

    # save into mongo
    await projects_collection.update_one(
        {"_id": ObjectId(project_id)},
        {
            "$set": {
                "commit_history": commit_history.model_dump(),
            }
        },
    )
    await update_project_benchmarks(project_id, commit_history.model_dump())

    return ProjectSummary(
        project_id=project_id,
        repository_name=repository_name,
        github_url=github_url,
        default_branch=default_branch,
        languages=list(metadata["languages"].keys()),
        description=metadata["description"],
        stars=metadata["stars"],
        forks=metadata["forks"],
        commits=metadata["commits"],
        issues=metadata["issues"],
        source_path=str(project_dir),
    )
