import os
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPOSITORY_ROOT = (BACKEND_ROOT / os.getenv("REPOSITORY_ROOT", "repositories")).resolve()
