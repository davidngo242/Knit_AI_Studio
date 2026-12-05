import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import app
from engine.subpatterns import (FONT_CHARS, SUBPATTERNS, SubpatternError, build_text,
                                get_subpattern, insert_subpattern, list_subpatterns)

client = TestClient(app)


def test_font_glyphs_complete_and_distinct():
    from engine.subpatterns import _FONT_5X7
    assert len(FONT_CHARS) == 36
    seen = {}
    for ch, rows in _FONT_5X7.items():
        assert len(rows) == 7 and all(len(r) == 5 and set(r) <= {"0", "1"} for r in rows), ch
        if ch != " ":
            assert "1" in "".join(rows), ch
            assert rows not in seen, f"{ch} trùng {seen.get(rows)}"
            seen[rows] = ch


def test_text_is_7_rows_and_flipped():
    t = build_text("I")
    assert t.shape == (7, 5)
    # chữ I: hàng đỉnh "01110" nằm ở hàng cuối sau khi lật (hàng dệt đầu = chân chữ)
    assert t[0].tolist() == [0, 1, 1, 1, 0] and t[6].tolist() == [0, 1, 1, 1, 0]
    assert t[3].tolist() == [0, 0, 1, 0, 0]
    assert build_text("AB", spacing=1).shape == (7, 11)
    assert build_text("A B", spacing=0).shape == (7, 15)


@pytest.mark.parametrize("bad", ["", "é", "a-b", "X" * 41])
def test_text_rejects_bad_input(bad):
    with pytest.raises(SubpatternError):
        build_text(bad)


def test_all_tiles_valid_and_slots_match():
    for sp in SUBPATTERNS.values():
        t = sp.tile("HI" if sp.needs_text else None)
        assert t.ndim == 2 and t.size > 0
        assert t.min() >= 0 and t.max() < len(sp.slots), sp.id


def test_rib_tiles():
    assert get_subpattern("rib_1x1").tile().tolist() == [[0, 1]]
    assert get_subpattern("rib_2x2").tile().tolist() == [[0, 0, 1, 1]]


def test_geometric_tiles_are_seamless_and_use_both_colours():
    for sid in ("jq_checker", "jq_diamond", "jq_zigzag", "jq_dots", "jq_stripes"):
        t = get_subpattern(sid).tile()
        assert set(np.unique(t)) == {0, 1}, sid
    d = get_subpattern("jq_diamond").tile()
    assert (d == d[::-1]).all() and (d == d[:, ::-1]).all()  # đối xứng


def test_insert_maps_colours_and_keeps_rest():
    grid = np.full((4, 10), 5)
    out, placed = insert_subpattern(grid, get_subpattern("rib_2x2"), 1, 2, [0, 3], repeat_x=2, repeat_y=2)
    assert placed == {"row": 1, "needle": 2, "rows": 2, "needles": 8, "clipped": False}
    assert (grid == 5).all()  # không sửa bản gốc
    assert out[1].tolist() == [5, 5, 0, 0, 3, 3, 0, 0, 3, 3]
    assert out[2].tolist() == out[1].tolist()
    assert (out[0] == 5).all() and (out[3] == 5).all()


def test_insert_transparent_slot_keeps_underlying():
    grid = np.arange(8).reshape(2, 4)
    out, _ = insert_subpattern(grid, get_subpattern("rib_1x1"), 0, 0, [None, 9], repeat_x=2)
    assert out.tolist() == [[0, 9, 2, 9], [4, 5, 6, 7]]


def test_insert_bounds_and_clip():
    grid = np.zeros((3, 4), dtype=int)
    sp = get_subpattern("jq_diamond")  # 8×8
    with pytest.raises(SubpatternError):
        insert_subpattern(grid, sp, 0, 0, [0, 1])
    out, placed = insert_subpattern(grid, sp, 1, 2, [0, 1], clip=True)
    assert placed == {"row": 1, "needle": 2, "rows": 2, "needles": 2, "clipped": True}
    assert out.shape == (3, 4)
    with pytest.raises(SubpatternError):
        insert_subpattern(grid, sp, 5, 0, [0, 1], clip=True)
    with pytest.raises(SubpatternError):
        insert_subpattern(grid, get_subpattern("rib_1x1"), 0, 0, [0])  # thiếu khe


def test_list_filters():
    assert {s.id for s in list_subpatterns(tag="bo")} == {"rib_1x1", "rib_2x2"}
    assert "text_bold_7" in {s.id for s in list_subpatterns(gauge="12G")}
    assert "text_bold_7" not in {s.id for s in list_subpatterns(gauge="7G")}


# ---- API ----
def test_api_list_get():
    r = client.get("/api/subpatterns", params={"tag": "jacquard"})
    assert r.status_code == 200 and "jq_diamond" in {s["id"] for s in r.json()}
    j = client.get("/api/subpatterns/rib_1x1").json()
    assert j["tile"] == [[0, 1]] and j["slots"] == ["Mũi phải", "Mũi trái"] and j["provisional"]
    assert client.get("/api/subpatterns/nope").status_code == 404


def test_api_insert_text_with_check():
    grid = [[0] * 40 for _ in range(10)]
    r = client.post("/api/subpatterns/text_bold_7/insert", json={
        "grid": grid, "row": 1, "needle": 2, "colors": [0, 1], "text": "knit", "check_preset_id": "12G"})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["placed"]["rows"] == 7 and j["placed"]["needles"] == 4 * 5 + 3
    assert j["grid"][0] == [0] * 40 and j["grid"][8] == [0] * 40  # hàng ngoài vùng chữ giữ nguyên
    assert any(1 in row for row in j["grid"][1:8])
    assert set(j["summary"]) == {"error", "warning", "verify"}


def test_api_insert_errors():
    base = {"grid": [[0] * 4] * 2, "row": 0, "needle": 0, "colors": [0, 1]}
    assert client.post("/api/subpatterns/nope/insert", json=base).status_code == 404
    assert client.post("/api/subpatterns/jq_diamond/insert", json=base).status_code == 422  # vượt biên
    assert client.post("/api/subpatterns/jq_checker/insert", json={**base, "colors": [0]}).status_code == 422
    assert client.post("/api/subpatterns/rib_1x1/insert", json={**base, "codes": [1]}).status_code == 422
    assert client.post("/api/subpatterns/jq_stripes/insert",
                       json={**base, "check_preset_id": "99G"}).status_code == 404
    assert client.post("/api/subpatterns/text_bold_7/insert",
                       json={**base, "grid": [[0] * 9] * 7}).status_code == 422  # thiếu text


# ---- Mẫu cấu trúc ghi vào lớp loại mũi (phiếu c13) ----
def test_structure_patterns_are_stitch_kind():
    kinds = {s.id: s.kind for s in SUBPATTERNS.values()}
    assert {k for k, v in kinds.items() if v == "stitch"} == {"rib_1x1", "rib_2x2", "cable_simple"}
    for sp in SUBPATTERNS.values():
        if sp.kind == "stitch":
            assert len(sp.stitch_codes) == len(sp.slots), sp.id
        else:
            assert sp.stitch_codes == (), sp.id
    meta = client.get("/api/subpatterns/rib_2x2").json()
    assert meta["kind"] == "stitch" and meta["stitch_codes"] == [1, 2]
    assert client.get("/api/subpatterns/jq_diamond").json()["kind"] == "color"


def test_api_insert_rib_writes_stitch_layer_not_colours():
    grid = [[7] * 6 for _ in range(2)]
    r = client.post("/api/subpatterns/rib_1x1/insert", json={"grid": grid, "row": 0, "needle": 0, "repeat_x": 3})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["kind"] == "stitch" and j["grid"] == grid  # lưới màu không đổi
    assert j["layer"][0] == [1, 2, 1, 2, 1, 2] and j["layer"][1] == [0] * 6
    # chèn tiếp vào lớp có sẵn, đổi mã tạm của khe
    r2 = client.post("/api/subpatterns/rib_1x1/insert", json={
        "grid": grid, "layer": j["layer"], "row": 1, "needle": 2, "codes": [3, None], "repeat_x": 2})
    j2 = r2.json()
    assert j2["layer"][1] == [0, 0, 3, 0, 3, 0] and j2["layer"][0] == j["layer"][0]


def test_api_stitch_layer_validation():
    grid = [[0] * 4] * 2
    bad = client.post("/api/subpatterns/rib_1x1/insert", json={"grid": grid, "layer": [[0] * 3] * 2, "row": 0, "needle": 0})
    assert bad.status_code == 422
    neg = client.post("/api/subpatterns/rib_1x1/insert", json={"grid": grid, "layer": [[-1] * 4] * 2, "row": 0, "needle": 0})
    assert neg.status_code == 422
