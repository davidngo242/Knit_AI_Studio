"""API thư viện lưới thô: CRUD, tìm/lọc theo cỡ kim + thẻ, nhân bản để biến tấu.

Dùng chung kho mẫu local-first với /api/projects (xem app.db), không có DB riêng.
"""

from __future__ import annotations

import re

from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel, Field, field_validator, model_validator

from app.config import load_machines
from app.library import store

router = APIRouter(prefix="/api/library", tags=["library"])

MAX_GRID_CELLS = 400_000
MAX_PALETTE = 256
_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def _check_gauge(g: str) -> str:
    if load_machines().get(g) is None:
        raise ValueError(f"Cỡ kim '{g}' không có trong presets")
    return g


def _check_grid_palette(grid: list[list[int]], palette: list[str]) -> None:
    w = len(grid[0])
    if w == 0 or any(len(r) != w for r in grid):
        raise ValueError("Các hàng của lưới phải cùng độ dài > 0")
    if len(grid) * w > MAX_GRID_CELLS:
        raise ValueError("Lưới quá lớn")
    lo = min(min(r) for r in grid)
    hi = max(max(r) for r in grid)
    if lo < 0 or hi >= len(palette):
        raise ValueError("Chỉ số màu phải nằm trong bảng màu")


class PatternIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    gauge: str
    grid: list[list[int]] = Field(min_length=1)
    palette: list[str] = Field(min_length=1, max_length=MAX_PALETTE)
    tags: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("gauge")
    @classmethod
    def _g(cls, v: str) -> str:
        return _check_gauge(v)

    @field_validator("palette")
    @classmethod
    def _p(cls, v: list[str]) -> list[str]:
        if any(not _HEX.match(c) for c in v):
            raise ValueError("Màu phải dạng #rrggbb")
        return [c.lower() for c in v]

    @model_validator(mode="after")
    def _gp(self) -> "PatternIn":
        _check_grid_palette(self.grid, self.palette)
        return self


class PatternPatch(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=120)
    gauge: str | None = None
    grid: list[list[int]] | None = Field(None, min_length=1)
    palette: list[str] | None = Field(None, min_length=1, max_length=MAX_PALETTE)
    tags: list[str] | None = Field(None, max_length=20)

    @field_validator("gauge")
    @classmethod
    def _g(cls, v: str | None) -> str | None:
        return _check_gauge(v) if v is not None else v

    @field_validator("palette")
    @classmethod
    def _p(cls, v: list[str] | None) -> list[str] | None:
        if v is not None:
            if any(not _HEX.match(c) for c in v):
                raise ValueError("Màu phải dạng #rrggbb")
            return [c.lower() for c in v]
        return v

    @model_validator(mode="after")
    def _gp(self) -> "PatternPatch":
        if self.grid is not None and self.palette is not None:
            _check_grid_palette(self.grid, self.palette)
        elif self.grid is not None:
            w = len(self.grid[0])
            if w == 0 or any(len(r) != w for r in self.grid) or len(self.grid) * w > MAX_GRID_CELLS:
                raise ValueError("Lưới không hợp lệ")
        return self


class DuplicateIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=120)


def _404(pid: str):
    raise HTTPException(status_code=404, detail=f"Không có mẫu #{pid}")


@router.post("", status_code=201)
def create_pattern(body: PatternIn) -> dict:
    return store.create(body.name, body.gauge, body.grid, body.palette, body.tags)


@router.get("")
def list_patterns(
    gauge: str | None = None,
    tag: list[str] = Query(default_factory=list, description="Lặp nhiều lần = phải có đủ mọi thẻ"),
    q: str | None = Query(None, description="Chuỗi con của tên"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
) -> list[dict]:
    return store.list_patterns(gauge, tag, q, limit, offset)


@router.get("/tags")
def list_tags(gauge: str | None = None) -> list[dict]:
    return store.all_tags(gauge)


@router.get("/{pid}")
def get_pattern(pid: str) -> dict:
    p = store.get(pid)
    return p if p else _404(pid)


@router.get("/{pid}/thumbnail")
def get_thumbnail(pid: str) -> Response:
    png = store.get_thumbnail(pid)
    if png is None:
        _404(pid)
    return Response(content=png, media_type="image/png")


@router.patch("/{pid}")
def patch_pattern(pid: str, body: PatternPatch) -> dict:
    try:
        p = store.update(pid, **body.model_dump(exclude_unset=True))
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return p if p else _404(pid)


@router.delete("/{pid}", status_code=204)
def delete_pattern(pid: str) -> Response:
    if not store.delete(pid):
        _404(pid)
    return Response(status_code=204)


@router.post("/{pid}/duplicate", status_code=201)
def duplicate_pattern(pid: str, body: DuplicateIn | None = None) -> dict:
    p = store.duplicate(pid, body.name if body else None)
    return p if p else _404(pid)
