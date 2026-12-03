"""Lớp AI có thể thay nhà cung cấp.

- ``rules`` (mặc định): bộ luật + từ điển tiếng Việt, tất định, miễn phí, chạy trên máy.
- ``ollama`` (tùy chọn): model mở chạy local qua Ollama (ví dụ ``qwen2.5:7b``), miễn phí.
  Lỗi, hết giờ hoặc trả JSON sai thì tự quay về bộ luật và ghi lý do.

Không có nhà cung cấp trả phí ở bản này (chỉ đạo của David 03/12/2026).

Biến môi trường:
  KNITAI_AI_PROVIDER   rules | ollama            (mặc định rules)
  KNITAI_OLLAMA_URL    http://127.0.0.1:11434    (mặc định)
  KNITAI_OLLAMA_MODEL  qwen2.5:7b                (mặc định)
  KNITAI_OLLAMA_TIMEOUT giây, mặc định 20
"""

from __future__ import annotations

import json
import os
from typing import Literal

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.ai import rules
from app.ai.intent import MOTIF_LABEL, PIECE_LABEL, Advice, DesignIntent, ExplainRequest, Understood

OLLAMA_LABEL = "Model mở chạy trên máy qua Ollama ({model}, miễn phí)"


def provider_name() -> str:
    p = os.environ.get("KNITAI_AI_PROVIDER", "rules").strip().lower()
    return p if p in ("rules", "ollama") else "rules"


def _ollama_cfg() -> tuple[str, str, float]:
    return (
        os.environ.get("KNITAI_OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/"),
        os.environ.get("KNITAI_OLLAMA_MODEL", "qwen2.5:7b"),
        float(os.environ.get("KNITAI_OLLAMA_TIMEOUT", "20")),
    )


class _LlmIntent(BaseModel):
    """Những gì model local được phép trả về; mọi thứ khác do bộ luật/engine quyết."""

    motif: Literal["text", "snow", "diamond", "stripe", "check", "heart", "flower"] | None = None
    text: str | None = Field(None, max_length=16)
    piece: Literal["polo", "cuff", "body", "vest", "uneck", "vneck"] | None = None
    gauge: Literal["7G", "12G"] | None = None
    width_cm: float | None = Field(None, ge=5, le=90)
    height_cm: float | None = Field(None, ge=3, le=90)
    n_colors: int | None = Field(None, ge=2, le=4)
    unsupported: list[str] = Field(default_factory=list)


_SYSTEM = (
    "Bạn trích thông số thiết kế dệt kim phẳng từ mô tả tiếng Việt. Chỉ trả JSON đúng schema. "
    "motif: text (chữ/logo), snow (bông tuyết), diamond (thoi), stripe (sọc), check (caro), heart (tim), "
    "flower (hoa). piece: polo (bo cổ), cuff (bo tay), body (thân áo cổ tròn), vest (sát nách), "
    "uneck (cổ U), vneck (cổ V). Trường nào mô tả không nói thì để null. "
    "unsupported: các họa tiết người dùng muốn nhưng không thuộc danh sách motif."
)


def _ollama_chat(messages: list[dict], schema: dict) -> dict:
    url, model, timeout = _ollama_cfg()
    r = httpx.post(
        f"{url}/api/chat",
        json={"model": model, "messages": messages, "format": schema, "stream": False,
              "options": {"temperature": 0}},
        timeout=timeout,
    )
    r.raise_for_status()
    return json.loads(r.json()["message"]["content"])


def parse(text: str, base_motif: str | None = None) -> DesignIntent:
    base = rules.parse(text, base_motif)
    if provider_name() != "ollama":
        return base
    _, model, _ = _ollama_cfg()
    try:
        raw = _ollama_chat(
            [{"role": "system", "content": _SYSTEM}, {"role": "user", "content": text}],
            _LlmIntent.model_json_schema(),
        )
        llm = _LlmIntent.model_validate(raw)
    except (httpx.HTTPError, KeyError, ValueError, ValidationError) as e:
        base.fallback_reason = f"Không gọi được Ollama ({type(e).__name__}), đã dùng bộ luật."
        return base

    out = base.model_copy(deep=True)
    und = list(base.understood)
    if llm.motif and not base.motif_found:
        out.motif, out.motif_found = llm.motif, True
        und.append(Understood(field="motif", label=MOTIF_LABEL[llm.motif], source="(model)"))
    if llm.text and not base.text:
        out.text = llm.text.upper()
        und.append(Understood(field="text", label=f"Chữ “{out.text}”", source="(model)"))
    if llm.piece and not base.piece:
        out.piece = llm.piece
        und.append(Understood(field="piece", label=PIECE_LABEL[llm.piece], source="(model)"))
    if llm.gauge and not base.gauge:
        out.gauge = llm.gauge
        und.append(Understood(field="gauge", label=f"Cỡ kim {llm.gauge}", source="(model)"))
    if llm.width_cm and llm.height_cm and not base.width_cm:
        out.width_cm, out.height_cm = llm.width_cm, llm.height_cm
        und.append(Understood(field="size", label=f"{llm.width_cm:g} × {llm.height_cm:g} cm", source="(model)"))
    if llm.n_colors and not base.n_colors:
        out.n_colors = llm.n_colors
    out.unknown = sorted(set(base.unknown) | {u for u in llm.unsupported if u})
    out.understood = und
    out.provider = "ollama"
    out.provider_label = OLLAMA_LABEL.format(model=model)
    return out


class _LlmAdvice(BaseModel):
    why: str = Field(max_length=600)
    fix: list[str] = Field(min_length=1, max_length=4)


def explain(req: ExplainRequest) -> Advice:
    base = rules.explain(req)
    if provider_name() != "ollama":
        return base
    _, model, _ = _ollama_cfg()
    try:
        raw = _ollama_chat(
            [{"role": "system", "content": "Bạn là thợ máy dệt kim phẳng lâu năm. Diễn đạt lại lời khuyên "
              "cho nhân viên mẫu không rành kỹ thuật, tiếng Việt ngắn gọn, giữ nguyên số liệu, không thêm "
              "cách sửa mới. Trả JSON {why, fix}."},
             {"role": "user", "content": base.model_dump_json(include={"title", "why", "fix"})}],
            _LlmAdvice.model_json_schema(),
        )
        llm = _LlmAdvice.model_validate(raw)
    except (httpx.HTTPError, KeyError, ValueError, ValidationError) as e:
        base.fallback_reason = f"Không gọi được Ollama ({type(e).__name__}), đã dùng bộ luật."
        return base
    return base.model_copy(update={"why": llm.why, "fix": llm.fix, "provider": "ollama",
                                   "provider_label": OLLAMA_LABEL.format(model=model)})


def status() -> dict:
    name = provider_name()
    info: dict = {"provider": name, "paid": False}
    if name == "rules":
        info["label"] = "Bộ luật tiếng Việt (chạy trên máy, miễn phí)"
        info["ready"] = True
        return info
    url, model, _ = _ollama_cfg()
    info["label"] = OLLAMA_LABEL.format(model=model)
    try:
        r = httpx.get(f"{url}/api/tags", timeout=2)
        r.raise_for_status()
        names = [m.get("name", "") for m in r.json().get("models", [])]
        info["ready"] = any(n.split(":")[0] == model.split(":")[0] for n in names)
        info["detail"] = None if info["ready"] else f"Ollama đang chạy nhưng chưa có model {model} (ollama pull {model})."
    except httpx.HTTPError:
        info["ready"] = False
        info["detail"] = "Không thấy Ollama trên máy; AI tạm dùng bộ luật tiếng Việt."
    return info
