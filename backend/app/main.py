import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import db
from app.api import (
    ai,
    commands,
    dat,
    export,
    grid,
    knowledge,
    library,
    machines,
    motifs,
    programs,
    projects,
    settings,
    shaping,
    subpatterns,
)

log = logging.getLogger("knitai")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        moved = db.migrate_legacy_db()
        if moved:
            log.info("Đã chuyển %d mẫu từ DB cũ sang thư mục thư viện", moved)
    except Exception:
        log.exception("Chuyển dữ liệu từ DB cũ lỗi")
    yield

app = FastAPI(title="KnitAI Studio API", version="0.3.0", lifespan=lifespan)



@app.exception_handler(RequestValidationError)
async def _validation_error(request: Request, exc: RequestValidationError):
    """/api/dat/*: detail là chuỗi tiếng Việt (UI-008); các đường khác giữ dạng mặc định."""
    if not request.url.path.startswith("/api/dat/"):
        return JSONResponse({"detail": jsonable_encoder(exc.errors())}, status_code=422)
    fields = ", ".join(dict.fromkeys(str(e["loc"][-1]) for e in exc.errors()))
    return JSONResponse({"detail": f"Tham số không hợp lệ hoặc thiếu: {fields}"}, status_code=422)


app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get(
        "KNITAI_CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(","),
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Package-Name"],
)

app.include_router(machines.router)
app.include_router(grid.router)
app.include_router(ai.router)
app.include_router(projects.router)
app.include_router(programs.router)
app.include_router(programs.new_router)
app.include_router(export.router)
app.include_router(library.router)
app.include_router(subpatterns.router)
app.include_router(shaping.router)
app.include_router(settings.router)
app.include_router(commands.router)
app.include_router(dat.router)
app.include_router(knowledge.router)
app.include_router(motifs.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
