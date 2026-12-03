"""API lớp AI: hiểu mô tả tiếng Việt và tư vấn lỗi. Không sinh lưới, không chấm đúng/sai."""

from __future__ import annotations

from fastapi import APIRouter

from app.ai import service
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
