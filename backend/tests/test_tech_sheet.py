import io
import zipfile

import numpy as np
import pytest
from app.config import load_machines
from app.main import app
from engine.bmp_export import read_bmp_info
from engine.export_pack import build_export_pack, build_tech_sheet, safe_name
from engine.tech_sheet import render_html, render_pdf
from fastapi.testclient import TestClient
from PIL import Image

client = TestClient(app)
PAL = ["#ffffff", "#c8102e", "#0033a0"]
# 6 hàng × 12 kim; hàng 2 có float màu 1 dài 8 mũi (vượt ngưỡng 7G: Vàng)
GRID = np.zeros((6, 12), dtype=int)
GRID[2, 0] = 1
GRID[2, 9] = 1
GRID[4, 5:8] = 2
FIVE = np.array([[c for c in range(5) for _ in range(3)]] * 3)  # 5 màu một hàng: Đỏ
FIVE_PAL = [*PAL, "#00aa00", "#111111"]
P7 = load_machines().get("7G")


def test_sheet_data():
    s = build_tech_sheet(GRID, PAL, P7, "Áo thử")
    assert s["grid"]["needles"] == 12 and s["grid"]["rows"] == 6 and s["grid"]["stitches_total"] == 72
    assert s["grid"]["stitches_per_row"] == 12
    assert s["grid"]["width_cm_est"] == round(12 / P7.density_per_10cm.wales * 10, 1)
    assert [c["stitches"] for c in s["colours"]] == [72 - 2 - 3, 2, 3]
    assert sum(c["percent"] for c in s["colours"]) == pytest.approx(100, abs=0.2)
    assert [c["rows_used"] for c in s["colours"]] == [6, 1, 1]
    assert s["colours_used"] == 3 and s["max_colours_per_row"] == 2
    assert s["pending"] is True and s["machine"]["id"] == "7G"
    assert s["check"]["summary"]["warning"] >= 1 and s["check"]["ok"] is True
    assert build_tech_sheet(FIVE, FIVE_PAL, P7, "5 màu")["check"]["ok"] is False
    assert Image.open(io.BytesIO(s["preview_png"])).size[0] >= 12


def test_sheet_rejects_bad_grid():
    with pytest.raises(ValueError):
        build_tech_sheet(np.array([[0, 3]]), PAL, P7)
    with pytest.raises(ValueError):
        build_tech_sheet(np.zeros((0, 0), int), PAL, P7)


def test_html_content_and_escaping():
    s = build_tech_sheet(GRID, PAL, P7, '<script>alert(1)</script>')
    h = render_html(s)
    assert "<script>alert(1)</script>" not in h and "&lt;script&gt;" in h
    for needle in ("7G", "12", "#c8102e", "data:image/png;base64,", "số tạm", "Vàng: 1"):
        assert needle in h, needle
    ok = build_tech_sheet(np.zeros((3, 4), int), PAL[:1], P7, "sạch")
    assert "Không có lỗi chặn" in render_html(ok)
    assert "Có lỗi phải sửa" in render_html(build_tech_sheet(FIVE, FIVE_PAL, P7, "5 màu"))


def test_pdf_is_valid():
    pdf = render_pdf(build_tech_sheet(GRID, PAL, P7, "Áo thử"))
    assert pdf.startswith(b"%PDF") and len(pdf) > 1500


def test_pack_contents_and_bmp_valid():
    data = build_export_pack(GRID, PAL, P7, "Áo len 7G", profiles=("apex3", "hq_pds"))
    z = zipfile.ZipFile(io.BytesIO(data))
    names = z.namelist()
    assert "Ao_len_7G_apex3.bmp" in names and "Ao_len_7G_hq_pds.bmp" in names
    assert "Ao_len_7G_phieu-thong-so.html" in names and "Ao_len_7G_phieu-thong-so.pdf" in names
    info = read_bmp_info(z.read("Ao_len_7G_apex3.bmp"))
    assert (info.width, info.height, info.bit_depth, info.compression) == (12, 6, 8, 0)
    assert read_bmp_info(z.read("Ao_len_7G_hq_pds.bmp")).bit_depth == 8
    assert not any(n.endswith(".pdf") for n in zipfile.ZipFile(io.BytesIO(
        build_export_pack(GRID, PAL, P7, "x", with_pdf=False))).namelist())
    with pytest.raises(ValueError):
        build_export_pack(GRID, PAL, P7, "x", profiles=("nope",))


def test_safe_name():
    assert safe_name("Đồ Áo/Len: 7G!") == "Do_Ao_Len_7G"
    assert safe_name("../../etc") == "etc" and safe_name("") == "knitai"


def body(**kw):
    return {"preset_id": "7G", "grid": GRID.tolist(), "palette": PAL, "title": "Thử", **kw}


def test_api_techsheet_formats():
    r = client.post("/api/export/techsheet", json=body())
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/html")
    assert "attachment" in r.headers["content-disposition"] and "Phiếu thông số" in r.text
    r = client.post("/api/export/techsheet?format=pdf", json=body())
    assert r.content.startswith(b"%PDF") and r.headers["content-type"] == "application/pdf"
    j = client.post("/api/export/techsheet?format=json", json=body()).json()
    assert j["grid"]["rows"] == 6 and "preview_png" not in j


def test_api_pack_and_errors():
    r = client.post("/api/export/pack", json=body(profiles=["apex3", "hq_pds"]))
    assert r.status_code == 200 and r.headers["content-type"] == "application/zip"
    assert sum(n.endswith(".bmp") for n in zipfile.ZipFile(io.BytesIO(r.content)).namelist()) == 2
    assert client.post("/api/export/pack", json=body(profiles=["zzz"])).status_code == 422
    assert client.post("/api/export/pack", json={**body(), "preset_id": "99G"}).status_code == 404
    assert client.post("/api/export/pack", json={**body(), "palette": PAL[:2]}).status_code == 422
    assert client.post("/api/export/techsheet", json={**body(), "palette": ["red"]}).status_code == 422
    assert client.post("/api/export/techsheet", json={**body(), "grid": [[0, 1], [0]]}).status_code == 422


def test_ag006_sheet_rows_are_bottom_up_1based():
    # GRID row index 2 (top-down) is knitting row 6 - 2 = 4 counted from the bottom of the image.
    s = build_tech_sheet(GRID, PAL, P7, "Áo thử")
    flo = [i for i in s["check"]["issues"] if i["code"] == "FLOAT"]
    assert flo and flo[0]["row"] == 2 and flo[0]["knit_row"] == 4
    h = render_html(s)
    assert '<td>FLOAT</td><td>4</td>' in h


def test_ag044_package_pdf_lists_outside_piece_row(monkeypatch):
    from engine.export_pack import build_package_sheet, render_package_pdf
    from reportlab.pdfgen import canvas

    drawn: list[str] = []
    orig = canvas.Canvas.drawString

    def spy(self, x, y, text, *a, **kw):
        drawn.append(text)
        return orig(self, x, y, text, *a, **kw)

    monkeypatch.setattr(canvas.Canvas, "drawString", spy)
    sheet = build_package_sheet(
        name="Thử", machine="WSG", gauge="7G", grid=np.array([[0, 1], [-1, 0]]),
        palette_hex=["#000000", "#ff0000"], color_names=["Đen", "Đỏ"], yarn_codes=["", ""],
        wales_per_10cm=30, courses_per_10cm=40, pending=True)
    assert render_package_pdf(sheet).startswith(b"%PDF")
    outside = [t for t in drawn if "#ffffff" in t]
    assert len(outside) == 1 and outside[0].startswith("#2 ")
