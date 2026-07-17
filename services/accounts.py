import re
from config import ACCOUNTS_DIR

OPEN_RE = re.compile(r"^\d{4}-\d{2}-\d{2}\s+open\s+(\S+)")


def list_accounts() -> dict[str, list[str]]:
    groups: dict[str, list[str]] = {
        "expenses": [],
        "income": [],
        "assets": [],
        "liabilities": [],
    }
    for path in sorted(ACCOUNTS_DIR.glob("*.bean")):
        for line in path.read_text(encoding="utf-8").splitlines():
            m = OPEN_RE.match(line.strip())
            if not m:
                continue
            name = m.group(1)
            if name.startswith("Expenses:"):
                groups["expenses"].append(name)
            elif name.startswith("Income:"):
                groups["income"].append(name)
            elif name.startswith("Assets:"):
                groups["assets"].append(name)
            elif name.startswith("Liabilities:"):
                groups["liabilities"].append(name)
    for key in groups:
        groups[key].sort()
    return groups


def all_accounts() -> list[str]:
    groups = list_accounts()
    merged = (
        groups["expenses"]
        + groups["income"]
        + groups["assets"]
        + groups["liabilities"]
    )
    return sorted(set(merged))
