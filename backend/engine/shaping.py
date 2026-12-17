"""Tính dáng và nhảy size (spec mục 2.22, chặng riêng trước v1.5).

Thuần toán: từ số đo (cm, nửa vòng phẳng) và mật độ (kim, hàng / 10 cm) ra số kim, số hàng,
lịch tăng giảm kim và hình dáng từng hàng (profile) để phủ lên lưới. Không đụng .dat/.000.

Quy ước:
- Mọi chiều rộng là khổ phẳng (nửa vòng) tính bằng cm; chiều dài tính từ hàng dệt đầu tiên.
- Hàng 0 là hàng dệt đầu tiên (đáy gấu/bo tay); profile[r] là danh sách đoạn kim [từ, đến) của hàng r,
  kim đánh số từ 0 trong khung rộng nhất của mảnh. Có 2 đoạn khi hàng bị cổ cắt đôi.
- Một lần tăng/giảm xảy ra ở hàng `offset` và có hiệu lực từ hàng đó trở đi.
- Quy tắc giảm kim (số kim mỗi lần, gập nách bao nhiêu, cổ giữa, nhịp hàng chẵn) là MẶC ĐỊNH TẠM,
  chờ thợ xưởng xác nhận (phiếu chốt, nhóm tính dáng); số đo mặc định và gia số size cũng vậy.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, fields

# ---------------------------------------------------------------- dữ liệu vào


@dataclass(frozen=True)
class Density:
    """Mật độ đo trên miếng thử đã giặt/ủi: kim (wale) và hàng (course) trên 10 cm."""

    wales: float
    courses: float
    provisional: bool = True

    def __post_init__(self) -> None:
        if not (self.wales > 0 and self.courses > 0):
            raise ValueError("Mật độ phải > 0")

    def needles(self, cm: float) -> int:
        return round(cm * self.wales / 10)

    def rows(self, cm: float) -> int:
        return round(cm * self.courses / 10)


def density_from_swatch(stitches: float, rows: float, width_cm: float, height_cm: float) -> Density:
    """Quy miếng thử (đếm số mũi, số hàng trên bề rộng/bề cao đo được) ra mật độ / 10 cm."""
    if min(stitches, rows, width_cm, height_cm) <= 0:
        raise ValueError("Số mũi, số hàng, bề rộng và bề cao miếng thử phải > 0")
    return Density(round(stitches / width_cm * 10, 2), round(rows / height_cm * 10, 2), provisional=False)


@dataclass(frozen=True)
class Rules:
    """Thói quen giảm kim. Mặc định là số tạm, chờ xưởng (không phải chuẩn ngành)."""

    armhole_bindoff: int = 3  # kim gập mỗi bên ở đầu nách
    armhole_dec_step: int = 1  # kim giảm mỗi lần ở nách
    armhole_shaping_ratio: float = 0.6  # phần chiều cao nách dành cho giảm, phần còn lại dệt thẳng
    neck_center_ratio: float = 0.5  # tỷ lệ bề rộng cổ gập giữa một lần
    neck_dec_step: int = 1
    neck_shaping_ratio: float = 0.7
    shoulder_steps: int = 3  # số bậc gập vai mỗi bên (bậc cuối gập hết ở hàng cuối)
    sleeve_inc_step: int = 1
    sleeve_inc_ratio: float = 0.85  # phần chiều dài tay (sau bo) dành cho tăng kim
    cap_dec_step: int = 1
    even_rows: bool = True  # nhịp tăng giảm chỉ ở số hàng chẵn (hàng đôi trái/phải)
    force_even_needles: bool = True  # số kim mỗi mảnh chẵn để hai bên đối xứng

    def __post_init__(self) -> None:
        for n in ("armhole_dec_step", "neck_dec_step", "sleeve_inc_step", "cap_dec_step", "shoulder_steps"):
            if getattr(self, n) < 1:
                raise ValueError(f"{n} phải >= 1")
        if self.armhole_bindoff < 0:
            raise ValueError("armhole_bindoff phải >= 0")
        for n in ("armhole_shaping_ratio", "neck_center_ratio", "neck_shaping_ratio", "sleeve_inc_ratio"):
            if not 0 <= getattr(self, n) <= 1:
                raise ValueError(f"{n} phải nằm trong 0..1")


@dataclass(frozen=True)
class Measurements:
    """Số đo áo len chui đầu, tay set-in (cm, khổ phẳng). Mặc định = size M tạm, chờ bảng size xưởng."""

    chest_width: float = 50.0  # rộng ngang ngực (nửa vòng)
    body_length: float = 62.0  # từ gấu tới đỉnh vai (gồm bo gấu)
    hem_height: float = 6.0  # cao bo gấu
    armhole_depth: float = 22.0  # từ đầu nách tới đỉnh vai
    shoulder_width: float = 42.0  # rộng vai (hai điểm vai, trên thân)
    neck_width: float = 18.0
    neck_depth_front: float = 8.0
    neck_depth_back: float = 2.5
    shoulder_slope: float = 3.0  # độ xuôi vai theo chiều dọc
    cuff_width: float = 9.0  # rộng bo tay (phẳng)
    cuff_height: float = 6.0
    upper_arm_width: float = 18.0  # rộng bắp tay (phẳng)
    sleeve_length: float = 44.0  # từ bo tay tới đầu nách tay (gồm bo)
    cap_height: float = 16.0  # cao mũ tay
    cap_top_width: float = 9.0  # rộng đỉnh mũ tay

    def __post_init__(self) -> None:
        for f in fields(self):
            v = getattr(self, f.name)
            if not isinstance(v, (int, float)) or v != v or v < 0 or (v == 0 and f.name != "shoulder_slope"):
                raise ValueError(f"Số đo {f.name} phải > 0")

    def check(self) -> list[Msg]:
        out: list[Msg] = []
        m = self
        if m.shoulder_width > m.chest_width:
            out.append(Msg("error", "Rộng vai ({a} cm) lớn hơn rộng ngực ({b} cm): dáng không hợp lý.", a=m.shoulder_width, b=m.chest_width))
        if m.neck_width >= m.shoulder_width:
            out.append(Msg("error", "Rộng cổ ({a} cm) phải nhỏ hơn rộng vai ({b} cm).", a=m.neck_width, b=m.shoulder_width))
        if m.hem_height + m.armhole_depth >= m.body_length:
            out.append(Msg("error", "Cao bo gấu + cao nách ({a} cm) không nhỏ hơn dài áo ({b} cm).", a=round(m.hem_height + m.armhole_depth, 1), b=m.body_length))
        if max(m.neck_depth_front, m.neck_depth_back) > m.armhole_depth:
            out.append(Msg("warn", "Cổ sâu hơn nách: kiểm lại số đo cổ.",))
        if m.cuff_height >= m.sleeve_length:
            out.append(Msg("error", "Cao bo tay ({a} cm) không nhỏ hơn dài tay ({b} cm).", a=m.cuff_height, b=m.sleeve_length))
        if m.cap_top_width > m.upper_arm_width:
            out.append(Msg("error", "Đỉnh mũ tay ({a} cm) rộng hơn bắp tay ({b} cm).", a=m.cap_top_width, b=m.upper_arm_width))
        if m.shoulder_slope > m.armhole_depth / 2:
            out.append(Msg("warn", "Độ xuôi vai quá lớn so với cao nách.",))
        return out


# --------------------------------------------------------------------- kết quả


@dataclass
class Msg:
    """Thông điệp có khuôn tiếng Việt {biến}; giao diện dịch khuôn rồi thay biến."""

    level: str  # "error" | "warn" | "info"
    msg: str
    params: dict = field(default_factory=dict)

    def __init__(self, level: str, msg: str, **params):
        self.level, self.msg, self.params = level, msg, params

    @property
    def text(self) -> str:
        return self.msg.format(**self.params)

    def as_dict(self) -> dict:
        return {"level": self.level, "msg": self.msg, "params": self.params, "text": self.text}


STEP_MSG = {
    "dec": "Giảm {amount} kim mỗi {every} hàng × {times} lần",
    "inc": "Tăng {amount} kim mỗi {every} hàng × {times} lần",
    "bindoff": "Gập {amount} kim",
    "bindoff_all": "Gập hết {amount} kim ở hàng cuối",
}
SIDE_EACH = "mỗi bên"
SIDE_CENTER = "ở giữa"


def _step(kind: str, amount: int, every: int = 0, times: int = 1, side: str = SIDE_EACH) -> dict:
    msg = STEP_MSG[kind]
    d = {"kind": kind, "amount": amount, "every": every, "times": times, "side": side, "msg": msg}
    d["text"] = msg.format(amount=amount, every=every, times=times) + " " + side
    return d


def schedule(total: int, rows: int, step: int, even: bool = True) -> dict:
    """Rải `total` kim cần đổi (mỗi bên) trên `rows` hàng, mỗi lần đổi `step` kim.

    Trả về {"offsets": [(offset, amount)], "steps": [{amount, every, times}], "rows_used", "overflow"}.
    Lần đầu ở offset 0; khoảng cách giữa các lần là bội của 2 khi `even`. Khi không đủ hàng, dùng khoảng
    cách nhỏ nhất và đặt overflow=True (tổng hàng dùng vượt `rows`)."""
    if total < 0 or rows < 0 or step < 1:
        raise ValueError("Tham số lịch tăng giảm không hợp lệ")
    if total == 0:
        return {"offsets": [], "steps": [], "rows_used": 0, "overflow": False}
    unit = 2 if even else 1
    n = math.ceil(total / step)
    amounts = [step] * (n - 1) + [total - step * (n - 1)]
    k_lo = max(unit, (rows // n) // unit * unit) if rows >= n * unit else unit
    overflow = rows < n * unit
    if overflow:
        intervals = [unit] * n
    else:
        n_hi = max(0, min(n, round((rows - n * k_lo) / unit)))
        intervals = [k_lo] * (n - n_hi) + [k_lo + unit] * n_hi
    offsets, acc = [], 0
    for a, k in zip(amounts, intervals):
        offsets.append((acc, a))
        acc += k
    steps: list[dict] = []
    for a, k in zip(amounts, intervals):
        if steps and steps[-1]["amount"] == a and steps[-1]["every"] == k:
            steps[-1]["times"] += 1
        else:
            steps.append({"amount": a, "every": k, "times": 1})
    return {"offsets": offsets, "steps": steps, "rows_used": acc, "overflow": overflow}


def _even(n: int, force: bool) -> int:
    return n + (n % 2) if force else n


@dataclass
class Plan:
    piece: str
    label: str
    cast_on: int
    total_rows: int
    widest: int
    stitches_total: int
    sections: list[dict]
    profile: list[list[list[int]]]
    messages: list[Msg]
    density: Density
    final_needles: int = 0

    def as_dict(self, with_profile: bool = True) -> dict:
        d = {
            "piece": self.piece, "label": self.label, "cast_on": self.cast_on, "total_rows": self.total_rows,
            "widest": self.widest, "stitches_total": self.stitches_total, "final_needles": self.final_needles,
            "sections": self.sections, "messages": [m.as_dict() for m in self.messages],
            "density": {"wales": self.density.wales, "courses": self.density.courses, "provisional": self.density.provisional},
        }
        if with_profile:
            d["profile"] = self.profile
        return d

    def mask(self):
        """Mặt nạ numpy bool (số hàng × khung rộng nhất): True là mũi thuộc mảnh."""
        import numpy as np

        m = np.zeros((self.total_rows, self.widest), dtype=bool)
        for r, segs in enumerate(self.profile):
            for a, b in segs:
                m[r, a:b] = True
        return m


def _section(name: str, r0: int, r1: int, n0: int, n1: int, steps: list[dict]) -> dict:
    return {"name": name, "row_from": r0 + 1, "row_to": r1, "rows": max(0, r1 - r0), "needles_from": n0, "needles_to": n1, "steps": steps}


def _steps_from(sch: dict, kind: str, side: str = SIDE_EACH) -> list[dict]:
    return [_step(kind, s["amount"], s["every"], s["times"], side) for s in sch["steps"]]


def plan_body(m: Measurements, d: Density, rules: Rules, front: bool = True) -> Plan:
    """Thân trước (front=True, cổ sâu) hoặc thân sau: bo gấu → thân thẳng → nách → cổ → vai."""
    msgs = list(m.check())
    ev = rules.force_even_needles
    W = _even(d.needles(m.chest_width), ev)
    Sw = _even(d.needles(m.shoulder_width), ev)
    Nw = _even(d.needles(m.neck_width), ev)
    total = d.rows(m.body_length)
    hem = d.rows(m.hem_height)
    A = d.rows(m.armhole_depth)
    S = d.rows(m.shoulder_slope)
    N = d.rows(m.neck_depth_front if front else m.neck_depth_back)
    if hem + A >= total:
        raise ValueError("Cao bo gấu + cao nách không nhỏ hơn dài áo")
    a0 = total - A  # hàng đầu tiên của nách
    straight = a0 - hem

    L = [0] * total
    R = [W] * total
    sections = [_section("Bo gấu", 0, hem, W, W, [])]
    if straight > 0:
        sections.append(_section("Thân thẳng", hem, a0, W, W, []))

    # nách
    T = (W - Sw) // 2
    b = min(rules.armhole_bindoff, T)
    asteps: list[dict] = []
    if b > 0:
        asteps.append(_step("bindoff", b))
    shape_rows = max(0, round(rules.armhole_shaping_ratio * (A - S)))
    sch = schedule(T - b, shape_rows, rules.armhole_dec_step, rules.even_rows)
    base = a0 + (2 if rules.even_rows else 1)
    if sch["overflow"] or (T - b > 0 and shape_rows == 0):
        msgs.append(Msg("warn", "Nách: không đủ hàng để giảm {n} kim mỗi bên với nhịp {k} kim/lần; tăng cao nách hoặc số kim mỗi lần.", n=T - b, k=rules.armhole_dec_step))
    cum = [0] * (A + 1)
    for r in range(a0, total):
        cut = b if r >= a0 else 0
        for off, a in sch["offsets"]:
            if r >= base + off:
                cut += a
        cum[r - a0] = cut
    for r in range(a0, total):
        L[r] += cum[r - a0]
        R[r] -= cum[r - a0]
    asteps += _steps_from(sch, "dec")
    sections.append(_section("Nách", a0, total, W, Sw, asteps))

    # cổ + vai
    c = min(Nw, max(2, _even(round(Nw * rules.neck_center_ratio), ev))) if Nw >= 2 else 0
    n0 = total - N
    mid = W // 2
    td = (Nw - c) // 2
    nsteps: list[dict] = []
    if c > 0:
        nsteps.append(_step("bindoff", c, side=SIDE_CENTER))
    nrows = max(0, round(rules.neck_shaping_ratio * N) - 2)
    nsch = schedule(td, nrows, rules.neck_dec_step, rules.even_rows)
    if nsch["overflow"]:
        msgs.append(Msg("warn", "Cổ: không đủ hàng để giảm {n} kim mỗi bên; thêm độ sâu cổ hoặc tăng số kim mỗi lần.", n=td))
    nbase = n0 + (2 if rules.even_rows else 1)
    hole: list[tuple[int, int] | None] = [None] * total
    if N > 0 and c > 0:
        for r in range(n0, total):
            g = c // 2 + sum(a for off, a in nsch["offsets"] if r >= nbase + off)
            hole[r] = (mid - g, mid + g)
    nsteps += _steps_from(nsch, "dec")
    if N > 0:
        sections.append(_section("Cổ", n0, total, Sw, Sw, nsteps))  # bề rộng ngoài; cổ cắt ở giữa
    sh = (Sw - Nw) // 2  # kim mỗi vai
    step_amt = math.ceil(sh / rules.shoulder_steps) if sh > 0 else 0
    ssch = schedule(max(0, sh - step_amt), max(0, S - 2), max(1, step_amt), rules.even_rows)
    if S > 0 and sh > 0:
        sbase = total - S + (2 if rules.even_rows else 1)
        for r in range(total - S, total):
            cut = sum(a for off, a in ssch["offsets"] if r >= sbase + off)
            L[r] += cut
            R[r] -= cut
        if ssch["overflow"]:
            msgs.append(Msg("warn", "Vai: không đủ hàng cho {n} bậc gập; tăng độ xuôi vai.", n=rules.shoulder_steps))
    steps_v = _steps_from(ssch, "bindoff")
    steps_v = [dict(x, kind="bindoff", text=STEP_MSG["bindoff"].format(amount=x["amount"]) + f" mỗi {x['every']} hàng × {x['times']} lần mỗi bên") for x in steps_v]
    final = sh - sum(a for _o, a in ssch["offsets"])
    if final > 0:
        steps_v.append(_step("bindoff_all", final, side="mỗi vai"))
    if S > 0:
        sections.append(_section("Vai (mỗi bên)", total - S, total, sh, 0, steps_v))
    # số kim cuối mỗi vai còn lại trước lần gập cuối
    profile: list[list[list[int]]] = []
    for r in range(total):
        h = hole[r]
        if h is None:
            segs = [[L[r], R[r]]]
        else:
            segs = [[L[r], h[0]], [h[1], R[r]]]
        profile.append([s for s in segs if s[1] > s[0]])
    width = [sum(b_ - a_ for a_, b_ in segs) for segs in profile]
    if W > 0 and sh <= 0:
        msgs.append(Msg("warn", "Rộng cổ gần bằng rộng vai: không còn kim cho vai."))
    return Plan(
        piece="body_front" if front else "body_back", label="Thân trước" if front else "Thân sau", cast_on=W, total_rows=total,
        widest=W, stitches_total=sum(width), sections=sections, profile=profile, messages=msgs, density=d,
        final_needles=max(0, final),
    )


def plan_sleeve(m: Measurements, d: Density, rules: Rules) -> Plan:
    """Tay: bo tay → tăng kim tới bắp tay → thẳng → mũ tay (gập nách rồi giảm) → gập hết đỉnh."""
    msgs = list(m.check())
    ev = rules.force_even_needles
    C = _even(d.needles(m.cuff_width), ev)
    U = _even(d.needles(m.upper_arm_width), ev)
    Tw = _even(d.needles(m.cap_top_width), ev)
    cuff = d.rows(m.cuff_height)
    length = d.rows(m.sleeve_length)
    cap = d.rows(m.cap_height)
    total = length + cap
    if cuff >= length:
        raise ValueError("Cao bo tay không nhỏ hơn dài tay")
    widest = max(C, U)
    inc_total = (U - C) // 2
    kind = "inc" if inc_total >= 0 else "dec"
    inc_rows = max(0, round(rules.sleeve_inc_ratio * (length - cuff)) - 2)
    sch = schedule(abs(inc_total), inc_rows, rules.sleeve_inc_step, rules.even_rows)
    if sch["overflow"]:
        msgs.append(Msg("warn", "Tay: không đủ hàng để đổi {n} kim mỗi bên; tăng dài tay hoặc số kim mỗi lần.", n=abs(inc_total)))
    ibase = cuff + (2 if rules.even_rows else 1)
    half = [0] * total  # nửa bề rộng ngoài mỗi bên tại hàng r (kim)
    for r in range(length):
        grown = sum(a for off, a in sch["offsets"] if r >= ibase + off)
        half[r] = C // 2 + (grown if kind == "inc" else -grown)
    # mũ tay
    T = (U - Tw) // 2
    b = min(rules.armhole_bindoff, max(0, T))
    csch = schedule(max(0, T - b), max(0, cap - 2 - 2), rules.cap_dec_step, rules.even_rows)
    if csch["overflow"]:
        msgs.append(Msg("warn", "Mũ tay: không đủ hàng để giảm {n} kim mỗi bên; tăng cao mũ tay hoặc số kim mỗi lần.", n=T - b))
    cbase = length + (2 if rules.even_rows else 1)
    u_half = half[length - 1]
    for r in range(length, total):
        cut = b + sum(a for off, a in csch["offsets"] if r >= cbase + off)
        half[r] = u_half - cut
    mid = widest // 2
    profile = [[[mid - half[r], mid + half[r]]] for r in range(total)]
    width = [2 * h for h in half]
    top = half[-1] * 2
    esteps: list[dict] = _steps_from(sch, kind)
    sections = [
        _section("Bo tay", 0, cuff, C, C, []),
        _section("Thân tay (tăng)" if kind == "inc" else "Thân tay (giảm)", cuff, length, C, 2 * u_half, esteps),
    ]
    cs = ([_step("bindoff", b)] if b > 0 else []) + _steps_from(csch, "dec")
    if top > 0:
        cs.append(_step("bindoff_all", top, side="đỉnh mũ"))
    sections.append(_section("Mũ tay", length, total, 2 * u_half, top, cs))
    if T < 0:
        msgs.append(Msg("error", "Đỉnh mũ tay rộng hơn bắp tay."))
    return Plan(
        piece="sleeve", label="Tay", cast_on=C, total_rows=total, widest=widest, stitches_total=sum(width),
        sections=sections, profile=profile, messages=msgs, density=d, final_needles=top,
    )


def machine_checks(plan: Plan, max_needles: int | None) -> list[Msg]:
    out: list[Msg] = []
    if max_needles:
        if plan.widest > max_needles:
            out.append(Msg("error", "{piece}: cần {n} kim nhưng giường máy chỉ dùng được {max} kim.", piece=plan.label, n=plan.widest, max=max_needles))
        elif plan.widest > 0.9 * max_needles:
            out.append(Msg("warn", "{piece}: dùng {n}/{max} kim, sát giới hạn giường máy.", piece=plan.label, n=plan.widest, max=max_needles))
    return out


def plan_garment(m: Measurements, d: Density, rules: Rules | None = None, max_needles: int | None = None) -> dict:
    """Áo chui đầu đủ bộ: thân trước, thân sau, tay (dệt 2 chiếc). Trả dict sẵn cho API."""
    rules = rules or Rules()
    pieces = [plan_body(m, d, rules, True), plan_body(m, d, rules, False), plan_sleeve(m, d, rules)]
    msgs: list[Msg] = []
    if d.provisional:
        msgs.append(Msg("info", "Mật độ là số tạm của preset; nhập mật độ đo trên miếng thử đã giặt để kích thước đúng."))
    msgs.append(Msg("info", "Quy tắc giảm kim (số kim mỗi lần, gập nách, cổ giữa, nhịp hàng) là mặc định tạm, chờ xưởng xác nhận."))
    for p in pieces:
        msgs += machine_checks(p, max_needles)
    return {"pieces": pieces, "messages": msgs}


# ------------------------------------------------------------------ nhảy size

# Gia số tạm mỗi bước size (cm, khổ phẳng). Chờ bảng size thật của xưởng/khách.
DEFAULT_GRADE_STEP = {
    "chest_width": 2.5, "body_length": 2.0, "hem_height": 0.0, "armhole_depth": 1.0, "shoulder_width": 1.2,
    "neck_width": 0.6, "neck_depth_front": 0.4, "neck_depth_back": 0.0, "shoulder_slope": 0.0,
    "cuff_width": 0.5, "cuff_height": 0.0, "upper_arm_width": 1.0, "sleeve_length": 1.5, "cap_height": 0.8, "cap_top_width": 0.5,
}
DEFAULT_SIZES = ["S", "M", "L", "XL"]
MEASURE_FIELDS = tuple(f.name for f in fields(Measurements))


def grade(base: Measurements, base_size: str, sizes: list[str], step: dict[str, float] | None = None,
          overrides: dict[str, dict[str, float]] | None = None) -> dict[str, Measurements]:
    """Nhảy size: size i = size gốc + (i − vị trí size gốc) × gia số. `overrides[size]` ghi đè số đo cụ thể
    (khi xưởng có bảng size thật). Trả về {tên size: Measurements} theo thứ tự `sizes`."""
    if base_size not in sizes:
        raise ValueError("Size gốc phải nằm trong danh sách size")
    if len(set(sizes)) != len(sizes):
        raise ValueError("Tên size bị trùng")
    st = dict(DEFAULT_GRADE_STEP)
    st.update(step or {})
    bad = [k for k in list(st) + [k for o in (overrides or {}).values() for k in o] if k not in MEASURE_FIELDS]
    if bad:
        raise ValueError(f"Không có số đo '{bad[0]}'")
    ib = sizes.index(base_size)
    out: dict[str, Measurements] = {}
    for i, s in enumerate(sizes):
        vals = {f: round(getattr(base, f) + (i - ib) * st.get(f, 0.0), 2) for f in MEASURE_FIELDS}
        vals.update((overrides or {}).get(s, {}))
        out[s] = Measurements(**vals)
    return out


def plan_grading(base: Measurements, base_size: str, sizes: list[str], d: Density, rules: Rules | None = None,
                 step: dict[str, float] | None = None, overrides: dict[str, dict[str, float]] | None = None,
                 max_needles: int | None = None) -> dict:
    """Kế hoạch cho mọi size + bảng so sánh với size gốc (chênh kim/hàng từng mảnh)."""
    table = grade(base, base_size, sizes, step, overrides)
    results: dict[str, dict] = {}
    for s, m in table.items():
        results[s] = plan_garment(m, d, rules, max_needles)
    ref = {p.piece: p for p in results[base_size]["pieces"]}
    rows = []
    for s in sizes:
        for p in results[s]["pieces"]:
            r = ref[p.piece]
            rows.append({
                "size": s, "piece": p.piece, "label": p.label, "cast_on": p.cast_on, "total_rows": p.total_rows,
                "d_cast_on": p.cast_on - r.cast_on, "d_rows": p.total_rows - r.total_rows,
            })
    return {"base_size": base_size, "sizes": sizes, "measurements": table, "plans": results, "compare": rows}


def render_text(plan: Plan) -> str:
    """Bảng thông số dạng chữ (dán vào phiếu/ghi chú)."""
    lines = [f"{plan.label}: {plan.cast_on} kim bắt đầu, {plan.total_rows} hàng, rộng nhất {plan.widest} kim"
             f" (mật độ {plan.density.wales:g} kim × {plan.density.courses:g} hàng / 10 cm"
             + (", số tạm)" if plan.density.provisional else ")")]
    for s in plan.sections:
        head = f"  Hàng {s['row_from']}–{s['row_to']} {s['name']}: {s['needles_from']} → {s['needles_to']} kim"
        lines.append(head)
        for st in s["steps"]:
            lines.append("    - " + st["text"])
    return "\n".join(lines)


__all__ = [
    "DEFAULT_GRADE_STEP",
    "DEFAULT_SIZES",
    "Density",
    "Measurements",
    "Msg",
    "Plan",
    "Rules",
    "density_from_swatch",
    "grade",
    "plan_body",
    "plan_garment",
    "plan_grading",
    "plan_sleeve",
    "render_text",
    "schedule",
]
