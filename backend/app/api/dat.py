"""API .DAT (P4): liệt kê mảnh và ghi chữ vào bản vẽ KnitPaint có sẵn, trả file mới kèm báo cáo so ô.

File tải lên chỉ xử lý trong bộ nhớ, không lưu lại.
"""

from __future__ import annotations

import base64
from pathlib import PurePath

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from engine import dat_text, pixel_font
from engine.dat_io import DatFormatError, read_dat
from engine.dat_text import DatTextError
from engine.export_pack import safe_name

router = APIRouter(prefix="/api/dat", tags=["dat"])

MAX_DAT_BYTES = 8 * 1024 * 1024


def _read_upload(file: UploadFile) -> bytes:
    data = file.file.read(MAX_DAT_BYTES + 1)
    if len(data) > MAX_DAT_BYTES:
        raise HTTPException(413, "File .DAT quá lớn (tối đa 8 MB)")
    if not data:
        raise HTTPException(400, "File rỗng")
    return data


def _png_url(png: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png).decode("ascii")


@router.post("/inspect")
def inspect_dat(file: UploadFile = File(...)) -> dict:
    """Khổ bản vẽ và danh sách mảnh (số mảnh, vị trí, số kim × hàng, số ô từng mã)."""
    try:
        img = read_dat(_read_upload(file))
        pieces = dat_text.describe_pieces(img)
    except DatFormatError as e:
        raise HTTPException(422, f"Không đọc được file .DAT: {e}") from e
    except DatTextError as e:
        raise HTTPException(422, str(e)) from e
    return {"status": dat_text.STATUS_LABEL, "width": img.width, "height": img.height,
            "compressed": img.compressed, "pieces": pieces}


@router.post("/text")
def write_dat_text(
    file: UploadFile = File(...),
    text: str = Form(..., min_length=1, max_length=pixel_font.MAX_TEXT_LEN),
    piece: int | None = Form(None, ge=1, description="Số mảnh lấy từ /inspect; bắt buộc khi bản vẽ có nhiều mảnh"),
    x: int | None = Form(None, ge=0, description="Cột trái của chữ trong bản vẽ; bỏ trống cả x và y để tự chọn"),
    y: int | None = Form(None, ge=0, description="Hàng trên của chữ, tính từ mép trên bản vẽ"),
    ink: int | None = Form(None, ge=0, le=255, description="Mã mũi của chữ; bỏ trống để tự chọn"),
    stroke_x: int = Form(pixel_font.DEFAULT_STROKE_X, ge=pixel_font.MIN_STROKE, le=pixel_font.MAX_STROKE),
    stroke_y: int = Form(pixel_font.DEFAULT_STROKE_Y, ge=pixel_font.MIN_STROKE, le=pixel_font.MAX_STROKE),
    spacing: int = Form(1, ge=0, le=4),
    rotate180: bool = Form(False),
    panel: bool = Form(False, description="Làm nền phẳng quanh chữ khi nền là gân mã 1 và 2"),
    allow_structure_change: bool = Form(False, description="Cho phép cặp mã khác 1/2 (thợ phải kiểm)"),
) -> dict:
    """Ghi chữ vào một mảnh: chỉ ô trong vùng chữ đổi, dùng mã đã có trong bản vẽ."""
    data = _read_upload(file)
    try:
        res = dat_text.write_text(data, text, piece=piece, x=x, y=y, ink=ink, stroke_x=stroke_x,
                                  stroke_y=stroke_y, spacing=spacing, rotate180=rotate180, panel=panel,
                                  allow_structure_change=allow_structure_change)
    except DatTextError as e:
        raise HTTPException(422, str(e)) from e
    stem = safe_name(PurePath((file.filename or "").replace("\\", "/")).stem or "ban-ve")
    return {
        "filename": f"{stem}-KNITAI.DAT",
        "dat_base64": base64.b64encode(res.data).decode("ascii"),
        "before_png": _png_url(res.before_png),
        "after_png": _png_url(res.after_png),
        "report": res.report,
    }
