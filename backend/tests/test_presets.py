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
