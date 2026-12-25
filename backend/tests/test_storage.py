"""Kho mẫu local-first: thư mục là dữ liệu gốc, SQLite chỉ là chỉ mục, khóa mẫu, chuyển DB cũ."""

import json
import shutil
import sqlite3

from app import db
from app.ai import providers
from app.main import app
from fastapi.testclient import TestClient

client = TestClient(app)

PNG_1PX = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")


def project(**kw):
    p = {"name": "Bo cổ thử", "customer": "Khách A", "gauge": "12G", "piece": "polo", "wcm": 40, "hcm": 8,
         "needles": 4, "rows": 3, "tags": ["Bo cổ"], "origin": "test", "thumb": PNG_1PX,
         "data": {"base": [[0, 1, 0, 1]] * 3, "pal": ["#112233", "#ffffff"]}}
    p.update(kw)
    return p


def folders():
    lib = db.library_dir()
    return sorted(d for d in lib.iterdir() if d.is_dir() and not d.name.startswith(".")) if lib.exists() else []


def test_project_is_a_folder_with_pattern_json_and_thumb():
    pid = client.post("/api/projects", json=project()).json()["id"]
    [f] = folders()
    assert f.name.endswith(pid) and f.name.startswith("bo-co-thu-")
    body = json.loads((f / "pattern.json").read_text(encoding="utf-8"))
    assert body["data"]["pal"] == ["#112233", "#ffffff"] and "thumb" not in body
    assert (f / "thumb.png").read_bytes()[:4] == b"\x89PNG"
    # chỉ mục không chứa lưới
    with sqlite3.connect(db.db_path()) as con:
        cols = [r[1] for r in con.execute("PRAGMA table_info(projects)")]
    assert "data" not in cols and "thumb" not in cols
    # chỉ mục nằm ngoài thư mục thư viện (không đồng bộ)
    assert db.library_dir() not in db.db_path().parents


def test_index_lost_or_corrupt_is_rebuilt_from_folders():
    pid = client.post("/api/projects", json=project()).json()["id"]
    db.db_path().unlink()
    assert [p["id"] for p in client.get("/api/projects").json()] == [pid]
    db.db_path().write_bytes(b"day khong phai sqlite")
    assert [p["id"] for p in client.get("/api/projects").json()] == [pid]
    assert client.get(f"/api/projects/{pid}").json()["tags"] == ["Bo cổ"]


def test_folder_synced_from_other_machine_appears_and_removed_disappears(tmp_path):
    pid = client.post("/api/projects", json=project()).json()["id"]
    [f] = folders()
    other = tmp_path / "copy"
    shutil.copytree(f, other)
    rec = json.loads((other / "pattern.json").read_text(encoding="utf-8"))
    rec.update(id="maykhac00001", name="Mẫu máy khác")
    (other / "pattern.json").write_text(json.dumps(rec), encoding="utf-8")
    shutil.move(str(other), str(db.library_dir() / "mau-may-khac-maykhac00001"))
    names = {p["name"] for p in client.get("/api/projects").json()}
    assert names == {"Bo cổ thử", "Mẫu máy khác"}
    # sửa file trên máy khác → chỉ mục cập nhật
    p2 = db.library_dir() / "mau-may-khac-maykhac00001" / "pattern.json"
    rec["name"] = "Đã sửa ở máy khác"
    p2.write_text(json.dumps(rec), encoding="utf-8")
    import os
    import time
    os.utime(p2, (time.time() + 5, time.time() + 5))
    assert {p["name"] for p in client.get("/api/projects").json()} == {"Bo cổ thử", "Đã sửa ở máy khác"}
    shutil.rmtree(db.library_dir() / "mau-may-khac-maykhac00001")
    assert [p["id"] for p in client.get("/api/projects").json()] == [pid]


def test_broken_or_foreign_folders_are_ignored():
    client.post("/api/projects", json=project())
    (db.library_dir() / "rac").mkdir()
    (db.library_dir() / "hong").mkdir()
    (db.library_dir() / "hong" / "pattern.json").write_text("{khong json", encoding="utf-8")
    assert len(client.get("/api/projects").json()) == 1


def test_update_keeps_thumb_and_delete_moves_to_trash():
    pid = client.post("/api/projects", json=project()).json()["id"]
    r = client.put(f"/api/projects/{pid}", json={"name": "Tên mới", "status": "Đã xuất"})
    assert r.json()["name"] == "Tên mới" and r.json()["thumb"] == PNG_1PX
    assert client.delete(f"/api/projects/{pid}").status_code == 204
    assert folders() == []
    trash = list((db.library_dir() / ".trash").iterdir())
    assert len(trash) == 1 and (trash[0] / "pattern.json").exists()
    assert client.get(f"/api/projects/{pid}").status_code == 404


def test_lock_warns_when_open_on_other_machine(monkeypatch):
    pid = client.post("/api/projects", json=project()).json()["id"]
    assert client.post(f"/api/projects/{pid}/lock").json() == {"ok": True}
    assert client.post(f"/api/projects/{pid}/lock").json() == {"ok": True}  # cùng máy mở lại
    monkeypatch.setattr(db, "_me", lambda: {"machine": "MAY-XUONG-2", "user": "tho"})
    r = client.post(f"/api/projects/{pid}/lock").json()
    assert r["ok"] is False and r["holder"]["machine"] != "MAY-XUONG-2"
    assert client.post(f"/api/projects/{pid}/lock", json={"force": True}).json() == {"ok": True}
    assert client.delete(f"/api/projects/{pid}/lock").status_code == 204
    assert db.read_lock(pid) is None
    assert client.post("/api/projects/khongco/lock").status_code == 404


def test_stale_lock_is_ignored(monkeypatch):
    pid = client.post("/api/projects", json=project()).json()["id"]
    client.post(f"/api/projects/{pid}/lock")
    f = db.project_folder(pid) / ".lock"
    lock = json.loads(f.read_text(encoding="utf-8"))
    lock.update(machine="MAY-CU", at=lock["at"] - db.LOCK_STALE_SECONDS - 10)
    f.write_text(json.dumps(lock), encoding="utf-8")
    assert client.post(f"/api/projects/{pid}/lock").json() == {"ok": True}


def test_storage_settings_change_library_dir(tmp_path):
    client.post("/api/projects", json=project())
    info = client.get("/api/settings/storage").json()
    assert info["count"] == 1 and info["library_dir"] == str(db.library_dir())
    assert client.put("/api/settings/storage", json={"library_dir": "tuong-doi"}).status_code == 400
    new = tmp_path / "Drive" / "KnitAI"
    r = client.put("/api/settings/storage", json={"library_dir": str(new)})
    assert r.status_code == 200 and r.json()["count"] == 0 and new.is_dir()
    assert json.loads(db.config_file().read_text(encoding="utf-8"))["library_dir"] == str(new)
    assert client.get("/api/projects").json() == []
    assert client.post("/api/settings/storage/reindex").json()["count"] == 0


def test_export_package_copied_into_pattern_folder():
    pid = client.post("/api/projects", json=project()).json()["id"]
    r = client.post("/api/export/package", json={
        "project_id": pid, "name": "Bo cổ thử", "gauge": "12G", "machine": "hq_pds",
        "grid": [[0, 1, 0, 1], [1, 0, 1, 0]], "palette": ["#112233", "#ffffff"]})
    assert r.status_code == 200
    saved = db.project_folder(pid) / "exports" / r.headers["x-package-name"]
    assert saved.read_bytes() == r.content
    assert client.get(f"/api/projects/{pid}").json()["status"] == "Đã xuất"


def _legacy_db(path):
    con = sqlite3.connect(path)
    con.executescript("""
        CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT, customer TEXT, gauge TEXT, piece TEXT, wcm REAL,
            hcm REAL, needles INTEGER, rows INTEGER, status TEXT, tags TEXT, origin TEXT, thumb TEXT, data TEXT,
            created REAL, updated REAL);
        CREATE TABLE patterns (id INTEGER PRIMARY KEY, name TEXT, gauge TEXT, rows INTEGER, needles INTEGER,
            grid TEXT, palette TEXT, thumbnail BLOB, parent_id INTEGER, created_at TEXT, updated_at TEXT);
        CREATE TABLE pattern_tags (pattern_id INTEGER, tag TEXT);
    """)
    con.execute("INSERT INTO projects VALUES ('old123', 'Mẫu cũ', '', '7G', 'body', 50, 60, 4, 3, 'Đã xuất',"
                " '[\"cũ\"]', '', ?, '{\"v\":1}', 1.0, 2.0)", (PNG_1PX,))
    con.execute("INSERT INTO patterns VALUES (7, 'Lưới cũ', '12G', 1, 2, '[[0,1]]', '[\"#000000\",\"#ffffff\"]',"
                " x'89504e47', NULL, '', '')")
    con.execute("INSERT INTO pattern_tags VALUES (7, 'caro')")
    con.commit()
    con.close()


def test_migrate_legacy_db_once(tmp_path):
    legacy = tmp_path / "old.db"
    _legacy_db(legacy)
    assert db.migrate_legacy_db(legacy) == 2
    lst = client.get("/api/projects").json()
    assert [(p["id"], p["status"], p["tags"]) for p in lst] == [("old123", "Đã xuất", ["cũ"])]
    assert client.get("/api/projects/old123").json()["data"] == {"v": 1}
    grid = client.get("/api/library").json()
    assert [(g["id"], g["tags"]) for g in grid] == [("lib7", ["caro"])]
    assert client.get("/api/library/lib7").json()["grid"] == [[0, 1]]
    assert db.migrate_legacy_db(legacy) == 0  # chỉ chạy một lần
    assert legacy.exists()  # không xóa DB cũ


def test_library_and_projects_share_one_store_but_separate_views():
    pid = client.post("/api/projects", json=project()).json()["id"]
    lid = client.post("/api/library", json={"name": "Lưới", "gauge": "7G", "grid": [[0]],
                                           "palette": ["#000000"]}).json()["id"]
    assert len(folders()) == 2
    assert [p["id"] for p in client.get("/api/projects").json()] == [pid]
    assert [p["id"] for p in client.get("/api/library").json()] == [lid]
    assert client.get(f"/api/library/{pid}").status_code == 404
    assert client.delete(f"/api/library/{pid}").status_code == 404
    assert client.get(f"/api/projects/{pid}").status_code == 200


def test_ai_config_lives_in_app_dir_not_library(monkeypatch):
    monkeypatch.delenv("KNITAI_AI_CONFIG_PATH", raising=False)
    p = providers.config_path()
    assert p.parent == db.app_dir() and db.library_dir() not in p.parents



def test_size_table_is_stored_with_the_library():
    from app.library import sizes

    empty = client.get("/api/settings/sizes").json()
    assert set(empty) == {"body", "polo", "cuff"} and empty["polo"]["M"] is None
    assert sizes.ratios("polo") is None

    r = client.put("/api/settings/sizes", json={"polo": {"S": 36, "M": 40, "L": 44, "XL": 48}, "cuff": {"M": 10}})
    assert r.status_code == 200 and r.json()["polo"]["XL"] == 48
    assert (db.library_dir() / "size-table.json").exists()
    assert sizes.ratios("polo") == {"S": 36 / 40 - 1, "M": 0.0, "L": 44 / 40 - 1, "XL": 48 / 40 - 1}
    assert sizes.ratios("cuff") is None  # not all four sizes
    assert client.put("/api/settings/sizes", json={"polo": {"M": -1}}).status_code == 422
    assert client.post("/api/settings/storage/reindex").json()["count"] == 0


def test_mannequin_table_keeps_standard_and_entered_cells():
    empty = client.get("/api/settings/bodies").json()
    assert empty["std"] == "vn" and empty["eu"]["nu"]["M"] == {}

    r = client.put("/api/settings/bodies", json={"std": "eu", "eu": {"nu": {"M": {"chest": 86, "waist": 500, "x": 1}}}})
    assert r.status_code == 200 and r.json()["std"] == "eu" and r.json()["eu"]["nu"]["M"] == {"chest": 86}
    assert (db.library_dir() / "body-table.json").exists()
    assert client.get("/api/settings/bodies").json()["vn"]["nam"]["XL"] == {}
    assert client.put("/api/settings/bodies", json={"std": "cn"}).json()["std"] == "vn"


def test_saved_people_move_into_the_library_without_losing_anyone():
    an = {"name": "An", "sex": "nu", "size": {"chest": 88}}
    assert client.get("/api/settings/people").json() == []
    assert client.post("/api/settings/people", json=an).json() == [an]

    other = {**an, "size": {"chest": 92}}
    got = client.post("/api/settings/people/adopt", json=[an, other]).json()
    assert [p["name"] for p in got] == ["An", "An (2)"]
    assert client.post("/api/settings/people/adopt", json=[an, other]).json() == got  # moving twice adds nothing
    assert client.post("/api/settings/people/forget", json={"name": "An"}).json() == [got[1]]

    (db.library_dir() / "people.json").write_text("{broken", encoding="utf-8")
    assert client.post("/api/settings/people", json=an).status_code == 400
    assert (db.library_dir() / "people.json").read_text(encoding="utf-8") == "{broken"
