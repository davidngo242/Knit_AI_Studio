"""Điều phối lớp AI: mỗi việc (hiểu mô tả, giải thích lỗi) dùng module đã chọn ở Cài đặt › Kết nối AI.

Bộ luật tiếng Việt luôn chạy trước và là lưới an toàn: module ngoài chỉ được bổ sung trường mà
bộ luật chưa hiểu, kết quả phải qua kiểm tra schema; lỗi, hết giờ, JSON sai thì giữ kết quả bộ luật
và ghi lý do. AI không sinh lưới và không chấm lỗi: phần đó là engine tất định.
"""

from __future__ import annotations

import time
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from app.ai import providers, rules
from app.ai.intent import (
    MOTIF_LABEL,
    PIECE_LABEL,
    Advice,
    DesignIntent,
    ExplainRequest,
    Piece,
    Understood,
)


def _label(pid: str) -> str:
    s = providers.settings_of(pid)
    meta = providers.CATALOG[pid]
    return f"{meta['label']}" + (f" · {s['model']}" if s.get("model") else "") + f" ({meta['cost'].lower()})"


class LlmIntent(BaseModel):
    """Những gì module ngoài được phép trả; mọi thứ khác do bộ luật/engine quyết."""

    motif: Literal["text", "snow", "diamond", "stripe", "check", "heart", "flower"] | None = None
    text: str | None = Field(None, max_length=16)
    piece: Piece | None = None
    gauge: Literal["7G", "12G"] | None = None
    width_cm: float | None = Field(None, ge=5, le=90)
    height_cm: float | None = Field(None, ge=3, le=90)
    n_colors: int | None = Field(None, ge=2, le=4)
    unsupported: list[str] = Field(default_factory=list, max_length=8)


PARSE_SYSTEM = (
    "Bạn trích thông số thiết kế dệt kim phẳng từ mô tả tiếng Việt. Chỉ trả JSON đúng schema. "
    "motif: text (chữ/logo), snow (bông tuyết), diamond (thoi), stripe (sọc), check (caro), heart (tim), "
    "flower (hoa). piece: polo (bo cổ), cuff (bo tay), body (thân áo cổ tròn), vest (sát nách), "
    "uneck (cổ U), vneck (cổ V), front (thân trước), back (thân sau), sleeve (tay áo), placket (nẹp), "
    "hemband (bo gấu), scarf (khăn quàng), free (tự đặt khổ). gauge: 7G hoặc 12G. "
    "Trường nào mô tả không nói thì để null. "
    "unsupported: các họa tiết người dùng muốn nhưng không thuộc danh sách motif."
)


def parse(text: str, base_motif: str | None = None, provider: str | None = None) -> DesignIntent:
    base = rules.parse(text, base_motif)
    pid = provider or providers.load_config()["tasks"]["parse"]
    if pid == "rules":
        return base
    if not providers.is_configured(pid):
        base.fallback_reason = f"Module {providers.CATALOG[pid]['label']} chưa kết nối, đã dùng bộ luật."
        return base
    try:
        llm = LlmIntent.model_validate(providers.call_json(pid, PARSE_SYSTEM, text, LlmIntent))
    except providers.ProviderError as e:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']}: {e}. Đã dùng bộ luật."
        return base
    except ValidationError:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']} trả kết quả sai mẫu. Đã dùng bộ luật."
        return base

    out = base.model_copy(deep=True)
    und = list(base.understood)
    src = f"({providers.CATALOG[pid]['label']})"
    if llm.motif and not base.motif_found:
        out.motif, out.motif_found = llm.motif, True
        und.append(Understood(field="motif", label=MOTIF_LABEL[llm.motif], source=src))
    if llm.text and not base.text:
        out.text = llm.text.upper()
        und.append(Understood(field="text", label=f"Chữ “{out.text}”", source=src))
    if llm.piece and not base.piece:
        out.piece = llm.piece
        und.append(Understood(field="piece", label=PIECE_LABEL[llm.piece], source=src))
    if llm.gauge and not base.gauge:
        out.gauge = llm.gauge
        und.append(Understood(field="gauge", label=f"Cỡ kim {llm.gauge}", source=src))
    if llm.width_cm and llm.height_cm and not base.width_cm:
        out.width_cm, out.height_cm = llm.width_cm, llm.height_cm
        und.append(Understood(field="size", label=f"{llm.width_cm:g} × {llm.height_cm:g} cm", source=src))
    if llm.n_colors and not base.n_colors:
        out.n_colors = llm.n_colors
    out.unknown = sorted(set(base.unknown) | {u for u in llm.unsupported if u})
    out.understood = und
    if out.motif_found and (out.palette_id or out.color_names) and not out.unknown:
        out.confidence = "cao"
    elif out.motif_found:
        out.confidence = "trung bình"
    out.provider = pid
    out.provider_label = _label(pid)
    return out


class LlmAdvice(BaseModel):
    why: str = Field(max_length=700)
    fix: list[str] = Field(min_length=1, max_length=4)


EXPLAIN_SYSTEM = (
    "Bạn là thợ máy dệt kim phẳng lâu năm. Diễn đạt lại lời khuyên cho nhân viên mẫu không rành kỹ thuật, "
    "tiếng Việt ngắn gọn, giữ nguyên mọi con số, không thêm cách sửa mới. Trả JSON {why, fix}."
)


def explain(req: ExplainRequest, provider: str | None = None) -> Advice:
    base = rules.explain(req)
    pid = provider or providers.load_config()["tasks"]["explain"]
    if pid == "rules":
        return base
    if not providers.is_configured(pid):
        base.fallback_reason = f"Module {providers.CATALOG[pid]['label']} chưa kết nối, đã dùng bộ luật."
        return base
    try:
        llm = LlmAdvice.model_validate(providers.call_json(
            pid, EXPLAIN_SYSTEM, base.model_dump_json(include={"title", "why", "fix"}), LlmAdvice))
    except providers.ProviderError as e:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']}: {e}. Đã dùng bộ luật."
        return base
    except ValidationError:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']} trả kết quả sai mẫu. Đã dùng bộ luật."
        return base
    return base.model_copy(update={"why": llm.why, "fix": llm.fix, "provider": pid, "provider_label": _label(pid)})


def test_provider(pid: str) -> dict:
    """Gọi thử module bằng một mô tả mẫu, đo thời gian. Không lưu gì."""
    if pid == "rules":
        t0 = time.perf_counter()
        r = rules.parse("bông tuyết đỏ trắng kiểu Noel")
        return {"ok": True, "ms": round((time.perf_counter() - t0) * 1000), "sample": r.understood[0].label}
    if not providers.is_configured(pid):
        return {"ok": False, "error": "Chưa nhập đủ thông tin kết nối"}
    t0 = time.perf_counter()
    try:
        llm = LlmIntent.model_validate(providers.call_json(pid, PARSE_SYSTEM, "bo cổ polo 12G sọc ngang", LlmIntent))
    except providers.ProviderError as e:
        return {"ok": False, "error": str(e)}
    except ValidationError:
        return {"ok": False, "error": "Model trả kết quả sai mẫu JSON"}
    ms = round((time.perf_counter() - t0) * 1000)
    sample = ", ".join(x for x in (llm.motif and MOTIF_LABEL[llm.motif], llm.piece and PIECE_LABEL[llm.piece],
                                   llm.gauge) if x) or "không trích được gì"
    return {"ok": True, "ms": ms, "sample": sample}


def status() -> dict:
    cfg = providers.load_config()
    return {
        "paid": any(cfg["tasks"][t] == "claude" for t in providers.TASKS),
        "tasks": {t: {"provider": p, "label": _label(p), "ready": providers.is_configured(p)}
                  for t, p in cfg["tasks"].items()},
    }
