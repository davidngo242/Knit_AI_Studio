"""Kho họa tiết (motif_blocks, SPEC-BONAO-01 mục 2.1): khối hoa văn có tên, từ gọi và nhãn tin cậy.

Nguồn khối:
  seed   khối KnitAI dựng sẵn trong code (không lưu file): 6 họa tiết engine đã vẽ được
         (chỉ có tên và từ gọi, ``motif``) và vài khối lưới nhỏ (ngôi sao, cây thông, zigzag...)
  dat    cắt từ ``.DAT`` cũ của xưởng (``engine.motif_blocks``). Vào kho ở trạng thái **chưa đặt tên**
         và không tìm được cho tới khi có người đặt tên: đó là bước người kiểm, để logo và chữ của
         khách không lọt vào kho (c19)
  image  ảnh tải lên chuyển thành lưới mũi; luôn gắn nhãn "chưa dệt thử"

Lưu trữ (local-first): ``<thư mục thư viện>/.context/motif_blocks/<id>.json``, đồng bộ cùng kho
mẫu; xóa là chuyển vào ``.trash/``. Chỉ mục tìm kiếm dựng trong bộ nhớ trên lõi chung ``app.search``
(BM25 + vector + xếp hạng lại), cộng khớp từ gọi có lỗi gõ; dựng lại khi thư mục đổi.

CLI::

    python -m app.library.motifs import-dat FILE_OR_FOLDER [...] [--gauge 12G] [--da-det-dat]
    python -m app.library.motifs list [--chua-dat-ten]
    python -m app.library.motifs name ID "tuần lộc" [--alias "con hươu" ...]
    python -m app.library.motifs search "con tuan loc"
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import re
import shutil
import sys
import threading
import time
import uuid
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

from app.db import library_dir
from app.search import Doc, HybridIndex, SearchConfig
from app.search.embed import NgramEmbedder, load_embedder
from app.search.text import fold_words as fold
from app.search.text import folded_tokens, index_terms, phrase_score
from engine import motif_blocks as mb

# Nhãn tin cậy (SPEC-BONAO-01 mục 2.3), từ cao xuống thấp; kết quả lấy nhãn thấp nhất đã dùng
LABELS: dict[str, str] = {
    "verified_workshop": "Đã dệt đạt ở xưởng",
    "knitpaint_package": "Mẫu KnitPaint đã đối chiếu",
    "pending_workshop": "Từ .DAT của xưởng, chưa xác nhận đã dệt đạt",
    "synthetic_draft": "Khối KnitAI tự dựng, đã kiểm sợi dài mặt sau, chưa dệt thử",
    "external_unverified": "Từ ảnh tải lên, chưa dệt thử",
}
LABEL_RANK = {k: i for i, k in enumerate(LABELS)}

# Nhóm từ đồng nghĩa: đặt tên khối bằng một từ trong nhóm thì cả nhóm thành từ gọi của khối
CONCEPTS: list[list[str]] = [
    ["tuần lộc", "con tuần lộc", "hươu", "con hươu", "nai", "con nai", "hươu sao", "reindeer", "deer"],
    ["cây thông", "thông noel", "cây noel", "cây giáng sinh", "christmas tree", "pine tree", "tree"],
    ["ngôi sao", "hình sao", "star"],
    ["người tuyết", "snowman"],
    ["zigzag", "ziczac", "ziczắc", "dích dắc", "răng cưa", "chevron"],
    ["chữ thập", "dấu cộng", "hình chữ thập", "cross", "plus"],
    ["chấm bi", "chấm tròn", "polka dot", "polka"],
    ["mèo", "con mèo", "cat"], ["con chó", "cún", "dog"], ["chim", "con chim", "bird"],
    ["rồng", "con rồng", "dragon"], ["lá cây", "chiếc lá", "leaf"],
    ["vặn thừng", "thừng", "cable"], ["kẻ sọc dọc", "sọc dọc", "vertical stripe"],
]

ENGINE_SEEDS: list[tuple[str, str, list[str]]] = [  # (motif engine, tên, từ gọi)
    ("snow", "bông tuyết", ["hoa tuyết", "tuyết", "snowflake", "snow", "bông tuyết noel"]),
    ("diamond", "họa tiết thoi", ["quả trám", "kim cương", "argyle", "hình thoi", "diamond"]),
    ("stripe", "sọc ngang", ["kẻ ngang", "sọc", "kẻ sọc", "stripe", "stripes"]),
    ("check", "caro", ["ca rô", "kẻ ô", "ô vuông", "kẻ caro", "check", "plaid", "tartan"]),
    ("heart", "trái tim", ["hình tim", "heart"]),
    ("flower", "hoa nhí", ["bông hoa", "hoa nhỏ", "flower", "floral"]),
]

GRID_SEEDS: list[tuple[str, str, list[str], str]] = [  # (id, tên, từ gọi, lưới: . nền, # sợi 1; hình lớn có sẵn mũi đỡ sợi)
    ("seed-ngoi-sao", "ngôi sao", [], """
        .................
        ...#....#..#...#.
        .#...#..#....#...
        ....#...#..#....#
        ..#....###....#..
        #...#..###..#....
        ..#....###....#..
        ..####.###.####..
        #..###.###.###...
        ....####.####...#
        .#...###.###..#..
        ...#..##.##....#.
        ..#...##.##....#.
        #....###.###.#...
        ..#..###.###...#.
        .#...###.###..#..
        ...#.##...##....#
        .#...#..#..#..#..
        ................."""),
    ("seed-cay-thong", "cây thông", [], """
        ...............
        ....#..#..#...#
        ..#....#....#..
        .#....###..#...
        ...#..###....#.
        ..#..##.##..#..
        #....##.##....#
        ..#..##.##..#..
        #....##.##....#
        ..#..##.##..#..
        ....##.#.##...#
        ....###.###...#
        .#.####.####...
        #....##.##....#
        ....###.###...#
        .#.##.###.##...
        ...####.####..#
        ..###.###.###..
        .#....###....#.
        .#....###..#...
        ...#..###....#.
        ..............."""),
    ("seed-ngoi-sao-nho", "ngôi sao nhỏ", [], """
        ...#...
        ..###..
        #######
        .#####.
        ..###..
        .##.##.
        .#...#.
        ......."""),
    ("seed-cay-thong-nho", "cây thông nhỏ", [], """
        ...#...
        ..###..
        .#####.
        ...#...
        ..###..
        .#####.
        #######
        ...#...
        ......."""),
    ("seed-zigzag", "zigzag", [], """
        #.....
        .#...#
        ..#.#.
        ...#.."""),
    ("seed-chu-thap", "chữ thập", [], """
        .....
        ..#..
        .###.
        ..#..
        ....."""),
    ("seed-cham-bi", "chấm bi", [], """
        ....
        .##.
        .##.
        ...."""),
]
SEED_COLORS = ["#efe6d2", "#b3362f"]

_lock = threading.Lock()
_index_cache: tuple[tuple, "MotifIndex", dict[str, dict]] | None = None


def kho_dir() -> Path:
    return library_dir() / ".context" / "motif_blocks"


def expand_aliases(name: str, aliases: list[str]) -> list[str]:
    """Tên + từ gọi + cả nhóm đồng nghĩa của chúng (``CONCEPTS``), không trùng (so bỏ dấu)."""
    out: list[str] = []
    seen: set[str] = set()
    for a in [name, *aliases]:
        a = (a or "").strip()
        if not a:
            continue
        group = next((g for g in CONCEPTS if fold(a) in {fold(x) for x in g}), [a])
        for x in ([a] + group if group[0] != a else group):
            if fold(x) and fold(x) not in seen:
                seen.add(fold(x))
                out.append(x)
    return out


def _parse_art(art: str) -> list[list[int]]:
    rows = [r.strip() for r in art.strip().splitlines() if r.strip()]
    return [[1 if ch == "#" else 0 for ch in r] for r in rows]


def _float_both(cells) -> dict:
    a = np.asarray(cells)
    return {g: mb.float_report(a, mb.float_limit(g)).to_dict() for g in ("7G", "12G")}


def _seeds() -> list[dict]:
    out = []
    for motif, name, aliases in ENGINE_SEEDS:
        out.append({"id": f"seed-{motif}", "name": name, "aliases": aliases, "motif": motif, "cells": None,
                    "colors": [], "width": 0, "height": 0, "label": "synthetic_draft", "status": "named",
                    "source": {"kind": "seed"}, "float": {}, "tags": ["engine"]})
    for bid, name, aliases, art in GRID_SEEDS:
        cells = _parse_art(art)
        out.append({"id": bid, "name": name, "aliases": aliases, "motif": None, "cells": cells,
                    "colors": list(SEED_COLORS), "width": len(cells[0]), "height": len(cells),
                    "label": "synthetic_draft", "status": "named", "source": {"kind": "seed"},
                    "float": _float_both(cells), "tags": []})
    return out


def _soften(cells: np.ndarray, colors: list[str]) -> np.ndarray:
    """Chỉ cho ảnh nhỏ: mũi đứng riêng giữa một mảng cùng màu (mũi đỡ sợi) vẽ nhạt đi để thấy rõ dáng hình.

    Lưới dệt không đổi. Trả về bản sao của ``cells``, thêm màu pha vào cuối ``colors``.
    """
    a = np.array(cells, dtype=np.int16)
    n = [np.roll(a, s, axis) for s in (1, -1) for axis in (0, 1)]
    speck = (n[0] == n[1]) & (n[0] == n[2]) & (n[0] == n[3]) & (a != n[0])
    out, mixed = a.copy(), {}
    for y, x in zip(*np.nonzero(speck)):
        pair = (min(int(a[y, x]), len(colors) - 1), min(int(n[0][y, x]), len(colors) - 1))
        if pair not in mixed:
            own, around = (bytes.fromhex(colors[i].lstrip("#")) for i in pair)
            mixed[pair] = len(colors)
            colors.append("#" + "".join(f"{round(o * 0.3 + g * 0.7):02x}" for o, g in zip(own, around)))
        out[y, x] = mixed[pair]
    return out


def _thumb(rec: dict, max_side: int = 480) -> str | None:
    """Ảnh thẻ trong kho: mỗi mũi rộng 10 x cao 7 (khoảng 1,43) theo tỉ lệ mũi trên vải, như khung xem trước."""
    if not rec.get("cells"):
        return None
    w, h = rec["width"], rec["height"]
    reps_x, reps_y = max(1, min(3, 48 // max(1, w))), max(1, min(3, 48 // max(1, h)))
    tiled = np.tile(np.asarray(rec["cells"]), (reps_y, reps_x))
    colors = list(rec["colors"])
    tiled = _soften(tiled, colors)
    tiled = np.repeat(np.repeat(tiled, 7, axis=0), 10, axis=1)
    png = mb.preview_png(tiled, colors, scale=1)
    if max(tiled.shape) > max_side:  # khối lớn: thu mịn để trình duyệt không rơi mất hàng, cột mũi
        im = Image.open(io.BytesIO(png))
        im.thumbnail((max_side, max_side), Image.BOX)
        buf = io.BytesIO()
        im.save(buf, "PNG")
        png = buf.getvalue()
    return "data:image/png;base64," + base64.b64encode(png).decode()


def public(rec: dict, *, with_cells: bool = False) -> dict:
    keys = ("id", "name", "aliases", "motif", "width", "height", "label", "status", "source", "float",
            "tags", "colors", "count", "created", "updated")
    out = {k: rec.get(k) for k in keys}
    out["label_text"] = LABELS.get(rec.get("label", ""), "")
    out["thumb"] = _thumb(rec)
    if with_cells:
        out["cells"] = rec.get("cells")
    return out


# ---------------- lưu trữ ----------------

def _safe_id(bid: str) -> str:
    if not re.fullmatch(r"[a-z0-9][a-z0-9\-]{0,80}", bid or ""):
        raise KeyError(bid)
    return bid


def _path(bid: str) -> Path:
    return kho_dir() / f"{_safe_id(bid)}.json"


def _load_files() -> list[dict]:
    d = kho_dir()
    out = []
    if d.is_dir():
        for p in sorted(d.glob("*.json")):
            try:
                out.append(json.loads(p.read_text(encoding="utf-8")))
            except (OSError, ValueError):
                continue
    return out


def _write(rec: dict) -> None:
    p = _path(rec["id"])
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(rec, ensure_ascii=False), encoding="utf-8")
    tmp.replace(p)


def list_blocks(*, include_seeds: bool = True, status: str | None = None) -> list[dict]:
    recs = (_seeds() if include_seeds else []) + _load_files()
    if status:
        recs = [r for r in recs if r.get("status") == status]
    return recs


def get(bid: str) -> dict | None:
    for s in _seeds():
        if s["id"] == bid:
            return s
    try:
        p = _path(bid)
    except KeyError:
        return None
    if not p.exists():
        return None
    return json.loads(p.read_text(encoding="utf-8"))


def _slug(name: str) -> str:
    return (re.sub(r"[^a-z0-9]+", "-", fold(name)).strip("-") or "khoi")[:40]


def add(block: mb.Block, *, name: str = "", aliases: list[str] | None = None, label: str,
        source: dict, gauge: str | None = None, tags: list[str] | None = None) -> dict:
    """Thêm khối vào kho. Khối trùng lưới (cùng hash) thì cộng số lần gặp, không thêm bản mới."""
    if label not in LABELS:
        raise ValueError(f"Nhãn không hợp lệ: {label}")
    with _lock:
        for rec in _load_files():
            if rec.get("hash") == block.hash:
                rec["count"] = int(rec.get("count", 1)) + block.count
                rec["updated"] = _now()
                if name and not rec.get("name"):
                    rec.update(name=name.strip(), aliases=_clean(aliases), status="named")
                _write(rec)
                return rec
        now = _now()
        bid = f"{_slug(name) if name else source.get('kind', 'khoi')}-{uuid.uuid4().hex[:8]}"
        rec = {
            "id": bid, "name": name.strip(), "aliases": _clean(aliases), "motif": None,
            "cells": block.cells, "colors": block.colors, "width": block.width, "height": block.height,
            "n_colors": block.n_colors, "hash": block.hash, "count": block.count, "repeat": block.repeat,
            "label": label, "status": "named" if name.strip() else "unnamed", "gauge": gauge,
            "source": {**source, "found": block.sources[:5]} if block.sources else source,
            "float": _float_both(block.cells), "tags": _clean(tags), "created": now, "updated": now,
        }
        _write(rec)
        return rec


def _clean(items: list[str] | None) -> list[str]:
    out, seen = [], set()
    for x in items or []:
        x = str(x).strip()[:60]
        if x and fold(x) not in seen:
            seen.add(fold(x))
            out.append(x)
    return out[:30]


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def update(bid: str, *, name: str | None = None, aliases: list[str] | None = None,
           tags: list[str] | None = None, label: str | None = None) -> dict:
    if bid.startswith("seed-"):
        raise PermissionError("Khối dựng sẵn không sửa được")
    with _lock:
        rec = get(bid)
        if rec is None:
            raise KeyError(bid)
        if name is not None:
            rec["name"] = name.strip()[:60]
            rec["status"] = "named" if rec["name"] else "unnamed"
        if aliases is not None:
            rec["aliases"] = _clean(aliases)
        if tags is not None:
            rec["tags"] = _clean(tags)
        if label is not None:
            if label not in LABELS:
                raise ValueError(f"Nhãn không hợp lệ: {label}")
            rec["label"] = label
        rec["updated"] = _now()
        _write(rec)
        return rec


def delete(bid: str) -> bool:
    """Chuyển khối vào ``.trash/`` của kho (không xóa hẳn)."""
    if bid.startswith("seed-"):
        raise PermissionError("Khối dựng sẵn không xóa được")
    with _lock:
        try:
            p = _path(bid)
        except KeyError:
            return False
        if not p.exists():
            return False
        trash = kho_dir() / ".trash"
        trash.mkdir(parents=True, exist_ok=True)
        shutil.move(str(p), trash / f"{bid}-{int(time.time())}.json")
        return True


# ---------------- nhập ----------------

def import_dat(paths: list[str], *, gauge: str = "12G", verified: bool = False) -> dict:
    """Cắt khối từ ``.DAT`` và thêm vào kho ở trạng thái chưa đặt tên."""
    res = mb.extract_files(paths, gauge=gauge)
    label = "verified_workshop" if verified else "pending_workshop"
    added = [add(b, label=label, source={"kind": "dat"}, gauge=gauge) for b in res["blocks"]]
    return {"files": res["files"], "blocks": len(added), "status": res["status"],
            "ids": [r["id"] for r in added]}


def import_image(rgb: np.ndarray, *, name: str, aliases: list[str] | None = None, needles: int = 24,
                 rows: int | None = None, n_colors: int = 2, gauge: str = "12G") -> dict:
    block = mb.from_image(rgb, needles=needles, rows=rows, n_colors=n_colors, gauge=gauge)
    return add(block, name=name, aliases=aliases, label="external_unverified",
               source={"kind": "image"}, gauge=gauge)


def preview_image(rgb: np.ndarray, *, needles: int = 24, n_colors: int = 2, gauge: str = "12G") -> dict:
    """Lưới mà :func:`import_image` sẽ lưu với cùng thông số, kèm ảnh nhỏ một khối theo tỉ lệ mũi của
    cỡ kim (mật độ tạm) và kết quả kiểm sợi dài. Không ghi vào kho."""
    b = mb.from_image(rgb, needles=needles, n_colors=n_colors, gauge=gauge)
    w = 10
    h = max(1, round(w / mb.aspect(gauge)))
    cells = np.repeat(np.repeat(np.asarray(b.cells), h, axis=0), w, axis=1)
    png = mb.preview_png(cells, b.colors, scale=1)
    return {"width": b.width, "height": b.height, "cells": b.cells, "colors": b.colors,
            "float": _float_both(b.cells), "thumb": "data:image/png;base64," + base64.b64encode(png).decode()}


# ---------------- tìm ----------------

def _signature() -> tuple:
    d = kho_dir()
    if not d.is_dir():
        return ()
    return tuple(sorted((p.name, p.stat().st_mtime_ns) for p in d.glob("*.json")))


@dataclass
class MotifHit:
    """Một khối hợp câu tìm. ``via``: phrase (tên/từ gọi, kể cả gõ sai, điểm tuyệt đối 0..1),
    bm25 (trùng từ, gợi ý), semantic (model nhúng ONNX gần nghĩa, gợi ý)."""

    id: str
    score: float
    via: str
    matched: str = ""
    span: tuple[int, int] | None = None


SUGGEST_BM25 = 0.6       # điểm gợi ý khi chỉ trùng từ (không khớp nguyên cụm từ gọi)
SUGGEST_SEMANTIC = 0.55  # điểm gợi ý khi chỉ gần nghĩa (model nhúng thật)
SEM_TOP = 3              # theo nghĩa: chỉ lấy vài khối đầu sau xếp hạng lại


class MotifIndex:
    """Từ gọi (khớp cụm, chịu lỗi gõ) + chỉ mục kết hợp ``app.search`` để gợi ý và xếp hạng lại."""

    def __init__(self, recs: list[dict]):
        self.recs = recs
        self.phrases = [expand_aliases(r["name"], r.get("aliases", [])) for r in recs]
        docs = [Doc(id=r["id"], title=r["name"], text=", ".join(ph + r.get("tags", [])))
                for r, ph in zip(recs, self.phrases)]
        emb = load_embedder()
        self.semantic = not isinstance(emb, NgramEmbedder)  # có model nhúng ONNX thật
        self.hybrid = HybridIndex(docs, embedder=emb)
        self.terms = [{t for t in index_terms(d.title + " " + d.text) if "_" not in t} for d in docs]
        self.pos = {r["id"]: i for i, r in enumerate(recs)}

    @staticmethod
    def _strong(t: str) -> bool:
        # từ ngắn bỏ dấu dễ trùng nghĩa khác ("bi", "la", "thoi"/"thôi"): chỉ tính khi đủ dài hoặc khớp có dấu
        return t.startswith("~") or len(t) >= 5

    def search(self, query: str, k: int, min_score: float, semantic: bool) -> list[MotifHit]:
        q = folded_tokens(query)
        if not q or not self.recs:
            return []
        best: dict[str, MotifHit] = {}
        for r, phrases in zip(self.recs, self.phrases):
            ps, span, matched = 0.0, None, ""
            for p in phrases:
                sc, sp = phrase_score(q, p)
                if sc > ps:
                    ps, span, matched = sc, sp, p
            if ps:
                best[r["id"]] = MotifHit(r["id"], round(ps, 4), "phrase", matched, span)
        qterms = {t for t in index_terms(query) if "_" not in t and self._strong(t)}
        ranked = self.hybrid.search(query, SearchConfig(k=max(k, 8), rerank=True))
        for pos, h in enumerate(ranked):
            i = self.pos[h.doc.id]
            if h.doc.id in best:
                continue
            if qterms & self.terms[i]:
                best[h.doc.id] = MotifHit(h.doc.id, SUGGEST_BM25, "bm25")
            elif semantic and self.semantic and h.rank_vector is not None and pos < SEM_TOP:
                best[h.doc.id] = MotifHit(h.doc.id, SUGGEST_SEMANTIC, "semantic")
        order = {h.doc.id: n for n, h in enumerate(ranked)}  # thứ tự sau xếp hạng lại
        hits = [h for h in best.values() if h.score >= min_score]
        hits.sort(key=lambda h: (-h.score, order.get(h.id, 999), h.id))
        return hits[:k]


def index() -> tuple[MotifIndex, dict[str, dict]]:
    global _index_cache
    sig = (str(kho_dir()), _signature())
    if _index_cache and _index_cache[0] == sig:
        return _index_cache[1], _index_cache[2]
    recs = [r for r in list_blocks() if r.get("status") == "named" and r.get("name")]
    idx = MotifIndex(recs)
    _index_cache = (sig, idx, {r["id"]: r for r in recs})
    return idx, _index_cache[2]


def search(query: str, k: int = 5, *, min_score: float = 0.35, semantic: bool = True) -> list[tuple[MotifHit, dict]]:
    idx, recs = index()
    return [(h, recs[h.id]) for h in idx.search(query, k, min_score, semantic)]


# ---------------- CLI ----------------

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m app.library.motifs", description="Kho họa tiết (motif_blocks)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("import-dat", help="cắt khối từ .DAT cũ vào kho (chưa đặt tên)")
    p.add_argument("paths", nargs="+")
    p.add_argument("--gauge", default="12G", choices=["7G", "12G"])
    p.add_argument("--da-det-dat", action="store_true", help="thợ xác nhận các file này đã dệt đạt")
    p = sub.add_parser("list")
    p.add_argument("--chua-dat-ten", action="store_true")
    p = sub.add_parser("name", help="đặt tên và từ gọi cho khối")
    p.add_argument("id")
    p.add_argument("name")
    p.add_argument("--alias", action="append", default=[])
    p = sub.add_parser("search")
    p.add_argument("query")
    a = ap.parse_args(argv)
    if a.cmd == "import-dat":
        r = import_dat(a.paths, gauge=a.gauge, verified=a.da_det_dat)
        bad = [f for f in r["files"] if not f["ok"]]
        print(f"{len(r['files'])} file ({len(bad)} lỗi đọc), {r['blocks']} khối vào kho {kho_dir()} "
              f"ở trạng thái chưa đặt tên. Trạng thái: {r['status']}.")
        return 1 if bad else 0
    if a.cmd == "list":
        for r in list_blocks(status="unnamed" if a.chua_dat_ten else None):
            fl = (r.get("float") or {}).get(r.get("gauge") or "12G", {})
            print(f"{r['id']:<28} {r.get('name') or '(chưa đặt tên)':<18} {r['width']}x{r['height']} "
                  f"{r['label']:<20} float max {fl.get('max_float', '-')}")
        return 0
    if a.cmd == "name":
        r = update(a.id, name=a.name, aliases=a.alias)
        print(f"{r['id']}: {r['name']} ({', '.join(expand_aliases(r['name'], r['aliases']))})")
        return 0
    for h, r in search(a.query):
        print(f"{h.score:.2f} {h.via:<8} {r['id']:<24} {r['name']} (khớp: {h.matched or '-'})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
