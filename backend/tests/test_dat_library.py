"""Mẫu .DAT có sẵn trong thư viện (kind "dat"): nạp, lọc nguồn, tải file, lưu bản sửa không ghi đè."""

import json
from pathlib import Path

from app import db
from app.main import app
from engine import dat_text
from fastapi.testclient import TestClient

from tests.test_dat_text import bed, drawing

client = TestClient(app)
COLLAR = Path(__file__).parent / "fixtures" / "knitpaint_dat" / "g02_3_polo_collar_12g_8bit_idx1_kp.DAT"
APP_PROJECT = {"name": "Mẫu vẽ", "customer": "", "gauge": "12G", "piece": "polo", "wcm": 40, "hcm": 8,
               "needles": 4, "rows": 3, "tags": [], "origin": "test", "thumb": "",
               "data": {"base": [[0, 1, 0, 1]] * 3, "pal": ["#112233", "#ffffff"]}}


def _import(**form):
    data = {"name": "Bo cổ polo cũ", "gauge": "12G", "customer": "Khách A", "tags": "Bo cổ, polo", "verified": "true", **form}
    return client.post("/api/projects/import-dat", data=data,
                       files={"file": ("BO-CO.DAT", COLLAR.read_bytes(), "application/octet-stream")})


def test_import_keeps_source_file_and_lists_by_source():
    r = _import()
    assert r.status_code == 201, r.text
    rec = r.json()
    assert rec["kind"] == "dat" and rec["piece"] == "free" and rec["tags"][0] == ".DAT"
    assert rec["thumb"].startswith("data:image/png;base64,")
    info = rec["data"]["dat"]
    assert info["filename"] == "BO-CO.DAT" and info["versions"] == [] and info["pieces"] and info["verified"] is True
    folder = db.project_folder(rec["id"])
    assert (folder / "source.DAT").read_bytes() == COLLAR.read_bytes()
    assert "dat" in json.loads((folder / "pattern.json").read_text(encoding="utf-8"))["data"]

    app_id = client.post("/api/projects", json=APP_PROJECT).json()["id"]
    ids = lambda kind: {p["id"] for p in client.get(f"/api/projects?kind={kind}" if kind else "/api/projects").json()}
    assert ids(None) == {app_id}  # mặc định chỉ mẫu vẽ: Tạo mẫu mới › Từ thư viện không thấy mẫu .DAT
    assert ids("app") == {app_id}
    assert ids("dat") == {rec["id"]}
    assert ids("all") == {app_id, rec["id"]}
    assert {p["kind"] for p in client.get("/api/projects?kind=all").json()} == {"app", "dat"}


def test_name_defaults_to_file_name_and_bad_file_is_refused():
    assert _import(name="").json()["name"] == "BO-CO"
    r = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                    files={"file": ("x.DAT", b"khong phai dat", "application/octet-stream")})
    assert r.status_code == 422
    assert client.post("/api/projects/import-dat", data={"gauge": "12G"},
                       files={"file": ("x.DAT", b"", "application/octet-stream")}).status_code == 400


def test_download_and_versions_never_overwrite():
    src = drawing(bed())
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO-CO.DAT", src, "application/octet-stream")}).json()["id"]
    r = client.get(f"/api/projects/{pid}/dat")
    assert r.status_code == 200 and r.content == src
    assert "BO-CO.DAT" in r.headers["content-disposition"]

    new = dat_text.write_text(r.content, "KIM").data
    for n in (1, 2):
        v = client.post(f"/api/projects/{pid}/dat/versions", data={"label": f"chữ KIM {n}"},
                        files={"file": ("x.DAT", new, "application/octet-stream")})
        assert v.status_code == 201, v.text
        assert len(v.json()["data"]["dat"]["versions"]) == n
    folder = db.project_folder(pid)
    assert (folder / "source.DAT").read_bytes() == src
    assert sorted(p.name for p in (folder / "versions").iterdir()) == ["BO-CO-v1.DAT", "BO-CO-v2.DAT"]
    assert client.get(f"/api/projects/{pid}/dat?version=2").content == new
    assert client.get(f"/api/projects/{pid}/dat?version=3").status_code == 422


def test_version_records_its_own_size_and_item_must_be_dat():
    # Ghi chữ trả file chỉ một mảnh (khác khổ bản gốc): bản vẫn lưu được, tự ghi khổ của nó.
    pid = _import().json()["id"]
    other = (COLLAR.parent / "g03_2_calibration_8bit_idx1_kp.DAT").read_bytes()
    r = client.post(f"/api/projects/{pid}/dat/versions", files={"file": ("x.DAT", other, "application/octet-stream")})
    assert r.status_code == 201, r.text
    v = r.json()["data"]["dat"]["versions"][0]
    assert v["width"] > 0 and v["height"] > 0 and "pieces" in v
    bad = client.post(f"/api/projects/{pid}/dat/versions", files={"file": ("x.DAT", b"hong", "application/octet-stream")})
    assert bad.status_code == 422
    app_id = client.post("/api/projects", json=APP_PROJECT).json()["id"]
    assert client.get(f"/api/projects/{app_id}/dat").status_code == 422
    assert client.get("/api/projects/khongco/dat").status_code == 404


def test_delete_moves_dat_folder_to_trash():
    pid = _import().json()["id"]
    assert client.delete(f"/api/projects/{pid}").status_code == 204
    trash = db.library_dir() / ".trash"
    [f] = list(trash.iterdir())
    assert (f / "source.DAT").exists()
