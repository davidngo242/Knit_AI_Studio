"""engine.dat_resize và API đổi khổ, nhảy size: lặp hoặc cắt nguyên chu kỳ, cột chức năng giữ nguyên.
Bản vẽ dựng trong test, không dùng file khách."""
import numpy as np
import pytest
from app.main import app
from engine import dat_check, dat_io
from engine.dat_resize import DatResizeError, analyse, grade_plan, resize_bytes, resize_width
from engine.dat_text import find_pieces, write_text
from fastapi.testclient import TestClient

from tests.test_dat_text import RGB, bed, frame, rib

client = TestClient(app)


def sheet(*beds, width=600):
    cells = np.zeros((20 + sum(b.shape[0] + 20 for b in beds), width), dtype=np.int64)
    y = 10
    for b in beds:
        frame(cells, 60, y, b)
        cells[y - 2, 59:60 + b.shape[1]] = 1  # hàng bề rộng phía trên khung
        y += b.shape[0] + 20
    return dat_io.new_dat(cells, RGB)


def jacquard(h=40, w=124, period=12):
    b = rib(h, w)
    for r in range(h - 4):
        for c in range(3, w - 2):
            if (c - 3) % period < 3 and r % 6 < 2:
                b[r, c] = 51
    return b


def shaped():
    b = rib()
    b[:12, 50:70] = 0  # khoét cổ
    return b


def test_rib_piece_has_period_two_and_straight_sides():
    info = analyse(sheet(rib()), 1)
    assert info.straight and info.period == 2 and not info.reason
    assert info.knit_width == 116  # từ điểm cò (cột 2) tới cột w-3


def test_widen_by_whole_repeats_keeps_option_line_and_rows():
    src = sheet(jacquard())
    info = analyse(src, 1)
    assert info.period == 12
    res = resize_width(src, 1, info.knit_width + 24, "center")
    (p0,), (p1,) = find_pieces(src), find_pieces(res.image)
    assert (p1.width, p1.height, p1.x, p1.y) == (p0.width + 24, p0.height, p0.x, p0.y)
    a, b = src.cells, res.image.cells
    assert np.array_equal(a[:, p0.x - 40:p0.x], b[:, p1.x - 40:p1.x])  # Option Line trái
    assert np.array_equal(a[:, p0.x + p0.width:p0.x + p0.width + 40], b[:, p1.x + p1.width:p1.x + p1.width + 40])  # phải
    assert np.array_equal(b[p0.y - 2, 59:60 + p1.width], np.ones(p1.width + 1))  # hàng bề rộng dài ra theo
    assert np.array_equal(analyse(res.image, 1).period, 12)
    assert not [f for f in dat_check.check_frames(res.image, [p1]) if f.level == dat_check.ERROR]
    assert res.delta == 24 and res.at % 12 == (info.knit_left + 4) % 12


@pytest.mark.parametrize("anchor", ["center", "left", "right"])
def test_narrow_cuts_whole_repeats_anywhere(anchor):
    src = sheet(jacquard())
    info = analyse(src, 1)
    res = resize_width(src, 1, info.knit_width - 12, anchor)
    (p1,) = find_pieces(res.image)
    assert p1.width == find_pieces(src)[0].width - 12
    assert analyse(res.image, 1).knit_width == info.knit_width - 12
    data = dat_io.write_checked(res.image)
    assert find_pieces(dat_io.read_dat(data))[0].width == p1.width


def test_off_repeat_width_shaped_piece_and_package_codes_are_refused():
    src = sheet(jacquard())
    w = analyse(src, 1).knit_width
    with pytest.raises(DatResizeError, match="lệch 5 kim so với nguyên chu kỳ 12 kim"):
        resize_width(src, 1, w + 5)
    with pytest.raises(DatResizeError, match="Tính dáng"):
        resize_width(sheet(shaped()), 1, w + 2)
    pk = rib()
    pk[10:14, 20:30] = 201
    with pytest.raises(DatResizeError, match="package"):
        analyse(sheet(pk), 1)
    with pytest.raises(DatResizeError, match="vượt khổ máy"):
        resize_width(src, 1, w + 24, max_needles=w)
    with pytest.raises(DatResizeError, match="không đủ chỗ"):
        resize_width(sheet(jacquard(), width=260), 1, w + 120)


def test_other_pieces_are_left_out_of_the_resized_file():
    src = sheet(rib(), jacquard())
    out, res = resize_bytes(dat_io.write_dat(src), 2, analyse(src, 2).knit_width + 12)
    img = dat_io.read_dat(out)
    (p,) = find_pieces(img)
    assert p.y == find_pieces(src)[1].y


def test_grade_rounds_to_whole_repeats_and_flags_same_as_base():
    info = analyse(sheet(jacquard()), 1)
    rows = {r["size"]: r for r in grade_plan(info, "M")}
    assert rows["M"]["base"] and rows["M"]["width"] == info.knit_width
    assert all(r["delta"] % 12 == 0 for r in rows.values())
    assert rows["L"]["delta"] == 12 and rows["S"]["delta"] == -12  # 6% của 118 kim ≈ 7 kim → 1 chu kỳ
    small = analyse(sheet(jacquard(w=60, period=24)), 1)
    near = {r["size"]: r for r in grade_plan(small, "M")}
    assert near["L"]["same_as_base"] and near["L"]["width"] == small.knit_width


def test_api_repeat_resize_and_grade_write_new_versions():
    src = dat_io.write_dat(sheet(jacquard()))
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO-CO.DAT", src, "application/octet-stream")}).json()["id"]
    r = client.get(f"/api/projects/{pid}/dat/repeat")
    assert r.status_code == 200, r.text
    rep = r.json()
    assert rep["info"]["period"] == 12 and {s["size"] for s in rep["sizes"]} == {"S", "M", "L", "XL"}
    w = rep["info"]["knit_width"]
    assert client.post(f"/api/projects/{pid}/dat/resize", json={"width": w + 3}).status_code == 422
    r = client.post(f"/api/projects/{pid}/dat/resize", json={"width": w + 12, "anchor": "right"})
    assert r.status_code == 201, r.text
    assert len(r.json()["project"]["data"]["dat"]["versions"]) == 1
    assert client.get(f"/api/projects/{pid}/dat").content == src  # file gốc giữ nguyên
    r = client.post(f"/api/projects/{pid}/dat/grade", json={"base": "M", "sizes": ["S", "L", "XL"]})
    assert r.status_code == 201, r.text
    body = r.json()
    assert [m["size"] for m in body["made"]] == ["S", "L"]
    assert body["skipped"] == [{"size": "XL", "reason": "Trùng khổ size L"}]  # AG-103: chu kỳ 12, 12% cũng chỉ thêm 1 chu kỳ
    assert len(body["project"]["data"]["dat"]["versions"]) == 3


def test_api_grade_skips_size_with_same_width_as_one_just_made():
    """AG-103: chu kỳ rộng làm L và XL cùng làm tròn về một khổ: chỉ ra một bản và báo."""
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO-CO.DAT", dat_io.write_dat(sheet(jacquard(w=132, period=12))), "application/octet-stream")}).json()["id"]
    rows = {s["size"]: s for s in client.get(f"/api/projects/{pid}/dat/repeat").json()["sizes"]}
    assert rows["L"]["width"] == rows["XL"]["width"] != rows["M"]["width"]
    body = client.post(f"/api/projects/{pid}/dat/grade", json={"base": "M", "sizes": ["L", "XL"]}).json()
    assert [m["size"] for m in body["made"]] == ["L"]
    assert body["skipped"] == [{"size": "XL", "reason": "Trùng khổ size L"}]
    alone = client.post(f"/api/projects/{pid}/dat/grade", json={"base": "M", "sizes": ["XL"]}).json()
    assert [m["size"] for m in alone["made"]] == ["XL"]


@pytest.mark.parametrize("anchor", ["center", "left", "right"])
@pytest.mark.parametrize("delta", [-32, 32])
@pytest.mark.parametrize("x", [None, 90, 480])
def test_text_inside_the_tolerance_is_never_copied_or_cut(anchor, delta, x):
    plain = dat_io.write_dat(sheet(rib(200, 495), width=900))
    img = dat_io.read_dat(write_text(plain, "KIM", x=x, y=60 if x else None).data)
    info = analyse(img, 1)
    assert not info.reason  # chữ ngắn trên mảnh lớn nằm dưới ngưỡng lệch nên vẫn ra chu kỳ
    res = resize_width(img, 1, info.knit_width + delta, anchor)
    before = np.argwhere(img.cells != dat_io.read_dat(plain).cells)
    after = np.argwhere(res.image.cells != resize_width(dat_io.read_dat(plain), 1, info.knit_width + delta, anchor).image.cells)
    assert len(before) and np.array_equal(before - before.min(axis=0), after - after.min(axis=0))


def test_text_in_the_way_moves_the_change_or_is_refused():
    plain = dat_io.write_dat(sheet(rib(200, 293), width=900))
    img = dat_io.read_dat(write_text(plain, "KIM", x=190, y=60).data)
    w = analyse(img, 1).knit_width
    res = resize_width(img, 1, w + 16)
    assert res.moved and any("đã dời" in n for n in res.notes)
    assert not resize_width(dat_io.read_dat(plain), 1, w + 16).moved
    with pytest.raises(DatResizeError, match="chữ hoặc họa tiết riêng"):
        resize_width(img, 1, w - 200)


def test_each_version_keeps_its_own_piece_sizes():
    src = dat_io.write_dat(sheet(rib(), jacquard()))
    rec = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO-CO.DAT", src, "application/octet-stream")}).json()
    w = client.get(f"/api/projects/{rec['id']}/dat/repeat?piece=2").json()["info"]["knit_width"]
    out = client.post(f"/api/projects/{rec['id']}/dat/resize", json={"piece": 2, "width": w + 12}).json()["project"]["data"]["dat"]
    assert [p["width"] for p in out["pieces"]] == [120, 124]
    assert [p["width"] for p in out["versions"][0]["piece_list"]] == [136]


def test_grade_uses_the_workshop_size_table():
    src = dat_io.write_dat(sheet(jacquard()))
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO-CO.DAT", src, "application/octet-stream")}).json()["id"]
    assert client.get(f"/api/projects/{pid}/dat/repeat?table=polo").status_code == 422  # row is empty
    client.put("/api/settings/sizes", json={"polo": {"S": 30, "M": 40, "L": 50, "XL": 60}})
    rep = client.get(f"/api/projects/{pid}/dat/repeat?table=polo").json()
    widths = {s["size"]: s["width"] for s in rep["sizes"]}
    standard = {s["size"]: s["width"] for s in client.get(f"/api/projects/{pid}/dat/repeat").json()["sizes"]}
    assert widths["M"] == standard["M"] and widths["XL"] > standard["XL"]
    r = client.post(f"/api/projects/{pid}/dat/grade", json={"base": "M", "sizes": ["XL"], "table": "polo"})
    assert r.status_code == 201 and r.json()["made"][0]["width"] == widths["XL"]
