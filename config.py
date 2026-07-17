from pathlib import Path

ACCOUNTS_DIR = Path("bill/accounts")
ANNUAL_DIR = Path("bill/Annual")


def annual_file(year: int, suffix: str) -> Path:
    return ANNUAL_DIR / str(year) / f"{year}_{suffix}.bean"
