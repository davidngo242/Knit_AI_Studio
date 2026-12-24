"""Pydantic schema cho hồ sơ máy (presets/machines.json)."""

from __future__ import annotations

from engine import rules
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class Density(BaseModel):
    wales: float = Field(gt=0, description="Số cột mũi (kim) trên 10 cm")
    courses: float = Field(gt=0, description="Số hàng mũi trên 10 cm")
    pending_workshop: bool = True
    source: str = ""


class RangedValue(BaseModel):
    value: int = Field(gt=0)
    range: tuple[int, int]
    pending_workshop: bool = True
    source: str = ""

    @model_validator(mode="after")
    def _value_in_range(self) -> RangedValue:
        lo, hi = self.range
        if not lo <= self.value <= hi:
            raise ValueError(f"value {self.value} nằm ngoài range {self.range}")
        return self


class MachineBed(BaseModel):
    """Thông số một máy thật của xưởng mà preset nhắm tới (khổ máy, ray/bộ dẫn sợi, racking).

    Mỗi model một mục riêng, không gộp số của máy này sang máy khác; None = chưa biết.
    """

    model: str
    width_inch: float = Field(gt=0)
    width_cm: float = Field(gt=0)
    yarn_carrier_rails: int | None = Field(default=None, gt=0)
    max_yarn_carriers: int | None = Field(default=None, gt=0)
    max_racking_inch: float | None = Field(default=None, gt=0)
    pending_workshop: bool = True
    source: str = ""


BACK_STYLES = ("float", "birdseye", "ladder", "bag")
BACK_STYLE_LABEL = {"float": "sợi nổi", "birdseye": "mắt chim", "ladder": "thang", "bag": "bag đặc"}


class UsableNeedles(BaseModel):
    """Vùng kim dùng được của máy (spec K1), vd Weihuan PAT DEVELOPMENT 85–394. Kim đánh số từ 1."""

    first: int = Field(ge=1)
    last: int = Field(ge=1)
    pending_workshop: bool = True
    source: str = ""

    @model_validator(mode="after")
    def _ordered(self) -> UsableNeedles:
        if self.last < self.first:
            raise ValueError("last phải >= first")
        return self

    @property
    def count(self) -> int:
        return self.last - self.first + 1


class YarnCountRange(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_: float = Field(alias="from", gt=0)
    to: float = Field(gt=0)
    by: str


class YarnCount(BaseModel):
    """Chi số sợi (Nm) nguồn ngoài gợi ý cho cỡ kim, mỗi nguồn một khoảng. Chỉ để nhắc."""

    ranges: list[YarnCountRange]
    pending_workshop: bool = True
    source: str = ""


class MachinePreset(BaseModel):
    id: str
    label: str
    gauge: int = Field(gt=0)
    needles_per_inch: int = Field(gt=0)
    needle_pitch_mm: float = Field(gt=0)
    products: list[str] = []
    yarn_types: list[str] = []
    yarn_count_nm: YarnCount | None = None
    density_per_10cm: Density
    bed_needles: RangedValue | None = None
    usable_needles: UsableNeedles | None = None
    machines: list[MachineBed] = []
    max_colors_per_row: RangedValue
    float_max_stitches: RangedValue
    # Ngưỡng float riêng theo kiểu mặt sau (spec K8). "float" dùng float_max_stitches; "bag" không kiểm float.
    float_limits: dict[str, RangedValue] = {}
    min_cluster_stitches: RangedValue

    @property
    def pending_workshop(self) -> bool:
        return any(
            v.pending_workshop
            for v in (
                self.density_per_10cm,
                self.max_colors_per_row,
                self.float_max_stitches,
                self.min_cluster_stitches,
            )
        )

    @property
    def max_pattern_needles(self) -> int | None:
        """Số kim tối đa của một mẫu: vùng kim dùng được nếu có, không thì bed_needles (spec K1)."""
        if self.usable_needles:
            return self.usable_needles.count
        return self.bed_needles.value if self.bed_needles else None

    def float_limit_for(self, back_style: str = "float") -> RangedValue | None:
        """Ngưỡng float theo kiểu mặt sau (K8). None = không kiểm float (bag: mặt sau đặc)."""
        if back_style not in BACK_STYLES:
            raise ValueError(f"Kiểu mặt sau không hợp lệ: {back_style}")
        if back_style == "bag":
            return None
        if back_style == "float":
            return self.float_max_stitches
        return self.float_limits.get(back_style, self.float_max_stitches)

    @field_validator("float_limits")
    @classmethod
    def _known_styles(cls, v: dict) -> dict:
        bad = [k for k in v if k not in ("birdseye", "ladder")]
        if bad:
            raise ValueError(f"float_limits chỉ nhận birdseye/ladder, không có: {bad[0]}")
        return v

    @property
    def stitch_aspect_ratio(self) -> float:
        """Tỷ lệ rộng/cao của 1 mũi dệt = courses / wales (dùng vẽ ô chữ nhật trên Canvas)."""
        return self.density_per_10cm.courses / self.density_per_10cm.wales


class BmpExport(BaseModel):
    bit_depth: int
    options: list[int]
    compression: str
    one_pixel_per_stitch: bool
    pending_workshop: bool = True
    source: str = ""


class MachinesConfig(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    schema_version: int = Field(alias="$schema_version")
    presets: list[MachinePreset]
    bmp_export: BmpExport

    def get(self, preset_id: str) -> MachinePreset | None:
        return next((p for p in self.presets if p.id == preset_id), None)


class MachinePresetOut(MachinePreset):
    """Preset trả về cho frontend, kèm cờ tổng hợp và tỷ lệ mũi."""

    pending: bool
    aspect_ratio: float
    max_needles: int | None = None  # vùng kim dùng được, hoặc bed_needles nếu chưa khai báo


class SignIn(BaseModel):
    """Người chấp nhận các mục Vàng (spec A5 23/12): tên, lý do và khóa từng mục đã xem (`key` do /check trả)."""

    name: str = Field(max_length=80)
    reason: str = Field(max_length=300)
    keys: list[str] = Field(default_factory=list, max_length=50)

    def accepted(self) -> rules.Sign:
        return rules.Sign(self.name, self.reason, frozenset(self.keys))
