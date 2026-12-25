"""Các module AI cắm được (plugin) và nơi lưu cấu hình kết nối.

Module:
  rules   Bộ luật tiếng Việt tích hợp: luôn bật, miễn phí, chạy trên máy. Là lưới an toàn.
  ollama  Model mở chạy trên máy qua Ollama (Qwen…): miễn phí, dữ liệu không rời máy.
  gemini  Google Gemini (gói miễn phí có giới hạn; dữ liệu gói miễn phí có thể được dùng để huấn luyện).
  claude  Claude API của Anthropic (trả phí theo lượng dùng).
  openai  Dịch vụ tương thích OpenAI (LM Studio, OpenRouter, vLLM…): tùy nơi cung cấp.

Khóa API chỉ nằm ở backend: file ``%AppData%/KnitAI/ai_config.json`` (ngoài git, không đồng bộ) hoặc biến môi trường.
API không bao giờ trả khóa ra trình duyệt, chỉ trả ``has_key`` và 4 ký tự cuối.
"""

from __future__ import annotations

import json
import os
import shutil
import threading
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx

from app.db import REPO_BACKEND, app_dir

TASKS = ("parse", "explain")
TASK_LABEL = {"parse": "Hiểu mô tả tiếng Việt", "explain": "Giải thích lỗi và cách sửa"}

CATALOG: dict[str, dict[str, Any]] = {
    "rules": {
        "label": "Bộ luật tích hợp",
        "kind": "Tích hợp sẵn",
        "cost": "Miễn phí",
        "privacy": "Chạy trên máy, không gửi dữ liệu đi đâu.",
        "fields": [],
    },
    "ollama": {
        "label": "Ollama (model mở trên máy)",
        "kind": "Chạy trên máy",
        "cost": "Miễn phí",
        "privacy": "Chạy trên máy, không gửi dữ liệu ra Internet. Cần cài Ollama và tải model (ví dụ qwen3.5:4b).",
        "fields": [
            {"key": "url", "label": "Địa chỉ Ollama", "secret": False, "default": "http://127.0.0.1:11434"},
            {"key": "model", "label": "Model", "secret": False, "default": "qwen3.5:4b"},
        ],
    },
    "gemini": {
        "label": "Google Gemini",
        "kind": "Dịch vụ đám mây",
        "cost": "Có gói miễn phí giới hạn lượt",
        "privacy": "Gửi mô tả lên Google. Ở gói miễn phí, Google có thể dùng dữ liệu để cải thiện sản phẩm: "
                   "không gõ thông tin bí mật của khách vào mô tả.",
        "fields": [
            {"key": "api_key", "label": "API key (Google AI Studio)", "secret": True, "env": "GEMINI_API_KEY"},
            {"key": "model", "label": "Model", "secret": False, "default": "gemini-2.5-flash"},
        ],
    },
    "claude": {
        "label": "Claude (Anthropic)",
        "kind": "Dịch vụ đám mây",
        "cost": "Trả phí theo lượng dùng",
        "privacy": "Gửi mô tả lên Anthropic qua API. Có tính phí: chỉ bật khi xưởng đồng ý chi phí.",
        "fields": [
            {"key": "api_key", "label": "API key (console.anthropic.com)", "secret": True, "env": "ANTHROPIC_API_KEY"},
            {"key": "model", "label": "Model", "secret": False, "default": "claude-opus-5-5"},
        ],
    },
    "openai": {
        "label": "Dịch vụ tương thích OpenAI",
        "kind": "Tùy chọn",
        "cost": "Tùy nơi cung cấp",
        "privacy": "Gửi mô tả tới địa chỉ bạn nhập (có thể là máy trong xưởng như LM Studio, hoặc dịch vụ ngoài).",
        "fields": [
            {"key": "base_url", "label": "Địa chỉ API (…/v1)", "secret": False, "default": "http://127.0.0.1:1234/v1"},
            {"key": "api_key", "label": "API key (nếu có)", "secret": True},
            {"key": "model", "label": "Model", "secret": False, "default": ""},
        ],
    },
}

_lock = threading.Lock()


LEGACY_CONFIG_PATH = REPO_BACKEND / "data" / "ai_config.json"


def config_path() -> Path:
    """Cấu hình + khóa AI nằm ở thư mục ứng dụng của máy (%AppData%/KnitAI), không đồng bộ."""
    env = os.environ.get("KNITAI_AI_CONFIG_PATH")
    if env:
        return Path(env)
    p = app_dir() / "ai_config.json"
    if not p.exists() and LEGACY_CONFIG_PATH.exists() and not os.environ.get("KNITAI_APP_DIR"):
        p.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(LEGACY_CONFIG_PATH, p)  # chuyển từ bản cũ trong backend/data (giữ bản cũ)
    return p


def _default_tasks() -> dict[str, str]:
    p = os.environ.get("KNITAI_AI_PROVIDER", "rules").strip().lower()
    p = p if p in CATALOG else "rules"
    return {t: p for t in TASKS}


def load_config() -> dict:
    p = config_path()
    cfg: dict = {"providers": {}, "tasks": _default_tasks()}
    if p.exists():
        try:
            raw = json.loads(p.read_text(encoding="utf-8"))
            cfg["providers"] = {k: v for k, v in raw.get("providers", {}).items() if k in CATALOG}
            cfg["tasks"].update({k: v for k, v in raw.get("tasks", {}).items() if k in TASKS and v in CATALOG})
        except (OSError, ValueError):
            pass
    return cfg


def save_config(cfg: dict) -> None:
    p = config_path()
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(p)


def settings_of(pid: str, cfg: dict | None = None) -> dict[str, str]:
    """Giá trị đang dùng của module: cấu hình đã lưu > biến môi trường > mặc định."""
    cfg = cfg or load_config()
    saved = cfg["providers"].get(pid, {})
    out: dict[str, str] = {}
    for f in CATALOG[pid]["fields"]:
        v = saved.get(f["key"]) or (os.environ.get(f["env"], "") if f.get("env") else "") or f.get("default", "")
        out[f["key"]] = v
    return out


def is_configured(pid: str, cfg: dict | None = None) -> bool:
    if pid == "rules":
        return True
    s = settings_of(pid, cfg)
    if pid in ("gemini", "claude"):
        return bool(s.get("api_key"))
    if pid == "openai":
        return bool(s.get("base_url") and s.get("model"))
    return bool(s.get("url") and s.get("model"))


def public_view() -> dict:
    cfg = load_config()
    mods = []
    for pid, meta in CATALOG.items():
        s = settings_of(pid, cfg)
        fields = []
        for f in meta["fields"]:
            v = s.get(f["key"], "")
            item = {"key": f["key"], "label": f["label"], "secret": f["secret"]}
            if f["secret"]:
                item["has_value"] = bool(v)
                item["hint"] = ("…" + v[-4:]) if len(v) >= 8 else ("đã lưu" if v else "")
                item["from_env"] = bool(f.get("env") and os.environ.get(f["env"]) and not cfg["providers"].get(pid, {}).get(f["key"]))
            else:
                item["value"] = v
            fields.append(item)
        mods.append({"id": pid, **{k: meta[k] for k in ("label", "kind", "cost", "privacy")},
                     "configured": is_configured(pid, cfg), "fields": fields,
                     "used_for": [t for t in TASKS if cfg["tasks"][t] == pid]})
    return {"modules": mods, "tasks": cfg["tasks"], "task_labels": TASK_LABEL}


def update_provider(pid: str, values: dict[str, str | None]) -> None:
    with _lock:
        cfg = load_config()
        cur = dict(cfg["providers"].get(pid, {}))
        allowed = {f["key"]: f for f in CATALOG[pid]["fields"]}
        for k, v in values.items():
            if k not in allowed:
                continue
            if v is None:
                cur.pop(k, None)  # xóa giá trị đã lưu
            elif allowed[k]["secret"] and v == "":
                continue  # để trống ô khóa = giữ khóa cũ
            else:
                cur[k] = v.strip()
        cfg["providers"][pid] = cur
        save_config(cfg)


def disconnect(pid: str) -> None:
    with _lock:
        cfg = load_config()
        cfg["providers"].pop(pid, None)
        for t in TASKS:
            if cfg["tasks"][t] == pid:
                cfg["tasks"][t] = "rules"
        save_config(cfg)


def set_tasks(tasks: dict[str, str]) -> None:
    with _lock:
        cfg = load_config()
        for t, pid in tasks.items():
            if t in TASKS and pid in CATALOG:
                cfg["tasks"][t] = pid
        save_config(cfg)


# ---------------- gọi model: system + user → dict JSON ----------------

class ProviderError(RuntimeError):
    pass


LOOPBACK = ("127.0.0.1", "localhost", "::1")
# Model trên máy: tắt suy nghĩ (Qwen3.5 mặc định suy nghĩ hàng nghìn token), giữ model 30 phút cho câu sau, chặn viết lan man.
# presence_penalty: bản Qwen3.5 của Ollama để sẵn 1.5, phạt lặp số nên dễ hỏng dãy tọa độ và mã.
OLLAMA_OPTIONS = {"temperature": 0, "presence_penalty": 0, "num_ctx": 4096, "num_predict": 1024}


def _timeout(pid: str) -> float:
    """Model trên máy được chờ lâu hơn: lượt đầu còn phải nạp model, máy không có card đọc chậm."""
    return float(os.environ.get("KNITAI_AI_TIMEOUT") or (60 if pid == "ollama" else 25))


def is_cloud_model(model: str) -> bool:
    """Tên model Ollama chạy trên máy chủ của hãng: "kimi-k2.6:cloud", "gemma4:31b-cloud"."""
    return model.strip().lower().endswith((":cloud", "-cloud"))


def on_this_machine(pid: str) -> bool:
    """Câu gõ có ở lại máy này không. Ollama hay LM Studio trỏ sang máy khác thì coi là bên ngoài."""
    if pid == "rules":
        return True
    s = settings_of(pid)
    url = s.get("url") or s.get("base_url")
    if not url or is_cloud_model(s.get("model", "")):
        return False
    try:
        return urlsplit(url).hostname in LOOPBACK
    except ValueError:
        return False


def _first_json(text: str) -> dict:
    """Khối JSON đầu tiên. Có bản Ollama không dừng sau dấu ngoặc đóng mà viết tiếp chữ thừa (ollama#19350)."""
    return json.JSONDecoder().raw_decode(text[text.index("{"):])[0]


def call_json(pid: str, system: str, user: str, schema_model) -> dict:
    """Gọi module ``pid`` và trả JSON đã parse. Lỗi gì cũng ném ProviderError (để quay về bộ luật)."""
    s = settings_of(pid)
    schema = schema_model.model_json_schema()
    try:
        if pid == "ollama":
            if is_cloud_model(s["model"]):
                raise ProviderError("Model này chạy trên máy chủ của Ollama, không phải trên máy. Chọn model tải về máy")
            r = httpx.post(f"{s['url'].rstrip('/')}/api/chat", timeout=_timeout(pid), json={
                "model": s["model"], "stream": False, "think": False, "keep_alive": "30m", "format": schema,
                "options": OLLAMA_OPTIONS,
                "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]})
            r.raise_for_status()
            return _first_json(r.json()["message"]["content"])
        if pid == "gemini":
            r = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{s['model']}:generateContent",
                headers={"x-goog-api-key": s["api_key"]}, timeout=_timeout(pid), json={
                    "systemInstruction": {"parts": [{"text": system + "\nJSON schema: " + json.dumps(schema)}]},
                    "contents": [{"role": "user", "parts": [{"text": user}]}],
                    "generationConfig": {"responseMimeType": "application/json", "temperature": 0}})
            r.raise_for_status()
            return json.loads(r.json()["candidates"][0]["content"]["parts"][0]["text"])
        if pid == "openai":
            headers = {"Authorization": f"Bearer {s['api_key']}"} if s.get("api_key") else {}
            r = httpx.post(f"{s['base_url'].rstrip('/')}/chat/completions", headers=headers, timeout=_timeout(pid), json={
                "model": s["model"], "temperature": 0, "response_format": {"type": "json_object"},
                "messages": [{"role": "system", "content": system + "\nJSON schema: " + json.dumps(schema)},
                             {"role": "user", "content": user}]})
            r.raise_for_status()
            return json.loads(r.json()["choices"][0]["message"]["content"])
        if pid == "claude":
            return _claude_json(s, system, user, schema_model)
    except ProviderError:
        raise
    except (httpx.HTTPError, KeyError, IndexError, ValueError, TypeError) as e:
        raise ProviderError(_friendly(e)) from e
    raise ProviderError(f"Module {pid} không gọi model")


def _claude_json(s: dict, system: str, user: str, schema_model) -> dict:
    try:
        import anthropic  # chỉ cần khi bật module Claude
    except ImportError as e:
        raise ProviderError("Chưa cài thư viện anthropic (pip install anthropic)") from e
    client = anthropic.Anthropic(api_key=s["api_key"], timeout=_timeout("claude"), max_retries=1)
    try:
        resp = client.messages.parse(
            model=s["model"] or "claude-opus-5-5",
            max_tokens=2000,
            system=system,
            messages=[{"role": "user", "content": user}],
            output_format=schema_model,
        )
    except anthropic.AuthenticationError as e:
        raise ProviderError("API key Claude không hợp lệ") from e
    except anthropic.RateLimitError as e:
        raise ProviderError("Claude báo vượt giới hạn lượt gọi, thử lại sau") from e
    except anthropic.APIStatusError as e:
        raise ProviderError(f"Claude trả lỗi {e.status_code}") from e
    except anthropic.APIConnectionError as e:
        raise ProviderError("Không kết nối được Claude API") from e
    if resp.stop_reason == "refusal" or resp.parsed_output is None:
        raise ProviderError("Claude không trả kết quả cho yêu cầu này")
    return resp.parsed_output.model_dump()


def _friendly(e: Exception) -> str:
    if isinstance(e, httpx.HTTPStatusError):
        code = e.response.status_code
        if code in (401, 403):
            return "Khóa API sai hoặc không có quyền"
        if code == 404:
            return "Sai địa chỉ hoặc tên model"
        if code == 429:
            return "Vượt giới hạn lượt gọi (gói miễn phí), thử lại sau"
        return f"Dịch vụ trả lỗi {code}"
    if isinstance(e, httpx.TimeoutException):
        return "Hết thời gian chờ phản hồi"
    if isinstance(e, httpx.HTTPError):
        return "Không kết nối được địa chỉ đã nhập"
    return "Phản hồi không đúng định dạng JSON"
