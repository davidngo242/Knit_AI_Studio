"""CLI kho tri thức kỹ thuật (chạy trong backend/):

    python -m app.knowledge build [--force]        dựng hoặc nạp chỉ mục
    python -m app.knowledge search "câu hỏi" [-k 5] [--mode bm25|vector|hybrid] [--no-rerank]
    python -m app.knowledge eval [--json]          đo truy hồi trên bộ câu thử

Biến môi trường: KNITAI_EMBED, KNITAI_EMBED_MODEL_DIR, KNITAI_RERANK, KNITAI_RERANK_MODEL_DIR,
KNITAI_KNOWLEDGE_INDEX (xem docs/bo-nao/kho-tri-thuc-ky-thuat.md).
"""

from __future__ import annotations

import argparse
import json
import sys
import time

from app.knowledge.evaluate import evaluate, format_report
from app.knowledge.service import KnowledgeBase, context_for_llm, index_path


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="python -m app.knowledge")
    sub = ap.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("build")
    b.add_argument("--force", action="store_true")
    s = sub.add_parser("search")
    s.add_argument("query")
    s.add_argument("-k", type=int, default=5)
    s.add_argument("--mode", default="hybrid", choices=["bm25", "vector", "hybrid"])
    s.add_argument("--no-rerank", action="store_true")
    s.add_argument("--context", action="store_true", help="in khối ngữ cảnh đưa cho model")
    e = sub.add_parser("eval")
    e.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)

    t = time.perf_counter()
    kb = KnowledgeBase.build(force=getattr(a, "force", False))
    took = time.perf_counter() - t
    if a.cmd == "build":
        print(f"{kb.info} | {took:.1f}s | {index_path()}")
    elif a.cmd == "search":
        hits = kb.search(a.query, k=a.k, mode=a.mode, rerank=not a.no_rerank)
        if a.context:
            print(context_for_llm(hits))
        else:
            for n, h in enumerate(hits, 1):
                print(f"[{n}] {h['score']:.3f} {h['cite']} | {h['trust']}")
                print("    " + h["text"][:200].replace("\n", " ⏎ "))
    else:
        rep = evaluate(kb)
        print(json.dumps(rep, ensure_ascii=False, indent=2) if a.json else format_report(rep))
    return 0


if __name__ == "__main__":
    sys.exit(main())
