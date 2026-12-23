"""API hồ sơ bài dệt (program.json): đọc, lưu, kiểm, xuất mọi mảnh của một mẫu (spec A5 23/12). Khuôn ở engine/program.py."""

from __future__ import annotations

import hashlib
import time
from collections.abc import Callable
from dataclasses import asdict, dataclass
from typing import Any, Literal

from engine import dat_check, dat_split, rules
from engine import program as pg
from engine.dat_check import Finding
from engine.dat_io import read_dat
from engine.dat_text import DatTextError
from engine.export_pack import export_basename
from engine.program import ProgramError
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field, ValidationError

from app.api import export as ex
from app.library import dat_items, programs
from app.library.dat_items import DatItemError
from app.library.programs import StaleProgram
from app.schemas import SignIn

router = APIRouter(prefix="/api/projects/{pid}/program", tags=["program"])

Layer = list[list[int]]
Id = Field(pattern=pg.ID.pattern)


class ParamIn(BaseModel):
    """Cột lệnh máy, ghi theo khoảng hàng dệt [đầu, cuối) đếm như lớp màu. Bản này giữ được nhưng chưa ghi vào .DAT."""

    col: str
    rows: tuple[int, int]
    on: str = Field("all", description="all, first, not_first, transfer hoặc mã sợi")
    value: int


class ProgramPieceIn(BaseModel):
    id: str = Id
    kind: str = Field(max_length=40, description="front, back, sleeve, collar... hoặc loại mảnh của Studio")
    name: str = Field(min_length=1, max_length=60)
    count: int = Field(1, ge=1, le=20)
    size: str = Field("", max_length=20, description="Trống = mẫu không chia size")
    grid: Layer = Field(min_length=1)
    stitches: Layer | None = None
    base_stitches: Layer | None = None
    palette: list[str] = Field(min_length=1, max_length=126)
    color_names: list[str] = Field(default_factory=list, max_length=126)
    yarn_codes: list[str] = Field(default_factory=list, max_length=126)
    yarn_ids: list[str | None] = Field(default_factory=list, max_length=126, description="Mã sợi đã biết của từng màu; thiếu thì khớp theo màu và mã sợi")
    back: Literal["float", "birdseye", "ladder", "bag"] = "float"
    float_limit: int | None = Field(None, ge=1, description="Ngưỡng sợi dài riêng của mảnh")
    cm: tuple[float, float] | None = None
    notes: list[str] = Field(default_factory=list, max_length=20)
    params: list[ParamIn] | None = Field(None, max_length=200, description="Thiếu = giữ cột lệnh đang có")
    design_hash: str | None = Field(None, max_length=64, description="Thiếu = mảnh vừa tính từ thiết kế gửi kèm")


class PinsIn(BaseModel):
    gauge: Literal["7G", "12G"]
    density: tuple[float, float] = Field(description="Kim, hàng trên 10 cm")
    float_limit: int = Field(ge=1, le=100)
    min: int | None = Field(None, ge=1)
    pending: bool = True
    machine: str | None = Field(None, max_length=80, description="Máy sẽ dệt; thiếu = chưa chọn hoặc giữ máy đang ghi")


class EditIn(BaseModel):
    """Một chỗ sửa ở bản dệt: ai sửa, từ đề xuất nào, bám vào đâu."""

    id: str | None = Field(None, pattern=pg.ID.pattern)
    piece: str = Id
    size: str | None = None
    by: str = Field("user", max_length=60)
    proposal: str | None = Field(None, max_length=60)
    anchor: dict[str, Any] | None = None
    step: dict[str, Any]


class ProgramIn(BaseModel):
    base_rev: int = Field(ge=0, description="Số lần sửa của bản đang mở; 0 = chưa có hồ sơ")
    pins: PinsIn | None = None
    design: dict[str, Any] | None = Field(None, description="Thiếu = giữ thiết kế đang có, hoặc chép từ mẫu khi hồ sơ mới")
    pieces: list[ProgramPieceIn] = Field(default_factory=list, max_length=40)
    drop: list[str] = Field(default_factory=list, max_length=40, description="Mã mảnh bỏ khỏi hồ sơ")
    ground: str | None = Field(None, pattern=ex.HEX.pattern, description="Màu sợi nền; thiếu = màu nhiều mũi nhất")
    carriers: Literal["table", "old"] | None = Field(None, description="table: theo bảng sợi; old: thứ tự màu + 1 như mẫu cũ; thiếu: giữ cách đang dùng, hồ sơ mới thì old")
    edits: list[EditIn] = Field(default_factory=list, max_length=500)
    dat_version: int = Field(0, ge=0, description="Mẫu .DAT: bản vẽ nào (0 = file gốc)")


class PiecesPick(BaseModel):
    size: str | None = Field(None, max_length=20, description="Thiếu = size duy nhất của hồ sơ")
    pieces: list[str] | None = Field(None, min_length=1, max_length=40, description="Thiếu = mọi mảnh có size này")


class ProgramExport(PiecesPick):
    machine: Literal["hq_pds", "apex3", "raynen"] = "apex3"
    code: str = Field("", max_length=30)
    yarn_type: str = Field("", max_length=80)
    mockup_png: str | None = Field(None, max_length=12_000_000)
    signs: dict[str, SignIn] = Field(default_factory=dict, description="Ký nhận theo mã mảnh; thiếu thì dùng chữ ký đã lưu")


def _call(fn: Callable, *a, **kw):
    try:
        return fn(*a, **kw)
    except KeyError as e:
        raise HTTPException(404, "Không tìm thấy mẫu") from e
    except StaleProgram as e:
        raise HTTPException(409, str(e)) from e
    except (ProgramError, DatItemError, DatTextError) as e:
        raise HTTPException(422, str(e)) from e


@router.get("")
def get_program(pid: str) -> dict:
    """Hồ sơ của mẫu, chỉ đọc. `program` null: mẫu Studio hoặc Áo 3D chưa có hồ sơ, trình duyệt tính rồi gửi lên khi bấm Lưu."""
    return _call(programs.view, pid)


@router.get("/log")
def get_log(pid: str) -> list[dict]:
    return _call(programs.read_log, pid)


@router.put("")
def save_program(pid: str, body: ProgramIn) -> dict:
    """Lưu lần sửa kế tiếp. Mảnh, size và phần không gửi lên được giữ nguyên, kể cả phần bản app này chưa biết."""
    d = body.model_dump(exclude={"base_rev", "dat_version"})
    if d["pins"]:
        d["pins"]["float"] = d["pins"].pop("float_limit")
    return _call(programs.save, pid, body.base_rev, version=body.dat_version, **d)


# --------------------------------------------------------------------------- kiểm và xuất

@dataclass
class Job:
    """Một mảnh sắp kiểm hoặc xuất."""

    id: str
    name: str
    count: int
    sign: SignIn | None                    # chữ ký đã lưu
    known: list[Finding]                   # điều hồ sơ tự biết
    request: ex.PackageRequest | None = None
    drawing: tuple[bytes, dat_check.CheckReport, str] | None = None  # mảnh .DAT có sẵn: byte, kết quả kiểm, tên file


def _pick(program: dict, body: PiecesPick) -> tuple[str, list[str]]:
    sizes = list(dict.fromkeys(s for p in program["pieces"] for s in p["sizes"]))
    size = body.size or (sizes[0] if len(sizes) == 1 else "")
    if size not in sizes:
        raise HTTPException(422, f"Chọn một size có trong hồ sơ: {', '.join(sizes)}")
    ids = body.pieces or [p["id"] for p in program["pieces"] if size in p["sizes"]]
    return size, list(dict.fromkeys(ids))


def _jobs(pid: str, body: PiecesPick, o: ProgramExport) -> tuple[dict, int, str, list[Job]]:
    rec, program, _ = programs.load(pid)
    if program is None:
        raise ProgramError("Mẫu này chưa có hồ sơ bài dệt. Mở mẫu và bấm Lưu trước")
    size, ids = _pick(program, body)
    plans: dict[str, dat_split.SplitPlan] = {}
    jobs = []
    for i in ids:
        piece, entry = pg.entry_of(program, i, size)
        s = pg.sign_for(program, i, size)
        job = Job(i, piece["name"], piece.get("count", 1), s and SignIn(name=s.name, reason=s.reason, keys=sorted(s.keys)), pg.problems(program, i, size))
        if entry["form"] == pg.DRAWING:
            job.drawing = _drawing(pid, rec, entry, plans)
        elif not any(f.level == rules.ERROR for f in job.known):
            job.request = _request(rec, program, piece, size, entry, o)
        jobs.append(job)
    return rec, program["rev"], size, jobs


def _request(rec: dict, program: dict, piece: dict, size: str, entry: dict, o: ProgramExport) -> ex.PackageRequest:
    lay, pins = pg.layers_of(program, entry), program["pins"]
    alone = len(program["pieces"]) == 1
    name = rec["name"] if alone else " ".join(x for x in (rec["name"].strip()[:22], "" if size == pg.ONE_SIZE else size, piece["name"]) if x)
    cm = entry.get("cm") or [None, None]
    try:
        return ex.PackageRequest(
            name=name[:120], customer=rec.get("customer") or "", code=o.code, yarn_type=o.yarn_type, piece=piece["name"], gauge=pins["gauge"], machine=o.machine,
            wcm=cm[0], hcm=cm[1], density={"wales": pins["density"][0], "courses": pins["density"][1], "pending": pins.get("pending", True)},
            grid=lay.colors.tolist(), stitches=lay.stitches.tolist(), base_stitches=lay.under.tolist(), back=entry.get("back") or "float",
            palette=[y["color"] for y in lay.yarns], color_names=[y.get("name", "") for y in lay.yarns], yarn_codes=[y.get("code", "") for y in lay.yarns],
            carriers=lay.carriers, float_limit=entry.get("float") or pins["float"], warnings=(entry.get("notes") or [])[:20], origin=(rec.get("origin") or "")[:300],
        )
    except ValidationError as e:
        raise ProgramError(f"{piece['name']}: dữ liệu trong hồ sơ không xuất được ({e.errors()[0]['loc'][-1]})") from e


def _drawing(pid: str, rec: dict, entry: dict, plans: dict[str, dat_split.SplitPlan]) -> tuple[bytes, dat_check.CheckReport, str]:
    """Mảnh của .DAT có sẵn: tách nguyên từ bản vẽ, không qua lớp màu và lớp mũi."""
    info = rec["data"]["dat"]
    files = [info["source"], *(v["file"] for v in info.get("versions") or [])]
    if entry["file"] not in files:
        raise ProgramError(f"Mẫu không còn file {entry['file']}")
    if entry["file"] not in plans:
        data, _ = dat_items.dat_file(pid, files.index(entry["file"]))
        if hashlib.sha256(data).hexdigest() != entry["sha256"]:
            raise ProgramError(f"File {entry['file']} đã bị đổi sau khi lưu hồ sơ")
        plans[entry["file"]] = dat_split.plan_split(read_dat(data))
    plan = plans[entry["file"]]
    part = plan.part(entry["piece"])
    data = dat_split.part_bytes(plan, part)
    stem = part.file_stem(export_basename(rec["gauge"], "", rec["name"]))
    report = dat_check.check_dat(read_dat(data), dat_check.load_limits(rec["gauge"]), name=stem, good=dat_items.good_drawing(pid))
    return data, report, stem if part.developed else f"{dat_split.NOT_DEVELOPED_DIR}/{stem}"


def _findings(job: Job) -> list[Finding]:
    if job.drawing:
        return [*job.known, *job.drawing[1].findings]
    return ex._findings(job.request, job.known) if job.request else job.known


@router.post("/check")
def check_program(pid: str, body: PiecesPick) -> dict:
    """Kết quả kiểm của từng mảnh trên đúng bản vẽ sẽ xuất. `signed`: chữ ký đã lưu còn đủ hiệu lực, khỏi ký lại."""
    _, rev, size, jobs = _call(_jobs, pid, body, ProgramExport())
    out = []
    for j in jobs:
        found = _findings(j)
        keys = [f.key for f in found if f.level == rules.WARNING]
        ok = bool(keys) and not rules.unsigned(keys, j.sign and j.sign.accepted())
        out.append({"id": j.id, "piece": j.name, "findings": [asdict(f) for f in found], "signed": {"name": j.sign.name, "reason": j.sign.reason} if ok else None})
    return {"rev": rev, "size": size, "pieces": out}


@router.post("/export")
def export_program(pid: str, body: ProgramExport) -> Response:
    """Một gói, mỗi mảnh một thư mục và một file .DAT riêng. Mục Vàng cần ký; chữ ký được lưu vào hồ sơ để lần sau khỏi ký lại."""
    rec, _, size, jobs = _call(_jobs, pid, body, body)
    for j in jobs:
        red = next((f.message for f in j.known if f.level == rules.ERROR), None)
        if red:
            raise HTTPException(422, f"{j.name}: {red}")
        j.sign = body.signs.get(j.id) or j.sign
    base = export_basename(rec["gauge"], body.code, f"{rec['name']} {'' if size == pg.ONE_SIZE else size}")
    if all(j.request for j in jobs):
        base, files, yellow = _pack_layers(rec, size, body, base, jobs)
    else:
        files, yellow = _pack_drawings(jobs)
    signs = [(j.id, j.sign.accepted(), y) for j, y in zip(jobs, yellow, strict=True) if y and j.sign]
    _call(programs.exported, pid, files, size, signs, time.time())
    return ex._zip_response(base, files, pid)


def _pack_layers(rec: dict, size: str, body: ProgramExport, base: str, jobs: list[Job]) -> tuple[str, dict[str, bytes], list[list[Finding]]]:
    for j in jobs:
        j.request.sign = j.sign
    if len(jobs) == 1:
        jobs[0].request.mockup_png = body.mockup_png
        base, files, piece = ex._package_files(jobs[0].request, jobs[0].known)
        return base, files, [piece.report.yellow]
    whole = ex.GarmentPackageRequest.model_construct(
        project_id=rec["id"], name=rec["name"], code=body.code, size="" if size == pg.ONE_SIZE else size, gauge=rec["gauge"], mockup_png=body.mockup_png,
        pieces=[ex.GarmentPiece.model_construct(**{k: getattr(j.request, k) for k in ex.PackageRequest.model_fields}, count=j.count) for j in jobs])
    base, files, made = ex._garment_files(whole, [j.known for j in jobs])
    return base, files, [m.report.yellow for m in made]


def _pack_drawings(jobs: list[Job]) -> tuple[dict[str, bytes], list[list[Finding]]]:
    files: dict[str, bytes] = {}
    yellow = []
    for j in jobs:
        if j.drawing is None:
            raise HTTPException(422, f"{j.name}: không gộp mảnh vẽ trong app với mảnh .DAT có sẵn vào một gói")
        data, report, stem = j.drawing
        red = next((f.message for f in report.findings if f.level == rules.ERROR), None)
        if red:
            raise HTTPException(422, f"{j.name}: {red}")
        try:
            ex._require_sign(report.yellow, j.sign)
        except HTTPException as e:
            raise HTTPException(e.status_code, f"{j.name}: {e.detail}") from e
        files[f"{stem}.DAT"] = data
        yellow.append(report.yellow)
    return files, yellow
