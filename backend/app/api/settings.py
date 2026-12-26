"""API cài đặt lưu trữ: chọn thư mục thư viện (ổ máy, ổ mạng, thư mục Google Drive for Desktop)."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app import db
from app.library import bodies, measured, people, sizes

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


class SizeRowIn(BaseModel):
    S: float | None = Field(None, gt=0, le=300)
    M: float | None = Field(None, gt=0, le=300)
    L: float | None = Field(None, gt=0, le=300)
    XL: float | None = Field(None, gt=0, le=300)


class SizeTableIn(BaseModel):
    """Flat width (cm) per size for each piece type; a missing size stays empty."""

    body: SizeRowIn = SizeRowIn()
    polo: SizeRowIn = SizeRowIn()
    cuff: SizeRowIn = SizeRowIn()


@router.get("/sizes")
def get_sizes() -> dict:
    return sizes.load()


@router.put("/sizes")
def set_sizes(body: SizeTableIn) -> dict:
    try:
        return sizes.save(body.model_dump())
    except OSError as exc:
        raise HTTPException(400, f"Không ghi được bảng size: {exc.strerror or exc}") from exc


@router.get("/bodies")
def get_bodies() -> dict:
    return bodies.load()


@router.put("/bodies")
def set_bodies(table: dict) -> dict:
    """Mannequin standard and edited measurements; unknown keys and out-of-range numbers are dropped."""
    try:
        return bodies.save(table)
    except OSError as exc:
        raise HTTPException(400, f"Không ghi được bảng số đo: {exc.strerror or exc}") from exc


def _people(run) -> list:
    try:
        return run()
    except (OSError, ValueError) as exc:
        raise HTTPException(400, f"Không đọc hoặc ghi được danh sách người đã lưu: {exc}") from exc


@router.get("/people")
def get_people() -> list:
    return _people(people.load)


@router.post("/people")
def remember_person(person: dict) -> list:
    return _people(lambda: people.remember(person))


@router.post("/people/adopt")
def adopt_people(items: list[dict]) -> list:
    """Move a browser's own list into the library folder."""
    return _people(lambda: people.adopt(items))


@router.post("/people/forget")
def forget_person(body: dict) -> list:
    return _people(lambda: people.forget(str(body.get("name") or "")))


def _measured(run) -> list:
    try:
        return run()
    except (OSError, ValueError) as exc:
        raise HTTPException(400, f"Không đọc hoặc ghi được số đo thật: {exc}") from exc


@router.get("/measured")
def get_measured() -> list:
    return _measured(measured.load)


@router.post("/measured")
def add_measured(row: dict) -> list:
    """One knitted piece laid flat: needles, rows and its real width and height in cm."""
    return _measured(lambda: measured.add(row))


@router.post("/measured/forget")
def forget_measured(body: dict) -> list:
    return _measured(lambda: measured.forget(str(body.get("id") or "")))
