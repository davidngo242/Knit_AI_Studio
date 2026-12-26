"""Điều phối lớp AI: mỗi việc (hiểu mô tả, giải thích lỗi) dùng module đã chọn ở Cài đặt › Kết nối AI.

Bộ luật tiếng Việt luôn chạy trước và là lưới an toàn: module ngoài chỉ được bổ sung trường mà
bộ luật chưa hiểu, kết quả phải qua kiểm tra schema; lỗi, hết giờ, JSON sai thì giữ kết quả bộ luật
và ghi lý do. AI không sinh lưới và không chấm lỗi: phần đó là engine tất định.
"""

from __future__ import annotations

import re
import time
from typing import Literal, Optional

from pydantic import BaseModel, Field, ValidationError, create_model

from app.ai import freeform, knit, phrases, providers, reader, rules
from app.library import motifs
from app.ai.intent import (
    MOTIF_LABEL,
    BlockMatch,
    PIECE_LABEL,
    Advice,
    DesignIntent,
    ExplainRequest,
    ExtraMotif,
    Piece,
    Understood,
)
from engine import motif_icons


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
PARSE_KHO = (
    "\nNgười dùng gõ tự do: có thể sai chính tả, không dấu, lẫn tiếng Anh, dùng từ đồng nghĩa. "
    "block_id: nếu câu muốn một họa tiết có trong KHO dưới đây thì chọn đúng mã của nó; không có thì null, "
    "và ghi họa tiết đó vào unsupported. Tuyệt đối không bịa mã ngoài danh sách. "
    "colors: tên màu người dùng nói (màu nền trước), chỉ chọn trong danh sách cho phép.\nKHO:\n"
)
MAX_CANDIDATES = 12
COLOR_NAMES = tuple(dict.fromkeys(n for _, n, _ in rules.COLOR_WORDS))
COLOR_HEX = {n: h for _, n, h in reversed(rules.COLOR_WORDS)}


def _candidates(text: str, base: DesignIntent) -> list[dict]:
    """Khối trong kho đưa cho model chọn (RAG): kho nhỏ thì cả kho, kho lớn thì phần tìm được gần nhất."""
    idx, recs = motifs.index()
    grid = [r for r in recs.values() if r.get("cells")]
    if len(grid) > MAX_CANDIDATES:
        found = [r for _, r in motifs.search(text, MAX_CANDIDATES, min_score=0.2) if r.get("cells")]
        keep = {b.id for b in base.blocks}
        grid = [r for r in grid if r["id"] in keep] + [r for r in found if r["id"] not in keep]
        grid = grid[:MAX_CANDIDATES]
    return grid


def _llm_schema(cands: list[dict]):
    ids = tuple(r["id"] for r in cands)
    fields: dict = {"colors": (list[Literal[COLOR_NAMES]], Field(default_factory=list, max_length=4))}  # type: ignore[valid-type]
    if ids:
        fields["block_id"] = (Optional[Literal[ids]], None)  # type: ignore[valid-type]
    return create_model("LlmIntentKho", __base__=LlmIntent, **fields)


def _call_llm(pid: str, text: str, cands: list[dict]):
    """Gọi model một lần; JSON sai mẫu thì cho model tự sửa một lần (SPEC-BONAO-01 mục 2.4)."""
    schema = _llm_schema(cands)
    system = PARSE_SYSTEM + PARSE_KHO + ("\n".join(
        f"- {r['id']}: {r['name']} ({', '.join(motifs.expand_aliases(r['name'], r.get('aliases', []))[:6])})"
        for r in cands) or "(trống)") + "\nMàu cho phép: " + ", ".join(COLOR_NAMES)
    raw = providers.call_json(pid, system, text, schema)
    try:
        return schema.model_validate(raw)
    except ValidationError as e:
        fix = f"{text}\n\nLần trước JSON sai mẫu: {str(e)[:400]}. Trả lại JSON đúng schema."
        return schema.model_validate(providers.call_json(pid, system, fix, schema))


def _icon_subject(text: str, base: DesignIntent) -> DesignIntent:
    """Tên hình trong kho biểu tượng dài hơn chữ đã hiểu ("hoa hướng dương" > "hoa") hoặc có chữ màu ("hồng hạc"):
    đọc phần câu còn lại; kho đã có tên đó thì chọn khối ấy, chưa có thì để vào ``missing`` cho Bộ não vẽ."""
    found = motif_icons.find(text)
    if not found or freeform.is_garment(found.text):
        return base
    kept = next(((h, r) for h, r in motifs.search(found.text, k=1, min_score=freeform.AUTO, semantic=False)
                 if r.get("cells")), None)
    has_colour = bool(rules.parse(found.text).color_names)  # "hồng hạc", "quả cam": chữ màu là một phần của tên
    got = freeform.fold(next((u.source for u in base.understood if u.field == "motif"), ""))
    longer = found.words > len(got.split()) and f" {got} " in f" {freeform.fold(found.text)} "
    if (kept and not has_colour) or (not kept and base.motif_found and not longer):
        return base
    out = freeform.enrich(found.rest, rules.parse(found.rest))
    out.understood = [u for u in out.understood if u.field != "motif"]
    if out.piece and not base.piece:  # khăn của người tuyết: cả câu đã biết không phải khăn quàng
        out.piece = None
        out.understood = [u for u in out.understood if u.field != "piece"]
    out.motif, out.motif_found, out.block_id, out.blocks = base.motif, False, None, []
    out.unknown, out.missing = [found.text], [found.text]
    if kept:  # thợ đã duyệt hình này: chọn luôn
        hit, rec = kept
        out.block_id, out.motif_found, out.trust_label = rec["id"], True, rec.get("label")
        out.blocks = [freeform._match(hit, rec, out.gauge or "12G")]
        out.unknown, out.missing = [], []
        out.understood.append(Understood(field="motif", label=f"Họa tiết kho: {rec['name']}", source=found.text))
    return freeform._confidence(out)


FIGURES = ("heart", "flower", "snow")
DARK, LIGHT = ("xanh navy", "#1f3a5f"), ("kem", "#efe6d2")


def _figure_colour(text: str, it: DesignIntent) -> DesignIntent:
    """Nói đúng một màu. Đứng ngay sau tên hình hay chữ ("con rùa đỏ", "chữ ABC vàng") thì là màu hình, nền tự chọn cho nổi;
    còn lại là màu nền ("logo KNIT nền đỏ"), màu hình tự chọn cho nổi."""
    hexv = it.colors[0]
    if set(it.missing) & {"vặn thừng", "cable", "cable knit"}:
        return it  # vân nổi dệt một màu: màu đó là màu cả mảnh
    if len(it.color_names) != 1 or COLOR_HEX.get(it.color_names[0]) != hexv or not (it.text or it.missing or it.block_id or it.motif in FIGURES):
        return it
    said = next((u.source for f in ("text", "motif") for u in it.understood if u.field == f), "")
    subject = freeform.fold(it.text or (it.missing[0] if it.missing else said))
    after = freeform.fold(text).partition(subject)[2].removeprefix(" mau").strip() if subject else ""
    r, g, b = (int(hexv[i:i + 2], 16) for i in (1, 3, 5))
    other = DARK if 0.299 * r + 0.587 * g + 0.114 * b > 150 else LIGHT
    out = it.model_copy(deep=True)
    is_figure = any(f"{after} ".startswith(freeform.fold(w) + " ") for w, _, h in rules.COLOR_WORDS if h == hexv) \
        or after.startswith("xanh") and it.color_names[0].startswith("Xanh")
    out.colors = [*((other[1], hexv) if is_figure else (hexv, other[1])), *(c for c in it.colors[1:] if c != other[1])][:4]
    for u in out.understood:
        if u.field == "colors" and u.label.startswith("Màu:"):
            u.label += f", {'nền' if is_figure else 'hình'} {other[0]} (tự chọn)"
    return out


def _frame_only(text: str) -> DesignIntent:
    """Câu hỏi, báo lỗi máy, chào hỏi: chỉ giữ hình mảnh, cỡ kim, khổ; không chọn họa tiết hay màu."""
    out = rules.parse(text)
    keep = [u for u in out.understood if u.field in ("piece", "gauge", "size")]
    return DesignIntent(piece=out.piece, gauge=out.gauge, width_cm=out.width_cm, height_cm=out.height_cm, understood=keep,
                        colors=list(rules.PALETTES["navy"][1]))


def _rule_base(text: str, base_motif: str | None) -> DesignIntent:
    """Phần bộ luật hiểu: kỹ thuật dệt đọc trước (``knit``), phần còn lại của câu đọc hình và màu."""
    if base_motif is not None:
        return _pattern_base(text, base_motif)
    spec, rest, more = knit.read(text)
    if not more["hits"]:
        out = _pattern_base(text, None)
        out.gauge = None if any("7G hay 12G" in a for a in out.asks) else more["gauge"] or out.gauge
        exact = out.motif_found and not any(u.field == "motif" and "(sửa lỗi gõ)" in u.label for u in out.understood)
        if exact or not (spec.co and out.gauge):
            if spec.co and out.gauge:
                out.warnings, _ = knit.warn(spec, out.gauge, more, text)
                out.knit = spec if out.warnings else None
            return out
    out = _pattern_base(rest, None, whole=True) if rest.strip() else DesignIntent(colors=list(rules.PALETTES["navy"][1]))
    gauge = more["gauge"] or out.gauge
    if any("7G hay 12G" in a for a in out.asks):
        gauge = None  # câu nói cả hai cỡ kim: chờ hỏi lại
    out.gauge, out.knit, out.n_colors = gauge, spec, None if spec.mau_hang else out.n_colors
    size = rules.parse(phrases.prepare(text))
    out.width_cm, out.height_cm = (None, None) if spec.co else (size.width_cm, size.height_cm)
    if spec.co and 5 <= spec.co[0] <= 90 and 3 <= spec.co[1] <= 90:
        out.width_cm, out.height_cm = spec.co
    out.warnings, asks = knit.warn(spec, gauge, more, text)
    out.asks = [*asks, *(a for a in out.asks if a not in asks and not a.startswith("Dệt hình gì") or re.search(r"(?<!\w)h[iì]nh\s+(?:cao|to|nhỏ|nằm|đặt|rộng|nho|dat)", text, re.I))]
    if gauge and not any(u.field == "gauge" for u in out.understood):
        out.understood.append(Understood(field="gauge", label=f"Cỡ kim {gauge}", source=""))
    return out


def _pattern_base(text: str, base_motif: str | None, whole: bool = False) -> DesignIntent:
    """Phần hình và màu, sau khi đưa câu nói đời thường về từ bộ luật biết (``phrases.prepare``)."""
    if base_motif is None and not whole and phrases.off_topic(text):
        out = _frame_only(phrases.prepare(text))
        if re.search(r"(?<!\w)(?:cho (?:chị|anh|em|mình|cô|tui)|làm(?: gấp)?|đặt|may|dệt)\s+(?:\w+\s+){0,2}(?:cái\s+)?(?:áo|khăn|mũ)(?!\w)", text, re.I):
            out.asks = ["Dệt hình gì, nền màu gì?"]  # có đặt hàng mà chưa nói hoa văn
        out.asks = phrases.understand(text)[1].asks or out.asks  # "làm y như cái hôm trước": cái nào?
        return out
    text, said = phrases.understand(text, whole)
    if said.active and base_motif is None:
        return _asks(_figure_colour(said.main or text, _from_reading(text, said)), said)
    base = freeform.enrich(text, rules.parse(text, base_motif), base_motif)
    if base_motif is None:
        if base.motif == "text" and not base.text and not base.block_id:
            base.unknown.append("nội dung chữ")
            base = freeform._confidence(base)
        elif not base.text:
            base = _icon_subject(text, base)
        ours = {reader._kind(said.main)} | {reader._kind(e.name) for e in said.extras} if said.main else set()
        block = motifs.get(base.block_id) if base.block_id else None
        theirs = {freeform.fold(a) for a in motifs.expand_aliases(block["name"], block.get("aliases", []))} if block else {base.motif}
        if said.main and not base.text and (  # hình bộ luật chọn không có trong các hình câu nói: đoán nhầm từ chữ khác
                base.motif_found and not theirs & (ours | {freeform.fold(x) for x in ours})
                or base.missing and any(f" {freeform.fold(x)} " in f" {freeform.fold(said.main)} " and freeform.fold(x) != freeform.fold(said.main) for x in base.missing)):
            base.motif, base.motif_found, base.block_id, base.blocks, base.missing, base.unknown = "diamond", False, None, [], [], []
            base.understood = [u for u in base.understood if u.field != "motif"]
        if said.place == "tren_gau" and base.piece == "hemband" and "bo gau" not in freeform.fold(text):
            base.piece, base.understood = None, [u for u in base.understood if u.field != "piece"]  # "con gấu nằm ở gấu áo": chỗ đặt, không phải mảnh
        guessed = any(u.field == "motif" and "(sửa lỗi gõ)" in u.label for u in base.understood)  # kho đoán gần đúng trong câu dài
        if guessed and said.main:
            base.motif, base.motif_found, base.block_id, base.blocks, base.missing, base.unknown = "diamond", False, None, [], [], []
            base.understood = [u for u in base.understood if u.field != "motif"]
        if said.main and not base.motif_found and not base.missing and not base.text:
            found = _from_reading("", said)  # "áo đen gấu trắng": bộ luật bỏ sót hình, đọc cả câu thì thấy
            for k in ("motif", "motif_found", "block_id", "blocks", "trust_label", "missing"):
                setattr(base, k, getattr(found, k))
            base.unknown = list(dict.fromkeys([*base.unknown, *found.unknown]))
            base.understood += [u for u in found.understood if u.field == "motif"]
            base = freeform._confidence(base)
        base = _figure_colour(text, _add_extras(base, said))
        base = _asks(base, said)
    return base


def _add_extras(it: DesignIntent, said: reader.Reading) -> DesignIntent:
    """Hình phụ đọc được từ cả câu mà bộ luật chưa báo: ghi vào ``extras`` và ``unknown`` (lưới chưa vẽ)."""
    if not (it.motif_found or it.missing):
        return it
    known = [freeform.fold(x) for x in [*it.missing, *it.unknown, *(u.source for u in it.understood if u.field in ("motif", "text"))]]
    if it.block_id and (rec := motifs.get(it.block_id)):
        known += [freeform.fold(a) for a in motifs.expand_aliases(rec["name"], rec.get("aliases", []))]
    if it.motif_found:
        known += [freeform.fold(w) for w, m in rules.MOTIF_WORDS if m == it.motif]
    for e in [*([reader.Extra(said.main)] if said.main else []), *said.extras]:
        f = freeform.fold(e.name)
        if any(f" {f} " in f" {k} " or k and f" {k} " in f" {f} " for k in known) or it.text and freeform.fold(it.text) in f:
            continue
        it.unknown.append(e.name)
        it.extras.append(ExtraMotif(name=e.name, place=e.place))  # type: ignore[arg-type]
    return freeform._confidence(it)


def _from_reading(text: str, said: reader.Reading) -> DesignIntent:
    """Lời nhắn nhiều vế: màu, mảnh, kim, khổ lấy từ câu viết gọn; hình chính lấy đúng tên đã chọn."""
    out = rules.parse(text)
    out.understood = [u for u in out.understood if u.field != "motif"]
    out.motif, out.motif_found, out.unknown = "snow" if out.palette_id == "noel" else "diamond", False, []
    named = [(n, h) for c in said.colours for w, n, h in rules.COLOR_WORDS if w == c or rules.strip_accents(w) == c][:8]
    named = list(dict.fromkeys(named))
    if named and (len(named) > 4 or out.palette_id == "noel"):  # nói rõ từng màu thì lấy đúng màu đã nói
        out.color_names = [n for n, _ in named]
        out.colors = [h for _, h in named[:4]] + [h for h in out.colors if h not in [x for _, x in named]][:max(0, 4 - len(named))]
        out.understood = [u for u in out.understood if not u.label.startswith("Màu:")]
        out.understood.append(Understood(field="colors", label="Màu: " + ", ".join(out.color_names) + (" (bảng màu của mẫu nhận 4 màu đầu)" if len(named) > 4 else ""), source=""))
    name = said.main or ""
    if name and name in said.quoted:
        out.motif, out.motif_found, out.text = "text", True, name[:rules.MAX_TEXT].upper()
        out.understood.append(Understood(field="text", label=f"Chữ “{out.text}”", source=name))
    elif name:
        want = freeform.fold(name)
        engine = next((m for w, m in rules.MOTIF_WORDS if m != "text" and freeform.fold(w) == want), None)
        hits = motifs.search(name, k=5, min_score=freeform.AUTO, semantic=False)
        rec = next(((h, r) for h, r in hits if r.get("cells")
                    and want in {freeform.fold(a) for a in motifs.expand_aliases(r["name"], r.get("aliases", []))}), None)
        if rec:
            hit, block = rec
            out.block_id, out.motif_found, out.trust_label = block["id"], True, block.get("label")
            out.blocks = [freeform._match(hit, block, out.gauge or "12G")]
            out.understood.append(Understood(field="motif", label=f"Họa tiết kho: {block['name']}", source=name))
        elif engine:
            out.motif, out.motif_found = engine, True  # type: ignore[assignment]
            out.understood.append(Understood(field="motif", label=MOTIF_LABEL[engine], source=name))
        else:
            out.unknown, out.missing = [name], [name]
    out.unknown += [e.name for e in said.extras]
    out.extras = [ExtraMotif(name=e.name, place=e.place) for e in said.extras]  # type: ignore[arg-type]
    return freeform._confidence(out)


def _asks(it: DesignIntent, said: reader.Reading) -> DesignIntent:
    """Chỗ đặt, cỡ, số hình và các câu cần hỏi lại."""
    it.place, it.motif_size, it.motif_cm, it.motif_count = said.place, said.size, said.cm, said.count  # type: ignore[assignment]
    it.asks = list(said.asks)
    if said.vague and not it.motif_found and set(it.missing) <= {"con vật"}:
        it.asks.append(said.vague)
    return it


def parse(text: str, base_motif: str | None = None, provider: str | None = None) -> DesignIntent:
    base = _rule_base(text, base_motif)
    pid = provider or providers.load_config()["tasks"]["parse"]
    if pid == "rules":
        return base
    if not providers.is_configured(pid):
        base.fallback_reason = f"Module {providers.CATALOG[pid]['label']} chưa kết nối, đã dùng bộ luật."
        return base
    cands = _candidates(text, base) if base_motif is None else []
    try:
        llm = _call_llm(pid, text, cands)
    except providers.ProviderError as e:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']}: {e}. Đã dùng bộ luật."
        return base
    except ValidationError:
        base.fallback_reason = f"{providers.CATALOG[pid]['label']} trả kết quả sai mẫu. Đã dùng bộ luật."
        return base

    out = base.model_copy(deep=True)
    und = list(base.understood)
    src = f"({providers.CATALOG[pid]['label']})"
    block_id = getattr(llm, "block_id", None)
    rec = next((r for r in cands if r["id"] == block_id), None)
    if rec and not base.motif_found:
        out.block_id, out.motif_found, out.trust_label = rec["id"], True, rec.get("label")
        und.append(Understood(field="motif", label=f"Họa tiết kho: {rec['name']}", source=src))
        names = {freeform.fold(a) for a in motifs.expand_aliases(rec["name"], rec.get("aliases", []))}
        base_unknown = [u for u in base.unknown if freeform.fold(u) not in names]
        llm.unsupported = [u for u in llm.unsupported if freeform.fold(u) not in names]
        base = base.model_copy(update={"unknown": base_unknown})
        if not any(b.id == rec["id"] for b in out.blocks):
            m = freeform._match(type("H", (), {"score": 1.0, "via": "llm", "matched": ""})(), rec, out.gauge or "12G")
            out.blocks.insert(0, BlockMatch(**{**m.model_dump(), "via": "llm"}))
    colors = [c for c in getattr(llm, "colors", []) if c in COLOR_HEX]
    if colors and not base.color_names and not base.palette_id:
        hexes = list(dict.fromkeys(COLOR_HEX[c] for c in colors))[:4]
        out.colors = hexes if len(hexes) > 1 else hexes + [h for h in rules.PALETTES["navy"][1] if h not in hexes][: 4 - len(hexes)]
        out.color_names = list(dict.fromkeys(colors))[:4]
        und = [u for u in und if not (u.field == "colors" and u.source == "")]
        und.append(Understood(field="colors", label="Màu: " + ", ".join(out.color_names), source=src))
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
    out.missing = sorted(set(out.missing) | {u for u in llm.unsupported if u}) if base_motif is None else out.missing
    if out.block_id:
        out.missing = [u for u in out.missing if u in out.unknown]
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
