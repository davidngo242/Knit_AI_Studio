import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import db
from app.api import ai, commands, dat, export, grid, library, machines, projects, settings, shaping, subpatterns

log = logging.getLogger("knitai")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        moved = db.migrate_legacy_db()
        if moved:
            log.info("Đã chuyển %d mẫu từ DB cũ sang thư mục thư viện", moved)
    except Exception:  # noqa: BLE001 - lỗi chuyển dữ liệu không được chặn app khởi động
        log.exception("Chuyển dữ liệu từ DB cũ lỗi")
    yield

app = FastAPI(title="KnitAI Studio API", version="0.3.0", lifespan=lifespan)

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
app.include_router(export.router)
app.include_router(library.router)
app.include_router(subpatterns.router)
app.include_router(shaping.router)
app.include_router(settings.router)
app.include_router(commands.router)
app.include_router(dat.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
