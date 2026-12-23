"""Thư viện mẫu local-first (EX6).

Dữ liệu gốc là thư mục file, SQLite chỉ là chỉ mục:

    <thư mục thư viện>/
        <tên-mẫu>-<id>/
            pattern.json     lưới, bảng màu, thông số (dữ liệu gốc)
            program.json     hồ sơ bài dệt (engine.program); mẫu cũ chưa có
            log.jsonl        nhật ký hồ sơ: mỗi dòng một lần lưu hoặc xuất
            thumb.png        ảnh thu nhỏ
            exports/         gói .zip đã xuất (BMP, phiếu thông số...)
            .lock            khóa mẫu: máy nào đang mở
        .trash/              mẫu đã xóa (chuyển vào đây, không xóa hẳn)

Thư mục thư viện có thể nằm trên ổ máy, ổ mạng hoặc thư mục Google Drive for Desktop.
Chỉ mục SQLite và cấu hình nằm ở thư mục ứng dụng của từng máy (%AppData%\\KnitAI), không đặt trong
thư mục đồng bộ. Chỉ mục hỏng hay lệch thì quét lại thư mục để dựng lại.

Biến môi trường (dùng cho test hoặc chạy đặc biệt):
    KNITAI_APP_DIR      thư mục ứng dụng (cấu hình, chỉ mục, khóa AI)
    KNITAI_DB_PATH      đường dẫn file chỉ mục (mặc định <app dir>/index.db)
    KNITAI_LIBRARY_DIR  thư mục thư viện (ưu tiên hơn cấu hình)
"""

from __future__ import annotations

import base64
import binascii
import getpass
import json
import os
import re
import shutil
import socket
import sqlite3
import threading
import time
import unicodedata
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

REPO_BACKEND = Path(__file__).resolve().parents[1]
LEGACY_DB_PATH = REPO_BACKEND / "data" / "knitai.db"
PATTERN_FILE = "pattern.json"
PROGRAM_FILE = "program.json"
LOG_FILE = "log.jsonl"
THUMB_FILE = "thumb.png"
LOCK_FILE = ".lock"
TRASH_DIR = ".trash"
LOCK_STALE_SECONDS = 12 * 3600
PNG_PREFIX = "data:image/png;base64,"

SCHEMA = """
CREATE TABLE IF NOT EXISTS projects (
    id        TEXT PRIMARY KEY,
    kind      TEXT NOT NULL DEFAULT 'app',
    folder    TEXT NOT NULL,
    mtime     REAL NOT NULL,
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
    verified  INTEGER NOT NULL DEFAULT 0,
    created   REAL NOT NULL,
    updated   REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_updated ON projects(updated DESC);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""

INDEX_COLS = ("id", "kind", "name", "customer", "gauge", "piece", "wcm", "hcm", "needles", "rows", "status", "tags",
              "origin", "created", "updated")
UPDATABLE = {"name", "customer", "gauge", "piece", "wcm", "hcm", "needles", "rows", "status", "tags",
             "origin", "thumb", "data"}

_write_lock = threading.RLock()


# ---------- Đường dẫn và cấu hình máy ----------

def app_dir() -> Path:
    env = os.environ.get("KNITAI_APP_DIR")
    if env:
        return Path(env)
    base = os.environ.get("APPDATA")
    return Path(base) / "KnitAI" if base else Path.home() / ".knitai"


def config_file() -> Path:
    return app_dir() / "config.json"


def load_app_config() -> dict:
    p = config_file()
    if p.exists():
        try:
            data = json.loads(p.read_text(encoding="utf-8"))
            return data if isinstance(data, dict) else {}
        except (OSError, ValueError):
            return {}
    return {}


def save_app_config(cfg: dict) -> None:
    p = config_file()
    p.parent.mkdir(parents=True, exist_ok=True)
    _atomic_write(p, json.dumps(cfg, ensure_ascii=False, indent=2))


def db_path() -> Path:
    env = os.environ.get("KNITAI_DB_PATH")
    return Path(env) if env else app_dir() / "index.db"


def default_library_dir() -> Path:
    if os.environ.get("KNITAI_DB_PATH") or os.environ.get("KNITAI_APP_DIR"):
        return db_path().parent / "library"
    return Path.home() / "Documents" / "KnitAI Library"


def library_dir() -> Path:
    env = os.environ.get("KNITAI_LIBRARY_DIR")
    if env:
        return Path(env)
    configured = load_app_config().get("library_dir")
    return Path(configured) if configured else default_library_dir()


def set_library_dir(path: str) -> Path:
    """Đổi thư mục thư viện (tạo nếu chưa có), lưu cấu hình và dựng lại chỉ mục."""
    p = Path(path).expanduser()
    if not p.is_absolute():
        raise ValueError("Cần đường dẫn đầy đủ, ví dụ D:\\KnitAI Library")
    try:
        p.mkdir(parents=True, exist_ok=True)
        probe = p / f".knitai-write-test-{uuid.uuid4().hex[:6]}"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink()
    except OSError as exc:
        raise ValueError(f"Không ghi được vào thư mục này: {exc.strerror or exc}") from exc
    cfg = load_app_config()
    cfg["library_dir"] = str(p)
    save_app_config(cfg)
    rebuild_index()
    return p


# ---------- File ----------

def _atomic_write(path: Path, text: str) -> None:
    tmp = path.with_name(f".{path.name}.{uuid.uuid4().hex[:6]}.tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def _slug(name: str) -> str:
    s = unicodedata.normalize("NFD", name.replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()
    return s[:40] or "mau"


def _read_pattern(folder: Path) -> dict | None:
    try:
        rec = json.loads((folder / PATTERN_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(rec, dict) or not isinstance(rec.get("id"), str) or "data" not in rec:
        return None
    return rec


def _thumb_to_png(thumb: str) -> bytes | None:
    if not thumb or not thumb.startswith(PNG_PREFIX):
        return None
    try:
        return base64.b64decode(thumb[len(PNG_PREFIX):], validate=True)
    except (binascii.Error, ValueError):
        return None


def _thumb_from_folder(folder: Path) -> str:
    p = folder / THUMB_FILE
    try:
        return PNG_PREFIX + base64.b64encode(p.read_bytes()).decode("ascii") if p.exists() else ""
    except OSError:
        return ""


def _write_folder(folder: Path, rec: dict) -> None:
    """Ghi pattern.json (không chứa ảnh thu nhỏ) và thumb.png."""
    folder.mkdir(parents=True, exist_ok=True)
    thumb = rec.get("thumb")  # None: giữ nguyên thumb.png hiện có
    body = {k: v for k, v in rec.items() if k != "thumb"}
    body["format"] = "knitai-pattern/1"
    _atomic_write(folder / PATTERN_FILE, json.dumps(body, ensure_ascii=False, separators=(",", ":")))
    if thumb is None:
        return
    png = _thumb_to_png(thumb)
    if png is not None:
        (folder / THUMB_FILE).write_bytes(png)
    elif thumb == "" and (folder / THUMB_FILE).exists():
        (folder / THUMB_FILE).unlink()


# ---------- Chỉ mục ----------

@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    p = db_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(p)
    con.row_factory = sqlite3.Row
    try:
        try:
            con.executescript(SCHEMA)
            con.execute("SELECT folder, mtime, kind, verified FROM projects LIMIT 0")
        except sqlite3.DatabaseError:
            # Chỉ mục kiểu cũ hoặc hỏng: bỏ đi, dựng lại từ thư mục
            con.close()
            p.unlink(missing_ok=True)
            con = sqlite3.connect(p)
            con.row_factory = sqlite3.Row
            con.executescript(SCHEMA)
        yield con
        con.commit()
    finally:
        con.close()


def _is_verified(rec: dict) -> bool:
    """Mẫu .DAT đã dệt đạt ở xưởng (người nạp tick khi nạp, lưu ở data.dat.verified)."""
    data = rec.get("data")
    dat = data.get("dat") if isinstance(data, dict) else None
    return isinstance(dat, dict) and dat.get("verified") is True


def _index_row(con: sqlite3.Connection, rec: dict, folder: Path) -> None:
    vals = {k: rec.get(k) for k in INDEX_COLS}
    vals["tags"] = json.dumps(rec.get("tags") or [], ensure_ascii=False)
    vals["customer"] = vals["customer"] or ""
    vals["origin"] = vals["origin"] or ""
    vals["status"] = vals["status"] or "Nháp"
    vals["kind"] = vals["kind"] or "app"
    vals["verified"] = int(_is_verified(rec))
    vals["folder"] = folder.name
    vals["mtime"] = (folder / PATTERN_FILE).stat().st_mtime
    cols = ", ".join(vals)
    con.execute(f"INSERT OR REPLACE INTO projects ({cols}) VALUES ({', '.join('?' * len(vals))})",
                list(vals.values()))


def _pattern_folders(lib: Path) -> list[Path]:
    if not lib.exists():
        return []
    return [d for d in lib.iterdir() if d.is_dir() and not d.name.startswith(".") and (d / PATTERN_FILE).exists()]


def sync_index() -> None:
    """Đối chiếu chỉ mục với thư mục: thêm mẫu mới (vd máy khác vừa đồng bộ về), cập nhật mẫu đổi, bỏ mẫu mất."""
    lib = library_dir()
    with _write_lock, connect() as con:
        meta = {r["key"]: r["value"] for r in con.execute("SELECT key, value FROM meta")}
        if meta.get("library_dir") != str(lib):
            con.execute("DELETE FROM projects")
            con.execute("INSERT OR REPLACE INTO meta VALUES ('library_dir', ?)", (str(lib),))
        indexed = {r["folder"]: (r["id"], r["mtime"]) for r in con.execute("SELECT id, folder, mtime FROM projects")}
        seen: set[str] = set()
        for folder in _pattern_folders(lib):
            try:
                mtime = (folder / PATTERN_FILE).stat().st_mtime
            except OSError:
                continue
            old = indexed.get(folder.name)
            if old and old[1] == mtime:
                seen.add(folder.name)
                continue
            rec = _read_pattern(folder)
            if rec is None:
                continue
            dup = con.execute("SELECT folder FROM projects WHERE id = ? AND folder != ?",
                              (rec["id"], folder.name)).fetchone()
            if dup and dup["folder"] in seen:
                continue  # bản sao thư mục cùng id (vd xung đột đồng bộ): giữ bản đã có
            if old and old[0] != rec["id"]:
                con.execute("DELETE FROM projects WHERE folder = ?", (folder.name,))
            _index_row(con, rec, folder)
            seen.add(folder.name)
        gone = [f for f in indexed if f not in seen]
        for f in gone:
            con.execute("DELETE FROM projects WHERE folder = ?", (f,))


def rebuild_index() -> int:
    """Xóa chỉ mục và quét lại toàn bộ thư mục thư viện. Trả về số mẫu."""
    with _write_lock, connect() as con:
        con.execute("DELETE FROM projects")
        con.execute("DELETE FROM meta WHERE key = 'library_dir'")
    sync_index()
    with connect() as con:
        return con.execute("SELECT COUNT(*) FROM projects").fetchone()[0]


def _folder_of(pid: str) -> Path | None:
    with connect() as con:
        r = con.execute("SELECT folder FROM projects WHERE id = ?", (pid,)).fetchone()
    if r:
        f = library_dir() / r["folder"]
        if (f / PATTERN_FILE).exists():
            return f
    sync_index()
    with connect() as con:
        r = con.execute("SELECT folder FROM projects WHERE id = ?", (pid,)).fetchone()
    return library_dir() / r["folder"] if r else None


def project_folder(pid: str) -> Path | None:
    return _folder_of(pid)


# ---------- CRUD (giữ nguyên giao diện cũ cho /api/projects) ----------

def _summary(r: sqlite3.Row) -> dict:
    d = {k: r[k] for k in INDEX_COLS}
    d["tags"] = json.loads(d["tags"])
    d["verified"] = bool(r["verified"])
    d["thumb"] = _thumb_from_folder(library_dir() / r["folder"])
    return d


def index_rows(kind: str) -> list[dict]:
    """Các dòng chỉ mục (không đọc file mẫu), mới nhất trước."""
    sync_index()
    with connect() as con:
        rows = con.execute("SELECT * FROM projects WHERE kind = ? ORDER BY updated DESC, created DESC", (kind,))
        return [{**dict(r), "tags": json.loads(r["tags"])} for r in rows]


def list_projects(q: str = "", gauge: str | None = None, sort: str = "new", kind: str | tuple[str, ...] = "app",
                  verified: bool = False) -> list[dict]:
    """`verified`: chỉ mẫu đã dệt đạt ở xưởng (nguồn mặc định của Thư viện, David 22/12)."""
    sync_index()
    kinds = (kind,) if isinstance(kind, str) else tuple(kind)
    sql = f"SELECT * FROM projects WHERE kind IN ({', '.join('?' * len(kinds))})"
    args: list = list(kinds)
    if verified:
        sql += " AND verified = 1"
    if gauge:
        sql += " AND gauge = ?"
        args.append(gauge)
    if q:
        sql += " AND (lower(name) LIKE ? OR lower(customer) LIKE ? OR lower(tags) LIKE ?)"
        like = f"%{q.lower()}%"
        args += [like, like, like]
    sql += " ORDER BY name COLLATE NOCASE" if sort == "name" else " ORDER BY updated DESC"
    with connect() as con:
        return [_summary(r) for r in con.execute(sql, args)]


def get_project(pid: str) -> dict | None:
    folder = _folder_of(pid)
    if folder is None:
        return None
    rec = _read_pattern(folder)
    if rec is None:
        return None
    rec.pop("format", None)
    rec["thumb"] = _thumb_from_folder(folder)
    rec.setdefault("tags", [])
    return rec


def create_project(fields: dict, files: dict[str, bytes] | None = None) -> dict:
    """Tạo thư mục mẫu. `files`: file kèm theo (tên → bytes), ghi trước pattern.json, vd source.DAT của mẫu .DAT."""
    now = time.time()
    pid = uuid.uuid4().hex[:12]
    rec = {**fields, "id": pid, "created": now, "updated": now}
    rec.setdefault("tags", [])
    folder = library_dir() / f"{_slug(rec.get('name', ''))}-{pid}"
    with _write_lock:
        for fname, content in (files or {}).items():
            folder.mkdir(parents=True, exist_ok=True)
            (folder / Path(fname).name).write_bytes(content)
        _write_folder(folder, rec)
        with connect() as con:
            _index_row(con, rec, folder)
    return get_project(pid)  # type: ignore[return-value]


def update_project(pid: str, fields: dict) -> dict | None:
    fields = {k: v for k, v in fields.items() if k in UPDATABLE}
    with _write_lock:
        folder = _folder_of(pid)
        rec = get_project(pid) if folder else None
        if folder is None or rec is None:
            return None
        rec.update(fields)
        rec["updated"] = time.time()
        if "thumb" not in fields:
            rec.pop("thumb", None)  # giữ thumb.png hiện có
        _write_folder(folder, rec)
        with connect() as con:
            _index_row(con, rec, folder)
    return get_project(pid)


def delete_project(pid: str) -> bool:
    """Chuyển thư mục mẫu vào <thư viện>/.trash (không xóa hẳn)."""
    with _write_lock:
        folder = _folder_of(pid)
        if folder is None:
            return False
        trash = library_dir() / TRASH_DIR
        trash.mkdir(exist_ok=True)
        shutil.move(str(folder), str(trash / f"{folder.name}-{time.strftime('%Y%m%d-%H%M%S')}"))
        with connect() as con:
            con.execute("DELETE FROM projects WHERE id = ?", (pid,))
    return True


def save_export(pid: str, filename: str, content: bytes) -> Path | None:
    """Lưu một bản gói xuất vào <mẫu>/exports/."""
    folder = _folder_of(pid)
    if folder is None:
        return None
    out = folder / "exports"
    out.mkdir(exist_ok=True)
    path = out / Path(filename).name
    path.write_bytes(content)
    return path


# ---------- Hồ sơ bài dệt (program.json, log.jsonl) ----------

def program_lock() -> threading.RLock:
    """Giữ khi đọc rồi ghi hồ sơ, để hai lần lưu không đè nhau."""
    return _write_lock


def read_program(folder: Path) -> Any | None:
    """Nội dung program.json; None nếu chưa có. File hỏng thì báo ValueError, không coi như chưa có (kẻo lần lưu sau ghi đè)."""
    try:
        return json.loads((folder / PROGRAM_FILE).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None


def write_program(folder: Path, program: dict) -> None:
    _atomic_write(folder / PROGRAM_FILE, json.dumps(program, ensure_ascii=False, separators=(",", ":")))


def append_log(folder: Path, event: dict) -> None:
    with (folder / LOG_FILE).open("a", encoding="utf-8") as f:
        f.write(json.dumps({"at": time.time(), **event}, ensure_ascii=False, separators=(",", ":")) + "\n")


# ---------- Khóa mẫu (cảnh báo mở ở máy khác) ----------

def _me() -> dict:
    try:
        user = getpass.getuser()
    except Exception:  # noqa: BLE001 - môi trường không có tên người dùng
        user = ""
    return {"machine": socket.gethostname(), "user": user}


def read_lock(pid: str) -> dict | None:
    folder = _folder_of(pid)
    if folder is None:
        return None
    try:
        lock = json.loads((folder / LOCK_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(lock, dict) or time.time() - float(lock.get("at", 0)) > LOCK_STALE_SECONDS:
        return None
    return lock


def acquire_lock(pid: str, force: bool = False) -> dict | None:
    """Ghi khóa của máy này. Trả về None nếu mẫu không tồn tại.

    Kết quả: {"ok": True} hoặc {"ok": False, "holder": {...}} khi máy khác đang giữ (trừ khi force).
    """
    folder = _folder_of(pid)
    if folder is None:
        return None
    me = _me()
    cur = read_lock(pid)
    if cur and cur.get("machine") != me["machine"] and not force:
        return {"ok": False, "holder": cur}
    _atomic_write(folder / LOCK_FILE, json.dumps({**me, "at": time.time()}, ensure_ascii=False))
    return {"ok": True}


def release_lock(pid: str) -> bool:
    folder = _folder_of(pid)
    if folder is None:
        return False
    cur = read_lock(pid)
    if cur and cur.get("machine") == _me()["machine"]:
        (folder / LOCK_FILE).unlink(missing_ok=True)
    return True


# ---------- Chuyển dữ liệu từ DB cũ ----------

def migrate_legacy_db(legacy: Path | None = None) -> int:
    """Chuyển các mẫu trong DB cũ (bảng projects, backend/data/knitai.db) sang thư mục thư viện.

    Chạy một lần (ghi cờ trong cấu hình), không xóa DB cũ. Trả về số mẫu đã chuyển.
    """
    cfg = load_app_config()
    if cfg.get("legacy_migrated"):
        return 0
    legacy = legacy or LEGACY_DB_PATH
    moved = 0
    if legacy.exists() and legacy.resolve() != db_path().resolve():
        try:
            con = sqlite3.connect(f"file:{legacy}?mode=ro", uri=True)
            con.row_factory = sqlite3.Row
            rows = con.execute("SELECT * FROM projects").fetchall()
            con.close()
        except sqlite3.DatabaseError:
            rows = []
        lib = library_dir()
        existing = {(_read_pattern(f) or {}).get("id") for f in _pattern_folders(lib)}
        for r in rows:
            d = dict(r)
            if d["id"] in existing:
                continue
            try:
                d["tags"] = json.loads(d.get("tags") or "[]")
                d["data"] = json.loads(d["data"])
            except ValueError:
                continue
            _write_folder(lib / f"{_slug(d['name'])}-{d['id']}", d)
            moved += 1
        moved += _migrate_legacy_patterns(legacy, lib, existing)
    cfg["legacy_migrated"] = True
    save_app_config(cfg)
    if moved:
        rebuild_index()
    return moved


def _migrate_legacy_patterns(legacy: Path, lib: Path, existing: set) -> int:
    """Bảng patterns của thư viện lưới cũ (/api/library) → thư mục mẫu kind="grid"."""
    try:
        con = sqlite3.connect(f"file:{legacy}?mode=ro", uri=True)
        con.row_factory = sqlite3.Row
        rows = con.execute("SELECT * FROM patterns").fetchall()
        tags: dict[int, list[str]] = {}
        for t in con.execute("SELECT pattern_id, tag FROM pattern_tags"):
            tags.setdefault(t["pattern_id"], []).append(t["tag"])
        con.close()
    except sqlite3.DatabaseError:
        return 0
    moved = 0
    for r in rows:
        pid = f"lib{r['id']}"
        if pid in existing:
            continue
        try:
            grid, palette = json.loads(r["grid"]), json.loads(r["palette"])
        except ValueError:
            continue
        ts = time.time()
        rec = {"id": pid, "kind": "grid", "name": r["name"], "customer": "", "gauge": r["gauge"], "piece": "",
               "wcm": 0.0, "hcm": 0.0, "rows": r["rows"], "needles": r["needles"], "status": "Nháp",
               "tags": sorted(tags.get(r["id"], [])), "origin": "", "created": ts, "updated": ts,
               "thumb": PNG_PREFIX + base64.b64encode(bytes(r["thumbnail"])).decode("ascii"),
               "data": {"grid": grid, "palette": palette,
                        "parent_id": f"lib{r['parent_id']}" if r["parent_id"] is not None else None}}
        _write_folder(lib / f"{_slug(r['name'])}-{pid}", rec)
        moved += 1
    return moved


def storage_info() -> dict:
    sync_index()
    with connect() as con:
        count = con.execute("SELECT COUNT(*) FROM projects").fetchone()[0]
    return {"library_dir": str(library_dir()), "index_path": str(db_path()), "app_dir": str(app_dir()),
            "count": count, "env_override": bool(os.environ.get("KNITAI_LIBRARY_DIR"))}
