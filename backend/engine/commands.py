"""Bốn lệnh chỉnh lưới theo kiểu KnitPaint, viết thuần numpy để test và để lớp AI gọi như công cụ.

Tham khảo thao tác của SDS-ONE APEX3 KnitPaint (tài liệu mô tả UI, 03/12/2026):
  repeat   Base Pattern Repeat: lặp một mẫu cơ sở vào vùng đích, chế độ Force / Clipper, danh sách mã đích
  insert   Insert / Delete: chèn hoặc xóa N hàng / cột, có chế độ lặp (nhân bản dòng sát bên)
  delete
  mask     Mask Color: khóa danh sách mã, mọi lệnh khác phải bỏ qua ô đang mang mã bị khóa
  change   Color Change / Exchange / Except, một cặp hoặc nhiều cặp, có By Line (chỉ một số hàng/cột)
  line     Line: kẻ nét liền hoặc nét đứt 1x1, 2x2 (tùy chọn)

Quy ước KnitAI (tạm, chờ đối chiếu với KnitPaint thật của xưởng):
  * Canvas có hai lớp cùng kích thước: ``m`` lớp màu sợi (mã 0..k-1, -1 ngoài hình mảnh) và ``S`` lớp loại mũi
    (mã 0..255). ``valid`` đánh dấu ô nằm trong hình mảnh; ô ngoài hình mảnh không bao giờ bị sửa.
  * Mask khóa theo MÃ HIỆN CÓ của ô, riêng cho từng lớp. Ô đang mang mã bị khóa giữ nguyên dù lệnh nào,
    kể cả lệnh do AI gọi. Xóa hàng/cột có ô bị khóa thì lệnh bị chặn hoàn toàn (không xóa một phần).
  * Force = phủ cả vùng đích bất kể mã hiện có; Clipper = chỉ thay ô có mã nằm trong danh sách đích
    (hoặc ngoài danh sách khi ``except_list``), nên hình vùng đích không bị lem.
  * Không lệnh nào ghi mã ngoài giới hạn: lớp màu < số màu đang dùng, lớp mũi 0..255.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

import numpy as np

MAX_STITCH_CODE = 255  # KnitPaint dùng mã 0..255
MIN_ROWS = 6  # khớp gridSize() ở frontend
MIN_COLS = 8
LAYERS = ("color", "stitch")


class CommandError(ValueError):
    """Lệnh sai tham số (mã ngoài giới hạn, vùng rỗng, ...). Không sửa lưới."""


@dataclass
class Canvas:
    m: np.ndarray
    S: np.ndarray
    valid: np.ndarray

    @classmethod
    def from_lists(cls, m, S, valid) -> "Canvas":
        a, b, v = np.asarray(m, dtype=np.int64), np.asarray(S, dtype=np.int64), np.asarray(valid, dtype=bool)
        if a.ndim != 2 or a.shape != b.shape or a.shape != v.shape:
            raise CommandError("Các lớp lưới phải là mảng 2 chiều cùng kích thước")
        if a.size == 0:
            raise CommandError("Lưới rỗng")
        return cls(a.copy(), b.copy(), v.copy())

    @property
    def H(self) -> int:
        return int(self.m.shape[0])

    @property
    def W(self) -> int:
        return int(self.m.shape[1])

    def copy(self) -> "Canvas":
        return Canvas(self.m.copy(), self.S.copy(), self.valid.copy())

    def layer(self, name: str) -> np.ndarray:
        if name == "color":
            return self.m
        if name == "stitch":
            return self.S
        raise CommandError(f"Lớp không có: {name}")

    def to_lists(self) -> dict[str, Any]:
        return {"m": self.m.tolist(), "S": self.S.tolist(), "valid": self.valid.tolist()}


@dataclass(frozen=True)
class Limits:
    """Số mã tối đa của từng lớp (loại trừ). Lớp màu = số màu đang dùng, lớp mũi = 256."""

    color: int = 4
    stitch: int = MAX_STITCH_CODE + 1

    def of(self, layer: str) -> int:
        return self.color if layer == "color" else self.stitch


@dataclass(frozen=True)
class Mask:
    """Mã bị khóa, riêng từng lớp."""

    color: frozenset[int] = frozenset()
    stitch: frozenset[int] = frozenset()

    def of(self, layer: str) -> frozenset[int]:
        return self.color if layer == "color" else self.stitch

    def with_codes(self, layer: str, codes) -> "Mask":
        s = frozenset(int(c) for c in codes)
        return Mask(self.color | s, self.stitch) if layer == "color" else Mask(self.color, self.stitch | s)

    @classmethod
    def from_dict(cls, d: dict | None) -> "Mask":
        d = d or {}
        return cls(frozenset(int(x) for x in d.get("color", [])), frozenset(int(x) for x in d.get("stitch", [])))

    def to_dict(self) -> dict[str, list[int]]:
        return {"color": sorted(self.color), "stitch": sorted(self.stitch)}


@dataclass
class StepReport:
    op: str
    changed: int = 0  # số ô đổi giá trị (lệnh chèn/xóa: số dòng chèn/xóa)
    blocked: int = 0  # số ô được giữ nguyên vì mã đang bị khóa (Mask)
    note: str = ""
    shape: tuple[int, int] = (0, 0)  # (số hàng, số kim) sau lệnh

    def to_dict(self) -> dict[str, Any]:
        return {"op": self.op, "changed": self.changed, "blocked": self.blocked, "note": self.note,
                "rows": self.shape[0], "cols": self.shape[1]}


# ------------------------------------------------------------------ tiện ích

def _check_code(code: int, layer: str, limits: Limits, what: str = "Mã") -> int:
    code = int(code)
    if not 0 <= code < limits.of(layer):
        top = limits.of(layer) - 1
        raise CommandError(f"{what} {code} ngoài giới hạn 0..{top} của lớp {'màu' if layer == 'color' else 'mũi'}")
    return code


def _area(c: Canvas, area) -> tuple[int, int, int, int]:
    """Vùng [hàng đầu, kim đầu, hàng cuối, kim cuối] gồm cả hai đầu, cắt theo lưới. None = cả lưới."""
    if area is None:
        return 0, 0, c.H - 1, c.W - 1
    r0, c0, r1, c1 = (int(x) for x in area)
    if r0 > r1 or c0 > c1:
        raise CommandError("Vùng chọn bị ngược (điểm đầu phải ở trên/trái điểm cuối)")
    r0, c0, r1, c1 = max(r0, 0), max(c0, 0), min(r1, c.H - 1), min(c1, c.W - 1)
    if r0 > r1 or c0 > c1:
        raise CommandError("Vùng chọn nằm ngoài lưới")
    return r0, c0, r1, c1


def _area_mask(c: Canvas, area) -> np.ndarray:
    r0, c0, r1, c1 = _area(c, area)
    out = np.zeros((c.H, c.W), dtype=bool)
    out[r0 : r1 + 1, c0 : c1 + 1] = True
    return out


def _lines_mask(c: Canvas, axis: str | None, lines) -> np.ndarray:
    """By Line: chỉ các hàng (axis=row) hoặc cột (axis=col) trong danh sách."""
    if not lines:
        return np.ones((c.H, c.W), dtype=bool)
    out = np.zeros((c.H, c.W), dtype=bool)
    idx = [int(i) for i in lines]
    n = c.H if axis != "col" else c.W
    if any(i < 0 or i >= n for i in idx):
        raise CommandError(f"Số {'hàng' if axis != 'col' else 'kim'} ngoài lưới (0..{n - 1})")
    if axis == "col":
        out[:, idx] = True
    else:
        out[idx, :] = True
    return out


def _free(c: Canvas, layer: str, mask: Mask) -> tuple[np.ndarray, np.ndarray]:
    """(ô được sửa, ô bị khóa). Ô sửa được = trong hình mảnh và mã hiện có không bị khóa."""
    arr = c.layer(layer)
    locked = c.valid & np.isin(arr, list(mask.of(layer)))
    return c.valid & ~locked, locked


# ------------------------------------------------------------------ lệnh 1: lặp mẫu cơ sở

def repeat_pattern(
    c: Canvas, *, layer: str, mask: Mask, limits: Limits,
    tile=None, base=None, area=None, target_codes=(), except_list: bool = False,
    mode: str = "clipper", anchor: str = "area",
) -> tuple[Canvas, StepReport]:
    if mode not in ("force", "clipper"):
        raise CommandError("Chế độ lặp phải là force hoặc clipper")
    arr = c.layer(layer)
    if (tile is None) == (base is None):
        raise CommandError("Chỉ định đúng một trong hai: mẫu cơ sở (base) hoặc mẫu viết sẵn (tile)")
    if tile is not None:
        t = np.asarray(tile, dtype=np.int64)
        if t.ndim != 2 or t.size == 0:
            raise CommandError("Mẫu viết sẵn phải là mảng 2 chiều không rỗng")
        origin = (0, 0)
    else:
        br0, bc0, br1, bc1 = _area(c, base)
        t = arr[br0 : br1 + 1, bc0 : bc1 + 1].copy()
        t[~c.valid[br0 : br1 + 1, bc0 : bc1 + 1]] = -1  # ô ngoài hình mảnh trong mẫu: bỏ qua
        origin = (br0, bc0)
    for v in np.unique(t):
        if v != -1:
            _check_code(int(v), layer, limits, "Mã trong mẫu")
    th, tw = t.shape

    codes = [_check_code(x, layer, limits, "Mã đích") for x in target_codes]
    if mode == "clipper" and not codes:
        raise CommandError("Chế độ Clipper cần danh sách mã đích (hoặc dùng Force)")
    r0, c0, r1, c1 = _area(c, area)

    free, locked = _free(c, layer, mask)
    sel = _area_mask(c, (r0, c0, r1, c1))
    if mode == "clipper":
        hit = np.isin(arr, codes)
        sel &= (~hit if except_list else hit)
    ar, ac = (r0, c0) if anchor == "area" else origin
    rr = (np.arange(c.H)[:, None] - ar) % th
    cc = (np.arange(c.W)[None, :] - ac) % tw
    val = t[rr, cc]
    write = sel & free & (val >= 0)
    blocked = int((sel & locked).sum())
    out = c.copy()
    dst = out.layer(layer)
    dst[write] = val[write]
    changed = int((dst != arr).sum())
    return out, StepReport("repeat", changed, blocked, shape=(out.H, out.W))


# ------------------------------------------------------------------ lệnh 2: chèn / xóa hàng, cột

def insert_lines(
    c: Canvas, *, axis: str, at: int, count: int, repeat: bool = True,
    fill_color: int = 0, fill_stitch: int = 1, limits: Limits,
) -> tuple[Canvas, StepReport]:
    if axis not in ("row", "col"):
        raise CommandError("Hướng chèn phải là row hoặc col")
    n = c.H if axis == "row" else c.W
    if not 0 <= at <= n:
        raise CommandError(f"Vị trí chèn {at} ngoài 0..{n}")
    if count < 1:
        raise CommandError("Số dòng chèn phải từ 1")
    _check_code(fill_color, "color", limits, "Mã màu lấp")
    _check_code(fill_stitch, "stitch", limits, "Mã mũi lấp")
    src = min(max(at - 1, 0), n - 1)  # dòng sát phía trước (hoặc dòng đầu nếu chèn ở đầu)

    def widen(a: np.ndarray, value) -> np.ndarray:
        line = a[src : src + 1] if axis == "row" else a[:, src : src + 1]
        if value is not None:
            line = np.where(line == -1, -1, value) if a is c.m else np.full_like(line, value)
        block = np.repeat(line, count, axis=0 if axis == "row" else 1)
        parts = ((a[:at], block, a[at:]) if axis == "row" else (a[:, :at], block, a[:, at:]))
        return np.concatenate(parts, axis=0 if axis == "row" else 1)

    m = widen(c.m, None if repeat else fill_color)
    S = widen(c.S, None if repeat else fill_stitch)
    vline = c.valid[src : src + 1] if axis == "row" else c.valid[:, src : src + 1]
    vblock = np.repeat(vline, count, axis=0 if axis == "row" else 1)
    valid = np.concatenate((c.valid[:at], vblock, c.valid[at:]) if axis == "row"
                           else (c.valid[:, :at], vblock, c.valid[:, at:]), axis=0 if axis == "row" else 1)
    m[~valid] = -1
    out = Canvas(m, S, valid)
    return out, StepReport("insert", count, 0, shape=(out.H, out.W))


def delete_lines(c: Canvas, *, axis: str, at: int, count: int, mask: Mask) -> tuple[Canvas, StepReport]:
    if axis not in ("row", "col"):
        raise CommandError("Hướng xóa phải là row hoặc col")
    n = c.H if axis == "row" else c.W
    if count < 1 or at < 0 or at + count > n:
        raise CommandError(f"Dải xóa {at}..{at + count - 1} ngoài lưới (0..{n - 1})")
    floor = MIN_ROWS if axis == "row" else MIN_COLS
    if n - count < floor:
        raise CommandError(f"Không xóa được: lưới còn dưới {floor} {'hàng' if axis == 'row' else 'kim'}")
    sl = (slice(at, at + count), slice(None)) if axis == "row" else (slice(None), slice(at, at + count))
    v = c.valid[sl]
    locked = int((v & np.isin(c.m[sl], list(mask.color))).sum() + (v & np.isin(c.S[sl], list(mask.stitch))).sum())
    if locked:
        return c.copy(), StepReport("delete", 0, locked, "Dải xóa có ô mang mã bị khóa (Mask), đã giữ nguyên lưới.",
                                    (c.H, c.W))
    ax = 0 if axis == "row" else 1
    idx = list(range(at, at + count))
    out = Canvas(np.delete(c.m, idx, axis=ax), np.delete(c.S, idx, axis=ax), np.delete(c.valid, idx, axis=ax))
    return out, StepReport("delete", count, 0, shape=(out.H, out.W))


# ------------------------------------------------------------------ lệnh 3: Mask nằm ở lớp Mask (tham số của mọi lệnh)


# ------------------------------------------------------------------ lệnh 4: đổi / hoán đổi màu

def change_colors(
    c: Canvas, *, layer: str, mask: Mask, limits: Limits, mode: str = "change",
    pairs=(), keep=(), to: int | None = None, area=None, axis: str | None = None, lines=(),
) -> tuple[Canvas, StepReport]:
    arr = c.layer(layer)
    scope = _area_mask(c, area) & _lines_mask(c, axis, lines)
    free, locked = _free(c, layer, mask)
    sel = scope & free
    new = arr.copy()
    if mode in ("change", "exchange"):
        if not pairs:
            raise CommandError("Cần ít nhất một cặp mã")
        mp: dict[int, int] = {}
        for a, b in pairs:
            a = _check_code(a, layer, limits, "Mã nguồn")
            b = _check_code(b, layer, limits, "Mã đích")
            if a in mp:
                raise CommandError(f"Mã {a} xuất hiện hai lần ở cột nguồn")
            mp[a] = b
            if mode == "exchange":
                if b in mp and mp[b] != a:
                    raise CommandError(f"Mã {b} đã nằm trong một cặp khác")
                mp[b] = a
        for a, b in mp.items():  # đổi đồng thời từ bản gốc, không nối chuỗi a→b→c
            new[sel & (arr == a)] = b
    elif mode == "except":
        if to is None:
            raise CommandError("Đổi trừ cần mã đích (to)")
        to = _check_code(to, layer, limits, "Mã đích")
        ks = [_check_code(x, layer, limits, "Mã giữ") for x in keep]
        new[sel & ~np.isin(arr, ks)] = to
    else:
        raise CommandError("Chế độ phải là change, exchange hoặc except")
    out = c.copy()
    out.layer(layer)[...] = new
    changed = int((new != arr).sum())
    # ô bị khóa mà lệnh đã nhắm tới (trong phạm vi) để báo cho người dùng/AI
    blocked = int((scope & locked).sum())
    return out, StepReport("change", changed, blocked, shape=(out.H, out.W))


# ------------------------------------------------------------------ tùy chọn: kẻ nét đứt

def draw_line(
    c: Canvas, *, layer: str, mask: Mask, limits: Limits,
    p0, p1, code: int, style: str = "solid",
) -> tuple[Canvas, StepReport]:
    code = _check_code(code, layer, limits)
    if style not in ("solid", "1x1", "2x2"):
        raise CommandError("Kiểu nét phải là solid, 1x1 hoặc 2x2")
    (r0, c0), (r1, c1) = (int(p0[0]), int(p0[1])), (int(p1[0]), int(p1[1]))
    for r, k in ((r0, c0), (r1, c1)):
        if not (0 <= r < c.H and 0 <= k < c.W):
            raise CommandError("Điểm đầu hoặc cuối nằm ngoài lưới")
    n = max(abs(r1 - r0), abs(c1 - c0))
    pts = [(round(r0 + (r1 - r0) * i / n), round(c0 + (c1 - c0) * i / n)) for i in range(n + 1)] if n else [(r0, c0)]
    period = {"solid": 1, "1x1": 1, "2x2": 2}[style]
    free, locked = _free(c, layer, mask)
    out = c.copy()
    dst = out.layer(layer)
    blocked = 0
    for i, (r, k) in enumerate(pts):
        if style != "solid" and (i // period) % 2 == 1:
            continue
        if free[r, k]:
            dst[r, k] = code
        elif locked[r, k]:
            blocked += 1
    changed = int((dst != c.layer(layer)).sum())
    return out, StepReport("line", changed, blocked, shape=(out.H, out.W))


# ------------------------------------------------------------------ điều phối

def run_step(c: Canvas, step: dict, mask: Mask, limits: Limits) -> tuple[Canvas, Mask, StepReport]:
    """Chạy một lệnh. ``step`` là dict có khóa ``op``. Trả về (lưới mới, mask mới, báo cáo)."""
    op = step.get("op")
    if op == "mask":
        layer = step.get("layer", "stitch")
        codes = [_check_code(x, layer, limits, "Mã khóa") for x in step.get("codes", [])]
        if step.get("clear"):
            new = Mask(frozenset(), mask.stitch) if layer == "color" else Mask(mask.color, frozenset())
            return c, new, StepReport("mask", 0, 0, "Đã bỏ khóa", (c.H, c.W))
        new = mask.with_codes(layer, codes)
        return c, new, StepReport("mask", len(codes), 0, f"Khóa mã {', '.join(map(str, codes))}" if codes else "",
                                  (c.H, c.W))
    layer = step.get("layer", "stitch")
    if op == "repeat":
        out, rep = repeat_pattern(
            c, layer=layer, mask=mask, limits=limits, tile=step.get("tile"), base=step.get("base"),
            area=step.get("area"), target_codes=step.get("target_codes", ()), except_list=step.get("except_list", False),
            mode=step.get("mode", "clipper"), anchor=step.get("anchor", "area"))
    elif op == "insert":
        out, rep = insert_lines(
            c, axis=step["axis"], at=step["at"], count=step["count"], repeat=step.get("repeat", True),
            fill_color=step.get("fill_color", 0), fill_stitch=step.get("fill_stitch", 1), limits=limits)
    elif op == "delete":
        out, rep = delete_lines(c, axis=step["axis"], at=step["at"], count=step["count"], mask=mask)
    elif op == "change":
        out, rep = change_colors(
            c, layer=layer, mask=mask, limits=limits, mode=step.get("mode", "change"), pairs=step.get("pairs", ()),
            keep=step.get("keep", ()), to=step.get("to"), area=step.get("area"), axis=step.get("axis"),
            lines=step.get("lines", ()))
    elif op == "line":
        out, rep = draw_line(c, layer=layer, mask=mask, limits=limits, p0=step["p0"], p1=step["p1"],
                             code=step["code"], style=step.get("style", "solid"))
    else:
        raise CommandError(f"Lệnh không có: {op}")
    return out, mask, rep


def run_steps(c: Canvas, steps: list[dict], mask: Mask, limits: Limits) -> tuple[Canvas, Mask, list[StepReport]]:
    reports: list[StepReport] = []
    for s in steps:
        c, mask, rep = run_step(c, s, mask, limits)
        reports.append(rep)
    return c, mask, reports
