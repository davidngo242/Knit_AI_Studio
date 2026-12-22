import pytest
from app.main import app
from engine.shaping import (
    Density,
    Measurements,
    Rules,
    armhole_cm,
    cap_cm,
    density_from_swatch,
    fit_schedule,
    grade,
    half_body,
    plan_body,
    plan_garment,
    plan_grading,
    plan_sleeve,
    schedule,
    seam_messages,
)
from fastapi.testclient import TestClient

client = TestClient(app)
D7 = Density(28, 40)


def test_schedule_sums_and_even_intervals():
    s = schedule(8, 48, 2)
    assert sum(a * t for a, t in ((x["amount"], x["times"]) for x in s["steps"])) == 8
    assert all(x["every"] % 2 == 0 for x in s["steps"])
    assert s["rows_used"] <= 48 and not s["overflow"]


def test_schedule_remainder_and_overflow():
    s = schedule(5, 40, 2)  # 2+2+1
    assert [o[1] for o in s["offsets"]] == [2, 2, 1]
    o = schedule(5, 6, 1)
    assert o["overflow"] is True
    assert schedule(0, 10, 1)["offsets"] == []
    with pytest.raises(ValueError):
        schedule(3, 10, 0)


def test_density_and_swatch():
    assert D7.needles(50) == 140 and D7.rows(62) == 248
    d = density_from_swatch(28, 40, 10, 10)
    assert (d.wales, d.courses, d.provisional) == (28, 40, False)
    with pytest.raises(ValueError):
        density_from_swatch(0, 1, 1, 1)


def test_body_profile_consistent_with_steps():
    m = Measurements()
    p = plan_body(m, D7, Rules(), front=True)
    assert p.cast_on == 140 and p.widest == 140 and p.total_rows == 248
    # hàng đầu đủ bề rộng, hàng cuối chỉ còn bậc gập vai cuối
    assert p.profile[0] == [[0, 140]]
    w = [sum(b - a for a, b in segs) for segs in p.profile]
    assert w[24] == 140  # hết bo, chưa vào nách
    # sau nách giảm đúng (W - vai)/2 mỗi bên: rộng ngoài ở ngay trước vai = 118
    a_end = 248 - 12  # trước vai
    assert p.profile[a_end - 1][0][0] == 11 and p.profile[a_end - 1][-1][1] == 140 - 11
    # mọi hàng đối xứng quanh tâm
    for segs in p.profile:
        assert segs[0][0] + segs[-1][1] == 140
    # cổ tách đôi ở hàng cuối, mỗi vai còn đúng số kim vai cuối
    last = p.profile[-1]
    assert len(last) == 2 and last[0][1] - last[0][0] == p.final_needles
    assert p.mask().sum() == p.stitches_total


def test_back_neck_shallower_than_front():
    f = plan_body(Measurements(), D7, Rules(), True)
    b = plan_body(Measurements(), D7, Rules(), False)
    assert sum(1 for s in f.profile if len(s) == 2) > sum(1 for s in b.profile if len(s) == 2)


def test_sleeve_increases_to_upper_arm():
    p = plan_sleeve(Measurements(), D7, Rules())
    # số đo phẳng là nửa vòng, mảnh tay khép ống nên khổ gấp đôi: 2 × 9 cm và 2 × 18 cm
    assert p.cast_on == 50 and p.widest == 102
    assert p.profile[0] == [[26, 76]]
    row_underarm = 44 * 4 - 1
    assert p.profile[row_underarm][0][1] - p.profile[row_underarm][0][0] == 102
    assert p.final_needles == 26  # đỉnh = cap_top_width 9 cm


def test_block_style_matches_workshop_drawing():
    """Khổ và nấc gập đọc từ một mẫu 12G đã dệt đạt (MAU 1): thân 280 → 232 kim, tay 220 → 140 kim."""
    d = Density(50, 100)
    m = Measurements(chest_width=56, shoulder_width=46.4, armhole_depth=15, body_length=51, hem_height=3,
                     cuff_width=20.4, upper_arm_width=22, cuff_height=3, sleeve_length=14.7, cap_height=12, cap_top_width=28)
    body = plan_body(m, d, Rules(style="block"), front=False)
    outline = [segs[-1][1] - segs[0][0] for segs in body.profile]
    assert outline[0] == 280 and outline[-1] == 232
    assert [w for i, w in enumerate(outline) if i == 0 or w != outline[i - 1]] == [280, 256, 232]
    assert all(len(segs) == 1 for segs in body.profile) and body.neck_line  # cổ cắt may, chỉ có đường dẫn
    s = plan_sleeve(m, d, Rules(style="block"))
    cap = [segs[0][1] - segs[0][0] for segs in s.profile[147:]]
    assert s.cast_on == 204 and [w for i, w in enumerate(cap) if i == 0 or w != cap[i - 1]] == [204, 188, 172, 156, 140]
    assert 20 <= cap.count(188) <= 28  # xưởng: 24 hàng mỗi nấc


@pytest.mark.parametrize("neck", ["round", "u", "v"])
def test_neck_types_reach_neck_width(neck):
    m = Measurements(neck_depth_front=20 if neck == "v" else 12)
    p = plan_body(m, D7, Rules(), True, neck)
    line = p.neck_line
    assert line[-1][2] - line[-1][1] == 50 and line[-1][1] + line[-1][2] == p.widest
    assert (line[0][2] - line[0][1] <= 4) == (neck == "v")
    assert not [x for x in p.messages if x.level != "info"]
    half = half_body(p)
    assert half.widest == 70 and 2 * half.stitches_total == p.stitches_total


def test_auto_step_when_rows_are_short():
    assert schedule(35, 60, 1)["overflow"]
    s = fit_schedule(35, 60, 1)
    assert not s["overflow"] and sum(a for _, a in s["offsets"]) == 35


def test_seam_check_suggests_cap_height():
    d = D7
    for cap, level in ((10, "info"), (16, "warn")):
        m = Measurements(cap_height=cap)
        out = seam_messages(plan_body(m, d, Rules()), plan_sleeve(m, d, Rules()), m, Rules())
        assert [x.level for x in out] == [level], cap
    h = out[0].params["h"]
    fixed = Measurements(cap_height=h)
    assert abs(armhole_cm(plan_body(fixed, d, Rules()), fixed) - cap_cm(plan_sleeve(fixed, d, Rules()), fixed)) <= 2.5


def test_api_pieces_each_piece_on_its_own():
    items = [
        {"id": "front", "kind": "front", "neck": "v", "measurements": {"neck_depth_front": 20}},
        {"id": "back", "kind": "back"}, {"id": "sleeve", "kind": "sleeve"},
        {"id": "neck", "kind": "band", "preset_id": "12G", "width_cm": 40, "height_cm": 8, "with_profile": False},
        {"id": "bad", "kind": "sleeve", "measurements": {"cuff_height": 90}},
        {"id": "huge", "kind": "band", "width_cm": 200, "height_cm": 200, "density": {"wales": 200, "courses": 300}},
    ]
    j = client.post("/api/shaping/pieces", json={"items": items}).json()
    p = j["pieces"]
    assert p["front"]["widest"] == 140 and len(p["front"]["profile"]) == p["front"]["total_rows"] == 248
    assert p["neck"]["widest"] == 188 and "profile" not in p["neck"]
    assert "error" in p["bad"] and "error" in p["huge"]
    assert [c["level"] for c in j["checks"]] == ["info"] and j["neck_opening_cm"] > 40
    assert client.post("/api/shaping/pieces", json={"items": []}).status_code == 422


def test_invalid_measurements():
    with pytest.raises(ValueError):
        Measurements(chest_width=-1)
    errs = [x for x in Measurements(shoulder_width=60).check() if x.level == "error"]
    assert errs
    with pytest.raises(ValueError):
        plan_body(Measurements(body_length=20), D7, Rules())
    with pytest.raises(ValueError):
        Rules(armhole_dec_step=0)


def test_garment_flags_bed_overflow_and_provisional():
    g = plan_garment(Measurements(chest_width=130), D7, max_needles=336)
    assert any(m.level == "error" and "kim" in m.text for m in g["messages"] + g["pieces"][0].messages) or \
        any("giường máy" in m.text for m in g["messages"])
    assert any("số tạm" in m.text for m in g["messages"])


def test_grade_steps_and_overrides():
    t = grade(Measurements(), "M", ["S", "M", "L", "XL"])
    assert t["M"].chest_width == 50 and t["L"].chest_width == 52.5 and t["S"].chest_width == 47.5 and t["XL"].chest_width == 55
    t2 = grade(Measurements(), "M", ["S", "M", "L"], overrides={"L": {"chest_width": 54}})
    assert t2["L"].chest_width == 54
    with pytest.raises(ValueError):
        grade(Measurements(), "XXL", ["S", "M"])
    with pytest.raises(ValueError):
        grade(Measurements(), "M", ["M", "M"])
    with pytest.raises(ValueError):
        grade(Measurements(), "M", ["S", "M"], step={"foo": 1})


def test_grading_compare_monotonic():
    r = plan_grading(Measurements(), "M", ["S", "M", "L", "XL"], D7)
    front = [x for x in r["compare"] if x["piece"] == "body_front"]
    assert [x["d_cast_on"] for x in front][1] == 0
    assert [x["cast_on"] for x in front] == sorted(x["cast_on"] for x in front)


def test_api_defaults_plan_grade_density():
    d = client.get("/api/shaping/defaults?preset_id=12G").json()
    assert d["density"]["provisional"] and d["max_needles"]
    r = client.post("/api/shaping/plan", json={"preset_id": "7G"})
    assert r.status_code == 200
    j = r.json()
    assert [p["piece"] for p in j["pieces"]] == ["body_front", "body_back", "sleeve"] and "Thân trước" in j["text"]
    assert any("tạm" in m["text"] for m in j["messages"])
    meas = client.post("/api/shaping/plan", json={"density": {"wales": 30, "courses": 44}}).json()
    assert not any("Mật độ là số tạm" in m["text"] for m in meas["messages"])
    assert client.post("/api/shaping/plan", json={"measurements": {"chest_width": -3}}).status_code == 422
    assert client.post("/api/shaping/plan", json={"measurements": {"bogus": 3}}).status_code == 422
    assert client.post("/api/shaping/plan", json={"preset_id": "99G"}).status_code == 404
    g = client.post("/api/shaping/grade", json={"preset_id": "12G"})
    assert g.status_code == 200 and set(g.json()["plans"]) == {"S", "M", "L", "XL"}
    assert client.post("/api/shaping/grade", json={"base_size": "Q"}).status_code == 422
    s = client.post("/api/shaping/density", json={"stitches": 28, "rows": 40, "width_cm": 10, "height_cm": 10})
    assert s.json() == {"wales": 28.0, "courses": 40.0}
