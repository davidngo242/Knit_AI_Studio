"""Schema pydantic cho 4 lệnh KnitPaint và lệnh kẻ nét (engine/commands.py; 6 op: repeat, insert, delete, mask,
change, line), dùng cho API và cho lớp AI gọi như công cụ.

Mỗi lệnh là một đối tượng có khóa ``op``. Lớp AI chỉ được trả danh sách lệnh dạng này (kiểm bằng
``Step``), engine mới là bên thực thi và canh Mask nên AI không thể ghi đè vùng bị khóa.
"""

from __future__ import annotations

from typing import Annotated, Literal, Union

from pydantic import BaseModel, Field, field_validator, model_validator

Code = Annotated[int, Field(ge=0, le=255)]
Layer = Literal["color", "stitch"]
Area = Annotated[list[int], Field(min_length=4, max_length=4, description="[hàng đầu, kim đầu, hàng cuối, kim cuối]")]
MAX_STEPS = 20
MAX_TILE = 64


class _Step(BaseModel):
    model_config = {"extra": "forbid"}


class RepeatStep(_Step):
    """Base Pattern Repeat: lặp mẫu cơ sở (hoặc mẫu viết sẵn) vào vùng đích."""

    op: Literal["repeat"]
    layer: Layer = "stitch"
    tile: list[list[int]] | None = Field(None, description="Mẫu viết sẵn, mảng 2 chiều mã")
    base: Area | None = Field(None, description="Hoặc lấy mẫu từ vùng này của chính lưới")
    area: Area | None = Field(None, description="Vùng đích; bỏ trống = cả lưới")
    mode: Literal["force", "clipper"] = "clipper"
    target_codes: list[Code] = Field(default_factory=list, max_length=256)
    except_list: bool = False
    anchor: Literal["area", "origin"] = "area"

    @field_validator("tile")
    @classmethod
    def _tile(cls, v):
        if v is None:
            return v
        if not v or len(v) > MAX_TILE or any(len(r) != len(v[0]) or not r or len(r) > MAX_TILE for r in v):
            raise ValueError(f"Mẫu phải là mảng chữ nhật không rỗng, tối đa {MAX_TILE}×{MAX_TILE}")
        if any(not 0 <= int(x) <= 255 for r in v for x in r):
            raise ValueError("Mã trong mẫu phải 0..255")
        return v


class InsertStep(_Step):
    op: Literal["insert"]
    axis: Literal["row", "col"]
    at: int = Field(ge=0)
    count: int = Field(ge=1, le=200)
    repeat: bool = True
    fill_color: Code = 0
    fill_stitch: Code = 1


class DeleteStep(_Step):
    op: Literal["delete"]
    axis: Literal["row", "col"]
    at: int = Field(ge=0)
    count: int = Field(ge=1, le=200)


class MaskStep(_Step):
    """Mask Color: khóa danh sách mã (mọi lệnh sau phải bỏ qua ô mang mã này) hoặc bỏ khóa."""

    op: Literal["mask"]
    layer: Layer = "color"
    codes: list[Code] = Field(default_factory=list, max_length=256)
    clear: bool = False


class ChangeStep(_Step):
    """Color Change / Exchange / Except, có By Line (axis + lines) và vùng."""

    op: Literal["change"]
    layer: Layer = "color"
    mode: Literal["change", "exchange", "except"] = "change"
    pairs: list[Annotated[list[int], Field(min_length=2, max_length=2)]] = Field(default_factory=list, max_length=64)
    keep: list[Code] = Field(default_factory=list, max_length=256)
    to: Code | None = None
    area: Area | None = None
    axis: Literal["row", "col"] | None = None
    lines: list[int] = Field(default_factory=list, max_length=2000)

    @model_validator(mode="after")
    def _pairs(self):
        if any(not 0 <= x <= 255 for p in self.pairs for x in p):
            raise ValueError("Mã trong cặp phải 0..255")
        return self


class LineStep(_Step):
    op: Literal["line"]
    layer: Layer = "stitch"
    p0: Annotated[list[int], Field(min_length=2, max_length=2)]
    p1: Annotated[list[int], Field(min_length=2, max_length=2)]
    code: Code
    style: Literal["solid", "1x1", "2x2"] = "solid"


Step = Annotated[
    Union[RepeatStep, InsertStep, DeleteStep, MaskStep, ChangeStep, LineStep], Field(discriminator="op")
]


class StepList(BaseModel):
    """Dạng công cụ mà module AI ngoài phải trả."""

    steps: list[Step] = Field(default_factory=list, max_length=MAX_STEPS)
    unsupported: list[str] = Field(default_factory=list, max_length=8, description="Việc người dùng nhờ mà các lệnh này (repeat, insert, delete, mask, change, line) không làm được")


def step_dicts(steps: list) -> list[dict]:
    return [s.model_dump(exclude_none=True) if isinstance(s, BaseModel) else dict(s) for s in steps]
