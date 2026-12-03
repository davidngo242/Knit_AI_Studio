"""Image AI: khe cắm thứ hai, độc lập với text AI (hiểu mô tả / giải thích lỗi).

Image AI vẽ ảnh hoa văn từ mô tả. Ảnh trả về KHÔNG được dùng thẳng: luôn đi qua engine lưới
(giảm màu về số cò sợi, khử nhiễu, kiểm float) trước khi thành phương án.

Module:
  none          Không dùng (mặc định). 3 phương án là biến thể tự động của bộ luật.
  comfyui_local ComfyUI chạy trên máy (http://127.0.0.1:8188), không cần khóa. Cần GPU NVIDIA ~8 GB VRAM.
  recraft       Recraft API (TRẢ PHÍ), truyền được bảng màu.
  gemini_image  Google Gemini tạo ảnh (TRẢ PHÍ).

Cấu hình ở ``image_ai.json`` cạnh ``ai_config.json`` (thư mục ứng dụng của máy, không đồng bộ).
Khóa chỉ nằm ở backend; API chỉ trả ``has_value`` và 4 ký tự cuối.
"""

from __future__ import annotations

import base64
import json
import os
import random
import threading
import time
from pathlib import Path
from typing import Any

import httpx

from app.ai.providers import config_path

NONE = "none"
DEFAULT_DAILY_LIMIT = 20
MIN_SECONDS_BETWEEN_CALLS = 5
MAX_IMAGE_BYTES = 10 * 1024 * 1024

CATALOG: dict[str, dict[str, Any]] = {
    "comfyui_local": {
        "label": "ComfyUI trên máy",
        "kind": "Chạy trên máy",
        "cost": "Miễn phí",
        "paid": False,
        "cloud": False,
        "privacy": "Chạy trên máy, mô tả không rời máy. Cần cài ComfyUI và GPU NVIDIA khoảng 8 GB VRAM; "
                   "máy không có GPU sẽ rất chậm.",
        "fields": [
            {"key": "url", "label": "Địa chỉ ComfyUI", "secret": False, "default": "http://127.0.0.1:8188"},
            {"key": "checkpoint", "label": "Model (checkpoint)", "secret": False,
             "default": "sd_xl_base_1.0.safetensors"},
        ],
    },
    "recraft": {
        "label": "Recraft",
        "kind": "Dịch vụ đám mây",
        "cost": "TRẢ PHÍ",
        "paid": True,
        "cloud": True,
        "privacy": "Gửi mô tả và bảng màu lên Recraft. Tính phí mỗi ảnh: chỉ bật khi xưởng đồng ý chi phí.",
        "fields": [
            {"key": "api_key", "label": "API key (recraft.ai)", "secret": True, "env": "RECRAFT_API_KEY"},
            {"key": "style", "label": "Kiểu ảnh", "secret": False, "default": "vector_illustration"},
        ],
    },
    "gemini_image": {
        "label": "Gemini tạo ảnh",
        "kind": "Dịch vụ đám mây",
        "cost": "TRẢ PHÍ",
        "paid": True,
        "cloud": True,
        "privacy": "Gửi mô tả lên Google. Tạo ảnh tính phí theo ảnh: chỉ bật khi xưởng đồng ý chi phí.",
        "fields": [
            {"key": "api_key", "label": "API key (Google AI Studio)", "secret": True, "env": "GEMINI_API_KEY"},
            {"key": "model", "label": "Model", "secret": False, "default": "gemini-2.5-flash-image"},
        ],
    },
}

_lock = threading.Lock()
_last_call = 0.0


class ImageAIError(RuntimeError):
    """Lỗi đã viết sẵn bằng tiếng Việt, trả nguyên cho người dùng."""

    def __init__(self, message: str, status: int = 502):
        super().__init__(message)
        self.status = status


# ---------- Cấu hình ----------

def image_config_path() -> Path:
    env = os.environ.get("KNITAI_IMAGE_AI_CONFIG_PATH")
    return Path(env) if env else config_path().parent / "image_ai.json"


def load_config() -> dict:
    cfg: dict = {"active": NONE, "providers": {}, "daily_limit": DEFAULT_DAILY_LIMIT, "usage": {}}
    p = image_config_path()
    if p.exists():
        try:
            raw = json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            raw = {}
        if isinstance(raw, dict):
            cfg["providers"] = {k: v for k, v in raw.get("providers", {}).items() if k in CATALOG}
            if raw.get("active") in CATALOG:
                cfg["active"] = raw["active"]
            lim = raw.get("daily_limit")
            if isinstance(lim, int) and 0 < lim <= 500:
                cfg["daily_limit"] = lim
            if isinstance(raw.get("usage"), dict):
                cfg["usage"] = raw["usage"]
    return cfg


def save_config(cfg: dict) -> None:
    p = image_config_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, p)


def settings_of(pid: str, cfg: dict | None = None) -> dict[str, str]:
    cfg = cfg or load_config()
    saved = cfg["providers"].get(pid, {})
    out: dict[str, str] = {}
    for f in CATALOG[pid]["fields"]:
        v = saved.get(f["key"]) or (os.environ.get(f["env"], "") if f.get("env") else "") or f.get("default", "")
        out[f["key"]] = v
    return out


def is_configured(pid: str, cfg: dict | None = None) -> bool:
    cfg = cfg or load_config()
    if pid not in CATALOG:
        return False
    s = settings_of(pid, cfg)
    if any(f["secret"] for f in CATALOG[pid]["fields"]):
        return all(s.get(f["key"]) for f in CATALOG[pid]["fields"] if f["secret"])
    return pid in cfg["providers"]


def _today() -> str:
    return time.strftime("%Y-%m-%d")


def public_view() -> dict:
    cfg = load_config()
    mods = []
    for pid, meta in CATALOG.items():
        s = settings_of(pid, cfg)
        fields = []
        for f in meta["fields"]:
            if f["secret"]:
                v = s.get(f["key"], "")
                saved = bool(cfg["providers"].get(pid, {}).get(f["key"]))
                fields.append({"key": f["key"], "label": f["label"], "secret": True, "has_value": bool(v),
                               "from_env": bool(v) and not saved, "hint": ("…" + v[-4:]) if len(v) >= 8 else ""})
            else:
                fields.append({"key": f["key"], "label": f["label"], "secret": False, "value": s.get(f["key"], "")})
        mods.append({"id": pid, "label": meta["label"], "kind": meta["kind"], "cost": meta["cost"],
                     "paid": meta["paid"], "cloud": meta["cloud"], "privacy": meta["privacy"],
                     "configured": is_configured(pid, cfg), "active": cfg["active"] == pid,
                     "used_for": ["image"] if cfg["active"] == pid else [], "fields": fields})
    usage = cfg["usage"] if cfg["usage"].get("date") == _today() else {"date": _today(), "count": 0}
    active = cfg["active"]
    return {"active": active, "active_label": CATALOG[active]["label"] if active in CATALOG else "",
            "active_cloud": CATALOG[active]["cloud"] if active in CATALOG else False,
            "active_paid": CATALOG[active]["paid"] if active in CATALOG else False,
            "daily_limit": cfg["daily_limit"], "used_today": usage.get("count", 0), "modules": mods}


def update_provider(pid: str, values: dict[str, str | None]) -> None:
    with _lock:
        cfg = load_config()
        cur = dict(cfg["providers"].get(pid, {}))
        keys = {f["key"]: f for f in CATALOG[pid]["fields"]}
        for k, v in values.items():
            if k not in keys:
                continue
            if v is None:
                cur.pop(k, None)
            elif v == "" and keys[k]["secret"]:
                continue  # ô khóa để trống = giữ khóa cũ
            else:
                cur[k] = v.strip()
        cfg["providers"][pid] = cur
        save_config(cfg)


def disconnect(pid: str) -> None:
    with _lock:
        cfg = load_config()
        cfg["providers"].pop(pid, None)
        if cfg["active"] == pid:
            cfg["active"] = NONE
        save_config(cfg)


def set_active(pid: str) -> None:
    if pid != NONE and pid not in CATALOG:
        raise ImageAIError("Không có module này", 404)
    with _lock:
        cfg = load_config()
        if pid != NONE and not is_configured(pid, cfg):
            raise ImageAIError("Module này chưa kết nối", 400)
        cfg["active"] = pid
        save_config(cfg)


def set_daily_limit(n: int) -> None:
    with _lock:
        cfg = load_config()
        cfg["daily_limit"] = n
        save_config(cfg)


# ---------- Gọi module ----------

def _client(timeout: float) -> httpx.Client:
    """Tạo HTTP client (test thay bằng MockTransport)."""
    return httpx.Client(timeout=timeout)


def _timeout() -> float:
    try:
        return float(os.environ.get("KNITAI_IMAGE_AI_TIMEOUT", "120"))
    except ValueError:
        return 120.0


def _http_error(e: Exception, label: str) -> ImageAIError:
    if isinstance(e, ImageAIError):
        return e
    if isinstance(e, httpx.HTTPStatusError):
        code = e.response.status_code
        if code in (401, 403):
            return ImageAIError(f"{label}: sai hoặc hết hạn API key.", 502)
        if code == 402:
            return ImageAIError(f"{label}: tài khoản hết tiền hoặc chưa bật thanh toán.", 502)
        if code == 429:
            return ImageAIError(f"{label}: gọi quá nhiều, thử lại sau ít phút.", 502)
        return ImageAIError(f"{label} báo lỗi {code}.", 502)
    if isinstance(e, httpx.TimeoutException):
        return ImageAIError(f"{label} không trả lời kịp (quá giờ).", 504)
    if isinstance(e, httpx.HTTPError):
        return ImageAIError(f"Không kết nối được {label}. Kiểm tra mạng hoặc địa chỉ.", 502)
    return ImageAIError(f"{label} trả về dữ liệu không đọc được.", 502)


def _hex_to_rgb(h: str) -> list[int]:
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def build_prompt(prompt: str, palette: list[str], n_colors: int) -> str:
    cols = ", ".join(palette) if palette else "tối đa %d màu" % n_colors
    return (f"Flat knitting jacquard pattern design: {prompt}. Flat vector style, solid color areas, "
            f"no gradients, no shading, no 3D, no text artifacts, at most {n_colors} colors ({cols}), "
            f"clean edges, centered, plain background.")


def _comfy_workflow(text: str, checkpoint: str, seed: int) -> dict:
    return {
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": checkpoint}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": text, "clip": ["4", 1]}},
        "7": {"class_type": "CLIPTextEncode",
              "inputs": {"text": "photo, gradient, shading, blurry, 3d, watermark, text", "clip": ["4", 1]}},
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": 1024, "height": 1024, "batch_size": 1}},
        "3": {"class_type": "KSampler", "inputs": {
            "seed": seed, "steps": 25, "cfg": 7, "sampler_name": "euler", "scheduler": "normal", "denoise": 1,
            "model": ["4", 0], "positive": ["6", 0], "negative": ["7", 0], "latent_image": ["5", 0]}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"filename_prefix": "knitai", "images": ["8", 0]}},
    }


def _comfy_generate(s: dict, text: str, poll_seconds: float = 1.0) -> bytes:
    base = s["url"].rstrip("/")
    deadline = time.time() + _timeout()
    with _client(30) as c:
        r = c.post(f"{base}/prompt", json={"prompt": _comfy_workflow(text, s["checkpoint"], random.randint(0, 2**31))})
        r.raise_for_status()
        prompt_id = r.json()["prompt_id"]
        while time.time() < deadline:
            h = c.get(f"{base}/history/{prompt_id}")
            h.raise_for_status()
            entry = h.json().get(prompt_id)
            if entry:
                for out in entry.get("outputs", {}).values():
                    for img in out.get("images", []):
                        v = c.get(f"{base}/view", params={"filename": img["filename"],
                                                          "subfolder": img.get("subfolder", ""),
                                                          "type": img.get("type", "output")})
                        v.raise_for_status()
                        return v.content
                raise ImageAIError("ComfyUI chạy xong nhưng không có ảnh. Kiểm tra workflow/model.")
            time.sleep(poll_seconds)
    raise httpx.TimeoutException("comfyui")


def _recraft_generate(s: dict, text: str, palette: list[str]) -> bytes:
    body: dict[str, Any] = {"prompt": text[:1000], "style": s.get("style") or "vector_illustration",
                            "size": "1024x1024", "n": 1, "response_format": "b64_json"}
    if palette:
        body["controls"] = {"colors": [{"rgb": _hex_to_rgb(c)} for c in palette[:5]]}
    with _client(_timeout()) as c:
        r = c.post("https://external.api.recraft.ai/v1/images/generations", json=body,
                   headers={"Authorization": f"Bearer {s['api_key']}"})
        r.raise_for_status()
        return base64.b64decode(r.json()["data"][0]["b64_json"])


def _gemini_generate(s: dict, text: str) -> bytes:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{s['model']}:generateContent"
    body = {"contents": [{"parts": [{"text": text}]}], "generationConfig": {"responseModalities": ["IMAGE"]}}
    with _client(_timeout()) as c:
        r = c.post(url, json=body, headers={"x-goog-api-key": s["api_key"]})
        r.raise_for_status()
        for cand in r.json().get("candidates", []):
            for part in cand.get("content", {}).get("parts", []):
                data = (part.get("inlineData") or part.get("inline_data") or {}).get("data")
                if data:
                    return base64.b64decode(data)
    raise ImageAIError("Gemini không trả về ảnh (có thể mô tả bị chặn). Thử mô tả khác.")


def _check_quota(cfg: dict) -> None:
    global _last_call
    usage = cfg["usage"] if cfg["usage"].get("date") == _today() else {"date": _today(), "count": 0}
    if usage["count"] >= cfg["daily_limit"]:
        raise ImageAIError(f"Đã dùng hết {cfg['daily_limit']} lượt tạo ảnh hôm nay. Đổi giới hạn trong Cài đặt.", 429)
    if time.time() - _last_call < MIN_SECONDS_BETWEEN_CALLS:
        raise ImageAIError("Vừa tạo ảnh xong, chờ vài giây rồi thử lại.", 429)


def _count_call() -> None:
    global _last_call
    _last_call = time.time()
    cfg = load_config()
    usage = cfg["usage"] if cfg["usage"].get("date") == _today() else {"date": _today(), "count": 0}
    usage["count"] = usage.get("count", 0) + 1
    cfg["usage"] = usage
    save_config(cfg)


def generate(prompt: str, palette: list[str], n_colors: int) -> tuple[bytes, dict]:
    """Gọi module đang bật, trả (ảnh PNG/JPG thô, thông tin module). Chưa qua engine lưới."""
    with _lock:
        cfg = load_config()
        pid = cfg["active"]
        if pid == NONE:
            raise ImageAIError("Cần kết nối Image AI trong Cài đặt để tạo hình từ mô tả.", 409)
        if not is_configured(pid, cfg):
            raise ImageAIError("Module Image AI đang chọn chưa kết nối đủ (thiếu khóa).", 409)
        _check_quota(cfg)
        _count_call()  # tính lượt ngay khi gửi, kể cả khi lỗi, để không gọi dồn
    s = settings_of(pid, cfg)
    label = CATALOG[pid]["label"]
    text = build_prompt(prompt, palette, n_colors)
    try:
        if pid == "comfyui_local":
            data = _comfy_generate(s, text)
        elif pid == "recraft":
            data = _recraft_generate(s, text, palette)
        else:
            data = _gemini_generate(s, text)
    except Exception as e:  # noqa: BLE001 - đổi mọi lỗi sang câu tiếng Việt
        raise _http_error(e, label) from e
    if not data or len(data) > MAX_IMAGE_BYTES:
        raise ImageAIError(f"{label} trả ảnh rỗng hoặc quá lớn.")
    return data, {"id": pid, "label": label, "cloud": CATALOG[pid]["cloud"], "paid": CATALOG[pid]["paid"]}


def test_provider(pid: str) -> dict:
    """Kiểm tra kết nối, không tạo ảnh (không tốn lượt)."""
    if pid not in CATALOG:
        raise ImageAIError("Không có module này", 404)
    if not is_configured(pid):
        return {"ok": False, "error": "Chưa kết nối: nhập thông tin rồi bấm Lưu."}
    s = settings_of(pid)
    label = CATALOG[pid]["label"]
    t0 = time.time()
    try:
        with _client(15) as c:
            if pid == "comfyui_local":
                r = c.get(s["url"].rstrip("/") + "/system_stats")
            elif pid == "recraft":
                r = c.get("https://external.api.recraft.ai/v1/users/me",
                          headers={"Authorization": f"Bearer {s['api_key']}"})
            else:
                r = c.get(f"https://generativelanguage.googleapis.com/v1beta/models/{s['model']}",
                          headers={"x-goog-api-key": s["api_key"]})
            r.raise_for_status()
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": str(_http_error(e, label))}
    return {"ok": True, "ms": int((time.time() - t0) * 1000)}
