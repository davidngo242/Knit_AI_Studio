"""Kho biểu tượng mở (289 hình, không cần mạng, không tốn lượt model), SPEC-BONAO-01 mục 2.9.

Dữ liệu ở ``engine/icons/``: lưới 0/1 đổi từ font Noto Emoji (Google, SIL OFL 1.1, ``LICENSE.txt``), tên
tiếng Việt và Anh trong ``icons.txt``; sinh lại bằng ``scripts/dash/page/gen_brain_icons.py``. Lưới chưa có
mũi đỡ sợi: người gọi đưa qua ``engine.motif_draw.repair``. Chỉ một số hình rõ được ở 7G.

Cách tra khớp bản JS trên tab Bộ não AI (``scripts/dash/page/brain-draw.js``), có test so.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import numpy as np

from engine import motif_draw as md

DATA = Path(__file__).resolve().parent / "icons" / "icons.json"
_ACCENT = re.compile("[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]")
_QUOTED = re.compile("[\"“”'‘’«»].*?[\"“”'‘’«»]")
# tên một chữ ("hổ", "pin") chỉ nhận khi đứng ngay sau các chữ này
CUES = frozenset({"con", "hinh", "tiet", "van", "ve", "cai", "chiec", "mot"})
# Chữ được phép đứng ngay sau tên hình (màu, mảnh, từ nối). Chữ lạ ("con bò cạp") là tên khác, không nhận.
_AFTER_PHRASES = (
    "xanh đỏ trắng đen vàng kem hồng xám nâu cam tím be navy "
    "bo cổ polo sát ba gi thân tay khăn áo len mảnh họa hoạ hoa hình màu nền viền kim in có với và cho trên một là "
    "theo kiểu vẽ motif pattern cái chiếc to nhỏ lớn đằng lặp xếp ở của đẹp phối tone đơn giản"
)


@dataclass(frozen=True)
class Icon:
    name: str
    aliases: tuple[str, ...]
    grids: dict = field(compare=False, repr=False)

    def grid(self, gauge: str | None) -> np.ndarray | None:
        """Lưới thô ở cỡ kim ``gauge``; None nếu hình không rõ được ở cỡ đó."""
        packed = self.grids.get(gauge or "12G")
        if not packed:
            return None
        width, rows = packed.split(":")
        return np.array([[int(c) for c in format(int(r, 36), f"0{width}b")] for r in rows.split(",")], dtype=np.int16)


@dataclass(frozen=True)
class Found:
    icon: Icon
    text: str    # cụm người gõ đã khớp
    words: int
    rest: str    # phần câu còn lại, để đọc màu, mảnh, cỡ kim


_AFTER = frozenset(md._fold(w) for w in _AFTER_PHRASES.split())


def _norm(s: str) -> str:
    return unicodedata.normalize("NFC", s or "").lower().strip()


@lru_cache(maxsize=1)
def _load() -> tuple[tuple[Icon, ...], dict[str, Icon]]:
    """(các hình, bảng tra): khóa là tên có dấu, và "~" + tên bỏ dấu cho câu gõ không dấu."""
    raw = json.loads(DATA.read_text(encoding="utf-8"))["icons"]
    icons = tuple(Icon(d["name"], tuple(d["aliases"]), {g: d[g] for g in ("12G", "7G") if g in d}) for d in raw)
    built = {a for p in md.PICTOGRAMS for a in p.aliases}
    at: dict[str, Icon] = {}
    for bare in (False, True):  # tên đủ trước, tên bỏ "con", "cái" sau
        for icon in icons:
            for alias in icon.aliases:
                name = re.sub("^(con|cái|chiếc) ", "", alias) if bare else alias
                if bare and (name == alias or name in built):
                    continue
                at.setdefault(name, icon)
                at.setdefault("~" + md._fold(name), icon)
    return icons, at


def all_icons() -> tuple[Icon, ...]:
    return _load()[0]


def lookup(*names: str) -> Icon | None:
    """Hình có tên đúng bằng một trong ``names`` (câu có dấu thì so có dấu: "chó" khác "cho")."""
    at = _load()[1]
    for n in names:
        s = _norm(n)
        if s:
            hit = at.get(s if _ACCENT.search(s) else "~" + md._fold(s))
            if hit:
                return hit
    return None


def find(text: str) -> Found | None:
    """Tên hình dài nhất trong cả câu; tìm trước khi tách màu ("hồng hạc", "quả cam" không phải màu)."""
    at = _load()[1]
    s = _QUOTED.sub(lambda m: " " * len(m.group()), _norm(text))
    accented = bool(_ACCENT.search(s))
    words = list(re.finditer(r"[^\W_]+", s))
    for n in range(min(5, len(words)), 0, -1):
        for i in range(len(words) - n + 1):
            part = " ".join(m.group() for m in words[i:i + n])
            icon = at.get(part if accented else "~" + md._fold(part))
            if not icon:
                continue
            if n == 1 and len(words) > 1 and not (i > 0 and md._fold(words[i - 1].group()) in CUES):
                continue
            if i + n < len(words):
                nxt = md._fold(words[i + n].group())
                if not nxt[:1].isdigit() and nxt not in _AFTER:
                    continue
            rest = " ".join((s[:words[i].start()] + " " + s[words[i + n - 1].end():]).split())
            return Found(icon, part, n, rest)
    return None
