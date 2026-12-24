"""Tự vẽ họa tiết khi kho chưa có (SPEC-BONAO-01 mục 2.9): khối từ model hoặc hình dựng sẵn đổ ra lưới
(``engine.motif_shapes``), rồi tự sửa cho qua bộ kiểm.

Lưới ``cells[r][c]``: 0 nền, 1 sợi chính, 2 sợi phụ. Hàng 0 là hàng trên cùng của hình.

Các bước tự sửa (đều ghi lại để thợ thấy máy đã đổi gì):

1. ``fit``: thu về khổ hợp cỡ kim (``SIZE`` tính theo kim; số hàng nhân tỉ lệ mũi), giữ tỉ lệ. Hình đổ từ
   khối đã đúng khổ nên không đổi.
2. ``clean_specks``: bỏ mũi sợi đứng một mình giữa nền (8 ô quanh đều là nền). Ô lẻ nằm trong
   thân hình (mắt, đốm sợi phụ, lỗ nền) được giữ vì đó là chi tiết vẽ.
   Khối 2 màu (mặc định): sợi phụ thành lỗ nền.
3. ``limit_row_colors``: hàng nào quá số màu cho phép (``max_colors_per_row`` của hồ sơ máy) thì
   đổi màu ít dùng nhất của hàng sang sợi chính.
4. ``add_margin``: thêm nền quanh hình để các ô lặp không dính nhau.
5. Mũi đỡ sợi cho mọi đoạn trôi dài quá ngưỡng float (``float_max_stitches``, số tạm chờ xưởng), tính cả
   mối nối khi khối lặp ngang như ``engine.motif_blocks.float_report``. Khối 2 màu: ``motif_shapes.tie_even``
   rải đều, tránh mép hình. ``tie_down`` là lưới an toàn sau đó và là cách chính cho khối 3 màu.

Trạng thái: thử nghiệm, chưa dệt kiểm chứng. Ngưỡng lấy từ ``presets/machines.json`` (số tạm).
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import asdict, dataclass, field

import numpy as np

from engine import motif_blocks as mb
from engine import motif_shapes as ms
from engine.dat_check import PRESETS
from engine.pictograms import ART

# Khổ hình (số kim) hợp từng cỡ kim, số hàng tối đa = max x tỉ lệ mũi (``max_rows``): nhỏ hơn thì hình vỡ, lớn hơn thì không còn là họa tiết lặp
SIZE = {"7G": {"min": 8, "max": 14}, "12G": {"min": 12, "max": 24}}
MARGIN = (1, 2)  # (hàng, kim) nền thêm quanh hình
DEFAULT_ROW_COLORS = {"7G": 3, "12G": 3}


def size_of(gauge: str | None) -> dict:
    return SIZE.get(gauge or "12G", SIZE["12G"])


def max_rows(gauge: str | None) -> int:
    return ms._round(size_of(gauge)["max"] * ms.aspect(gauge))


def max_colors_per_row(gauge: str | None) -> int:
    g = gauge if gauge in DEFAULT_ROW_COLORS else "12G"
    try:
        data = json.loads(PRESETS.read_text(encoding="utf-8"))
        for p in data.get("presets", []):
            if p.get("id") == g:
                return int(p["max_colors_per_row"]["value"])
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return DEFAULT_ROW_COLORS[g]


def trim(cells: np.ndarray) -> np.ndarray:
    """Cắt hàng, cột toàn nền ở mép."""
    a = np.asarray(cells)
    ys, xs = np.nonzero(a)
    if not len(ys):
        raise ValueError("Lưới không có mũi họa tiết nào")
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# ---------------- hình dựng sẵn ----------------

@dataclass(frozen=True)
class Pictogram:
    id: str
    name: str
    aliases: tuple[str, ...]
    shapes: list = field(compare=False, repr=False)
    sym: bool = False

    def grid(self, gauge: str | None) -> np.ndarray:
        """Lưới thô của hình ở cỡ kim ``gauge`` (chưa có nền quanh và mũi đỡ sợi)."""
        return ms.rasterize(self.shapes, self.sym, gauge, size_of(gauge)["max"])


def _fold(s: str) -> str:
    """Chữ thường, bỏ dấu (đ → d), ký tự không phải chữ/số thành một khoảng trắng."""
    s = unicodedata.normalize("NFD", unicodedata.normalize("NFC", s or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("đ", "d")
    return " ".join(re.sub(r"[^0-9a-z]+", " ", s).split())


def _load() -> list[Pictogram]:
    out = []
    for chunk in ART.split("@")[1:]:
        lines = [ln.strip() for ln in chunk.strip().splitlines() if ln.strip()]
        pid, name, aliases, sym = (lines[0].split("|") + ["", "", ""])[:4]
        names = tuple(a.strip() for a in [name, *aliases.split(",")] if a.strip())
        out.append(Pictogram(id=pid, name=name, aliases=names,
                             shapes=[json.loads(ln) for ln in lines[1:]], sym=sym == "sym"))
    return out


PICTOGRAMS = _load()
# Từ gọi ngắn, bỏ dấu thì trùng từ hay gặp: câu có dấu phải gõ đúng dấu mới khớp.
SAME_ACCENTS = frozenset({"rồng", "ong", "tôm"})
# Khổ 14 kim (7G hình nhỏ) không nhận ra được: chỉ vẽ từ khổ 24 kim.
FINE_ONLY = frozenset({"rong", "ong", "tom"})


def find_pictogram(subject: str) -> Pictogram | None:
    """Hình dựng sẵn có từ gọi khớp nguyên cụm trong ``subject`` (bỏ dấu); cụm dài hơn thắng."""
    hit = match_pictogram(subject)
    return hit[0] if hit else None


def match_pictogram(subject: str) -> tuple[Pictogram, str] | None:
    """Như ``find_pictogram`` nhưng trả cả từ gọi đã khớp (bỏ dấu), để biết khớp trọn hay một phần."""
    s = " " + _fold(subject) + " "
    typed = " " + " ".join(re.findall(r"\w+", unicodedata.normalize("NFC", subject or "").lower())) + " "
    accented = not typed.isascii()
    best: tuple[int, Pictogram, str] | None = None
    for p in PICTOGRAMS:
        for a in p.aliases:
            fa = _fold(a)
            if len(fa.replace(" ", "")) < 2:
                continue
            if accented and a in SAME_ACCENTS and f" {a} " not in typed:
                continue  # "áo rộng" không phải "rồng", "ông già" không phải "ong"
            if f" {fa} " in s and (best is None or len(fa) > best[0]):
                best = (len(fa), p, fa)
    return (best[1], best[2]) if best else None


# ---------------- tự sửa ----------------

def fit(cells: np.ndarray, gauge: str | None) -> tuple[np.ndarray, str | None]:
    """Thu lưới vào khổ của cỡ kim (kim ≤ ``SIZE`` max, hàng ≤ ``max_rows``). Hình nhỏ hơn thì giữ nguyên."""
    a = np.asarray(cells)
    h, w = a.shape
    k = min(size_of(gauge)["max"] / w, max_rows(gauge) / h)
    if k >= 1:
        return a, None
    nh, nw = max(3, round(h * k)), max(3, round(w * k))
    ys = np.minimum((np.arange(nh) + 0.5) * h / nh, h - 1).astype(int)
    xs = np.minimum((np.arange(nw) + 0.5) * w / nw, w - 1).astype(int)
    return a[np.ix_(ys, xs)], f"Thu hình {w}×{h} về {nw}×{nh} mũi cho {gauge or '12G'}"


def clean_specks(cells: np.ndarray) -> tuple[np.ndarray, int]:
    a = np.array(cells, dtype=np.int16)
    h, w = a.shape
    pad = np.pad(a, 1, constant_values=0)
    n = 0
    for y in range(h):
        for x in range(w):
            if a[y, x] != 0 and np.count_nonzero(pad[y:y + 3, x:x + 3]) == 1:
                a[y, x] = 0  # mũi sợi đứng một mình giữa nền: nhiễu, không phải chi tiết
                n += 1
    return a, n


def limit_row_colors(cells: np.ndarray, k: int) -> tuple[np.ndarray, int]:
    a = np.array(cells, dtype=np.int16)
    n = 0
    for y in range(a.shape[0]):
        vals, counts = np.unique(a[y], return_counts=True)
        while len(vals) > k:
            order = [v for _, v in sorted(zip(counts, vals)) if v != 0]
            drop = order[0]
            target = 1 if drop != 1 and 1 in vals else 0
            n += int((a[y] == drop).sum())
            a[y][a[y] == drop] = target
            vals, counts = np.unique(a[y], return_counts=True)
    return a, n


def add_margin(cells: np.ndarray, margin: tuple[int, int] = MARGIN) -> np.ndarray:
    return np.pad(np.asarray(cells, dtype=np.int16), ((margin[0], margin[0]), (margin[1], margin[1])))


def _row_gaps(row: np.ndarray, c: int, limit: int) -> list[tuple[int, int]]:
    """Đoạn trôi quá ngưỡng của màu ``c`` trên một hàng vòng tròn: (vị trí đầu, độ dài)."""
    w = len(row)
    pos = np.flatnonzero(row == c)
    if len(pos) == 0:
        return []
    out = []
    for i, p in enumerate(pos):
        nxt = pos[(i + 1) % len(pos)] + (w if i == len(pos) - 1 else 0)
        gap = int(nxt - p - 1)
        if gap > limit:
            out.append((int(p) + 1, gap))
    return out


def _prefer(c: int, v: int) -> bool:
    """Ô nên dùng làm mũi đỡ sợi màu ``c``: sợi phụ đỡ trong thân hình, không chấm ra nền."""
    return v != 0 if c >= 2 else True


def tie_down(cells: np.ndarray, limit: int) -> tuple[np.ndarray, int]:
    """Chèn mũi đỡ sợi cho mọi đoạn trôi dài quá ``limit`` (hàng vòng tròn, mọi màu).

    Đi dọc đoạn trôi, mỗi lần nhảy xa nhất được (``limit + 1`` ô), lùi lại tìm ô hợp (``_prefer``);
    hàng lẻ lùi thêm một ô để chấm đỡ hai hàng liền kề không thẳng cột.
    """
    a = np.array(cells, dtype=np.int16)
    h, w = a.shape
    added = 0

    def safe(row: np.ndarray, x: int, c: int) -> bool:
        """Đổi ô ``x`` sang ``c`` không làm màu cũ của ô đó trôi quá ngưỡng."""
        old = int(row[x])
        if old == c:
            return True
        before = len(_row_gaps(row, old, limit))
        row[x] = c
        ok = len(_row_gaps(row, old, limit)) <= before
        row[x] = old
        return ok

    for y in range(h):
        for _ in range(4 * w):  # sửa từng đoạn, tính lại sau mỗi lần đổi
            gaps = [(int(c), g) for c in np.unique(a[y]) for g in _row_gaps(a[y], int(c), limit)]
            if not gaps:
                break
            c, (start, gap) = gaps[0]
            prev, end = start - 1, start + gap  # ô màu c trước và sau đoạn (tọa độ chưa chia vòng)
            while end - prev - 1 > limit:
                far = min(prev + limit + 1, end - 1) - (y % 2 if limit > 1 else 0)
                far = max(far, prev + 1)
                span = range(far, prev, -1)
                pick = next((x for x in span if _prefer(c, a[y, x % w]) and safe(a[y], x % w, c)),
                            next((x for x in span if safe(a[y], x % w, c)), far))
                a[y, pick % w] = c
                added += 1
                prev = pick
    return a, added


def checks(cells: np.ndarray, gauge: str | None) -> dict:
    """Bộ kiểm của khối tự vẽ: float (khối lặp 3 x 3), số màu mỗi hàng, mũi sợi lẻ."""
    a = np.asarray(cells)
    lim = mb.float_limit(gauge)
    fl = mb.float_report(a, lim)
    k = max_colors_per_row(gauge)
    worst = max(len(np.unique(r)) for r in a)
    _, specks = clean_specks(a)
    items = [
        {"key": "float", "ok": fl.ok, "text": f"Float ≤ {lim} mũi", "detail": f"dài nhất {fl.max_float}, ngưỡng tạm chờ xưởng"},
        {"key": "colors_per_row", "ok": worst <= k, "text": f"≤ {k} màu mỗi hàng", "detail": f"nhiều nhất {worst}"},
        {"key": "specks", "ok": True, "text": "Mũi lẻ", "detail": f"{specks} mũi đỡ sợi đứng riêng" if specks else "không có"},
    ]
    return {"ok": all(i["ok"] for i in items), "items": items, "float": fl.to_dict(), "max_colors_per_row": worst}


@dataclass
class Drawn:
    cells: list[list[int]]
    width: int
    height: int
    fixes: list[str]
    checks: dict

    def to_dict(self) -> dict:
        return asdict(self)


def repair(cells, gauge: str | None = "12G", n_colors: int = 2, size: str | None = None) -> Drawn:
    """Lưới thô (model hoặc hình dựng sẵn) thành khối lặp qua bộ kiểm, kèm danh sách đã sửa gì.

    ``n_colors`` 2 (mặc định): sợi phụ thành lỗ nền (mắt, đốm), mỗi hàng chỉ 2 sợi nên ít mũi đỡ.
    ``size``: khổ hình theo cỡ kim khác ("12G" cho hình lớn trên thân 7G); ngưỡng kiểm vẫn theo ``gauge``.
    3: giữ sợi phụ; sợi phụ trôi qua nền thì cũng phải chấm đỡ ra nền.
    """
    fixes: list[str] = []
    a = trim(np.asarray(cells, dtype=np.int16))
    if n_colors <= 2 and (a == 2).any():
        a = np.where(a == 2, 0, a)
        fixes.append("Sợi phụ thành lỗ nền (khối 2 màu)")
    a, note = fit(a, size or gauge)
    if note:
        fixes.append(note)
    a, n = clean_specks(a)
    if n:
        fixes.append(f"Bỏ {n} mũi lẻ")
    a, n = limit_row_colors(a, max_colors_per_row(gauge))
    if n:
        fixes.append(f"Đổi {n} mũi cho đủ ≤ {max_colors_per_row(gauge)} màu mỗi hàng")
    a = add_margin(trim(a))
    n = 0
    if a.max() <= 1:
        a, n = ms.tie_even(a, mb.float_limit(gauge))
    a, extra = tie_down(a, mb.float_limit(gauge))
    if n + extra:
        fixes.append(f"Rải {n + extra} mũi đỡ sợi cho float ≤ {mb.float_limit(gauge)} mũi")
    return Drawn(cells=a.tolist(), width=int(a.shape[1]), height=int(a.shape[0]), fixes=fixes, checks=checks(a, gauge))


def to_block(drawn: Drawn, colors: list[str]) -> mb.Block:
    a = np.asarray(drawn.cells, dtype=np.int16)
    n = int(a.max()) + 1
    return mb.Block(cells=drawn.cells, colors=list(colors)[:max(2, n)], width=drawn.width, height=drawn.height,
                    n_colors=n, float=drawn.checks["float"], hash=mb.block_hash(a), repeat=False)
