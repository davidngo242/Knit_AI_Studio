"""AG-098: the .DAT of the Studio package keeps the colour and the stitch layer, and the sheet reads it."""

import io
import json
import zipfile

import numpy as np
import pytest
from app.main import app
from engine.dat_check import load_limits
from engine.dat_io import read_dat
from engine.dat_layers import (
    NONE,
    DatLayersError,
    develop,
    read_layers,
    write_piece,
)
from engine.dat_text import find_pieces
from engine.float_check import find_floats
from fastapi.testclient import TestClient

client = TestClient(app)
LIMITS = load_limits("12G")


def stripes(rows=40, needles=60, wide=10):
    return np.tile(np.arange(needles) // wide % 2, (rows, 1))


def lines(img):
    p = find_pieces(img, (1, 1))[0]
    bed = p.bed(img.cells)
    return [(int(img.cells[p.y + r, p.x + p.width + 5]), bed[r].tolist()) for r in range(p.height)][::-1]


def test_each_colour_of_a_row_gets_its_own_line_and_carrier():
    img = develop([[0, 0, 1, 1]], [[1, 2, 1, 2]])
    assert lines(img) == [(1, [1, 2, 16, 16]), (2, [16, 16, 1, 2])]


def test_single_colour_row_takes_one_line_and_bottom_row_is_first():
    img = develop([[1, 1, 1], [0, 0, 0]], [[2, 2, 2], [1, 1, 1]])
    assert lines(img) == [(1, [1, 1, 1]), (2, [2, 2, 2])]


def test_catch_tuck_goes_to_the_floating_yarn_and_the_needle_still_knits():
    img = develop([[0, 1, 1, 1, 0]], [[1, 1, 11, 1, 1]], [[1] * 5], float_limit=2)
    assert lines(img) == [(1, [1, 16, 11, 16, 1]), (2, [16, 1, 1, 1, 16])]
    got = read_layers(img)
    assert got.colors.tolist() == [[0, 1, 1, 1, 0]] and got.stitches.tolist() == [[1, 1, 11, 1, 1]]
    assert got.under.tolist() == [[0, 0, 1, 0, 0]]


def test_only_the_yarn_with_a_long_float_is_caught():
    colors = [[0, 1, 2, 1, 2, 2, 0]]
    img = develop(colors, [[1, 1, 11, 1, 1, 1, 1]], [[1] * 7], float_limit=3)
    assert dict(lines(img))[1][2] == 11 and dict(lines(img))[2][2] == 16 and dict(lines(img))[3][2] == 1


def test_tuck_without_a_passing_yarn_stays_with_its_own_colour():
    img = develop([[0, 0, 0]], [[1, 11, 1]], [[1, 1, 1]])
    assert lines(img) == [(1, [1, 11, 1])]


def test_outside_is_blank_and_misses_stay():
    colors, stitches = [[-1, 0, 0, -1], [0, 0, 0, 0]], [[0, 1, 16, 0], [1, 1, 1, 1]]
    got = read_layers(develop(colors, stitches))
    assert got.stitches.tolist() == stitches and got.colors.tolist() == [[NONE, 0, NONE, NONE], [0, 0, 0, 0]]


def test_blank_rows_at_the_edge_are_dropped_but_a_gap_is_refused():
    assert read_layers(develop([[-1, -1], [0, 0]], [[0, 0], [1, 1]])).rows == 1
    with pytest.raises(DatLayersError, match="Hàng 2 không có mũi"):
        develop([[0, 0], [0, 0], [0, 0]], [[1, 1], [16, 16], [1, 1]])


@pytest.mark.parametrize("seed", range(30))
def test_random_pieces_read_back_both_layers(seed):
    rng = np.random.default_rng(seed)
    h, w, k = int(rng.integers(1, 25)), int(rng.integers(3, 90)), int(rng.integers(1, 5))
    colors = rng.integers(0, k, (h, w))
    for r in range(h):  # shaped sides
        colors[r, :int(rng.integers(0, w // 3 + 1))] = -1
    base = np.where(colors < 0, 0, rng.choice([1, 2], (h, w)))
    stitches = np.where((colors >= 0) & (rng.random((h, w)) < 0.15), rng.choice([4, 5, 6, 7, 11, 12, 20, 3], (h, w)), base)
    out = write_piece(colors, stitches, LIMITS, base=base)
    assert np.array_equal(out.layers.colors, colors) and np.array_equal(out.layers.stitches, stitches)


@pytest.mark.parametrize("seed", range(10))
def test_floats_in_the_file_equal_the_floats_of_the_colour_grid(seed):
    rng = np.random.default_rng(seed)
    colors = np.repeat(rng.integers(0, 3, (12, 20)), 4, axis=1)
    colors[rng.random(colors.shape) < 0.03] = -1
    out = write_piece(colors, np.where(colors < 0, 0, 1), LIMITS)
    assert sorted(out.layers.floats(5)) == sorted(f.length for f in find_floats(colors, 5))


def test_refuses_control_codes_and_wrong_size():
    with pytest.raises(DatLayersError, match="mã điều khiển 231"):
        write_piece([[0, 0]], [[1, 231]], LIMITS)
    with pytest.raises(DatLayersError, match="cùng khổ"):
        write_piece([[0, 0]], [[1]], LIMITS)


def test_catch_on_the_other_bed_is_counted():
    assert read_layers(develop([[0, 1, 0]], [[2, 11, 2]], [[2, 2, 2]])).catch_on_other_bed() == 1
    assert read_layers(develop([[0, 1, 0]], [[2, 12, 2]], [[2, 2, 2]])).catch_on_other_bed() == 0


# --------------------------------------------------------------------------- package

def package(**kw):
    colors = stripes()
    body = {"name": "Sọc", "gauge": "12G", "machine": "apex3", "grid": colors.tolist(), "palette": ["#1f3a5f", "#efe6d2"],
            "stitches": np.ones_like(colors).tolist(), "base_stitches": np.ones_like(colors).tolist(), "float_limit": 5}
    body |= kw
    found = client.post("/api/export/check", json={"pieces": [body]})
    if found.status_code == 200:  # 10 needle stripes float too far for 5: someone accepts it
        keys = [f["key"] for f in found.json()["pieces"][0]["findings"] if f["level"] == "warning"]
        body["sign"] = {"name": "Thử", "reason": "thử", "keys": keys}
    r = client.post("/api/export/package", json=body)
    if r.status_code != 200:
        return r, None, None
    z = zipfile.ZipFile(io.BytesIO(r.content))
    return r, z, json.loads(z.read("12G-SOC-luoi.json"))["sheet"]


def test_sheet_counts_come_from_the_exported_file():
    """The case of AG-098: 160 long floats, all caught by tucks; both numbers must match the file."""
    _, z, sheet = package(float_count=0)
    assert [n for n in z.namelist() if n.endswith(".DAT")] == ["12G-SOC.DAT"]
    loose = read_layers(read_dat(z.read("12G-SOC.DAT")))
    assert sheet["float_count"] == len(loose.floats(5)) == 160  # the client said 0

    st = np.ones((40, 60), dtype=int)
    for start in (10, 20, 30, 40):
        st[:, start + 5] = 11
    _, z, sheet = package(stitches=st.tolist(), float_count=99)
    tied = read_layers(read_dat(z.read("12G-SOC.DAT")))
    assert np.array_equal(tied.stitches, st) and np.array_equal(tied.colors, stripes())
    assert sheet["float_count"] == len(tied.floats(5)) == 0
    assert sheet["dat"]["tucks"] == 160 and sheet["dat"]["lines"] == 80 and sheet["dat"]["stitch_codes"] == {"1": 2240, "11": 160}
    assert sheet["rows"] == 40 and sheet["max_colors_per_row"] == 2


def test_package_names_what_the_file_does_not_hold():
    _, _, sheet = package(back="bag")
    assert any("bag đặc chưa vẽ" in w for w in sheet["warnings"]) and any("R3" in w for w in sheet["warnings"])


@pytest.mark.parametrize("bad, msg", [
    ({"stitches": [[1, 1]]}, "không cùng khổ"),
    ({"stitches": [[300] * 60] * 40}, "ngoài 0–255"),
    ({"stitches": [[243] * 60] * 40}, "mã điều khiển 243"),
])
def test_package_refuses_bad_stitch_layers(bad, msg):
    r, _, _ = package(**bad)
    assert r.status_code == 422 and msg in r.json()["detail"]


def test_narrow_piece_is_exported():
    r, z, _ = package(grid=[[0] * 14] * 8, stitches=[[1] * 14] * 8, base_stitches=None)
    assert r.status_code == 200 and read_layers(read_dat(z.read("12G-SOC.DAT"))).stitches.shape == (8, 14)


def test_html_sheet_lists_the_file():
    from app.api.export import _sheet_html
    _, _, sheet = package()
    html = _sheet_html(sheet, "00:00")
    assert "12G-SOC.DAT" in html and "Hàng vẽ trong file" in html and "80 (mỗi màu" in html and "160 đoạn" in html


def test_repeat_check_reuses_the_drawing_but_not_the_findings():
    from app.api.export import _drawn
    _drawn.cache_clear()
    grid = [[r // 2 % 2] * 30 for r in range(40)]
    ask = {"pieces": [{"name": "a", "gauge": "12G", "grid": grid, "palette": ["#ffffff", "#000000"]}]}
    first, second = (client.post("/api/export/check", json=ask).json() for _ in range(2))
    assert first == second
    assert _drawn.cache_info().hits >= 1
