import numpy as np
import pytest

from engine import PIPELINE_ORDER
from engine.quantize import colors_per_row
from engine.resample import target_grid_size


def test_pipeline_order_matches_spec():
    assert PIPELINE_ORDER == ("resample", "quantize", "denoise", "float_check", "export_pack")


@pytest.mark.parametrize(
    "w, h, wales, courses, expected",
    [(40, 8, 56, 80, (224, 64)), (10, 10, 28, 40, (28, 40)), (0.01, 0.01, 28, 40, (1, 1))],
)
def test_target_grid_size(w, h, wales, courses, expected):
    assert target_grid_size(w, h, wales, courses) == expected


def test_colors_per_row():
    grid = np.array([[0, 0, 1], [0, 1, 2], [3, 3, 3]])
    assert colors_per_row(grid).tolist() == [2, 3, 1]
