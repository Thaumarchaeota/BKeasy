from fastapi import APIRouter

from services.accounts import list_accounts

router = APIRouter()


@router.get("/accounts")
def get_accounts():
    return list_accounts()
