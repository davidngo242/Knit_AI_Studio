"""API xuất: phiếu thông số (HTML/PDF) và gói .zip (BMP + phiếu)."""

from __future__ import annotations

import json
import re
from typing import Literal
from urllib.parse import quote

import numpy as np
from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel, Field

from app.config import load_machines
from engine.bmp_export import EXPORT_PROFILES, BmpExportError
from engine.export_pack import build_export_pack, safe_name
from engine.tech_sheet import build_tech_sheet, render_html, render_pdf

router = APIRouter(prefix="/api/export", tags=["export"])

MAX_GRID_CELLS = 400_000
_HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


class SheetRequest(BaseModel):
    preset_id: str
    grid: list[list[int]] = Field(min_length=1)
    palette: list[str] = Field(min_length=1, max_length=256)
    title: str = Field("", max_length=120)


class PackRequest(SheetRequest):
    profiles: list[str] = Field(default_factory=lambda: ["apex3"], min_length=1)
    include_pdf: bool = True


def _prepare(req: SheetRequest):
    preset = load_machines().get(req.preset_id)
    if preset is None:
        raise HTTPException(status_code=404, detail=f"Không có preset '{req.preset_id}'")
    width = len(req.grid[0])
    if width == 0 or any(len(r) != width for r in req.grid):
        raise HTTPException(status_code=422, detail="Các hàng của grid phải cùng độ dài > 0")
    if len(req.grid) * width > MAX_GRID_CELLS:
        raise HTTPException(status_code=422, detail="Lưới quá lớn")
    if any(not _HEX.match(c) for c in req.palette):
        raise HTTPException(status_code=422, detail="Màu phải dạng #rrggbb")
    grid = np.array(req.grid, dtype=int)
    if grid.min() < 0 or grid.max() >= len(req.palette):
        raise HTTPException(status_code=422, detail="Chỉ số màu phải nằm trong bảng màu")
    return preset, grid, [c.lower() for c in req.palette]


def _download(content: bytes, media: str, filename: str) -> Response:
    return Response(content=content, media_type=media, headers={
        "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"})


@router.post("/techsheet")
def techsheet(req: SheetRequest, format: Literal["html", "pdf", "json"] = Query("html")) -> Response:
    preset, grid, palette = _prepare(req)
    sheet = build_tech_sheet(grid, palette, preset, req.title)
    base = safe_name(req.title) + "_phieu-thong-so"
    if format == "json":
        sheet = {k: v for k, v in sheet.items() if k != "preview_png"}
        return Response(content=json.dumps(sheet, ensure_ascii=False),
                        media_type="application/json")
    if format == "pdf":
        try:
            pdf = render_pdf(sheet)
        except ImportError:
            raise HTTPException(status_code=501, detail="Chưa cài reportlab nên chưa xuất được PDF")
        return _download(pdf, "application/pdf", base + ".pdf")
    return _download(render_html(sheet).encode("utf-8"), "text/html; charset=utf-8", base + ".html")


@router.post("/pack")
def pack(req: PackRequest) -> Response:
    preset, grid, palette = _prepare(req)
    bad = [p for p in req.profiles if p not in EXPORT_PROFILES]
    if bad:
        raise HTTPException(status_code=422, detail=f"Profile BMP không có: {', '.join(bad)}")
    try:
        data = build_export_pack(grid, palette, preset, req.title, tuple(dict.fromkeys(req.profiles)),
                                 req.include_pdf)
    except BmpExportError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return _download(data, "application/zip", safe_name(req.title) + ".zip")
