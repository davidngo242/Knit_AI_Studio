import json

import pytest

from app.config import DEFAULT_PRESETS_PATH, load_machines
from app.schemas import MachinesConfig


def test_presets_has_7g_and_12g():
    cfg = load_machines()
    assert {p.id for p in cfg.presets} == {"7G", "12G"}


@pytest.mark.parametrize(
    "preset_id, gauge, pitch, float_range",
    [("7G", 7, 3.63, (3, 5)), ("12G", 12, 2.12, (5, 7))],
)
def test_preset_values_follow_spec(preset_id, gauge, pitch, float_range):
    p = load_machines().get(preset_id)
    assert p.gauge == gauge
    assert p.needle_pitch_mm == pytest.approx(25.4 / gauge, abs=0.01)
    assert p.needle_pitch_mm == pitch
    assert tuple(p.float_max_stitches.range) == float_range


def test_placeholders_are_flagged_pending():
    # Số liệu chưa có từ xưởng phải luôn được đánh dấu chờ khảo sát.
    cfg = load_machines()
    assert all(p.pending_workshop for p in cfg.presets)
    assert cfg.bmp_export.pending_workshop


def test_value_outside_range_is_rejected():
    raw = json.loads(DEFAULT_PRESETS_PATH.read_text(encoding="utf-8"))
    raw["presets"][0]["float_max_stitches"]["value"] = 99
    with pytest.raises(ValueError):
        MachinesConfig.model_validate(raw)


# ---- Spec 2.21: vùng kim dùng được (K1) và ngưỡng float theo kiểu mặt sau (K8)
from app.schemas import UsableNeedles  # noqa: E402


def test_usable_needles_count_and_validation():
    u = UsableNeedles(first=85, last=394)
    assert u.count == 310
    with pytest.raises(ValueError):
        UsableNeedles(first=10, last=9)


def test_max_pattern_needles_prefers_usable_range():
    p = load_machines().get("12G")
    assert p.max_pattern_needles == p.bed_needles.value  # chưa khai báo vùng kim
    q = p.model_copy(update={"usable_needles": UsableNeedles(first=85, last=394)})
    assert q.max_pattern_needles == 310


def test_float_limit_by_back_style():
    p = load_machines().get("7G")
    assert p.float_limit_for("float") == p.float_max_stitches
    assert p.float_limit_for("bag") is None
    assert p.float_limit_for("birdseye").pending_workshop
    with pytest.raises(ValueError):
        p.float_limit_for("zigzag")
