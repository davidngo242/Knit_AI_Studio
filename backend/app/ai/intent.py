"""Schema chung của lớp AI: mô tả tiếng Việt → thông số thiết kế (DesignIntent)."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Motif = Literal["text", "snow", "diamond", "stripe", "check", "heart", "flower"]
# Must match PieceId in frontend/src/lib/knit/types.ts and Piece in app/api/projects.py.
Piece = Literal["polo", "cuff", "body", "vest", "uneck", "vneck",
                "front", "back", "sleeve", "placket", "hemband", "scarf", "free"]
Gauge = Literal["7G", "12G"]

MOTIF_LABEL: dict[str, str] = {
    "text": "chữ/logo", "snow": "bông tuyết", "diamond": "họa tiết thoi", "stripe": "sọc ngang",
    "check": "caro", "heart": "trái tim", "flower": "hoa nhí",
}
PIECE_LABEL: dict[str, str] = {
    "polo": "Bo cổ polo", "cuff": "Bo tay", "body": "Thân áo cổ tròn", "vest": "Áo sát nách",
    "uneck": "Thân cổ U", "vneck": "Thân cổ V", "front": "Thân trước", "back": "Thân sau",
    "sleeve": "Tay áo", "placket": "Nẹp", "hemband": "Bo gấu", "scarf": "Khăn quàng", "free": "Tự đặt khổ",
}


class Understood(BaseModel):
    field: str = Field(description="Trường thông số: motif, colors, text, piece, gauge, size, n_colors")
    label: str = Field(description="Câu ngắn hiển thị cho người dùng")
    source: str = Field("", description="Cụm từ trong mô tả dẫn tới kết luận này")


class BlockMatch(BaseModel):
    """Một khối trong kho họa tiết hợp với câu mô tả (tìm kết hợp từ khóa, lỗi gõ, theo nghĩa)."""

    id: str
    name: str
    score: float = Field(description="0..1")
    via: Literal["phrase", "bm25", "semantic", "llm"] = Field(
        description="phrase: khớp tên/từ gọi (kể cả gõ sai); bm25: trùng từ; semantic: theo nghĩa; llm: model chọn")
    matched: str = ""
    motif: Motif | None = Field(None, description="Họa tiết engine vẽ sẵn (khối dựng sẵn không có lưới)")
    label: str = Field("", description="Nhãn tin cậy SPEC-BONAO-01 mục 2.3")
    label_text: str = ""
    width: int = 0
    height: int = 0
    thumb: str | None = None
    float_ok: bool | None = None
    max_float: int | None = None
    float_limit: int | None = None


class DesignIntent(BaseModel):
    motif: Motif = "diamond"
    motif_found: bool = False
    palette_id: str | None = None
    colors: list[str] = Field(default_factory=list, description="Bảng màu hex, màu đầu là màu nền")
    color_names: list[str] = Field(default_factory=list)
    text: str | None = None
    piece: Piece | None = None
    gauge: Gauge | None = None
    width_cm: float | None = None
    height_cm: float | None = None
    n_colors: int | None = Field(None, ge=2, le=4)
    understood: list[Understood] = Field(default_factory=list)
    unknown: list[str] = Field(default_factory=list, description="Ý trong mô tả mà AI chưa hỗ trợ")
    block_id: str | None = Field(None, description="Khối trong kho họa tiết được chọn để lặp lên mảnh")
    blocks: list[BlockMatch] = Field(default_factory=list, description="Khối trong kho hợp với câu, điểm cao trước")
    missing: list[str] = Field(default_factory=list, description="Họa tiết người dùng muốn mà kho chưa có")
    trust_label: str | None = Field(None, description="Nhãn tin cậy thấp nhất của nguồn đã dùng (khi dùng khối kho)")
    confidence: Literal["cao", "trung bình", "thấp"] = "thấp"
    provider: str = "rules"
    provider_label: str = "Bộ luật tiếng Việt (chạy trên máy, miễn phí)"
    fallback_reason: str | None = None


class ParseRequest(BaseModel):
    text: str = Field(min_length=1, max_length=500)
    base_motif: Motif | None = Field(None, description="Họa tiết gốc khi biến tấu từ kho mẫu")


IssueKind = Literal["float", "adjacent_tuck", "row_colors", "rib", "bed_width", "small_cluster", "bmp_untested"]


class ExplainRequest(BaseModel):
    kind: IssueKind
    gauge: Gauge = "12G"
    count: int = Field(0, ge=0)
    value: int | None = Field(None, description="Giá trị đo được, ví dụ độ dài float lớn nhất")
    limit: int | None = Field(None, description="Ngưỡng đang dùng")
    row: int | None = None
    needle: int | None = None


class Advice(BaseModel):
    title: str
    why: str
    fix: list[str]
    machine_note: str | None = None
    provider: str = "rules"
    provider_label: str = "Bộ luật tư vấn (chạy trên máy, miễn phí)"
    fallback_reason: str | None = None
