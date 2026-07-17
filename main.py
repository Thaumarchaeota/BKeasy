from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api.accounts import router as accounts_router
from api.entries import router as entries_router
from api.files import router as files_router

app = FastAPI()
app.include_router(entries_router, prefix="/api")
app.include_router(accounts_router, prefix="/api")
app.include_router(files_router, prefix="/api")
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def index():
    return FileResponse("static/index.html")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
