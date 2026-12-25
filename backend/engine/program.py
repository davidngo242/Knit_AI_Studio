"""The knitting program of a pattern, ``program.json`` (spec A5 23/12): one yarn table for the whole garment and, per
piece and size, what is knitted. Plain dictionaries, so a part this version does not know stays in the file.

==========  =================================================================================
``schema``  version of the format; a higher one is refused, extra keys inside a known one are kept
``rev``     +1 on every save; a save names the ``rev`` it started from
``source``  kind of the pattern and hash of its old data (``pattern.json``)
``design``  the editor data copied as it is (Studio, 3D garment), None for a ``.DAT``
``pins``    gauge, density [wales, courses] / 10 cm, float limit, rule version, machine (None = not chosen), code table
``yarns``   [{id, color, name, code, role, carriers[]}]
``pieces``  [{id, kind, name, count, sizes: {M: entry}}]
``edits``   [{id, piece, size, by, proposal, anchor, step, rev}]: who changed what, from which proposal
``signs``   accepted yellow findings, one per piece and size
``locks``, ``share``, ``open``   names kept: locked parts, external AI, questions of a size change
==========  =================================================================================

An entry has ``form`` ``layers`` (packed layers ``color``, ``stitch``, ``under``; ``yarns`` = yarn id of each colour index) or
``drawing`` (piece of a ``.DAT`` beside the program). ``carriers`` in an entry overrides the yarn table: patterns saved before
the table keep carrier = colour index + 1, so their files do not change. ``params``, ``structures``, ``back`` and ``ends`` hold what
the ``.DAT`` writer cannot write yet; :func:`problems` reports them, nothing is dropped in silence.

``params`` counts knitted rows like the colour layer (row 0 on top, end not included), never lines of the drawing: one more
colour would move every line.
"""

from __future__ import annotations

import copy
import hashlib
import json
import re
import uuid
from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from typing import Any

import numpy as np

from engine import rules
from engine.dat_check import Finding

SCHEMA = 1
ONE_SIZE = "one"        # size key of a pattern without sizes
LAYERS, DRAWING = "layers", "drawing"
GROUND, PATTERN, UNUSED = "ground", "pattern", "unused"
BACKS = {None: "", "float": "", "birdseye": "mắt chim", "ladder": "thang", "bag": "bag đặc"}
CARRIERS = Path(__file__).resolve().parents[2] / "presets" / "yarn_carriers.json"

ID = re.compile(r"^[A-Za-z0-9_-]{1,40}$")
HEX = re.compile(r"^#[0-9a-f]{6}$")
COLUMN = re.compile(r"^[LR](?:[1-9]|1\d|20)$")
PASSES_ON = ("all", "first", "not_first", "transfer")  # or a yarn id
MAX_SIDE = 4000
# Keys this version writes into the .DAT or shows on the sheet. Anything else in these places changes the fabric in a way
# this version does not know, so it is red at export (rule 2 of the design, section 6).
_ENTRY = {"form", "design_hash", "color", "stitch", "under", "yarns", "carriers", "float", "cm", "notes", "params", "structures",
          "back", "ends", "file", "piece", "sha256", "neck_cut"}
_PIECE = {"id", "kind", "name", "count", "sizes"}
_YARN = {"id", "color", "name", "code", "role", "carriers"}
# Parts of the editor data that change no stitch: a renamed or resized view is not a drift
_VIEW = {"garment": {"size", "body", "sex", "name", "sid", "saved"}, "P": {"name", "customer", "origin"}}


class ProgramError(ValueError):
    """The program cannot be read or saved; the message is for the user (Vietnamese)."""


# --------------------------------------------------------------------------- packed layers

def pack(layer) -> dict:
    """A layer as text: rows from the top, ``[repeat, "value*needles,value,..."]``."""
    a = np.asarray(layer, dtype=np.int64)
    if a.ndim != 2 or not a.size or max(a.shape) > MAX_SIDE:
        raise ProgramError("Lớp lưới rỗng, lệch khổ hoặc quá lớn")
    rows: list[list] = []
    last = None
    for r in a:
        if last is not None and np.array_equal(r, last):
            rows[-1][0] += 1
            continue
        cut = np.concatenate(([0], np.flatnonzero(np.diff(r)) + 1, [r.size]))
        rows.append([1, ",".join(f"{r[s]}*{e - s}" if e - s > 1 else str(r[s]) for s, e in zip(cut[:-1], cut[1:]))])
        last = r
    return {"w": int(a.shape[1]), "h": int(a.shape[0]), "rows": rows}


def _runs(text: str) -> list[tuple[int, int]]:
    return [(int(v), int(n or 1)) for v, _, n in (t.partition("*") for t in text.split(","))]


def unpack(packed: dict) -> np.ndarray:
    try:
        w, h, out = int(packed["w"]), int(packed["h"]), []
        if not (0 < w <= MAX_SIDE and 0 < h <= MAX_SIDE):
            raise ValueError
        for repeat, text in packed["rows"]:
            runs = _runs(text)
            if not 0 < repeat <= h or any(n < 1 for _, n in runs) or sum(n for _, n in runs) != w or len(out) + repeat > h:
                raise ValueError
            out += [np.repeat([v for v, _ in runs], [n for _, n in runs])] * repeat
        if len(out) != h:
            raise ValueError
        return np.stack(out).astype(np.int64)
    except (KeyError, TypeError, ValueError, AttributeError) as e:
        raise ProgramError("Lớp lưới trong hồ sơ bị hỏng") from e


def _values(packed: dict) -> Counter:
    """Cells of every value, without building the grid."""
    out: Counter = Counter()
    for repeat, text in packed["rows"]:
        for v, n in _runs(text):
            out[v] += repeat * n
    return out


# --------------------------------------------------------------------------- hashes

def digest(value: Any) -> str:
    text = json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def design_hash(design: dict | None) -> str | None:
    """Hash of what the fabric is computed from; names and the size on screen are left out."""
    if design is None:
        return None
    return digest({k: {a: b for a, b in v.items() if a not in _VIEW[k]} if k in _VIEW and isinstance(v, dict) else v
                   for k, v in design.items()})


# --------------------------------------------------------------------------- read

def _need(ok: bool, message: str) -> None:
    if not ok:
        raise ProgramError(message)


def _unique_ids(items: Any, what: str) -> None:
    _need(isinstance(items, list) and all(isinstance(x, dict) for x in items), f"Hồ sơ hỏng: {what} không phải danh sách")
    ids = [x.get("id") for x in items]
    _need(all(isinstance(i, str) and ID.match(i) for i in ids) and len(set(ids)) == len(ids), f"Hồ sơ hỏng: mã {what} thiếu hoặc trùng")


def validate(program: Any) -> dict:
    """Check the parts this version knows; other parts are left alone."""
    _need(isinstance(program, dict) and isinstance(program.get("schema"), int), "File program.json không phải hồ sơ bài dệt")
    if program["schema"] > SCHEMA:
        raise ProgramError("Hồ sơ này do bản app mới hơn ghi. Cập nhật app trên máy này rồi mở lại")
    _need(isinstance(program.get("rev"), int) and isinstance(program.get("pins"), dict), "Hồ sơ hỏng: thiếu số lần sửa hoặc cỡ kim")
    for key, what in (("yarns", "sợi"), ("pieces", "mảnh"), ("edits", "chỗ sửa")):
        _unique_ids(program.get(key), what)
    _need(all(isinstance(program.get(k, []), list) for k in ("locks", "open", "signs")), "Hồ sơ hỏng: locks, open, signs phải là danh sách")
    yarn_ids = {y["id"] for y in program["yarns"]}
    for y in program["yarns"]:
        c = y.get("carriers")
        _need(isinstance(y.get("color"), str) and bool(HEX.match(y["color"])), f"Sợi {y['id']}: màu phải dạng #rrggbb")
        _need(isinstance(c, list) and all(type(v) is int and 1 <= v <= 127 for v in c), f"Sợi {y['id']}: cò phải là số từ 1 tới 127")
    for p in program["pieces"]:
        _need(isinstance(p.get("sizes"), dict) and bool(p["sizes"]), f"Mảnh {p['id']} chưa có size nào")
        for size, e in p["sizes"].items():
            _need(isinstance(e, dict), f"Mảnh {p['id']}, size {size}: dữ liệu hỏng")
            if e.get("form") == LAYERS:
                _validate_layers(p["id"], size, e, yarn_ids)
    return program


def _validate_layers(piece: str, size: str, e: dict, yarn_ids: set[str]) -> None:
    where = f"Mảnh {piece}, size {size}"
    shapes = [(e[k].get("w"), e[k].get("h")) for k in ("color", "stitch", "under") if isinstance(e.get(k), dict)]
    _need(isinstance(e.get("color"), dict) and isinstance(e.get("stitch"), dict) and len(set(shapes)) == 1, f"{where}: các lớp lưới thiếu hoặc lệch khổ")
    ys, own = e.get("yarns"), e.get("carriers")
    _need(isinstance(ys, list) and bool(ys) and set(ys) <= yarn_ids and len(set(ys)) == len(ys), f"{where}: mã sợi thiếu, trùng hoặc không có trong bảng sợi")
    _need(own is None or (isinstance(own, list) and len(own) == len(ys) and all(type(v) is int and 1 <= v <= 127 for v in own)), f"{where}: số cò riêng không khớp số sợi")
    params = e.get("params") or []
    _need(isinstance(params, list) and all(isinstance(x, dict) for x in params), f"{where}: cột lệnh phải là danh sách")


def validate_params(params: Sequence[dict], rows: int, yarn_ids: set[str]) -> list[dict]:
    """Command columns that are set now. Those already in a file are kept as they are, also if a newer app wrote them."""
    for x in params:
        col, span = x.get("col"), x.get("rows")
        _need(isinstance(col, str) and bool(COLUMN.match(col)) and col != "R3", f"Cột lệnh {col} không ghi được (R3 lấy từ bảng sợi)")
        _need(isinstance(span, list | tuple) and len(span) == 2 and all(type(v) is int for v in span) and 0 <= span[0] < span[1] <= rows, f"Khoảng hàng của cột lệnh {col} nằm ngoài mảnh")
        _need(x.get("on") in PASSES_ON or x.get("on") in yarn_ids, f"Cột lệnh {col} không ghi áp cho lượt nào")
        _need(type(x.get("value")) is int and 0 <= x["value"] <= 255, f"Giá trị cột lệnh {col} phải từ 0 tới 255")
    return [{**x, "rows": list(x["rows"])} for x in params]


# --------------------------------------------------------------------------- yarn table

@cache
def table_carriers() -> tuple[int, ...]:
    """Carriers for colours, ground first; the reserved ones are never given out."""
    return tuple(json.loads(CARRIERS.read_text(encoding="utf-8"))["colors"]["value"])


def _same_yarn(y: dict, color: str, code: str) -> bool:
    return y["color"] == color and (not code or not y.get("code") or y["code"] == code)


def _yarn_for(yarns: list[dict], color: str, name: str, code: str, wanted: str | None, taken: Iterable[str]) -> str:
    """Yarn of the table for one colour of a piece. Two colour indexes of a piece never share a yarn."""
    free = [y for y in yarns if y["id"] not in taken]
    y = next((y for y in free if y["id"] == wanted), None) if wanted else next((y for y in free if _same_yarn(y, color, code)), None)
    if y is None:
        _need(wanted is None, f"Không có sợi {wanted} trong bảng sợi, hoặc một mảnh dùng sợi đó hai lần")
        n = max((int(y["id"][1:]) for y in yarns if re.fullmatch(r"y\d+", y["id"])), default=0) + 1
        y = {"id": f"y{n}", "color": color, "name": name, "code": code, "role": UNUSED, "carriers": []}
        yarns.append(y)
    y["color"], y["name"], y["code"] = color, name or y.get("name", ""), code or y.get("code", "")
    return y["id"]


def _entries(program: dict) -> list[tuple[dict, str, dict]]:
    return [(p, s, e) for p in program["pieces"] for s, e in p["sizes"].items()]


def assign_carriers(program: dict, ground: str | None = None) -> None:
    """Roles and carriers of the yarn table. A yarn keeps the carrier it has; one that is no longer knitted gives it back.
    More yarns in one size than carriers: the rest stays without one, which is red at export."""
    cells: Counter = Counter()
    for _, _, e in _entries(program):
        if e.get("form") == LAYERS:
            for v, n in _values(e["color"]).items():
                if v >= 0:
                    cells[e["yarns"][v]] += n
    yarns = program["yarns"]
    used = [y for y in yarns if cells[y["id"]]]
    first = next((y for y in used if ground and y["color"] == ground), None) or next((y for y in used if y.get("role") == GROUND), None)
    if first is None and used:
        first = max(used, key=lambda y: cells[y["id"]])
    for y in yarns:
        if y.get("role") in (None, GROUND, PATTERN, UNUSED):  # waste and separation yarns are set by hand
            y["role"] = GROUND if y is first else PATTERN if y in used else UNUSED
            if y["role"] == UNUSED:
                y["carriers"] = []
    _give_carriers(used, _knitted_sizes(program), first if ground else None)


def _knitted_sizes(program: dict) -> dict[str, Counter]:
    """Stitches of every yarn, by size. One size is one garment on the machine: only its yarns need carriers of their own."""
    out: dict[str, Counter] = {}
    for _, size, e in _entries(program):
        if e.get("form") == LAYERS:
            cells = out.setdefault(size, Counter())
            for v, n in _values(e["color"]).items():
                if v >= 0:
                    cells[e["yarns"][v]] += n
    return out


def _give_carriers(used: list[dict], sizes: dict[str, Counter], first: dict | None) -> None:
    """Carriers for the yarns that have none. A yarn has one carrier in every size; two yarns that never meet in a size may
    share one, so a colour that only an older size still uses does not block the new one or push the ground off its carrier."""
    ground = {max(cells, key=lambda i: (first is not None and i == first["id"], cells[i])) for cells in sizes.values() if cells}
    beside = {y["id"]: {i for cells in sizes.values() if cells[y["id"]] for i in cells} - {y["id"]} for y in used}
    held = lambda y: {c for o in used if o["id"] in beside[y["id"]] for c in o["carriers"]}  # noqa: E731
    rank = lambda y: (y["id"] not in ground, -sum(1 for cells in sizes.values() if cells[y["id"]]))  # noqa: E731
    table = table_carriers()
    for y in sorted(used, key=rank, reverse=True):  # two yarns that shared a carrier now meet in one size: the lesser one moves
        if len(y["carriers"]) == 1 and y["carriers"][0] in table and y["carriers"][0] in held(y):
            y["carriers"] = []
    for y in sorted(used, key=rank):
        if not y["carriers"]:
            y["carriers"] = [c for c in table if c not in held(y)][:1]


def use_table(program: dict) -> None:
    """Let every piece follow the yarn table (an old pattern keeps its own carriers until the user asks for this)."""
    for _, _, e in _entries(program):
        e.pop("carriers", None)


# --------------------------------------------------------------------------- save

def empty(kind: str) -> dict:
    return {"schema": SCHEMA, "rev": 0, "source": {"kind": kind, "hash": None}, "design": None, "pins": {"machine": None, "codes": "knitpaint"},
            "yarns": [], "pieces": [], "edits": [], "signs": [], "locks": [], "share": {"external_ai": None}, "open": []}


def layer_entry(program: dict, p: dict, design: str | None) -> dict:
    """Entry of one piece from grids; its colours enter the yarn table. ``p``: grid, stitches, base_stitches, palette, color_names,
    yarn_codes, yarn_ids, back, float_limit, cm, notes, params (all but grid, palette optional)."""
    color = np.asarray(p["grid"], dtype=np.int64)
    stitch = np.where(color < 0, 0, 1) if p.get("stitches") is None else np.asarray(p["stitches"], dtype=np.int64)
    under = stitch if p.get("base_stitches") is None else np.asarray(p["base_stitches"], dtype=np.int64)
    palette = [c.lower() for c in p["palette"]]
    _need(color.ndim == 2 and color.shape == stitch.shape == under.shape, "Các lớp lưới của mảnh lệch khổ")
    _need(color.min() >= -1 and color.max() < len(palette) and min(stitch.min(), under.min()) >= 0 and max(stitch.max(), under.max()) <= 255, "Lưới có mã ngoài bảng màu hoặc ngoài bảng mã mũi")
    _need(bool((color >= 0).any()), "Lưới không có mũi nào trong hình mảnh")
    ids: list[str] = []
    at = lambda key, i: (p.get(key) or [])[i:i + 1]  # noqa: E731
    for i, c in enumerate(palette):
        _need(bool(HEX.match(c)), f"Màu không hợp lệ: {c}")
        ids.append(_yarn_for(program["yarns"], c, "".join(at("color_names", i)), "".join(at("yarn_codes", i)), next(iter(at("yarn_ids", i)), None), ids))
    out = {"form": LAYERS, "design_hash": p.get("design_hash") or design, "color": pack(color), "stitch": pack(stitch), "yarns": ids,
           "float": p.get("float_limit"), "cm": p.get("cm"), "notes": list(p.get("notes") or []), "back": p.get("back")}
    if p.get("neck_cut"):
        out["neck_cut"] = [dict(x) for x in p["neck_cut"]]
    if not np.array_equal(under, stitch):
        out["under"] = pack(under)
    return out


def merge(old: dict | None, kind: str, *, pins: dict, pieces: Sequence[dict], design: dict | None = None, ground: str | None = None,
          carriers: str | None = None, edits: Sequence[dict] = (), drop: Iterable[str] = ()) -> dict:
    """The next revision: ``old`` with the pieces that were sent. Everything else in ``old`` stays, known or not.

    ``design`` None keeps the design of ``old``. ``carriers``: ``table`` follows the yarn table, ``old`` keeps colour index + 1, None keeps
    what the program does (``old`` for a program that is new, so a pattern saved before exports the same bytes)."""
    out = copy.deepcopy(old) if old else empty(kind)
    out["rev"] += 1
    if design is not None:
        out["design"] = design
    out["pins"].update({k: v for k, v in pins.items() if v is not None}, rules=rules.version())
    now = design_hash(out["design"])
    if carriers is None:
        carriers = "table" if old and not any(e.get("carriers") for _, _, e in _entries(old)) else "old"
    gone = set(drop)
    out["pieces"] = [p for p in out["pieces"] if p["id"] not in gone]
    out["signs"] = [s for s in out.get("signs", []) if s.get("piece") not in gone]
    for p in pieces:
        piece = next((x for x in out["pieces"] if x["id"] == p["id"]), None)
        if piece is None:
            piece = {"id": p["id"], "sizes": {}}
            out["pieces"].append(piece)
        piece.update(kind=p["kind"], name=p["name"], count=p.get("count", 1))
        entry = piece["sizes"].setdefault(p.get("size") or ONE_SIZE, {"params": [], "structures": [], "ends": None})
        if "drawing" in p:
            entry.update(form=DRAWING, **p["drawing"])
            continue
        entry.pop("under", None)
        entry.pop("neck_cut", None)
        entry.update(layer_entry(out, p, now))
        if p.get("params") is not None:
            entry["params"] = validate_params(p["params"], entry["color"]["h"], {y["id"] for y in out["yarns"]})
        if carriers == "old":
            entry["carriers"] = list(range(1, len(entry["yarns"]) + 1))
    if carriers == "table":
        use_table(out)
    assign_carriers(out, ground.lower() if ground else None)
    known = {p["id"] for p in out["pieces"]}
    for e in edits:
        _need(e.get("piece") in known, f"Chỗ sửa trỏ tới mảnh không có: {e.get('piece')}")
        out["edits"].append({"by": "user", "proposal": None, "anchor": None, "size": None, **e, "id": e.get("id") or f"e{uuid.uuid4().hex[:8]}", "rev": out["rev"]})
    return validate(out)


# --------------------------------------------------------------------------- export

def entry_of(program: dict, piece: str, size: str) -> tuple[dict, dict]:
    p = next((p for p in program["pieces"] if p["id"] == piece), None)
    if p is None or size not in p["sizes"]:
        raise ProgramError(f"Hồ sơ không có mảnh {piece}, size {size}")
    return p, p["sizes"][size]


@dataclass
class LayerPiece:
    colors: np.ndarray
    stitches: np.ndarray
    under: np.ndarray
    yarns: list[dict]     # yarn of each colour index
    carriers: list[int]   # R3 of each colour index, 0 = none


def carriers_of(program: dict, entry: dict) -> list[int]:
    """R3 of each colour index, 0 = no carrier. Empty for a drawing."""
    table = {y["id"]: y for y in program["yarns"]}
    return list(entry.get("carriers") or [next(iter(table[i]["carriers"]), 0) for i in entry.get("yarns") or []])


def layers_of(program: dict, entry: dict) -> LayerPiece:
    table = {y["id"]: y for y in program["yarns"]}
    yarns = [table[i] for i in entry["yarns"]]
    stitch = unpack(entry["stitch"])
    return LayerPiece(unpack(entry["color"]), stitch, unpack(entry["under"]) if entry.get("under") else stitch, yarns,
                      carriers_of(program, entry))


def _finding(rule: str, message: str) -> Finding:
    level = rules.level(rule)
    return Finding(level, rule, message, None, rules.finding_key(rule, message) if level == rules.WARNING else "")


def _more(d: dict, known: set[str]) -> list[str]:
    return sorted(k for k, v in d.items() if k not in known and v not in (None, [], {}, ""))


def problems(program: dict, piece: str, size: str) -> list[Finding]:
    """What the drawing would leave out or get wrong, found in the program itself. The writer has its own checks."""
    p, e = entry_of(program, piece, size)
    out: list[Finding] = []
    missing = lambda what: out.append(_finding("not_written", f"{what} chưa ghi được vào file .DAT, bản app này không xuất được mảnh này"))  # noqa: E731
    if e.get("form") not in (LAYERS, DRAWING):
        missing(f"Dạng mảnh “{e.get('form')}”")
        return out
    if program["pins"].get("codes") != "knitpaint":
        missing(f"Bảng mã “{program['pins'].get('codes')}”")
    if e.get("params"):
        missing(f"Cột lệnh máy ({', '.join(dict.fromkeys(x['col'] if 'col' in x else '?' for x in e['params']))})")
    if e.get("structures"):
        missing(f"{len(e['structures'])} chỗ vặn thừng hoặc cấu trúc")
    if e.get("ends"):
        missing("Mép đầu, sợi thải, hàng kết thúc")
    strange = _more(e, _ENTRY) + _more(p, _PIECE)
    if e["form"] == LAYERS:
        lp_yarns = [y for y in program["yarns"] if y["id"] in e["yarns"]]
        strange += [k for y in lp_yarns for k in _more(y, _YARN)]
        out += _yarn_problems(program, e)
        back = e.get("back")
        if not isinstance(back, str | None) or back not in BACKS:
            missing("Kiểu mặt sau bản này chưa biết")
        elif BACKS[back]:
            out.append(_finding("back_not_drawn", f"Mặt sau {BACKS[back]} chưa vẽ trong file .DAT, thợ phải dựng trong KnitPaint"))
        if cut := e.get("neck_cut"):
            names = ", ".join(f"“{x['name']}”" for x in cut)
            out.append(_finding("neck_cut", f"Đường cổ cắt vào hình {names}, mất {sum(x['stitches'] for x in cut)} mũi"))
        if program.get("design") is not None and e.get("design_hash") != design_hash(program["design"]):
            out.append(_finding("design_drift", f"Thiết kế đã đổi sau khi tính mảnh này (bản {str(e.get('design_hash'))[:6]}): tính lại, hoặc ký để xuất bản dệt đang lưu"))
    if strange:
        missing(f"Phần do bản app mới hơn ghi ({', '.join(dict.fromkeys(strange))})")
    asks = [q for q in program.get("open", []) if not isinstance(q, dict) or (q.get("piece") in (None, piece) and q.get("size") in (None, size))]
    if asks:
        out.append(_finding("open_question", f"Còn {len(asks)} câu hỏi khi đổi size chưa trả lời"))
    return out


def _yarn_problems(program: dict, e: dict) -> list[Finding]:
    table = {y["id"]: y for y in program["yarns"]}
    seen: dict[int, str] = {}
    out = []
    for i in sorted(v for v in _values(e["color"]) if v >= 0):
        y = table[e["yarns"][i]]
        name = f"Sợi {y.get('name') or y['color']}"
        cs = [e["carriers"][i]] if e.get("carriers") else y["carriers"]
        if len(cs) > 1:
            out.append(_finding("not_written", f"{name} dùng {len(cs)} cò ({', '.join(map(str, cs))}): chia cò chưa ghi được vào file .DAT"))
        elif not cs:
            out.append(_finding("yarn_carrier", f"{name} chưa có cò: bảng sợi chỉ có {len(table_carriers())} cò cho màu ({', '.join(map(str, table_carriers()))}). Giảm màu hoặc tự đặt cò"))
        elif cs[0] in seen:
            out.append(_finding("yarn_carrier", f"{name} và {seen[cs[0]].lower()} cùng cò {cs[0]}"))
        else:
            seen[cs[0]] = name
    return out


# --------------------------------------------------------------------------- signatures, sharing

def sign_for(program: dict, piece: str, size: str) -> rules.Sign | None:
    """The stored signature. It counts only for findings that still have the same key."""
    s = next((s for s in program.get("signs", []) if s.get("piece") == piece and s.get("size") == size), None)
    return s and rules.Sign(s.get("name", ""), s.get("reason", ""), frozenset(i.get("key") for i in s.get("items", [])))


def put_sign(program: dict, piece: str, size: str, sign: rules.Sign, findings: Iterable[Finding], at: float) -> None:
    """Store who accepted the yellow findings of a piece. Not a new revision: no stitch changes."""
    keep = [s for s in program.get("signs", []) if (s.get("piece"), s.get("size")) != (piece, size)]
    program["signs"] = [*keep, {"piece": piece, "size": size, "name": sign.name.strip(), "reason": sign.reason.strip(), "at": at, "rev": program["rev"],
                                "items": [{"key": f.key, "check": f.check, "message": f.message} for f in findings]}]


def external_ai_allowed(program: dict, customer: str) -> bool:
    """May an AI outside this machine read the pattern? Not said: no for a customer's pattern and for a ``.DAT``."""
    said = (program.get("share") or {}).get("external_ai")
    return said if isinstance(said, bool) else not customer.strip() and program.get("source", {}).get("kind") != "dat"
