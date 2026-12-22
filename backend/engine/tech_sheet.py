"""Phiếu thông số kỹ thuật (Tech Sheet, spec EX5): dữ liệu + HTML + PDF.

Mọi số liệu lấy từ preset máy và lưới. Giá trị còn là số TẠM (pending_workshop)
được đánh dấu rõ trên phiếu, không dùng làm thông số chạy máy thật trước khi xưởng xác nhận.
"""

from __future__ import annotations

import base64
import html
import io
import os
import unicodedata
from collections.abc import Sequence
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

from engine.locate import CheckLimits, Issue, check_grid, summarize
from engine.preview import hex_to_rgb, render_png

MAX_LISTED_ISSUES = 30
PREVIEW_MAX_SIDE = 480


def build_tech_sheet(
    grid: np.ndarray, palette: Sequence[str], preset, title: str = "",
    issues: list[Issue] | None = None, generated_at: str | None = None, code_offset: int = 0,
) -> dict:
    """Gom dữ liệu phiếu. `palette` là danh sách #rrggbb; `preset` là MachinePreset.

    Cò sợi (feeder) tạm gán theo thứ tự màu: màu 0 → cò 1, … (số tạm, chờ xưởng).
    """
    grid = np.asarray(grid)
    if grid.ndim != 2 or grid.size == 0:
        raise ValueError("grid phải là mảng 2D không rỗng")
    if grid.min() < 0 or grid.max() >= len(palette):
        raise ValueError("Chỉ số màu trong lưới vượt bảng màu")
    rows, needles = grid.shape
    limits = CheckLimits.from_preset(preset)
    if issues is None:
        issues = check_grid(grid, limits)
    counts = np.bincount(grid.ravel(), minlength=len(palette))
    row_used = [(grid == i).any(axis=1).sum() for i in range(len(palette))]
    colors_per_row = [len(np.unique(r)) for r in grid]
    d = preset.density_per_10cm
    colours = [{
        "index": i, "bmp_code": i + code_offset, "hex": palette[i], "feeder": i + 1, "stitches": int(counts[i]),
        "percent": round(100.0 * counts[i] / grid.size, 1), "rows_used": int(row_used[i]),
    } for i in range(len(palette))]
    return {
        "title": title or "Mẫu chưa đặt tên",
        "generated_at": generated_at or datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "machine": {
            "id": preset.id, "label": preset.label, "gauge": preset.gauge,
            "needle_pitch_mm": preset.needle_pitch_mm,
        },
        "grid": {
            "needles": needles, "rows": rows, "stitches_total": int(grid.size),
            "stitches_per_row": needles,
            "width_cm_est": round(needles / d.wales * 10, 1),
            "height_cm_est": round(rows / d.courses * 10, 1),
        },
        "colours": colours,
        "colours_used": int((counts > 0).sum()),
        "max_colours_per_row": int(max(colors_per_row)),
        "feeders_needed": int(max(colors_per_row)),
        "limits": {
            "max_float": limits.max_float, "max_float_hard": limits.max_float_hard,
            "max_colors": limits.max_colors, "max_colors_hard": limits.max_colors_hard,
            "min_cluster": limits.min_cluster,
        },
        "check": {
            "summary": summarize(issues), "ok": not any(i.severity == "error" for i in issues),
            "issues_total": len(issues),
            "issues": [i.to_dict() for i in issues[:MAX_LISTED_ISSUES]],
        },
        "pending": limits.pending,
        "preview_png": render_png(grid, palette, PREVIEW_MAX_SIDE),
    }


def _e(x) -> str:
    return html.escape(str(x), quote=True)


_CSS = """
body{font:14px/1.5 "Segoe UI",Arial,sans-serif;color:#1c1c1c;max-width:820px;margin:24px auto;padding:0 16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 6px;border-bottom:1px solid #ccc;padding-bottom:3px}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:4px 8px;text-align:left}
th{background:#f3f3f3}.sw{display:inline-block;width:14px;height:14px;border:1px solid #666;vertical-align:middle;margin-right:6px}
.warn{background:#fff4d6;border:1px solid #e0b84c;padding:6px 10px;border-radius:4px}
.ok{color:#1a7f37;font-weight:600}.bad{color:#b42318;font-weight:600}
img{image-rendering:pixelated;max-width:100%;border:1px solid #888}.muted{color:#666;font-size:12px}
@media print{body{margin:0}}
"""


def render_html(sheet: dict) -> str:
    m, g, ch = sheet["machine"], sheet["grid"], sheet["check"]
    img = "data:image/png;base64," + base64.b64encode(sheet["preview_png"]).decode()
    pend = ('<p class="warn">⚠ Các ngưỡng/thông số cỡ kim là <b>số tạm</b>, chưa được xưởng xác nhận. '
            'Không dùng làm thông số chạy máy thật.</p>') if sheet["pending"] else ""
    colour_rows = "".join(
        f'<tr><td>{c.get("bmp_code", c["index"])}</td><td><span class="sw" style="background:{_e(c["hex"])}"></span>{_e(c["hex"])}</td>'
        f'<td>{c["feeder"]}{"*" if sheet["pending"] else ""}</td><td>{c["stitches"]}</td>'
        f'<td>{c["percent"]}%</td><td>{c["rows_used"]}</td></tr>' for c in sheet["colours"])
    issue_rows = "".join(
        f'<tr><td>{_e(i["severity_label"])}</td><td>{_e(i["code"])}</td><td>{i["knit_row"]}</td>'
        f'<td>{i["needle"] + 1 if i["needle"] >= 0 else "–"}</td><td>{_e(i["message"])}</td></tr>'
        for i in ch["issues"])
    more = (f'<p class="muted">Còn {ch["issues_total"] - len(ch["issues"])} lỗi nữa chưa liệt kê.</p>'
            if ch["issues_total"] > len(ch["issues"]) else "")
    s = ch["summary"]
    status = ('<span class="ok">Không có lỗi chặn</span>' if ch["ok"]
              else '<span class="bad">Có lỗi phải sửa trước khi dệt</span>')
    lim = sheet["limits"]
    return f"""<!doctype html><html lang="vi"><head><meta charset="utf-8">
<title>Phiếu thông số – {_e(sheet["title"])}</title><style>{_CSS}</style></head><body>
<h1>Phiếu thông số kỹ thuật</h1>
<div>{_e(sheet["title"])} · <span class="muted">lập lúc {_e(sheet["generated_at"])}</span></div>
{pend}
<h2>Máy &amp; lưới</h2>
<table><tr><th>Dòng máy</th><td>{_e(m["label"])} ({_e(m["id"])})</td><th>Khe kim</th><td>{m["needle_pitch_mm"]} mm</td></tr>
<tr><th>Số kim (ngang)</th><td>{g["needles"]}</td><th>Số hàng</th><td>{g["rows"]}</td></tr>
<tr><th>Mũi mỗi hàng</th><td>{g["stitches_per_row"]}</td><th>Tổng số mũi</th><td>{g["stitches_total"]}</td></tr>
<tr><th>Kích thước ước tính</th><td colspan="3">{g["width_cm_est"]} × {g["height_cm_est"]} cm (theo mật độ preset{"; số tạm" if sheet["pending"] else ""})</td></tr></table>
<h2>Bảng màu &amp; cò sợi</h2>
<p>Dùng {sheet["colours_used"]} màu; hàng nhiều màu nhất cần {sheet["feeders_needed"]} cò sợi.
{'<span class="muted">(*) số cò gán tạm theo thứ tự màu.</span>' if sheet["pending"] else ""}</p>
<table><tr><th>Mã</th><th>Màu</th><th>Cò sợi</th><th>Số mũi</th><th>Tỷ lệ</th><th>Số hàng dùng</th></tr>{colour_rows}</table>
<h2>Kết quả kiểm lỗi</h2>
<p>{status} · Lỗi: {s["error"]} · Cảnh báo: {s["warning"]} · Cần xác minh: {s["verify"]}<br>
<span class="muted">Ngưỡng: sợi dài mặt sau ≤ {lim["max_float"]} mũi (cứng {lim["max_float_hard"]}), ≤ {lim["max_colors"]} màu/hàng
(cứng {lim["max_colors_hard"]}), cụm tối thiểu {lim["min_cluster"]} mũi.</span></p>
{"<table><tr><th>Mức</th><th>Mã</th><th>Hàng</th><th>Kim</th><th>Nội dung</th></tr>" + issue_rows + "</table>" + more if issue_rows else ""}
<h2>Xem trước</h2>
<img src="{img}" alt="Xem trước lưới {g["needles"]}×{g["rows"]}">
<p class="muted">Hàng dệt đầu tiên nằm ở dưới cùng ảnh. Mỗi ô là một mũi.</p>
</body></html>"""


_FONT_CANDIDATES = (
    "C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/segoeui.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/Library/Fonts/Arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf",
)


def _find_font() -> str | None:
    env = os.environ.get("KNITAI_PDF_FONT")
    for p in ([env] if env else []) + list(_FONT_CANDIDATES):
        if p and Path(p).is_file():
            return p
    return None


def _strip_marks(t: str) -> str:
    t = t.replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")


def render_pdf(sheet: dict) -> bytes:
    """PDF 1 trang A4 (reportlab). Không có font Unicode thì bỏ dấu tiếng Việt để khỏi lỗi hiển thị."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.pdfgen import canvas

    fpath = _find_font()
    if fpath:
        name = "KnitSheet"
        if name not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont(name, fpath))
        font, T = name, (lambda s: str(s))
    else:
        font, T = "Helvetica", (lambda s: _strip_marks(str(s)))

    m, g, ch = sheet["machine"], sheet["grid"], sheet["check"]
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    c.setTitle(T("Phiếu thông số – " + sheet["title"]))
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

    line("Phiếu thông số kỹ thuật", 16, 7 * mm)
    line(f'{sheet["title"]}  ·  {sheet["generated_at"]}', 9, 6 * mm, (.4, .4, .4))
    if sheet["pending"]:
        line("CẢNH BÁO: thông số cỡ kim là số tạm, chờ xưởng xác nhận. Không dùng chạy máy thật.",
             9, 7 * mm, (.7, .3, 0))
    line("Máy & lưới", 12, 6 * mm)
    line(f'Máy: {m["label"]} ({m["id"]}), khe kim {m["needle_pitch_mm"]} mm')
    line(f'Lưới: {g["needles"]} kim × {g["rows"]} hàng = {g["stitches_total"]} mũi '
         f'(ước tính {g["width_cm_est"]} × {g["height_cm_est"]} cm)', dy=7 * mm)
    line("Bảng màu & cò sợi", 12, 6 * mm)
    line(f'Dùng {sheet["colours_used"]} màu; hàng nhiều màu nhất cần {sheet["feeders_needed"]} cò sợi'
         f'{" (số cò gán tạm)" if sheet["pending"] else ""}')
    for col in sheet["colours"]:
        if y < 20 * mm:
            c.showPage()
            y = H - 20 * mm
        r, gg, b = hex_to_rgb(col["hex"])
        c.setFillColorRGB(r / 255, gg / 255, b / 255)
        c.setStrokeColorRGB(.3, .3, .3)
        c.rect(x0, y - 1 * mm, 4 * mm, 4 * mm, fill=1, stroke=1)
        c.setFillColorRGB(0, 0, 0)
        c.setFont(font, 9)
        c.drawString(x0 + 6 * mm, y, T(f'#{col.get("bmp_code", col["index"])}  {col["hex"]}  cò {col["feeder"]}  '
                                       f'{col["stitches"]} mũi ({col["percent"]}%)  {col["rows_used"]} hàng'))
        y -= 5 * mm
    y -= 2 * mm
    s = ch["summary"]
    line("Kết quả kiểm lỗi", 12, 6 * mm)
    line(("Không có lỗi chặn" if ch["ok"] else "CÓ LỖI phải sửa trước khi dệt") +
         f'  ·  Lỗi {s["error"]}  Cảnh báo {s["warning"]}  Cần xác minh {s["verify"]}',
         color=(0, .45, .15) if ch["ok"] else (.7, 0, 0))
    for i in ch["issues"][:12]:
        loc = f'hàng {i["knit_row"]}' + (f', kim {i["needle"] + 1}' if i["needle"] >= 0 else "")
        line(f'- [{i["severity_label"]}] {loc}: {i["message"]}', 8.5, 4.4 * mm)
    if ch["issues_total"] > min(12, len(ch["issues"])):
        line(f'... còn {ch["issues_total"] - min(12, len(ch["issues"]))} mục nữa (xem bản HTML)', 8.5, 6 * mm)
    # Ảnh xem trước
    img = ImageReader(io.BytesIO(sheet["preview_png"]))
    iw, ih = img.getSize()
    scale = min((W - 2 * x0) / iw, 90 * mm / ih)
    if y - ih * scale < 15 * mm:
        c.showPage()
        y = H - 20 * mm
    line("Xem trước", 12, 6 * mm)
    c.drawImage(img, x0, y - ih * scale, iw * scale, ih * scale, mask=None)
    c.setStrokeColorRGB(.4, .4, .4)
    c.rect(x0, y - ih * scale, iw * scale, ih * scale, fill=0, stroke=1)
    c.save()
    return buf.getvalue()
