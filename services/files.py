from pathlib import Path

from config import ANNUAL_DIR


def list_annual_files() -> list[dict[str, str]]:
    files = []
    for path in sorted(ANNUAL_DIR.rglob("*.bean")):
        rel = path.relative_to(ANNUAL_DIR).as_posix()
        files.append({"id": rel, "label": rel})
    return files


def resolve_target_file(target_id: str) -> Path:
    allowed = {f["id"] for f in list_annual_files()}
    if target_id not in allowed:
        raise ValueError("无效的写入目标")
    path = (ANNUAL_DIR / target_id).resolve()
    annual_root = ANNUAL_DIR.resolve()
    if annual_root not in path.parents:
        raise ValueError("无效的写入目标")
    return path
