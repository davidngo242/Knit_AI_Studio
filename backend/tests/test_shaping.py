from dataclasses import replace

import pytest
from app.main import app
from engine.shaping import (
    Density,
    Measurements,
    Rules,
    Seam,
    add_band_seam,
    add_seam,
    armhole_cm,
    body_messages,
    cap_cm,
    density_from_swatch,
    fit_schedule,
    grade,
    half_body,
    plan_band,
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


# ----------------------------------------------------------- chừa đường may


def _drops(steps):
    return sum(s["amount"] * s["times"] for s in steps)


@pytest.mark.parametrize("seam", [Seam(), Seam(side=0.7, armhole=0.3), Seam(side=0.2, armhole=1, shoulder=0.3, neck=0), Seam(side=0)])
@pytest.mark.parametrize(("d", "style"), [(D7, "gradual"), (Density(47, 67), "block")])
def test_seam_keeps_the_sewn_size(d, style, seam):
    m, r = Measurements(), Rules(style=style)
    n, na = (max(1, round(x * d.wales / 10)) if x else 0 for x in (seam.side, seam.armhole))
    for base in (plan_body(m, d, r, True), plan_body(m, d, r, False), plan_body(m, d, r, True, "v"), plan_sleeve(m, d, r)):
        p = add_seam(base, seam)
        f = p.finished
        assert (f["w"], f["h"], f["dx"]) == (base.widest, base.total_rows, n)
        assert f["span"] == [[s[0][0], s[-1][1]] for s in base.profile]
        assert p.widest == base.widest + 2 * n and p.cast_on == base.cast_on + 2 * n
        assert p.total_rows == len(p.profile) == base.total_rows + f["top"]
        assert p.stitches_total == sum(b - a for s in p.profile for a, b in s) == int(p.mask().sum())
        # hai bên đối xứng, vải đem dệt luôn trùm kín hình sau khi may
        for r_, segs in enumerate(p.profile):
            assert segs[0][0] == p.widest - segs[-1][1]
            if r_ < base.total_rows:
                assert segs[0][0] <= base.profile[r_][0][0] + n
        # lịch giảm in cho thợ khớp với hình
        curve = next(s for s in p.sections if s["name"] in ("Nách", "Mũ tay"))
        steps = [s for s in curve["steps"] if s["kind"] != "bindoff_all"]
        assert curve["needles_from"] - 2 * _drops(steps) == curve["needles_to"]
        assert p.sections[-1]["row_to"] == p.total_rows
        assert na or n or p is not base


def test_seam_neck_hole_is_smaller_but_the_neck_line_stays():
    base = plan_body(Measurements(), D7, Rules(), True)
    p = add_seam(base, Seam())
    kept = len(base.neck_line)
    assert p.neck_line[:kept] == [[r, a + 1, b + 1] for r, a, b in base.neck_line]
    assert [r for r, *_ in p.neck_line] == list(range(p.neck_line[0][0], p.total_rows))  # tới hết các hàng chừa ở vai
    hole = [s[1][0] - s[0][1] for s in p.profile if len(s) == 2]
    assert hole[-1] == base.neck_line[-1][2] - base.neck_line[-1][1] - 2
    neck = next(s for s in p.sections if s["name"] == "Cổ")
    assert neck["steps"][0]["amount"] + 2 * _drops(neck["steps"][1:]) == hole[-1]


def test_no_seam_gives_the_same_piece():
    p = plan_body(Measurements(), D7, Rules())
    assert add_seam(p, Seam(0, 0, 0, 0)) is p


def test_adjust_percent_and_limits():
    assert Seam(width_pct=10, length_pct=-5).adjust(Density(50, 60)).needles(10) == 55
    assert Seam().adjust(D7) is D7
    for bad in ({"side": -1}, {"neck": 4}, {"width_pct": 80}):
        with pytest.raises(ValueError):
            Seam(**bad)


def test_band_seam():
    p = plan_band(40, 5, Density(47, 67))
    one, two = add_band_seam(p, Seam()), add_band_seam(p, Seam(), folded=True)
    assert (one.widest - p.widest, one.total_rows - p.total_rows, two.total_rows - p.total_rows) == (4, 3, 6)


def test_api_seam_is_opt_in():
    ask = {"id": "f", "kind": "front", "preset_id": "12G"}
    get = lambda *items: client.post("/api/shaping/pieces", json={"items": list(items)}).json()  # noqa: E731
    old = get(ask, {"id": "b", "kind": "back", "preset_id": "12G"}, {"id": "s", "kind": "sleeve", "preset_id": "12G"})
    seam = {"seam": {"side": 0.5, "armhole": 0.5, "shoulder": 0.5, "neck": 0.5}}
    new = get(ask | seam, {"id": "b", "kind": "back", "preset_id": "12G"} | seam, {"id": "s", "kind": "sleeve", "preset_id": "12G"} | seam)
    assert "finished" not in old["pieces"]["f"]
    assert (old["pieces"]["f"]["widest"], new["pieces"]["f"]["widest"]) == (236, 240)
    assert (old["pieces"]["f"]["total_rows"], new["pieces"]["f"]["total_rows"]) == (415, 418)
    # so đường ráp và vòng cổ theo hình sau khi may nên không đổi
    assert old["checks"] == new["checks"] and old["neck_opening_cm"] == new["neck_opening_cm"]
    half = get(ask | seam | {"half": True})["pieces"]["f"]
    assert half["widest"] == 120 and half["finished"]["w"] == 118
    assert "error" in get(ask | {"seam": {"side": 9}})["pieces"]["f"]


def test_open_front_armhole_stops_at_the_shoulder():
    m, d, rules = Measurements(), Density(28, 40), Rules()
    whole = plan_body(m, d, rules)
    assert armhole_cm(half_body(whole), m) == armhole_cm(whole, m)


@pytest.mark.parametrize(("depth", "warned"), [(2.0, False), (0.8, True)])
def test_neck_warns_only_when_the_width_is_not_reached(depth, warned):
    m = Measurements(neck_width=19, neck_depth_back=depth)
    p = plan_body(m, Density(28, 40), Rules(), front=False)
    _, a, b = p.neck_line[-1]
    assert (b - a < p.density.needles(m.neck_width)) is warned
    assert any(x.level == "warn" and x.msg.startswith("Cổ:") for x in p.messages) is warned


@pytest.mark.parametrize("it", [
    {"kind": "back", "preset_id": "7G", "measurements": {"chest_width": 3, "cap_height": 1}},
    {"kind": "front", "preset_id": "12G", "neck": "u", "measurements": {"neck_width": 60, "neck_depth_front": 180}},
    {"kind": "front", "preset_id": "12G", "neck": "v", "measurements": {"chest_width": 42, "shoulder_width": 96, "armhole_depth": 49}},
    {"kind": "sleeve", "preset_id": "7G", "measurements": {"upper_arm_width": 1, "cap_height": 1}},
])
def test_api_odd_sizes_give_an_answer_not_a_crash(it):
    r = client.post("/api/shaping/pieces", json={"items": [{"id": "x", "seam": {}, **it}]})
    assert r.status_code == 200
    piece = r.json()["pieces"]["x"]
    assert "error" in piece or piece["total_rows"] > 0


def test_separate_rib_starts_at_the_body():
    m, d = Measurements(hem_height=0, cuff_height=0), Density(47, 67)
    for plan in (plan_body(m, d, Rules()), plan_sleeve(m, d, Rules())):
        assert not any(s["name"] in ("Bo gấu", "Bo tay") for s in plan.sections)
        assert plan.sections[0]["row_from"] == 1


def test_band_seam_upright_swaps_edges():
    p = plan_band(5, 60, Density(47, 67))
    q = add_band_seam(p, Seam(side=1, neck=0.5), upright=True)
    assert (q.widest - p.widest, q.total_rows - p.total_rows) == (2, 14)  # cạnh ráp 2 kim, hai đầu 7 hàng mỗi đầu
    assert q.finished["w"] == p.widest and q.finished["h"] == p.total_rows


def test_body_messages_names_each_edge():
    a = Measurements()
    assert body_messages(a, a) == []
    b = replace(a, shoulder_width=a.shoulder_width - 2, armhole_depth=a.armhole_depth + 1, body_length=a.body_length + 1)
    assert [x.params["edge"] for x in body_messages(a, b)] == ["Đường vai", "Cao nách"]
    assert body_messages(a, replace(a, chest_width=a.chest_width + 4)) == []


def test_api_collar_follows_the_neckline_and_reports_bodies():
    f, b = {"id": "front.1", "kind": "front", "preset_id": "12G"}, {"id": "back.1", "kind": "back", "preset_id": "12G", "measurements": {"shoulder_width": 38}}
    collar = {"id": "neck.1", "kind": "band", "preset_id": "12G", "width_cm": 99, "height_cm": 5, "around": [f, b]}
    r = client.post("/api/shaping/pieces", json={"items": [f, b, collar]}).json()
    assert r["pieces"]["neck.1"]["width_cm"] == pytest.approx(r["neck_opening_cm"] * 0.9, abs=0.1)
    assert [c["at"] for c in r["checks"] if c["params"].get("edge") == "Đường vai"] == ["1"]
    wide = [{**x, "measurements": {**x.get("measurements", {}), "neck_width": 22}} for x in (f, b)]
    r2 = client.post("/api/shaping/pieces", json={"items": [{**collar, "around": wide}]}).json()
    assert r2["pieces"]["neck.1"]["width_cm"] > r["pieces"]["neck.1"]["width_cm"]


def test_api_low_edge_without_joined_rib():
    """Bo rời chừa phần ráp, không bo thêm phần gập; bỏ phần đó đi thì mảnh đúng chiều dài đã nhập."""
    seam = {"side": 0.5, "armhole": 0.5, "shoulder": 0.5, "neck": 0.5}
    for kind, high, long in (("front", "hem_height", 56), ("sleeve", "cuff_height", 38)):
        key = "body_length" if kind == "front" else "sleeve_length"
        base = {"id": "p", "kind": kind, "preset_id": "12G", "measurements": {high: 0, key: long}}
        low = lambda **x: client.post("/api/shaping/pieces", json={"items": [{**base, **x}]}).json()["pieces"]["p"]  # noqa: E731
        bare, apart, none, raw_none = low(), low(seam=seam), low(seam=seam, turn_cm=2), low(turn_cm=2)
        assert "finished" not in bare
        d = apart["density"]["courses"] / 10
        assert abs(apart["finished"]["bottom"] - 0.5 * d) <= 1
        assert abs(none["finished"]["bottom"] - 2 * d) <= 1
        for p in (apart, none):
            assert p["finished"]["h"] - p["finished"]["bottom"] == bare["total_rows"]
        assert raw_none["total_rows"] - raw_none["finished"]["bottom"] == bare["total_rows"]
        assert any("gập vào trong" in m["text"] for m in none["messages"])
        assert not any("gập vào trong" in m["text"] for m in apart["messages"])
        joined = client.post("/api/shaping/pieces", json={"items": [{**base, "measurements": {}, "turn_cm": 2}]}).json()["pieces"]["p"]
        assert "finished" not in joined  # có bo liền thì không gập
