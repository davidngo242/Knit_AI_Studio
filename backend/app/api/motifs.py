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
from PIL import Image, ImageOps
from pydantic import BaseModel, Field

from app.ai import draw as drawing
from app.api.grid import MAX_IMAGE_PIXELS
from app.library import motifs
from engine import pixel_font, text_block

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


def _read_image(file: UploadFile) -> np.ndarray:
    """Ảnh tải lên → RGB đúng chiều chụp (theo EXIF), nền trong suốt thành trắng."""
    data = _read(file, IMAGE_MAX_BYTES, "Ảnh")
    too_big = HTTPException(413, "Ảnh quá nhiều điểm ảnh (tối đa 40 MP)")
    try:
        im = Image.open(io.BytesIO(data))
        if im.width * im.height > MAX_IMAGE_PIXELS:  # kiểm trước khi giải mã đầy đủ
            raise too_big
        im = ImageOps.exif_transpose(im)  # ảnh điện thoại lưu nằm ngang kèm hướng xoay
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im)
        return np.asarray(im.convert("RGB"))
    except HTTPException:
        raise
    except Image.DecompressionBombError as e:  # PIL tự chặn ngay khi mở
        raise too_big from e
    except Exception as e:
        raise HTTPException(400, "Không đọc được ảnh (PNG, JPG, WEBP, BMP)") from e


@router.get("")
def list_motifs(status: str | None = Query(None, pattern="^(named|unnamed)$")) -> dict:
    items = [motifs.public(r) for r in motifs.list_blocks(status=status)]
    return {"items": items, "labels": motifs.LABELS, "unnamed": sum(1 for r in items if r["status"] == "unnamed")}


@router.get("/search")
def search_motifs(q: str = Query(min_length=1, max_length=200), k: int = Query(5, ge=1, le=20)) -> dict:
    return {"items": [{**motifs.public(r), "score": h.score, "via": h.via, "matched": h.matched}
                      for h, r in motifs.search(q, k)]}


class DrawRequest(BaseModel):
    text: str = Field(min_length=1, max_length=200, description="chủ thể cần vẽ, ví dụ \"con rùa\"")
    gauge: str = Field("12G", pattern="^(7G|12G)$")
    colors: list[str] = Field(default_factory=list, max_length=3, description="hex: nền, sợi chính, sợi phụ")
    n_colors: int = Field(2, ge=2, le=3)
    use_model: bool = True
    prefer_model: bool = Field(False, description="hỏi model trước cả hình dựng sẵn (nút Vẽ lại)")
    large: bool = Field(False, description="mảnh rộng: hình khổ 24 kim kể cả ở 7G")


@router.post("/draw")
def motif_draw(body: DrawRequest) -> dict:
    """Bộ não tự vẽ chủ thể kho chưa có (chưa lưu). Bản vẽ mang nhãn phỏng đoán, khóa xuất .DAT."""
    return drawing.draw(body.text, gauge=body.gauge, colors=body.colors, n_colors=body.n_colors,
                        use_model=body.use_model, prefer_model=body.prefer_model, large=body.large)


class DrawSave(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    aliases: list[str] = Field(default_factory=list, max_length=30)
    cells: list[list[int]] = Field(min_length=1, max_length=60)
    colors: list[str] = Field(default_factory=list, max_length=3)
    gauge: str = Field("12G", pattern="^(7G|12G)$")
    via: str = Field("", max_length=20)


@router.post("/draw/save")
def motif_draw_save(body: DrawSave) -> dict:
    """Thợ duyệt bản vẽ: kiểm lại rồi đưa vào kho (nhãn "chưa dệt thử"), lần sau tìm thấy bằng từ vừa gõ."""
    try:
        rec = drawing.save(body.name, body.cells, aliases=body.aliases, colors=body.colors, gauge=body.gauge,
                           via=body.via)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return motifs.public(rec, with_cells=True)


class TextRequest(BaseModel):
    text: str = Field(min_length=1, max_length=40)
    gauge: str = Field("12G", pattern="^(7G|12G)$")
    max_needles: int = Field(ge=8, le=2000, description="số kim của mảnh")
    max_rows: int = Field(ge=6, le=4000, description="số hàng của mảnh, không tính bo")


@router.post("/text")
def motif_text(body: TextRequest) -> dict:
    """Chữ thành lưới mũi vừa mảnh (chưa dệt thử). Không ghi vào kho."""
    try:
        return text_block.build(body.text, gauge=body.gauge, max_needles=body.max_needles, max_rows=body.max_rows)
    except pixel_font.FontError as e:
        raise HTTPException(422, str(e)) from e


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
    rgb = _read_image(file)
    try:
        rec = motifs.import_image(rgb, name=name, aliases=_split(aliases), needles=needles,
                                  n_colors=n_colors, gauge=gauge)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return motifs.public(rec, with_cells=True)


@router.post("/from-image/preview")
def motif_from_image_preview(file: UploadFile = File(...), needles: int = Form(24, ge=4, le=200),
                             n_colors: int = Form(2, ge=2, le=4),
                             gauge: str = Form("12G", pattern="^(7G|12G)$")) -> dict:
    """Xem trước lưới của ``/from-image`` với cùng ảnh và thông số. Không ghi gì vào kho."""
    rgb = _read_image(file)
    try:
        return motifs.preview_image(rgb, needles=needles, n_colors=n_colors, gauge=gauge)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e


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
