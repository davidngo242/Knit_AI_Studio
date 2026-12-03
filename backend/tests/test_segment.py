"""Tách vùng trang phục: model giả (không cần file ONNX), fallback khi chưa có model, tải model, ảnh không ra ngoài."""

import base64
import io
import os
from pathlib import Path

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.ai import segment
from app.main import app

client = TestClient(app)


class FakeInput:
    name = "pixel_values"


class FakeSession:
    """Giả SegFormer: áo ở nửa trên giữa ảnh, quần ở dưới, mũ rất nhỏ (phải bị bỏ), còn lại là nền."""

    def __init__(self, n_labels=segment.NUM_LABELS):
        self.n_labels = n_labels
        self.seen = []

    def get_inputs(self):
        return [FakeInput()]

    def run(self, _outputs, feeds):
        x = feeds["pixel_values"]
        self.seen.append(x)
        logits = np.zeros((1, self.n_labels, 128, 128), dtype=np.float32)
        logits[0, 0] = 1.0
        if self.n_labels == segment.NUM_LABELS:
            logits[0, 4, 20:70, 30:100] = 5.0   # áo
            logits[0, 6, 72:125, 40:90] = 5.0   # quần
            logits[0, 1, 2:4, 2:4] = 5.0        # mũ quá nhỏ → bỏ
        return [logits]


def photo_bytes(size=(300, 240), fmt="PNG") -> bytes:
    im = Image.new("RGB", size, (120, 160, 90))  # nền xanh lá
    px = im.load()
    for x in range(size[0]):
        for y in range(size[1]):
            if 0.12 * size[1] <= y < 0.60 * size[1] and 0.20 * size[0] <= x < 0.82 * size[0]:  # rộng hơn vùng áo giả
                px[x, y] = (20, 30, 90) if (x // 10 + y // 10) % 2 else (230, 230, 230)  # áo caro navy/trắng
    buf = io.BytesIO()
    im.save(buf, fmt)
    return buf.getvalue()


def decode(data_url: str) -> np.ndarray:
    return np.array(Image.open(io.BytesIO(base64.b64decode(data_url.split(",", 1)[1]))).convert("RGB"))


@pytest.fixture
def model_file(tmp_path, monkeypatch):
    p = tmp_path / "models" / "seg.onnx"
    monkeypatch.setenv("KNITAI_SEG_MODEL_PATH", str(p))
    monkeypatch.setattr(segment, "_session", None)
    return p


def test_status_without_model_is_not_ready_and_segment_returns_409(model_file):
    st = client.get("/api/ai/segment/status").json()
    assert st["ready"] is False and st["model_present"] is False and st["reason"]
    assert st["labels"]["upper"] == "Áo" and "license_note" in st
    r = client.post("/api/ai/segment", files={"file": ("a.png", photo_bytes(), "image/png")})
    assert r.status_code == 409


def test_status_without_onnxruntime(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_has_runtime", lambda: False)
    st = segment.status()
    assert st["ready"] is False and "onnxruntime" in st["reason"]
    with pytest.raises(segment.SegmentError) as e:
        segment.download()
    assert e.value.status == 409


def test_preprocess_matches_segformer_processor():
    rgb = np.full((50, 80, 3), 255, np.uint8)
    x = segment._preprocess(rgb)
    assert x.shape == (1, 3, 512, 512) and x.dtype == np.float32
    expect = (1.0 - segment.MEAN) / segment.STD
    assert np.allclose(x[0, :, 0, 0], expect, atol=1e-5)


def test_segment_finds_garments_with_outline_and_patch(model_file, monkeypatch):
    fake = FakeSession()
    monkeypatch.setattr(segment, "_get_session", lambda: fake)
    r = client.post("/api/ai/segment", files={"file": ("a.png", photo_bytes(), "image/png")})
    assert r.status_code == 200, r.text
    j = r.json()
    ids = [g["id"] for g in j["regions"]]
    assert ids == ["upper", "pants"]  # sắp theo diện tích, mũ quá nhỏ bị bỏ
    upper = j["regions"][0]
    assert upper["label"] == "Áo" and 15 < upper["area_pct"] < 30
    x, y, w, h = upper["bbox"]
    assert abs(x - 30 / 128) < 0.03 and abs(y - 20 / 128) < 0.03 and abs(w - 70 / 128) < 0.03
    assert upper["polygons"] and all(0 <= px <= 1 and 0 <= py <= 1 for px, py in upper["polygons"][0])
    patch = decode(upper["patch"])
    colors = {tuple(c) for c in patch.reshape(-1, 3)}
    assert (20, 30, 90) in colors and (230, 230, 230) in colors
    assert (120, 160, 90) not in colors  # nền ngoài vùng không lọt vào ảnh cắt
    assert "cảm hứng" in j["note"]
    assert fake.seen[0].shape == (1, 3, 512, 512)


def test_patch_outside_mask_uses_region_median():
    rgb = np.zeros((10, 10, 3), np.uint8)
    rgb[:, :] = (0, 255, 0)
    rgb[2:8, 2:8] = (200, 10, 10)
    mask = np.zeros((10, 10), np.uint8)
    mask[2:8, 2:8] = 1
    mask[2, 2] = 0
    p = segment._patch(rgb, mask, (2, 2, 6, 6))
    assert p.shape == (6, 6, 3) and tuple(p[0, 0]) == (200, 10, 10)


def test_large_image_is_downscaled(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_get_session", lambda: FakeSession())
    j = segment.segment(photo_bytes(size=(2400, 1200), fmt="JPEG"))
    assert max(j["width"], j["height"]) == segment.MAX_SIDE


def test_wrong_model_and_bad_image(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_get_session", lambda: FakeSession(n_labels=5))
    r = client.post("/api/ai/segment", files={"file": ("a.png", photo_bytes(), "image/png")})
    assert r.status_code == 409 and "18" in r.json()["detail"]
    r = client.post("/api/ai/segment", files={"file": ("a.png", b"khong phai anh", "image/png")})
    assert r.status_code == 400
    r = client.post("/api/ai/segment", files={"file": ("a.png", b"", "image/png")})
    assert r.status_code == 400


def test_segment_never_calls_network(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_get_session", lambda: FakeSession())

    def no_net(*a, **k):
        raise AssertionError("không được gọi mạng khi tách vùng")

    monkeypatch.setattr(segment, "_client", no_net)
    monkeypatch.setattr(httpx.Client, "send", no_net)
    assert segment.segment(photo_bytes())["regions"]


def use_transport(monkeypatch, handler):
    monkeypatch.setattr(segment, "_client", lambda timeout: httpx.Client(transport=httpx.MockTransport(handler)))


def test_download_writes_model_atomically(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_has_runtime", lambda: True)
    body = b"x" * 1_500_000
    use_transport(monkeypatch, lambda req: httpx.Response(200, content=body))
    r = client.post("/api/ai/segment/download")
    assert r.status_code == 200 and r.json()["model_present"] is True
    assert model_file.read_bytes() == body and not model_file.with_suffix(".part").exists()


@pytest.mark.parametrize("handler,code", [
    (lambda req: httpx.Response(404), 502),
    (lambda req: httpx.Response(200, content=b"nho"), 502),
])
def test_download_failures_leave_no_file(model_file, monkeypatch, handler, code):
    monkeypatch.setattr(segment, "_has_runtime", lambda: True)
    use_transport(monkeypatch, handler)
    r = client.post("/api/ai/segment/download")
    assert r.status_code == code
    assert not model_file.exists() and not model_file.with_suffix(".part").exists()


def test_download_network_error(model_file, monkeypatch):
    monkeypatch.setattr(segment, "_has_runtime", lambda: True)

    def boom(req):
        raise httpx.ConnectError("refused", request=req)

    use_transport(monkeypatch, boom)
    r = client.post("/api/ai/segment/download")
    assert r.status_code == 502 and "Không kết nối được" in r.json()["detail"]
    assert not model_file.exists()


def test_model_lives_in_app_dir(monkeypatch):
    monkeypatch.delenv("KNITAI_SEG_MODEL_PATH", raising=False)
    from app import db
    assert segment.model_path().parent.parent == db.app_dir()


REAL = os.environ.get("KNITAI_SEG_REAL_MODEL")


@pytest.mark.skipif(not REAL or not Path(REAL).is_file(), reason="Cần KNITAI_SEG_REAL_MODEL trỏ tới file ONNX thật")
def test_real_model_runs_on_cpu(monkeypatch):
    monkeypatch.setenv("KNITAI_SEG_MODEL_PATH", REAL)
    monkeypatch.setattr(segment, "_session", None)
    j = segment.segment(photo_bytes())
    assert j["width"] == 300 and isinstance(j["regions"], list)
