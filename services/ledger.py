from datetime import date, datetime

from config import annual_file
from services.files import resolve_target_file


def parse_entry_date(value: str) -> date:
    if not value:
        return date.today()
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise ValueError("日期格式须为 YYYY-MM-DD")


def _line(account: str, amount: float) -> str:
    sign = "-" if amount < 0 else ""
    return f"    {account:<30} {sign}{abs(amount)} CNY"


TYPE_SUFFIX = {
    "expense": "exp",
    "income": "inc",
    "transfer": "trans",
}


def add_entry(
    entry_type: str,
    account1: str,
    account2: str,
    amount: float,
    transaction_account: str,
    remark: str,
    entry_date: date,
) -> str:
    if entry_type not in TYPE_SUFFIX:
        raise ValueError("Invalid entry type")
    if account1 == account2:
        raise ValueError("账户不能相同")
    if amount <= 0:
        raise ValueError("金额必须大于0")

    header = f'{entry_date} * "{transaction_account}" "{remark}"\n'
    if entry_type == "expense":
        body = f"{_line(account2, -amount)}\n{_line(account1, amount)}\n"
    elif entry_type == "income":
        body = f"{_line(account1, -amount)}\n{_line(account2, amount)}\n"
    else:
        body = f"{_line(account1, -amount)}\n{_line(account2, amount)}\n"

    target = annual_file(entry_date.year, TYPE_SUFFIX[entry_type])
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("a", encoding="utf-8") as f:
        f.write(f"\n{header}{body}")
    return str(target)


def add_advanced_entry(
    target_id: str,
    postings: list[dict],
    transaction_account: str,
    remark: str,
    entry_date: date,
) -> str:
    if not 3 <= len(postings) <= 6:
        raise ValueError("分录数量须为 3~6 行")

    total = 0.0
    body_lines = []
    for p in postings:
        account = p.get("account", "").strip()
        amount = p.get("amount", 0)
        if not account:
            raise ValueError("账户不能为空")
        if amount == 0:
            raise ValueError("金额不能为 0")
        total += amount
        body_lines.append(_line(account, amount))

    if abs(total) > 0.001:
        raise ValueError(f"分录未配平，合计 {total:.2f} CNY")

    target = resolve_target_file(target_id)
    header = f'{entry_date} * "{transaction_account}" "{remark}"\n'
    body = "\n".join(body_lines) + "\n"
    with target.open("a", encoding="utf-8") as f:
        f.write(f"\n{header}{body}")
    return str(target)
