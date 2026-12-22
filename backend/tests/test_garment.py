"""Áo 3D trong thư viện (kind "garment") và gói xuất cả áo (mỗi mảnh một .DAT)."""

import io
import zipfile

import pytest
from app.main import app
from engine.dat_io import read_dat
from engine.dat_layers import read_layers
from fastapi.testclient import TestClient

client = TestClient(app)
PNG = "data:image/png;base64,iVBORw0KGgo="


def _project(**kw):
    return {"name": "Áo thử", "gauge": "12G", "piece": "body", "wcm": 50, "hcm": 62, "needles": 235, "rows": 415,
            "tags": ["Áo 3D"], "data": {"v": 1, "garment": {"id": "a"}}, **kw}


def test_garment_kind_is_listed_apart_and_can_change_gauge():
    g = client.post("/api/projects", json=_project(kind="garment")).json()
    a = client.post("/api/projects", json=_project(name="Vẽ kỹ thuật")).json()
    ids = lambda kind: {r["id"]: r for r in client.get("/api/projects", params={"kind": kind}).json()}  # noqa: E731
    assert g["kind"] == "garment" and a["kind"] == "app"
    assert g["id"] in ids("garment") and a["id"] not in ids("garment")
    assert g["id"] not in ids("app") and {g["id"], a["id"]} <= set(ids("all"))
    r = client.put(f"/api/projects/{g['id']}", json={"gauge": "7G", "data": {"v": 1, "garment": {"id": "b"}}}).json()
    assert r["gauge"] == "7G" and r["kind"] == "garment" and r["data"]["garment"]["id"] == "b"
    assert ids("garment")[g["id"]]["gauge"] == "7G"
    assert client.post("/api/projects", json=_project(kind="dat")).status_code == 422


def _piece(name, count=1, **kw):
    grid = [[(r // 3 + c // 3) % 2 for c in range(30)] for r in range(24)]
    return {"name": f"Áo M {name}", "piece": name, "gauge": "12G", "grid": grid, "stitches": [[1] * 30 for _ in grid],
            "palette": ["#8e2430", "#efe6d2"], "color_names": ["Đỏ", "Kem"], "count": count, **kw}


def test_garment_package_has_one_dat_per_piece():
    pid = client.post("/api/projects", json=_project(kind="garment")).json()["id"]
    body = {"project_id": pid, "name": "Áo", "size": "M", "gauge": "12G", "mockup_png": PNG,
            "pieces": [_piece("Thân trước"), _piece("Tay", 2)]}
    res = client.post("/api/export/garment", json=body)
    assert res.status_code == 200, res.text
    z = zipfile.ZipFile(io.BytesIO(res.content))
    dats = [n for n in z.namelist() if n.endswith(".DAT")]
    assert dats == ["12G-AOMTHANTRUOC/12G-AOMTHANTRUOC.DAT", "12G-AOMTAY/12G-AOMTAY.DAT"]
    assert (read_layers(read_dat(z.read(dats[0]))).colors == body["pieces"][0]["grid"]).all()
    note = z.read("danh-sach-manh.txt").decode("utf-8-sig")
    assert "Tay: dệt 2 chiếc" in note and "ao-3d.png" in z.namelist()
    assert client.get(f"/api/projects/{pid}").json()["status"] == "Đã xuất"


@pytest.mark.parametrize("change, text", [
    (lambda p: p.update(name="Áo M Thân trước"), "trùng tên"),
    (lambda p: p.update(gauge="7G"), "Tay: khác cỡ kim"),
    (lambda p: p.update(palette=["#8e2430"]), "Tay: Lưới có mã màu"),
])
def test_garment_package_names_the_bad_piece(change, text):
    pieces = [_piece("Thân trước"), _piece("Tay")]
    change(pieces[1])
    res = client.post("/api/export/garment", json={"name": "Áo", "gauge": "12G", "pieces": pieces})
    assert res.status_code == 422 and text in res.json()["detail"]
