"""API thư viện mẫu con dựng sẵn + chèn vào lưới (kèm kiểm lỗi tuỳ chọn)."""

from __future__ import annotations

import numpy as np
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import load_machines
from engine.locate import CheckLimits, check_grid, summarize
from engine.subpatterns import SubpatternError, get_subpattern, insert_subpattern, list_subpatterns

router = APIRouter(prefix="/api/subpatterns", tags=["subpatterns"])

MAX_GRID_CELLS = 400_000


@router.get("")
def list_all(gauge: str | None = None, tag: str | None = None) -> list[dict]:
    return [s.meta() for s in list_subpatterns(gauge, tag)]


@router.get("/{sid}")
def get_one(sid: str) -> dict:
    try:
        return get_subpattern(sid).meta()
    except SubpatternError as e:
        raise HTTPException(status_code=404, detail=str(e))


class InsertRequest(BaseModel):
    grid: list[list[int]] = Field(min_length=1)
    row: int = Field(ge=0, description="Hàng dệt bắt đầu (0 = hàng dệt đầu tiên)")
    needle: int = Field(ge=0, description="Kim bắt đầu (0 = kim đầu bên trái)")
    colors: list[int | None] = Field(description="Chỉ số màu cho từng khe; null = trong suốt")
    repeat_x: int = Field(1, ge=1, le=200)
    repeat_y: int = Field(1, ge=1, le=200)
    text: str | None = None
    spacing: int = Field(1, ge=0, le=4)
    clip: bool = False
    check_preset_id: str | None = Field(None, description="Có thì kiểm lỗi lưới sau khi chèn")


@router.post("/{sid}/insert")
def insert(sid: str, req: InsertRequest) -> dict:
    try:
        sp = get_subpattern(sid)
    except SubpatternError as e:
        raise HTTPException(status_code=404, detail=str(e))
    width = len(req.grid[0])
    if width == 0 or any(len(r) != width for r in req.grid) or len(req.grid) * width > MAX_GRID_CELLS:
        raise HTTPException(status_code=422, detail="Lưới không hợp lệ hoặc quá lớn")
    grid = np.array(req.grid, dtype=int)
    if grid.min() < 0:
        raise HTTPException(status_code=422, detail="Chỉ số màu phải >= 0")
    limits = None
    if req.check_preset_id:
        preset = load_machines().get(req.check_preset_id)
        if preset is None:
            raise HTTPException(status_code=404, detail=f"Không có preset '{req.check_preset_id}'")
        limits = CheckLimits.from_preset(preset)
    try:
        out, placed = insert_subpattern(grid, sp, req.row, req.needle, req.colors,
                                        req.repeat_x, req.repeat_y, req.text, req.spacing, req.clip)
    except SubpatternError as e:
        raise HTTPException(status_code=422, detail=str(e))
    res = {"subpattern_id": sid, "grid": out.tolist(), "placed": placed}
    if limits:
        issues = check_grid(out, limits)
        res.update(summary=summarize(issues), issues=[i.to_dict() for i in issues],
                   thresholds_pending=limits.pending)
    return res
