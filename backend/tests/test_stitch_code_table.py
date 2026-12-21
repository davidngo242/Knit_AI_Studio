"""Kiểm toàn vẹn bảng mã mũi 0–255 và bảng Option Line (frontend/src/lib/knit/*.json, nguồn dùng chung cho UI, spec, prototype)."""

import json
import re
from pathlib import Path

from engine import subpatterns

KNIT = Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "knit"
CODES = json.loads((KNIT / "stitch-codes.json").read_text(encoding="utf-8"))
OPTS = json.loads((KNIT / "option-lines.json").read_text(encoding="utf-8"))
BASIC = {
    0,
    1,
    2,
    3,
    11,
    12,
    16,
}  # David 03/12: chỉ mã này giữ sạch nhãn "chưa kiểm chứng"
GROUPS = {"miss", "knit", "tuck", "transfer", "move", "cable", "feeder", "control"}


def test_codes_unique_in_range_and_grouped():
    codes = [c["code"] for c in CODES["codes"]]
    assert len(codes) == len(set(codes))
    assert all(0 <= k <= 255 for k in codes)
    assert {g["id"] for g in CODES["groups"]} == GROUPS
    assert all(c["group"] in GROUPS for c in CODES["codes"])
    assert all(c["vi"].strip() and c["en"].strip() for c in CODES["codes"])
    assert all(re.fullmatch(r"#[0-9a-f]{6}", c["color"]) for c in CODES["codes"])


def test_only_basic_codes_are_clean():
    assert {c["code"] for c in CODES["codes"] if c["basic"]} == BASIC


def test_notes_are_bilingual():
    for c in CODES["codes"]:
        assert bool(c.get("note")) == bool(c.get("noteEn")), c["code"]


def test_doubtful_ranges_carry_a_note():
    by = {c["code"]: c for c in CODES["codes"]}
    for k in (4, 5, 14, 15, 91, 13, 116, 51):  # chỗ đáng nghi hoặc hai nguồn lệch nhau
        assert by[k].get("note") or by[k - 1 if k in (5, 15) else k].get("note"), k


def test_subpattern_codes_are_in_table():
    used = set()
    for sp in subpatterns.list_subpatterns():
        used |= {int(v) for v in getattr(sp, "stitch_codes", []) or []}
    assert used <= {c["code"] for c in CODES["codes"]}, used


def test_option_lines_unique_and_p1_order():
    keys = [(o["side"], o["n"]) for o in OPTS["lines"]]
    assert len(keys) == len(set(keys))
    assert all(o["status"] in {"both", "doc", "ref", "conflict"} for o in OPTS["lines"])
    p1 = sorted((o["p1"], f"{o['side']}{o['n']}") for o in OPTS["lines"] if o["p1"])
    assert [k for _, k in p1] == ["R3", "R6", "L10"]


def test_data_002_feeder_codes_122_124_and_unique_colors():
    by = {c["code"]: c for c in CODES["codes"]}
    all_colors = [c["color"].lower() for c in CODES["codes"]]
    for code in (122, 123, 124):
        assert code in by
        c = by[code]
        assert c["group"] == "feeder"
        assert c["basic"] is False
        assert c["vi"].strip() and c["en"].strip()
        assert all_colors.count(c["color"].lower()) == 1, f"Duplicate color for code {code}: {c['color']}"


def test_data_002_option_lines_added_and_updated():
    by = {(o["side"], o["n"]): o for o in OPTS["lines"]}
    for key in (("L", 20), ("R", 2), ("R", 4), ("R", 16)):
        assert key in by
        assert by[key]["status"] == "doc"
        assert by[key]["vi"].strip() and by[key]["en"].strip() and by[key]["doc"].strip()
    assert "11–13" in by[("R", 5)]["doc"] and by[("R", 5)]["status"] == "both"
    assert "31" in by[("R", 8)]["doc"] and "32" in by[("R", 8)]["doc"]
    assert "2" in by[("R", 9)]["doc"] and "21" in by[("R", 9)]["doc"] and by[("R", 9)]["status"] == "both"


def test_knit_json_roundtrip_indent_1():
    for name in ("stitch-codes.json", "option-lines.json"):
        raw = (KNIT / name).read_text(encoding="utf-8")
        assert raw == json.dumps(json.loads(raw), ensure_ascii=False, indent=1), name
