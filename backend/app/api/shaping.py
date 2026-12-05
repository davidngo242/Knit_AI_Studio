"""API tính dáng và nhảy size (spec 2.22). Không lưu gì: nhận số đo + mật độ + quy tắc, trả kế hoạch."""

from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import load_machines
from engine import shaping as sh

router = APIRouter(prefix="/api/shaping", tags=["shaping"])

MAX_SIZES = 12


class DensityIn(BaseModel):
    wales: float = Field(gt=0, le=200, description="Kim / 10 cm")
    courses: float = Field(gt=0, le=300, description="Hàng / 10 cm")


class PlanIn(BaseModel):
    preset_id: str = "7G"
    density: DensityIn | None = Field(default=None, description="Mật độ đo trên miếng thử; bỏ trống = số tạm của preset")
    measurements: dict[str, float] = {}
    rules: dict[str, float | int | bool] = {}


class GradeIn(PlanIn):
    base_size: str = "M"
    sizes: list[str] = Field(default_factory=lambda: list(sh.DEFAULT_SIZES), max_length=MAX_SIZES)
    step: dict[str, float] = {}
    overrides: dict[str, dict[str, float]] = {}


class SwatchIn(BaseModel):
    stitches: float
    rows: float
    width_cm: float
    height_cm: float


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
        r = sh.Rules(**{**asdict(sh.Rules()), **body.rules})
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
        "measurements": asdict(sh.Measurements()), "rules": asdict(sh.Rules()), "grade_step": sh.DEFAULT_GRADE_STEP,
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
