from fastapi import APIRouter, HTTPException

from app.config import load_machines
from app.schemas import MachinePreset, MachinePresetOut

router = APIRouter(prefix="/api/machines", tags=["machines"])


def _out(p: MachinePreset) -> MachinePresetOut:
    return MachinePresetOut(
        **p.model_dump(), pending=p.pending_workshop, aspect_ratio=p.stitch_aspect_ratio,
        max_needles=p.max_pattern_needles
    )


@router.get("", response_model=list[MachinePresetOut])
def list_machines() -> list[MachinePresetOut]:
    return [_out(p) for p in load_machines().presets]


@router.get("/{preset_id}", response_model=MachinePresetOut)
def get_machine(preset_id: str) -> MachinePresetOut:
    preset = load_machines().get(preset_id)
    if preset is None:
        raise HTTPException(status_code=404, detail=f"Không có preset '{preset_id}'")
    return _out(preset)
