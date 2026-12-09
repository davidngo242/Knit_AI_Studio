"""AI mặc định: bộ luật + từ điển tiếng Việt, tất định, miễn phí, chạy trên máy.

Hiểu mô tả có dấu hoặc không dấu. Từ khóa được so trên dạng có dấu khi mô tả có dấu
(tránh nhầm "tim" với "tím"), và trên dạng bỏ dấu khi người dùng gõ không dấu.
"""

from __future__ import annotations

import re
import unicodedata

from app.ai.intent import (
    MOTIF_LABEL,
    PIECE_LABEL,
    Advice,
    DesignIntent,
    ExplainRequest,
    Understood,
)

PALETTES: dict[str, tuple[str, list[str]]] = {
    "navy": ("xanh navy", ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f"]),
    "noel": ("Noel đỏ–trắng–xanh lá", ["#b3262e", "#f5f1e6", "#2f6b3a", "#d9a441"]),
    "sea": ("tông biển", ["#1d4e89", "#f2f2ec", "#58a4b0", "#e9c46a"]),
    "bw": ("đen trắng", ["#1d1d1f", "#f5f5f0", "#8a8f98", "#4a4a4f"]),
    "pastel": ("pastel nhạt", ["#e9b8c8", "#fdf6e3", "#9cc9c9", "#b9a3dc"]),
    "forest": ("xanh rêu", ["#2f5d50", "#f0ead8", "#c9a227", "#8a3b2c"]),
    "earth": ("nâu đất", ["#6b4226", "#f1e6cf", "#c0392b", "#2c3e50"]),
}

# (từ khóa có dấu, mã) — thứ tự quan trọng: cụm dài trước cụm ngắn
MOTIF_WORDS: list[tuple[str, str]] = [
    ("bông tuyết", "snow"), ("hoa tuyết", "snow"), ("tuyết", "snow"), ("snowflake", "snow"),
    ("quả trám", "diamond"), ("kim cương", "diamond"), ("argyle", "diamond"), ("thoi", "diamond"),
    ("kẻ ngang", "stripe"), ("sọc", "stripe"), ("vằn", "stripe"), ("stripe", "stripe"),
    ("ca rô", "check"), ("caro", "check"), ("kẻ ô", "check"), ("ô vuông", "check"),
    ("trái tim", "heart"), ("tim", "heart"), ("heart", "heart"),
    ("hoa nhí", "flower"), ("bông hoa", "flower"), ("hoa", "flower"), ("flower", "flower"),
    ("logo", "text"), ("chữ", "text"),
]
PALETTE_WORDS: list[tuple[str, str]] = [
    ("giáng sinh", "noel"), ("noel", "noel"), ("christmas", "noel"),
    ("tông biển", "sea"), ("biển", "sea"),
    ("đen trắng", "bw"), ("trắng đen", "bw"),
    ("pastel", "pastel"), ("nhạt", "pastel"),
    ("xanh rêu", "forest"), ("rêu", "forest"),
    ("nâu đất", "earth"), ("đất", "earth"),
    ("navy", "navy"), ("xanh đậm", "navy"),
]
COLOR_WORDS: list[tuple[str, str, str]] = [  # (từ khóa, tên hiển thị, hex)
    ("xanh navy", "Xanh navy", "#1f3a5f"), ("xanh dương", "Xanh biển", "#1d4e89"),
    ("xanh biển", "Xanh biển", "#1d4e89"), ("xanh lá", "Xanh lá", "#2f6b3a"),
    ("xanh ngọc", "Xanh ngọc", "#58a4b0"), ("xanh rêu", "Xanh rêu", "#2f5d50"),
    ("đỏ đô", "Đỏ đô", "#8a1f2b"), ("đỏ", "Đỏ", "#b3362f"), ("trắng", "Trắng", "#f6f5ef"),
    ("đen", "Đen", "#1d1d1f"), ("vàng", "Vàng", "#d9a441"), ("kem", "Kem", "#efe6d2"),
    ("hồng", "Hồng", "#e9b8c8"), ("xám", "Xám", "#8a8f98"), ("ghi", "Xám", "#8a8f98"),
    ("nâu", "Nâu", "#6b4226"), ("cam", "Cam", "#e07b39"), ("tím", "Tím", "#9b7fcf"),
    ("be", "Be", "#d8c3a5"), ("navy", "Xanh navy", "#1f3a5f"),
]
# First match in list order wins: specific pieces come before the generic body words.
PIECE_WORDS: list[tuple[str, str]] = [
    ("bo cổ", "polo"), ("cổ polo", "polo"), ("polo", "polo"),
    ("bo tay", "cuff"), ("cổ tay", "cuff"), ("bo gấu tay", "cuff"), ("cuff", "cuff"),
    ("sát nách", "vest"), ("ba lỗ", "vest"), ("gi lê", "vest"), ("vest", "vest"), ("sleeveless", "vest"),
    ("cổ v", "vneck"), ("v-neck", "vneck"), ("cổ u", "uneck"), ("u-neck", "uneck"),
    ("thân trước", "front"), ("front", "front"),
    ("thân sau", "back"), ("back", "back"),
    ("tay áo", "sleeve"), ("sleeve", "sleeve"),
    ("nẹp", "placket"), ("placket", "placket"),
    ("bo gấu", "hemband"), ("gấu áo", "hemband"), ("hemband", "hemband"), ("hem band", "hemband"),
    ("khăn quàng", "scarf"), ("khăn", "scarf"), ("scarf", "scarf"),
    ("tự đặt khổ", "free"),
    ("cổ tròn", "body"), ("thân áo", "body"), ("áo len", "body"),
]
# Họa tiết người dùng hay nhắc nhưng engine chưa vẽ được: báo lại, không đoán bừa
UNSUPPORTED_MOTIFS = ["tuần lộc", "rồng", "con vật", "chim", "mèo", "chó", "cây thông", "người tuyết",
                      "zigzag", "ziczac", "chữ thập", "vặn thừng", "lá cây", "ngôi sao", "sao"]

NUMBER_WORDS = {"hai": 2, "ba": 3, "bốn": 4, "bon": 4, "2": 2, "3": 3, "4": 4}
VN_MARKS = re.compile(r"[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]")


def strip_accents(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.replace("đ", "d").replace("Đ", "D")


class _Text:
    """Mô tả đã chuẩn hóa; tìm từ khóa theo ranh giới từ, có/không dấu."""

    def __init__(self, raw: str):
        self.raw = raw
        self.low = unicodedata.normalize("NFC", raw).lower()
        self.accented = bool(VN_MARKS.search(self.low))
        self.hay = self.low if self.accented else strip_accents(self.low)
        self.used: list[tuple[int, int]] = []

    def find(self, word: str) -> re.Match | None:
        key = word if self.accented else strip_accents(word)
        for m in re.finditer(r"(?<![\w])" + re.escape(key) + r"(?![\w])", self.hay):
            if not any(a < m.end() and m.start() < b for a, b in self.used):
                return m
        return None

    def take(self, m: re.Match) -> str:
        self.used.append((m.start(), m.end()))
        return self.raw[m.start():m.end()] if len(self.raw) == len(self.hay) else m.group(0)


def _quoted_text(raw: str) -> str | None:
    m = re.search(r"[\"“”'‘’«](.+?)[\"“”'‘’»]", raw)
    if m:
        return m.group(1).strip()[:16] or None
    m = re.search(r"(?:chữ|chu|logo|tên|ten)\s+([A-Z0-9][A-Z0-9 &.\-]{1,15})(?![a-z])", raw)
    return m.group(1).strip() if m else None


def parse(text: str, base_motif: str | None = None) -> DesignIntent:
    t = _Text(text)
    out = DesignIntent()
    und: list[Understood] = []

    # chữ trong ngoặc
    quoted = _quoted_text(text)
    if quoted:
        out.text = quoted.upper()
        out.motif, out.motif_found = "text", True
        und.append(Understood(field="text", label=f"Chữ “{out.text}”", source=quoted))

    # hình mảnh (tìm trước họa tiết để "cổ tròn" không lẫn vào chữ "tròn")
    for word, piece in PIECE_WORDS:
        m = t.find(word)
        if m:
            out.piece = piece  # type: ignore[assignment]
            und.append(Understood(field="piece", label=PIECE_LABEL[piece], source=t.take(m)))
            break

    # màu đặt tên theo bộ (Noel, biển…)
    for word, pid in PALETTE_WORDS:
        m = t.find(word)
        if m:
            out.palette_id = pid
            und.append(Understood(field="colors", label=f"Bảng màu {PALETTES[pid][0]}", source=t.take(m)))
            break

    # họa tiết ("hoa văn" nghĩa là hoa văn nói chung, không phải hoa)
    while (m := t.find("hoa văn")) is not None:
        t.take(m)
    if not out.motif_found:
        for word, motif in MOTIF_WORDS:
            m = t.find(word)
            if m:
                out.motif, out.motif_found = motif, True  # type: ignore[assignment]
                und.append(Understood(field="motif", label=MOTIF_LABEL[motif], source=t.take(m)))
                break
    if not out.motif_found and out.palette_id == "noel":
        out.motif = "snow"
        und.append(Understood(field="motif", label="bông tuyết (gợi ý theo chủ đề Noel)", source="Noel"))
    if not out.motif_found and base_motif:
        out.motif = base_motif  # type: ignore[assignment]

    # màu lẻ: "nền đỏ", "trắng", "viền vàng"
    picked: list[tuple[int, str, str, bool]] = []  # (vị trí, tên, hex, là nền)
    for word, name, hexv in COLOR_WORDS:
        while (m := t.find(word)) is not None:
            t.take(m)
            before = t.hay[max(0, m.start() - 6):m.start()]
            is_bg = ("nền" if t.accented else "nen") in before
            if all(h != hexv for _, _, h, _ in picked):
                picked.append((m.start(), name, hexv, is_bg))
    picked.sort(key=lambda p: (not p[3], p[0]))

    base = list(PALETTES[out.palette_id or "navy"][1])
    if picked:
        names = [n for _, n, _, _ in picked][:4]
        if out.palette_id:
            # đã có bộ màu: đưa màu được nhắc (gần nhất trong bộ) lên đầu, giữ đúng tông của bộ
            order: list[str] = []
            for _, _, h, _ in picked:
                near = min(base, key=lambda b: _dist(b, h))
                if near not in order:
                    order.append(near)
            chosen = order + [h for h in base if h not in order]
        else:
            chosen = [h for _, _, h, _ in picked][:4]
            chosen += [h for h in base if h not in chosen][: 4 - len(chosen)]
        out.colors = chosen
        out.color_names = names
        und.append(Understood(field="colors", label="Màu: " + ", ".join(names),
                              source=", ".join(n.lower() for n in names)))
    if not out.colors:
        out.colors = base
        if not out.palette_id:
            und.append(Understood(field="colors", label="Bảng màu xanh navy (mặc định)", source=""))

    # cỡ kim
    m = re.search(r"\b(7|12)\s*g\b|kim\s*(7|12)\b", t.hay)
    if m:
        out.gauge = f"{m.group(1) or m.group(2)}G"  # type: ignore[assignment]
        und.append(Understood(field="gauge", label=f"Cỡ kim {out.gauge}", source=m.group(0)))

    # kích thước "40x8 cm", "40 x 8cm"
    m = re.search(r"(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(?:cm)?", t.hay)
    if m:
        w, h = (float(v.replace(",", ".")) for v in m.groups())
        if 5 <= w <= 90 and 3 <= h <= 90:
            out.width_cm, out.height_cm = w, h
            und.append(Understood(field="size", label=f"{_vn(w)} × {_vn(h)} cm", source=m.group(0)))

    # số màu "2 màu", "hai màu"
    for m in re.finditer(r"\b(\w+)\s*" + ("màu" if t.accented else "mau") + r"\b", t.hay):
        if m.group(1) in NUMBER_WORDS:
            out.n_colors = NUMBER_WORDS[m.group(1)]
            und.append(Understood(field="n_colors", label=f"{out.n_colors} màu sợi", source=m.group(0)))
            break

    # ý chưa hỗ trợ
    for word in UNSUPPORTED_MOTIFS:
        if t.find(word):
            out.unknown.append(word)

    out.understood = und
    strong = out.motif_found + bool(picked or out.palette_id)
    out.confidence = "cao" if strong == 2 and not out.unknown else ("trung bình" if strong else "thấp")
    return out


def _dist(a: str, b: str) -> int:
    pa = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    pb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return sum((x - y) ** 2 for x, y in zip(pa, pb))


def _vn(x: float) -> str:
    return (f"{x:g}").replace(".", ",")


# ---------------- tư vấn lỗi ----------------

def explain(req: ExplainRequest) -> Advice:
    g = req.gauge
    where = ""
    if req.row is not None and req.needle is not None:
        where = f" (ví dụ hàng {req.row}, kim {req.needle})"
    if req.kind == "float":
        lim = req.limit or (4 if g == "7G" else 6)
        return Advice(
            title=f"{req.count} đoạn sợi ngầm dài hơn {lim} mũi{where}",
            why=("Ở dệt Jacquard, màu không dệt trong đoạn đó chạy ngầm phía sau thành sợi nổi (float). "
                 f"Float dài hơn {lim} mũi dễ móc vào tay, ngón khi mặc và làm vải co rúm, lệch hình."),
            fix=["Bấm “Để AI chèn mũi bắt sợi”: engine chia đều mũi bắt sợi (mã 11) vào giữa đoạn dài, "
                 "không đặt hai mũi liền nhau.",
                 "Hoặc giảm số màu, tăng độ sạch nhiễu để mảng màu liền hơn.",
                 "Mặt sau Birdseye/Ladder (tab Cấu hình) cũng hết float nhưng vải dày hơn."],
            machine_note=f"Ngưỡng {lim} mũi cho {g} là số tạm, chờ thợ máy xác nhận (P1 câu 5).",
        )
    if req.kind == "adjacent_tuck":
        return Advice(
            title=f"{req.count} chỗ hai mũi bắt sợi liền nhau{where}",
            why="Hai mũi bắt sợi (tuck) cạnh nhau làm vòng sợi dồn trên cùng một vùng kim, vải dễ thủng hoặc nổi cục.",
            fix=["Chuyển sang Chuyên sâu, xem lớp mũi, đổi một trong hai ô về mã 1 (dệt mặt phải).",
                 "Bấm dòng trong bảng Locate để nhảy đúng vị trí."],
            machine_note="Khoảng cách tối thiểu giữa hai mũi bắt sợi cần thợ máy xác nhận theo sợi thực tế.",
        )
    if req.kind == "row_colors":
        return Advice(
            title=f"Có hàng dùng {req.value} màu, vượt {req.limit} cò sợi",
            why="Mỗi màu trong một hàng cần một cò (bộ dẫn sợi) chạy qua. Máy không đủ cò thì không dệt được hàng đó.",
            fix=["Giảm thanh “Số màu sợi” ở tab Chỉnh nhanh.", "Tô lại các chấm màu lẻ trong hàng đó bằng màu nền."],
            machine_note="Số cò thật của máy chờ khảo sát (P1 câu 4).",
        )
    if req.kind == "rib":
        return Advice(
            title=f"Bo 1×1 lệch {req.count} mũi",
            why="Bo 1×1 cần mặt phải và mặt trái xen kẽ từng kim; lệch thứ tự thì bo không co giãn đều.",
            fix=["Đặt lại mẫu con “Bo 1×1” lên hàng bo.", "Hoặc sửa từng mũi ở Chuyên sâu (mã 1 và 2 xen kẽ)."],
        )
    if req.kind == "bed_width":
        return Advice(
            title=f"Lưới {req.value} kim vượt khổ máy {req.limit} kim",
            why="Khổ kim của máy có hạn; lưới rộng hơn sẽ không nạp được.",
            fix=["Quay lại bước 3, giảm chiều rộng.", "Hoặc chia thành hai mảnh ghép."],
        )
    if req.kind == "small_cluster":
        return Advice(
            title=f"{req.count} cụm màu lẻ nhỏ",
            why="Cụm vài mũi lẻ khó dệt đẹp và tạo float quanh nó.",
            fix=["Tăng thanh “Độ sạch nhiễu”.", "Hoặc dùng bút tô lại bằng màu xung quanh."],
        )
    return Advice(
        title="Định dạng BMP chưa nạp thử trên máy",
        why="Mỗi phần mềm máy (APEX3, HQ-PDS, Raynen) đọc BMP hơi khác nhau: hướng ảnh, mã màu bắt đầu từ 0 hay 1.",
        fix=["Nạp thử 1 mẫu nhỏ trước khi chạy hàng.", "Ghi lại kết quả vào spec mục P3 để chốt cấu hình xuất."],
    )
