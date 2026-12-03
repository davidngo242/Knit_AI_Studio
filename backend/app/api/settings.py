"""API cài đặt lưu trữ: chọn thư mục thư viện (ổ máy, ổ mạng, thư mục Google Drive for Desktop)."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app import db

router = APIRouter(prefix="/api/settings", tags=["settings"])


class StorageIn(BaseModel):
    library_dir: str = Field(min_length=3, max_length=500)


@router.get("/storage")
def get_storage() -> dict:
    return db.storage_info()


@router.put("/storage")
def set_storage(body: StorageIn) -> dict:
    try:
        db.set_library_dir(body.library_dir.strip())
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    return db.storage_info()


@router.post("/storage/reindex")
def reindex() -> dict:
    """Dựng lại chỉ mục từ thư mục thư viện (khi chỉ mục lệch hoặc hỏng)."""
    return {"count": db.rebuild_index(), **db.storage_info()}
