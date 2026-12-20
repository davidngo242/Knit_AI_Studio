"""Chỉ mục kết hợp: BM25 (khớp đúng từ) + vector (gần nghĩa), gộp RRF, rồi xếp hạng lại.

Dùng::

    idx = HybridIndex([Doc(id="a", text="...", title="File > Mục")])
    hits = idx.search("mật độ 12G", SearchConfig(k=5))

``expand`` (tùy chọn) nhận câu hỏi, trả thêm cụm từ đồng nghĩa (vd từ điển xưởng); các cụm này
chỉ cộng vào BM25 với trọng số thấp hơn từ gốc.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, field

import numpy as np

from app.search.bm25 import BM25
from app.search.embed import Embedder, NgramEmbedder
from app.search.fusion import rrf
from app.search.rerank import Candidate, Reranker, load_reranker
from app.search.text import index_terms, query_terms


@dataclass
class Doc:
    id: str
    text: str
    title: str = ""
    meta: dict = field(default_factory=dict)
    boost: float = 0.0  # cộng vào điểm cuối, vd âm cho tài liệu lịch sử đã bị thay


@dataclass
class SearchConfig:
    k: int = 5
    mode: str = "hybrid"  # bm25 | vector | hybrid
    rerank: bool = True
    candidates: int = 50  # lấy bao nhiêu từ mỗi nhánh trước khi gộp
    rerank_k: int = 30  # bao nhiêu ứng viên đưa vào reranker
    rrf_k: int = 60
    expansion_weight: float = 0.5
    # trọng số RRF của nhánh vector; None = tự chọn theo model (0.5 với bản n-gram dự phòng, 1.0 với model thật)
    vector_weight: float | None = None


@dataclass
class Hit:
    doc: Doc
    score: float
    rank_bm25: int | None = None
    rank_vector: int | None = None
    rank_fused: int | None = None


def doc_passage(d: Doc) -> str:
    return f"{d.title}\n{d.text}" if d.title else d.text


class HybridIndex:
    def __init__(
        self,
        docs: Sequence[Doc],
        embedder: Embedder | None = None,
        reranker: Reranker | None | str = "default",
        expand: Callable[[str], list[str]] | None = None,
        vectors: np.ndarray | None = None,
    ):
        self.docs = list(docs)
        self.embedder = embedder or NgramEmbedder()
        self.expand = expand
        # Tiêu đề mục cha lặp thêm một lần: khớp ở tiêu đề nặng hơn khớp trong thân đoạn.
        terms = [index_terms(d.title) + index_terms(doc_passage(d)) for d in self.docs]
        self.bm25 = BM25(terms)
        if vectors is None:
            passages = [doc_passage(d) for d in self.docs]
            self.embedder.fit(passages)
            vectors = self.embedder.encode(passages, kind="passage") if passages else np.zeros((0, 1), np.float32)
        self.vectors = vectors
        idf = {t: v for t, v in self.bm25.idf.items() if "_" not in t and not t.startswith("~")}
        # reranker: "default" (theo cờ KNITAI_RERANK), chế độ auto/onnx/lexical/off, hoặc đối tượng dựng sẵn
        if isinstance(reranker, str):
            self.reranker = load_reranker(None if reranker == "default" else reranker, idf)
        else:
            self.reranker = reranker

    # --- từng nhánh -------------------------------------------------------------
    def _bm25_rank(self, query: str, n: int, ew: float) -> list[int]:
        q = query_terms(query)
        weights: dict[str, float] = {}
        if self.expand:
            for phrase in self.expand(query):
                for t in query_terms(phrase):
                    if t not in q:
                        weights.setdefault(t, ew)
                        q.append(t)
        return [i for i, _ in self.bm25.top(q, n, weights)]

    def _vector_rank(self, query: str, n: int) -> list[int]:
        if not len(self.docs):
            return []
        qv = self.embedder.encode([query], kind="query")[0]
        sims = self.vectors @ qv
        order = np.argsort(-sims, kind="stable")[:n]
        return [int(i) for i in order if sims[i] > 0]

    # --- tìm ----------------------------------------------------------------------
    def search(self, query: str, cfg: SearchConfig | None = None) -> list[Hit]:
        cfg = cfg or SearchConfig()
        if not query.strip() or not self.docs:
            return []
        rb = self._bm25_rank(query, cfg.candidates, cfg.expansion_weight) if cfg.mode != "vector" else []
        rv = self._vector_rank(query, cfg.candidates) if cfg.mode != "bm25" else []
        vw = cfg.vector_weight
        if vw is None:
            vw = 0.5 if isinstance(self.embedder, NgramEmbedder) else 1.0
        lists, weights = [], []
        for r, w in ((rb, 1.0), (rv, vw)):
            if r:
                lists.append(r)
                weights.append(w)
        fused = rrf(lists, k=cfg.rrf_k, weights=weights) if lists else []
        pos_b = {d: i + 1 for i, d in enumerate(rb)}
        pos_v = {d: i + 1 for i, d in enumerate(rv)}
        top = fused[: max(cfg.rerank_k, cfg.k)]
        if not top:
            return []
        best = top[0][1] or 1.0
        scored: list[tuple[int, float, int]] = []
        if cfg.rerank and self.reranker is not None:
            cands = [
                Candidate(text=self.docs[i].text, title=self.docs[i].title, prior=s / best) for i, s in top
            ]
            rs = self.reranker.score(query, cands)
            scored = [(i, r + self.docs[i].boost, fr) for fr, ((i, _), r) in enumerate(zip(top, rs, strict=False))]
        else:
            scored = [(i, s / best + self.docs[i].boost, fr) for fr, (i, s) in enumerate(top)]
        scored.sort(key=lambda x: (-x[1], x[2]))
        return [
            Hit(self.docs[i], round(float(sc), 4), pos_b.get(i), pos_v.get(i), fr + 1)
            for i, sc, fr in scored[: cfg.k]
        ]
