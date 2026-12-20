"""API lớp AI: hiểu mô tả tiếng Việt, tư vấn lỗi, quản lý module kết nối.

Không sinh lưới, không chấm đúng/sai. Khóa API không bao giờ được trả ra trình duyệt.
Các API cấu hình chỉ dành cho máy chạy app (backend nên bind 127.0.0.1).
"""

from __future__ import annotations

import base64
import io
import re

from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image
from pydantic import BaseModel, Field, field_validator

from app.ai import image, providers, segment, service
from app.ai.intent import Advice, DesignIntent, ExplainRequest, ParseRequest
from app.api.grid import image_to_grid
from app.config import load_machines

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.get("/status")
def ai_status() -> dict:
    return service.status()


@router.post("/parse", response_model=DesignIntent)
def ai_parse(req: ParseRequest) -> DesignIntent:
    return service.parse(req.text, req.base_motif)


@router.post("/explain", response_model=Advice)
def ai_explain(req: ExplainRequest) -> Advice:
    return service.explain(req)


@router.get("/providers")
def list_providers() -> dict:
    return providers.public_view()


def _known(pid: str) -> str:
    if pid not in providers.CATALOG:
        raise HTTPException(404, "Không có module này")
    if pid == "rules":
        raise HTTPException(400, "Bộ luật tích hợp luôn bật, không cần kết nối")
    return pid


class ProviderValues(BaseModel):
    values: dict[str, str | None] = Field(default_factory=dict, description="Ô khóa để trống = giữ khóa cũ; null = xóa")


@router.put("/providers/{pid}")
def save_provider(pid: str, body: ProviderValues) -> dict:
    _known(pid)
    for k, v in body.values.items():
        if v is not None and len(v) > 400:
            raise HTTPException(422, f"Giá trị {k} quá dài")
        if k in ("url", "base_url") and v and not v.startswith(("http://", "https://")):
            raise HTTPException(422, "Địa chỉ phải bắt đầu bằng http:// hoặc https://")
    providers.update_provider(pid, body.values)
    return providers.public_view()


@router.delete("/providers/{pid}")
def disconnect_provider(pid: str) -> dict:
    providers.disconnect(_known(pid))
    return providers.public_view()


@router.post("/providers/{pid}/test")
def test_provider(pid: str) -> dict:
    if pid not in providers.CATALOG:
        raise HTTPException(404, "Không có module này")
    return service.test_provider(pid)


class TaskMap(BaseModel):
    parse: str | None = None
    explain: str | None = None
    search: str | None = None


@router.put("/tasks")
def set_tasks(body: TaskMap) -> dict:
    tasks = body.model_dump(exclude_none=True)
    for t, pid in tasks.items():
        if pid not in providers.CATALOG:
            raise HTTPException(422, f"Không có module {pid}")
        if not providers.is_configured(pid):
            raise HTTPException(422, f"Module {providers.CATALOG[pid]['label']} chưa kết nối")
        if t == "search" and pid == "claude":
            raise HTTPException(422, "Claude không có model nhúng; chọn Ollama, Gemini hoặc bộ luật (chỉ từ khóa)")
    providers.set_tasks(tasks)
    return providers.public_view()


# ---------- Image AI (khe cắm thứ hai, độc lập với text AI) ----------

def _img_err(e: image.ImageAIError) -> HTTPException:
    return HTTPException(e.status, str(e))


def _img_known(pid: str) -> str:
    if pid not in image.CATALOG:
        raise HTTPException(404, "Không có module Image AI này")
    return pid


@router.get("/image")
def image_view() -> dict:
    return image.public_view()


@router.put("/image/providers/{pid}")
def image_save_provider(pid: str, body: ProviderValues) -> dict:
    _img_known(pid)
    for k, v in body.values.items():
        if v is not None and len(v) > 400:
            raise HTTPException(422, f"Giá trị {k} quá dài")
        if k == "url" and v and not v.startswith(("http://", "https://")):
            raise HTTPException(422, "Địa chỉ phải bắt đầu bằng http:// hoặc https://")
    image.update_provider(pid, body.values)
    return image.public_view()


@router.delete("/image/providers/{pid}")
def image_disconnect(pid: str) -> dict:
    image.disconnect(_img_known(pid))
    return image.public_view()


class ImageActive(BaseModel):
    id: str = Field(description='"none" hoặc mã module')


@router.put("/image/active")
def image_set_active(body: ImageActive) -> dict:
    try:
        image.set_active(body.id)
    except image.ImageAIError as e:
        raise _img_err(e) from e
    return image.public_view()


class ImageLimit(BaseModel):
    daily_limit: int = Field(ge=1, le=500)


@router.put("/image/limit")
def image_set_limit(body: ImageLimit) -> dict:
    image.set_daily_limit(body.daily_limit)
    return image.public_view()


class ImageTest(BaseModel):
    provider: str | None = None


@router.post("/image/test")
def image_test(body: ImageTest | None = None) -> dict:
    pid = (body.provider if body else None) or image.load_config()["active"]
    if pid == image.NONE:
        return {"ok": False, "error": "Chưa chọn module Image AI."}
    _img_known(pid)
    return image.test_provider(pid)


class ImageGenerate(BaseModel):
    prompt: str = Field(min_length=3, max_length=500)
    palette: list[str] = Field(default_factory=list, max_length=16)
    preset_id: str = "12G"
    needles: int = Field(80, ge=8, le=1000)
    n_colors: int = Field(4, ge=1, le=16)
    confirm_cloud: bool = Field(False, description="Người dùng đã đồng ý gửi mô tả lên dịch vụ đám mây")

    @field_validator("palette")
    @classmethod
    def _hex(cls, v: list[str]) -> list[str]:
        if any(not re.fullmatch(r"#[0-9a-fA-F]{6}", c) for c in v):
            raise ValueError("Màu phải dạng #rrggbb")
        return [c.lower() for c in v]


@router.post("/image/generate")
def image_generate(req: ImageGenerate) -> dict:
    """Mô tả → ảnh (Image AI) → engine lưới. Trả ảnh để frontend dựng phương án và kết quả engine để kiểm."""
    view = image.public_view()
    if view["active"] == image.NONE:
        raise HTTPException(409, "Cần kết nối Image AI trong Cài đặt để tạo hình từ mô tả.")
    if view["active_cloud"] and not req.confirm_cloud:
        raise HTTPException(428, f"Mô tả sẽ được gửi lên {view['active_label']}"
                                 f"{' (tính phí)' if view['active_paid'] else ''}. Cần xác nhận trước khi gửi.")
    preset = load_machines().get(req.preset_id)
    if preset is None:
        raise HTTPException(404, f"Không có preset '{req.preset_id}'")
    try:
        raw, src = image.generate(req.prompt, req.palette, min(req.n_colors, preset.max_colors_per_row.range[1]))
    except image.ImageAIError as e:
        raise _img_err(e) from e
    # BẮT BUỘC: ảnh AI đi qua engine lưới (giảm màu về số cò, khử nhiễu, kiểm float)
    engine = image_to_grid(raw, preset, req.needles, n_colors=req.n_colors)
    pil = Image.open(io.BytesIO(raw)).convert("RGB")
    pil.thumbnail((1024, 1024))
    buf = io.BytesIO()
    pil.save(buf, "PNG")
    return {"image": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii"),
            "source": src, "engine": engine, "used_today": image.public_view()["used_today"]}


# ---------------- Tách vùng trang phục (SegFormer clothes, chạy trên máy) ----------------

SEGMENT_MAX_BYTES = 15 * 1024 * 1024


@router.get("/segment/status")
def segment_status() -> dict:
    return segment.status()


@router.post("/segment/download")
def segment_download() -> dict:
    """Tải model tách vùng về máy (chỉ khi người dùng bấm). Ảnh không bao giờ gửi ra ngoài."""
    try:
        return segment.download()
    except segment.SegmentError as e:
        raise HTTPException(e.status, str(e)) from e


@router.post("/segment")
def segment_image(file: UploadFile = File(...)) -> dict:
    """Ảnh → các vùng trang phục (viền + ảnh cắt từng vùng). Chưa có model → 409, giao diện dùng cả ảnh."""
    data = file.file.read(SEGMENT_MAX_BYTES + 1)
    if len(data) > SEGMENT_MAX_BYTES:
        raise HTTPException(413, "Ảnh quá lớn (tối đa 15 MB)")
    if not data:
        raise HTTPException(400, "File rỗng")
    try:
        return segment.segment(data)
    except segment.SegmentError as e:
        raise HTTPException(e.status, str(e)) from e
