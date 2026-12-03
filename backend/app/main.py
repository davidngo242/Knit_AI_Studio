import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import export, grid, library, machines, subpatterns

app = FastAPI(title="KnitAI Studio API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("KNITAI_CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(machines.router)
app.include_router(grid.router)
app.include_router(export.router)
app.include_router(library.router)
app.include_router(subpatterns.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
