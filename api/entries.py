from typing import Literal

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from services.ledger import add_advanced_entry, add_entry, parse_entry_date

router = APIRouter()


class Posting(BaseModel):
    account: str
    amount: float


class EntryRequest(BaseModel):
    type: Literal["expense", "income", "transfer", "advanced"]
    account1: str = ""
    account2: str = ""
    amount: float = 0
    date: str = ""
    transaction_account: str = ""
    remark: str = ""
    target_file: str | None = None
    postings: list[Posting] | None = None


@router.post("/entries")
def create_entry(req: EntryRequest):
    try:
        entry_date = parse_entry_date(req.date)
        if req.type == "advanced":
            path = add_advanced_entry(
                req.target_file or "",
                [p.model_dump() for p in (req.postings or [])],
                req.transaction_account,
                req.remark,
                entry_date,
            )
        else:
            path = add_entry(
                req.type,
                req.account1,
                req.account2,
                req.amount,
                req.transaction_account,
                req.remark,
                entry_date,
            )
    except ValueError as e:
        return JSONResponse(status_code=400, content={"ok": False, "error": str(e)})
    return {"ok": True, "file": path}
