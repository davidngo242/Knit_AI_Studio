"""engine.dat_stitch và API /dat/stitches: đọc cách dệt từng vùng, sửa từng mũi, không ô nào khác đổi.
Bản vẽ dựng trong test theo hàng khởi đầu và kết thúc của file xưởng, không dùng file khách."""
import base64

import numpy as np
import pytest
from app.main import app
from engine import dat_io, dat_stitch
from engine.dat_check import load_limits
from engine.dat_stitch import DatStitchError, edit_piece, edit_stitches, locked_rows, read_piece, regions
from engine.dat_text import find_pieces
from fastapi.testclient import TestClient

from tests.test_dat_text import RGB, frame

client = TestClient(app)
L12 = load_limits("12G")
W = 60


def panel(body):
    """``body`` (hàng trên trước) giữa hàng kết thúc và hàng khởi đầu như file xưởng; trả ô và cột R3."""
    alt = np.where(np.arange(W) % 2, 2, 1)
    top = [np.full(W, 3), np.where(alt == 1, 1, 0), np.full(W, 1), np.where(alt == 1, 90, 0)]
    cast_on = [np.full(W, 52), np.full(W, 51), alt, np.full(W, 2), np.where(alt == 2, 2, 0), alt, np.arange(W) % 4 + 1]
    rows = np.array([*top, *body, *cast_on])
    r3 = [0, 8, 7, 0, *[5] * len(body), 5, 5, 5, 8, 8, 0, 8]
    return rows, r3


def drawing(*panels, x=60):
    """Các tấm chồng lên nhau trong một khung, mép trống 2 kim mỗi bên."""
    rows = np.vstack([p[0] for p in panels])
    rows[:, [0, 1, -2, -1]] = 0
    cells = np.zeros((rows.shape[0] + 20, 200), dtype=np.int64)
    frame(cells, x, 10, rows)
    cells[10:10 + rows.shape[0], x + W + 5] = np.concatenate([p[1] for p in panels])
    return dat_io.new_dat(cells, RGB)


ALT = np.where(np.arange(W) % 2, 2, 1)


def sample():
    """Từ dưới lên: bo 1×1 20 hàng, trơn 20 hàng, ống 51/52 10 hàng."""
    body = [np.full(W, 51 + r % 2) for r in range(10)] + [np.ones(W, int)] * 20 + [ALT] * 20
    return drawing(panel(np.array(body)))


def test_regions_name_the_structure_and_its_rows():
    img = sample()
    (p,) = find_pieces(img)
    got = [(r["kind"], r["rows"], r["changeable"]) for r in regions(img, p)]
    assert got == [("start", [[54, 61]], False), ("rib11", [[34, 54]], True), ("front", [[14, 34]], True),
                   ("tube", [[4, 14]], False), ("end", [[0, 4]], False)]
    rib = regions(img, p)[1]
    assert rib["codes"] == [1, 2] and rib["carriers"] == [5] and rib["stitches"] == 20 * (W - 4)


def test_lace_rows_between_plain_rows_are_one_region():
    lace = np.ones((24, W), int)
    lace[::2, 10::8] = 6
    img = drawing(panel(np.vstack([np.ones((20, W), int), lace])))
    kinds = [r["kind"] for r in regions(img, find_pieces(img)[0])]
    assert kinds == ["start", "transfer", "front", "end"]


def test_waste_yarn_inside_the_piece_locks_the_join_of_two_panels():
    plain = panel(np.ones((30, W), int))
    img = drawing(plain, plain)
    (p,) = find_pieces(img)
    assert locked_rows(img, p) == [(0, 4, "end"), (34, 45, "join"), (75, 82, "start")]


def test_only_the_edited_cells_change():
    a = sample()
    b, n, changes, warnings = edit_stitches(a, 1, [(20, 20, 3, 2), (21, 40, 1, 1), (30, 25, 1, 1)])
    ys, xs = np.nonzero(a.cells != b.cells)
    assert sorted(zip((xs - 60).tolist(), (ys - 10).tolist())) == [(20, 20), (21, 20), (21, 40), (22, 20)]  # ô trùng mã bị bỏ qua
    assert n == 4 and changes == {"1->2": 3, "2->1": 1} and warnings == []
    assert (a.header, a.palette, a.compressed) == (b.header, b.palette, b.compressed)


@pytest.mark.parametrize("run, message", [
    ((20, 20, 1, 1), "Chưa có mũi nào khác"),
    ((20, 2, 1, 2), "hàng khởi đầu, kết thúc"),
    ((20, 58, 1, 1), "hàng khởi đầu, kết thúc"),
    ((1, 20, 1, 2), "đè lên mã"),
    ((20, 20, 1, 16), "không ghi được"),
    ((20, 20, 1, 0), "không ghi được"),
    ((20, 20, 1, 101), "không ghi được"),
    ((20, 20, 1, 3), "phải bật cho phép"),
    ((20, 6, 1, 1), "phải bật cho phép"),
    ((58, 20, 5, 2), "ngoài vùng kim"),
    ((-1, 20, 1, 2), "ngoài vùng kim"),
    ((20, -1, 1, 2), "ngoài vùng kim"),
])
def test_refused_edits(run, message):
    with pytest.raises(DatStitchError, match=message):
        edit_stitches(sample(), 1, [run])


def test_structure_change_needs_the_flag_and_is_reported():
    _, n, changes, warnings = edit_stitches(sample(), 1, [(20, 20, 2, 3), (20, 6, 1, 1)], allow_structure_change=True)
    assert n == 3 and set(changes) == {"1->3", "51->1"}
    assert any("3 mũi đổi cấu trúc" in w for w in warnings)


def test_code_missing_from_the_drawing_is_not_added():
    cells = np.ones((40, 40), dtype=np.int64)
    with pytest.raises(DatStitchError, match="không thêm mã mới"):
        edit_stitches(dat_io.new_dat(cells, RGB), 1, [(5, 5, 1, 2)])


def test_warnings_edge_and_transfer_row():
    body = np.ones((40, W), int)
    body[20, 10::8] = 6
    *_, warnings = edit_stitches(drawing(panel(body)), 1, [(2, 30, 1, 2), (10, 23, 1, 2)])
    assert any("cách mép mảnh" in w for w in warnings)
    assert any("sát hàng chuyển mũi" in w for w in warnings)


def test_edited_file_holds_one_piece_and_red_findings_block_it():
    one = sample().cells
    img = dat_io.new_dat(np.vstack([one, one]), RGB)
    res = edit_piece(dat_io.write_dat(img), 2, [(20, 20, 1, 2)], L12, "MAU")
    assert res.dropped == 1 and res.check.ok and res.changed == 1
    out = dat_io.read_dat(res.data)
    (p,) = find_pieces(out)
    assert p.y == find_pieces(img)[1].y
    want = img.cells[p.y:p.y + p.height, 20:160].copy()
    want[20, 40 + 20] = 2
    assert np.array_equal(out.cells[p.y:p.y + p.height, 20:160], want)
    assert edit_piece(dat_io.write_dat(img), 2, [(20, 20, 1, 2)], L12, "MAU", write=False).data == b""

    bad = one.copy()
    bad[30, 100] = 101  # mã điều khiển trong vùng kim: lỗi đỏ có sẵn
    with pytest.raises(DatStitchError, match="lỗi đỏ, không lưu") as e:
        edit_piece(dat_io.write_dat(dat_io.new_dat(bad, RGB)), 1, [(20, 20, 1, 2)], L12, "MAU")
    assert e.value.check.count("error") == 1


def test_api_reads_checks_and_saves_a_new_version():
    src = dat_io.write_dat(sample())
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"},
                      files={"file": ("BO.DAT", src, "application/octet-stream")}).json()["id"]
    url = f"/api/projects/{pid}/dat/stitches"
    info = client.get(url).json()
    cells = np.frombuffer(base64.b64decode(info["cells"]), np.uint8).reshape(info["height"], info["width"])
    assert np.array_equal(cells, read_piece(src, 1)["cells"])
    assert info["codes"] == [1, 2] and info["structure_codes"] == [3, 51, 52] and info["locked"] == [[0, 4], [54, 61]]

    r = client.post(url, json={"runs": [[20, 20, 3, 2]]})
    assert r.status_code == 200, r.text
    assert r.json()["changed"] == 3 and r.json()["check"]["ok"] and r.json()["project"] is None
    assert not client.get(f"/api/projects/{pid}").json()["data"]["dat"]["versions"]

    r = client.post(url, json={"runs": [[20, 20, 3, 2]], "save": True}).json()
    (v,) = r["project"]["data"]["dat"]["versions"]
    assert v["label"] == "Sửa 3 mũi ở mảnh 1"
    assert client.get(f"/api/projects/{pid}/dat").content == src
    assert client.get(url, params={"version": 1}).json()["cells"] != info["cells"]

    assert client.post(url, json={"runs": [[20, 2, 1, 2]], "save": True}).status_code == 422
    assert client.post(url, json={"runs": []}).status_code == 422
    assert client.get(url, params={"piece": 9}).status_code == 422
    assert client.get("/api/projects/khong-co/dat/stitches").status_code == 404
    assert len(client.get(f"/api/projects/{pid}").json()["data"]["dat"]["versions"]) == 1


def test_max_runs_is_enforced(monkeypatch):
    monkeypatch.setattr(dat_stitch, "MAX_RUNS", 1)
    with pytest.raises(DatStitchError, match="quá nhiều chỗ"):
        edit_stitches(sample(), 1, [(20, 20, 1, 2), (22, 20, 1, 2)])
