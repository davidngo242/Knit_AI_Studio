"""API .DAT (P4, P5): liệt kê mảnh, kiểm trước khi lên máy, tách mỗi mảnh một file, ghi chữ vào bản vẽ KnitPaint có sẵn
(trả file mới kèm báo cáo so ô và kết quả kiểm).

File tải lên chỉ xử lý trong bộ nhớ, không lưu lại.
"""

from __future__ import annotations

import base64
from pathlib import PurePath
from typing import Literal

from app.library import dat_items
from engine import dat_check, dat_split, dat_text, pixel_font
from engine.dat_io import DatFormatError, read_dat
from engine.dat_text import DatTextError
from engine.export_pack import safe_name
from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile

router = APIRouter(prefix="/api/dat", tags=["dat"])

MAX_DAT_BYTES = 8 * 1024 * 1024


def _read_upload(file: UploadFile) -> bytes:
    data = file.file.read(MAX_DAT_BYTES + 1)
    if len(data) > MAX_DAT_BYTES:
        raise HTTPException(413, "File .DAT quá lớn (tối đa 8 MB)")
    if not data:
        raise HTTPException(400, "File rỗng")
    return data


def _stem(file: UploadFile) -> str:
    return safe_name(PurePath((file.filename or "").replace("\\", "/")).stem or "ban-ve")


def _name(file: UploadFile) -> str:
    return PurePath((file.filename or "").replace("\\", "/")).name


def _good(project: str):
    """Bản vẽ gốc đã dệt đạt của mẫu, để không bắt ký lại mục Vàng có sẵn trong đó."""
    if not project:
        return None
    try:
        return dat_items.good_drawing(project)
    except KeyError as e:
        raise HTTPException(404, "Không có mẫu này") from e
    except dat_items.DatItemError as e:
        raise HTTPException(422, str(e)) from e


def _png_url(png: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png).decode("ascii")


@router.post("/inspect")
def inspect_dat(file: UploadFile = File(...)) -> dict:
    """Khổ bản vẽ và danh sách mảnh (số mảnh, vị trí, số kim × hàng, số ô từng mã)."""
    try:
        img = read_dat(_read_upload(file))
        pieces = dat_text.describe_pieces(img)
    except DatFormatError as e:
        raise HTTPException(422, dat_text.UNREADABLE_MESSAGE) from e
    except DatTextError as e:
        raise HTTPException(422, str(e)) from e
    return {"status": dat_text.STATUS_LABEL, "width": img.width, "height": img.height,
            "compressed": img.compressed, "pieces": pieces}


@router.post("/check")
def check_dat_file(
    file: UploadFile = File(...),
    source: UploadFile | None = File(None, description="File .DAT gốc để so Option Line"),
    gauge: Literal["7G", "12G"] = Form("12G"),
    project: str = Form("", description="Mẫu trong thư viện chứa file: nếu đã dệt đạt thì mục Vàng có sẵn hạ xuống Tin"),
) -> dict:
    """Kiểm trước khi lên máy (P5). `ok` = false khi có lỗi đỏ; mục Vàng không làm `ok` = false nhưng phải ký nhận.

    Mục nằm trong `not_run` là chưa được kiểm, không phải đã đạt.
    """
    try:
        img = read_dat(_read_upload(file))
    except DatFormatError as e:
        raise HTTPException(422, dat_text.UNREADABLE_MESSAGE) from e
    src = None
    if source is not None:
        try:
            src = read_dat(_read_upload(source))
        except DatFormatError as e:
            raise HTTPException(422, f"File gốc: {dat_text.UNREADABLE_MESSAGE}") from e
    report = dat_check.check_dat(img, dat_check.load_limits(gauge), src, name=_name(file),
                                 source_name=None if source is None else _name(source), good=_good(project))
    return report.to_dict()


@router.post("/split")
def split_dat(file: UploadFile = File(...), gauge: Literal["7G", "12G"] = Form("12G")) -> Response:
    """Gói .zip, mỗi mảnh một file .DAT (máy không đọc file chứa nhiều mảnh), kèm ảnh tổng và bảng kê."""
    data, stem = _read_upload(file), _stem(file)
    try:
        content = dat_split.split_zip(data, stem, dat_check.load_limits(gauge))
    except DatTextError as e:
        raise HTTPException(422, str(e)) from e
    name = f"{stem}-tung-manh.zip"
    return Response(content, media_type="application/zip", headers={
        "Content-Disposition": f'attachment; filename="{name}"', "X-Package-Name": name})


@router.post("/text")
def write_dat_text(
    file: UploadFile = File(...),
    text: str = Form(""),
    piece: int | None = Form(None, description="Số mảnh lấy từ /inspect; bắt buộc khi bản vẽ có nhiều mảnh và không nhập x, y"),
    x: int | None = Form(None, description="Cột trái của chữ trong bản vẽ; bỏ trống cả x và y để tự chọn"),
    y: int | None = Form(None, description="Hàng trên của chữ, tính từ mép trên bản vẽ"),
    ink: int | None = Form(None, description="Mã mũi của chữ; bỏ trống để tự chọn"),
    stroke_x: int = Form(pixel_font.DEFAULT_STROKE_X),
    stroke_y: int = Form(pixel_font.DEFAULT_STROKE_Y),
    spacing: int = Form(1),
    rotate180: bool = Form(False),
    panel: bool = Form(False, description="Làm nền phẳng quanh chữ khi nền là gân mã 1 và 2"),
    allow_structure_change: bool = Form(False, description="Cho phép cặp mã khác 1/2 (thợ phải kiểm)"),
    gauge: Literal["7G", "12G"] = Form("12G", description="Cỡ kim dùng để kiểm file vừa ghi"),
    project: str = Form("", description="Mẫu trong thư viện chứa file: nếu đã dệt đạt thì mục Vàng có sẵn hạ xuống Tin"),
) -> dict:
    """Ghi chữ vào một mảnh: chỉ ô trong vùng chữ đổi, dùng mã đã có trong bản vẽ. File trả về chỉ chứa
    mảnh đó (`pieces_left_out` = số mảnh khác của bản vẽ không đưa vào). `report.check` là kết quả kiểm trước khi
    lên máy (như `/check`) của đúng file trả về, so với mảnh gốc.

    Giới hạn tham số do engine kiểm để `detail` luôn là chuỗi tiếng Việt (giống CLI).
    """
    data = _read_upload(file)
    try:
        res = dat_text.write_text(data, text, piece=piece, x=x, y=y, ink=ink, stroke_x=stroke_x,
                                  stroke_y=stroke_y, spacing=spacing, rotate180=rotate180, panel=panel,
                                  allow_structure_change=allow_structure_change)
        one = dat_split.single_piece(data, res.data, res.report["piece"]["index"], _stem(file))
    except DatTextError as e:
        raise HTTPException(422, str(e)) from e
    filename = f"{one.stem}-KNITAI.DAT"
    check = dat_check.check_dat(read_dat(one.edited), dat_check.load_limits(gauge), read_dat(one.source), name=filename,
                                source_name=_name(file), good=_good(project))
    return {
        "filename": filename,
        "dat_base64": base64.b64encode(one.edited).decode("ascii"),
        "pieces_left_out": one.dropped,
        "before_png": _png_url(res.before_png),
        "after_png": _png_url(res.after_png),
        "report": {**res.report, "check": check.to_dict()},
    }
