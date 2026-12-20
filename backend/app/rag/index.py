"""Chỉ mục tìm kiếm kết hợp: cụm từ gọi (khớp đúng hoặc gõ sai), BM25 trên chữ bỏ dấu, và theo nghĩa.

Mỗi tài liệu có ``phrases`` (tên và các từ gọi: "tuần lộc", "con hươu", "reindeer") và ``text``
(chữ dài hơn để BM25 và model nhúng đọc). Điểm cuối 0..1 là điểm cao nhất của ba đường:

* ``phrase``: cụm từ gọi nằm trong câu (bỏ dấu, chấp nhận lỗi gõ theo độ dài, ``text.phrase_score``);
* ``bm25``: từ trùng, chuẩn hóa theo điểm cao nhất của lượt tìm, nhân 0,6 (chỉ để gợi ý);
* ``semantic``: cosin vector nhúng, đổi thang từ ``SEM_FLOOR`` lên 1 (chỉ khi bật model nhúng).

``Hit.via`` ghi đường nào cho điểm, để giao diện và Bộ não biết kết quả do khớp chữ hay do model.
Bên dùng tự đặt ngưỡng: chọn tự động chỉ khi khớp chữ chắc chắn; theo nghĩa thì đưa ra gợi ý.
Có thể thêm bước xếp hạng lại (reranker) qua tham số ``rerank`` của :meth:`HybridIndex.search`.
"""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Callable
from dataclasses import dataclass, field

from app.rag import embed as embedding
from app.rag.text import STOPWORDS, fold, phrase_score, tokens

SEM_FLOOR = 0.55   # cosin dưới mức này coi như không liên quan
BM25_WEIGHT = 0.6
K1, B = 1.2, 0.75


@dataclass
class Doc:
    id: str
    phrases: list[str]
    text: str = ""
    meta: dict = field(default_factory=dict)


@dataclass
class Hit:
    id: str
    score: float
    via: str                     # "phrase" | "bm25" | "semantic"
    phrase: float = 0.0
    bm25: float = 0.0
    semantic: float = 0.0
    matched: str = ""            # cụm từ gọi khớp (khi via == "phrase")
    span: tuple[int, int] | None = None  # vị trí từ khớp trong câu đã tách từ
    meta: dict = field(default_factory=dict)


class HybridIndex:
    def __init__(self, docs: list[Doc]):
        self.docs = docs
        self._phrases = [[(p, fold(p)) for p in d.phrases if fold(p)] for d in docs]
        self._toks = [[w for w in tokens(" ".join(d.phrases) + " " + d.text) if w not in STOPWORDS] for d in docs]
        n = max(1, len(docs))
        df: Counter[str] = Counter()
        for t in self._toks:
            df.update(set(t))
        self._idf = {w: math.log(1 + (n - c + 0.5) / (c + 0.5)) for w, c in df.items()}
        self._avg = sum(len(t) for t in self._toks) / n or 1.0
        self._tf = [Counter(t) for t in self._toks]

    def _bm25(self, q: list[str]) -> list[float]:
        out = []
        for tf, toks in zip(self._tf, self._toks):
            s = 0.0
            for w in set(q):
                f = tf.get(w, 0)
                if f:
                    s += self._idf[w] * f * (K1 + 1) / (f + K1 * (1 - B + B * len(toks) / self._avg))
            out.append(s)
        return out

    def _semantic(self, query: str, target) -> list[float] | None:
        if target is None or not self.docs:
            return None
        try:
            vecs = embedding.embed([query] + [d.text or " ".join(d.phrases) for d in self.docs], target)
        except embedding.EmbedError:
            return None
        q = vecs[0]
        return [embedding.cosine(q, v) for v in vecs[1:]]

    def search(self, query: str, k: int = 5, *, min_score: float = 0.35, semantic: bool = True,
               rerank: Callable[[str, list[Hit]], list[Hit]] | None = None) -> list[Hit]:
        """Tài liệu hợp với ``query``, điểm cao trước. ``semantic=False`` bỏ qua model nhúng."""
        q = tokens(query)
        if not q or not self.docs:
            return []
        bm = self._bm25([w for w in q if w not in STOPWORDS and len(w) > 3])
        top = max(bm) or 1.0
        sem = self._semantic(query, embedding.active()) if semantic else None
        hits: list[Hit] = []
        for i, d in enumerate(self.docs):
            ps, span, matched = 0.0, None, ""
            for raw, _ in self._phrases[i]:
                s, sp = phrase_score(q, raw)
                if s > ps:
                    ps, span, matched = s, sp, raw
            b = BM25_WEIGHT * bm[i] / top if bm[i] else 0.0
            cs = sem[i] if sem else 0.0
            sv = max(0.0, (cs - SEM_FLOOR) / (1 - SEM_FLOOR)) if sem else 0.0
            score, via = max((ps, "phrase"), (b, "bm25"), (sv, "semantic"))
            if score >= min_score:
                hits.append(Hit(id=d.id, score=round(score, 4), via=via, phrase=round(ps, 4), bm25=round(b, 4),
                                semantic=round(cs, 4), matched=matched, span=span, meta=d.meta))
        hits.sort(key=lambda h: (-h.score, h.id))
        if rerank:
            hits = rerank(query, hits)
        return hits[:k]
