"""AI gọi 4 lệnh KnitPaint như công cụ: câu tiếng Việt → danh sách lệnh (engine/commands.py).

Bộ luật chạy trước và là lưới an toàn (tất định, miễn phí). Module ngoài (Ollama/Gemini/Claude…) chỉ được
trả ``StepList`` đúng schema; mọi kế hoạch, của luật hay của module ngoài, đều được chạy thử trên bản sao
lưới. Engine canh Mask nên AI không thể sửa vùng đã khóa; kế hoạch lỗi thì quay về kết quả bộ luật.

Mật độ hàng/cm lấy từ preset và còn TẠM (phiếu x5/x6), nên mọi lệnh đổi cm → hàng đều ghi chú rõ.
"""

from __future__ import annotations

import re
from typing import Any

import numpy as np
from engine.commands import Canvas, CommandError, Limits, Mask, run_steps
from pydantic import BaseModel, Field, ValidationError

from app.ai import providers, rules
from app.commands_schema import StepList, step_dicts

RIB_TILES = {"1x1": [[1, 2]], "2x2": [[1, 1, 2, 2]], "2x1": [[1, 1, 2]]}
SIZE_RE = re.compile(r"(?<![\w])(dài|dai|ngắn|ngan|rộng|rong|hẹp|hep|cao|thấp|thap)\b.*?(?:thêm|them|bớt|bot|hơn|hon)?"
                     r"\s*(\d+(?:[.,]\d+)?)\s*(cm|hàng|hang|kim|row|rows)")
AND_RE = re.compile(r"(?<![\w])(?:và|va)(?![\w])")


def _split_size_and(clause: str) -> list[str]:
    """Split "ngắn bớt 6 hàng và hẹp bớt 4 kim" at "và" only when every part is a size command,
    so colour pairs like "hoán đổi trắng và đỏ" stay in one clause."""
    parts = [p.strip() for p in AND_RE.split(clause)]
    if len(parts) > 1 and all(p and SIZE_RE.search(_Clause(p).hay) for p in parts):
        return parts
    return [clause]


class Region(BaseModel):
    id: str = Field(max_length=20)  # "rib" | "body"
    label: str = Field(max_length=60)
    areas: list[list[int]] = Field(default_factory=list, max_length=8)


class PaletteColor(BaseModel):
    code: int = Field(ge=0, le=255)
    name: str = Field(max_length=40)
    hex: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")


class PlanContext(BaseModel):
    colors: list[PaletteColor] = Field(min_length=1, max_length=16)
    regions: list[Region] = Field(default_factory=list, max_length=6)
    rows_per_cm: float = Field(gt=0, le=30)
    needles_per_cm: float = Field(gt=0, le=30)
    density_provisional: bool = True
    rib: str = "hem"  # "hem" | "edge"
    rib_rows: int = Field(2, ge=0, le=200)
    selection: list[int] | None = Field(None, min_length=4, max_length=4)


class Plan(BaseModel):
    steps: list[dict] = Field(default_factory=list)
    summary: list[str] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)  # ví dụ mật độ tạm
    unknown: list[str] = Field(default_factory=list)
    provider: str = "rules"
    fallback_reason: str = ""


def _background(c: Canvas) -> int:
    vals = c.m[c.valid & (c.m >= 0)]
    return int(np.bincount(vals).argmax()) if vals.size else 0


def _used_codes(c: Canvas) -> list[int]:
    return sorted({int(v) for v in np.unique(c.m[c.valid]) if v >= 0})


def _find_color(clause: _Clause, ctx: PlanContext) -> PaletteColor | None:
    """Tìm màu được nhắc trong cụm: ưu tiên tên trong bảng màu (dài trước), rồi từ điển màu → màu gần nhất."""
    hay = clause.hay
    for col in sorted(ctx.colors, key=lambda x: -len(x.name)):
        key = clause.key(col.name.lower())
        if re.search(r"(?<![\w])" + re.escape(key) + r"(?![\w])", hay):
            return col
    for word, _name, hexv in rules.COLOR_WORDS:
        key = clause.key(word)
        if re.search(r"(?<![\w])" + re.escape(key) + r"(?![\w])", hay):
            near = min(ctx.colors, key=lambda col: rules._dist(col.hex.lower(), hexv))
            if rules._dist(near.hex.lower(), hexv) <= 60 * 60:
                return near
            return None
    # Tên chung như "xanh": chọn nếu đúng một màu trong bảng có từ đó
    for tok in dict.fromkeys(re.findall(r"\w+", hay)):
        if len(tok) < 2:
            continue
        hits = [c for c in ctx.colors if tok in re.findall(r"\w+", clause.key(c.name.lower()))]
        if len(hits) == 1:
            return hits[0]
    return None


class _Clause:
    def __init__(self, raw: str):
        t = rules._Text(raw)
        self.raw, self.hay, self.accented = raw, t.hay, t.accented

    def key(self, word: str) -> str:
        return word if self.accented else rules.strip_accents(word)

    def has(self, *words: str) -> bool:
        return any(re.search(r"(?<![\w])" + re.escape(self.key(w)) + r"(?![\w])", self.hay) for w in words)

    def split_at(self, *words: str) -> tuple[str, str] | None:
        for w in words:
            m = re.search(r"(?<![\w])" + re.escape(self.key(w)) + r"(?![\w])", self.hay)
            if m:
                return self.hay[: m.start()], self.hay[m.end():]
        return None


def _sub(clause: _Clause, text: str) -> _Clause:
    c = _Clause(text)
    c.accented = clause.accented
    c.hay = text
    return c


def _roles(clause_text: _Clause, ctx: PlanContext, bg: int, used: list[int]) -> tuple[list[int] | None, str]:
    """Cụm màu → danh sách mã. 'nền' = màu chiếm nhiều nhất; 'logo/chữ/họa tiết' = các màu còn lại."""
    if clause_text.has("nền", "nen"):
        return [bg], "nền"
    if clause_text.has("logo", "chữ", "họa tiết", "hoa tiết", "hình", "họa văn"):
        return [u for u in used if u != bg], "logo"
    col = _find_color(clause_text, ctx)
    return ([col.code], col.name) if col else (None, "")


def plan_rules(text: str, canvas: Canvas, ctx: PlanContext, mask: Mask) -> Plan:
    plan = Plan()
    bg, used = _background(canvas), _used_codes(canvas)
    cname = {c.code: c.name for c in ctx.colors}
    clauses = [s.strip() for s in re.split(r"[,;.\n]|\brồi\b|\bsau đó\b|\broi\b|\bsau do\b|\bxong\b", text) if s.strip()]
    clauses = [p for c in clauses for p in _split_size_and(c)]
    steps: list[dict] = []
    used_density = False

    for raw in clauses:
        cl = _Clause(raw)
        done = False

        # --- Mask: giữ / khóa / bỏ khóa
        if cl.has("bỏ khóa", "mở khóa", "bo khoa", "mo khoa", "hết khóa"):
            steps.append({"op": "mask", "layer": "color", "clear": True})
            plan.summary.append("Bỏ khóa màu")
            continue
        m = re.match(r"\s*(?:giữ|giu|khóa|khoa|bảo vệ|bao ve|không đụng|khong dung|đừng đụng|dung dung)\b(.*)", cl.hay)
        if m:
            codes, label = _roles(_sub(cl, m.group(1)), ctx, bg, used)
            if codes:
                steps.append({"op": "mask", "layer": "color", "codes": codes})
                names = ", ".join(cname.get(c, f"mã {c}") for c in codes)
                plan.summary.append(f"Khóa {label}: {names} (các lệnh sau không sửa ô mang màu này)")
            else:
                plan.unknown.append(f"Không rõ cần giữ gì trong: “{raw}”")
            continue

        # --- Đổi màu / hoán đổi
        m = re.search(r"(?<![\w])(?:đổi|doi|chuyển|chuyen|thay|thay đổi|thay doi|hoán đổi|hoan doi)\b(.*)", cl.hay)
        if m and not cl.has("dài", "dai", "ngắn", "ngan", "rộng", "rong", "hẹp", "hep"):
            rest = _sub(cl, m.group(1))
            swap = cl.has("hoán đổi", "hoan doi", "đổi chỗ", "doi cho")
            parts = rest.split_at("sang", "thành", "thanh", "qua", "ra") if not swap else rest.split_at("và", "va", "với", "voi", "cho")
            if parts:
                a, b = _sub(cl, parts[0]), _sub(cl, parts[1])
                ca, la = _roles(a, ctx, bg, used)
                cb, lb = _roles(b, ctx, bg, used)
                if ca and cb and len(cb) == 1 and not (set(ca) == set(cb)):
                    pairs = [[x, cb[0]] for x in ca if x != cb[0]]
                    mode = "change"
                    if swap and len(ca) == 1:
                        pairs, mode = [[ca[0], cb[0]]], "exchange"
                    if pairs:
                        steps.append({"op": "change", "layer": "color", "mode": mode, "pairs": pairs,
                                      **({"area": ctx.selection} if ctx.selection else {})})
                        verb = "Hoán đổi" if mode == "exchange" else "Đổi"
                        plan.summary.append(f"{verb} {la}: {cname.get(ca[0], ca[0])}"
                                            f"{' …' if len(ca) > 1 else ''} → {cname.get(cb[0], cb[0])}"
                                            + (" (chỉ trong vùng đang chọn)" if ctx.selection else ""))
                        continue
                else:
                    plan.unknown.append(f"Chưa hiểu màu trong: “{raw}” (màu cần có trong bảng màu của mẫu)")
                    continue

        # --- Bo 1x1 / 2x2
        m = re.search(r"(?<![\w])(?:bo|rib|gân|gan)\s*(1\s*[x*×]\s*1|2\s*[x*×]\s*2|2\s*[x*×]\s*1)", cl.hay)
        if m:
            key = re.sub(r"\s", "", m.group(1)).replace("*", "x").replace("×", "x")
            tile = RIB_TILES[key]
            areas: list[list[int]] = []
            where = "vùng đang chọn"
            if ctx.selection and not cl.has("vùng bo", "vung bo", "bo cổ", "bo co", "bo gấu", "bo gau", "bo tay"):
                areas = [ctx.selection]
            else:
                reg = next((r for r in ctx.regions if r.id == "rib"), None)
                if reg and reg.areas:
                    areas, where = reg.areas, reg.label
                elif ctx.selection:
                    areas = [ctx.selection]
            if areas:
                for a in areas:
                    steps.append({"op": "repeat", "layer": "stitch", "tile": tile, "area": a, "mode": "force"})
                plan.summary.append(f"Phủ bo {key} (mũi phải/trái xen kẽ) vào {where}")
            else:
                plan.unknown.append("Không có vùng bo hoặc vùng chọn để phủ bo")
            continue

        # --- Dài/ngắn/rộng/hẹp thêm/bớt N cm | hàng | kim
        m = SIZE_RE.search(cl.hay)
        if m:
            word, num, unit = m.group(1), float(m.group(2).replace(",", ".")), m.group(3)
            grow = word in ("dài", "dai", "rộng", "rong", "cao") and not cl.has("bớt", "bot")
            if word in ("ngắn", "ngan", "hẹp", "hep", "thấp", "thap") or cl.has("bớt", "bot", "giảm", "giam"):
                grow = False
            if cl.has("thêm", "them", "tăng", "tang"):
                grow = True
            vertical = word in ("dài", "dai", "ngắn", "ngan", "cao", "thấp", "thap")
            if unit in ("cm",):
                per = ctx.rows_per_cm if vertical else ctx.needles_per_cm
                count = max(1, round(num * per))
                used_density = True
                how = f"{num:g} cm ≈ {count} {'hàng' if vertical else 'kim'}"
            else:
                count = int(num)
                how = f"{count} {'hàng' if vertical else 'kim'}"
            if count > 200:
                plan.unknown.append(f"Số lượng quá lớn trong: “{raw}”")
                continue
            if vertical:
                n = canvas.H
                if ctx.rib == "hem":
                    at = max(0, n - ctx.rib_rows)  # ngay trên bo gấu
                else:
                    at = n // 2
            else:
                n = canvas.W
                at = n // 2
            if grow:
                steps.append({"op": "insert", "axis": "row" if vertical else "col", "at": at, "count": count, "repeat": True})
                plan.summary.append(f"{'Dài' if vertical else 'Rộng'} thêm {how}: chèn {count} {'hàng' if vertical else 'kim'}"
                                    f" (nhân bản dòng sát bên) tại {'hàng' if vertical else 'kim'} {at}")
            else:
                start = max(0, at - count)
                if at - start < 1:  # đầu lưới: xóa từ đầu
                    start, at = 0, count
                steps.append({"op": "delete", "axis": "row" if vertical else "col", "at": start, "count": at - start})
                plan.summary.append(f"{'Ngắn' if vertical else 'Hẹp'} bớt {how}: xóa {count} {'hàng' if vertical else 'kim'}"
                                    f" tại {'hàng' if vertical else 'kim'} {start}")
            continue

        plan.unknown.append(f"Chưa hiểu: “{raw}”")

    # Mask luôn chạy trước các lệnh còn lại để làm hàng rào cho toàn kế hoạch
    steps = [s for s in steps if s["op"] == "mask"] + [s for s in steps if s["op"] != "mask"]
    plan.steps = steps
    if used_density:
        plan.notes.append(
            f"Đổi cm → hàng/kim dùng mật độ {ctx.rows_per_cm:g} hàng/cm, {ctx.needles_per_cm:g} kim/cm của preset"
            + (" (TẠM, chờ xưởng đo mật độ thật)" if ctx.density_provisional else ""))
    return plan


LLM_SYSTEM = (
    "Bạn là công cụ điều khiển các lệnh (6 op) chỉnh lưới dệt kim phẳng. Chỉ trả JSON {steps, unsupported}. "
    "steps là danh sách lệnh, mỗi lệnh có op: repeat (lặp mẫu vào vùng, mode force|clipper, tile là mảng mã, "
    "area [hàng đầu,kim đầu,hàng cuối,kim cuối], target_codes), insert/delete (axis row|col, at, count), "
    "mask (khóa mã: layer, codes, hoặc clear), change (đổi màu: layer, mode change|exchange|except, pairs [[từ,sang]], "
    "keep, to, area, axis, lines), line. layer color = màu sợi (mã theo danh sách màu bên dưới), stitch = loại mũi "
    "(1 = phải, 2 = trái; bo 1x1 là tile [[1,2]]). Muốn giữ vùng nào thì thêm lệnh mask đứng trước. "
    "Không bịa mã màu ngoài danh sách. Việc nằm ngoài các lệnh này thì ghi vào unsupported."
)


def _llm_prompt(text: str, canvas: Canvas, ctx: PlanContext) -> str:
    cols = "; ".join(f"mã {c.code} = {c.name}" for c in ctx.colors)
    regs = "; ".join(f"{r.label}: {r.areas}" for r in ctx.regions)
    return (f"Lưới {canvas.H} hàng × {canvas.W} kim. Màu: {cols}. Màu nền (nhiều nhất) = mã {_background(canvas)}. "
            f"Vùng: {regs or 'không có'}. Mật độ {ctx.rows_per_cm:g} hàng/cm, {ctx.needles_per_cm:g} kim/cm. "
            f"Vùng đang chọn: {ctx.selection}.\nYêu cầu: {text}")


def _provider_label(pid: str) -> str:
    return providers.CATALOG[pid]["label"]


def plan(text: str, canvas: Canvas, ctx: PlanContext, mask: Mask, provider: str | None = None, *, external_ok: bool = False) -> Plan:
    """``external_ok``: mẫu này được gửi ra AI ngoài máy không. Không nói thì không (mẫu khách chỉ dùng model trên máy, A5 23/12)."""
    base = plan_rules(text, canvas, ctx, mask)
    pid = provider or providers.load_config()["tasks"]["parse"]
    if pid == "rules":
        return base
    if not providers.is_configured(pid):
        base.fallback_reason = f"Module {_provider_label(pid)} chưa kết nối, đã dùng bộ luật."
        return base
    # Module ngoài chỉ chạy khi bộ luật chưa hiểu hết (không làm đổi kết quả đã chắc chắn)
    if base.steps and not base.unknown:
        return base
    if not external_ok and not providers.on_this_machine(pid):
        base.fallback_reason = (f"Không gửi mẫu này ra {_provider_label(pid)}: mẫu của khách và mẫu từ .DAT chỉ dùng AI trên máy. "
                                "Đã dùng bộ luật.")
        return base
    limits = Limits(color=max(c.code for c in ctx.colors) + 1)
    try:
        llm = StepList.model_validate(providers.call_json(pid, LLM_SYSTEM, _llm_prompt(text, canvas, ctx), StepList))
        steps = step_dicts(llm.steps)
        run_steps(canvas, steps, mask, limits)  # chạy thử: lệnh sai thì ném CommandError
    except providers.ProviderError as e:
        base.fallback_reason = f"{_provider_label(pid)}: {e}. Đã dùng bộ luật."
        return base
    except (ValidationError, CommandError, KeyError, TypeError):
        base.fallback_reason = f"{_provider_label(pid)} trả kế hoạch sai mẫu hoặc không chạy được. Đã dùng bộ luật."
        return base
    if not steps:
        return base
    out = Plan(steps=base.steps + steps, summary=base.summary + [f"({_provider_label(pid)}) {_describe(s)}" for s in steps],
               notes=base.notes, unknown=list(llm.unsupported), provider=pid)
    return out


_OP_LABEL = {"repeat": "Lặp mẫu", "insert": "Chèn dòng", "delete": "Xóa dòng", "mask": "Khóa mã", "change": "Đổi mã", "line": "Kẻ nét"}


def _describe(step: dict[str, Any]) -> str:
    return _OP_LABEL.get(step["op"], step["op"])
