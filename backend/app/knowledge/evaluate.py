"""Đo chất lượng truy hồi trên bộ câu thử ``eval_set.json``.

Số đo: Hit@1, Hit@3, Hit@5 (tỉ lệ câu có đáp án đúng trong k kết quả đầu) và MRR@10.
So 4 cấu hình: chỉ BM25, chỉ vector, kết hợp RRF chưa rerank, kết hợp RRF + rerank.
"""

from __future__ import annotations

import json
from pathlib import Path

from app.knowledge.service import KnowledgeBase
from app.search.hybrid import SearchConfig

EVAL_PATH = Path(__file__).with_name("eval_set.json")

CONFIGS: dict[str, SearchConfig] = {
    "bm25": SearchConfig(k=10, mode="bm25", rerank=False),
    "vector": SearchConfig(k=10, mode="vector", rerank=False),
    "hybrid": SearchConfig(k=10, mode="hybrid", rerank=False),
    "hybrid+rerank": SearchConfig(k=10, mode="hybrid", rerank=True),
}


def load_eval(path: Path = EVAL_PATH) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))["cau"]


def _match(chunk, gold: list[list[str]]) -> bool:
    return any(src in chunk.source and sec.lower() in chunk.title.lower() for src, sec in gold)


def first_hit_rank(kb: KnowledgeBase, q: str, gold: list[list[str]], cfg: SearchConfig) -> int | None:
    for r, h in enumerate(kb.search_hits(q, cfg), start=1):
        if _match(kb.chunks[h.doc.meta["i"]], gold):
            return r
    return None


def evaluate(kb: KnowledgeBase, configs: dict[str, SearchConfig] | None = None, items: list[dict] | None = None) -> dict:
    items = items if items is not None else load_eval()
    configs = configs or CONFIGS
    report: dict = {"n": len(items), "info": kb.info, "configs": {}}
    for name, cfg in configs.items():
        ranks = [first_hit_rank(kb, it["q"], it["gold"], cfg) for it in items]
        n = len(items) or 1
        report["configs"][name] = {
            "hit@1": round(sum(1 for r in ranks if r and r <= 1) / n, 3),
            "hit@3": round(sum(1 for r in ranks if r and r <= 3) / n, 3),
            "hit@5": round(sum(1 for r in ranks if r and r <= 5) / n, 3),
            "mrr@10": round(sum(1 / r for r in ranks if r) / n, 3),
            "miss@5": [it["q"] for it, r in zip(items, ranks, strict=False) if not r or r > 5],
        }
    return report


def format_report(rep: dict) -> str:
    lines = [
        f"{rep['n']} câu | nhúng: {rep['info']['embedder']} | rerank: {rep['info']['reranker']} | {rep['info']['chunks']} đoạn",
        f"{'cấu hình':<15}{'Hit@1':>7}{'Hit@3':>7}{'Hit@5':>7}{'MRR@10':>8}",
    ]
    for name, m in rep["configs"].items():
        lines.append(f"{name:<15}{m['hit@1']:>7.2f}{m['hit@3']:>7.2f}{m['hit@5']:>7.2f}{m['mrr@10']:>8.3f}")
    last = list(rep["configs"].values())[-1]
    if last["miss@5"]:
        lines.append("Trượt top 5 (" + list(rep["configs"])[-1] + "): " + "; ".join(last["miss@5"]))
    return "\n".join(lines)
