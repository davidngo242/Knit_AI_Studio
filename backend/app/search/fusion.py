"""Gộp nhiều danh sách xếp hạng bằng Reciprocal Rank Fusion (RRF)."""

from __future__ import annotations

from collections.abc import Sequence


def rrf(rankings: Sequence[Sequence[int]], k: int = 60, weights: Sequence[float] | None = None) -> list[tuple[int, float]]:
    """Mỗi ranking là danh sách id theo thứ tự tốt nhất trước. Trả (id, điểm) giảm dần."""
    score: dict[int, float] = {}
    for j, ranking in enumerate(rankings):
        w = weights[j] if weights else 1.0
        for rank, doc_id in enumerate(ranking):
            score[doc_id] = score.get(doc_id, 0.0) + w / (k + rank + 1)
    return sorted(score.items(), key=lambda x: (-x[1], x[0]))
