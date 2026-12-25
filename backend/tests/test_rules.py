"""One rule set, three levels, signature on the server (spec A5 23/12)."""
import json

import numpy as np
import pytest
from app.main import app
from engine import passes, rules
from fastapi.testclient import TestClient

from tests.test_dat_text import bed, drawing

client = TestClient(app)
YARNS = ["#ffffff", "#c8102e", "#0033a0", "#118811", "#222222"]


def body(colors, stitches=None, **kw):
    colors = np.array(colors)
    out = {"name": "MAU", "gauge": "12G", "piece": "Thân trước", "machine": "apex3", "grid": colors.tolist(),
           "palette": YARNS[:max(2, int(colors.max()) + 1)], **kw}
    if stitches is not None:
        out["stitches"] = np.array(stitches).tolist()
    return out


def with_float(length, rows=6, needles=60):
    """Colour 1 on both sides of ``length`` needles of colour 0, on one row."""
    g = np.zeros((rows, needles), int)
    g[2, 5:9] = g[2, 9 + length:13 + length] = 1
    return g


def check(b):
    r = client.post("/api/export/check", json={"pieces": [b]})
    assert r.status_code == 200, r.text
    return r.json()["pieces"][0]["findings"]


def levels(b):
    return sorted((f["level"], f["check"]) for f in check(b) if f["level"] != "info")


# --------------------------------------------------------------------------- the table of the design, section 5

def test_long_float_is_yellow_and_a_tuck_every_few_needles_clears_it():
    g = with_float(20)
    assert levels(body(g)) == [("warning", "float")]
    st = np.ones_like(g)
    st[2, [14, 19, 24]] = 11
    assert levels(body(g, st)) == []


@pytest.mark.parametrize("width, expected", [(13, []), (20, ["gap"]), (40, ["k11"])])
def test_yarn_over_an_open_neck(width, expected):
    g = np.zeros((8, 100), int)
    g[:4, 30:30 + width] = -1
    assert [c for _, c in levels(body(g))] == expected


def test_adjacent_tucks_are_yellow():
    g = with_float(20)
    st = np.ones_like(g)
    st[2, [14, 19, 24, 25]] = 11
    assert levels(body(g, st)) == [("warning", "tuck_adjacent")]


def test_tuck_on_the_other_bed_is_yellow():  # AG-109
    g = with_float(20)
    st = np.ones_like(g)
    st[:, 14] = 2
    st[2, [14, 19, 24]] = 11
    base = np.ones_like(g)
    base[:, 14] = 2
    assert ("warning", "tuck_bed") in levels(body(g, st, base_stitches=base.tolist()))
    st[2, 14] = 12
    assert ("warning", "tuck_bed") not in levels(body(g, st, base_stitches=base.tolist()))


def test_yarn_passing_a_back_loop_shows_on_the_front():  # AG-107
    g = with_float(4)
    st = np.ones_like(g)
    st[:, 10] = 2
    assert levels(body(g, st)) == [("warning", "float_front")]


def test_five_colours_and_control_codes_are_red():
    five = np.tile(np.repeat(np.arange(5), 6), (4, 1))
    assert ("error", "export") in levels(body(five)) or ("error", "row_colors") in levels(body(five))
    assert client.post("/api/export/package", json=body(five)).status_code == 422
    st = np.ones((6, 60), int)
    st[3, 3] = 120
    assert [f["level"] for f in check(body(np.zeros((6, 60), int), st))] == ["error"]


def test_package_codes_are_yellow_and_other_unknown_codes_are_red():  # AG-111, David 23/12
    def one(code):
        st = np.ones((6, 60), int)
        st[3, 3] = code
        return body(np.zeros((6, 60), int), st)

    b = one(200)
    assert levels(b) == [("warning", "codes")]
    key = next(f["key"] for f in check(b) if f["level"] == "warning")
    assert client.post("/api/export/package", json=b).status_code == 409
    sign = {"name": "Thao", "reason": "ok", "keys": [key]}
    assert client.post("/api/export/package", json={**b, "sign": sign}).status_code == 200
    for code in (21, 150, 243):  # not in the table, control code, control code with a name
        assert levels(one(code)) == [("error", "export")]


def test_code_table_is_the_one_of_the_app():
    names = json.loads((rules.PATH.parents[1] / "frontend/src/lib/knit/stitch-codes.json").read_text(encoding="utf-8"))["codes"]
    assert rules.stitch_codes() == {c["code"] for c in names}


def test_four_colours_are_only_info():
    four = np.tile(np.repeat(np.arange(4), 4), (6, 1))
    assert levels(body(four)) == []
    assert "row_colors_many" in [f["check"] for f in check(body(four))]


# --------------------------------------------------------------------------- signature

def test_package_needs_a_signature_for_the_yellow_findings_it_has_now():
    b = body(with_float(20))
    keys = [f["key"] for f in check(b) if f["level"] == "warning"]
    assert client.post("/api/export/package", json=b).status_code == 409
    for sign in ({"name": " ", "reason": "x", "keys": keys}, {"name": "Thao", "reason": "", "keys": keys},
                 {"name": "Thao", "reason": "x", "keys": []}):
        assert client.post("/api/export/package", json={**b, "sign": sign}).status_code == 409
    sign = {"name": "Thao", "reason": "Thợ dựng mặt sau trong KnitPaint", "keys": keys}
    assert client.post("/api/export/package", json={**b, "sign": sign}).status_code == 200
    longer = {**body(with_float(21)), "sign": sign}  # the drawing changed after the signature
    assert client.post("/api/export/package", json=longer).status_code == 409


def test_garment_needs_a_signature_on_each_piece():
    b = body(with_float(20))
    clean = {**body(np.zeros((6, 60), int)), "name": "SAU", "piece": "Thân sau"}
    r = client.post("/api/export/garment", json={"name": "AO", "gauge": "12G", "pieces": [clean, b]})
    assert r.status_code == 409 and "Thân trước" in r.json()["detail"]
    sign = {"name": "Thao", "reason": "ok", "keys": [f["key"] for f in check(b) if f["level"] == "warning"]}
    assert client.post("/api/export/garment", json={"name": "AO", "gauge": "12G", "pieces": [clean, {**b, "sign": sign}]}).status_code == 200


def test_saving_a_dat_version_needs_a_signature():
    src = drawing(bed())
    pid = client.post("/api/projects/import-dat", data={"gauge": "12G"}, files={"file": ("A.DAT", src)}).json()["id"]
    cells = bed()
    cells[20, 20:40] = 0
    new = drawing(cells)
    found = client.post("/api/dat/check", files={"file": ("A.DAT", new), "source": ("A.DAT", src)}).json()["findings"]
    keys = [f["key"] for f in found if f["level"] == "warning"]
    assert keys
    url = f"/api/projects/{pid}/dat/versions"
    assert client.post(url, files={"file": ("A.DAT", new)}).status_code == 422
    assert client.post(url, files={"file": ("A.DAT", new)}, data={"sign": "{"}).status_code == 422
    r = client.post(url, files={"file": ("A.DAT", new)},
                    data={"sign": json.dumps({"name": "Thao", "reason": "ô lưới", "keys": keys})})
    assert r.status_code == 201, r.text
    assert r.json()["data"]["dat"]["versions"][0]["sign"]["name"] == "Thao"


# --------------------------------------------------------------------------- engine parts

def test_every_level_is_known_and_an_unknown_rule_is_an_error():
    table = json.loads(rules.PATH.read_text(encoding="utf-8"))["levels"]
    assert set(table.values()) <= set(rules.LEVELS)
    with pytest.raises(KeyError):
        rules.level("khong_co")


def test_passes_of_the_layers_read_like_the_drawing():
    """One pass per yarn of a row, bottom row first; the yarn that skips a needle has a 0 there."""
    g = with_float(4)
    rows = passes.from_layers(g, np.ones_like(g))
    assert [len(r) for r in rows] == [1, 1, 1, 2, 1, 1]
    white, red = rows[3]
    assert (red.codes[5:9] == 1).all() and not (white.codes[5:9] == 1).any()


@pytest.mark.parametrize("loop, code, wrong", [(1, 12, True), (2, 11, True), (1, 11, False), (2, 12, False)])
def test_a_tuck_of_its_own_colour_on_the_other_bed_is_yellow(loop, code, wrong):
    """AG-114: kim chỉ bắt sợi ở hàng đó (không sợi nào khác đi qua): so với vòng ở hàng dưới và hàng trên."""
    g, st = np.zeros((12, 20), dtype=int), np.full((12, 20), loop)
    st[5, 8] = code
    assert (("warning", "tuck_bed") in levels(body(g, st))) is wrong


def test_a_tuck_where_the_loop_changes_bed_is_left_alone():
    g, st = np.zeros((12, 20), dtype=int), np.ones((12, 20), dtype=int)
    st[6:, 1::2] = 2     # bo 1×1 ở nửa dưới
    st[5, 9] = 11        # hàng thân đầu tiên trên bo: vòng chuyển ra trước rồi mới bắt sợi
    st[6, 13] = 12       # hàng bo cuối cùng
    assert ("warning", "tuck_bed") not in levels(body(g, st))
