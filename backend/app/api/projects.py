"""API thư viện mẫu (EX6, IN3): CRUD trên kho thư mục local-first (app.db), khóa mẫu giữa các máy."""

from __future__ import annotations

from typing import Any, Literal
from urllib.parse import quote

from engine import dat_stitch
from fastapi import APIRouter, File, Form, HTTPException, Query, Response, UploadFile
from pydantic import BaseModel, Field, ValidationError, field_validator

from app import db
from app.library import dat_items
from app.library.dat_items import DatItemError
from app.schemas import SignIn

router = APIRouter(prefix="/api/projects", tags=["projects"])

Status = Literal["Nháp", "Đã xuất"]
MAX_DATA_CHARS = 12_000_000
# Must match PieceId in frontend/src/lib/knit/types.ts (Wizard "Sản phẩm → Chi tiết", spec A3).
Piece = Literal["polo", "cuff", "body", "vest", "uneck", "vneck",
                "front", "back", "sleeve", "placket", "hemband", "scarf", "free"]


def _check_thumb(v: str | None) -> str | None:
    if v and not v.startswith("data:image/png;base64,"):
        raise ValueError("thumb phải là ảnh PNG dạng data URL")
    return v


def _check_data(v: dict | None) -> dict | None:
    if v is not None and len(str(v)) > MAX_DATA_CHARS:
        raise ValueError("Dữ liệu dự án quá lớn")
    return v


class ProjectIn(BaseModel):
    kind: Literal["app", "garment"] = Field("app", description="app: vẽ kỹ thuật ở Studio; garment: vẽ 3D ở màn Áo 3D")
    name: str = Field(min_length=1, max_length=120)
    customer: str = Field("", max_length=120)
    gauge: Literal["7G", "12G"]
    piece: Piece
    wcm: float = Field(gt=0, le=200)
    hcm: float = Field(gt=0, le=200)
    needles: int = Field(ge=1, le=2000)
    rows: int = Field(ge=1, le=4000)
    status: Status = "Nháp"
    tags: list[str] = Field(default_factory=list, max_length=12)
    origin: str = Field("", max_length=300)
    thumb: str = Field("", max_length=400_000, description="Ảnh thu nhỏ data:image/png;base64,…")
    data: dict[str, Any] = Field(description="Dữ liệu dự án của frontend: lưới gốc, bảng màu, mặt nạ, chỉnh sửa")

    @field_validator("thumb")
    @classmethod
    def _thumb_is_png(cls, v: str) -> str:
        return _check_thumb(v)

    @field_validator("data")
    @classmethod
    def _data_size(cls, v: dict) -> dict:
        return _check_data(v)


class ProjectPatch(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=120)
    customer: str | None = Field(None, max_length=120)
    gauge: Literal["7G", "12G"] | None = None
    wcm: float | None = Field(None, gt=0, le=200)
    hcm: float | None = Field(None, gt=0, le=200)
    needles: int | None = Field(None, ge=1, le=2000)
    rows: int | None = Field(None, ge=1, le=4000)
    status: Status | None = None
    tags: list[str] | None = Field(None, max_length=12)
    thumb: str | None = Field(None, max_length=400_000)
    data: dict[str, Any] | None = None

    @field_validator("thumb")
    @classmethod
    def _thumb_is_png(cls, v: str | None) -> str | None:
        return _check_thumb(v)

    @field_validator("data")
    @classmethod
    def _data_size(cls, v: dict | None) -> dict | None:
        return _check_data(v)


KINDS = {"app": ("app",), "garment": ("garment",), "dat": ("dat",), "all": ("app", "garment", "dat"), "ok": ("dat",)}
MAX_DAT_BYTES = 8 * 1024 * 1024


@router.get("")
def list_projects(q: str = Query("", max_length=100), gauge: Literal["7G", "12G"] | None = None,
                  sort: Literal["new", "name"] = "new",
                  kind: Literal["app", "garment", "dat", "all", "ok"] = Query(
                      "app", description="app: vẽ kỹ thuật ở Studio; garment: vẽ 3D ở màn Áo 3D; dat: .DAT tải lên; all: tất cả; ok: đã dệt đạt ở xưởng")) -> list[dict]:
    return db.list_projects(q.strip(), gauge, sort, KINDS[kind], verified=kind == "ok")


def _read_dat_upload(file: UploadFile) -> bytes:
    data = file.file.read(MAX_DAT_BYTES + 1)
    if len(data) > MAX_DAT_BYTES:
        raise HTTPException(413, "File .DAT quá lớn (tối đa 8 MB)")
    if not data:
        raise HTTPException(400, "File rỗng")
    return data


@router.post("/import-dat", status_code=201)
def import_dat(file: UploadFile = File(...), name: str = Form("", max_length=120), gauge: Literal["7G", "12G"] = Form("12G"),
               customer: str = Form("", max_length=120), tags: str = Form("", max_length=600),
               verified: bool = Form(False, description="File đã dệt đạt ở xưởng")) -> dict:
    """Nạp .DAT có sẵn vào thư viện thành mẫu kind "dat" (file gốc giữ nguyên trong thư mục mẫu)."""
    data = _read_dat_upload(file)
    stem = (file.filename or "").replace("\\", "/").rsplit("/", 1)[-1].rsplit(".", 1)[0]
    title = name.strip() or stem or "Mẫu .DAT"
    try:
        return dat_items.import_dat(data, file.filename or "", title, gauge, customer,
                                    [t.strip() for t in tags.split(",") if t.strip()], verified)
    except DatItemError as e:
        raise HTTPException(422, str(e)) from e


@router.get("/{pid}/dat")
def get_dat(pid: str, version: int = Query(0, ge=0, description="0 = file gốc; 1, 2… = bản đã lưu")) -> Response:
    try:
        data, name = dat_items.dat_file(pid, version)
    except KeyError:
        raise HTTPException(404, "Không tìm thấy mẫu")
    except DatItemError as e:
        raise HTTPException(422, str(e)) from e
    return Response(content=data, media_type="application/octet-stream",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(name)}"})


class DatResizeIn(BaseModel):
    version: int = Field(0, ge=0, description="0 = file gốc; 1, 2… = bản đã lưu")
    piece: int = Field(1, ge=1, description="Số mảnh (find_pieces)")
    width: int = Field(ge=8, le=2000, description="Khổ dệt mới (kim), nguyên chu kỳ")
    anchor: Literal["center", "left", "right"] = "center"


class DatGradeIn(BaseModel):
    version: int = Field(0, ge=0)
    piece: int = Field(1, ge=1)
    base: Literal["S", "M", "L", "XL"] = "M"
    sizes: list[Literal["S", "M", "L", "XL"]] = Field(min_length=1, max_length=4)
    table: Literal["body", "polo", "cuff"] | None = Field(None, description="Dòng bảng size xưởng; bỏ trống = tỉ lệ chuẩn")


class DatStitchesIn(BaseModel):
    version: int = Field(0, ge=0, description="0 = file gốc; 1, 2… = bản đã lưu")
    piece: int = Field(1, ge=1)
    runs: list[tuple[int, int, int, int]] = Field(
        min_length=1, max_length=dat_stitch.MAX_RUNS,
        description="Mũi sửa: [kim, hàng, số mũi liền nhau, mã]; kim và hàng đếm từ 0 ở góc trên trái của mảnh")
    allow_structure_change: bool = Field(False, description="Cho phép mã 3, 51, 52 (thợ phải kiểm)")
    save: bool = Field(False, description="false: chỉ kiểm; true: ghi thành bản mới")
    sign: SignIn | None = Field(None, description="Ký nhận mục Vàng do lần sửa này sinh ra; thiếu thì không lưu")


def _dat_call(fn, *a):
    try:
        return fn(*a)
    except KeyError as e:
        raise HTTPException(404, "Không có mẫu này") from e
    except DatItemError as e:
        raise HTTPException(422, str(e)) from e


@router.get("/{pid}/dat/repeat")
def dat_repeat(pid: str, version: int = Query(0, ge=0), piece: int = Query(1, ge=1),
               base: Literal["S", "M", "L", "XL"] = Query("M"),
               table: Literal["body", "polo", "cuff"] | None = Query(None)) -> dict:
    """Chu kỳ hoa văn của mảnh, có đổi khổ được không, và bảng size gợi ý (thử nghiệm, chưa dệt kiểm chứng)."""
    return _dat_call(dat_items.repeat_info, pid, version, piece, base, table)


@router.post("/{pid}/dat/resize", status_code=201)
def dat_resize(pid: str, body: DatResizeIn) -> dict:
    """Đổi khổ mảnh bằng cách lặp hoặc cắt nguyên chu kỳ; ghi thành bản mới, file gốc giữ nguyên."""
    return _dat_call(dat_items.resize_version, pid, body.version, body.piece, body.width, body.anchor)


@router.post("/{pid}/dat/grade", status_code=201)
def dat_grade(pid: str, body: DatGradeIn) -> dict:
    """Ra bản .DAT cho từng size đã chọn (tỉ lệ chuẩn, làm tròn nguyên chu kỳ)."""
    return _dat_call(dat_items.grade_versions, pid, body.version, body.piece, body.base, list(body.sizes), body.table)


@router.get("/{pid}/dat/stitches")
def dat_stitches(pid: str, version: int = Query(0, ge=0), piece: int = Query(1, ge=1)) -> dict:
    """Lưới mũi và cách dệt từng vùng của một mảnh (thử nghiệm, chưa dệt kiểm chứng)."""
    return _dat_call(dat_items.stitch_info, pid, version, piece)


@router.post("/{pid}/dat/stitches")
def edit_dat_stitches(pid: str, body: DatStitchesIn) -> dict:
    """Kiểm hoặc lưu bản sửa từng mũi. Chỉ ô được gửi lên mới đổi; còn lỗi đỏ hoặc mục Vàng chưa ký thì trả 422 và không lưu."""
    return _dat_call(dat_items.stitch_edit, pid, body.version, body.piece, body.runs, body.allow_structure_change, body.save,
                     body.sign and body.sign.accepted())


@router.post("/{pid}/dat/versions", status_code=201)
def add_dat_version(pid: str, file: UploadFile = File(...), label: str = Form("", max_length=200),
                    sign: str = Form("", max_length=10_000, description="Ký nhận mục Vàng, JSON {name, reason, keys}")) -> dict:
    """Lưu bản .DAT đã sửa (vd đã ghi chữ) thành file mới trong mẫu; không ghi đè bản nào. Máy chủ kiểm lại trước khi lưu."""
    data = _read_dat_upload(file)
    try:
        accepted = SignIn.model_validate_json(sign).accepted() if sign else None
    except ValidationError as e:
        raise HTTPException(422, "Phần ký nhận không đúng định dạng") from e
    try:
        return dat_items.save_version(pid, data, label, accepted)
    except KeyError:
        raise HTTPException(404, "Không tìm thấy mẫu")
    except DatItemError as e:
        raise HTTPException(422, str(e)) from e


@router.post("", status_code=201)
def create_project(p: ProjectIn) -> dict:
    return db.create_project(p.model_dump())


@router.get("/{pid}")
def get_project(pid: str) -> dict:
    rec = db.get_project(pid)
    if rec is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return rec


@router.put("/{pid}")
def update_project(pid: str, p: ProjectPatch) -> dict:
    fields = p.model_dump(exclude_none=True)
    rec = db.update_project(pid, fields)
    if rec is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return rec


@router.delete("/{pid}", status_code=204)
def delete_project(pid: str) -> Response:
    if not db.delete_project(pid):
        raise HTTPException(404, "Không tìm thấy mẫu")
    return Response(status_code=204)


class LockIn(BaseModel):
    force: bool = False


@router.post("/{pid}/lock")
def lock_project(pid: str, body: LockIn | None = None) -> dict:
    """Đánh dấu máy này đang mở mẫu. Máy khác đang mở thì trả ok=false kèm máy đó (trừ khi force)."""
    res = db.acquire_lock(pid, force=bool(body and body.force))
    if res is None:
        raise HTTPException(404, "Không tìm thấy mẫu")
    return res


@router.delete("/{pid}/lock", status_code=204)
def unlock_project(pid: str) -> Response:
    if not db.release_lock(pid):
        raise HTTPException(404, "Không tìm thấy mẫu")
    return Response(status_code=204)
