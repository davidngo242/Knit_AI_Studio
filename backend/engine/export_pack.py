"""Bước 5 – Xuất gói file cho CAD (spec EX4, EX5)."""

from __future__ import annotations

import io
import re
import textwrap
import unicodedata
import zipfile
from pathlib import Path

import numpy as np

from engine.bmp_export import encode_bmp


def export_bmp(grid: np.ndarray, palette: np.ndarray, path: Path, bit_depth: int = 8) -> Path:
    """Xuất .bmp không nén, 1 pixel = 1 mũi (EX4).

    grid[hàng][kim] là chỉ số màu trong palette (N×3 RGB). bit_depth 8 (indexed)
    hay 24 (RGB, hàm cấp thấp: KnitPaint không nhận 24-bit, G0 09/12; không profile nào dùng).
    """
    path = Path(path)
    colours = [tuple(int(c) for c in rgb) for rgb in np.asarray(palette)]
    path.write_bytes(encode_bmp(grid, colours, bit_depth=bit_depth))
    return path


def build_package_sheet(
    *,
    name: str,
    machine: str,
    gauge: str,
    grid: np.ndarray,
    palette_hex: list[str],
    color_names: list[str],
    yarn_codes: list[str],
    wales_per_10cm: float,
    courses_per_10cm: float,
    pending: bool,
    customer: str = "",
    yarn_type: str = "",
    piece: str = "",
    size_cm: tuple[float, float] | None = None,
    float_limit: int | None = None,
    float_count: int = 0,
    warnings: list[str] | None = None,
    origin: str = "",
    code_offset: int = 0,
    dat: dict | None = None,
    carriers: list[int] | None = None,
) -> dict:
    """Sinh dữ liệu Tech Sheet (EX5): dòng máy, cỡ kim, mật độ, kim × hàng, bảng màu sợi, cảnh báo.

    ``dat``: số đếm đọc lại từ file .DAT của gói (file, lines, tucks, stitch_codes); khi có thì ``grid`` và
    ``float_count`` cũng phải là số đọc từ file đó.

    ``carriers``: cò của từng màu theo bảng sợi của hồ sơ; thiếu thì cò = thứ tự màu + 1.

    ``grid`` dùng -1 cho ô ngoài hình mảnh. Số mũi mỗi màu đếm trên phần trong mảnh.
    """
    g = np.asarray(grid)
    rows, needles = g.shape
    inside = g >= 0
    colours = []
    for i, hx in enumerate(palette_hex):
        colours.append({
            "index": i,
            "bmp_code": i + code_offset,  # mã ghi trong BMP (G0: bắt đầu từ 1, 0 = ô trống)
            "hex": hx,
            "name": color_names[i] if i < len(color_names) else "",
            "carrier": (carriers[i] or "–") if carriers else i + 1,
            "yarn_code": yarn_codes[i] if i < len(yarn_codes) else "",
            "stitches": int((g == i).sum()),
        })
    per_row = [len(set(r[r >= 0].tolist())) for r in g]
    return {
        "name": name,
        "customer": customer,
        "yarn_type": yarn_type,
        "piece": piece,
        "machine": machine,
        "gauge": gauge,
        "size_cm": list(size_cm) if size_cm else None,
        "density_per_10cm": {"wales": wales_per_10cm, "courses": courses_per_10cm, "pending": pending},
        "needles": needles,
        "rows": rows,
        "stitches_inside": int(inside.sum()),
        "max_colors_per_row": max(per_row) if per_row else 0,
        "colours": colours,
        "outside_code": len(palette_hex) + code_offset,
        "float_limit": float_limit,
        "float_count": float_count,
        "warnings": list(warnings or []),
        "origin": origin,
        "dat": dat,
    }


def dat_sheet_rows(sheet: dict) -> list[tuple[str, str]]:
    """Các dòng của phiếu lấy từ file .DAT đã xuất (nhãn, nội dung); dùng chung cho PDF và HTML."""
    d = sheet.get("dat")
    if not d:
        return []
    codes = ", ".join(f"mã {c}: {n}" for c, n in list(d["stitch_codes"].items())[:6])
    more = len(d["stitch_codes"]) - 6
    return [
        ("File cho KnitPaint", str(d["file"])),
        ("Hàng vẽ trong file", f'{d["lines"]} (mỗi màu một hàng vẽ, số cò ở cột R3)'),
        ("Mũi trong file", codes + (f" và {more} mã khác" if more > 0 else "")),
        ("Mũi bắt sợi", str(d["tucks"])),
    ]


def export_basename(gauge: str, code: str, name: str) -> str:
    """Tên gốc file xuất theo quy ước của xưởng: <cỡ kim>-<mã bài>-<Tên bài>, ví dụ 12G-A1-TAYTREN.

    Chữ hoa, không dấu, bỏ khoảng trắng và ký tự lạ (David, phiếu khảo sát x23). Thiếu mã bài thì bỏ đoạn đó.
    """
    def clean(t: str, limit: int) -> str:
        t = unicodedata.normalize("NFD", t.replace("đ", "d").replace("Đ", "D"))
        t = "".join(c for c in t if unicodedata.category(c) != "Mn")
        return re.sub(r"[^A-Za-z0-9]", "", t).upper()[:limit]

    return "-".join(p for p in (clean(gauge, 4), clean(code, 20), clean(name, 40)) if p) or "KNITAI"


def render_package_pdf(sheet: dict, created: str = "") -> bytes:
    """Phiếu thông số của gói xuất (EX5) dạng PDF A4, từ dữ liệu của build_package_sheet.

    David chọn PDF cho phiếu (phiếu khảo sát c9, 03/12). Không có font Unicode thì bỏ dấu để khỏi vỡ chữ.
    """
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas

    from engine.preview import hex_to_rgb
    from engine.tech_sheet import _find_font, _strip_marks

    fpath = _find_font()
    if fpath:
        if "KnitSheet" not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont("KnitSheet", fpath))
        font, T = "KnitSheet", (lambda t: str(t))
    else:
        font, T = "Helvetica", (lambda t: _strip_marks(str(t)))

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    c.setTitle(T("Phiếu thông số – " + sheet["name"]))
    W, H = A4
    x0, y = 18 * mm, H - 20 * mm

    def line(txt, size=10, dy=5.2 * mm, color=(0, 0, 0)):
        nonlocal y
        if y < 20 * mm:
            c.showPage()
            y = H - 20 * mm
        c.setFillColorRGB(*color)
        c.setFont(font, size)
        c.drawString(x0, y, T(txt)[:120])
        y -= dy

    d = sheet["density_per_10cm"]
    size = sheet["size_cm"]
    line("Phiếu thông số kỹ thuật", 16, 7 * mm)
    line(f'{sheet["name"]}  ·  {created}'.rstrip(" ·"), 9, 6 * mm, (.4, .4, .4))
    line(f'Khách hàng: {sheet["customer"] or "–"}')
    if sheet.get("yarn_type"):
        line(f'Loại sợi: {sheet["yarn_type"]}')
    line(f'Hình mảnh: {sheet["piece"] or "–"}' + (f' · {size[0]:g} × {size[1]:g} cm' if size else ""))
    line(f'Máy / cỡ kim: {sheet["machine"]} · {sheet["gauge"]}')
    line(f'Mật độ / 10 cm: {d["wales"]:g} kim × {d["courses"]:g} hàng' + (" (số tạm, chờ xưởng)" if d["pending"] else ""))
    line(f'Lưới: {sheet["needles"]} kim × {sheet["rows"]} hàng · {sheet["stitches_inside"]} mũi trong mảnh')
    line(f'Màu tối đa mỗi hàng: {sheet["max_colors_per_row"]}')
    fl = sheet["float_limit"]
    for label, text in dat_sheet_rows(sheet):
        line(f"{label}: {text}")
    line("Sợi dài mặt sau còn lại: " + (f'{sheet["float_count"]} đoạn > {fl} mũi' if fl else "–"), dy=7 * mm)
    line("Bảng màu sợi", 12, 6 * mm)
    for col in sheet["colours"]:
        if y < 20 * mm:
            c.showPage()
            y = H - 20 * mm
        r, g, b = hex_to_rgb(col["hex"])
        c.setFillColorRGB(r / 255, g / 255, b / 255)
        c.setStrokeColorRGB(.3, .3, .3)
        c.rect(x0, y - 1 * mm, 4 * mm, 4 * mm, fill=1, stroke=1)
        c.setFillColorRGB(0, 0, 0)
        c.setFont(font, 9)
        c.drawString(x0 + 6 * mm, y, T(
            f'#{col.get("bmp_code", col["index"])}  {col["hex"]}  {col["name"]}  cò {col["carrier"]}  '
            f'{col["yarn_code"]}  {col["stitches"]} mũi')[:110])
        y -= 5 * mm
    # Same outside-piece row as the HTML fallback sheet (api/export.py _sheet_html).
    if y < 20 * mm:
        c.showPage()
        y = H - 20 * mm
    c.setFillColorRGB(1, 1, 1)
    c.setStrokeColorRGB(.3, .3, .3)
    c.rect(x0, y - 1 * mm, 4 * mm, 4 * mm, fill=1, stroke=1)
    c.setFillColorRGB(0, 0, 0)
    c.setFont(font, 9)
    c.drawString(x0 + 6 * mm, y, T(
        f'#{sheet.get("outside_code", len(sheet["colours"]))}  #ffffff  Ngoài hình mảnh, không dệt (mã chờ xưởng chốt)')[:110])
    y -= 5 * mm
    y -= 3 * mm
    line("Cần lưu ý", 12, 6 * mm)
    for w in sheet["warnings"] or ["Không có"]:
        for i, part in enumerate(textwrap.wrap(w, 105)):
            line(f"- {part}" if i == 0 else f"  {part}", 9, 4.6 * mm)
    y -= 2 * mm
    if sheet.get("dat"):
        line("Số trên phiếu đọc lại từ file .DAT trong gói.", 8.5, 5 * mm, (.4, .4, .4))
    line("BMP: hàng 1 nằm dưới cùng ảnh. Nạp thử 1 mẫu trên máy trước khi chạy hàng.", 8.5, 5 * mm, (.4, .4, .4))
    c.save()
    return buf.getvalue()


def build_tech_sheet(*args, **kwargs) -> dict:
    """Sinh dữ liệu Tech Sheet (EX5). Xem engine.tech_sheet.build_tech_sheet."""
    from engine.tech_sheet import build_tech_sheet as _build

    return _build(*args, **kwargs)


def safe_name(title: str) -> str:
    """Tên file an toàn (ASCII, không dấu) từ tiêu đề mẫu."""
    t = unicodedata.normalize("NFD", title.replace("đ", "d").replace("Đ", "D"))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    t = re.sub(r"[^A-Za-z0-9._-]+", "_", t).strip("._")
    return t[:60] or "knitai"


def build_export_pack(
    grid: np.ndarray, palette_hex: list[str], preset, title: str = "",
    profiles: tuple[str, ...] = ("apex3",), with_pdf: bool = True,
) -> bytes:
    """Gói .zip: BMP theo từng profile CAD + phiếu thông số HTML (+ PDF nếu có reportlab)."""
    from engine.bmp_export import EXPORT_PROFILES, encode_bmp
    from engine.preview import hex_to_rgb
    from engine.tech_sheet import render_html, render_pdf

    grid = np.asarray(grid)
    unknown = [p for p in profiles if p not in EXPORT_PROFILES]
    if unknown:
        raise ValueError(f"Profile BMP không có: {', '.join(unknown)}")
    # Mọi profile CAD hiện dùng cùng một độ lệch mã; phiếu ghi mã như trong BMP.
    sheet = build_tech_sheet(grid, palette_hex, preset, title,
                             code_offset=EXPORT_PROFILES[profiles[0]].index_offset if profiles else 0)
    base = safe_name(title)
    colours = [hex_to_rgb(c) for c in palette_hex]
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for key in profiles:
            prof = EXPORT_PROFILES[key]
            z.writestr(f"{base}_{key}.bmp", encode_bmp(
                grid, colours, bit_depth=prof.bit_depth, index_offset=prof.index_offset,
                max_code=prof.max_code, gauge=preset.gauge))
        z.writestr(f"{base}_phieu-thong-so.html", render_html(sheet))
        if with_pdf:
            try:
                z.writestr(f"{base}_phieu-thong-so.pdf", render_pdf(sheet))
            except ImportError:  # reportlab chưa cài: gói vẫn có bản HTML
                pass
    return buf.getvalue()
