import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app

client = TestClient(app)

PAL = ["#ffffff", "#c8102e", "#0033a0"]
GRID = [[0, 1, 0, 1], [1, 0, 1, 0], [2, 2, 0, 0]]


@pytest.fixture(autouse=True)
def _db(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_DB_PATH", str(tmp_path / "t.db"))


def make(name="Mẫu A", gauge="7G", tags=("hình học",), grid=GRID, palette=PAL):
    r = client.post("/api/library", json={"name": name, "gauge": gauge, "grid": grid,
                                          "palette": palette, "tags": list(tags)})
    assert r.status_code == 201, r.text
    return r.json()


def test_create_get_roundtrip():
    p = make()
    assert (p["rows"], p["needles"]) == (3, 4)
    got = client.get(f"/api/library/{p['id']}").json()
    assert got["grid"] == GRID and got["palette"] == PAL and got["tags"] == ["hình học"]
    assert got["parent_id"] is None


def test_thumbnail_is_png_with_grid_colours():
    p = make()
    r = client.get(p["thumbnail_url"])
    assert r.headers["content-type"] == "image/png"
    img = Image.open(io.BytesIO(r.content)).convert("RGB")
    assert img.size[0] % 4 == 0 and img.size[1] % 3 == 0
    sx, sy = img.size[0] // 4, img.size[1] // 3
    assert img.getpixel((sx // 2, sy // 2)) == (255, 255, 255)         # ô (0,0) màu 0
    assert img.getpixel((sx + sx // 2, sy // 2)) == (200, 16, 46)      # ô (0,1) màu 1
    assert img.getpixel((sx // 2, 2 * sy + sy // 2)) == (0, 51, 160)   # ô (2,0) màu 2


def test_validation_errors():
    base = {"name": "x", "gauge": "7G", "grid": GRID, "palette": PAL}
    assert client.post("/api/library", json={**base, "gauge": "14G"}).status_code == 422
    assert client.post("/api/library", json={**base, "palette": PAL[:2]}).status_code == 422  # index 2
    assert client.post("/api/library", json={**base, "grid": [[0, 1], [0]]}).status_code == 422
    assert client.post("/api/library", json={**base, "palette": ["red", "#fff", "#000"]}).status_code == 422
    assert client.post("/api/library", json={**base, "grid": [[-1, 0]]}).status_code == 422


def test_filter_by_gauge_tags_and_name():
    a = make("Caro đỏ", "7G", ("hình học", "jacquard"))
    b = make("Bo 1x1", "12G", ("bo",))
    c = make("Chữ đậm", "12G", ("chữ", "jacquard"))
    ids = lambda r: {x["id"] for x in r.json()}
    assert ids(client.get("/api/library")) == {a["id"], b["id"], c["id"]}
    assert ids(client.get("/api/library", params={"gauge": "12G"})) == {b["id"], c["id"]}
    assert ids(client.get("/api/library", params={"tag": "jacquard"})) == {a["id"], c["id"]}
    assert ids(client.get("/api/library", params={"tag": ["jacquard", "chữ"]})) == {c["id"]}
    assert ids(client.get("/api/library", params={"gauge": "7G", "tag": "jacquard"})) == {a["id"]}
    assert ids(client.get("/api/library", params={"q": "bo"})) == {b["id"]}
    assert ids(client.get("/api/library", params={"q": "%"})) == set()  # ký tự đại diện bị escape
    listing = client.get("/api/library").json()
    assert "grid" not in listing[0]
    tags = {t["tag"]: t["count"] for t in client.get("/api/library/tags").json()}
    assert tags["jacquard"] == 2 and tags["bo"] == 1


def test_patch_updates_and_rebuilds_thumbnail():
    p = make()
    old = client.get(p["thumbnail_url"]).content
    r = client.patch(f"/api/library/{p['id']}",
                     json={"name": "Mới", "tags": ["B", " b ", "a"], "grid": [[2, 2], [1, 1]]})
    assert r.status_code == 200
    j = r.json()
    assert j["name"] == "Mới" and j["tags"] == ["a", "b"] and (j["rows"], j["needles"]) == (2, 2)
    assert client.get(p["thumbnail_url"]).content != old
    # lưới mới vượt bảng màu hiện có → 422
    assert client.patch(f"/api/library/{p['id']}", json={"grid": [[5]]}).status_code == 422


def test_duplicate_keeps_data_and_links_parent():
    p = make("Gốc", tags=("a", "b"))
    r = client.post(f"/api/library/{p['id']}/duplicate")
    assert r.status_code == 201
    d = r.json()
    assert d["id"] != p["id"] and d["parent_id"] == p["id"]
    assert d["name"] == "Gốc (bản sao)" and d["grid"] == GRID and d["tags"] == ["a", "b"]
    # sửa bản sao không ảnh hưởng bản gốc
    client.patch(f"/api/library/{d['id']}", json={"grid": [[0]]})
    assert client.get(f"/api/library/{p['id']}").json()["grid"] == GRID
    named = client.post(f"/api/library/{p['id']}/duplicate", json={"name": "Biến tấu"}).json()
    assert named["name"] == "Biến tấu"


def test_delete_and_404s():
    p = make()
    assert client.delete(f"/api/library/{p['id']}").status_code == 204
    for r in (client.get(f"/api/library/{p['id']}"), client.get(f"/api/library/{p['id']}/thumbnail"),
              client.patch(f"/api/library/{p['id']}", json={"name": "x"}),
              client.delete(f"/api/library/{p['id']}"),
              client.post(f"/api/library/{p['id']}/duplicate")):
        assert r.status_code == 404
