"""API thư viện mẫu (EX6, IN3): CRUD trên kho thư mục local-first (app.db), khóa mẫu giữa các máy."""

from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel, Field, field_validator

from app import db

router = APIRouter(prefix="/api/projects", tags=["projects"])

Status = Literal["Nháp", "Đã xuất"]
MAX_DATA_CHARS = 12_000_000


class ProjectIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    customer: str = Field("", max_length=120)
    gauge: Literal["7G", "12G"]
    piece: Literal["polo", "cuff", "body", "vest", "uneck", "vneck"]
    wcm: float = Field(gt=0, le=200)
    hcm: float = Field(gt=0, le=200)
    needles: int = Field(ge=1, le=2000)
    rows: int = Field(ge=1, le=4000)
    status: Status = "Nháp"
    tags: list[str] = Field(default_factory=list, max_length=12)
    origin: str = Field("", max_length=300)
    thumb: str = Field("", max_length=400_000, description="Ảnh thu nhỏ data:image/png;base64,…")
    data: dict[str, Any] = Field(description="Dữ liệu dự án của frontend: lưới gốc, bảng màu, mặt nạ, chỉnh sửa")

    @field_validator("thumb")
    @classmethod
    def _thumb_is_png(cls, v: str) -> str:
        if v and not v.startswith("data:image/png;base64,"):
            raise ValueError("thumb phải là ảnh PNG dạng data URL")
        return v

    @field_validator("data")
    @classmethod
    def _data_size(cls, v: dict) -> dict:
        if len(str(v)) > MAX_DATA_CHARS:
            raise ValueError("Dữ liệu dự án quá lớn")
        return v


class ProjectPatch(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=120)
    customer: str | None = Field(None, max_length=120)
    status: Status | None = None
    tags: list[str] | None = Field(None, max_length=12)
    thumb: str | None = Field(None, max_length=400_000)
    data: dict[str, Any] | None = None


@router.get("")
def list_projects(q: str = Query("", max_length=100), gauge: Literal["7G", "12G"] | None = None,
                  sort: Literal["new", "name"] = "new") -> list[dict]:
    return db.list_projects(q.strip(), gauge, sort)


@router.post("", status_code=201)
def create_project(p: ProjectIn) -> dict:
    return db.create_project(p.model_dump())


@router.get("/{pid}")
def get_project(pid: str) -> dict:
    rec = db.get_project(pid)
    if rec is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return rec


@router.put("/{pid}")
def update_project(pid: str, p: ProjectPatch) -> dict:
    fields = p.model_dump(exclude_none=True)
    if "thumb" in fields:
        ProjectIn._thumb_is_png(fields["thumb"])
    rec = db.update_project(pid, fields)
    if rec is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return rec


@router.delete("/{pid}", status_code=204)
def delete_project(pid: str) -> Response:
    if not db.delete_project(pid):
        raise HTTPException(404, "Không tìm thấy mẫu")
    return Response(status_code=204)


class LockIn(BaseModel):
    force: bool = False


@router.post("/{pid}/lock")
def lock_project(pid: str, body: LockIn | None = None) -> dict:
    """Đánh dấu máy này đang mở mẫu. Máy khác đang mở thì trả ok=false kèm máy đó (trừ khi force)."""
    res = db.acquire_lock(pid, force=bool(body and body.force))
    if res is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return res


@router.delete("/{pid}/lock", status_code=204)
def unlock_project(pid: str) -> Response:
    if not db.release_lock(pid):
        raise HTTPException(404, "Không tìm thấy mẫu")
    return Response(status_code=204)
