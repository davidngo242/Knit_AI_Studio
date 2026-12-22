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

from engine import dat2png, dat_text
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


def add_version(pid: str, data: bytes, label: str = "") -> dict:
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
    vs.append({"file": rel, "label": label.strip()[:200], "created": time.time(),
               "width": img.width, "height": img.height, "pieces": len(_pieces(img))})
    data_field = {"dat": {**info, "versions": vs}}
    return db.update_project(pid, {"data": data_field, "thumb": _thumb(img)})  # type: ignore[return-value]
