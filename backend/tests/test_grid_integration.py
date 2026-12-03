"""Test tích hợp /api/grid/from-image với ảnh mẫu đa dạng + xử lý lỗi đầu vào + K7 + tốc độ."""

import io
import time

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from engine.denoise import mode_filter_preserve_lines
from engine.resample import resample_to_grid

client = TestClient(app)


def png(img: np.ndarray, mode: str | None = None) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(img, mode).save(buf, "PNG")
    return buf.getvalue()


def post(img_bytes, preset="7G", needles=40, **extra):
    return client.post("/api/grid/from-image", data={"preset_id": preset, "needles": needles, **extra},
                       files={"file": ("x.png", img_bytes, "image/png")})


def sample_logo() -> np.ndarray:
    img = np.full((300, 300, 3), 255, np.uint8)
    cv2.circle(img, (150, 150), 100, (200, 30, 30), -1)
    cv2.rectangle(img, (110, 110), (190, 190), (20, 20, 20), -1)
    return img


def sample_text() -> np.ndarray:
    img = np.full((120, 400, 3), 255, np.uint8)
    cv2.putText(img, "KNIT", (10, 95), cv2.FONT_HERSHEY_SIMPLEX, 3.2, (0, 0, 0), 12)
    return img


def sample_pattern() -> np.ndarray:
    y, x = np.mgrid[0:240, 0:240]
    img = np.full((240, 240, 3), 255, np.uint8)
    img[((x // 20 + y // 20) % 2) == 0] = (30, 60, 160)
    cv2.circle(img, (120, 120), 40, (230, 200, 40), -1)
    return img


@pytest.mark.parametrize("name,fn,preset", [("logo", sample_logo, "7G"), ("text", sample_text, "12G"),
                                            ("pattern", sample_pattern, "12G")])
def test_diverse_samples(name, fn, preset):
    r = post(png(fn()), preset=preset, needles=60, n_colors=4)
    assert r.status_code == 200, r.text
    d = r.json()
    g = np.array(d["grid"])
    assert g.shape == (d["rows"], d["needles"]) and g.max() < len(d["palette"])
    assert len(d["palette"]) <= 4
    assert set(d["issue_summary"]) == {"error", "warning", "verify"}
    # row limit được áp: không hàng nào vượt giới hạn cứng
    assert d["issue_summary"]["error"] == 0 or all(len(set(r_)) <= 4 for r_ in g)


def test_logo_keeps_red_disc_visible():
    d = post(png(sample_logo()), needles=40, n_colors=3).json()
    g = np.array(d["grid"])
    centre = g[g.shape[0] // 2, g.shape[1] // 2]
    corner = g[0, 0]
    assert centre != corner
    assert d["palette"][corner] in ("#ffffff", "#fefefe", "#fdfdfd") or int(d["palette"][corner][1:3], 16) > 230


def test_transparent_png_background_becomes_white():
    rgba = np.zeros((50, 50, 4), np.uint8)
    rgba[15:35, 15:35] = (200, 0, 0, 255)
    d = post(png(rgba, "RGBA"), needles=20, n_colors=2).json()
    g = np.array(d["grid"])
    hexv = d["palette"][g[0, 0]]
    assert all(int(hexv[i:i + 2], 16) > 240 for i in (1, 3, 5))  # gần trắng, không phải đen


def test_input_errors():
    assert post(b"").status_code == 400
    assert post(b"\x89PNG garbage").status_code == 400
    assert post(png(sample_logo())[:200]).status_code == 400  # file cắt cụt
    ok = png(sample_logo())
    assert post(ok, needles=0).status_code == 422
    assert post(ok, needles=5000).status_code == 422
    assert post(ok, n_colors=99).status_code == 422
    # ảnh rất cao hẹp → lưới quá lớn
    tall = np.zeros((20000, 40, 3), np.uint8)
    assert post(png(tall), needles=500).status_code == 422


def test_upload_too_large(monkeypatch):
    import app.api.grid as g
    monkeypatch.setattr(g, "MAX_UPLOAD_BYTES", 100)
    assert post(png(sample_logo())).status_code == 413


def test_too_many_pixels(monkeypatch):
    import app.api.grid as g
    monkeypatch.setattr(g, "MAX_IMAGE_PIXELS", 1000)
    assert post(png(sample_logo())).status_code == 413


def test_deterministic():
    a = post(png(sample_pattern()), n_colors=3).json()
    b = post(png(sample_pattern()), n_colors=3).json()
    assert a["grid"] == b["grid"]


def test_large_image_is_fast():
    big = np.kron(sample_pattern(), np.ones((12, 12, 1), np.uint8))  # 2880×2880
    t = time.time()
    img = big
    out = resample_to_grid(img, 120, 120)
    assert out.shape == (120, 120, 3)
    assert time.time() - t < 3.0


# ---- K7 ----
def test_mode_filter_removes_isolated_and_keeps_lines():
    g = np.zeros((9, 9), int)
    g[4, 4] = 1                     # ô lẻ → bị xoá
    g[1:8, 1] = 2                   # nét dọc → giữ
    g[7, 3:8] = 3                   # nét ngang → giữ
    out = mode_filter_preserve_lines(g)
    assert out[4, 4] == 0
    assert (out[1:8, 1] == 2).all() and (out[7, 3:8] == 3).all()
    assert g[4, 4] == 1  # không sửa input


def test_mode_filter_keeps_diagonal_and_flat():
    g = np.zeros((7, 7), int)
    g[np.arange(7), np.arange(7)] = 1
    assert (mode_filter_preserve_lines(g) == g).all()
    flat = np.full((4, 4), 2)
    assert (mode_filter_preserve_lines(flat) == flat).all()


def test_mode_filter_bad_input():
    with pytest.raises(ValueError):
        mode_filter_preserve_lines(np.zeros(5, int))
