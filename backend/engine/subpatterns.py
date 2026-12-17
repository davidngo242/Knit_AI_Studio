"""Thư viện mẫu con dựng sẵn (spec: chế độ Cơ bản) + chèn vào lưới.

Mỗi mẫu con là một "ô lặp" (tile) 2D gồm các *khe màu* (slot 0, 1, …). Khi chèn,
người dùng ánh xạ khe → chỉ số màu trong bảng màu của lưới (hoặc None = trong suốt,
giữ nguyên ô bên dưới). Mọi kích thước/hình dạng ở đây là số TẠM (provisional),
chờ thợ máy xác nhận ở xưởng.

Hai loại (David chốt 03/12, phiếu c13):
- kind="color": khe màu, chèn vào lưới màu (jacquard, chữ...).
- kind="stitch": bo 1x1/2x2 và vặn thừng là cấu trúc mũi (phải/trái/chéo), không phải màu. Mẫu này
  chèn vào *lớp loại mũi* riêng (giống KnitPaint), không đụng lưới màu. Mỗi khe ứng với một mã
  mũi (stitch_codes, theo bảng mã tạm ở frontend constants.CODES: 1 dệt mặt phải, 2 dệt mặt trái,
  6 dệt phải + chuyển sang trái); mã còn tạm, chờ bảng mã KnitPaint của xưởng.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field

import numpy as np

# Font 5×7 (cột × hàng); 1 = mũi nét chữ. Chữ không dấu A–Z, số 0–9.
_FONT_5X7: dict[str, tuple[str, ...]] = {
    "A": ("01110", "10001", "10001", "11111", "10001", "10001", "10001"),
    "B": ("11110", "10001", "10001", "11110", "10001", "10001", "11110"),
    "C": ("01110", "10001", "10000", "10000", "10000", "10001", "01110"),
    "D": ("11110", "10001", "10001", "10001", "10001", "10001", "11110"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "F": ("11111", "10000", "10000", "11110", "10000", "10000", "10000"),
    "G": ("01110", "10001", "10000", "10111", "10001", "10001", "01111"),
    "H": ("10001", "10001", "10001", "11111", "10001", "10001", "10001"),
    "I": ("01110", "00100", "00100", "00100", "00100", "00100", "01110"),
    "J": ("00111", "00010", "00010", "00010", "00010", "10010", "01100"),
    "K": ("10001", "10010", "10100", "11000", "10100", "10010", "10001"),
    "L": ("10000", "10000", "10000", "10000", "10000", "10000", "11111"),
    "M": ("10001", "11011", "10101", "10101", "10001", "10001", "10001"),
    "N": ("10001", "11001", "10101", "10011", "10001", "10001", "10001"),
    "O": ("01110", "10001", "10001", "10001", "10001", "10001", "01110"),
    "P": ("11110", "10001", "10001", "11110", "10000", "10000", "10000"),
    "Q": ("01110", "10001", "10001", "10001", "10101", "10010", "01101"),
    "R": ("11110", "10001", "10001", "11110", "10100", "10010", "10001"),
    "S": ("01111", "10000", "10000", "01110", "00001", "00001", "11110"),
    "T": ("11111", "00100", "00100", "00100", "00100", "00100", "00100"),
    "U": ("10001", "10001", "10001", "10001", "10001", "10001", "01110"),
    "V": ("10001", "10001", "10001", "10001", "10001", "01010", "00100"),
    "W": ("10001", "10001", "10001", "10101", "10101", "11011", "10001"),
    "X": ("10001", "10001", "01010", "00100", "01010", "10001", "10001"),
    "Y": ("10001", "10001", "01010", "00100", "00100", "00100", "00100"),
    "Z": ("11111", "00001", "00010", "00100", "01000", "10000", "11111"),
    "0": ("01110", "10001", "10011", "10101", "11001", "10001", "01110"),
    "1": ("00100", "01100", "00100", "00100", "00100", "00100", "01110"),
    "2": ("01110", "10001", "00001", "00010", "00100", "01000", "11111"),
    "3": ("11110", "00001", "00001", "01110", "00001", "00001", "11110"),
    "4": ("00010", "00110", "01010", "10010", "11111", "00010", "00010"),
    "5": ("11111", "10000", "11110", "00001", "00001", "10001", "01110"),
    "6": ("00110", "01000", "10000", "11110", "10001", "10001", "01110"),
    "7": ("11111", "00001", "00010", "00100", "01000", "01000", "01000"),
    "8": ("01110", "10001", "10001", "01110", "10001", "10001", "01110"),
    "9": ("01110", "10001", "10001", "01111", "00001", "00010", "01100"),
    " ": ("00000",) * 7,
}
FONT_CHARS = "".join(k for k in _FONT_5X7 if k != " ")
MAX_TEXT_LEN = 40


class SubpatternError(ValueError):
    pass


def _rib(k: int) -> np.ndarray:
    return np.array([[0] * k + [1] * k], dtype=int)


def _cable() -> np.ndarray:
    # 6 kim × 8 hàng: viền mũi trái (1) hai bên, thân thừng 4 kim (0), hàng chéo (2) mỗi 8 hàng.
    t = np.zeros((8, 6), dtype=int)
    t[:, 0] = t[:, 5] = 1
    t[4, 1:5] = 2
    return t


def _checker() -> np.ndarray:
    t = np.zeros((4, 4), dtype=int)
    t[:2, 2:] = 1
    t[2:, :2] = 1
    return t


def _diamond() -> np.ndarray:
    y, x = np.mgrid[0:8, 0:8]
    return (np.abs(x - 3.5) + np.abs(y - 3.5) <= 3).astype(int)


def _zigzag() -> np.ndarray:
    y, x = np.mgrid[0:8, 0:8]
    zig = np.minimum(y, 8 - y)
    return (((x - zig) % 8) < 2).astype(int)


def _dots() -> np.ndarray:
    y, x = np.mgrid[0:4, 0:4]
    return (((x == 1) & (y == 1)) | ((x == 3) & (y == 3))).astype(int)


def _stripes_v() -> np.ndarray:
    return np.array([[0, 0, 1, 1]], dtype=int)


def build_text(text: str, spacing: int = 1) -> np.ndarray:
    """Chữ 7 hàng (font 5×7), nét 1 mũi, slot 1 = nét chữ, 0 = nền. Hàng 0 ở trên cùng của chữ
    nhưng lưới dệt đánh số từ hàng dệt đầu tiên, nên chữ được lật dọc để đọc đúng chiều sau khi dệt."""
    text = (text or "").upper()
    if not text:
        raise SubpatternError("Cần nhập chữ")
    if len(text) > MAX_TEXT_LEN:
        raise SubpatternError(f"Chữ tối đa {MAX_TEXT_LEN} ký tự")
    bad = sorted({c for c in text if c not in _FONT_5X7})
    if bad:
        raise SubpatternError(f"Ký tự chưa hỗ trợ: {''.join(bad)} (chỉ A–Z, 0–9, khoảng trắng)")
    if not 0 <= spacing <= 4:
        raise SubpatternError("Khoảng cách chữ từ 0 đến 4 mũi")
    cols = []
    for i, ch in enumerate(text):
        glyph = np.array([[int(b) for b in r] for r in _FONT_5X7[ch]], dtype=int)
        cols.append(glyph)
        if i < len(text) - 1 and spacing:
            cols.append(np.zeros((7, spacing), dtype=int))
    return np.hstack(cols)[::-1]


@dataclass(frozen=True)
class Subpattern:
    id: str
    name: str
    description: str
    tags: tuple[str, ...]
    slots: tuple[str, ...]            # nhãn từng khe màu
    build: Callable[..., np.ndarray] = field(repr=False)
    recommended_gauges: tuple[str, ...] = ("7G", "12G")
    needs_text: bool = False
    provisional: bool = True          # kích thước/hình dạng còn là số tạm, chờ xưởng
    kind: str = "color"               # "color" (lưới màu) hoặc "stitch" (lớp loại mũi)
    stitch_codes: tuple[int, ...] = ()  # kind="stitch": mã mũi mặc định của từng khe

    def tile(self, text: str | None = None, spacing: int = 1) -> np.ndarray:
        if self.needs_text:
            return build_text(text or "", spacing)
        return self.build()

    def meta(self) -> dict:
        d = {
            "id": self.id, "name": self.name, "description": self.description,
            "tags": list(self.tags), "slots": list(self.slots),
            "recommended_gauges": list(self.recommended_gauges),
            "needs_text": self.needs_text, "provisional": self.provisional, "kind": self.kind,
        }
        if self.kind == "stitch":
            d["stitch_codes"] = list(self.stitch_codes)
        if not self.needs_text:
            t = self.build()
            d["tile"] = t.tolist()
            d["tile_rows"], d["tile_needles"] = t.shape
        else:
            d["tile_rows"] = 7
        return d


_KS = ("Nền", "Họa tiết")
SUBPATTERNS: dict[str, Subpattern] = {s.id: s for s in (
    Subpattern("rib_1x1", "Bo 1x1", "Mũi phải/trái xen kẽ từng kim (bo thun).",
               ("bo", "cấu trúc"), ("Mũi phải", "Mũi trái"), lambda: _rib(1),
               kind="stitch", stitch_codes=(1, 2)),
    Subpattern("rib_2x2", "Bo 2x2", "Hai mũi phải, hai mũi trái xen kẽ.",
               ("bo", "cấu trúc"), ("Mũi phải", "Mũi trái"), lambda: _rib(2),
               kind="stitch", stitch_codes=(1, 2)),
    Subpattern("cable_simple", "Vặn thừng đơn giản",
               "Thừng 4 kim giữa hai viền mũi trái, bắt chéo mỗi 8 hàng.",
               ("vặn thừng", "cấu trúc"), ("Thân thừng", "Mũi trái", "Hàng chéo"), _cable,
               kind="stitch", stitch_codes=(1, 2, 6)),
    Subpattern("jq_checker", "Jacquard caro", "Ô vuông 2x2 xen kẽ.",
               ("jacquard", "hình học"), _KS, _checker),
    Subpattern("jq_diamond", "Jacquard thoi", "Hình thoi 8x8, nền hở 2 hàng giữa các thoi.",
               ("jacquard", "hình học"), _KS, _diamond),
    Subpattern("jq_zigzag", "Jacquard zigzag", "Đường chữ chi rộng 2 mũi, chu kỳ 8x8.",
               ("jacquard", "hình học"), _KS, _zigzag),
    Subpattern("jq_dots", "Jacquard chấm", "Chấm đơn so le (kiểu mắt chim), float ngắn.",
               ("jacquard", "hình học"), _KS, _dots),
    Subpattern("jq_stripes", "Sọc dọc 2 mũi", "Sọc dọc rộng 2 mũi, 2 màu.",
               ("jacquard", "hình học", "sọc"), _KS, _stripes_v),
    Subpattern("text_bold_7", "Chữ đậm 7 hàng",
               "Chữ A–Z, 0–9 cao 7 hàng, nét 1 mũi; khuyến nghị cho 12G (float ≤ 5–7 mũi).",
               ("chữ", "jacquard"), _KS, lambda: np.zeros((7, 1), dtype=int),
               recommended_gauges=("12G",), needs_text=True),
)}


def get_subpattern(pid: str) -> Subpattern:
    try:
        return SUBPATTERNS[pid]
    except KeyError:
        raise SubpatternError(f"Không có mẫu con '{pid}'") from None


def list_subpatterns(gauge: str | None = None, tag: str | None = None) -> list[Subpattern]:
    out = list(SUBPATTERNS.values())
    if gauge:
        out = [s for s in out if gauge in s.recommended_gauges]
    if tag:
        out = [s for s in out if tag.strip().lower() in s.tags]
    return out


def insert_subpattern(
    grid: np.ndarray, sp: Subpattern, row: int, needle: int, colors: list[int | None],
    repeat_x: int = 1, repeat_y: int = 1, text: str | None = None, spacing: int = 1,
    clip: bool = False,
) -> tuple[np.ndarray, dict]:
    """Chèn mẫu con vào bản sao của grid với (row, needle) là ô đầu tiên (hàng dệt nhỏ nhất, kim nhỏ nhất) của vùng chèn.

    colors[slot] là chỉ số màu đích hoặc None (trong suốt). Trả về (lưới mới, vùng đã đặt).
    Vượt biên: clip=False → SubpatternError; clip=True → cắt phần tràn.
    """
    grid = np.asarray(grid)
    if grid.ndim != 2:
        raise SubpatternError("grid phải là mảng 2D")
    if len(colors) != len(sp.slots):
        raise SubpatternError(f"Cần {len(sp.slots)} màu cho các khe: {', '.join(sp.slots)}")
    if any(c is not None and c < 0 for c in colors):
        raise SubpatternError("Chỉ số màu phải >= 0")
    if repeat_x < 1 or repeat_y < 1:
        raise SubpatternError("Số lần lặp phải >= 1")
    tile = np.tile(sp.tile(text, spacing), (repeat_y, repeat_x))
    h, w = tile.shape
    if row < 0 or needle < 0 or row >= grid.shape[0] or needle >= grid.shape[1]:
        raise SubpatternError("Vị trí chèn nằm ngoài lưới")
    if not clip and (row + h > grid.shape[0] or needle + w > grid.shape[1]):
        raise SubpatternError(
            f"Mẫu {h} hàng × {w} kim tại ({row}, {needle}) vượt lưới {grid.shape[0]}×{grid.shape[1]}")
    hh, ww = min(h, grid.shape[0] - row), min(w, grid.shape[1] - needle)
    tile = tile[:hh, :ww]
    lut = np.array([-1 if c is None else c for c in colors], dtype=int)
    painted = lut[tile]
    out = grid.copy()
    region = out[row:row + hh, needle:needle + ww]
    mask = painted >= 0
    region[mask] = painted[mask]
    return out, {"row": row, "needle": needle, "rows": hh, "needles": ww, "clipped": (hh, ww) != (h, w)}
