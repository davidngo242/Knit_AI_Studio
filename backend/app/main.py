import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import ai, export, grid, library, machines, projects, subpatterns

app = FastAPI(title="KnitAI Studio API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("KNITAI_CORS_ORIGINS", "http://localhost:3000").split(","),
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


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
