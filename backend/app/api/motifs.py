"""API kho họa tiết (motif_blocks): xem, tìm, đặt tên và từ gọi, nhập từ .DAT cũ hoặc từ ảnh.

Khối cắt từ .DAT vào kho ở trạng thái chưa đặt tên, không tìm được cho tới khi người dùng đặt tên
(bước kiểm để logo, chữ của khách không lọt vào kho, c19). Khối từ ảnh luôn mang nhãn chưa dệt thử.
"""

from __future__ import annotations

import io
import tempfile
from pathlib import Path

import numpy as np
from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

from app.library import motifs

router = APIRouter(prefix="/api/motifs", tags=["motifs"])

IMAGE_MAX_BYTES = 15 * 1024 * 1024
DAT_MAX_BYTES = 64 * 1024 * 1024


def _read(file: UploadFile, limit: int, what: str) -> bytes:
    data = file.file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, f"{what} quá lớn (tối đa {limit // (1024 * 1024)} MB)")
    if not data:
        raise HTTPException(400, "File rỗng")
    return data


@router.get("")
def list_motifs(status: str | None = Query(None, pattern="^(named|unnamed)$")) -> dict:
    items = [motifs.public(r) for r in motifs.list_blocks(status=status)]
    return {"items": items, "labels": motifs.LABELS, "unnamed": sum(1 for r in items if r["status"] == "unnamed")}


@router.get("/search")
def search_motifs(q: str = Query(min_length=1, max_length=200), k: int = Query(5, ge=1, le=20)) -> dict:
    return {"items": [{**motifs.public(r), "score": h.score, "via": h.via, "matched": h.matched}
                      for h, r in motifs.search(q, k)]}


@router.get("/{bid}")
def get_motif(bid: str) -> dict:
    rec = motifs.get(bid)
    if rec is None:
        raise HTTPException(404, "Không có khối này trong kho")
    return motifs.public(rec, with_cells=True)


class MotifPatch(BaseModel):
    name: str | None = Field(None, max_length=60)
    aliases: list[str] | None = Field(None, max_length=30)
    tags: list[str] | None = Field(None, max_length=30)
    label: str | None = None


@router.patch("/{bid}")
def patch_motif(bid: str, body: MotifPatch) -> dict:
    try:
        rec = motifs.update(bid, **body.model_dump(exclude_none=True))
    except KeyError as e:
        raise HTTPException(404, "Không có khối này trong kho") from e
    except PermissionError as e:
        raise HTTPException(403, str(e)) from e
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return motifs.public(rec)


@router.delete("/{bid}")
def delete_motif(bid: str) -> dict:
    try:
        ok = motifs.delete(bid)
    except PermissionError as e:
        raise HTTPException(403, str(e)) from e
    if not ok:
        raise HTTPException(404, "Không có khối này trong kho")
    return {"ok": True}


def _split(s: str) -> list[str]:
    return [x.strip() for x in s.replace(";", ",").split(",") if x.strip()]


@router.post("/from-image")
def motif_from_image(file: UploadFile = File(...), name: str = Form(..., min_length=1, max_length=60),
                     aliases: str = Form(""), needles: int = Form(24, ge=4, le=200),
                     n_colors: int = Form(2, ge=2, le=4), gauge: str = Form("12G", pattern="^(7G|12G)$")) -> dict:
    """Ảnh → lưới mũi → kiểm float → khối có tên trong kho, nhãn "Từ ảnh tải lên, chưa dệt thử"."""
    data = _read(file, IMAGE_MAX_BYTES, "Ảnh")
    try:
        im = Image.open(io.BytesIO(data))
        im.load()
    except (UnidentifiedImageError, OSError) as e:
        raise HTTPException(400, "Không đọc được ảnh (PNG, JPG, WEBP, BMP)") from e
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, im)
    rgb = np.asarray(im.convert("RGB"))
    try:
        rec = motifs.import_image(rgb, name=name, aliases=_split(aliases), needles=needles,
                                  n_colors=n_colors, gauge=gauge)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return motifs.public(rec, with_cells=True)


@router.post("/import-dat")
def motif_import_dat(file: UploadFile = File(...), gauge: str = Form("12G", pattern="^(7G|12G)$"),
                     verified: bool = Form(False, description="Thợ xác nhận file đã dệt đạt")) -> dict:
    """Cắt khối hoa văn từ một ``.DAT`` cũ vào kho, trạng thái chưa đặt tên."""
    data = _read(file, DAT_MAX_BYTES, "File .DAT")
    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp) / "upload.dat"
        p.write_bytes(data)
        res = motifs.import_dat([str(p)], gauge=gauge, verified=verified)
    f = res["files"][0]
    if not f["ok"]:
        raise HTTPException(400, "Không đọc được file .DAT: file hỏng hoặc không phải bản vẽ KnitPaint")
    return {"blocks": res["blocks"], "ids": res["ids"], "status": res["status"]}
