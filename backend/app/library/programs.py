"""Hồ sơ bài dệt của một mẫu trong thư viện: đọc, đổi từ mẫu cũ, lưu (spec A5 23/12). Khuôn và luật ở engine/program.py.

Mẫu Studio (app) và Áo 3D (garment) do trình duyệt tính lưới rồi gửi lên. Mẫu .DAT (dat) và lưới thô (grid) đổi ngay ở đây.
Mở chỉ đọc; chỉ lưu mới ghi program.json, và không bao giờ sửa pattern.json.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from engine import dat_split
from engine import program as pg
from engine.dat_io import read_dat
from engine.piece_kinds import BODY, COLLAR, OTHER, PLACKET, SLEEVE
from engine.program import ProgramError

from app import db
from app.config import load_machines
from app.library import dat_items


_KIND = {BODY: "body", SLEEVE: "sleeve", COLLAR: "collar", PLACKET: "placket", OTHER: "free"}


class StaleProgram(ValueError):
    """Bản đang mở không phải bản mới nhất."""


def _pattern(pid: str) -> tuple[dict, Path]:
    rec, folder = db.get_project(pid), db.project_folder(pid)
    if rec is None or folder is None:
        raise KeyError(pid)
    return rec, folder


def _read(folder: Path) -> dict | None:
    try:
        program = db.read_program(folder)
    except (ValueError, OSError) as e:
        raise ProgramError("Không đọc được program.json của mẫu này. File được giữ nguyên, app không ghi đè") from e
    return None if program is None else pg.validate(program)


def _preset_pins(gauge: str) -> dict:
    p = load_machines().get(gauge)
    if p is None:
        return {"gauge": gauge}
    d = p.density_per_10cm
    return {"gauge": gauge, "density": [d.wales, d.courses], "float": p.float_max_stitches.value, "pending": d.pending_workshop}


def _dat_pieces(rec: dict, version: int) -> list[dict]:
    """Mỗi mảnh của bản vẽ là một mảnh trong hồ sơ, dạng `drawing`: file .DAT vẫn là gốc."""
    data, _ = dat_items.dat_file(rec["id"], version)
    info = rec["data"]["dat"]
    file = info["versions"][version - 1]["file"] if version else info["source"]
    sha = hashlib.sha256(data).hexdigest()
    return [{"id": f"{f'v{version}' if version else ''}m{p.piece.index:02d}", "kind": _KIND[p.kind.kind], "name": f"{p.label} {p.code}", "count": 1,
             "drawing": {"file": file, "piece": p.piece.index, "sha256": sha}}
            for p in dat_split.plan_split(read_dat(data)).parts if p.kind]


def _own_pieces(rec: dict, version: int = 0) -> list[dict]:
    """Mảnh của mẫu .DAT hoặc lưới thô, đọc từ dữ liệu cũ. Rỗng: mẫu này do trình duyệt tính lưới."""
    if rec.get("kind") == dat_items.KIND:
        return _dat_pieces(rec, version)
    if rec.get("kind") == "grid":
        return [{"id": "p1", "kind": "free", "name": rec["name"], "grid": rec["data"]["grid"], "palette": rec["data"]["palette"]}]
    return []


def load(pid: str) -> tuple[dict, dict | None, bool]:
    """Bản ghi mẫu, hồ sơ, và hồ sơ đã nằm trên đĩa chưa. Chỉ đọc."""
    rec, folder = _pattern(pid)
    program = _read(folder)
    if program is not None:
        return rec, program, True
    pieces = _own_pieces(rec)
    if not pieces:
        return rec, None, False
    program = pg.merge(None, rec["kind"], pins=_preset_pins(rec["gauge"]), pieces=pieces, design=_design(rec))
    program["rev"] = 0  # chưa lưu lần nào
    return rec, program, False


def _design(rec: dict) -> dict | None:
    """Dữ liệu cũ chép nguyên; bản vẽ .DAT không có thiết kế."""
    return None if rec.get("kind") == dat_items.KIND else rec["data"]


def view(pid: str) -> dict:
    rec, program, saved = load(pid)
    now = pg.digest(rec["data"])
    return {
        "kind": rec.get("kind") or "app", "saved": saved, "program": program,
        # app cũ đã ghi vào pattern.json sau lần lưu hồ sơ: người dùng chọn lấy bản nào
        "pattern_changed": bool(saved and program["source"].get("hash") != now),
        "pattern_hash": now,  # để biết pattern.json có bị ghi ở nơi khác từ lúc mở không, kể cả khi chưa có hồ sơ
        "external_ai": bool(program) and pg.external_ai_allowed(program, rec.get("customer") or ""),
    }


def external_ai_ok(pid: str | None, customer: str | None) -> bool:
    """Câu gõ và tên màu của mẫu đang mở có được gửi ra AI ngoài máy không, theo ``program.external_ai_allowed``.

    ``customer``: tên khách đang ghi trên màn hình, có thể chưa lưu. Không rõ mẫu của ai hay không đọc được hồ sơ thì không."""
    if customer is None:
        return False
    if not pid:
        return pg.external_ai_allowed({}, customer)
    try:
        rec, folder = _pattern(pid)
        program = _read(folder)
    except (KeyError, ProgramError):
        return False
    program = program or {"source": {"kind": rec.get("kind") or "app"}}
    return pg.external_ai_allowed(program, (rec.get("customer") or "") + customer)


def next_program(rec: dict, old: dict | None, *, version: int = 0, **change) -> dict:
    """Hồ sơ sau lần lưu này, tính trong bộ nhớ, chưa ghi gì. `rec`: bản ghi mẫu sẽ nằm cạnh hồ sơ."""
    kind = rec.get("kind") or "app"
    if kind == dat_items.KIND and change.get("pieces"):
        raise ProgramError("Mảnh của mẫu .DAT lấy từ bản vẽ, không gửi lưới lên")
    if kind == dat_items.KIND or not (old or change.get("pieces")):
        change["pieces"] = _own_pieces(rec, version)
    if not old:
        if not change["pieces"]:
            raise ProgramError("Hồ sơ mới cần ít nhất một mảnh")
        if change.get("design") is None:
            change["design"] = _design(rec)
    change["pins"] = {**({} if old else _preset_pins(rec["gauge"])), **(change.get("pins") or {})}
    program = pg.merge(old, kind, **change)
    program["source"] = {**program["source"], "kind": kind, "hash": pg.digest(rec["data"])}
    return program


def _log_save(folder: Path, program: dict, pieces: list[str]) -> None:
    db.append_log(folder, {"event": "save", "rev": program["rev"], "pieces": pieces})


def _with_record(rec: dict, record: dict, change: dict) -> dict:
    """Bản ghi mẫu sau khi áp phần `record`; thiết kế của hồ sơ lấy từ dữ liệu mới nếu không gửi riêng."""
    out = {**rec, **{k: v for k, v in record.items() if k in db.UPDATABLE}}
    if "data" in record and change.get("design") is None:
        change["design"] = _design(out)
    return out


def save(pid: str, base_rev: int, *, version: int = 0, record: dict | None = None, pattern_hash: str | None = None, **change) -> dict:
    """Ghi lần sửa kế tiếp. `base_rev`: số lần sửa của bản đang mở (0 = chưa có hồ sơ). `record`: ghi luôn pattern.json trong cùng một
    lượt, để không có lúc nào chỉ một trong hai file là bản mới. `pattern_hash`: dấu của pattern.json lúc mở."""
    with db.program_lock():
        rec, folder = _pattern(pid)
        old = _read(folder)
        if base_rev != (old["rev"] if old else 0) or (pattern_hash and pattern_hash != pg.digest(rec["data"])):
            raise StaleProgram("Hồ sơ đã được lưu ở nơi khác sau khi mở. Mở lại mẫu rồi sửa tiếp")
        if record:
            rec = _with_record(rec, record, change)
        program = next_program(rec, old, version=version, **change)
        if record and db.update_project(pid, record) is None:
            raise KeyError(pid)
        db.write_program(folder, program)
        _log_save(folder, program, [p["id"] for p in change.get("pieces") or _own_pieces(rec, version)])
    return view(pid)


def create(record: dict, **change) -> dict:
    """Mẫu mới kèm hồ sơ: lưới sai khuôn thì không tạo gì. Trả thêm `id` của mẫu."""
    program = next_program(record, None, **change)
    text = json.dumps(program, ensure_ascii=False, separators=(",", ":"))
    pid = db.create_project(record, {db.PROGRAM_FILE: text.encode()})["id"]
    _log_save(_pattern(pid)[1], program, [p["id"] for p in program["pieces"]])
    return {"id": pid, **view(pid)}


def preview(pid: str | None, record: dict, **change) -> tuple[dict, dict]:
    """Bản ghi và hồ sơ như thể vừa lưu, để kiểm trước. Không ghi gì."""
    if pid is None:
        return record, next_program(record, None, **change)
    rec, folder = _pattern(pid)
    old = _read(folder)
    if old is not None and change.get("design") is None:
        change["design"] = old["design"]
    rec = _with_record(rec, record, change)
    return rec, next_program(rec, old, **change)


def exported(pid: str, files: dict[str, bytes], size: str, signs: list[tuple], at: float) -> None:
    """Ghi nhật ký xuất (mã băm từng .DAT, để kết quả dệt gắn đúng file) và chữ ký vào hồ sơ đã lưu."""
    with db.program_lock():
        rec, folder = _pattern(pid)
        program = _read(folder)
        if program is not None and signs:
            for piece, sign, findings in signs:
                pg.put_sign(program, piece, size, sign, findings, at)
            db.write_program(folder, program)
        db.append_log(folder, {
            "event": "export", "rev": program["rev"] if program else 0, "size": size,
            "files": {n: hashlib.sha256(b).hexdigest() for n, b in files.items() if n.upper().endswith(".DAT")},
            "signs": [{"piece": p, "name": s.name.strip(), "reason": s.reason.strip()} for p, s, _ in signs],
        })


def read_log(pid: str) -> list[dict]:
    _, folder = _pattern(pid)
    try:
        lines = (folder / db.LOG_FILE).read_text(encoding="utf-8").splitlines()
    except FileNotFoundError:
        return []
    return [json.loads(x) for x in lines if x.strip()]


def knitted(pid: str, sha: str, result: dict) -> list[dict]:
    """Ghi kết quả dệt của một file `.DAT` đã xuất từ mẫu này. Nhật ký chỉ thêm dòng; ghi nhầm thì ghi dòng mới, dòng sau thay dòng trước."""
    with db.program_lock():
        _, folder = _pattern(pid)
        made = next((e for e in reversed(read_log(pid)) if e.get("event") == "export" and sha in e["files"].values()), None)
        if made is None:
            raise ProgramError("File này chưa từng xuất từ mẫu đang chọn")
        name = ", ".join(n.rsplit("/", 1)[-1] for n, h in made["files"].items() if h == sha)  # hai mảnh giống hệt nhau thì cùng một mã băm
        db.append_log(folder, {"event": "knit", "rev": made["rev"], "size": made["size"], "file": name, "sha256": sha, **result})
        return read_log(pid)
