from pathlib import Path


IGNORED_DIRS = {
    ".git",
    "target",
    "build",
    ".gradle",
    ".idea",
    "__pycache__",
}


def is_ignored_java_file(path: Path) -> bool:
    return any(part in IGNORED_DIRS for part in path.parts)


def full_class_name(package: str | None, class_name: str) -> str:
    if package:
        return f"{package}.{class_name}"
    return class_name