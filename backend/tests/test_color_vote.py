"""K2, K3 cho ảnh vào: bỏ phiếu màu trong từng mũi (engine/color_vote.py) và tham số rows, mask của API."""

import io

import cv2
import numpy as np
import pytest
from app.main import app
from engine.color_vote import image_to_labels
from fastapi.testclient import TestClient
from PIL import Image

client = TestClient(app)
W, H, S = 60, 80, 10
PAL = np.array([[31, 58, 95], [245, 241, 230], [163, 32, 32], [217, 164, 65]], np.uint8)


def scene() -> np.ndarray:
    """Nhãn màu ở 10 điểm/mũi: nền navy, nét kem 1 mũi, mảng đỏ, vài ô vàng nhỏ."""
    m = np.zeros((H * S, W * S), np.uint8)
    for r in range(80, 480, 80):
        m[r:r + S, 50:550] = 1
        m[r:r + S * 3, 300:310] = 1
    m[600:] = 2
    for c in range(20, 580, 80):
        m[530:560, c:c + 30] = 3
    return m


def truth(m: np.ndarray) -> np.ndarray:
    return m[S // 2::S, S // 2::S].astype(int)


def match(grid: np.ndarray, pal: np.ndarray, gt: np.ndarray, colors=PAL) -> float:
    """Tỷ lệ mũi đúng, ghép mỗi màu ra với màu gốc gần nhất."""
    near = np.linalg.norm(pal[:, None].astype(float) - colors[None], axis=-1).argmin(axis=1)
    assert len(set(near)) == len(near), "hai màu ra cùng ứng với một màu gốc"
    return float((near[grid] == gt).mean())


def test_clean_drawing_keeps_thin_lines_and_small_accents():
    m = scene()
    im = cv2.resize(PAL[m], (437, 583), interpolation=cv2.INTER_AREA)  # có viền làm mịn, không chia hết cho lưới
    grid, pal = image_to_labels(im, W, H, 4)
    assert len(pal) == 4  # bản K-Means cũ mất màu vàng, thay bằng màu lai xám xanh
    assert match(grid, pal, truth(m)) > 0.97


def test_uneven_light_does_not_split_background():
    m = np.zeros((H * S, W * S), np.uint8)
    cv2.circle(m, (300, 400), 150, 1, -1)
    cv2.rectangle(m, (60, 60), (160, 160), 2, -1)
    colors = np.array([[232, 220, 192], [61, 107, 79], [192, 57, 43]], np.uint8)
    x = np.linspace(1.05, 0.78, W * S)[None, :, None]
    noise = np.random.default_rng(1).normal(0, 6, (H * S, W * S, 3))
    im = np.clip(cv2.GaussianBlur(colors[m], (0, 0), 3) * x + noise, 0, 255).astype(np.uint8)
    grid, pal = image_to_labels(im, W, H, 4)
    assert len(pal) == 3
    gt = truth(m)
    assert all((grid[gt == i] == np.bincount(grid[gt == i]).argmax()).mean() > 0.95 for i in range(3))


def test_flat_image_is_kept_exactly():
    rng = np.random.default_rng(3)
    colors = np.array([[20, 20, 24], [28, 28, 34], [200, 30, 30], [255, 255, 255]], np.uint8)  # hai màu rất gần
    gt = rng.integers(0, 4, (H, W))
    grid, pal = image_to_labels(colors[gt], W, H, 4)
    assert (pal[grid] == colors[gt]).all()


def test_gradient_still_splits_into_two_colors():
    im = np.repeat(np.repeat(np.linspace(0, 255, 600)[None, :, None], 400, 0), 3, 2).astype(np.uint8)
    grid, pal = image_to_labels(im, W, H, 2)
    assert len(pal) == 2 and min(np.bincount(grid.ravel())) > grid.size * 0.3


def test_shape_beyond_color_budget_does_not_vanish_into_background():
    m = np.zeros((H * S, W * S), np.uint8)
    colors = np.array([[224, 226, 219], [81, 133, 72], [232, 201, 57], [69, 77, 123], [177, 64, 70]], np.uint8)
    for i in range(1, 5):
        m[i * 150 - 50:i * 150 + 50, 100:500] = i
    noise = np.random.default_rng(2).normal(0, 3, (H * S, W * S, 3))
    grid, pal = image_to_labels(np.clip(colors[m] + noise, 0, 255).astype(np.uint8), W, H, 4)
    assert len(pal) == 4
    bg = grid[0, 0]
    assert all((grid[truth(m) == i] != bg).mean() > 0.95 for i in range(1, 5))


def test_pale_shape_on_white_is_not_bridged_by_blended_edge():
    im = np.full((136, 136, 3), 255, np.uint8)
    cv2.circle(im, (68, 88), 38, (224, 224, 224), -1, cv2.LINE_AA)
    cv2.rectangle(im, (48, 10), (88, 46), (71, 77, 80), -1)
    grid, pal = image_to_labels(im, 24, 24, 3)
    assert len(pal) == 3
    body = pal[grid[15, 12]].astype(int)
    assert abs(body - 224).max() <= 4 and grid[15, 12] != grid[0, 0]


def test_large_flat_image_uses_area_not_single_pixels():
    im = np.full((720, 720, 3), 240, np.uint8)
    im[::9] = im[::9] // 4  # sọc 1 điểm ảnh, không mũi nào có sọc chiếm đa số
    grid, _ = image_to_labels(im, 20, 20, 2)
    assert (grid == grid[0, 0]).all()


def test_colors_outside_piece_do_not_take_a_yarn():
    m = np.zeros((H, W), int)
    m[:, :20] = 1  # xanh chỉ nằm ngoài mảnh
    m[30:50, 30:50] = 2
    colors = np.array([[240, 240, 240], [0, 90, 200], [200, 30, 30]], np.uint8)
    mask = np.ones((H, W), bool)
    mask[:, :20] = False
    grid, pal = image_to_labels(colors[m], W, H, 4, mask=mask)
    assert pal.tolist() == [[240, 240, 240], [200, 30, 30]]
    assert (grid[mask] == np.where(m[mask] == 2, 1, 0)).all()


def test_deterministic():
    im = cv2.GaussianBlur(PAL[scene()], (0, 0), 4)
    a, b = image_to_labels(im, W, H, 4), image_to_labels(im, W, H, 4)
    assert (a[0] == b[0]).all() and (a[1] == b[1]).all()


@pytest.mark.parametrize("args", [(0, 5, 4), (5, 0, 4), (5, 5, 0)])
def test_bad_size(args):
    with pytest.raises(ValueError):
        image_to_labels(np.zeros((4, 4, 3), np.uint8), *args)


def post(im: np.ndarray, **form):
    buf = io.BytesIO()
    Image.fromarray(im).save(buf, "PNG")
    return client.post("/api/grid/from-image", data={"preset_id": "12G", **form},
                       files={"file": ("x.png", buf.getvalue(), "image/png")})


def test_api_rows_and_mask():
    im = PAL[scene()]
    off = {"enforce_row_limit": "false", "denoise": "false", "smooth": "false"}
    r = post(im, needles=W, rows=H, mask="1" * (W * H), **off)
    assert r.status_code == 200, r.text
    d = r.json()
    assert (d["needles"], d["rows"], len(d["palette"])) == (W, H, 4)
    assert (np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in d["palette"]])[np.array(d["grid"])]
            == PAL[truth(scene())]).all()
    # Thiếu rows thì vẫn tự tính theo tỷ lệ ảnh như trước
    assert post(im, needles=W).json()["rows"] == round(W * 800 / 600 * 67 / 47)


@pytest.mark.parametrize("form", [{"mask": "1"}, {"rows": 80, "mask": "1"}, {"rows": 80, "mask": "x" * 4800},
                                  {"rows": 0}, {"rows": 2001}])
def test_api_rejects_bad_shape(form):
    assert post(PAL[scene()], needles=W, **form).status_code == 422
