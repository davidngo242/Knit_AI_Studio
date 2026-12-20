"""Tra kho tri thức kỹ thuật (docs/ky-thuat, bảng mã KnitPaint, hồ sơ máy).

Chỉ đọc tài liệu trong repo và ghi chỉ mục local trên máy; không gọi mạng.
"""

from fastapi import APIRouter, Query

from app.knowledge.service import context_for_llm, get_kb, rebuild_kb

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])


@router.get("/search")
def search(
    q: str = Query(..., min_length=1, max_length=500),
    k: int = Query(5, ge=1, le=20),
    mode: str = Query("hybrid", pattern="^(bm25|vector|hybrid)$"),
    rerank: bool = True,
    context: bool = False,
) -> dict:
    kb = get_kb()
    hits = kb.search(q, k=k, mode=mode, rerank=rerank)
    out: dict = {"query": q, "hits": hits, "info": kb.info}
    if context:
        out["context"] = context_for_llm(hits)
    return out


@router.get("/info")
def info() -> dict:
    return get_kb().info


@router.post("/reindex")
def reindex() -> dict:
    """Dựng lại chỉ mục local (vd sau khi đặt model nhúng hoặc reranker mới)."""
    return rebuild_kb().info
