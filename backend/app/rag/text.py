"""Chuẩn hóa chữ tiếng Việt cho tìm kiếm: bỏ dấu, tách từ, đo độ giống khi gõ sai."""

from __future__ import annotations

import re
import unicodedata

_NON_WORD = re.compile(r"[^0-9a-z]+")


def fold(s: str) -> str:
    """Chữ thường, bỏ dấu (đ → d), mọi ký tự không phải chữ/số thành một khoảng trắng."""
    s = unicodedata.normalize("NFD", unicodedata.normalize("NFC", s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d")
    return _NON_WORD.sub(" ", s).strip()


# Từ chung chung, không mang nghĩa họa tiết: bỏ khi chấm BM25 (dạng đã bỏ dấu)
STOPWORDS = frozenset("""
hinh con cai chiec kieu mau hoa van tiet ve lam cho mot nhung cac va voi tren nen ao the la
co khong nhe di lay giong theo muon can minh em anh chi a an of the with
""".split())


def tokens(s: str) -> list[str]:
    return fold(s).split()


def levenshtein(a: str, b: str, cutoff: int | None = None) -> int:
    """Số phép sửa (thêm, bớt, thay, đổi chỗ hai ký tự liền nhau) để từ ``a`` thành ``b``."""
    if a == b:
        return 0
    if cutoff is not None and abs(len(a) - len(b)) > cutoff:
        return cutoff + 1
    prev2: list[int] | None = None
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i] + [0] * len(b)
        for j, cb in enumerate(b, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))
            if prev2 is not None and i > 1 and j > 1 and ca == b[j - 2] and a[i - 2] == cb:
                cur[j] = min(cur[j], prev2[j - 2] + 1)
        if cutoff is not None and min(cur) > cutoff:
            return cutoff + 1
        prev2, prev = prev, cur
    return prev[-1]


def allowed_typos(n: int) -> int:
    """Số lỗi gõ chấp nhận theo độ dài (chữ đã bỏ dấu, không tính khoảng trắng).

    Từ ≤ 4 ký tự phải đúng hẳn: bỏ dấu đã làm nhiều từ ngắn trùng nhau ("hồng"/"bông" chỉ cách 1 chữ).
    """
    if n <= 4:
        return 0
    if n <= 7:
        return 1
    return 2


def phrase_score(query_tokens: list[str], phrase: str) -> tuple[float, tuple[int, int] | None]:
    """Độ khớp (0..1) của cụm ``phrase`` trong câu đã tách từ, và vị trí từ khớp (đầu, cuối).

    1.0: đúng nguyên cụm (bỏ dấu). Dưới 1: khớp gần đúng, gõ sai trong giới hạn :func:`allowed_typos`
    (so cả khi gõ dính liền, ví dụ "bongtuyet"). 0: không khớp.
    """
    ph = tokens(phrase)
    if not ph or not query_tokens:
        return 0.0, None
    target = "".join(ph)
    best, span = 0.0, None
    n = len(ph)
    for size in {max(1, n - 1), n, n + 1}:
        for i in range(0, len(query_tokens) - size + 1):
            window = query_tokens[i:i + size]
            if size == n and window == ph:
                return 1.0, (i, i + size)
            joined = "".join(window)
            # cụm một từ ngắn (≤4 ký tự) phải đúng hẳn: tránh "tim"/"tin", "do"/"so"
            if n == 1 and size == 1 and len(ph[0]) <= 4:
                continue
            k = allowed_typos(len(target))
            if k == 0:
                continue
            d = levenshtein(joined, target, cutoff=k)
            if d <= k:
                s = (0.97, 0.85, 0.75)[d]  # 0: chỉ khác chỗ tách từ; 1–2 lỗi gõ
                if s > best:
                    best, span = s, (i, i + size)
    return best, span
