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
