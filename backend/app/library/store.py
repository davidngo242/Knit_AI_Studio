"""Thư viện mẫu lưu SQLite (stdlib sqlite3, không thêm phụ thuộc).

Đường dẫn DB: biến môi trường KNITAI_DB_PATH, mặc định backend/data/knitai.db.
Mỗi thao tác mở một kết nối ngắn hạn (an toàn với thread pool của FastAPI).
"""

from __future__ import annotations

import io
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "knitai.db"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS patterns (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    gauge      TEXT NOT NULL,
    rows       INTEGER NOT NULL,
    needles    INTEGER NOT NULL,
    grid       TEXT NOT NULL,
    palette    TEXT NOT NULL,
    thumbnail  BLOB NOT NULL,
    parent_id  INTEGER,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pattern_tags (
    pattern_id INTEGER NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
    tag        TEXT NOT NULL,
    PRIMARY KEY (pattern_id, tag)
);
CREATE INDEX IF NOT EXISTS idx_patterns_gauge ON patterns(gauge);
CREATE INDEX IF NOT EXISTS idx_tags_tag ON pattern_tags(tag);
"""

THUMB_MAX_SIDE = 160


def db_path() -> Path:
    return Path(os.environ.get("KNITAI_DB_PATH", DEFAULT_DB_PATH))


@contextmanager
def _conn():
    p = db_path()
    if str(p) != ":memory:":
        p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys = ON")
    con.executescript(_SCHEMA)
    try:
        yield con
        con.commit()
    finally:
        con.close()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def make_thumbnail(grid: np.ndarray, palette: list[str]) -> bytes:
    """PNG thu nhỏ: mỗi mũi một ô vuông nguyên (nearest), cạnh dài nhất ≤ THUMB_MAX_SIDE."""
    grid = np.asarray(grid)
    pal = np.array([hex_to_rgb(c) for c in palette], dtype=np.uint8)
    img = Image.fromarray(pal[grid], "RGB")
    h, w = grid.shape
    scale = max(1, THUMB_MAX_SIDE // max(h, w))
    if scale > 1:
        img = img.resize((w * scale, h * scale), Image.NEAREST)
    elif max(h, w) > THUMB_MAX_SIDE:
        r = THUMB_MAX_SIDE / max(h, w)
        img = img.resize((max(1, int(w * r)), max(1, int(h * r))), Image.NEAREST)
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()


def _norm_tags(tags: list[str]) -> list[str]:
    return sorted({t.strip().lower() for t in tags if t and t.strip()})


def _row_to_dict(con: sqlite3.Connection, r: sqlite3.Row, with_grid: bool) -> dict:
    d = {
        "id": r["id"], "name": r["name"], "gauge": r["gauge"],
        "rows": r["rows"], "needles": r["needles"],
        "palette": json.loads(r["palette"]),
        "tags": [t["tag"] for t in con.execute(
            "SELECT tag FROM pattern_tags WHERE pattern_id=? ORDER BY tag", (r["id"],))],
        "parent_id": r["parent_id"],
        "created_at": r["created_at"], "updated_at": r["updated_at"],
        "thumbnail_url": f"/api/library/{r['id']}/thumbnail",
    }
    if with_grid:
        d["grid"] = json.loads(r["grid"])
    return d


def _set_tags(con: sqlite3.Connection, pid: int, tags: list[str]) -> None:
    con.execute("DELETE FROM pattern_tags WHERE pattern_id=?", (pid,))
    con.executemany("INSERT INTO pattern_tags(pattern_id, tag) VALUES (?,?)",
                    [(pid, t) for t in _norm_tags(tags)])


def create(name: str, gauge: str, grid: list[list[int]], palette: list[str],
           tags: list[str], parent_id: int | None = None) -> dict:
    arr = np.array(grid, dtype=int)
    thumb = make_thumbnail(arr, palette)
    now = _now()
    with _conn() as con:
        cur = con.execute(
            "INSERT INTO patterns(name,gauge,rows,needles,grid,palette,thumbnail,parent_id,"
            "created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
            (name, gauge, arr.shape[0], arr.shape[1], json.dumps(arr.tolist()),
             json.dumps(palette), thumb, parent_id, now, now))
        pid = cur.lastrowid
        _set_tags(con, pid, tags)
        return _row_to_dict(con, con.execute("SELECT * FROM patterns WHERE id=?", (pid,)).fetchone(), True)


def get(pid: int) -> dict | None:
    with _conn() as con:
        r = con.execute("SELECT * FROM patterns WHERE id=?", (pid,)).fetchone()
        return _row_to_dict(con, r, True) if r else None


def get_thumbnail(pid: int) -> bytes | None:
    with _conn() as con:
        r = con.execute("SELECT thumbnail FROM patterns WHERE id=?", (pid,)).fetchone()
        return bytes(r["thumbnail"]) if r else None


def list_patterns(gauge: str | None = None, tags: list[str] | None = None,
                  q: str | None = None, limit: int = 100, offset: int = 0) -> list[dict]:
    """Lọc theo cỡ kim, thẻ (phải có đủ mọi thẻ) và chuỗi con của tên. Không trả lưới."""
    where, args = [], []
    if gauge:
        where.append("p.gauge = ?")
        args.append(gauge)
    if q:
        where.append("p.name LIKE ? ESCAPE '\\'")
        args.append("%" + q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%")
    wanted = _norm_tags(tags or [])
    for t in wanted:
        where.append("EXISTS (SELECT 1 FROM pattern_tags x WHERE x.pattern_id=p.id AND x.tag=?)")
        args.append(t)
    sql = "SELECT p.* FROM patterns p"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY p.updated_at DESC, p.id DESC LIMIT ? OFFSET ?"
    with _conn() as con:
        rows = con.execute(sql, (*args, limit, offset)).fetchall()
        return [_row_to_dict(con, r, False) for r in rows]


def update(pid: int, *, name: str | None = None, gauge: str | None = None,
           grid: list[list[int]] | None = None, palette: list[str] | None = None,
           tags: list[str] | None = None) -> dict | None:
    with _conn() as con:
        r = con.execute("SELECT * FROM patterns WHERE id=?", (pid,)).fetchone()
        if r is None:
            return None
        new_grid = grid if grid is not None else json.loads(r["grid"])
        new_pal = palette if palette is not None else json.loads(r["palette"])
        arr = np.array(new_grid, dtype=int)
        if arr.max() >= len(new_pal):
            raise ValueError("Chỉ số màu trong lưới vượt quá bảng màu")
        con.execute(
            "UPDATE patterns SET name=?, gauge=?, rows=?, needles=?, grid=?, palette=?, "
            "thumbnail=?, updated_at=? WHERE id=?",
            (name if name is not None else r["name"], gauge if gauge is not None else r["gauge"],
             arr.shape[0], arr.shape[1], json.dumps(arr.tolist()), json.dumps(new_pal),
             make_thumbnail(arr, new_pal), _now(), pid))
        if tags is not None:
            _set_tags(con, pid, tags)
        return _row_to_dict(con, con.execute("SELECT * FROM patterns WHERE id=?", (pid,)).fetchone(), True)


def delete(pid: int) -> bool:
    with _conn() as con:
        return con.execute("DELETE FROM patterns WHERE id=?", (pid,)).rowcount > 0


def duplicate(pid: int, name: str | None = None) -> dict | None:
    src = get(pid)
    if src is None:
        return None
    return create(name or f"{src['name']} (bản sao)", src["gauge"], src["grid"],
                  src["palette"], src["tags"], parent_id=pid)


def all_tags(gauge: str | None = None) -> list[dict]:
    sql = ("SELECT t.tag, COUNT(*) AS n FROM pattern_tags t JOIN patterns p ON p.id=t.pattern_id")
    args: tuple = ()
    if gauge:
        sql += " WHERE p.gauge=?"
        args = (gauge,)
    sql += " GROUP BY t.tag ORDER BY n DESC, t.tag"
    with _conn() as con:
        return [{"tag": r["tag"], "count": r["n"]} for r in con.execute(sql, args)]
