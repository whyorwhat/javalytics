import os
import shutil
import subprocess
from pathlib import Path
from urllib.parse import urlparse
from uuid import uuid4
from fastapi import HTTPException
from config import REPOSITORY_ROOT
from schemas import RepositoryImportResponse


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


def import_public_github_repository(raw_url: str, repository_root: Path = REPOSITORY_ROOT) -> RepositoryImportResponse:
    # validate user input and convert it into a safe clone url
    clone_url, repository_name = normalize_public_github_url(raw_url)
    project_id = uuid4().hex    # create id for the project
    target_dir = repository_root / project_id
    target_dir.parent.mkdir(parents=True, exist_ok=True)

    try:
        subprocess.run(
            ["git", "clone", "--depth", "1", clone_url, str(target_dir)],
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

    return RepositoryImportResponse(
        project_id=project_id,
        repository_name=repository_name,
        github_url=clone_url.removesuffix(".git"),
        source_path=str(target_dir),
    )
