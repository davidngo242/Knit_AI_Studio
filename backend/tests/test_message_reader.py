"""Đọc cả lời nhắn: đổi ý theo lượt nói (app.ai.reader) và thông số kỹ thuật dệt (app.ai.knit)."""
import json
from pathlib import Path

import pytest
from app.ai import knit, service
from engine import rules as shared

ROOT = Path(__file__).resolve().parents[2]


def ids(r):
    return {w.rule for w in r.warnings}


@pytest.mark.parametrize("text, check", [
    ("Nền đen, trái tim đỏ. À thôi đổi trái tim thành bông tuyết trắng", lambda r: r.motif == "snow" and r.color_names[:2] == ["Đen", "Trắng"]),
    ("con mèo trắng ở ngực trái, nền navy, cao 8 cm", lambda r: r.place == "nguc_trai" and r.motif_cm == 8),
    ("bông tuyết trắng giữa ngực, hai bên là ngôi sao vàng, nền đỏ", lambda r: r.motif == "snow" and [e.name for e in r.extras] == ["ngôi sao"]),
    ("làm y như cái hôm trước nha", lambda r: r.asks and not r.motif_found),
])
def test_reads_the_whole_message(text, check):
    r = service.parse(text)
    assert check(r), r.model_dump(exclude_defaults=True)


@pytest.mark.parametrize("text, want", [
    ("máy 7G, bo 2x2 cao mười sáu hàng, thân 200 kim 280 hàng", {"bo": "2x2", "bo_hang": 16, "so_kim": 200, "so_hang": 280}),
    ("12G mặt sau mắt chim, mỗi hàng 3 màu", {"mat_sau": "birdseye", "mau_hang": 3}),
    ("cứ 4 hàng giảm 2 kim", {"giam": (2, 4)}),
    ("miếng thử 60 kim ra 20 phân, 90 hàng ra 25 phân", {"mat_do": (30, 36)}),
    ("sợi 28/2 chạy máy 12", {"chi_so": 14}),
])
def test_knitting_numbers(text, want):
    k = service.parse(text).knit
    assert k and {f: getattr(k, f) for f in want} == want


@pytest.mark.parametrize("text, rules", [
    ("máy 7G, mặt sau để sợi nổi, đoạn dài nhất 5 mũi", {"float"}),
    ("máy 12G, mặt sau để sợi nổi, đoạn dài nhất 5 mũi", set()),
    ("máy 7G, mặt sau bag, đoạn dài nhất 9 mũi", set()),
    ("máy 7G, thân 350 kim", {"bed_width"}),
    ("máy 12G, một hàng 4 màu", {"row_colors_many"}),
    ("máy 12G, một hàng 5 màu", {"row_colors"}),
    ("máy 7G bo 2x2 lên 150 kim", {"rib_multiple"}),
    ("nách giảm 2 kim mỗi 3 hàng", {"narrow_fast"}),
    ("máy 7G, sợi vắt qua khe trống 20 kim", {"gap"}),
    ("máy 7G, sợi vắt qua khe trống 34 kim", {"k11"}),
])
def test_warnings_follow_shared_rules(text, rules):
    r = service.parse(text)
    assert ids(r) == rules
    assert all(w.level == shared.level(w.rule) for w in r.warnings)


def test_no_second_set_of_limits(monkeypatch):
    """Ngưỡng lấy từ presets/machines.json: đổi ở đó thì cảnh báo của Bộ não đổi theo."""
    presets = {p["id"]: p for p in json.loads((ROOT / "presets" / "machines.json").read_text(encoding="utf-8"))["presets"]}
    for g, m in knit.machine().items():
        assert m["bed"] == presets[g]["bed_needles"]["value"] and m["float"] == presets[g]["float_max_stitches"]["value"]
    wide = {g: {**m, "float": 9} for g, m in knit.machine().items()}
    monkeypatch.setattr(knit, "machine", lambda: wide)
    assert not ids(service.parse("máy 7G, mặt sau để sợi nổi, đoạn dài nhất 5 mũi"))


def test_contradiction_is_asked_not_guessed():
    r = service.parse("áo trơn một màu mà mỗi hàng 3 màu nha em")
    assert r.asks and (not r.knit or r.knit.kieu is None)
