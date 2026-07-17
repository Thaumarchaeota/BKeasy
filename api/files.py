from fastapi import APIRouter

from services.files import list_annual_files

router = APIRouter()


@router.get("/files")
def get_files():
    return list_annual_files()
