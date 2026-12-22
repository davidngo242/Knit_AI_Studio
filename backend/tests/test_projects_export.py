import io
import json
import zipfile

import pytest
from app.main import app
from engine.bmp_export import read_bmp_info
from fastapi.testclient import TestClient

client = TestClient(app)

PNG_1PX = ("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")


@pytest.fixture(autouse=True)
def tmp_db(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_DB_PATH", str(tmp_path / "t.db"))


def project(**kw):
    p = {"name": "Bo cổ thử", "customer": "Khách A", "gauge": "12G", "piece": "polo", "wcm": 40, "hcm": 8,
         "needles": 4, "rows": 3, "tags": ["Bo cổ"], "origin": "test", "thumb": PNG_1PX,
         "data": {"base": [[0, 1, 0, 1]] * 3, "pal": ["#112233", "#ffffff"]}}
    p.update(kw)
    return p


def test_project_crud_roundtrip():
    r = client.post("/api/projects", json=project())
    assert r.status_code == 201
    pid = r.json()["id"]
    assert r.json()["status"] == "Nháp"

    lst = client.get("/api/projects").json()
    assert [p["id"] for p in lst] == [pid] and "data" not in lst[0]

    full = client.get(f"/api/projects/{pid}").json()
    assert full["data"]["pal"] == ["#112233", "#ffffff"] and full["tags"] == ["Bo cổ"]

    up = client.put(f"/api/projects/{pid}", json={"name": "Đổi tên", "data": {"x": 1}}).json()
    assert up["name"] == "Đổi tên" and up["data"] == {"x": 1} and up["updated"] >= full["updated"]

    assert client.delete(f"/api/projects/{pid}").status_code == 204
    assert client.get(f"/api/projects/{pid}").status_code == 404
    assert client.delete(f"/api/projects/{pid}").status_code == 404


def test_project_filters_and_sort():
    client.post("/api/projects", json=project(name="Bông tuyết", gauge="7G", piece="body"))
    client.post("/api/projects", json=project(name="An Phát logo", customer="Cty Hải Âu"))
    assert [p["name"] for p in client.get("/api/projects?sort=name").json()] == ["An Phát logo", "Bông tuyết"]
    assert [p["name"] for p in client.get("/api/projects?gauge=7G").json()] == ["Bông tuyết"]
    assert [p["name"] for p in client.get("/api/projects?q=hải").json()] == ["An Phát logo"]
    assert client.get("/api/projects?q=khong-co").json() == []


def test_project_rejects_bad_input():
    assert client.post("/api/projects", json=project(gauge="14G")).status_code == 422
    assert client.post("/api/projects", json=project(thumb="javascript:alert(1)")).status_code == 422
    assert client.post("/api/projects", json=project(name="")).status_code == 422


@pytest.mark.parametrize("piece", ["polo", "cuff", "body", "vest", "uneck", "vneck",
                                   "front", "back", "sleeve", "placket", "hemband", "scarf", "free"])
def test_project_accepts_every_wizard_piece(piece):
    """AG-024: every PieceId of the frontend Wizard must be accepted by POST /api/projects."""
    r = client.post("/api/projects", json=project(piece=piece))
    assert r.status_code == 201
    assert client.get(f"/api/projects/{r.json()['id']}").json()["piece"] == piece


@pytest.mark.parametrize("piece", ["collar", "blanket", "", "FRONT"])
def test_project_rejects_unknown_piece(piece):
    assert client.post("/api/projects", json=project(piece=piece)).status_code == 422


def test_project_patch_updates_size_fields():
    """AG-040: PUT must apply needles/rows/wcm/hcm (Studio insert/delete rows or needles) to file and index."""
    pid = client.post("/api/projects", json=project()).json()["id"]
    body = {"name": "Bo cổ thử", "wcm": 50.5, "hcm": 10, "needles": 5, "rows": 4,
            "data": {"base": [[0, 1, 0, 1, 0]] * 4, "pal": ["#112233", "#ffffff"]}}
    up = client.put(f"/api/projects/{pid}", json=body)
    assert up.status_code == 200
    for rec in (up.json(), client.get(f"/api/projects/{pid}").json(),
                next(p for p in client.get("/api/projects").json() if p["id"] == pid)):
        assert (rec["wcm"], rec["hcm"], rec["needles"], rec["rows"]) == (50.5, 10, 5, 4)


@pytest.mark.parametrize("bad", [{"needles": 0}, {"rows": 4001}, {"wcm": 0}, {"hcm": -1}, {"wcm": 201},
                                 {"needles": 2001}, {"thumb": "javascript:alert(1)"}])
def test_project_patch_rejects_bad_input(bad):
    pid = client.post("/api/projects", json=project()).json()["id"]
    assert client.put(f"/api/projects/{pid}", json=bad).status_code == 422
    rec = client.get(f"/api/projects/{pid}").json()
    assert (rec["wcm"], rec["hcm"], rec["needles"], rec["rows"]) == (40, 8, 4, 3)


def test_project_patch_rejects_oversized_data(monkeypatch):
    from app.api import projects as api_projects
    monkeypatch.setattr(api_projects, "MAX_DATA_CHARS", 50)
    pid = client.post("/api/projects", json=project(data={})).json()["id"]
    assert client.put(f"/api/projects/{pid}", json={"data": {"x": "y" * 100}}).status_code == 422


def pkg(**kw):
    p = {"name": "Bo cổ An Phát", "gauge": "12G", "machine": "hq_pds", "wcm": 40, "hcm": 8,
         "grid": [[-1, 0, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]], "palette": ["#1f3a5f", "#efe6d2"],
         "color_names": ["Xanh navy", "Kem"], "yarn_codes": ["NV-10", ""], "float_limit": 6,
         "mockup_png": PNG_1PX}
    p.update(kw)
    return p


def test_export_package_contents():
    r = client.post("/api/export/package", json=pkg())
    assert r.status_code == 200, r.text
    assert r.headers["content-type"] == "application/zip"
    assert r.headers["x-package-name"] == "12G-BOCOANPHAT.zip"
    z = zipfile.ZipFile(io.BytesIO(r.content))
    names = set(z.namelist())
    assert names == {"12G-BOCOANPHAT.DAT", "12G-BOCOANPHAT.bmp", "12G-BOCOANPHAT-phieu-thong-so.pdf",
                     "12G-BOCOANPHAT-luoi.json", "12G-BOCOANPHAT-mockup.png"}
    bmp = z.read("12G-BOCOANPHAT.bmp")
    info = read_bmp_info(bmp)
    assert (info.width, info.height, info.bit_depth) == (4, 3, 8)
    # hàng 0 (trên cùng) được ghi cuối; mã bắt đầu từ 1 (0 = ô trống ở KnitPaint, G0); ô ngoài mảnh mang mã 3
    stride = 4
    top_row = bmp[info.pixel_offset + 2 * stride: info.pixel_offset + 2 * stride + 4]
    assert list(top_row) == [3, 1, 2, 1]
    assert z.read("12G-BOCOANPHAT-phieu-thong-so.pdf").startswith(b"%PDF")
    data = json.loads(z.read("12G-BOCOANPHAT-luoi.json"))
    assert data["outside_index"] == 2 and data["outside_code"] == 3 and data["code_offset"] == 1 and data["sheet"]["colours"][0]["stitches"] == 8


def test_export_marks_project_exported():
    pid = client.post("/api/projects", json=project()).json()["id"]
    assert client.post("/api/export/package", json=pkg(project_id=pid)).status_code == 200
    assert client.get(f"/api/projects/{pid}").json()["status"] == "Đã xuất"


@pytest.mark.parametrize("bad, msg", [
    ({"grid": [[0, 1], [0]]}, "cùng số kim"),
    ({"grid": [[0, 5]]}, "ngoài bảng màu"),
    ({"grid": [[-1, -1]]}, "không có mũi"),
    ({"palette": ["red", "#ffffff"]}, "Màu không hợp lệ"),
    ({"grid": [[0, 1, 2, 3, 4]], "palette": ["#000000", "#111111", "#222222", "#333333", "#444444"]}, "vượt 4 cò"),
    ({"grid": [[0] * 900]}, "vượt khổ máy"),
    ({"mockup_png": "data:image/png;base64,@@@"}, "hỏng"),
])
def test_export_rejects_invalid(bad, msg):
    r = client.post("/api/export/package", json=pkg(**bad))
    assert r.status_code == 422
    assert msg in r.text


def test_machines_expose_bed_needles():
    m = {p["id"]: p for p in client.get("/api/machines").json()}
    assert m["7G"]["bed_needles"]["value"] == 336 and m["12G"]["bed_needles"]["value"] == 576
    for g in ("7G", "12G"):
        mc = {x["model"]: x for x in m[g]["machines"]}
        assert set(mc) == {"JINHAO (Jomda) GD-H122S", "WEI HUAN WSG122SV"}
        gd, wh = mc["JINHAO (Jomda) GD-H122S"], mc["WEI HUAN WSG122SV"]
        assert (gd["width_inch"], gd["width_cm"], gd["max_yarn_carriers"], gd["max_racking_inch"]) == (48, 122, 16, 2)
        # WSG122SV: 8 yarn carrier rails from the machine photo; GD-H122S numbers must not be copied over.
        assert (wh["width_inch"], wh["width_cm"], wh["yarn_carrier_rails"]) == (48, 122, 8)
        assert wh["max_yarn_carriers"] is None and wh["max_racking_inch"] is None
        assert m[g]["bed_needles"]["value"] == 48 * m[g]["needles_per_inch"] and m[g]["bed_needles"]["pending_workshop"]


def test_package_sheet_has_optional_yarn_type():
    import numpy as np
    from app.api.export import _sheet_html
    from engine.export_pack import build_package_sheet

    def sheet(**kw):
        return build_package_sheet(
            name="Mẫu", machine="HQ-PDS", gauge="12G", grid=np.zeros((2, 3), dtype=int), palette_hex=["#112233"],
            color_names=["Chàm"], yarn_codes=["NV-10"], wales_per_10cm=47, courses_per_10cm=67, pending=True, **kw)

    assert "Loại sợi" not in _sheet_html(sheet(), "00:00")
    html = _sheet_html(sheet(yarn_type="Cotton chải kỹ"), "00:00")
    assert "Loại sợi" in html and "Cotton chải kỹ" in html and "NV-10" in html


def test_export_package_pdf_with_yarn_type():
    r = client.post("/api/export/package", json=pkg(yarn_type="Cotton chải kỹ"))
    assert r.status_code == 200, r.text
    z = zipfile.ZipFile(io.BytesIO(r.content))
    assert z.read("12G-BOCOANPHAT-phieu-thong-so.pdf").startswith(b"%PDF")
    assert json.loads(z.read("12G-BOCOANPHAT-luoi.json"))["sheet"]["yarn_type"] == "Cotton chải kỹ"


def test_export_name_follows_workshop_convention():
    from engine.export_pack import export_basename

    assert export_basename("12G", "A1", "Tay trên") == "12G-A1-TAYTREN"
    assert export_basename("7G", "", "Áo len đỏ") == "7G-AOLENDO"
    assert export_basename("12G", "a 1/2", "!!!") == "12G-A12"
    r = client.post("/api/export/package", json=pkg(code="A1", name="Tay trên"))
    assert r.status_code == 200, r.text
    assert r.headers["x-package-name"] == "12G-A1-TAYTREN.zip"
    assert "12G-A1-TAYTREN.bmp" in zipfile.ZipFile(io.BytesIO(r.content)).namelist()


def test_sheet_html_footer_follows_profile_confirmation():
    """BUG-003: the sheet must not say 'untested' for a profile that G0 confirmed (apex3)."""
    import numpy as np
    from app.api.export import _sheet_html
    from engine.export_pack import build_package_sheet
    sheet = build_package_sheet(
        name="t", customer="", yarn_type="", piece="body", machine="m", gauge="12G",
        grid=np.zeros((2, 2), dtype=int), palette_hex=["#000000"], color_names=["a"], yarn_codes=[""],
        wales_per_10cm=47, courses_per_10cm=67, pending=False, size_cm=None, float_limit=5,
        float_count=0, warnings=[], origin="", code_offset=1)
    untested = _sheet_html(sheet, "t", False)
    tested = _sheet_html(sheet, "t", True)
    assert "chưa nạp thử" in untested
    assert "chưa nạp thử" not in tested and "nạp thử thành công" in tested


def test_frontend_bmp_index_offset_matches_profiles():
    """BUG-003: ExportView shows 'outside code = colours + BMP_INDEX_OFFSET'; keep it equal to every profile offset."""
    import re
    from pathlib import Path

    from engine.bmp_export import EXPORT_PROFILES
    src = (Path(__file__).resolve().parents[2] / "frontend/src/lib/knit/constants.ts").read_text(encoding="utf-8")
    m = re.search(r"export const BMP_INDEX_OFFSET = (\d+);", src)
    assert m, "BMP_INDEX_OFFSET missing in constants.ts"
    assert {p.index_offset for p in EXPORT_PROFILES.values()} == {int(m.group(1))}


def test_package_refuses_a_grid_with_separate_pieces():
    grid = [[0, 0, 0, -1, -1, 0, 0, 0]] * 6
    r = client.post("/api/export/package", json=pkg(grid=grid, palette=["#112233"], color_names=[], yarn_codes=[]))
    assert r.status_code == 422 and "2 mảnh rời" in r.json()["detail"]
