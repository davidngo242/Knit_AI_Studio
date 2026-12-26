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
- Hai kiểu tạo dáng (`Rules.style`): "gradual" giảm dần từng kim; "block" gập từng nấc lớn, vai ngang, cổ cắt
  may sau khi dệt. Kiểu "block" chép theo 12 .DAT 12G đã dệt đạt của xưởng (docs/ky-thuat/03, mục 2.3b).
- Tay là một mảnh khép ống: bắp tay và cửa tay đo phẳng (nửa vòng) nên khổ mảnh gấp đôi số đo.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field, fields, replace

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


STYLES = ("gradual", "block")
NECKS = ("round", "u", "v")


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
    style: str = "gradual"  # "gradual" | "block" (theo .DAT 12G xưởng)
    block_armhole_steps: int = 2  # block: số nấc gập ở nách mỗi bên
    block_armhole_rows: int = 26  # block: số hàng giữa hai nấc nách
    block_cap_needles: int = 8  # block: kim gập mỗi nấc ở mũ tay

    def __post_init__(self) -> None:
        if self.style not in STYLES:
            raise ValueError("Kiểu tạo dáng phải là gradual hoặc block")
        for n in ("armhole_dec_step", "neck_dec_step", "sleeve_inc_step", "cap_dec_step", "shoulder_steps",
                  "block_armhole_steps", "block_armhole_rows", "block_cap_needles"):
            if getattr(self, n) < 1:
                raise ValueError(f"{n} phải >= 1")
        if self.armhole_bindoff < 0:
            raise ValueError("armhole_bindoff phải >= 0")
        for n in ("armhole_shaping_ratio", "neck_center_ratio", "neck_shaping_ratio", "sleeve_inc_ratio"):
            if not 0 <= getattr(self, n) <= 1:
                raise ValueError(f"{n} phải nằm trong 0..1")


ZERO_OK = ("shoulder_slope", "hem_height", "cuff_height")  # cao bo bằng 0: bo dệt rời, mảnh bắt đầu thẳng từ thân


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
    cuff_width: float = 9.0  # rộng bo tay (phẳng, nửa vòng)
    cuff_height: float = 6.0
    upper_arm_width: float = 18.0  # rộng bắp tay (phẳng, nửa vòng)
    sleeve_length: float = 44.0  # từ bo tay tới đầu nách tay (gồm bo)
    cap_height: float = 10.0  # cao mũ tay (để ráp khớp nách 22 cm)
    cap_top_width: float = 9.0  # rộng đỉnh mũ tay trên mảnh đã mở phẳng

    def __post_init__(self) -> None:
        for f in fields(self):
            v = getattr(self, f.name)
            if not isinstance(v, (int, float)) or v != v or v < 0 or (v == 0 and f.name not in ZERO_OK):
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
        if m.cap_top_width > 2 * m.upper_arm_width:
            out.append(Msg("error", "Đỉnh mũ tay ({a} cm) rộng hơn khổ mảnh tay ({b} cm).", a=m.cap_top_width, b=2 * m.upper_arm_width))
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
    "block": "Gập {amount} kim mỗi nấc, cách {every} hàng × {times} nấc",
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


MAX_AUTO_STEP = 6  # tự tăng số kim mỗi lần tới mức này khi không đủ hàng


def fit_schedule(total: int, rows: int, step: int, even: bool = True) -> dict:
    """Như schedule(), nhưng khi không đủ hàng thì tự tăng số kim mỗi lần (tối đa MAX_AUTO_STEP)."""
    sch = schedule(total, rows, step, even)
    for k in range(step + 1, MAX_AUTO_STEP + 1):
        if not sch["overflow"]:
            break
        sch = schedule(total, rows, k, even)
    return sch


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
    hem_rows: int = 0
    # đường cổ theo hàng [hàng, kim trái, kim phải]; kiểu block không cắt cổ trên máy nên chỉ là đường dẫn
    neck_line: list[list[int]] = field(default_factory=list)
    # hình mảnh sau khi may (add_seam): phần chừa mỗi cạnh đã bỏ đi, để xếp hoa văn và mặc thử; None = không chừa
    finished: dict | None = None

    def as_dict(self, with_profile: bool = True) -> dict:
        d = {
            "piece": self.piece, "label": self.label, "cast_on": self.cast_on, "total_rows": self.total_rows,
            "widest": self.widest, "stitches_total": self.stitches_total, "final_needles": self.final_needles,
            "hem_rows": self.hem_rows, "neck_line": self.neck_line,
            "sections": self.sections, "messages": [m.as_dict() for m in self.messages],
            "density": {"wales": self.density.wales, "courses": self.density.courses, "provisional": self.density.provisional},
        }
        if self.finished:
            d["finished"] = self.finished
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


U_NECK_RATIO = 0.35  # cổ U: phần độ sâu dành cho giảm, trên đó dệt thẳng (số tạm)
MIN_NEEDLES, MIN_ROWS = 8, 6  # lưới nhỏ nhất, khớp gridSize() ở frontend


def _blocks(total: int, n: int, every: int, rows: int) -> dict:
    """Chia `total` kim mỗi bên thành `n` nấc gập đều nhau, cách nhau `every` hàng (cùng dạng với schedule())."""
    amounts = [total // n + (1 if i < total % n else 0) for i in range(n)]
    steps: list[dict] = []
    for a in amounts:
        if steps and steps[-1]["amount"] == a:
            steps[-1]["times"] += 1
        else:
            steps.append({"amount": a, "every": every, "times": 1})
    return {"offsets": [(i * every, a) for i, a in enumerate(amounts)], "steps": steps, "rows_used": rows, "overflow": False}


def _section(name: str, r0: int, r1: int, n0: int, n1: int, steps: list[dict]) -> dict:
    return {"name": name, "row_from": r0 + 1, "row_to": r1, "rows": max(0, r1 - r0), "needles_from": n0, "needles_to": n1, "steps": steps}


def _steps_from(sch: dict, kind: str, side: str = SIDE_EACH) -> list[dict]:
    return [_step(kind, s["amount"], s["every"], s["times"], side) for s in sch["steps"]]


def plan_body(m: Measurements, d: Density, rules: Rules, front: bool = True, neck: str = "round") -> Plan:
    """Thân trước (front=True, cổ sâu) hoặc thân sau: bo gấu → thân thẳng → nách → cổ → vai.

    `neck`: "round" gập giữa rồi giảm; "u" gập giữa, giảm nhanh rồi dệt thẳng; "v" giảm đều từ một điểm."""
    if neck not in NECKS:
        raise ValueError("Kiểu cổ phải là round, u hoặc v")
    block = rules.style == "block"
    msgs = list(m.check())
    ev = rules.force_even_needles
    W = _even(d.needles(m.chest_width), ev)
    Sw = _even(d.needles(m.shoulder_width), ev)
    Nw = _even(d.needles(m.neck_width), ev)
    total = d.rows(m.body_length)
    hem = d.rows(m.hem_height)
    A = d.rows(m.armhole_depth)
    S = 0 if block else d.rows(m.shoulder_slope)
    N = d.rows(m.neck_depth_front if front else m.neck_depth_back)
    if hem + A >= total:
        raise ValueError("Cao bo gấu + cao nách không nhỏ hơn dài áo")
    if N > total:
        raise ValueError("Sâu cổ lớn hơn dài áo")
    a0 = total - A  # hàng đầu tiên của nách
    straight = a0 - hem

    L = [0] * total
    R = [W] * total
    sections = [_section("Bo gấu", 0, hem, W, W, [])] if hem else []
    if straight > 0:
        sections.append(_section("Thân thẳng", hem, a0, W, W, []))

    # nách
    T = (W - Sw) // 2
    asteps: list[dict] = []
    if block and T > 0:
        n = min(rules.block_armhole_steps, T)
        sch = _blocks(T, n, rules.block_armhole_rows, n * rules.block_armhole_rows)
        b, shape_rows, base = 0, sch["rows_used"], a0
        if (n - 1) * rules.block_armhole_rows >= A:
            raise ValueError("Cao nách không đủ hàng cho số nấc gập")
    else:
        b = min(rules.armhole_bindoff, max(0, T))
        if b > 0:
            asteps.append(_step("bindoff", b))
        shape_rows = max(0, round(rules.armhole_shaping_ratio * (A - S)))
        sch = fit_schedule(max(0, T - b), shape_rows, rules.armhole_dec_step, rules.even_rows)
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
    asteps += _steps_from(sch, "block" if block else "dec")
    sections.append(_section("Nách", a0, total, W, Sw, asteps))

    # cổ + vai
    c = min(Nw, max(2, _even(round(Nw * rules.neck_center_ratio), ev))) if Nw >= 2 and neck != "v" else 0
    n0 = total - N
    mid = W // 2
    td = (Nw - c) // 2
    nsteps: list[dict] = []
    if c > 0:
        nsteps.append(_step("bindoff", c, side=SIDE_CENTER))
    ratio = {"round": rules.neck_shaping_ratio, "u": U_NECK_RATIO, "v": 1.0}[neck]
    nrows = max(0, round(ratio * N) - 2)
    nsch = fit_schedule(td, nrows, rules.neck_dec_step, rules.even_rows)
    nbase = n0 + (2 if rules.even_rows else 1)
    if nsch["overflow"] and nbase + nsch["offsets"][-1][0] >= total:  # tới hàng cuối vẫn chưa đủ rộng cổ
        msgs.append(Msg("warn", "Cổ: không đủ hàng để giảm {n} kim mỗi bên; thêm độ sâu cổ hoặc tăng số kim mỗi lần.", n=td))
    hole: list[tuple[int, int] | None] = [None] * total
    if N > 0 and Nw > 0:
        for r in range(n0, total):
            g = c // 2 + sum(a for off, a in nsch["offsets"] if r >= nbase + off)
            hole[r] = (mid - g, mid + g)
    nsteps += _steps_from(nsch, "dec")
    neck_line = [[r, *h] for r, h in enumerate(hole) if h and h[1] > h[0]]
    if block:
        msgs.append(Msg("info", "Cổ không tạo dáng trên máy: dệt liền tới vai, cắt theo đường cổ khi may (như các mẫu 12G của xưởng)."))
        hole = [None] * total
    elif N > 0:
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
            segs = [[L[r], h[0]], [h[1], R[r]]] if h[1] > h[0] else [[L[r], R[r]]]
        profile.append([s for s in segs if s[1] > s[0]])
    width = [sum(b_ - a_ for a_, b_ in segs) for segs in profile]
    if W > 0 and sh <= 0:
        msgs.append(Msg("warn", "Rộng cổ gần bằng rộng vai: không còn kim cho vai."))
    return Plan(
        piece="body_front" if front else "body_back", label="Thân trước" if front else "Thân sau", cast_on=W, total_rows=total,
        widest=W, stitches_total=sum(width), sections=sections, profile=profile, messages=msgs, density=d,
        final_needles=max(0, final) if not block else Sw, hem_rows=hem, neck_line=neck_line,
    )


def half_body(p: Plan) -> Plan:
    """Thân trước mở giữa (cardigan): lấy nửa trái của thân trước, mép phải là mép cài nút."""
    mid = p.widest // 2
    profile = [[[a, min(b, mid)] for a, b in segs if a < mid] for segs in p.profile]
    steps_one_side = {SIDE_EACH: "một bên", SIDE_CENTER: "ở mép cổ"}

    def cut(sec: dict) -> dict:
        shoulder = sec["name"].startswith("Vai")
        steps = []
        for st in sec["steps"]:
            amount = st["amount"] // 2 if st["side"] == SIDE_CENTER else st["amount"]
            side = steps_one_side.get(st["side"], st["side"])
            steps.append(dict(st, amount=amount, side=side,
                              text=st["msg"].format(amount=amount, every=st["every"], times=st["times"]) + " " + side))
        k = 1 if shoulder else 2
        return dict(sec, name="Vai" if shoulder else sec["name"], steps=steps,
                    needles_from=sec["needles_from"] // k, needles_to=sec["needles_to"] // k)

    fin = p.finished
    if fin:
        w = fin["w"] // 2
        fin = dict(fin, w=w, span=[[a, min(b, w)] for a, b in fin["span"]])
    return replace(p, finished=fin, label="Thân trước (mỗi bên)", cast_on=mid, widest=mid, profile=profile,
                   stitches_total=sum(b - a for segs in profile for a, b in segs),
                   sections=[cut(s) for s in p.sections], neck_line=[[r, a, mid] for r, a, _ in p.neck_line])


def plan_band(width_cm: float, height_cm: float, d: Density, label: str = "Bo", even: bool = True) -> Plan:
    """Mảnh chữ nhật: bo cổ, bo tay, bo gấu, nẹp, khăn."""
    W, H = _even(d.needles(width_cm), even), d.rows(height_cm)
    if W < MIN_NEEDLES or H < MIN_ROWS:
        raise ValueError("Mảnh quá nhỏ so với mật độ: tăng rộng hoặc cao")
    return Plan(piece="band", label=label, cast_on=W, total_rows=H, widest=W, stitches_total=W * H,
                sections=[_section("Dệt thẳng", 0, H, W, W, [])], profile=[[[0, W]] for _ in range(H)],
                messages=[], density=d, final_needles=W)


def plan_sleeve(m: Measurements, d: Density, rules: Rules) -> Plan:
    """Tay: bo tay → tăng kim tới bắp tay → thẳng → mũ tay (gập nách rồi giảm) → gập hết đỉnh."""
    msgs = list(m.check())
    ev = rules.force_even_needles
    C = _even(d.needles(2 * m.cuff_width), ev)
    U = _even(d.needles(2 * m.upper_arm_width), ev)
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
    sch = fit_schedule(abs(inc_total), inc_rows, rules.sleeve_inc_step, rules.even_rows)
    if sch["overflow"]:
        msgs.append(Msg("warn", "Tay: không đủ hàng để đổi {n} kim mỗi bên; tăng dài tay hoặc số kim mỗi lần.", n=abs(inc_total)))
    ibase = cuff + (2 if rules.even_rows else 1)
    half = [0] * total  # nửa bề rộng ngoài mỗi bên tại hàng r (kim)
    for r in range(length):
        grown = sum(a for off, a in sch["offsets"] if r >= ibase + off)
        half[r] = C // 2 + (grown if kind == "inc" else -grown)
    # mũ tay
    T = (U - Tw) // 2
    if rules.style == "block" and T > 0:
        n = math.ceil(T / rules.block_cap_needles)
        every = max(2, cap // n // 2 * 2)
        b, csch = 0, _blocks(T, n, every, n * every)
        csch["overflow"] = n * every > cap
    else:
        b = min(rules.armhole_bindoff, max(0, T))
        csch = fit_schedule(max(0, T - b), max(0, cap - 2 - 2), rules.cap_dec_step, rules.even_rows)
    if csch["overflow"]:
        msgs.append(Msg("warn", "Mũ tay: không đủ hàng để giảm {n} kim mỗi bên; tăng cao mũ tay hoặc số kim mỗi lần.", n=T - b))
    cbase = length if rules.style == "block" else length + (2 if rules.even_rows else 1)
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
        *([_section("Bo tay", 0, cuff, C, C, [])] if cuff else []),
        _section("Thân tay (tăng)" if kind == "inc" else "Thân tay (giảm)", cuff, length, C, 2 * u_half, esteps),
    ]
    cs = ([_step("bindoff", b)] if b > 0 else []) + _steps_from(csch, "block" if rules.style == "block" else "dec")
    if top > 0:
        cs.append(_step("bindoff_all", top, side="đỉnh mũ"))
    sections.append(_section("Mũ tay", length, total, 2 * u_half, top, cs))
    if T < 0:
        msgs.append(Msg("error", "Đỉnh mũ tay rộng hơn bắp tay."))
    return Plan(
        piece="sleeve", label="Tay", cast_on=C, total_rows=total, widest=widest, stitches_total=sum(width),
        sections=sections, profile=profile, messages=msgs, density=d, final_needles=top, hem_rows=cuff,
    )


# ----------------------------------------------------------- chừa đường may

SEAM_MAX_CM = 3.0
ADJUST_LIMIT = (-20.0, 30.0)


@dataclass(frozen=True)
class Seam:
    """Phần vải nằm trong đường may (cm mỗi cạnh) và phần bù % khi dệt.

    0,5 cm ở cổ, vai, nách theo Help KnitPaint (Size Input › Execute Seam Allowance); sườn không có trong Help nên tạm lấy bằng.
    Số tạm, chờ xưởng. `width_pct`, `length_pct`: dệt to hơn (+) hay nhỏ hơn (-) số đo, như ADJUST % của KnitPaint."""

    side: float = 0.5  # sườn thân, bụng tay
    armhole: float = 0.5  # nách, mũ tay
    shoulder: float = 0.5
    neck: float = 0.5
    width_pct: float = 0.0
    length_pct: float = 0.0

    def __post_init__(self) -> None:
        for n in ("side", "armhole", "shoulder", "neck"):
            if not 0 <= getattr(self, n) <= SEAM_MAX_CM:
                raise ValueError(f"Chừa đường may phải từ 0 tới {SEAM_MAX_CM:g} cm")
        lo, hi = ADJUST_LIMIT
        for n in ("width_pct", "length_pct"):
            if not lo <= getattr(self, n) <= hi:
                raise ValueError(f"Phần bù phải từ {lo:g} tới {hi:g}%")

    def adjust(self, d: Density) -> Density:
        """Mật độ đã bù: mỗi cm số đo dệt thêm hay bớt bấy nhiêu %."""
        if not (self.width_pct or self.length_pct):
            return d
        return replace(d, wales=d.wales * (1 + self.width_pct / 100), courses=d.courses * (1 + self.length_pct / 100))


def _allow(cm: float, per10: float) -> int:
    """Số kim hoặc hàng của phần chừa; có chừa thì ít nhất một."""
    return max(1, round(cm * per10 / 10)) if cm > 0 else 0


def _rest_steps(widths: list[int], kind: str) -> list[dict]:
    """Đọc lại các lần giảm mỗi bên từ bề rộng từng hàng (hàng đầu là trước lần giảm đầu)."""
    at = [(i, (a - b) // 2) for i, (a, b) in enumerate(zip(widths, widths[1:]), 1) if b < a]
    out: list[dict] = []
    for i, (r, amount) in enumerate(at):
        every = at[i + 1][0] - r if i + 1 < len(at) else (r - at[i - 1][0] if i else 0)
        if out and out[-1]["amount"] == amount and out[-1]["every"] == every:
            out[-1]["times"] += 1
        else:
            out.append({"amount": amount, "every": every, "times": 1})
    return [_step(kind, s["amount"], s["every"], s["times"]) for s in out]


def _final_all(sec: dict, extra: int) -> dict:
    """Lần gập hết cuối cùng của vai hoặc đỉnh mũ tay ôm thêm phần chừa."""
    steps = [_step("bindoff_all", s["amount"] + extra, side=s["side"]) if s["kind"] == "bindoff_all" else s for s in sec["steps"]]
    return dict(sec, steps=steps)


def add_seam(p: Plan, seam: Seam) -> Plan:
    """Mảnh thân hoặc tay cộng phần chừa đường may. Gấu không chừa. Hình sau khi may vẫn đúng bằng `p`.

    Cạnh dọc rộng thêm kim, cạnh ngang (đầu nách, đỉnh vai, đáy cổ) cao thêm hàng, nên phần trên nách dời lên."""
    d = p.density
    sleeve = p.piece == "sleeve"
    n, na, nk = (_allow(x, d.wales) for x in (seam.side, seam.armhole, seam.neck))
    ka, ks, kk = (_allow(x, d.courses) for x in (seam.armhole, seam.shoulder, seam.neck))
    if sleeve:
        ks, nk, kk = ka, 0, 0
    if not (n or na or nk or ka or ks or kk):
        return p
    if not all(p.profile):  # có hàng không còn kim nào: không có cạnh để chừa
        raise ValueError("Số đo không khớp nhau, có hàng hết kim: kiểm lại rộng ngực, vai, cổ, bắp tay")
    H = p.total_rows
    names = [s["name"] for s in p.sections]
    curve = next(s for s in p.sections if s["name"] in ("Nách", "Mũ tay"))
    a0 = curve["row_from"] - 1
    slope = next((s["rows"] for s in p.sections if s["name"].startswith("Vai")), 0)
    outer = [[segs[0][0], segs[-1][1]] for segs in p.profile]
    has_hole = "Cổ" in names
    W = p.widest + 2 * n
    n0 = p.neck_line[0][0] if p.neck_line else H
    profile: list[list[list[int]]] = []
    for r in range(H + ks):
        if r < a0 + ka:
            (a, b), k = outer[min(r, a0 - 1)], n
        elif r < H - slope + ks:
            (a, b), k = outer[min(r - ka, H - slope - 1)], na
        else:
            (a, b), k = outer[r - ks], na
        a, b = max(0, a + n - k), min(W, b + n + k)
        segs = [[a, b]]
        if has_hole and r - kk >= n0:
            _, x, y = p.neck_line[min(r - kk - n0, len(p.neck_line) - 1)]
            x, y = x + n + nk, y + n - nk
            if y > x:
                segs = [s for s in ([a, x], [y, b]) if s[1] > s[0]]
        profile.append(segs)
    total = len(profile)
    width = [sum(b - a for a, b in segs) for segs in profile]
    span = [segs[-1][1] - segs[0][0] for segs in profile]

    sections: list[dict] = []
    for s in p.sections:
        if s is curve:
            steps = s["steps"] if n == na else _rest_steps(span[a0 + ka - 1:H - slope + ks], s["steps"][0]["kind"] if s["steps"] else "dec")
            if n != na and sleeve:
                steps = steps + [x for x in s["steps"] if x["kind"] == "bindoff_all"]
            s = dict(s, row_from=a0 + ka + 1, row_to=total, rows=total - a0 - ka, steps=steps,
                     needles_from=s["needles_from"] + 2 * n, needles_to=s["needles_to"] + 2 * na)
            if sleeve:
                s = _final_all(s, 2 * na)
        elif s["name"] == "Cổ":
            gaps = [(segs[1][0] - segs[0][1]) if len(segs) > 1 else 0 for segs in profile]
            first = next((r for r, g in enumerate(gaps) if g), total)
            steps = _rest_steps([-g for g in gaps[first:]], "dec")
            if first < total:
                steps = [_step("bindoff", gaps[first], side=SIDE_CENTER), *steps]
            s = dict(s, row_from=first + 1, row_to=total, rows=total - first, steps=steps,
                     needles_from=s["needles_from"] + 2 * na, needles_to=s["needles_to"] + 2 * na)
        elif s["name"].startswith("Vai"):
            grow = na + nk
            s = _final_all(dict(s, row_from=s["row_from"] + ks, row_to=total, needles_from=s["needles_from"] + grow), grow)
        else:  # bo, thân thẳng, thân tay
            end = s["row_to"] + (ka if s["row_to"] == a0 and s["name"] not in ("Bo gấu", "Bo tay") else 0)
            s = dict(s, row_to=end, rows=end - s["row_from"] + 1, needles_from=s["needles_from"] + 2 * n, needles_to=s["needles_to"] + 2 * n)
        sections.append(s)
    note = Msg("info", "Đã chừa đường may (số tạm, chờ xưởng): cạnh dọc {n} kim, cạnh ngang {k} hàng.", n=max(n, na), k=max(ka, ks))
    line = [[r, a + n, b + n] for r, a, b in p.neck_line]
    if line:  # các hàng chừa ở vai: miệng cổ kéo thẳng lên mép trên
        line += [[r, *line[-1][1:]] for r in range(line[-1][0] + 1, total)]
    return replace(
        p, cast_on=p.cast_on + 2 * n, total_rows=total, widest=W, stitches_total=sum(width), sections=sections, profile=profile,
        messages=[*p.messages, note], final_needles=p.final_needles + (2 * na if sleeve or not slope else na + nk),
        neck_line=line,
        finished={"dx": n, "top": ks, "w": p.widest, "h": H, "span": outer},
    )


def mark_bottom(p: Plan, rows: int, turned: bool = False) -> Plan:
    """Ghi số hàng đầu nằm trong đường ráp bo rời hoặc phần gấu gập vào trong (`turned`). Hình đem dệt không đổi."""
    if rows <= 0:
        return p
    fin = p.finished or {"dx": 0, "top": 0, "w": p.widest, "h": p.total_rows, "span": [[s[0][0], s[-1][1]] if s else [0, p.widest] for s in p.profile]}
    note = [Msg("info", "Không bo: {n} hàng đầu gập vào trong rồi may (số tạm, chờ xưởng).", n=rows)] if turned else []
    return replace(p, finished={**fin, "bottom": rows}, messages=[*p.messages, *note])


def add_band_seam(p: Plan, seam: Seam, folded: bool = False, upright: bool = False) -> Plan:
    """Bo rời, nẹp: hai đầu chừa như sườn, cạnh ráp chừa như cổ; bo gập đôi (`folded`) có cả hai cạnh dài nằm trong đường may.

    `upright`: dải dệt đứng (nẹp), chiều dài theo hàng dệt nên cạnh ráp là cạnh dọc, hai đầu là hàng đầu và hàng cuối."""
    d, times = p.density, 2 if folded else 1
    if upright:
        left, n = _allow(seam.neck, d.wales), _allow(seam.neck, d.wales) * times
        top = _allow(seam.side, d.courses)
        k = 2 * top
    else:
        left = _allow(seam.side, d.wales)
        n, top = 2 * left, _allow(seam.neck, d.courses) * times
        k = top
    if not (n or k):
        return p
    W, H = p.widest + n, p.total_rows + k
    return replace(p, cast_on=W, total_rows=H, widest=W, stitches_total=W * H, final_needles=W,
                   sections=[_section("Dệt thẳng", 0, H, W, W, [])], profile=[[[0, W]] for _ in range(H)],
                   finished={"dx": left, "top": top, "w": p.widest, "h": p.total_rows, "span": [[0, p.widest]] * p.total_rows})


SEAM_TOLERANCE_CM = 2.5  # lệch đường ráp tay và nách cho phép (số tạm)


def _edge_cm(x: list[int], d: Density) -> float:
    """Độ dài mép (cm) khi mép ở vị trí kim x[r] tại hàng r; đo theo đoạn 2 cm để bỏ bậc thang."""
    step = max(1, d.rows(2))
    idx = [*range(0, len(x) - 1, step), len(x) - 1]
    return sum(math.hypot((x[j] - x[i]) * 10 / d.wales, (j - i) * 10 / d.courses) for i, j in zip(idx, idx[1:]))


def armhole_cm(body: Plan, m: Measurements) -> float:
    """Độ dài đường nách một bên, kể cả đoạn gập ở hàng đầu nách."""
    a0 = body.total_rows - body.density.rows(m.armhole_depth)
    sloped = any(s["name"].startswith("Vai") for s in body.sections)  # thân mở giữa không có hàng hai đoạn nên không nhìn theo hình
    end = body.total_rows - (body.density.rows(m.shoulder_slope) if sloped else 0)
    return _edge_cm([0] + [segs[0][0] for segs in body.profile[a0:max(a0 + 1, end)]], body.density)


def cap_cm(sleeve: Plan, m: Measurements) -> float:
    """Độ dài nửa mũ tay: từ đầu nách tay tới giữa đỉnh."""
    L = sleeve.density.rows(m.sleeve_length)
    left = [sleeve.profile[L - 1][0][0]] + [segs[0][0] for segs in sleeve.profile[L:]]
    return _edge_cm(left, sleeve.density) + sleeve.final_needles / 2 * 10 / sleeve.density.wales


def neck_opening_cm(front: Plan, back: Plan) -> float:
    """Độ dài vòng cổ đo trên hai thân (cm), để chọn chiều dài bo cổ."""
    out = 0.0
    for p in (front, back):
        if p.neck_line:
            bottom = p.neck_line[0]
            out += (bottom[2] - bottom[1]) * 10 / p.density.wales
            out += 2 * _edge_cm([h[1] for h in p.neck_line], p.density)
    return round(out, 1)


COLLAR_EASE = 0.9  # bo cổ ngắn hơn vòng cổ 10% để ôm (số tạm); Áo 3D dùng cùng số ở lib/garment/pieces.ts


def collar_cm(front: Plan, back: Plan) -> float:
    """Dài bo cổ (cm, sau khi may) theo vòng cổ đo trên hai thân."""
    return round(neck_opening_cm(front, back) * COLLAR_EASE, 1)


BODY_TOLERANCE_CM = 0.5  # hai thân lệch nhau quá mức này thì đường ráp phải dồn hoặc kéo (số tạm)


def body_messages(front: Measurements, back: Measurements) -> list[Msg]:
    """So các cạnh ráp của thân trước với thân sau: đường vai, đường sườn, cao nách. Rộng ngực hai thân được phép khác nhau."""
    pairs = (
        ("Đường vai", (front.shoulder_width - front.neck_width) / 2, (back.shoulder_width - back.neck_width) / 2, "rộng vai, rộng cổ"),
        ("Đường sườn", front.body_length - front.armhole_depth, back.body_length - back.armhole_depth, "dài thân"),
        ("Cao nách", front.armhole_depth, back.armhole_depth, "hạ nách"),
    )
    return [Msg("warn", "{edge} thân trước {a} cm, thân sau {b} cm: ráp bị lệch. Chỉnh {what} của hai thân cho bằng nhau.",
                edge=edge, a=round(a, 1), b=round(b, 1), what=what)
            for edge, a, b, what in pairs if abs(a - b) > BODY_TOLERANCE_CM + 1e-9]


def seam_messages(body: Plan, sleeve: Plan, m: Measurements, rules: Rules, body_m: Measurements | None = None) -> list[Msg]:
    """So đường ráp mũ tay với đường nách; lệch quá ngưỡng thì gợi ý cao mũ tay. `body_m`: số đo thân nếu khác `m`."""
    a, c = armhole_cm(body, body_m or m), cap_cm(sleeve, m)
    if abs(a - c) <= SEAM_TOLERANCE_CM:
        return [Msg("info", "Đường ráp tay khớp nách: mũ tay {c} cm, nách {a} cm mỗi bên.", c=round(c, 1), a=round(a, 1))]
    best = min((abs(cap_cm(plan_sleeve(t, sleeve.density, rules), t) - a), h / 2)
               for h in range(10, 61) if (t := replace(m, cap_height=h / 2)))
    if best[0] <= SEAM_TOLERANCE_CM:
        return [Msg("warn", "Mũ tay {c} cm, nách {a} cm mỗi bên: ráp bị lệch. Nên để cao mũ tay khoảng {h} cm.", c=round(c, 1), a=round(a, 1), h=best[1])]
    return [Msg("warn", "Mũ tay {c} cm, nách {a} cm mỗi bên: ráp bị lệch. Xem lại rộng bắp tay hoặc cao nách.", c=round(c, 1), a=round(a, 1))]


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
    msgs += seam_messages(pieces[0], pieces[2], m, rules)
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
    "Seam",
    "add_band_seam",
    "add_seam",
    "armhole_cm",
    "body_messages",
    "cap_cm",
    "collar_cm",
    "density_from_swatch",
    "fit_schedule",
    "grade",
    "half_body",
    "mark_bottom",
    "neck_opening_cm",
    "plan_band",
    "plan_body",
    "plan_garment",
    "plan_grading",
    "plan_sleeve",
    "render_text",
    "schedule",
    "seam_messages",
]
