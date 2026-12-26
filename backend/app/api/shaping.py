"""API tính dáng và nhảy size (spec 2.22). Không lưu gì: nhận số đo + mật độ + quy tắc, trả kế hoạch."""

from __future__ import annotations

from dataclasses import asdict, replace
from typing import Literal

from engine import shaping as sh
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import load_machines

router = APIRouter(prefix="/api/shaping", tags=["shaping"])

MAX_SIZES = 12
MAX_PIECES = 60  # một bộ 7 mảnh × 4 size, còn dư
MAX_CELLS = 2000  # số kim hoặc số hàng tối đa của một mảnh


class DensityIn(BaseModel):
    wales: float = Field(gt=0, le=200, description="Kim / 10 cm")
    courses: float = Field(gt=0, le=300, description="Hàng / 10 cm")


class PlanIn(BaseModel):
    preset_id: str = "7G"
    density: DensityIn | None = Field(default=None, description="Mật độ đo trên miếng thử; bỏ trống = số tạm của preset")
    measurements: dict[str, float] = {}
    rules: dict[str, float | int | bool | str] = {}


class GradeIn(PlanIn):
    base_size: str = "M"
    sizes: list[str] = Field(default_factory=lambda: list(sh.DEFAULT_SIZES), max_length=MAX_SIZES)
    step: dict[str, float] = {}
    overrides: dict[str, dict[str, float]] = {}


class SeamIn(BaseModel):
    """Chừa đường may, cm mỗi cạnh; `w`, `l`: bù ngang, bù dọc theo %."""

    side: float = 0.5
    armhole: float = 0.5
    shoulder: float = 0.5
    neck: float = 0.5
    w: float = 0
    l: float = 0  # noqa: E741


class PieceIn(PlanIn):
    """Một mảnh cần tính. `front`/`back`/`sleeve` dùng `measurements`; `band` (bo, nẹp, khăn) dùng `width_cm`, `height_cm`."""

    id: str = Field(min_length=1, max_length=40)
    kind: Literal["front", "back", "sleeve", "band"]
    neck: Literal["round", "u", "v"] = "round"
    half: bool = Field(default=False, description="Thân trước mở giữa: chỉ lấy một bên")
    width_cm: float = Field(default=0, ge=0, le=200)
    height_cm: float = Field(default=0, ge=0, le=200)
    with_profile: bool = True
    seam: SeamIn | None = Field(default=None, description="Bỏ trống = không chừa đường may (mẫu lưu trước 25/12/2026)")
    turn_cm: float = Field(default=0, ge=0, le=6, description="Không bo: phần gấu hoặc cửa tay dệt thêm để gập vào trong; chỉ dùng khi cao bo bằng 0")
    folded: bool = Field(default=False, description="Bo gập đôi: cả hai cạnh dài nằm trong đường may")
    upright: bool = Field(default=False, description="Dải dệt đứng (nẹp): dài theo hàng dệt, ráp ở cạnh dọc")
    around: list[PieceIn] | None = Field(default=None, min_length=2, max_length=2, description="Bo cổ: thân trước, thân sau; chiều dài tính theo vòng cổ, bỏ qua width_cm")


class PiecesIn(BaseModel):
    items: list[PieceIn] = Field(min_length=1, max_length=MAX_PIECES)


class SwatchIn(BaseModel):
    stitches: float
    rows: float
    width_cm: float
    height_cm: float


def default_rules(preset_id: str) -> sh.Rules:
    """12G gập từng nấc như 12 mẫu .DAT đã dệt đạt của xưởng; cỡ khác giảm dần (số tạm)."""
    return sh.Rules(style="block" if preset_id == "12G" else "gradual")


def _setup(body: PlanIn):
    preset = load_machines().get(body.preset_id)
    if preset is None:
        raise HTTPException(404, f"Không có preset '{body.preset_id}'")
    if body.density:
        d = sh.Density(body.density.wales, body.density.courses, provisional=False)
    else:
        p = preset.density_per_10cm
        d = sh.Density(p.wales, p.courses, provisional=p.pending_workshop)
    try:
        m = sh.Measurements(**{**asdict(sh.Measurements()), **body.measurements})
        r = sh.Rules(**{**asdict(default_rules(body.preset_id)), **body.rules})
    except (TypeError, ValueError) as e:
        raise HTTPException(422, str(e)) from e
    return preset, d, m, r


def _garment_out(g: dict, with_profile: bool = True) -> dict:
    return {"pieces": [p.as_dict(with_profile) for p in g["pieces"]], "messages": [m.as_dict() for m in g["messages"]],
            "text": "\n\n".join(sh.render_text(p) for p in g["pieces"])}


@router.get("/defaults")
def defaults(preset_id: str = "7G") -> dict:
    preset = load_machines().get(preset_id)
    if preset is None:
        raise HTTPException(404, f"Không có preset '{preset_id}'")
    d = preset.density_per_10cm
    return {
        "measurements": asdict(sh.Measurements()), "rules": asdict(default_rules(preset_id)), "grade_step": sh.DEFAULT_GRADE_STEP,
        "sizes": sh.DEFAULT_SIZES, "base_size": "M",
        "density": {"wales": d.wales, "courses": d.courses, "provisional": d.pending_workshop},
        "max_needles": preset.max_pattern_needles, "provisional": True,
    }


@router.post("/density")
def density(body: SwatchIn) -> dict:
    try:
        d = sh.density_from_swatch(body.stitches, body.rows, body.width_cm, body.height_cm)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return {"wales": d.wales, "courses": d.courses}


@router.post("/plan")
def plan(body: PlanIn) -> dict:
    preset, d, m, r = _setup(body)
    try:
        return _garment_out(sh.plan_garment(m, d, r, preset.max_pattern_needles))
    except ValueError as e:
        raise HTTPException(422, str(e)) from e


def _fit_collar(it: PieceIn) -> PieceIn:
    """Bo cổ đi theo hai thân: thay chiều dài bằng số tính từ vòng cổ thật."""
    if it.kind != "band" or not it.around:
        return it
    front, back = (_one_piece(p)[1] for p in it.around)
    return it.model_copy(update={"width_cm": sh.collar_cm(front, back)})


def _one_piece(it: PieceIn) -> tuple[sh.Plan, sh.Plan, sh.Measurements, sh.Rules, int | None]:
    """(mảnh đem dệt, mảnh sau khi may, số đo, quy tắc, số kim của máy). Không chừa đường may thì hai mảnh là một."""
    preset, d, m, r = _setup(it)
    s = it.seam
    raw = m
    if it.kind != "band":  # không có bo liền: mép dưới là cạnh ráp bo rời nên cũng chừa, hoặc gập vào trong; tính luôn vào chiều dài
        low = it.turn_cm or (s.neck if s else 0)
        if m.hem_height == 0:
            m = replace(m, body_length=m.body_length + low)
        if m.cuff_height == 0:
            m = replace(m, sleeve_length=m.sleeve_length + low)
    seam = sh.Seam(s.side, s.armhole, s.shoulder, s.neck, s.w, s.l) if s else None
    if seam:
        d = seam.adjust(d)
    size = (it.width_cm, it.height_cm) if it.kind == "band" else (
        max(m.chest_width, 2 * m.upper_arm_width, 2 * m.cuff_width), max(m.body_length, m.sleeve_length + m.cap_height))
    if max(d.needles(size[0]), d.rows(size[1])) > MAX_CELLS:
        raise ValueError(f"Mảnh vượt {MAX_CELLS} kim hoặc hàng: kiểm lại số đo")
    if it.kind == "band":
        p = sh.plan_band(it.width_cm, it.height_cm, d)
    elif it.kind == "sleeve":
        p = sh.plan_sleeve(m, d, r)
    else:
        p = sh.plan_body(m, d, r, it.kind == "front", it.neck if it.kind == "front" else "round")
    knit = p
    if seam:
        knit = sh.add_band_seam(p, seam, it.folded, it.upright) if it.kind == "band" else sh.add_seam(p, seam)
    if it.kind != "band":
        a, b = (raw.sleeve_length, m.sleeve_length) if it.kind == "sleeve" else (raw.body_length, m.body_length)
        knit = sh.mark_bottom(knit, d.rows(b) - d.rows(a), turned=it.turn_cm > 0)
    if it.half and it.kind in ("front", "back"):
        p, knit = sh.half_body(p), sh.half_body(knit)
    return knit, p, m, r, preset.max_pattern_needles


@router.post("/pieces")
def pieces(body: PiecesIn) -> dict:
    """Tính từng mảnh của một bộ. Mảnh nào sai số đo thì trả `error` riêng, không làm hỏng các mảnh khác.

    Đủ thân trước (nguyên) và tay cùng cỡ kim thì so đường ráp tay; đủ hai thân thì so vai, sườn, nách và trả thêm dài vòng cổ."""
    out: dict[str, dict] = {}
    done: dict[str, tuple] = {}
    bodies: dict[str, dict[str, sh.Measurements]] = {}  # hai thân theo size: phần sau dấu chấm của id
    for it in body.items:
        try:
            it = _fit_collar(it)
            p, sewn, m, r, max_needles = _one_piece(it)
        except HTTPException as e:
            if e.status_code == 404:
                raise
            out[it.id] = {"error": e.detail}
            continue
        except ValueError as e:
            out[it.id] = {"error": str(e)}
            continue
        p.messages += sh.machine_checks(p, max_needles)
        done.setdefault(it.kind, (sewn, m, r, it))
        if it.kind in ("front", "back"):
            bodies.setdefault(it.id.partition(".")[2], {}).setdefault(it.kind, m)
        out[it.id] = p.as_dict(it.with_profile) | {"text": sh.render_text(p)} | ({"width_cm": it.width_cm} if it.around else {})
    checks: list[sh.Msg] = []
    neck = None
    if "front" in done and "sleeve" in done and done["front"][3].preset_id == done["sleeve"][3].preset_id:
        front, m = done["front"][:2]
        sleeve, ms, r, _ = done["sleeve"]
        checks += sh.seam_messages(front, sleeve, ms, r, m)
    if "front" in done and "back" in done and not done["front"][3].half:
        neck = sh.neck_opening_cm(done["front"][0], done["back"][0])
    # `at`: số thứ tự size của câu báo; một lỗi lặp ở nhiều size chỉ báo ở size đầu tiên gặp
    pairs = [c.as_dict() | {"at": at} for at, b in bodies.items() if len(b) == 2 for c in sh.body_messages(b["front"], b["back"])]
    first = {c["params"]["edge"]: c for c in reversed(pairs)}
    return {"pieces": out, "checks": [*(c.as_dict() for c in checks), *(c for c in pairs if first[c["params"]["edge"]] is c)], "neck_opening_cm": neck}


@router.post("/grade")
def grade(body: GradeIn) -> dict:
    preset, d, m, r = _setup(body)
    try:
        res = sh.plan_grading(m, body.base_size, body.sizes, d, r, body.step, body.overrides, preset.max_pattern_needles)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    return {
        "base_size": res["base_size"], "sizes": res["sizes"], "compare": res["compare"],
        "measurements": {s: asdict(v) for s, v in res["measurements"].items()},
        "plans": {s: _garment_out(g, with_profile=False) for s, g in res["plans"].items()},
    }
