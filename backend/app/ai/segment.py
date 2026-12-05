"""Tách vùng trang phục trong ảnh (áo, quần, mũ, váy, giày...) bằng SegFormer clothes chạy trên CPU.

Model ONNX nằm trong thư mục app (%AppData%/KnitAI/models), chỉ tải về khi người dùng bấm tải.
Ảnh không gửi ra ngoài: suy luận bằng onnxruntime ngay trên máy chạy backend.
Chưa có onnxruntime hoặc model thì `status()` báo chưa sẵn sàng; giao diện dùng cả ảnh như cũ.
"""

from __future__ import annotations

import base64
import io
import os
import threading
from pathlib import Path

import cv2
import httpx
import numpy as np
from PIL import Image

from app import db

MODEL_NAME = "SegFormer B2 clothes (ONNX, lượng tử hóa)"
MODEL_FILE = "segformer_b2_clothes_quantized.onnx"
MODEL_URL = "https://huggingface.co/Xenova/segformer_b2_clothes/resolve/main/onnx/model_quantized.onnx"
MODEL_SIZE_MB = 28
MODEL_LICENSE_NOTE = ("Trọng số gốc mattmdjaga/segformer_b2_clothes (giấy phép 'other', dựa trên SegFormer của NVIDIA); "
                      "cần kiểm tra điều khoản trước khi dùng thương mại.")

INPUT_SIZE = 512
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)
MAX_SIDE = 1024          # thu nhỏ ảnh trước khi xử lý
MIN_AREA_FRAC = 0.01     # bỏ vùng nhỏ hơn 1 % ảnh
PATCH_MAX_SIDE = 800

# Nhãn model (id2label) → nhóm trang phục hiển thị. Tóc, mặt, tay chân, nền không phải trang phục.
GARMENTS: dict[str, tuple[str, tuple[int, ...]]] = {
    "hat": ("Mũ", (1,)),
    "upper": ("Áo", (4,)),
    "dress": ("Váy liền", (7,)),
    "skirt": ("Chân váy", (5,)),
    "pants": ("Quần", (6,)),
    "scarf": ("Khăn", (17,)),
    "shoes": ("Giày", (9, 10)),
    "bag": ("Túi", (16,)),
    "belt": ("Thắt lưng", (8,)),
}
NUM_LABELS = 18

_session = None
_session_path: Path | None = None
_lock = threading.Lock()


class SegmentError(Exception):
    def __init__(self, msg: str, status: int = 400):
        super().__init__(msg)
        self.status = status


def model_path() -> Path:
    env = os.environ.get("KNITAI_SEG_MODEL_PATH")
    return Path(env) if env else db.app_dir() / "models" / MODEL_FILE


def _has_runtime() -> bool:
    try:
        import onnxruntime  # noqa: F401
    except Exception:
        return False
    return True


def status() -> dict:
    p = model_path()
    runtime = _has_runtime()
    present = p.is_file()
    if not runtime:
        reason = "Máy chủ chưa cài onnxruntime (pip install onnxruntime)."
    elif not present:
        reason = f"Chưa tải model tách vùng (khoảng {MODEL_SIZE_MB} MB)."
    else:
        reason = ""
    return {"ready": runtime and present, "runtime": runtime, "model_present": present, "reason": reason,
            "model": MODEL_NAME, "size_mb": MODEL_SIZE_MB, "license_note": MODEL_LICENSE_NOTE,
            "labels": {k: v[0] for k, v in GARMENTS.items()}}


def _client(timeout: float) -> httpx.Client:
    return httpx.Client(timeout=timeout, follow_redirects=True)


def download() -> dict:
    """Tải model về thư mục app (chỉ khi người dùng bấm). Ghi file tạm rồi đổi tên để không để lại file hỏng."""
    if not _has_runtime():
        raise SegmentError("Máy chủ chưa cài onnxruntime (pip install onnxruntime).", 409)
    p = model_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".part")
    try:
        with _client(600) as c, c.stream("GET", MODEL_URL) as r:
            if r.status_code != 200:
                raise SegmentError(f"Không tải được model (mã {r.status_code}).", 502)
            with open(tmp, "wb") as f:
                for chunk in r.iter_bytes(1 << 20):
                    f.write(chunk)
        if tmp.stat().st_size < 1_000_000:
            raise SegmentError("File model tải về không hợp lệ (quá nhỏ).", 502)
        os.replace(tmp, p)
    except httpx.HTTPError:
        raise SegmentError("Không kết nối được tới nơi tải model. Kiểm tra mạng rồi thử lại.", 502)
    finally:
        if tmp.exists():
            tmp.unlink()
    global _session
    _session = None
    return status()


def _get_session():
    global _session, _session_path
    p = model_path()
    if not _has_runtime() or not p.is_file():
        raise SegmentError(status()["reason"], 409)
    with _lock:
        if _session is None or _session_path != p:
            import onnxruntime as ort
            try:
                _session = ort.InferenceSession(str(p), providers=["CPUExecutionProvider"])
            except Exception:
                raise SegmentError("File model hỏng, hãy tải lại model.", 409)
            _session_path = p
    return _session


def _preprocess(rgb: np.ndarray) -> np.ndarray:
    x = cv2.resize(rgb, (INPUT_SIZE, INPUT_SIZE), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255.0
    x = (x - MEAN) / STD
    return x.transpose(2, 0, 1)[None].astype(np.float32)


def predict_labels(rgb: np.ndarray, session=None) -> np.ndarray:
    """Ảnh RGB (H, W, 3) → bản đồ nhãn (H, W) theo id2label của model."""
    s = session or _get_session()
    inp = s.get_inputs()[0].name
    logits = s.run(None, {inp: _preprocess(rgb)})[0][0]  # (C, h, w)
    if logits.shape[0] != NUM_LABELS:
        raise SegmentError("Model không đúng loại (số nhãn khác 18).", 409)
    h, w = rgb.shape[:2]
    up = cv2.resize(logits.transpose(1, 2, 0), (w, h), interpolation=cv2.INTER_LINEAR)
    return up.argmax(axis=2).astype(np.uint8)


def _png_data_url(arr: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _largest_component(mask: np.ndarray) -> np.ndarray:
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if n <= 2:
        return mask
    keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    # giữ thêm các mảnh lớn (giày trái/phải, hai ống quần tách rời)
    big = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= 0.25 * stats[keep, cv2.CC_STAT_AREA]]
    return np.isin(lab, big).astype(np.uint8)


def _patch(rgb: np.ndarray, mask: np.ndarray, bbox: tuple[int, int, int, int]) -> np.ndarray:
    """Cắt khung bao vùng; điểm ngoài vùng tô bằng màu trung vị của vùng để engine không gom thêm màu nền."""
    x, y, w, h = bbox
    crop = rgb[y:y + h, x:x + w].copy()
    m = mask[y:y + h, x:x + w].astype(bool)
    crop[~m] = np.median(crop[m], axis=0).astype(np.uint8)
    s = PATCH_MAX_SIDE / max(w, h)
    if s < 1:
        crop = cv2.resize(crop, (max(1, round(w * s)), max(1, round(h * s))), interpolation=cv2.INTER_AREA)
    return crop


def regions_from_labels(rgb: np.ndarray, labels: np.ndarray) -> list[dict]:
    h, w = labels.shape
    total = float(h * w)
    out = []
    for key, (name, ids) in GARMENTS.items():
        mask = np.isin(labels, ids).astype(np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        if mask.sum() < MIN_AREA_FRAC * total:
            continue
        mask = _largest_component(mask)
        area = int(mask.sum())
        if area < MIN_AREA_FRAC * total:
            continue
        x, y, bw, bh = cv2.boundingRect(mask)
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        polys = []
        for c in contours:
            if cv2.contourArea(c) < 0.2 * MIN_AREA_FRAC * total:
                continue
            c = cv2.approxPolyDP(c, 0.004 * (w + h), True)
            polys.append([[round(float(px) / w, 4), round(float(py) / h, 4)] for px, py in c[:, 0, :]])
        out.append({
            "id": key, "label": name, "area_pct": round(100 * area / total, 1),
            "bbox": [round(x / w, 4), round(y / h, 4), round(bw / w, 4), round(bh / h, 4)],
            "polygons": polys, "patch": _png_data_url(_patch(rgb, mask, (x, y, bw, bh))),
        })
    out.sort(key=lambda r: -r["area_pct"])
    return out


def segment(data: bytes, session=None) -> dict:
    try:
        pil = Image.open(io.BytesIO(data))
        if pil.width * pil.height > 40_000_000:
            raise SegmentError("Ảnh quá nhiều điểm ảnh (tối đa 40 MP)", 413)
        pil = pil.convert("RGB")
    except SegmentError:
        raise
    except Exception:
        raise SegmentError("Không đọc được ảnh (hỏng hoặc sai định dạng)")
    s = MAX_SIDE / max(pil.size)
    if s < 1:
        pil = pil.resize((max(1, round(pil.width * s)), max(1, round(pil.height * s))), Image.BILINEAR)
    rgb = np.array(pil)
    labels = predict_labels(rgb, session)
    regions = regions_from_labels(rgb, labels)
    return {"width": rgb.shape[1], "height": rgb.shape[0], "regions": regions, "model": MODEL_NAME,
            "note": "Ảnh người mặc chỉ dùng lấy cảm hứng màu và họa tiết; lưới mũi do engine dựng lại."}
