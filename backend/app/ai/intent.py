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


# Chỗ đặt hình chính nói trong câu (giữa ngực, ngực trái/phải theo người mặc, giữa thân hay lưng, trên gấu, một hàng ngang, rải kín)
Place = Literal["giua_nguc", "nguc_trai", "nguc_phai", "giua_than", "tren_gau", "hang_ngang", "rai_kin"]
PLACE_LABEL: dict[str, str] = {
    "giua_nguc": "giữa ngực", "nguc_trai": "ngực trái", "nguc_phai": "ngực phải", "giua_than": "giữa thân",
    "tren_gau": "trên gấu", "hang_ngang": "một hàng ngang", "rai_kin": "rải kín",
}


class ExtraMotif(BaseModel):
    """Hình khác cùng nói trong câu, ngoài hình chính."""

    name: str
    place: Place | None = None


Back = Literal["float", "birdseye", "ladder", "bag"]
Rib = Literal["1x1", "2x1", "2x2"]


class Knit(BaseModel):
    """Thông số kỹ thuật dệt nói trong câu; trường nào câu không nói thì trống."""

    mat_sau: Back | None = Field(None, description="Kiểu mặt sau: sợi nổi, mắt chim, thang, bag đặc")
    kieu: Literal["jacquard", "intarsia", "cable", "plain"] | None = None
    bo: Rib | None = None
    bo_hang: int | None = None
    bo_cm: float | None = None
    so_kim: int | None = Field(None, description="Số kim của mảnh")
    so_hang: int | None = Field(None, description="Số hàng của mảnh")
    hinh_kim: int | None = None
    hinh_hang: int | None = None
    co: tuple[float, float] | None = Field(None, description="Khổ mảnh (rộng, cao cm), kể cả ngoài mức ô nhập của app")
    mat_do: tuple[int, int] | None = Field(None, description="Mật độ đo được: kim và hàng trên 10 cm")
    mau_hang: int | None = Field(None, description="Số màu trong một hàng")
    so_co: int | None = Field(None, description="Tổng số cò đang tính")
    giam: tuple[int, int] | None = Field(None, description="Giảm mấy kim mỗi lần, cách mấy hàng")
    soi_dai: int | None = Field(None, description="Đoạn sợi mặt sau dài nhất, tính bằng mũi")
    khe: int | None = Field(None, description="Khe trống sợi phải vắt qua, tính bằng kim")
    cum: int | None = Field(None, description="Cụm màu nhỏ nhất, tính bằng mũi")
    chi_so: float | None = Field(None, description="Chi số sợi Nm")
    bat_soi: bool | None = None
    viec: Literal["loi_may", "hoi_kt"] | None = Field(None, description="Câu báo lỗi máy, hay chỉ hỏi kỹ thuật")


class KnitWarning(BaseModel):
    """Một cảnh báo theo bộ kiểm lỗi chung; ``rule`` là tên luật trong ``presets/check_rules.json``."""

    rule: str
    level: Literal["error", "warning", "info"]
    text: str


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
    place: Place | None = Field(None, description="Chỗ đặt hình chính nói trong câu")
    motif_size: Literal["nho", "to"] | None = Field(None, description="Cỡ hình chính nói bằng lời")
    motif_cm: float | None = Field(None, description="Cỡ hình chính nói bằng cm")
    motif_count: int | None = Field(None, description="Số hình chính nói trong câu")
    extras: list[ExtraMotif] = Field(default_factory=list, description="Hình khác còn muốn; lưới chưa vẽ nên cũng nằm trong unknown")
    asks: list[str] = Field(default_factory=list, description="Câu cần hỏi lại vì thiếu ý, mâu thuẫn hay trỏ tới thứ không có trong tin nhắn")
    knit: Knit | None = Field(None, description="Thông số kỹ thuật dệt nói trong câu")
    warnings: list[KnitWarning] = Field(default_factory=list, description="Cảnh báo dệt theo presets/check_rules.json")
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
