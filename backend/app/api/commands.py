"""API 4 lệnh KnitPaint và lệnh kẻ nét (6 op): chạy lệnh trên lưới, và để AI lập kế hoạch lệnh từ câu tiếng Việt.

Server không lưu gì: nhận lưới + danh sách lệnh + Mask, trả lưới mới. Mask chỉ do client giữ trong phiên Studio.
"""

from __future__ import annotations

from engine.commands import Canvas, CommandError, Limits, Mask, run_steps
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, model_validator

from app.ai import commands_plan
from app.commands_schema import MAX_STEPS, Step, StepList, step_dicts
from app.library import programs

router = APIRouter(prefix="/api/commands", tags=["commands"])

MAX_CELLS = 400_000


class CanvasIn(BaseModel):
    m: list[list[int]] = Field(description="Lớp màu sợi, -1 ngoài hình mảnh")
    S: list[list[int]] = Field(description="Lớp loại mũi 0..255")
    valid: list[list[bool]]

    @model_validator(mode="after")
    def _shape(self):
        h = len(self.m)
        w = len(self.m[0]) if h else 0
        if h == 0 or w == 0 or h * w > MAX_CELLS:
            raise ValueError("Lưới rỗng hoặc quá lớn")
        for name in ("m", "S", "valid"):
            a = getattr(self, name)
            if len(a) != h or any(len(r) != w for r in a):
                raise ValueError("Ba lớp lưới phải cùng kích thước chữ nhật")
        if any(not -1 <= v <= 255 for r in self.m for v in r) or any(not 0 <= v <= 255 for r in self.S for v in r):
            raise ValueError("Mã trong lưới ngoài giới hạn (màu -1..255, mũi 0..255)")
        return self

    def to_canvas(self) -> Canvas:
        return Canvas.from_lists(self.m, self.S, self.valid)


class MaskIn(BaseModel):
    color: list[int] = Field(default_factory=list, max_length=256)
    stitch: list[int] = Field(default_factory=list, max_length=256)

    def to_mask(self) -> Mask:
        for v in (*self.color, *self.stitch):
            if not 0 <= v <= 255:
                raise HTTPException(422, "Mã khóa ngoài 0..255")
        return Mask.from_dict(self.model_dump())


class ApplyRequest(BaseModel):
    canvas: CanvasIn
    steps: list[Step] = Field(max_length=MAX_STEPS)
    mask: MaskIn = Field(default_factory=MaskIn)
    n_colors: int = Field(4, ge=1, le=256, description="Số màu đang dùng: lớp màu chỉ nhận mã 0..n-1")


def _result(canvas: Canvas, mask: Mask, reports) -> dict:
    return {"canvas": canvas.to_lists(), "mask": mask.to_dict(), "reports": [r.to_dict() for r in reports],
            "rows": canvas.H, "cols": canvas.W}


@router.post("/apply")
def apply(req: ApplyRequest) -> dict:
    try:
        out, mask, reports = run_steps(req.canvas.to_canvas(), step_dicts(req.steps), req.mask.to_mask(),
                                       Limits(color=req.n_colors))
    except CommandError as e:
        raise HTTPException(422, str(e)) from e
    return _result(out, mask, reports)


class PlanRequest(BaseModel):
    text: str = Field(min_length=1, max_length=600)
    canvas: CanvasIn
    context: commands_plan.PlanContext
    mask: MaskIn = Field(default_factory=MaskIn)
    project_id: str | None = Field(None, max_length=80, description="Mã mẫu trong thư viện, trống khi chưa lưu")
    customer: str | None = Field(None, max_length=120, description="Tên khách đang ghi trên màn hình; không gửi thì coi như mẫu khách")


@router.post("/plan")
def plan(req: PlanRequest) -> dict:
    """AI hiểu câu → danh sách lệnh + chạy thử (không đổi gì, client bấm áp dụng mới gọi /apply)."""
    canvas, mask = req.canvas.to_canvas(), req.mask.to_mask()
    p = commands_plan.plan(req.text, canvas, req.context, mask,
                           external_ok=programs.external_ai_ok(req.project_id, req.customer))
    preview: list[dict] = []
    error = ""
    if p.steps:
        try:
            _, _, reports = run_steps(canvas, p.steps, mask, Limits(color=max(c.code for c in req.context.colors) + 1))
            preview = [r.to_dict() for r in reports]
        except CommandError as e:
            error = str(e)
    return {**p.model_dump(), "preview": preview, "error": error}


@router.get("/tools")
def tools() -> dict:
    """Mô tả công cụ (JSON schema) để module AI ngoài biết các lệnh (6 op)."""
    return StepList.model_json_schema()
