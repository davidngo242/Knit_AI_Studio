"""API xuất (EX4, EX5): gói cho thợ máy (/package), phiếu thông số (/techsheet) và gói nhiều profile (/pack): kiểm lại giới hạn cứng rồi đóng gói .zip.

Gói gồm:
  <tên>.DAT                bản vẽ KnitPaint của một mảnh, đủ lớp màu và lớp mũi (engine.dat_layers)
  <tên>.bmp                chỉ lớp màu: BMP không nén, 1 pixel = 1 mũi, ghi bằng engine.bmp_export
  <tên>-phieu-thong-so.pdf  Tech Sheet (PDF; lùi về .html nếu thiếu reportlab)
  <tên>-mockup.png         ảnh mô phỏng gửi khách (nếu frontend gửi kèm)
  <tên>-luoi.json          lưới + bảng màu dạng máy đọc được (để nhập lại / đối chiếu)

Số trên phiếu (hàng, mũi, màu mỗi hàng, sợi dài) đọc lại từ chính file .DAT trong gói (AG-098).

Ô ngoài hình mảnh (cổ, nách) có giá trị -1 ở đầu vào; trong BMP ghi bằng một mã màu riêng
ở cuối bảng màu, màu trắng. Mã này chờ xưởng chốt (P1).
"""

from __future__ import annotations

import base64
import binascii
import html
import io
import json
import re
import time
import zipfile
from collections.abc import Sequence
from dataclasses import asdict, replace
from functools import lru_cache
from typing import Literal
from urllib.parse import quote

import cv2
import numpy as np
from engine import rules
from engine.baseline import kind_of_name
from engine.bmp_export import EXPORT_PROFILES, BmpExportError, encode_bmp
from engine.dat_check import Finding, Limits, load_limits
from engine.dat_layers import DatLayersError, PieceFile, write_piece
from engine.export_pack import (
    build_export_pack,
    build_package_sheet,
    dat_sheet_rows,
    export_basename,
    render_package_pdf,
    safe_name,
)
from engine.tech_sheet import build_tech_sheet, render_html, render_pdf
from fastapi import APIRouter, HTTPException, Query, Response
from pydantic import BaseModel, Field

from app import db
from app.config import load_machines
from app.schemas import SignIn

router = APIRouter(prefix="/api/export", tags=["export"])

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
OUTSIDE_RGB = (255, 255, 255)
MACHINES = {"hq_pds": "Hengqiang HQ-PDS", "apex3": "KnitPaint → .000 (Weihuan WSG122SV, Jinhao GD-H122S)", "raynen": "Raynen KnitCAD"}


class PieceDensity(BaseModel):
    """Mật độ đã dùng để tính lưới của mẫu (ghi trong mẫu), chỉ để in lên phiếu."""

    wales: float = Field(gt=0, le=200, description="Kim / 10 cm")
    courses: float = Field(gt=0, le=300, description="Hàng / 10 cm")
    pending: bool = Field(True, description="Số tạm, chưa đo ở xưởng")


class PackageRequest(BaseModel):
    project_id: str | None = None
    name: str = Field(min_length=1, max_length=120)
    customer: str = Field("", max_length=120)
    code: str = Field("", max_length=30, description="Mã bài, ghép vào tên file: 12G-A1-TAYTREN (phiếu x23)")
    yarn_type: str = Field("", max_length=80, description="Loại sợi, không bắt buộc (phiếu khảo sát c15)")
    piece: str = Field("", max_length=60)
    gauge: Literal["7G", "12G"]
    machine: Literal["hq_pds", "apex3", "raynen"] = "apex3"  # máy xưởng nạp qua KnitPaint (David 22/12)
    wcm: float | None = Field(None, gt=0)
    hcm: float | None = Field(None, gt=0)
    density: PieceDensity | None = Field(None, description="Mật độ riêng của mẫu; thiếu = mật độ của preset")
    grid: list[list[int]] = Field(min_length=1, description="grid[hàng][kim], hàng 0 ở trên; -1 = ngoài mảnh")
    stitches: list[list[int]] | None = Field(None, description="Lớp mũi cùng khổ với grid (mã KnitPaint); thiếu = mã 1 mọi ô")
    base_stitches: list[list[int]] | None = Field(None, description="Lớp mũi trước khi thêm mũi bắt sợi")
    back: Literal["float", "birdseye", "ladder", "bag"] = "float"
    palette: list[str] = Field(min_length=1, max_length=256)
    color_names: list[str] = Field(default_factory=list, max_length=256)
    yarn_codes: list[str] = Field(default_factory=list, max_length=256)
    float_limit: int | None = Field(None, ge=1)
    float_count: int = Field(0, ge=0, description="Không dùng: phiếu đếm sợi dài từ file .DAT")
    warnings: list[str] = Field(default_factory=list, max_length=20)
    origin: str = Field("", max_length=300)
    mockup_png: str | None = Field(None, max_length=12_000_000, description="data:image/png;base64,…")
    sign: SignIn | None = Field(None, description="Ký nhận mục Vàng; còn mục Vàng chưa ký thì không xuất (409)")
    carriers: list[int] | None = Field(None, max_length=256, description="Cò (R3) của từng màu theo bảng sợi của hồ sơ; thiếu = thứ tự màu + 1")


def _validate(req: PackageRequest) -> tuple[np.ndarray, dict]:
    preset = load_machines().get(req.gauge)
    if preset is None:
        raise HTTPException(422, f"Không có preset {req.gauge}")
    width = len(req.grid[0])
    if width == 0 or any(len(r) != width for r in req.grid):
        raise HTTPException(422, "Các hàng của lưới phải cùng số kim")
    g = np.array(req.grid, dtype=np.int64)
    if g.min() < -1 or g.max() >= len(req.palette):
        raise HTTPException(422, "Lưới có mã màu ngoài bảng màu")
    if not (g >= 0).any():
        raise HTTPException(422, "Lưới không có mũi nào trong hình mảnh")
    bad = [c for c in req.palette if not HEX.match(c)]
    if bad:
        raise HTTPException(422, f"Màu không hợp lệ: {bad[0]}")
    if req.carriers is not None and len(req.carriers) != len(req.palette):
        raise HTTPException(422, "Số cò không khớp số màu")
    max_n = preset.max_pattern_needles
    if max_n and width > max_n:
        what = "vùng kim dùng được" if preset.usable_needles else "khổ máy"
        raise HTTPException(422, f"Lưới {width} kim vượt {what} {req.gauge} ({max_n} kim)")
    hard_colors = preset.max_colors_per_row.range[1]
    per_row = [len(set(r[r >= 0].tolist())) for r in g]
    worst = max(per_row)
    if worst > hard_colors:
        row_no = len(per_row) - per_row.index(worst)
        raise HTTPException(422, f"Hàng {row_no} dùng {worst} màu, vượt {hard_colors} cò sợi")
    # Mỗi file một mảnh (David 22/12): các vùng dệt rời nhau trên lưới là nhiều mảnh.
    regions = cv2.connectedComponents((g >= 0).astype(np.uint8), connectivity=8)[0] - 1
    if regions > 1:
        raise HTTPException(422, f"Lưới chứa {regions} mảnh rời nhau: mỗi mảnh phải xuất một file riêng")
    return g, {"preset": preset, "max_colors": worst}


BACK_LABEL = {"birdseye": "mắt chim", "ladder": "thang", "bag": "bag đặc"}


def _layer(name: str, rows: list[list[int]] | None, like: np.ndarray) -> np.ndarray | None:
    if rows is None:
        return None
    if len(rows) != like.shape[0] or any(len(r) != like.shape[1] for r in rows):
        raise HTTPException(422, f"{name} không cùng khổ với lưới màu")
    a = np.array(rows, dtype=np.int64)
    if a.min() < 0 or a.max() > 255:
        raise HTTPException(422, f"{name} có mã ngoài 0–255")
    return a


@lru_cache(maxsize=32)
def _drawn(shape: tuple[int, int], colors: bytes, stitches: bytes, base: bytes | None, limits: Limits, float_limit: int, carriers: tuple[int, ...] | None,
           kind: str | None) -> PieceFile:
    """Vẽ và kiểm một mảnh. Cùng mảnh thì dùng lại: tay trái và tay phải, kiểm rồi xuất, sửa một mảnh rồi kiểm lại cả áo."""
    c, s, b = (None if x is None else np.frombuffer(x, dtype=np.int64).reshape(shape) for x in (colors, stitches, base))
    return write_piece(c, s, limits, base=b, float_limit=float_limit, carriers=carriers, kind=kind)


def _piece_file(req: PackageRequest, g: np.ndarray, base: str, known: Sequence[Finding] = ()) -> PieceFile:
    """`known`: điều hồ sơ bài dệt tự biết về mảnh (engine.program.problems), gộp vào kết quả kiểm của file."""
    red = [f.message for f in known if f.level == rules.ERROR]
    if red:
        raise HTTPException(422, red[0])
    stitches = _layer("Lớp mũi", req.stitches, g)
    if stitches is None:
        stitches = np.where(g < 0, 0, 1)
    try:
        under = _layer("Lớp mũi nền", req.base_stitches, g)
        out = _drawn(g.shape, g.tobytes(), stitches.astype(np.int64).tobytes(), None if under is None else under.tobytes(), load_limits(req.gauge),
                     req.float_limit, None if req.carriers is None else tuple(req.carriers), kind_of_name(req.piece))
    except DatLayersError as exc:
        raise HTTPException(422, str(exc)) from exc
    return replace(out, report=replace(out.report, file=f"{base}.DAT", findings=[*out.report.findings, *known]))


def _file_warnings(req: PackageRequest, piece: PieceFile) -> list[str]:
    """Điều thợ phải biết về file .DAT; sợi dài đã có dòng riêng trên phiếu."""
    out = ["Thợ map R3 vào cò thật và đặt các cột Option Line khác trong KnitPaint."]
    if req.back != "float":
        out.append(f"Mặt sau {BACK_LABEL[req.back]} chưa vẽ trong file .DAT, phải dựng trong KnitPaint.")
    if (piece.layers.stitches == 99).any():
        out.append("Có mã 99 (xử lý links), chưa kiểm trên máy xưởng.")
    if np.unique(piece.layers.stitches[piece.layers.stitches > 0]).tolist() != [1]:
        out.append("BMP chỉ có lớp màu; lớp mũi chỉ nằm trong file .DAT.")
    yellow = piece.report.yellow
    if yellow and req.sign:
        out += [f"Vàng, đã ký nhận: {f.message}." for f in yellow]
        out.append(f"Người ký nhận: {req.sign.name.strip()}. Lý do: {req.sign.reason.strip()}")
    return out


def _require_sign(yellow: list[Finding], sign: SignIn | None) -> None:
    """Mục Vàng phải sửa hoặc có người ký nhận thì mới xuất. Mục đổi sau khi ký thì phải ký lại."""
    open_keys = rules.unsigned([f.key for f in yellow], sign and sign.accepted())
    if open_keys:
        first = next(f.message for f in yellow if f.key == open_keys[0])
        raise HTTPException(409, f"Còn {len(open_keys)} mục Vàng chưa ký nhận: {first}")


def _sheet_html(sheet: dict, created: str, confirmed: bool = False) -> str:
    e = html.escape
    tested = ("Định dạng đã nạp thử thành công trên KnitPaint xưởng (G0 09/12)." if confirmed
              else "Định dạng chưa nạp thử trên máy: nạp thử 1 mẫu trước khi chạy hàng.")
    d = sheet["density_per_10cm"]
    tmp = " <em>(số tạm, chờ xưởng)</em>" if d["pending"] else ""
    size = sheet["size_cm"]
    rows = [
        ("Mẫu", e(sheet["name"])),
        ("Khách hàng", e(sheet["customer"] or "–")),
        *([("Loại sợi", e(sheet["yarn_type"]))] if sheet.get("yarn_type") else []),
        ("Hình mảnh", e(sheet["piece"] or "–") + (f" · {size[0]:g} × {size[1]:g} cm" if size else "")),
        ("Máy / cỡ kim", e(sheet["machine"]) + " · " + e(sheet["gauge"])),
        ("Mật độ / 10 cm", f"{d['wales']:g} kim × {d['courses']:g} hàng{tmp}"),
        ("Lưới", f"{sheet['needles']} kim × {sheet['rows']} hàng · {sheet['stitches_inside']} mũi trong mảnh"),
        ("Màu tối đa mỗi hàng", str(sheet["max_colors_per_row"])),
        *((k, e(v)) for k, v in dat_sheet_rows(sheet)),
        ("Sợi dài mặt sau còn lại", f"{sheet['float_count']} đoạn &gt; {sheet['float_limit']} mũi" if sheet["float_limit"] else "–"),
        ("Nguồn", e(sheet["origin"] or "–")),
    ]
    info = "".join(f"<tr><th>{k}</th><td>{v}</td></tr>" for k, v in rows)
    cols = "".join(
        f"<tr><td>{c.get('bmp_code', c['index'])}</td><td><span class=sw style='background:{e(c['hex'])}'></span> {e(c['hex'])}</td>"
        f"<td>{e(c['name'])}</td><td>Cò {c['carrier']}</td><td>{e(c['yarn_code'])}</td><td>{c['stitches']}</td></tr>"
        for c in sheet["colours"]
    )
    warn = "".join(f"<li>{e(w)}</li>" for w in sheet["warnings"]) or "<li>Không có</li>"
    return f"""<!DOCTYPE html><html lang="vi"><meta charset="utf-8">
<title>Phiếu thông số · {e(sheet['name'])}</title>
<style>body{{font:14px Arial,sans-serif;margin:32px;color:#14213a}}h1{{font-size:22px}}h2{{font-size:16px;margin-top:24px}}
table{{border-collapse:collapse;margin:8px 0}}th,td{{border:1px solid #c9d3e3;padding:6px 10px;text-align:left}}th{{background:#eef3fb}}
.sw{{display:inline-block;width:14px;height:14px;border:1px solid #888;vertical-align:-2px}}em{{color:#8a5a00}}
@media print{{body{{margin:12mm}}}}</style>
<h1>Phiếu thông số kỹ thuật</h1><table>{info}</table>
<h2>Bảng màu sợi</h2><table><tr><th>Mã BMP</th><th>Màu</th><th>Tên</th><th>Cò</th><th>Mã sợi</th><th>Số mũi</th></tr>{cols}
<tr><td>{sheet.get('outside_code', len(sheet['colours']))}</td><td><span class=sw style='background:#ffffff'></span> #ffffff</td><td colspan=4>Ngoài hình mảnh, không dệt (mã chờ xưởng chốt)</td></tr></table>
<h2>Cần lưu ý</h2><ul>{warn}</ul>
<p style="color:#53627a">Tạo bởi KnitAI Studio lúc {e(created)}. BMP hàng 1 nằm dưới cùng ảnh. {e(tested)}</p>
</html>"""


def _package_files(req: PackageRequest, known: Sequence[Finding] = ()) -> tuple[str, dict[str, bytes], PieceFile]:
    """Mọi file trong gói của một mảnh: tên gốc, {tên file: nội dung} và bản vẽ đã kiểm."""
    g, ctx = _validate(req)
    preset = ctx["preset"]
    k = len(req.palette)
    rgb = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in req.palette]
    bmp_grid = np.where(g < 0, k, g)
    prof = EXPORT_PROFILES[req.machine]
    try:
        bmp = encode_bmp(bmp_grid, [*rgb, OUTSIDE_RGB], bit_depth=prof.bit_depth,
                         index_offset=prof.index_offset, max_code=prof.max_code,
                         gauge=preset.needles_per_inch)
    except BmpExportError as exc:
        raise HTTPException(422, f"Không ghi được BMP: {exc}") from exc

    base = export_basename(req.gauge, req.code, req.name)
    piece = _piece_file(req, g, base, known)
    _require_sign(piece.report.yellow, req.sign)
    layers = piece.layers
    limit = req.float_limit or preset.float_max_stitches.value
    codes, counts = np.unique(layers.stitches[layers.stitches > 0], return_counts=True)
    order = np.argsort(-counts, kind="stable")

    created = time.strftime("%H:%M %d/%m/%Y")
    warnings = list(req.warnings) + _file_warnings(req, piece)
    density = req.density or preset.density_per_10cm
    provisional = req.density.pending if req.density else preset.pending_workshop
    if preset.pending_workshop or provisional:
        warnings.append("Mật độ, ngưỡng sợi dài mặt sau và số cò là số tạm, chờ xưởng xác nhận (P1).")
    sheet = build_package_sheet(
        name=req.name, customer=req.customer, yarn_type=req.yarn_type, piece=req.piece, machine=MACHINES[req.machine],
        gauge=req.gauge, grid=layers.colors, palette_hex=req.palette, color_names=req.color_names,
        yarn_codes=req.yarn_codes, wales_per_10cm=density.wales, courses_per_10cm=density.courses, pending=provisional,
        size_cm=(req.wcm, req.hcm) if req.wcm and req.hcm else None, float_limit=limit,
        float_count=len(layers.floats(limit)), warnings=warnings, origin=req.origin, code_offset=prof.index_offset, carriers=req.carriers,
        dat={"file": f"{base}.DAT", "lines": layers.lines, "tucks": int(np.isin(layers.stitches, (11, 12)).sum()),
             "stitch_codes": {str(int(codes[i])): int(counts[i]) for i in order}},
    )
    files = {f"{base}.DAT": piece.data, f"{base}.bmp": bmp}
    try:  # David chọn phiếu dạng PDF (c9); thiếu reportlab thì lùi về bản HTML in được
        files[f"{base}-phieu-thong-so.pdf"] = render_package_pdf(sheet, created)
    except ImportError:
        files[f"{base}-phieu-thong-so.html"] = _sheet_html(sheet, created, prof.confirmed).encode()
    if piece.report.yellow and req.sign:
        sheet["sign"] = {"name": req.sign.name.strip(), "reason": req.sign.reason.strip(),
                         "items": [{"check": f.check, "message": f.message} for f in piece.report.yellow]}
    files[f"{base}-luoi.json"] = json.dumps(
        {"sheet": sheet, "outside_index": k, "outside_code": k + prof.index_offset,
         "code_offset": prof.index_offset, "grid": g.tolist(), "stitches": req.stitches, "machine_profile": prof.key},
        ensure_ascii=False, separators=(",", ":")).encode()
    if req.mockup_png:
        files[f"{base}-mockup.png"] = _png(req.mockup_png)
    return base, files, piece


def _png(data_url: str) -> bytes:
    if not data_url.startswith("data:image/png;base64,"):
        raise HTTPException(422, "Ảnh mô phỏng phải là PNG")
    try:
        return base64.b64decode(data_url.split(",", 1)[1], validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(422, "Ảnh mô phỏng hỏng") from exc


def _zip_response(base: str, files: dict[str, bytes], project_id: str | None) -> Response:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, content in files.items():
            z.writestr(name, content)
    if project_id and db.update_project(project_id, {"status": "Đã xuất"}):
        db.save_export(project_id, f"{base}.zip", buf.getvalue())  # lưu bản gói vào thư mục mẫu
    return Response(
        buf.getvalue(), media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{base}.zip"', "X-Package-Name": f"{base}.zip"},
    )


class CheckPackagesRequest(BaseModel):
    pieces: list[PackageRequest] = Field(min_length=1, max_length=8)


@router.post("/check")
def check_packages(req: CheckPackagesRequest) -> dict:
    """Kết quả kiểm quyết định của máy chủ cho từng mảnh, đo trên bản vẽ sẽ xuất; không ghi gì.

    `error` (Đỏ) phải sửa; `warning` (Vàng) phải sửa hoặc ký nhận bằng `key`; `info` (Tin) để biết."""
    return {"pieces": [{"piece": p.piece, "findings": [asdict(f) for f in _findings(p)]} for p in req.pieces]}


def _findings(p: PackageRequest, known: Sequence[Finding] = ()) -> list[Finding]:
    if any(f.level == rules.ERROR for f in known):
        return list(known)
    try:
        g, _ = _validate(p)
        return _piece_file(p, g, p.name, known).report.findings
    except HTTPException as exc:
        return [Finding(rules.ERROR, "export", exc.detail), *known]


@router.post("/package")
def export_package(req: PackageRequest) -> Response:
    base, files, _ = _package_files(req)
    return _zip_response(base, files, req.project_id)


class GarmentPiece(PackageRequest):
    count: int = Field(1, ge=1, le=4, description="Số chiếc phải dệt (tay: 2)")


class GarmentPackageRequest(BaseModel):
    """Cả áo trong một gói: mỗi mảnh một thư mục, một file .DAT riêng (David 22/12)."""

    project_id: str | None = None
    name: str = Field(min_length=1, max_length=120)
    code: str = Field("", max_length=30)
    size: str = Field("", max_length=20)
    gauge: Literal["7G", "12G"]
    pieces: list[GarmentPiece] = Field(min_length=1, max_length=8)
    mockup_png: str | None = Field(None, max_length=12_000_000)


@router.post("/garment")
def export_garment(req: GarmentPackageRequest) -> Response:
    base, files, _ = _garment_files(req)
    return _zip_response(base, files, req.project_id)


def _garment_files(req: GarmentPackageRequest, known: Sequence[Sequence[Finding]] | None = None) -> tuple[str, dict[str, bytes], list[PieceFile]]:
    base = export_basename(req.gauge, req.code, f"{req.name} {req.size}")
    files: dict[str, bytes] = {}
    made: list[PieceFile] = []
    rows = [f"{req.name} · size {req.size or '–'} · {req.gauge}", ""]
    for i, p in enumerate(req.pieces):
        if p.gauge != req.gauge:
            raise HTTPException(422, f"{p.piece}: khác cỡ kim với áo")
        try:
            name, part, piece = _package_files(p, known[i] if known else ())
        except HTTPException as exc:
            raise HTTPException(exc.status_code, f"{p.piece}: {exc.detail}") from exc
        if f"{name}/{name}.DAT" in files:
            raise HTTPException(422, f"Hai mảnh trùng tên file {name}")
        files.update({f"{name}/{k}": v for k, v in part.items()})
        made.append(piece)
        rows.append(f"{p.piece}: dệt {p.count} chiếc, {len(p.grid[0])} kim x {len(p.grid)} hàng, file {name}/{name}.DAT")
    files["danh-sach-manh.txt"] = ("\ufeff" + "\r\n".join(rows) + "\r\n").encode()
    if req.mockup_png:
        files["ao-3d.png"] = _png(req.mockup_png)
    return base, files, made


# --- Phiếu thông số HTML/PDF và gói nhiều profile CAD ---

MAX_GRID_CELLS = 400_000


class SheetRequest(BaseModel):
    preset_id: str
    grid: list[list[int]] = Field(min_length=1)
    palette: list[str] = Field(min_length=1, max_length=256)
    title: str = Field("", max_length=120)


class PackRequest(SheetRequest):
    profiles: list[str] = Field(default_factory=lambda: ["apex3"], min_length=1)
    include_pdf: bool = True


def _prepare(req: SheetRequest):
    preset = load_machines().get(req.preset_id)
    if preset is None:
        raise HTTPException(status_code=404, detail=f"Không có preset '{req.preset_id}'")
    width = len(req.grid[0])
    if width == 0 or any(len(r) != width for r in req.grid):
        raise HTTPException(status_code=422, detail="Các hàng của grid phải cùng độ dài > 0")
    if len(req.grid) * width > MAX_GRID_CELLS:
        raise HTTPException(status_code=422, detail="Lưới quá lớn")
    if any(not HEX.match(c) for c in req.palette):
        raise HTTPException(status_code=422, detail="Màu phải dạng #rrggbb")
    grid = np.array(req.grid, dtype=int)
    if grid.min() < 0 or grid.max() >= len(req.palette):
        raise HTTPException(status_code=422, detail="Chỉ số màu phải nằm trong bảng màu")
    return preset, grid, [c.lower() for c in req.palette]


def _download(content: bytes, media: str, filename: str) -> Response:
    return Response(content=content, media_type=media, headers={
        "Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"})


@router.post("/techsheet")
def techsheet(req: SheetRequest, format: Literal["html", "pdf", "json"] = Query("html")) -> Response:
    preset, grid, palette = _prepare(req)
    sheet = build_tech_sheet(grid, palette, preset, req.title, code_offset=EXPORT_PROFILES["apex3"].index_offset)
    base = safe_name(req.title) + "_phieu-thong-so"
    if format == "json":
        sheet = {k: v for k, v in sheet.items() if k != "preview_png"}
        return Response(content=json.dumps(sheet, ensure_ascii=False),
                        media_type="application/json")
    if format == "pdf":
        try:
            pdf = render_pdf(sheet)
        except ImportError:
            raise HTTPException(status_code=501, detail="Chưa cài reportlab nên chưa xuất được PDF")
        return _download(pdf, "application/pdf", base + ".pdf")
    return _download(render_html(sheet).encode("utf-8"), "text/html; charset=utf-8", base + ".html")


@router.post("/pack")
def pack(req: PackRequest) -> Response:
    preset, grid, palette = _prepare(req)
    bad = [p for p in req.profiles if p not in EXPORT_PROFILES]
    if bad:
        raise HTTPException(status_code=422, detail=f"Profile BMP không có: {', '.join(bad)}")
    try:
        data = build_export_pack(grid, palette, preset, req.title, tuple(dict.fromkeys(req.profiles)),
                                 req.include_pdf)
    except BmpExportError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return _download(data, "application/zip", safe_name(req.title) + ".zip")
