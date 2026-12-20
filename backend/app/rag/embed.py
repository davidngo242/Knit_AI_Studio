"""Vector nhúng cho tìm theo nghĩa: model đa ngôn ngữ nhỏ chạy qua Ollama trên máy xưởng.

Module chọn ở Cài đặt › Kết nối AI, việc "search" (Tìm theo nghĩa):
  rules   tắt tìm theo nghĩa, chỉ tìm từ khóa (mặc định, không cần cài gì)
  ollama  ``/api/embed`` với model nhúng (mặc định ``paraphrase-multilingual``), chạy trên máy, miễn phí
  gemini  ``embedContent`` (gói miễn phí có giới hạn; gửi câu tìm lên Google)
  openai  ``/embeddings`` của dịch vụ tương thích OpenAI (LM Studio trong xưởng...)
  claude  Anthropic không có API nhúng: quay về tìm từ khóa

Vector của kho lưu đệm theo (model, chữ) ở thư mục ứng dụng của máy; gọi lỗi thì tạm nghỉ 60 giây
để câu sau không phải chờ hết giờ lần nữa.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import threading
import time
from pathlib import Path

import httpx

from app.ai import providers
from app.db import app_dir

TIMEOUT = float(os.environ.get("KNITAI_EMBED_TIMEOUT", "6"))
COOLDOWN = 60.0
_lock = threading.Lock()
_failed_until: dict[str, float] = {}
_cache: dict[str, list[float]] | None = None


class EmbedError(RuntimeError):
    pass


def _cache_path() -> Path:
    return app_dir() / "rag_embed_cache.json"


def _load_cache() -> dict[str, list[float]]:
    global _cache
    if _cache is None:
        try:
            _cache = json.loads(_cache_path().read_text(encoding="utf-8"))
        except (OSError, ValueError):
            _cache = {}
    return _cache


def _save_cache() -> None:
    p = _cache_path()
    try:
        p.parent.mkdir(parents=True, exist_ok=True)
        tmp = p.with_suffix(".tmp")
        tmp.write_text(json.dumps(_cache or {}), encoding="utf-8")
        tmp.replace(p)
    except OSError:
        pass


def active() -> tuple[str, str] | None:
    """``(module, model)`` đang bật cho tìm theo nghĩa, hoặc None (chỉ tìm từ khóa)."""
    pid = providers.load_config()["tasks"].get("search", "rules")
    if pid in ("rules", "claude") or not providers.is_configured(pid):
        return None
    model = providers.settings_of(pid).get("embed_model", "")
    return (pid, model) if model else None


def _key(pid: str, model: str, text: str) -> str:
    return hashlib.sha1(f"{pid}|{model}|{text}".encode()).hexdigest()


def _call(pid: str, model: str, texts: list[str]) -> list[list[float]]:
    s = providers.settings_of(pid)
    if pid == "ollama":
        r = httpx.post(f"{s['url'].rstrip('/')}/api/embed", timeout=TIMEOUT, json={"model": model, "input": texts})
        r.raise_for_status()
        return r.json()["embeddings"]
    if pid == "gemini":
        r = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents",
            headers={"x-goog-api-key": s["api_key"]}, timeout=TIMEOUT,
            json={"requests": [{"model": f"models/{model}", "content": {"parts": [{"text": t}]}} for t in texts]})
        r.raise_for_status()
        return [e["values"] for e in r.json()["embeddings"]]
    if pid == "openai":
        headers = {"Authorization": f"Bearer {s['api_key']}"} if s.get("api_key") else {}
        r = httpx.post(f"{s['base_url'].rstrip('/')}/embeddings", headers=headers, timeout=TIMEOUT,
                       json={"model": model, "input": texts})
        r.raise_for_status()
        return [d["embedding"] for d in sorted(r.json()["data"], key=lambda d: d["index"])]
    raise EmbedError(f"Module {pid} không có API nhúng")


def embed(texts: list[str], target: tuple[str, str] | None = None) -> list[list[float]]:
    """Vector của từng chữ (dùng đệm). Lỗi gì cũng ném EmbedError để bên gọi quay về từ khóa."""
    target = target or active()
    if target is None:
        raise EmbedError("Chưa bật tìm theo nghĩa")
    pid, model = target
    if _failed_until.get(pid, 0) > time.monotonic():
        raise EmbedError("Model nhúng vừa lỗi, tạm dùng tìm từ khóa")
    with _lock:
        cache = _load_cache()
        keys = [_key(pid, model, t) for t in texts]
        missing = [t for t, k in zip(texts, keys) if k not in cache]
    if missing:
        try:
            vecs: list[list[float]] = []
            for i in range(0, len(missing), 64):
                vecs += _call(pid, model, missing[i:i + 64])
        except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError) as e:
            _failed_until[pid] = time.monotonic() + COOLDOWN
            raise EmbedError(providers._friendly(e) if isinstance(e, httpx.HTTPError) else "Model nhúng trả kết quả sai") from e
        if len(vecs) != len(missing):
            raise EmbedError("Model nhúng trả thiếu vector")
        with _lock:
            for t, v in zip(missing, vecs):
                cache[_key(pid, model, t)] = [round(float(x), 6) for x in v]
            _save_cache()
    return [cache[k] for k in keys]


def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0
