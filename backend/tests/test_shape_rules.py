"""Rules learned from outside sources (24/12): pace of decreases, needles of a rib, yarn count."""
import numpy as np
import pytest
from app.main import app
from engine import passes, rules
from engine.dat_check import load_limits
from engine.dat_layers import write_piece
from fastapi.testclient import TestClient

KEYS = ("narrow_fast", "rib_multiple", "yarn_count")


def report(mask, stitches=None, gauge="12G"):
    """``mask``: rows from the cast-on up."""
    top_down = np.asarray(mask, bool)[::-1]
    codes = np.ones(top_down.shape, int) if stitches is None else np.asarray(stitches)[::-1]
    return write_piece(np.where(top_down, 0, -1), np.where(top_down, codes, 0), load_limits(gauge)).report


def found(rep, rule):
    return [(f.level, f.message) for f in rep.findings if f.check == rule]


def sleeve_cap(step, every, times=6, needles=100, first=0):
    """Straight rows, a bind-off of ``first``, then ``step`` needles off both edges every ``every`` rows."""
    m = np.ones((10 + every * (times + 1), needles), bool)
    for r in range(10, len(m)):
        cut = first + step * min(times, (r - 10) // every)
        m[r, :cut] = m[r, needles - cut:] = False
    return m


@pytest.mark.parametrize("step, every, places", [
    (1, 4, 0), (2, 4, 0), (1, 6, 0),  # the pace of the source
    (1, 2, 10), (2, 2, 10), (1, 3, 10), (1, 1, 10),  # both edges, the first decrease follows nothing
    (8, 2, 0), (10, 26, 0),  # steps bound off, as in the workshop files
])
def test_decreases_closer_than_four_rows_are_yellow(step, every, places):
    got = found(report(sleeve_cap(step, every, times=6 if step < 8 else 4)), "narrow_fast")
    assert [lv for lv, _ in got] == (["warning"] if places else [])
    if places:
        assert f": {places} chỗ trên {places // 2} hàng, ở hàng {10 + 2 * every + 1}, kim {step * 2 + 1}" in got[0][1]


def test_many_needles_at_once_are_named():
    assert "có chỗ giảm 5 kim một lần (nên tối đa 2)" in found(report(sleeve_cap(5, 2)), "narrow_fast")[0][1]


def test_bind_off_before_the_first_decrease_does_not_count():
    assert found(report(sleeve_cap(1, 4, first=3)), "narrow_fast") == []
    m = np.ones((12, 60), bool)
    m[6:, :3] = m[8:, 3:4] = False  # 3 needles bound off, one decrease two rows later
    assert found(report(m), "narrow_fast") == []


def test_widening_and_the_opening_of_a_neck_do_not_count():
    assert found(report(sleeve_cap(1, 2)[::-1]), "narrow_fast") == []
    m = np.ones((20, 60), bool)
    m[10:, 28:32] = False
    assert found(report(m), "narrow_fast") == []


def test_neck_edges_are_followed():
    m = np.ones((24, 60), bool)
    for r in range(10, 24):
        g = 4 + min(5, (r - 10) // 2)
        m[r, 30 - g:30 + g] = False
    assert ": 8 chỗ trên 4 hàng" in found(report(m), "narrow_fast")[0][1]


def rib(pattern, needles, rows=12):
    return np.tile(np.resize(pattern, needles), (rows, 1))


@pytest.mark.parametrize("pattern, needles, want", [
    ([1, 1, 2, 2], 40, None), ([1, 1, 2, 2], 42, None),  # 42: a whole face rib at both edges (docs/ky-thuat/16, T-05)
    ([2, 2, 1, 1], 42, "40 hoặc 44"), ([1, 1, 2, 2], 41, "40 hoặc 44"),
    ([1, 1, 2], 41, None), ([1, 1, 2], 42, "41 hoặc 44"), ([2, 2, 1], 40, "38 hoặc 41"),
    ([1, 2], 41, None), ([1], 41, None), ([1, 1, 1, 2, 2], 41, None),
])
def test_needles_of_a_rib(pattern, needles, want):
    got = found(report(np.ones((12, needles)), rib(pattern, needles)), "rib_multiple")
    assert [lv for lv, _ in got] == (["warning"] if want else [])
    assert want is None or f"đổi thành {want} kim" in got[0][1]


def test_rib_is_read_from_a_hem_under_plain_knitting():
    st = np.vstack([rib([1, 2, 2, 1], 50, 8), np.ones((20, 50), int)])  # the first and the last rib are cut
    assert "Bo 2×2 rộng 50 kim" in found(report(np.ones((28, 50)), st), "rib_multiple")[0][1]


def test_yarn_count_is_only_information():
    for gauge, said in (("7G", "4,5 đến 7 (Stoll), 10 đến 17 (Abtex)"), ("12G", "10 đến 18 (Stoll), 18 đến 30 (Abtex)")):
        got = found(report(np.ones((8, 40)), gauge=gauge), "yarn_count")
        assert [lv for lv, _ in got] == ["info"] and said in got[0][1]


def test_levels_and_signature():
    assert [rules.level(k) for k in KEYS] == ["warning", "warning", "info"]
    grid = np.where(sleeve_cap(1, 2)[::-1], 0, -1)
    body = {"name": "TAY", "gauge": "12G", "piece": "Tay", "machine": "apex3", "grid": grid.tolist(), "palette": ["#ffffff", "#c8102e"]}
    client = TestClient(app)
    findings = client.post("/api/export/check", json={"pieces": [body]}).json()["pieces"][0]["findings"]
    keys = [f["key"] for f in findings if f["check"] == "narrow_fast"]
    assert len(keys) == 1 and client.post("/api/export/package", json=body).status_code == 409
    sign = {"name": "Thao", "reason": "ok", "keys": keys}
    assert client.post("/api/export/package", json={**body, "sign": sign}).status_code == 200


def test_rib_band_wants_a_few_rows():
    course = [passes.YarnPass(1, np.resize([1, 1, 2, 2], 40))]
    assert passes.rib_band([course] * 3) is None
    assert passes.rib_band([course] * 4) == passes.Rib("2×2", 40, False)
