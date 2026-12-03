"""Pydantic schema cho hồ sơ máy (presets/machines.json)."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field, model_validator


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
    def _value_in_range(self) -> "RangedValue":
        lo, hi = self.range
        if not lo <= self.value <= hi:
            raise ValueError(f"value {self.value} nằm ngoài range {self.range}")
        return self


class MachineBed(BaseModel):
    """Thông số máy thật của xưởng mà preset nhắm tới (khổ máy, bộ dẫn sợi, racking)."""

    models: list[str] = []
    width_inch: float = Field(gt=0)
    width_cm: float = Field(gt=0)
    max_yarn_carriers: int | None = Field(default=None, gt=0)
    max_racking_inch: float | None = Field(default=None, gt=0)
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
    density_per_10cm: Density
    bed_needles: RangedValue | None = None
    machine: MachineBed | None = None
    max_colors_per_row: RangedValue
    float_max_stitches: RangedValue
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
