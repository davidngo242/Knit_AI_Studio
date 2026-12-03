"""Thư viện mẫu lưu trong SQLite (EX6). Một file DB, không cần cài máy chủ CSDL.

Đường dẫn mặc định <repo>/backend/data/knitai.db (ngoài git), đổi bằng KNITAI_DB_PATH.
"""

from __future__ import annotations

import json
import os
import sqlite3
import time
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "knitai.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
    id        TEXT PRIMARY KEY,
    name      TEXT NOT NULL,
    customer  TEXT NOT NULL DEFAULT '',
    gauge     TEXT NOT NULL,
    piece     TEXT NOT NULL,
    wcm       REAL NOT NULL,
    hcm       REAL NOT NULL,
    needles   INTEGER NOT NULL,
    rows      INTEGER NOT NULL,
    status    TEXT NOT NULL DEFAULT 'Nháp',
    tags      TEXT NOT NULL DEFAULT '[]',
    origin    TEXT NOT NULL DEFAULT '',
    thumb     TEXT NOT NULL DEFAULT '',
    data      TEXT NOT NULL,
    created   REAL NOT NULL,
    updated   REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_updated ON projects(updated DESC);
"""

SUMMARY_COLS = "id, name, customer, gauge, piece, wcm, hcm, needles, rows, status, tags, origin, thumb, created, updated"


def db_path() -> Path:
    return Path(os.environ.get("KNITAI_DB_PATH", DEFAULT_DB_PATH))


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    p = db_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p)
    con.row_factory = sqlite3.Row
    try:
        con.executescript(SCHEMA)
        yield con
        con.commit()
    finally:
        con.close()


def _row(r: sqlite3.Row, with_data: bool) -> dict:
    d = dict(r)
    d["tags"] = json.loads(d["tags"])
    if with_data:
        d["data"] = json.loads(d["data"])
    return d


def list_projects(q: str = "", gauge: str | None = None, sort: str = "new") -> list[dict]:
    sql = f"SELECT {SUMMARY_COLS} FROM projects WHERE 1=1"
    args: list = []
    if gauge:
        sql += " AND gauge = ?"
        args.append(gauge)
    if q:
        sql += " AND (lower(name) LIKE ? OR lower(customer) LIKE ? OR lower(tags) LIKE ?)"
        like = f"%{q.lower()}%"
        args += [like, like, like]
    sql += " ORDER BY name COLLATE NOCASE" if sort == "name" else " ORDER BY updated DESC"
    with connect() as con:
        return [_row(r, False) for r in con.execute(sql, args)]


def get_project(pid: str) -> dict | None:
    with connect() as con:
        r = con.execute("SELECT * FROM projects WHERE id = ?", (pid,)).fetchone()
        return _row(r, True) if r else None


def create_project(fields: dict) -> dict:
    now = time.time()
    pid = uuid.uuid4().hex[:12]
    rec = {**fields, "id": pid, "created": now, "updated": now}
    rec["tags"] = json.dumps(rec.get("tags", []), ensure_ascii=False)
    rec["data"] = json.dumps(rec["data"], ensure_ascii=False, separators=(",", ":"))
    cols = ", ".join(rec)
    with connect() as con:
        con.execute(f"INSERT INTO projects ({cols}) VALUES ({', '.join('?' * len(rec))})", list(rec.values()))
    return get_project(pid)  # type: ignore[return-value]


UPDATABLE = {"name", "customer", "gauge", "piece", "wcm", "hcm", "needles", "rows", "status", "tags",
             "origin", "thumb", "data"}


def update_project(pid: str, fields: dict) -> dict | None:
    fields = {k: v for k, v in fields.items() if k in UPDATABLE}
    if "tags" in fields:
        fields["tags"] = json.dumps(fields["tags"], ensure_ascii=False)
    if "data" in fields:
        fields["data"] = json.dumps(fields["data"], ensure_ascii=False, separators=(",", ":"))
    fields["updated"] = time.time()
    sets = ", ".join(f"{k} = ?" for k in fields)
    with connect() as con:
        cur = con.execute(f"UPDATE projects SET {sets} WHERE id = ?", [*fields.values(), pid])
        if cur.rowcount == 0:
            return None
    return get_project(pid)


def delete_project(pid: str) -> bool:
    with connect() as con:
        return con.execute("DELETE FROM projects WHERE id = ?", (pid,)).rowcount > 0
