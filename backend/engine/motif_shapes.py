"""Vẽ họa tiết bằng khối rồi đổ ra lưới mũi (SPEC-BONAO-01 mục 2.9).

Hình tả bằng khối trên khung vuông 100 x 100 theo kích thước THẬT của vải (y đi xuống):

    ["e", cx, cy, rx, ry, góc]   bầu dục          ["p", [x, y, ...]]        đa giác
    ["c", [x, y, ...]]           khối cong kín    ["l", dày, [x, y, ...]]   nét gấp khúc
    ["s", dày, [x, y, ...]]      nét cong

Thêm ``-`` trước tên khối (``-e``, ``-l``...) để khoét thành nền (mắt, vân, khe). ``sym``: soi gương qua x = 50.
Một mũi dệt rộng hơn cao, nên lưới cần nhiều hàng hơn kim để hình không bị bẹt (``aspect``).

Bản JavaScript tương ứng: ``scripts/dash/page/brain-draw.js`` (test so hai bên từng ô).
"""

from __future__ import annotations

import json
import math

import numpy as np

from engine import motif_blocks as mb

OPS = ("e", "p", "c", "l", "s")
DEFAULT_ASPECT = 67 / 47
SUB = 5  # mỗi mũi chia SUB x SUB điểm khi đổ khối
MAX_SHAPES = 60


def aspect(gauge: str | None) -> float:
    """Mật độ hàng / mật độ kim của hồ sơ cỡ kim (số tạm, chờ xưởng)."""
    try:
        for p in json.loads(mb.PRESETS.read_text(encoding="utf-8")).get("presets", []):
            if p.get("id") == (gauge or "12G"):
                d = p["density_per_10cm"]
                return float(d["courses"]) / float(d["wales"])
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError):
        pass
    return DEFAULT_ASPECT


def _round(x: float) -> int:
    return math.floor(x + 0.5)


# ---------------- đọc khối ----------------

def _num(v) -> float:
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or abs(v) > 400:
        raise ValueError("Tọa độ khối không hợp lệ")
    return float(v)


def _pairs(a, least: int) -> list[tuple[float, float]]:
    if not isinstance(a, (list, tuple)) or len(a) < 2 * least or len(a) % 2 or len(a) > 160:
        raise ValueError("Điểm của khối không hợp lệ")
    return [(_num(a[i]), _num(a[i + 1])) for i in range(0, len(a), 2)]


def _curve(pts: list[tuple[float, float]], closed: bool) -> list[tuple[float, float]]:
    """Catmull-Rom qua các điểm, 8 đoạn nhỏ mỗi khoảng."""
    n = len(pts)

    def at(i: int):
        return pts[i % n] if closed else pts[max(0, min(n - 1, i))]

    out = []
    for i in range(n if closed else n - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for k in range(8):
            t = k / 8
            out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
                                    + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t) for j in (0, 1)))
    if not closed:
        out.append(pts[-1])
    return out


class _Shape:
    """Một khối đã kiểm: ``box`` và ``inside(x, y, min_w)`` nhận mảng điểm."""

    def __init__(self, raw, mirror: bool):
        if not isinstance(raw, (list, tuple)) or not raw:
            raise ValueError("Khối không hợp lệ")
        op = str(raw[0])
        self.cut = op.startswith("-")
        self.kind = op[1:] if self.cut else op
        if self.kind not in OPS:
            raise ValueError(f"Khối lạ: {op[:12]}")
        self.line = self.kind in ("l", "s")
        need = 5 if self.kind == "e" else 3 if self.line else 2
        if len(raw) < need:
            raise ValueError("Khối thiếu tham số")

        def mx(x: float) -> float:
            return 100 - x if mirror else x

        if self.kind == "e":
            self.cx, self.cy, self.rx, self.ry = mx(_num(raw[1])), _num(raw[2]), _num(raw[3]), _num(raw[4])
            if self.rx <= 0 or self.ry <= 0:
                raise ValueError("Bầu dục không hợp lệ")
            r = (_num(raw[5]) if len(raw) > 5 and raw[5] else 0) * math.pi / 180 * (-1 if mirror else 1)
            self.c, self.s = math.cos(r), math.sin(r)
            ex, ey = math.hypot(self.rx * self.c, self.ry * self.s), math.hypot(self.rx * self.s, self.ry * self.c)
            self.box = (self.cx - ex, self.cy - ey, self.cx + ex, self.cy + ey)
            return
        pts = [(mx(x), y) for x, y in _pairs(raw[2] if self.line else raw[1], 2 if self.line else 3)]
        self.pts = _curve(pts, self.kind == "c") if self.kind in ("c", "s") else pts
        self.half = abs(_num(raw[1])) / 2 if self.line else 0.0
        xs, ys = [p[0] for p in self.pts], [p[1] for p in self.pts]
        self.box = (min(xs) - self.half, min(ys) - self.half, max(xs) + self.half, max(ys) + self.half)

    def inside(self, x: np.ndarray, y: np.ndarray, min_w: float) -> np.ndarray:
        if self.kind == "e":
            u = (x - self.cx) * self.c + (y - self.cy) * self.s
            v = -(x - self.cx) * self.s + (y - self.cy) * self.c
            return (u / self.rx) ** 2 + (v / self.ry) ** 2 <= 1
        out = np.zeros(x.shape, dtype=bool)
        if not self.line:
            j = len(self.pts) - 1
            for i, (xi, yi) in enumerate(self.pts):
                xj, yj = self.pts[j]
                if yi != yj:  # cạnh ngang không cắt tia
                    out ^= ((yi > y) != (yj > y)) & (x < (xj - xi) * (y - yi) / (yj - yi) + xi)
                j = i
            return out
        lim = max(self.half, min_w / 2) ** 2
        for (ax, ay), (bx, by) in zip(self.pts, self.pts[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((x - ax) * dx + (y - ay) * dy) / ((dx * dx + dy * dy) or 1), 0, 1)
            out |= (ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 <= lim
        return out


def read_shapes(shapes, sym: bool = False) -> list[_Shape]:
    if not isinstance(shapes, (list, tuple)) or not shapes or len(shapes) > MAX_SHAPES:
        raise ValueError("Danh sách khối không hợp lệ")
    return [_Shape(s, m) for s in shapes for m in ((False, True) if sym else (False,))]


# ---------------- đổ ra lưới ----------------

def rasterize(shapes, sym: bool, gauge: str | None, max_wales: int) -> np.ndarray:
    """Đổ khối ra lưới 0/1 vừa ``max_wales`` kim (cạnh dài nhất tính theo kích thước vải), đúng tỉ lệ vải."""
    parts = read_shapes(shapes, sym)
    add = [s for s in parts if not s.cut]
    if not add:
        raise ValueError("Hình không có khối nào")
    x_lo, y_lo = min(s.box[0] for s in add), min(s.box[1] for s in add)
    x_hi, y_hi = max(s.box[2] for s in add), max(s.box[3] for s in add)
    bw, bh = x_hi - x_lo, y_hi - y_lo
    if bw < 2 or bh < 2:
        raise ValueError("Hình quá nhỏ")
    u = max(bw, bh) / max_wales  # bề rộng một mũi theo đơn vị khung
    v = u / aspect(gauge)
    w = max(3, _round(bw / u))
    if sym and w % 2 == 0:
        w += 1 if w < max_wales else -1
    h = max(3, _round(bh / v))
    x0, y0 = (x_lo + x_hi) / 2 - w * u / 2, (y_lo + y_hi) / 2 - h * v / 2
    # điểm con: mảng (h, w, SUB*SUB)
    sj, si = (k.ravel() for k in np.mgrid[0:SUB, 0:SUB])
    cx, cy = x0 + np.arange(w) * u, y0 + np.arange(h) * v
    px = np.broadcast_to(cx[None, :, None] + (si + 0.5) / SUB * u, (h, w, SUB * SUB))
    py = np.broadcast_to(cy[:, None, None] + (sj + 0.5) / SUB * v, (h, w, SUB * SUB))
    sub = np.zeros((h, w, SUB * SUB), dtype=bool)
    half = SUB * SUB / 2
    for s in parts:
        on = s.inside(px, py, u)
        if not (s.cut or s.line):
            sub |= on
            continue
        n = on.sum(axis=2)
        cells = n >= half
        if not cells.any() and n.max() > 0:  # chi tiết nhỏ (mắt) luôn còn ít nhất một mũi
            cells[np.unravel_index(int(n.argmax()), n.shape)] = True
        sub[cells] = not s.cut
    out = (sub.sum(axis=2) >= half).astype(np.int16)
    ys, xs = np.nonzero(out)
    if not len(ys):
        raise ValueError("Lưới không có mũi họa tiết nào")
    return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


# ---------------- mũi đỡ sợi rải đều ----------------

def tie_even(cells: np.ndarray, limit: int) -> tuple[np.ndarray, int]:
    """Chèn mũi đỡ sợi cho khối 2 màu: mọi đoạn trôi ≤ ``limit`` (hàng vòng tròn), chấm tránh mép hình và
    tránh dính nhau; hình đối xứng thì chấm trong hình cũng đối xứng. Quy hoạch động từng đoạn, lặp 4 lượt.
    """
    g = np.asarray(cells, dtype=np.int16)
    h, w = g.shape
    sym = bool((g == g[:, ::-1]).all())
    tie = np.zeros_like(g)
    runs = []  # (hàng, cột đầu, độ dài, màu)
    for y, row in enumerate(g):
        if len(np.unique(row)) < 2:
            continue
        st = next(x for x in range(w) if row[x] != row[x - 1])
        i = 0
        while i < w:
            s = (st + i) % w
            n = 1
            while i + n < w and row[(s + n) % w] == row[s]:
                n += 1
            if n > limit:
                runs.append((y, s, n, int(row[s])))
            i += n

    def seam(r) -> bool:  # nền giữa hai hình cạnh nhau: rải so le tự do
        return r[1] + r[2] > w

    def mid(r) -> bool:  # đoạn nằm giữa trục: tự nó đối xứng
        return not seam(r) and 2 * r[1] + r[2] == w

    def cost(r, k: int) -> int:
        y, x, c = r[0], r[1] + k - 1, 10
        for dy in range(-2, 3):
            if not 0 <= y + dy < h:
                continue
            for dx in range(-2, 3):
                if not dy and not dx:
                    continue
                near, xx = max(abs(dy), abs(dx)) == 1, (x + dx) % w
                if g[y + dy, xx] != r[3]:
                    c += 14 if near else 5  # sát mép hình: làm méo nét
                if tie[y + dy, xx]:
                    c += 16 if near else (7 if dx == 0 else 2)  # dính chấm khác
        return c

    def solve(r) -> list[int]:
        n = r[2]
        half = sym and mid(r)
        last = (n + 1) // 2 if half else n
        best, came = [0] + [math.inf] * last, [0] * (last + 1)
        end = (math.inf, 0)
        for k in range(1, last + 1):
            paired = half and 2 * k != n + 1
            own = cost(r, k) * (2 if paired else 1)
            for p in range(max(0, k - limit - 1), k):
                c = best[p] + own + (12 if p and k - p < 4 else 0)
                if c < best[k]:
                    best[k], came[k] = c, p
            gap = n + 1 - 2 * k if half else n + 1 - k
            total = best[k] + (12 if half and 0 < gap < 4 else 0)
            if gap <= limit + 1 and total < end[0]:
                end = (total, k)
        out, k = [], end[1]
        while k > 0:
            out.append(k)
            if half and 2 * k != n + 1:
                out.append(n + 1 - k)
            k = came[k]
        return out

    def put(r, ks, val: int) -> None:
        for k in ks:
            x = (r[1] + k - 1) % w
            tie[r[0], x] = val
            if sym and not seam(r):
                tie[r[0], w - 1 - x] = val

    for _ in range(4):
        for r in runs:
            if sym and not seam(r) and r[1] + (r[2] - 1) / 2 > (w - 1) / 2:
                continue  # nửa phải lấy gương của nửa trái
            put(r, range(1, r[2] + 1), 0)
            put(r, solve(r), 1)
    return np.where(tie == 1, 1 - g, g).astype(np.int16), int(tie.sum())
