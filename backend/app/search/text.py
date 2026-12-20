"""Chuẩn hóa và tách từ tiếng Việt cho tìm kiếm, gõ có dấu hay không dấu đều khớp.

Mỗi từ được đánh chỉ mục ở hai dạng:
- dạng bỏ dấu (``mat``), để câu gõ không dấu vẫn khớp;
- dạng có dấu có tiền tố ``~`` (``~mật``), chỉ khi từ gốc có dấu. Câu gõ có dấu khớp cả hai
  dạng nên được cộng điểm, tránh nhầm ``cổ`` (bo cổ) với ``cò`` (cò sợi) hay ``có``.
Thêm cặp từ liền nhau (``mat_do``) vì từ tiếng Việt thường là hai âm tiết.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable

_WORD = re.compile(r"\w+", re.UNICODE)

# Từ hư, chỉ bỏ khi khớp đúng dạng có dấu (để không bỏ nhầm "máy", "độ", "cổ").
STOP_ACCENTED = frozenset(
    "là của và cho trong được các những một này đó thì mà với khi để gì nào mấy bao nhiêu "
    "ở ra vào thế nào sao hay hoặc cũng đã đang sẽ rồi nhé ạ ơi".split()
)
# Dạng không dấu chỉ bỏ những từ không trùng với từ chuyên môn khi bỏ dấu.
STOP_FOLDED = frozenset("la cua va cho trong duoc cac nhung mot nay thi voi khi gi nao nhieu sao hoac".split())
STOP_EN = frozenset("the a an of is are what which how to in on for and or".split())


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def fold(s: str) -> str:
    """Bỏ dấu tiếng Việt, đổi đ thành d, chữ thường."""
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return unicodedata.normalize("NFC", s).replace("đ", "d")


def has_diacritics(s: str) -> bool:
    return fold(s) != s.lower()


def words(s: str) -> list[str]:
    """Các từ (chữ thường, NFC, giữ dấu)."""
    return [w for w in _WORD.findall(nfc(s).lower()) if w != "_"]


def _is_stop(w: str) -> bool:
    return w in STOP_ACCENTED or w in STOP_EN or (not has_diacritics(w) and w in STOP_FOLDED)


def content_words(s: str) -> list[str]:
    return [w for w in words(s) if not _is_stop(w)]


def index_terms(s: str, *, bigrams: bool = True) -> list[str]:
    """Thuật ngữ để đánh chỉ mục BM25 (có lặp, giữ tần suất)."""
    ws = content_words(s)
    out: list[str] = []
    for w in ws:
        f = fold(w)
        out.append(f)
        if f != w:
            out.append("~" + w)
    if bigrams:
        out.extend(f"{fold(a)}_{fold(b)}" for a, b in zip(ws, ws[1:], strict=False))
    return out


def query_terms(s: str, *, bigrams: bool = True) -> list[str]:
    """Thuật ngữ của câu hỏi. Từ gõ không dấu chỉ ra dạng bỏ dấu."""
    return index_terms(s, bigrams=bigrams)


def char_ngrams(s: str, ns: Iterable[int] = (3, 4)) -> list[str]:
    """N-gram ký tự trên dạng bỏ dấu, có dấu biên từ; chịu được gõ sai, thiếu dấu."""
    out: list[str] = []
    for w in content_words(s):
        f = f"<{fold(w)}>"
        out.append("w:" + f)
        for n in ns:
            if len(f) < n:
                continue
            out.extend(f[i : i + n] for i in range(len(f) - n + 1))
    return out


# --- khớp cụm từ gọi khi gõ sai (kho họa tiết, chuyển từ app/rag 20/12) -----------------------

def folded_tokens(s: str) -> list[str]:
    """Các từ ở dạng bỏ dấu, giữ cả từ hư (để giữ vị trí từ trong câu)."""
    return [fold(w) for w in words(s)]


def fold_words(s: str) -> str:
    """Câu bỏ dấu, các từ cách nhau một khoảng trắng, bỏ dấu câu."""
    return " ".join(folded_tokens(s))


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
    """Độ khớp (0..1) của cụm ``phrase`` trong câu đã tách từ bỏ dấu, và vị trí từ khớp (đầu, cuối).

    1.0: đúng nguyên cụm (bỏ dấu). 0.97: chỉ khác chỗ tách từ ("bongtuyet"). 0.85 / 0.75: sai 1 / 2
    chữ trong giới hạn :func:`allowed_typos`. 0: không khớp. Cụm một từ ≤ 4 ký tự phải đúng hẳn.
    """
    ph = folded_tokens(phrase)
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
            if n == 1 and size == 1 and len(ph[0]) <= 4:
                continue
            k = allowed_typos(len(target))
            if k == 0:
                continue
            d = levenshtein("".join(window), target, cutoff=k)
            if d <= k:
                s = (0.97, 0.85, 0.75)[d]
                if s > best:
                    best, span = s, (i, i + size)
    return best, span
