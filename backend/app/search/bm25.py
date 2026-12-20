"""BM25 (Okapi) thuần Python cho kho vài nghìn đoạn; dựng lại trong vài trăm ms."""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Sequence


class BM25:
    def __init__(self, docs_terms: Sequence[Sequence[str]], k1: float = 1.2, b: float = 0.75):
        self.k1, self.b = k1, b
        self.n = len(docs_terms)
        self.lens = [len(t) for t in docs_terms]
        self.avgdl = (sum(self.lens) / self.n) if self.n else 0.0
        self.postings: dict[str, list[tuple[int, int]]] = {}
        for i, terms in enumerate(docs_terms):
            for term, tf in Counter(terms).items():
                self.postings.setdefault(term, []).append((i, tf))
        self.idf = {
            t: math.log(1 + (self.n - len(p) + 0.5) / (len(p) + 0.5)) for t, p in self.postings.items()
        }

    def scores(self, query: Sequence[str], weights: dict[str, float] | None = None) -> dict[int, float]:
        out: dict[int, float] = {}
        if not self.n:
            return out
        k1, b, avg = self.k1, self.b, self.avgdl or 1.0
        for term, qtf in Counter(query).items():
            post = self.postings.get(term)
            if not post:
                continue
            w = self.idf[term] * (weights.get(term, 1.0) if weights else 1.0) * (1 + 0.2 * (qtf - 1))
            for i, tf in post:
                denom = tf + k1 * (1 - b + b * self.lens[i] / avg)
                out[i] = out.get(i, 0.0) + w * tf * (k1 + 1) / denom
        return out

    def top(self, query: Sequence[str], k: int, weights: dict[str, float] | None = None) -> list[tuple[int, float]]:
        s = self.scores(query, weights)
        return sorted(s.items(), key=lambda x: (-x[1], x[0]))[:k]
