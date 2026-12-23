"""API: ảnh → lưới (K2–K6) và kiểm lỗi lưới (K5, K6, K8)."""

from __future__ import annotations

import io
from typing import Literal

import numpy as np
from engine.color_vote import image_to_labels
from engine.denoise import mode_filter_preserve_lines, remove_small_clusters
from engine.locate import CheckLimits, check_grid, summarize
from engine.quantize import enforce_row_color_limit
from engine.resample import grid_size_for_image
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image
from pydantic import BaseModel, Field

from app.config import load_machines

router = APIRouter(prefix="/api", tags=["grid"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_NEEDLES = 1000
MAX_ROWS = 2000
MAX_GRID_CELLS = 400_000
MAX_IMAGE_PIXELS = 40_000_000
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS * 2  # PIL tự chặn bom giải nén ở 2× ngưỡng


def _hex(rgb) -> str:
    return "#%02x%02x%02x" % tuple(int(c) for c in rgb)


def _preset_or_404(preset_id: str):
    p = load_machines().get(preset_id)
    if p is None:
        raise HTTPException(status_code=404, detail=f"Không có preset '{preset_id}'")
    return p


@router.post("/grid/from-image")
def grid_from_image(
    file: UploadFile = File(...),
    preset_id: str = Form(...),
    needles: int = Form(..., ge=1, le=MAX_NEEDLES, description="Số kim (bề ngang lưới)"),
    rows: int | None = Form(None, ge=1, le=MAX_ROWS, description="Số hàng; bỏ trống thì tính theo tỷ lệ ảnh"),
    mask: str | None = Form(None, description="Hình mảnh: chuỗi 0/1 dài rows × needles, từ hàng trên cùng"),
    n_colors: int = Form(4, ge=1, le=16),
    merge_delta_e: float = Form(10.0, ge=0),
    enforce_row_limit: bool = Form(True),
    denoise: bool = Form(True),
    smooth: bool = Form(True, description="Mode filter 3×3 giữ nét liền (K7)"),
) -> dict:
    """Ảnh → lưới màu theo cỡ kim. Không gửi rows thì số hàng tính theo tỷ lệ ảnh và tỷ lệ mũi của preset;
    có rows thì ảnh được kéo vừa khít rows × needles (nơi gọi đã cắt ảnh theo hình mảnh)."""
    preset = _preset_or_404(preset_id)
    data = file.file.read(MAX_UPLOAD_BYTES + 1)  # def (threadpool) để không chặn event loop
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Ảnh quá lớn (tối đa 10 MB)")
    if not data:
        raise HTTPException(status_code=400, detail="File rỗng")
    shape = None
    if mask is not None:
        if rows is None or len(mask) != rows * needles or set(mask) - {"0", "1"}:
            raise HTTPException(status_code=422, detail="Hình mảnh không khớp số kim × số hàng")
        shape = (np.frombuffer(mask.encode("ascii"), np.uint8) == ord("1")).reshape(rows, needles)
    return image_to_grid(data, preset, needles, n_colors, merge_delta_e, enforce_row_limit, denoise, smooth,
                         rows, shape)


def image_to_grid(data: bytes, preset, needles: int, n_colors: int = 4, merge_delta_e: float = 10.0,
                  enforce_row_limit: bool = True, denoise: bool = True, smooth: bool = True,
                  rows: int | None = None, mask: np.ndarray | None = None) -> dict:
    """Engine lưới cho mọi ảnh (ảnh tải lên, ảnh Image AI): giảm màu, khử nhiễu, ép cò sợi, kiểm float."""
    try:
        pil = Image.open(io.BytesIO(data))
        if pil.width * pil.height > MAX_IMAGE_PIXELS:  # kiểm trước khi giải mã đầy đủ
            raise HTTPException(status_code=413, detail="Ảnh quá nhiều điểm ảnh (tối đa 40 MP)")
        if pil.width < 1 or pil.height < 1:
            raise ValueError
        if pil.mode in ("P", "LA", "RGBA"):  # nền trong suốt → trắng (không phải đen)
            rgba = pil.convert("RGBA")
            bg = Image.new("RGB", rgba.size, (255, 255, 255))
            bg.paste(rgba, mask=rgba.getchannel("A"))
            img = np.array(bg)
        else:
            img = np.array(pil.convert("RGB"))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Không đọc được ảnh (hỏng hoặc sai định dạng)")

    d = preset.density_per_10cm
    n = needles
    if rows is None:
        n, rows = grid_size_for_image(img.shape[1], img.shape[0], needles, d.wales, d.courses)
    if n * rows > MAX_GRID_CELLS:
        raise HTTPException(status_code=422, detail="Lưới quá lớn, giảm số kim")

    grid, palette = image_to_labels(img, n, rows, n_colors, merge_delta_e, mask)
    limits = CheckLimits.from_preset(preset, check_width=True)
    # Khử nhiễu (K6, K7) trước, ép số màu/hàng (K5) sau cùng để không bị lọc làm vượt cò sợi.
    if denoise:
        grid = remove_small_clusters(grid, limits.min_cluster)
    if smooth:
        grid = mode_filter_preserve_lines(grid)
    if enforce_row_limit:
        grid = enforce_row_color_limit(grid, palette, limits.max_colors)
    # Đánh số lại màu liên tục sau các bước gộp
    used = np.unique(grid)
    lut = {int(o): i for i, o in enumerate(used)}
    grid = np.vectorize(lut.get)(grid)
    palette = palette[used]

    issues = check_grid(grid, limits)
    return {
        "preset_id": preset.id,
        "needles": n,
        "rows": rows,
        "palette": [_hex(c) for c in palette],
        "grid": grid.tolist(),
        "issue_summary": summarize(issues),
        "thresholds_pending": limits.pending,
    }


class CheckRequest(BaseModel):
    preset_id: str
    grid: list[list[int]] = Field(min_length=1)
    max_float: int | None = Field(None, ge=1, description="Ghi đè L_max (tuỳ chọn)")
    max_colors: int | None = Field(None, ge=1, description="Ghi đè K_row (tuỳ chọn)")
    min_cluster: int | None = Field(None, ge=1, description="Ghi đè A_min (tuỳ chọn)")
    back_style: Literal["float", "birdseye", "ladder", "bag"] = Field(
        "float", description="Kiểu mặt sau (K8): mỗi kiểu một ngưỡng float; bag không kiểm float")
    stitches: list[list[int]] | None = Field(None, description="Lớp mũi cùng khổ (tuỳ chọn): mũi bắt sợi chia ngắn sợi dài")


@router.post("/grid/check")
def grid_check(req: CheckRequest) -> dict:
    """Kiểm lỗi kiểu Locate: khổ kim, float, số màu mỗi hàng, ô lẻ."""
    preset = _preset_or_404(req.preset_id)
    width = len(req.grid[0])
    if width == 0 or any(len(r) != width for r in req.grid):
        raise HTTPException(status_code=422, detail="Các hàng của grid phải cùng độ dài > 0")
    if len(req.grid) * width > MAX_GRID_CELLS:
        raise HTTPException(status_code=422, detail="Lưới quá lớn")
    grid = np.array(req.grid, dtype=int)
    if grid.min() < -1:
        raise HTTPException(status_code=422, detail="Chỉ số màu phải >= 0, hoặc -1 cho ô ngoài mảnh")
    limits = CheckLimits.from_preset(preset, req.back_style, check_width=True)
    over = {k: v for k, v in (("max_float", req.max_float), ("max_colors", req.max_colors),
                              ("min_cluster", req.min_cluster)) if v is not None}
    if over:
        from dataclasses import replace
        limits = replace(limits, **over, pending=limits.pending)
        # Ghi đè mức mặc định thì giới hạn cứng không được thấp hơn
        limits = replace(limits, max_float_hard=max(limits.max_float_hard, limits.max_float),
                         max_colors_hard=max(limits.max_colors_hard, limits.max_colors))
    if req.stitches is not None and (len(req.stitches) != grid.shape[0] or any(len(r) != width for r in req.stitches)):
        raise HTTPException(status_code=422, detail="Lớp mũi phải cùng khổ với grid")
    issues = check_grid(grid, limits, None if req.stitches is None else np.array(req.stitches, dtype=int))
    return {
        "rows": grid.shape[0],
        "needles": grid.shape[1],
        "summary": summarize(issues),
        "thresholds_pending": limits.pending,
        "back_style": limits.back_style,
        "issues": [i.to_dict() for i in issues],
    }
