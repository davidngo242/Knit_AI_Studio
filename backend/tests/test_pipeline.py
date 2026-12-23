import io

import numpy as np
import pytest
from app.config import load_machines
from app.main import app
from engine.denoise import remove_small_clusters
from engine.float_check import FloatRun, find_floats
from engine.locate import CheckLimits, check_grid, summarize
from engine.quantize import (
    colors_per_row,
    enforce_row_color_limit,
    map_to_yarn_palette,
    merge_similar_colors,
    quantize_lab,
)
from engine.resample import grid_size_for_image, resample_to_grid
from fastapi.testclient import TestClient
from PIL import Image

client = TestClient(app)


# ---- resample ----
def test_grid_size_for_image_keeps_aspect():
    # ảnh vuông, mũi cao hơn rộng (courses > wales) → nhiều hàng hơn kim
    n, r = grid_size_for_image(100, 100, 28, 28, 40)
    assert (n, r) == (28, 40)
    assert grid_size_for_image(200, 100, 56, 28, 40) == (56, 40)


def test_resample_shape_and_flat_colour():
    img = np.zeros((90, 120, 3), np.uint8)
    img[:] = (200, 30, 30)
    out = resample_to_grid(img, 20, 15)
    assert out.shape == (15, 20, 3)
    assert np.abs(out.astype(int) - np.array([200, 30, 30])).max() <= 1


def test_resample_rejects_bad_input():
    with pytest.raises(ValueError):
        resample_to_grid(np.zeros((4, 4), np.uint8), 2, 2)
    with pytest.raises(ValueError):
        resample_to_grid(np.zeros((4, 4, 3), np.uint8), 0, 2)


# ---- quantize ----
def _three_colour_img():
    img = np.zeros((12, 12, 3), np.uint8)
    img[:, :4] = (255, 0, 0)
    img[:, 4:8] = (0, 255, 0)
    img[:, 8:] = (0, 0, 255)
    return img


def test_quantize_lab_three_colours():
    grid, pal = quantize_lab(_three_colour_img(), 3)
    assert len(pal) == 3 and grid.shape == (12, 12)
    assert len(np.unique(grid[:, 0:4])) == 1 and grid[0, 0] != grid[0, 5] != grid[0, 10]


def test_quantize_fewer_unique_colours_than_requested():
    img = np.full((4, 4, 3), 50, np.uint8)
    grid, pal = quantize_lab(img, 5)
    assert len(pal) == 1 and (grid == 0).all()


def test_merge_similar_colors():
    pal = np.array([[200, 0, 0], [202, 2, 0], [0, 0, 200]], np.uint8)
    grid = np.array([[0, 0, 1, 2], [0, 1, 1, 2]])
    g, p = merge_similar_colors(grid, pal, 10.0)
    assert len(p) == 2
    assert g[0, 0] == g[0, 2] and g[0, 0] != g[0, 3]


def test_map_to_yarn_palette():
    yarn = np.array([[255, 255, 255], [0, 0, 0], [250, 10, 10]], np.uint8)
    pal = np.array([[240, 0, 0], [10, 10, 10]], np.uint8)
    assert map_to_yarn_palette(pal, yarn).tolist() == [2, 1]


def test_enforce_row_color_limit():
    pal = np.array([[255, 0, 0], [250, 20, 20], [0, 0, 255], [0, 255, 0]], np.uint8)
    grid = np.array([[0, 0, 0, 1, 2, 2, 3], [0, 0, 2, 2, 2, 0, 0]])
    out = enforce_row_color_limit(grid, pal, 2)
    assert colors_per_row(out).max() <= 2
    assert out[0, 3] == 0  # màu 1 (gần màu 0) gộp vào 0
    assert (out[1] == grid[1]).all()  # hàng đạt giới hạn giữ nguyên
    assert grid[0, 3] == 1  # không sửa input


# ---- denoise ----
def test_remove_small_clusters():
    g = np.zeros((5, 5), int)
    g[2, 2] = 1
    out = remove_small_clusters(g, 2)
    assert (out == 0).all()
    assert g[2, 2] == 1


def test_remove_small_clusters_keeps_big():
    g = np.zeros((4, 6), int)
    g[:, 3:] = 1
    assert (remove_small_clusters(g, 3) == g).all()


# ---- float ----
def test_find_floats_fixed_matrix():
    grid = np.array([
        [0, 1, 1, 1, 1, 1, 1, 0],  # màu 0 trôi 6 mũi giữa kim 0 và 7
        [0, 0, 1, 1, 0, 0, 0, 0],  # màu 0 trôi 2 mũi
        [1, 1, 1, 1, 1, 1, 1, 1],
    ])
    assert find_floats(grid, 5) == [FloatRun(row=0, start=1, length=6, color=0)]
    assert len(find_floats(grid, 1)) == 2
    assert find_floats(grid, 6) == []


# ---- locate ----
LIM = CheckLimits(max_float=4, max_float_hard=5, max_colors=3, max_colors_hard=4,
                  min_cluster=2, pending=True)


def test_check_grid_clean():
    g = np.zeros((4, 8), int)
    g[:, 4:] = 1
    assert check_grid(g, LIM) == []


def test_check_grid_float_severity():
    g = np.zeros((1, 10), int)
    g[0, 1:6] = 1   # màu 0 trôi 5 > 4
    iss = [i for i in check_grid(g, LIM) if i.code == "FLOAT"]
    assert [i.severity for i in iss] == ["warning"]
    assert (iss[0].row, iss[0].needle, iss[0].length) == (0, 1, 5)
    g2 = np.zeros((1, 12), int)
    g2[0, 1:8] = 1  # trôi 7: sợi dài luôn là Vàng (spec A5 23/12)
    assert [i.severity for i in check_grid(g2, LIM) if i.code == "FLOAT"] == ["warning"]
    # ngưỡng đã xác nhận → warning
    firm = CheckLimits(4, 5, 3, 4, 2, pending=False)
    assert [i.severity for i in check_grid(g, firm) if i.code == "FLOAT"] == ["warning"]


def test_check_grid_row_colors_and_cluster():
    g = np.array([[0, 0, 1, 1, 2, 2, 3, 3],
                  [0, 0, 0, 0, 0, 0, 0, 0],
                  [0, 0, 0, 0, 0, 0, 0, 0]])
    g[2, 3] = 5  # ô lẻ
    iss = check_grid(g, LIM)
    rc = [i for i in iss if i.code == "ROW_COLORS"]
    assert len(rc) == 1 and rc[0].row == 0 and rc[0].severity == "info"
    sc = [i for i in iss if i.code == "SMALL_CLUSTER"]
    assert any((i.row, i.needle, i.length) == (2, 3, 1) for i in sc)
    assert summarize(iss)["info"] >= 2
    # sắp theo mức: error trước
    sev = [i.severity for i in iss]
    assert sev == sorted(sev, key={"error": 0, "warning": 1, "info": 2}.get)


def test_limits_from_preset():
    p = load_machines().get("12G")
    lim = CheckLimits.from_preset(p)
    assert (lim.max_float, lim.max_float_hard, lim.max_colors, lim.min_cluster) == (6, 7, 3, 2)
    assert lim.pending


# ---- API ----
def _png(img: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(img).save(buf, "PNG")
    return buf.getvalue()


def test_api_from_image():
    img = _three_colour_img()
    img = np.kron(img, np.ones((5, 5, 1), np.uint8))
    r = client.post("/api/grid/from-image", data={"preset_id": "7G", "needles": 24, "n_colors": 3},
                    files={"file": ("a.png", _png(img), "image/png")})
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["needles"] == 24 and d["rows"] == len(d["grid"]) and len(d["grid"][0]) == 24
    assert len(d["palette"]) == 3 and all(c.startswith("#") for c in d["palette"])
    assert d["thresholds_pending"] is True
    assert max(max(row) for row in d["grid"]) < len(d["palette"])


def test_api_from_image_errors():
    f = {"file": ("a.png", b"not an image", "image/png")}
    assert client.post("/api/grid/from-image", data={"preset_id": "7G", "needles": 10}, files=f).status_code == 400
    ok = {"file": ("a.png", _png(np.zeros((4, 4, 3), np.uint8)), "image/png")}
    assert client.post("/api/grid/from-image", data={"preset_id": "9G", "needles": 10}, files=ok).status_code == 404


def test_api_check():
    grid = [[0] + [1] * 8 + [0], [0] * 10]
    r = client.post("/api/grid/check", json={"preset_id": "7G", "grid": grid})
    assert r.status_code == 200
    d = r.json()
    assert d["rows"] == 2 and d["needles"] == 10
    assert d["summary"]["error"] + d["summary"]["warning"] + d["summary"]["info"] == len(d["issues"])
    assert d["issues"][0]["code"] == "FLOAT" and d["issues"][0]["severity"] == "warning"
    assert d["issues"][0]["severity_label"] == "Vàng"
    r2 = client.post("/api/grid/check", json={"preset_id": "7G", "grid": grid, "max_float": 20})
    assert not [i for i in r2.json()["issues"] if i["code"] == "FLOAT"]


def test_api_check_validation():
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0, 1], [0]]}).status_code == 422
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": []}).status_code == 422
    assert client.post("/api/grid/check", json={"preset_id": "x", "grid": [[0]]}).status_code == 404


# ---- Spec 2.21: K8 theo kiểu mặt sau
def test_float_check_follows_back_style():
    import numpy as np
    from app.config import load_machines
    from engine.locate import CheckLimits, check_grid
    p = load_machines().get("12G")
    g = np.zeros((1, 20), dtype=int)
    g[0, 0] = 1
    g[0, 19] = 1  # màu 0 nằm kẹp, màu 1 trôi 18 mũi
    flo = [i for i in check_grid(g, CheckLimits.from_preset(p)) if i.code == "FLOAT"]
    assert flo
    bag = CheckLimits.from_preset(p, "bag")
    assert not bag.check_float and not [i for i in check_grid(g, bag) if i.code == "FLOAT"]
    bird = [i for i in check_grid(g, CheckLimits.from_preset(p, "birdseye")) if i.code == "FLOAT"]
    assert bird and "mắt chim" in bird[0].message


def test_grid_check_api_accepts_back_style():
    from app.main import app
    from fastapi.testclient import TestClient
    client = TestClient(app)
    r = client.post("/api/grid/check", json={"preset_id": "12G", "grid": [[0] * 3 + [1] + [0] * 20 + [1]], "back_style": "bag"})
    assert r.status_code == 200 and r.json()["back_style"] == "bag"
    assert not [i for i in r.json()["issues"] if i["code"] == "FLOAT"]
    assert client.post("/api/grid/check", json={"preset_id": "12G", "grid": [[0, 1]], "back_style": "x"}).status_code == 422


def test_outside_piece_cells_are_not_yarn():
    """AG-002: -1 (ngoài hình mảnh) không tính màu, không tính cụm, và cắt đoạn float."""
    from engine.denoise import find_small_clusters, remove_small_clusters

    g = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])
    assert find_floats(g, 4) == []
    assert find_floats(g, 1) == [FloatRun(0, 2, 2, 0), FloatRun(0, 6, 2, 0)]
    assert not [i for i in check_grid(g, LIM) if i.code == "ROW_COLORS"]
    assert all(c["color"] >= 0 for c in find_small_clusters(g, 4))
    lone = np.array([[-1, -1, -1], [-1, 1, -1], [-1, -1, -1]])
    assert (remove_small_clusters(lone, 4) == lone).all()


def test_grid_check_api_accepts_outside_cells():
    from app.main import app
    from fastapi.testclient import TestClient

    client = TestClient(app)
    ok = client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[-1, 0, 0, 0, 0, -1]]})
    assert ok.status_code == 200
    assert client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[-2, 0]]}).status_code == 422


def test_bed_width_check_is_opt_in_and_wired_in_grid_check_api():
    """AG-011: BED_WIDTH (khổ kim) chỉ kiểm khi bật check_width; /api/grid/check bật sẵn, cùng điều kiện checks.ts."""
    preset = load_machines().get("7G")
    wide = np.zeros((1, preset.max_pattern_needles + 1), dtype=int)
    assert not [i for i in check_grid(wide, CheckLimits.from_preset(preset)) if i.code == "BED_WIDTH"]
    bw = [i for i in check_grid(wide, CheckLimits.from_preset(preset, check_width=True)) if i.code == "BED_WIDTH"]
    assert len(bw) == 1 and bw[0].severity == "error" and bw[0].length == preset.max_pattern_needles + 1

    client = TestClient(app)
    for width, blocked in ((preset.max_pattern_needles, False), (preset.max_pattern_needles + 1, True)):
        r = client.post("/api/grid/check", json={"preset_id": "7G", "grid": [[0] * width]})
        assert r.status_code == 200
        codes = [(i["code"], i["severity"]) for i in r.json()["issues"]]
        assert (("BED_WIDTH", "error") in codes) is blocked
        assert r.json()["summary"]["error"] == (1 if blocked else 0)
