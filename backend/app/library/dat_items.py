"""Mẫu .DAT có sẵn trong thư viện (kind = "dat").

Nạp một bản vẽ KnitPaint `.DAT` đã có vào kho thành một thư mục mẫu như mẫu vẽ trong app:

    <thư viện>/<tên-mẫu>-<id>/
        pattern.json      kind "dat", thông số, danh sách mảnh, danh sách bản đã lưu
        thumb.png         ảnh thu nhỏ dựng từ mã mũi
        source.DAT        file gốc, không bao giờ ghi đè
        versions/         bản đã sửa (ghi chữ...), mỗi lần lưu là một file mới

File gốc và các bản đều giữ nguyên; xóa mẫu thì cả thư mục vào .trash như mẫu thường.
"""

from __future__ import annotations

import base64
import io
import time
from pathlib import Path, PurePath

from app.library import sizes
from engine import dat2png, dat_check, dat_resize, dat_stitch, dat_text, rules
from engine.dat_io import DatFormatError, read_dat
from engine.dat_text import DatTextError
from engine.export_pack import safe_name
from PIL import Image

from app import db
from app.config import load_machines

KIND = "dat"
SOURCE_FILE = "source.DAT"
VERSIONS_DIR = "versions"
THUMB_MAX = 360
MAX_VERSIONS = 50
TOP_CODES = 6


class DatItemError(ValueError):
    """Lỗi dành cho người dùng (tiếng Việt)."""


def _thumb(img) -> str:
    im = dat2png.to_image(img).convert("RGB")
    # Khung .DAT rộng hơn mảnh nhiều lần (vd 4096×8192): bỏ viền đen quanh bản vẽ, chừa lề, để thấy được mảnh.
    box = im.getbbox()
    if box:
        m = max(4, max(box[2] - box[0], box[3] - box[1]) // 40)
        im = im.crop((max(0, box[0] - m), max(0, box[1] - m), min(im.width, box[2] + m), min(im.height, box[3] + m)))
    k = max(im.width, im.height) / THUMB_MAX
    if k > 1:
        im = im.resize((max(1, round(im.width / k)), max(1, round(im.height / k))), Image.Resampling.NEAREST)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return db.PNG_PREFIX + base64.b64encode(buf.getvalue()).decode("ascii")


def _pieces(img) -> list[dict]:
    try:
        pieces = dat_text.describe_pieces(img)
    except DatTextError:
        return []
    return [{**p, "codes": dict(list(p["codes"].items())[:TOP_CODES])} for p in pieces]


def _cm(gauge: str, needles: int, rows: int) -> tuple[float, float]:
    """Cỡ ước theo mật độ preset (số tạm, chờ đo miếng thử)."""
    preset = load_machines().get(gauge)
    if preset is None:
        raise DatItemError(f"Cỡ kim '{gauge}' không có trong presets")
    d = preset.density_per_10cm
    return round(needles / d.wales * 10, 1), round(rows / d.courses * 10, 1)


def _read(data: bytes):
    try:
        return read_dat(data)
    except DatFormatError as e:
        raise DatItemError(dat_text.UNREADABLE_MESSAGE) from e


def import_dat(data: bytes, filename: str, name: str, gauge: str, customer: str = "",
               tags: list[str] | None = None, verified: bool = False) -> dict:
    """Tạo mẫu kind "dat" từ file .DAT tải lên. Trả bản ghi mẫu."""
    img = _read(data)
    pieces = _pieces(img)
    # Cỡ mẫu theo mảnh lớn nhất (bỏ cột chức năng, Option Line); không tách được mảnh thì lấy cả bản vẽ.
    big = max(pieces, key=lambda p: p["width"] * p["height"], default=None)
    needles, rows = (big["width"], big["height"]) if big else (img.width, img.height)
    wcm, hcm = _cm(gauge, needles, rows)
    fields = {
        "kind": KIND, "name": name.strip()[:120], "customer": customer.strip()[:120], "gauge": gauge,
        "piece": "free", "wcm": wcm, "hcm": hcm, "needles": needles, "rows": rows, "status": "Nháp",
        "tags": [".DAT", *(t for t in (tags or []) if t and t != ".DAT")][:12],
        "origin": f".DAT: {PurePath((filename or '').replace(chr(92), '/')).name}"[:300],
        "thumb": _thumb(img),
        "data": {"dat": {
            "source": SOURCE_FILE, "filename": PurePath((filename or "").replace("\\", "/")).name[:200],
            "width": img.width, "height": img.height, "compressed": img.compressed,
            "pieces": pieces, "versions": [], "verified": bool(verified),
        }},
    }
    return db.create_project(fields, files={SOURCE_FILE: data})


def _item(pid: str) -> tuple[dict, Path]:
    rec = db.get_project(pid)
    folder = db.project_folder(pid)
    if rec is None or folder is None:
        raise KeyError(pid)
    if rec.get("kind") != KIND:
        raise DatItemError("Mẫu này không phải mẫu .DAT tải lên")
    return rec, folder


def dat_file(pid: str, version: int = 0) -> tuple[bytes, str]:
    """Bytes và tên file của bản gốc (version 0) hoặc bản đã lưu thứ `version` (từ 1)."""
    rec, folder = _item(pid)
    info = rec["data"]["dat"]
    if version == 0:
        rel, name = info["source"], info.get("filename") or SOURCE_FILE
    else:
        vs = info.get("versions") or []
        if not 1 <= version <= len(vs):
            raise DatItemError(f"Không có bản {version}")
        rel = vs[version - 1]["file"]
        name = PurePath(rel).name
    path = (folder / rel).resolve()
    if folder.resolve() not in path.parents:
        raise DatItemError("Đường dẫn file không hợp lệ")
    try:
        return path.read_bytes(), name
    except OSError as e:
        raise DatItemError("Không đọc được file .DAT trong thư mục mẫu") from e


def good_drawing(pid: str):
    """Bản gốc nếu đã dệt đạt ở xưởng, không thì None: mục Vàng có sẵn trong đó hạ xuống Tin (spec A5 23/12)."""
    rec, _ = _item(pid)
    return _read(dat_file(pid)[0]) if rec["data"]["dat"].get("verified") else None


def _signed(check: dat_check.CheckReport, sign: rules.Sign | None) -> dict | None:
    """Phần ký nhận ghi kèm bản lưu; còn lỗi Đỏ hoặc mục Vàng chưa ký thì không lưu."""
    red = [f.message for f in check.findings if f.level == rules.ERROR]
    if red:
        raise DatItemError(f"Bản sửa còn {len(red)} lỗi đỏ, không lưu: {red[0]}")
    left = rules.unsigned([f.key for f in check.yellow], sign)
    if left:
        first = next(f.message for f in check.yellow if f.key == left[0])
        raise DatItemError(f"Còn {len(left)} mục Vàng chưa ký nhận: {first}")
    if not check.yellow or sign is None:
        return None
    return {"name": sign.name.strip(), "reason": sign.reason.strip(), "items": [{"check": f.check, "message": f.message} for f in check.yellow]}


def save_version(pid: str, data: bytes, label: str = "", sign: rules.Sign | None = None) -> dict:
    """Lưu bản trình duyệt gửi lên (ghi chữ): máy chủ kiểm lại rồi mới lưu."""
    rec, _ = _item(pid)
    check = dat_check.check_dat(_read(data), dat_check.load_limits(rec.get("gauge") or "12G"), good=good_drawing(pid))
    return add_version(pid, data, label, _signed(check, sign))


def add_version(pid: str, data: bytes, label: str = "", signed: dict | None = None) -> dict:
    """Lưu một bản đã sửa thành file mới trong versions/; không ghi đè file nào.

    Bản có thể khác khổ bản gốc: ghi chữ trả file chỉ chứa mảnh vừa ghi (PR #252), nên mỗi bản tự ghi khổ và mảnh.
    """
    rec, folder = _item(pid)
    img = _read(data)
    info = rec["data"]["dat"]
    vs = list(info.get("versions") or [])
    if len(vs) >= MAX_VERSIONS:
        raise DatItemError(f"Mẫu đã có {MAX_VERSIONS} bản; nạp thành mẫu mới nếu cần thêm")
    stem = safe_name(PurePath(info.get("filename") or "ban-ve").stem or "ban-ve")
    n = len(vs) + 1
    rel = f"{VERSIONS_DIR}/{stem}-v{n}.DAT"
    path = folder / rel
    while path.exists():  # thư mục đồng bộ có thể đã có file trùng tên: không ghi đè
        n += 1
        rel = f"{VERSIONS_DIR}/{stem}-v{n}.DAT"
        path = folder / rel
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(data)
    pieces = _pieces(img)
    vs.append({"file": rel, "label": label.strip()[:200], "created": time.time(),
               "width": img.width, "height": img.height, "pieces": len(pieces), "piece_list": pieces,
               **({"sign": signed} if signed else {})})
    data_field = {"dat": {**info, "versions": vs}}
    return db.update_project(pid, {"data": data_field, "thumb": _thumb(img)})  # type: ignore[return-value]


# --------------------------------------------------------------------------- đổi khổ, nhảy size (engine.dat_resize)

def _max_needles(rec: dict) -> int | None:
    try:
        return dat_check.load_limits(rec.get("gauge") or "12G").bed_needles
    except Exception:  # noqa: BLE001 - thiếu preset thì không chặn theo khổ máy
        return None


def _ratios(table: str | None) -> dict[str, float] | None:
    """None = standard ratio. A chosen row of the workshop size table must have all four sizes."""
    if not table:
        return None
    r = sizes.ratios(table)
    if r is None:
        raise DatItemError("Bảng size xưởng của loại mảnh này chưa đủ 4 size (Cài đặt › Bảng size xưởng)")
    return r


def repeat_info(pid: str, version: int, piece: int, base: str = "M", table: str | None = None) -> dict:
    """Chu kỳ hoa văn của mảnh và bảng size gợi ý (tỉ lệ chuẩn, làm tròn nguyên chu kỳ)."""
    rec, _ = _item(pid)
    data, _ = dat_file(pid, version)
    try:
        info = dat_resize.analyse(_read(data), piece)
    except dat_resize.DatResizeError as e:
        raise DatItemError(str(e)) from e
    out = {"info": info.to_dict(), "max_needles": _max_needles(rec), "status": dat_resize.STATUS_LABEL, "sizes": []}
    if not info.reason:
        out["sizes"] = dat_resize.grade_plan(info, base, _ratios(table), max_needles=out["max_needles"])
    return out


def resize_version(pid: str, version: int, piece: int, width: int, anchor: str = "center") -> dict:
    """Ghi bản mới đổi khổ theo nguyên chu kỳ; file gốc và các bản cũ giữ nguyên."""
    rec, _ = _item(pid)
    data, _ = dat_file(pid, version)
    try:
        out, res = dat_resize.resize_bytes(data, piece, width, anchor, _max_needles(rec))
    except dat_resize.DatResizeError as e:
        raise DatItemError(str(e)) from e
    label = f"Khổ {res.new_width} kim (gốc {res.old_width}, {'+' if res.delta > 0 else ''}{res.delta // (res.info.period or 1)} chu kỳ)"
    return {"project": add_version(pid, out, label), "result": res.to_dict()}


def grade_versions(pid: str, version: int, piece: int, base: str, wanted: list[str], table: str | None = None) -> dict:
    """Mỗi size đã chọn ra một bản mới. Size trùng khổ gốc, trùng khổ size vừa ra hoặc vượt khổ máy thì bỏ qua và báo."""
    rec, _ = _item(pid)
    data, _ = dat_file(pid, version)
    maxn = _max_needles(rec)
    try:
        info = dat_resize.analyse(_read(data), piece)
        plan = {r["size"]: r for r in dat_resize.grade_plan(info, base, _ratios(table), max_needles=maxn)}
    except dat_resize.DatResizeError as e:
        raise DatItemError(str(e)) from e
    made, skipped, project = [], [], rec
    for s in wanted:
        row = plan.get(s)
        if row is None or row["base"]:
            continue
        if row["same_as_base"] or row["too_wide"]:
            skipped.append({"size": s, "reason": "Trùng khổ gốc (chênh dưới 1 chu kỳ)" if row["same_as_base"] else f"Vượt khổ máy ({maxn} kim)"})
            continue
        twin = next((m["size"] for m in made if m["width"] == row["width"]), None)
        if twin:
            skipped.append({"size": s, "reason": f"Trùng khổ size {twin}"})
            continue
        try:
            out, res = dat_resize.resize_bytes(data, piece, row["width"], "center", maxn)
        except dat_resize.DatResizeError as e:
            skipped.append({"size": s, "reason": str(e)})
            continue
        project = add_version(pid, out, f"Size {s} · {res.new_width} kim (gốc {base} {res.old_width})")
        made.append({"size": s, "width": res.new_width, "moved": res.moved,
                     "file": project["data"]["dat"]["versions"][-1]["file"]})
    return {"project": project, "made": made, "skipped": skipped, "status": dat_resize.STATUS_LABEL}


# --------------------------------------------------------------------------- cách dệt, sửa từng mũi (engine.dat_stitch)

def stitch_info(pid: str, version: int, piece: int) -> dict:
    """Lưới mũi của một mảnh, các vùng theo cách dệt và hàng không được sửa. `cells` là base64, mỗi ô 1 byte, hàng trên trước."""
    _item(pid)
    data, _ = dat_file(pid, version)
    try:
        out = dat_stitch.read_piece(data, piece)
    except DatTextError as e:
        raise DatItemError(str(e)) from e
    return {**out, "cells": base64.b64encode(out["cells"].tobytes()).decode("ascii")}


def stitch_edit(pid: str, version: int, piece: int, runs: list[tuple[int, int, int, int]],
                allow_structure_change: bool = False, save: bool = False, sign: rules.Sign | None = None) -> dict:
    """Kiểm bản sửa mũi; `save` thì ghi thành bản mới chỉ chứa mảnh đó. Còn lỗi đỏ hoặc mục Vàng chưa ký thì không ghi gì."""
    rec, _ = _item(pid)
    data, name = dat_file(pid, version)
    try:
        res = dat_stitch.edit_piece(data, piece, runs, dat_check.load_limits(rec.get("gauge") or "12G"),
                                    safe_name(PurePath(name).stem or "ban-ve"), allow_structure_change=allow_structure_change,
                                    write=save, good=good_drawing(pid))
    except DatTextError as e:
        raise DatItemError(str(e)) from e
    out = {"status": dat_stitch.STATUS_LABEL, "changed": res.changed, "code_changes": res.code_changes,
           "pieces_left_out": res.dropped, "warnings": res.warnings, "check": res.check.to_dict(), "project": None}
    if save:
        out["project"] = add_version(pid, res.data, f"Sửa {res.changed} mũi ở mảnh {piece}", _signed(res.check, sign))
    return out
