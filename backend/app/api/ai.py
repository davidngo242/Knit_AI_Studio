"""API lớp AI: hiểu mô tả tiếng Việt, tư vấn lỗi, quản lý module kết nối.

Không sinh lưới, không chấm đúng/sai. Khóa API không bao giờ được trả ra trình duyệt.
Các API cấu hình chỉ dành cho máy chạy app (backend nên bind 127.0.0.1).
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.ai import providers, service
from app.ai.intent import Advice, DesignIntent, ExplainRequest, ParseRequest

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


@router.put("/tasks")
def set_tasks(body: TaskMap) -> dict:
    tasks = body.model_dump(exclude_none=True)
    for t, pid in tasks.items():
        if pid not in providers.CATALOG:
            raise HTTPException(422, f"Không có module {pid}")
        if not providers.is_configured(pid):
            raise HTTPException(422, f"Module {providers.CATALOG[pid]['label']} chưa kết nối")
    providers.set_tasks(tasks)
    return providers.public_view()
