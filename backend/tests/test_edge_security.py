"""QA: edge cases and security checks across upload, library, export, subpatterns."""
import io
import zipfile

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app

client = TestClient(app, raise_server_exceptions=False)
PAL = ["#ffffff", "#c8102e"]


@pytest.fixture(autouse=True)
def _db(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_DB_PATH", str(tmp_path / "t.db"))


def _png(w, h, color=(255, 0, 0)):
    b = io.BytesIO()
    Image.new("RGB", (w, h), color).save(b, "PNG")
    return b.getvalue()


def _upload(data, name="x.png", **kw):
    form = {"preset_id": "7G", "needles": "20", **kw}
    return client.post("/api/grid/from-image", files={"file": (name, data, "image/png")}, data=form)


# --- upload ảnh ---
def test_upload_too_large():
    assert _upload(b"0" * (10 * 1024 * 1024 + 1)).status_code == 413


@pytest.mark.parametrize("data", [b"", b"not an image", _png(10, 10)[:30]])
def test_upload_corrupt(data):
    assert _upload(data).status_code == 400


def test_upload_hostile_filename_ignored():
    r = _upload(_png(40, 40), name="../../etc/passwd\x00.png")
    assert r.status_code == 200


def test_upload_1px_and_single_colour():
    for size in [(1, 1), (50, 1), (1, 50)]:
        r = _upload(_png(*size))
        assert r.status_code == 200, (size, r.text)
        assert len(r.json()["palette"]) == 1


def test_upload_unknown_preset_and_bad_needles():
    assert client.post("/api/grid/from-image", files={"file": ("a.png", _png(5, 5), "image/png")},
                       data={"preset_id": "99G", "needles": "10"}).status_code == 404
    assert _upload(_png(5, 5), needles="0").status_code == 422


# --- grid/check biên ---
def test_check_huge_colour_index_does_not_crash():
    r = client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0, 10**9]]})
    assert r.status_code < 500


def test_check_empty_and_ragged():
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": []}).status_code == 422
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[]]}).status_code == 422
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0], [0, 1]]}).status_code == 422


def test_check_1x1_and_single_row():
    for g in ([[0]], [[0, 1, 0, 1]]):
        assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": g}).status_code == 200


# --- thư viện ---
def _create(**over):
    body = {"name": "A", "gauge": "7G", "grid": [[0]], "palette": ["#ffffff"], "tags": []}
    body.update(over)
    return client.post("/api/library", json=body)


def test_library_unknown_id():
    for call in (lambda: client.get("/api/library/999"), lambda: client.get("/api/library/999/thumbnail"),
                 lambda: client.delete("/api/library/999"), lambda: client.post("/api/library/999/duplicate"),
                 lambda: client.patch("/api/library/999", json={"name": "x"})):
        assert call().status_code == 404


def test_library_special_chars_in_name_and_tags():
    nasty = "<script>alert(1)</script>'; DROP TABLE patterns;--"
    r = _create(name=nasty, tags=[nasty, "%", "_", "\\"])
    assert r.status_code == 201
    pid = r.json()["id"]
    assert client.get(f"/api/library/{pid}").json()["name"] == nasty
    # tìm bằng ký tự đại diện LIKE không được khớp mọi thứ
    _create(name="plain")
    assert [p["name"] for p in client.get("/api/library", params={"q": "%"}).json()] == []
    assert [p["name"] for p in client.get("/api/library", params={"q": "_"}).json()] == []
    assert client.get("/api/library", params={"tag": "' OR 1=1 --"}).json() == []
    assert len(client.get("/api/library").json()) == 2  # bảng còn nguyên


def test_library_1x1_single_colour_thumbnail():
    pid = _create().json()["id"]
    r = client.get(f"/api/library/{pid}/thumbnail")
    assert r.status_code == 200 and Image.open(io.BytesIO(r.content)).size[0] >= 1


def test_library_rejects_bad_input():
    assert _create(grid=[]).status_code == 422
    assert _create(grid=[[]]).status_code == 422
    assert _create(grid=[[1]]).status_code == 422          # chỉ số ngoài bảng màu
    assert _create(grid=[[-1]]).status_code == 422
    assert _create(palette=["red"]).status_code == 422
    assert _create(gauge="99G").status_code == 422
    assert _create(name="").status_code == 422


def test_library_patch_grid_only_rejects_negative_index():
    pid = _create().json()["id"]
    r = client.patch(f"/api/library/{pid}", json={"grid": [[-1]]})
    assert r.status_code == 422, r.text


def test_library_patch_grid_only_rejects_index_outside_palette():
    pid = _create().json()["id"]
    assert client.patch(f"/api/library/{pid}", json={"grid": [[5]]}).status_code == 422


def test_library_patch_palette_shrink_rejected():
    pid = _create(grid=[[0, 1]], palette=PAL).json()["id"]
    assert client.patch(f"/api/library/{pid}", json={"palette": ["#000000"]}).status_code == 422


# --- export ---
def _sheet_body(**over):
    b = {"preset_id": "7G", "grid": [[0, 1], [1, 0]], "palette": PAL, "title": "t"}
    b.update(over)
    return b


def test_techsheet_html_escapes_title():
    r = client.post("/api/export/techsheet", json=_sheet_body(title="<script>alert(1)</script>\"onerror=x"))
    assert r.status_code == 200
    assert "<script>alert(1)</script>" not in r.text
    assert "&lt;script&gt;" in r.text


def test_pack_hostile_title_safe_filename_and_entries():
    r = client.post("/api/export/pack", json=_sheet_body(title="../../evil\r\nX-Injected: 1"))
    assert r.status_code == 200
    assert "\n" not in r.headers["content-disposition"]
    for n in zipfile.ZipFile(io.BytesIO(r.content)).namelist():
        assert "/" not in n and ".." not in n and "\\" not in n


def test_export_1x1_single_colour_and_unknown_preset():
    r = client.post("/api/export/pack", json=_sheet_body(grid=[[0]], palette=["#ffffff"]))
    assert r.status_code == 200
    assert client.post("/api/export/pack", json=_sheet_body(preset_id="x")).status_code == 404


def test_export_bad_inputs():
    assert client.post("/api/export/pack", json=_sheet_body(grid=[[2]])).status_code == 422
    assert client.post("/api/export/pack", json=_sheet_body(palette=["#fff"])).status_code == 422
    assert client.post("/api/export/pack", json=_sheet_body(profiles=["nope"])).status_code == 422


# --- mẫu con ---
def test_subpattern_unknown_id_and_bad_insert():
    assert client.get("/api/subpatterns/khong-co").status_code == 404
    assert client.post("/api/subpatterns/khong-co/insert",
                       json={"grid": [[0]], "row": 0, "needle": 0, "colors": [0]}).status_code == 404


def test_subpattern_insert_output_is_bounded():
    sid = client.get("/api/subpatterns").json()[0]["id"]
    n = len(client.get(f"/api/subpatterns/{sid}").json()["slots"])
    r = client.post(f"/api/subpatterns/{sid}/insert", json={
        "grid": [[0]], "row": 0, "needle": 0, "colors": [1] * n, "repeat_x": 200, "repeat_y": 200,
        "clip": True})
    assert r.status_code == 200
    assert r.json()["placed"]["rows"] * r.json()["placed"]["needles"] <= 1


# --- khóa API không lộ ---
def test_no_secret_in_responses(monkeypatch):
    secret = "sk-SECRET-1234567890"
    for k in ("ANTHROPIC_API_KEY", "GEMINI_API_KEY", "OPENAI_API_KEY"):
        monkeypatch.setenv(k, secret)
    outs = [client.get("/api/health").text, client.get("/api/machines").text,
            client.get("/api/library").text, client.get("/api/subpatterns").text,
            client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0, "x"]]}).text,
            client.post("/api/export/pack", json=_sheet_body(grid=[[9]])).text]
    assert all(secret not in o for o in outs)


def test_from_image_endpoint_runs_in_threadpool():
    import inspect
    from app.api.grid import grid_from_image
    assert not inspect.iscoroutinefunction(grid_from_image)


def test_upload_pixel_bomb_rejected_before_decode():
    r = _upload(_png(7000, 7000))  # 49 MP, PNG nén rất nhỏ
    assert r.status_code == 413 and "điểm ảnh" in r.json()["detail"]
