"""Đọc cả lời nhắn như một người nghe: bỏ chuyện ngoài lề, theo các lần đổi ý, hiểu chỗ nói trỏ lại, rồi mới lấy
hình chính, hình phụ, chỗ đặt, cỡ và số hình. Chạy giữa ``phrases`` (sửa lỗi gõ, tên màu) và ``rules.parse``.

Cách làm: cắt câu thành từng vế, ghi mọi *ý* có trong vế (hình, màu nền, màu hình, cỡ kim, mảnh, chỗ đặt) theo thứ tự
nói. Mỗi vế có thể xóa ý nói trước ("bỏ gấu", "thôi đổi thành cáo", "quay lại cái ban đầu"). Còn lại cuối câu là ý
người nói chốt. Câu không có lần đổi ý nào và chỉ một hình thì trả về nguyên văn, bộ luật phía sau đọc như cũ.

Điều gì câu nói không đủ, mâu thuẫn, hay trỏ tới thứ không có trong tin nhắn thì ghi vào ``asks`` để hỏi lại, không
đoán. Mẫu từ ở :data:`P` được xuất cho bản JS trên tab Bộ não AI, nên thêm cách nói ở đó là đủ.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from functools import lru_cache

from app.ai import rules

M = "[\ue000-\ue0ff]"  # chữ cần dệt đã che (phrases._mask)
_W = r"[^\W\d_]+"

# ---------------- mẫu từ (có dấu; câu không dấu tự bỏ dấu) ----------------
P: dict[str, str] = {
    # vế nói chuyện mua bán, giao hàng, kể chuyện: bỏ, trừ khi vế đó tả hoa văn
    "business": r"(?<!\w)(?:giao|ship|shipper|báo giá|giá|hoá đơn|hóa đơn|chuyển khoản|đặt cọc|tiền|địa chỉ|đường(?!\s+(?:viền|gấp|kẻ|sọc|zigzag|chéo|nét|lượn|diềm))|phường|quận|số lượng|đơn hàng|trả lại|chỗ đậu"
                r"|hẹn|gặp|gọi|nhắn|size|bác sĩ|siêu âm|đi công tác|họp|huỷ|hủy|trễ|đặt áo|khen|\d+k)(?!\w)",
    "design": r"(?<!\w)(?:hình|họa tiết|hoạ tiết|hoa văn|nền|dệt|chữ|sọc|giữa ngực|ngực trái|ngực phải)(?!\w)|MASK",
    # đồ khác, không phải món cần dệt: màu trong vế đó không phải màu sợi
    "other_thing": r"(?<!\w)(?:áo thun(?=\s+(?:bên|của))|quần|phòng|tường|sơn|xe|giày|tóc|bảng màu|huy hiệu|váy)(?!\w)",
    "past": r"(?<!\w)(?:hôm trước|lần trước|đợt trước|năm ngoái|bên cũ|bản cũ|mẫu cũ|lô vừa rồi|lô trước|hồi trước|trước đây)(?!\w)",
    "now": r"(?<!\w)(?:lần này|bản này|giờ|năm nay|đợt này|mẫu này|bây giờ)(?!\w)",
    # chê ý vừa nói: chỉ là lý do, không phải ý mới
    "complain": r"(?<!\w)(?:chán|chê|quê|rối mắt|đụng hàng|cụt lủn|cụt|con nít quá|buồn quá|chật|nhàm|sến|không chịu|không thích|chìm mất|ai mặc|lần trước|dày quá|khó coi|đừng(?!\s+(?:có|cho|dùng|lấy|pha|xài|để)(?!\w)))(?!\w)",
    "wish_of_other": r"(?<!\w)(?:có người|người thì|đứa thì|chồng|vợ|mẹ|bố|ba|sếp|khách|phụ huynh)(?!\w)[^,.;]*(?<!\w)(?:đòi|bảo|muốn|chê)(?!\w)",
    "decide": r"(?<!\w)(?:chốt(?:\s+(?:lại|là))*|quyết định(?:\s+là)?|cuối cùng(?:\s+(?:là|thì))?|tóm lại(?:\s+là)?|nói chung(?:\s+là)?)\s*:?(?=\s*\S)",
    "undecided": r"(?<!\w)(?:chốt[^,.;]*sau|chưa chốt|chưa biết chọn|để (?:chị|anh|em|mình) nghĩ|chốt con nào|tính sau rồi báo)(?!\w)",
    # đổi ý
    "turn": r"^\s*(?:(?:ủa|vậy|không|khong|à|á|ờ|ừ|ah|wen|quên|khoan|thôi|mà|hay là|hay|í|ấy|nhầm|xin lỗi)\s*)+",
    "revert": r"(?<!\w)(?:quay (?:lại|về)|trở (?:lại|về)|về lại|lấy lại|giữ lại|dùng lại|như)\s+(?:với\s+)?(?:cái|câu|màu|hình|mẫu|ý|con|bản)?\s*(?:ban đầu|lúc đầu|đầu tiên|đầu|hồi nãy|lúc nãy)(?!\w)",
    "back_to": r"(?<!\w)(?:quay (?:lại|về)|trở (?:lại|về)|về lại|về|lấy lại|thả|giữ)(?!\w)",
    "drop": r"(?<!\w)(?:bỏ|bớt|xóa|xoá|gỡ|khỏi)(?!\w)(?!\s+(?:qua|vào|vô|lên)(?!\w))",
    "drop_last": r"(?<!\w)bỏ\s*(?:luôn|hết|đi|ra)*\s*$",
    "to": r"(?<!\w)(?:đổi|thay|chuyển|sửa)(?!\w)",
    "into": r"(?<!\w)(?:thành|sang|qua|bằng|lấy|về)(?!\w)",
    "same_colour": r"(?<!\w)(?:màu (?:y vậy|vẫn vậy|như cũ|giữ nguyên|y chang|y như vậy)|vẫn màu đó|giữ màu)(?!\w)",
    "only_last": r"(?<!\w)(?:mình|chỉ|lấy|giữ)\s+(?:con|cái|hình)\s+sau(?:\s+thôi)?(?!\w)",
    "invert": r"(?<!\w)(?:đảo(?:\s+(?:lại|ngược))?\s+màu|ngược màu|đổi ngược màu|đảo màu)(?!\w)",
    # nói trỏ theo thứ tự
    "ordinal": r"(?<!\w)(?:con|cái|hình|hàng|chiếc)\s+(?:ở\s+|thứ\s+|đứng\s+)*(đầu tiên|đầu|nhất|hai|nhì|ba|giữa|tư|cuối cùng|cuối|chót)(?!\w)",
    "others": r"(?<!\w)(?:(?:mấy|các|hai|những)\s+(?:cái|con|hình)\s+(?:kia|còn lại)|còn lại)(?!\w)",
    "main": r"(?<!\w)(?:(?:hình\s+|nhân vật\s+)?chính(?!\s+(?:giữa|xác|tả))|làm chủ đạo)(?!\w)",
    "respectively": r"(?<!\w)(?:màu\s+)?lần lượt(?!\w)",
    "pronoun": r"(?<!\w)(?:nó|con đó|cái đó|hình đó|cái này|con này)(?!\w)",
    "ground_same": r"(?<!\w)nền(?:\s+\w+){0,3}?\s+(?:cùng|giống|theo|trùng)\s+(?:màu\s+)?(?:với\s+|của\s+)?",
    "lighter": r"(?<!\w)nền(?:\s+\w+){0,3}?\s+(?:sáng|nhạt|lợt)\s+hơn(?!\w)",
    "darker": r"(?<!\w)nền(?:\s+\w+){0,3}?\s+(?:tối|đậm|sẫm)\s+hơn(?!\w)",
    # thứ nằm ngoài tin nhắn
    "outside": r"(?<!\w)(?:y như|y chang|y hệt|y xì|giống|như|theo|lấy|làm lại|gấp \w+)(?!\w)[^,.;]*?(?<!\w)(?:mẫu trước|mẫu hôm|lần trước|hôm trước|hôm nọ|hôm qua|hôm bữa|bữa trước|bữa nọ|bữa qua|hồi sáng|hôm kia|mẫu cũ|hình anh gửi|hình em gửi|hình chị gửi|đợt trước)(?!\w)",
    # điều kiện
    "if": r"(?<!\w)(?:nếu|trường hợp|hễ)(?!\w)",
    "else": r"(?<!\w)(?:không thì|không \w+ thì|ngược lại|còn không)(?!\w)",
    "then": r"(?<!\w)thì(?!\w)",
    "broken": r"(?<!\w)(?:đang sửa|hỏng|hư|hết|bận|kẹt)(?!\w)",
    # trơn, không hình
    "plain": r"(?<!\w)(?:trơn|không (?:có\s+)?(?:hình|họa tiết|hoạ tiết|hoa văn)|khỏi (?:hình|thay con gì))(?!\w)",
    # chỗ đặt
    "at_left": r"(?<!\w)(?:(?:bên\s+)?ngực\s+(?:bên\s+)?trái|bên trái ngực)(?!\w)",
    "at_right": r"(?<!\w)(?:(?:bên\s+)?ngực\s+(?:bên\s+)?phải|bên phải ngực)(?!\w)",
    "at_row": r"(?<!\w)(?:một hàng(?:\s+ngang)?|hàng ngang|chạy ngang|xếp ngang|thành hàng|một dãy|dãy|vắt qua ngực)(?!\w)",
    "at_all": r"(?<!\w)(?:(?:rải|phủ|kín|dày|trải)\s*(?:đều|kín|khắp|hết|cả|toàn)?(?:\s+(?:hết|cả|khắp))?\s+(?:áo|thân|mặt|người|vải|khăn|từ)|rải kín|rải đều|phủ kín|phủ đều|khắp (?:áo|thân)|kín (?:áo|cả áo)|all over|toàn thân|lặp kín)(?!\w)",
    "at_hem": r"(?<!\w)(?:(?:ngay\s+)?(?:trên|sát|gần|dưới)\s+(?:gấu|lai)(?:\s+áo)?|(?:nằm|đặt|để)\s+(?:ở\s+)?gấu áo)(?!\w)",
    "at_middle": r"(?<!\w)(?:(?:chính\s+)?giữa\s+(?:lưng|thân|khăn|tay|mảnh)|chính giữa(?!\s+ngực))(?!\w)",
    "at_chest": r"(?<!\w)(?:(?:chính\s+|ngay\s+)?giữa\s+ngực|trước ngực|ngay ngực|ngực áo)(?!\w)",
    # cỡ, số
    "big": r"(?<!\w)(?<!không )(?<!không quá )(?:to|bự|lớn|khổng lồ)(?!\s+(?:gấp|bằng|nhất|chừng|cỡ|quá|dần))(?!\w)",
    "small": r"(?<!\w)(?:nhỏ|nhỏ xíu|bé|bé xíu|li ti|tí hon|mini)(?!\s+(?:dần|hơn|tuổi|gái|trai|nhà|đang|thích|đòi|mặc))(?!\w)",
    "tall": r"(?<!\w)(?:cao|ngang|dài|cỡ|to|rộng|khoảng|chừng|tầm)\s+(?:(?:cỡ|chừng|khoảng|tầm|độ|là|bề ngang)\s+)*(\d+(?:[.,]\d+)?)\s*(?:cm|phân)(?!\w)",
    "ratio": r"(?<!\w)(?:to|lớn|cao|dài|bự)\s+gấp\s+(đôi|hai|ba|rưỡi)(?!\w)",
    "fraction": r"(?<!\w)(?:(nửa)|(\d)/(\d))\s+(?:bề|chiều)\s+(rộng|ngang|dài|cao)(?!\w)",
    "count": r"(?<!\w)(\d{1,2}|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)\s+(?:con|bông|cái|ngôi|hình|trái|quả|chú|chiếc)?\s*$",
}
NUM = {"một": 1, "hai": 2, "ba": 3, "bốn": 4, "năm": 5, "sáu": 6, "bảy": 7, "tám": 8, "chín": 9, "mười": 10}
ORDER = {"đầu tiên": 0, "đầu": 0, "nhất": 0, "hai": 1, "nhì": 1, "ba": 2, "tư": 3, "giữa": None, "cuối cùng": -1, "cuối": -1, "chót": -1}
P |= {
    "at_side": r"(?<!\w)(?:bên|qua|sang)\s+(trái|phải)(?!\w)(?!\s+(?:là|nhé không))",
    "only": r"(?<!\w)(?:chỉ|mỗi)\s+(?:để|còn|giữ|lấy|cần|làm|dệt)(?!\w)",
    "head": r"(?<!\w)(?:nếu|hết|không|dưới|trên|từ|kịp|con trai|con gái|người lớn|trẻ em|tối|sáng|khi|trường hợp|hễ|còn|trai|gái)(?!\w)",
    "gauge_if": r"(?<!\w)(?:nếu\s+|còn\s+|mà\s+)*(?:(?:chạy|máy|làm|dệt|lên|dùng)\s+)*((?:7|12)G)\s+thì(?!\w)",
    "each_side": r"(?<!\w)mỗi\s+(?:bên|đầu|góc)\s+(?:thêm\s+|có\s+)*(\d{1,2}|một|hai|ba|bốn|năm)(?!\w)",
    "just_one": r"(?<!\w)(?:chỉ|đúng|duy nhất|mỗi)\s+(?:đúng\s+|có\s+)*(?:một|1)\s+(?:con|bông|cái|hình|ngôi|trái|quả)(?!\w)|(?<!\w)duy nhất(?!\w)",
    "allowed": r"(?<!\w)chỉ\s+(?:được|dùng|cho phép|xài|có)(?:\s+(?:màu|hai màu|2 màu))*\s+(CW)(?:\s*(?:,|và|với|hoặc)\s*(CW))+",
    "n_colours": r"(?<!\w)(hai|ba|bốn|2|3|4)\s+màu(?!\w)(?!\s+khác)",
    "aside": r"(?<!\w)(?:chạy riêng|khỏi tính|tính sau|để sau|khỏi làm|làm sau|để trơn)(?!\w)",
    "vague": r"(?<!\w)(?:hình|dệt cái gì|con vật|họa tiết gì|mẫu gì|cái gì)(?!\w)",
    "row_plain": r"(?<!\w)hàng(?!\w)",
    # tên riêng, cách đặt tên: chữ trong đó không phải màu hay hình
    "proper": r"(?<!\w)(?<!chữ )(?<!tên )(?<!logo )(?:quán|tiệm|công ty|cửa hàng|nhà hàng|trường|hãng|shop|xưởng)\s+(\w+)(?:\s+(\w+))?(?:\s+(\w+))?",
    "naming": r"(?<!\w)(?:đặt tên(?:\s+\w+)?(?:\s+là)?|tên nó là|gọi nó là|gọi là)\s+(\w+)(?:\s+(\w+))?",
    "same_ground": r"(?<!\w)(?:nền|áo|khăn)(?:\s+(?:cũng|lấy|làm|thì))*\s+màu\s+(?:đó|đấy|ấy|này|vậy)(?!\w)",
    "text_wanted": r"(?<!\w)(?:dệt|in|thêu|ghi|có|để)\s+(?:tên|chữ)(?!\w)",
    "attached": r"(?<!\w)(?:đính|gắn|đơm|kết)\s+(?:thêm\s+)?(?:cái\s+)?(?:nơ|cúc|nút|hạt|cườm|đá)(?!\w)",
    "wool": r"(?<!\w)(?:lông|len|sợi|vải|da|mật|dạ)\s+$",
    "under": r"(?<!\w)(?:dưới|ở góc|phía sau|nhỏ)(?!\w)",
}
P["order"] = r"(?<!\w)(?:làm|dệt|đặt|may|cần|muốn|cho\s+(?:chị|anh|em|mình|tui|tôi|cô|chú))(?!\w)"
LONG = 4   # từ mấy vế trở lên thì đọc theo lượt nói, câu ngắn để bộ luật cũ đọc
PLACES = ("at_left", "at_right", "at_row", "at_all", "at_hem", "at_middle", "at_chest")
PLACE_ID = {"at_left": "nguc_trai", "at_right": "nguc_phai", "at_row": "hang_ngang", "at_all": "rai_kin", "at_hem": "tren_gau",
            "at_middle": "giua_than", "at_chest": "giua_nguc"}
# Tên một chữ còn nghĩa khác: chỉ là hình khi đứng sau "con", "cái", "hình"...
AMBIGUOUS = frozenset("bông bò cây móc nhà cân cặp kéo trống thang quạt tàu bơ phao cúp khóa nho dù quà ghe bow box cap cd ring key pen seal slide "
                      "spiral target train tower window wave wheel home present hen nai cu hoa tim sao gương giỏ rổ lửa tháp heart star cáo cua "
                      "trăng cú chuối búa dứa nơ báo ong".split())
SHORT = {"sao": "ngôi sao", "tim": "trái tim", "hoa": "bông hoa", "cú": "cú mèo", "hình tim": "trái tim", "hình sao": "ngôi sao"}
CUES = frozenset("con cái chiếc chú hình ông ngôi trái quả cây bông cục logo đôi".split())
SPECIES = "mai cúc sen lan ly đào súng sứ sữa tulip lavender".split()
NOT_BEAST = frozenset("màu lại duy mới còn số máy giường mắt mũi thú vật kéo nữa nọ chật kế lắm hết rồi cưng nào ấy khác thì cũng to nhỏ lớn bự nằm đứng chạy là có hay sau thôi vẫn trai gái nít em anh chị nhỏ mình tôi bé nhà gì vật người này kia đó số hôm sau trước đầu cuối thứ giữa nào một mẫu ở mấy vừa đường".split())
GARMENT_BEFORE = frozenset("bo lai sát trên dưới gần cổ quanh xuống tới".split())   # "bo gấu", "sát gấu", "cổ tim": không phải con gấu, trái tim
EXTRA_NAMES = ("bông lúa", "chuồn chuồn", "ốc sên", "con ốc", "dơi", "nhím", "cá chép", "con công", "dãy núi", "bò cạp", "bọ rùa", "cà kheo",
               "chiếc lá", "cá sấu", "hà mã", "tê giác", "báo", "chim én", "chim bồ câu", "phượng hoàng", "sư tử", "gấu trúc", "cú mèo", "mặt nạ", "đầu lâu", "xe đạp", "cối xay gió", "con diều", "cánh diều", "nón lá", "đèn ông sao",
               "ông già noel", "thiên thần", "con mực", "bạch tuộc", "cá ngựa", "sao biển", "con công", "hải mã", "chuồn chuồn kim", "bọ cánh cứng", "con dế", "châu chấu",
               "con tằm", "bông gòn", "cây tre", "cây dừa", "lá dừa", "lá phong", "lá me", "chùm nho", "trái ớt", "bông súng", "tia chớp", "vương miện", "mặt cười", "bàn chân", "bàn tay",
               "mái nhà", "cầu vồng", "ngọn núi", "chong chóng", "cánh chim", "đôi cánh", "móng ngựa", "bánh lái", "con sứa")


@dataclass
class Said:
    """Một ý trong câu: ``kind`` là fig, text, ground, col, gauge, piece, place."""

    kind: str
    value: str
    a: int
    b: int
    clause: int
    alive: bool = True
    owner: "Said | None" = None    # màu của hình nào
    lost: bool = False             # màu bỏ theo hình, không phải tự bị bỏ


@dataclass
class Extra:
    name: str
    place: str | None = None


@dataclass
class Reading:
    text: str                       # câu còn lại cho bộ luật
    active: bool = False            # True: hình chính lấy theo ``main``
    main: str | None = None         # tên hình chính, hay chữ đã che
    plain: bool = False
    extras: list[Extra] = field(default_factory=list)
    place: str | None = None
    size: str | None = None
    cm: float | None = None
    count: int | None = None
    asks: list[str] = field(default_factory=list)
    colours: list[str] = field(default_factory=list)  # mọi màu còn muốn, nền trước
    vague: str = ""                 # câu hỏi khi không biết dệt gì
    quoted: list[str] = field(default_factory=list)  # chữ cần dệt có trong câu


# ---------------- tìm ý ----------------

def _rx(name: str, accented: bool) -> re.Pattern:
    from app.ai import phrases

    return phrases._rx(P[name], accented)


@lru_cache(maxsize=2)
def _names(accented: bool) -> dict[str, str]:
    """Mọi cách gọi hình → tên hiển thị: từ của bộ luật, kho dựng sẵn, hình Bộ não tự vẽ, 289 biểu tượng."""
    from app.ai import freeform
    from app.library import motifs
    from engine import motif_draw, motif_icons

    flat_colours = {rules.strip_accents(w) for w, *_ in rules.COLOR_WORDS}
    out: dict[str, str] = {}
    words = [w for w, m in rules.MOTIF_WORDS if m != "text" and w not in ("vằn", "hoa tuyết", "tuyết")] + ["hoa tuyết"]
    words += [w for w in rules.UNSUPPORTED_MOTIFS if w != "con vật"] + rules.WHOLE_MOTIFS + ["bông"] + [f"hoa {x}" for x in SPECIES] + [f"bông {x}" for x in SPECIES] + [n for _, n, *_ in motifs.GRID_SEEDS] + list(EXTRA_NAMES)
    words += [a for p in motif_draw.PICTOGRAMS for a in p.aliases] + [a for i in motif_icons.all_icons() for a in i.aliases]
    words += [a for g in motifs.CONCEPTS if any(w in g for w in ("ngôi sao", "zigzag", "chấm bi", "chữ thập", "cây thông")) for a in g]
    colours = {w for w, *_ in rules.COLOR_WORDS} | {w for w, _ in rules.PALETTE_WORDS} | {w for w, _ in rules.PIECE_WORDS}
    for w in words:
        w = w.lower()
        if w in colours or len(w) < 2 or freeform.is_garment(w):
            continue
        if not accented and rules.strip_accents(w).split()[0] in flat_colours:
            continue  # "den co" là đen có, không phải đền cổ
        out.setdefault(w if accented else rules.strip_accents(w), w)
    return out


def _figures(s: str, accented: bool) -> list[tuple[str, int, int]]:
    """(tên, đầu, cuối) mọi hình trong ``s``, cụm dài trước, kể cả "con" + tên lạ."""
    f = (lambda x: x) if accented else rules.strip_accents
    names, weak, cues = _names(accented), {f(w) for w in AMBIGUOUS}, {f(w) for w in CUES}
    ws = [(m.group().lower(), m.start(), m.end()) for m in re.finditer(r"[^\W_]+(?:-[^\W_]+)*", s)]
    glued = lambda i, n: all(s[ws[k][2]:ws[k + 1][1]].strip() == "" for k in range(i, i + n - 1))  # noqa: E731
    out, i = [], 0
    while i < len(ws):
        hit = None
        for n in range(min(5, len(ws) - i), 0, -1):
            part = " ".join(w for w, *_ in ws[i:i + n])
            if part not in names or not glued(i, n):
                continue
            if part.endswith((" bông", " bong")) and i + n < len(ws) and ws[i + n][0] in ("tuyết", "tuyet"):
                continue  # "bo gấu bông tuyết" là bo gấu có bông tuyết
            before = ws[i - 1][0] if i and glued(i - 1, 2) else ""
            if not accented and n > 1 and len(part) < 7 and before not in cues and not part.startswith("con "):
                continue  # "co le" không dấu là có lẻ, không phải cờ lê
            near = s[ws[i][2]:ws[i][2] + 30] if n == 1 else ""
            if n == 1 and accented and part in ("hoa", "tim", "sao") and before not in cues and before != "cổ" and (
                    part == "tim" or _colour_at(near.lstrip(), 0, accented) or part == "hoa" and before in ("", "có", "in", "dệt", "thêu", "bông")
                    and not re.match(r"\s*(?:văn|tiết|mắt|cả|hồng)", near)):
                hit = (SHORT[part], n)
                break
            if n == 1 and part == "bông" and re.match(r"\s*(?:to|bự|lớn|nhỏ|màu|năm cánh|bốn cánh)(?!\w)", near):
                hit = ("bông hoa", n)
                break
            if n == 1 and _rx("wool", accented).search(s[:ws[i][1]]) or part == "gấu" and re.match(r"\s*(?:áo|tay|quần)(?!\w)", near):
                continue
            if n == 1 and (part in weak or not accented and len(part) < 6) and before not in cues and rules.strip_accents(before) not in ("thanh", "bang", "thay") or before in {f(w) for w in GARMENT_BEFORE} and n == 1:
                continue
            hit = (names[part], n)
            break
        if not hit and ws[i][0] == "con" and i + 1 < len(ws) and glued(i, 2):
            w = ws[i + 1][0]
            if w not in {f(x) for x in NOT_BEAST} and w.isalpha() and not _colour_at(s, ws[i + 1][1], accented):
                hit = (w, 2)
        if not hit:
            i += 1
            continue
        a, name = i, hit[0]
        while a and ws[a - 1][0] in cues and glued(a - 1, 2) and not (a > 1 and rules.strip_accents(ws[a - 2][0]) in ("nguc", "ben", "phia")):  # "ngực trái quả dâu"
            a -= 1
        name = re.sub(r"^(?:con|chú|cái|chiếc|ông)\s+", "", name)
        name = SHORT.get(name, re.sub(r"^(cây thông|cay thong) noel$", r"\1", name))
        out.append((re.sub(r"^bông (?=(?:" + "|".join(SPECIES) + r")$)", "hoa ", name), ws[a][1], ws[i + hit[1] - 1][2]))
        i += hit[1]
    return out


def _colour_at(s: str, at: int, accented: bool) -> re.Match | None:
    from app.ai import phrases

    return phrases._rx("CW", accented).match(s, at)


@lru_cache(maxsize=2)
def _piece_rx(accented: bool) -> re.Pattern:
    from app.ai import phrases

    words = [w for w, _ in rules.PIECE_WORDS] + list(phrases.PIECE_PHRASES) + ["cổ tim"]
    if not accented:
        words = [rules.strip_accents(w) for w in words if w != "cổ tim"]
    return re.compile(r"(?<!\w)(?:" + "|".join(re.escape(w) for w in sorted(set(words), key=lambda w: (-len(w), w))) + r")(?!\w)", re.I)


def _mentions(s: str, a: int, b: int, k: int, accented: bool) -> list[Said]:
    """Các ý trong vế ``s[a:b]``, theo thứ tự nói."""
    from app.ai import phrases

    out: list[Said] = []

    def add(kind: str, value: str, x: int, y: int) -> None:
        if not any(m.a < y and x < m.b for m in out):
            out.append(Said(kind, value, x, y, k))

    cut = s[:b]
    for name in PLACES:
        for m in _rx(name, accented).finditer(cut, a):
            add("place", PLACE_ID[name], *m.span())
    for m in _rx("at_side", accented).finditer(cut, a):
        add("place", "nguc_trai" if rules.strip_accents(m.group(1).lower()) == "trai" else "nguc_phai", *m.span())
    for m in re.finditer(M, cut[a:]):
        add("text", m.group(), a + m.start(), a + m.end())
    for name, x, y in _figures(cut[a:], accented):
        add("fig", name, a + x, a + y)
    for m in phrases._rx(r"(?<!\w)nền(?:\s+(?:đổi|qua|sang|thành|thì|là|vẫn|để|lấy|chọn|dùng|làm|đậm|chắc|chắn|len|vải|áo|màu|trời|tông)){0,4}\s+(CW)", accented).finditer(cut, a):
        add("ground", m.group(1).lower(), *m.span())
    for m in _piece_rx(accented).finditer(cut, a):
        add("piece", m.group().lower(), *m.span())
        if any(o.kind == "place" and o.value in ("rai_kin", "giua_than") and o.a <= m.start() < o.b for o in out):
            out.append(Said("piece", m.group().lower(), *m.span(), k))
    for m in phrases._rx(r"(?<!\w)(?:áo|khăn|mũ|nón|gi lê|váy|thân trước|thân sau|tay áo|nẹp|bo cổ|bo tay|bo gấu)(?:\s+(?:len|cổ|tròn|tim|polo|quàng|áo|cardigan|khoác|dài|nữ|nam|màu)){0,4}\s+(CW)", accented).finditer(cut, a):
        if not any(o.kind in ("fig", "text") and m.start() < o.a < m.end() for o in out):
            add("wear", m.group(1).lower(), *m.span(1))
    for m in phrases._rx(r"(?<!\w)(?:màu\s+)?(CW)", accented).finditer(cut, a):
        add("col", m.group(1).lower(), *m.span())
    for m in re.finditer(r"(?<!\w)(?:7|12)G(?!\w)", cut[a:]):
        add("gauge", m.group(), a + m.start(), a + m.end())
    out.sort(key=lambda m: m.a)
    figs = [m for m in out if m.kind in ("fig", "text")]
    for c in (m for m in out if m.kind == "col"):
        before = [f for f in figs if f.b <= c.a and not any(o.kind in ("ground", "piece") and f.b <= o.a < c.a for o in out)]
        c.owner = before[-1] if before else None
    return out


# ---------------- theo các lần đổi ý ----------------

def _clauses(s: str) -> list[tuple[int, int, int]]:
    """(đầu, cuối, câu thứ mấy) của từng vế."""
    out, a, sent = [], 0, 0
    for m in re.finditer(r"(?<!\d)[.,;:!?…\n]+|[.,;:!?…\n]+(?!\d)|\s+(?=(?:mà|nhưng|chứ|còn|rồi mới)\s)", s):
        if s[a:m.start()].strip():
            out.append((a, m.start(), sent))
        sent += bool(re.search(r"[.!?…\n]", m.group()))
        a = m.end()
    if s[a:].strip():
        out.append((a, len(s), sent))
    return out


def _blank(s: str, a: int, b: int) -> str:
    return s[:a] + " " * (b - a) + s[b:]


def _story(s: str, accented: bool) -> str:
    """Bỏ các vế ngoài lề: giao hàng, giá, chuyện cũ, lời chê ý vừa nói, ý của người khác đã bị gạt."""
    has = lambda n, t: bool(_rx(n, accented).search(t)) and (accented or n != "business" or bool(re.search(r"(?<!\w)(?:ship|bao gia|chuyen khoan|dat coc|hoa don)(?!\w)", t)))  # noqa: E731
    for name in ("proper", "naming"):  # "quán Vàng Anh", "đặt tên là Đen"
        for m in _rx(name, accented).finditer(s):
            for g in range(1, (m.lastindex or 0) + 1):
                if not m.group(g)[:1].isupper():
                    break
                s = _blank(s, *m.span(g))
    if m := _rx("attached", accented).search(s):  # "đính nơ": phụ kiện khâu thêm
        s = _blank(s, *m.span())
    cl = _clauses(s)
    for i, (a, b, sent) in enumerate(cl):
        t = s[a:b]
        nxt = s[cl[i + 1][0]:cl[i + 1][1]] if i + 1 < len(cl) and cl[i + 1][2] == sent else ""
        if has("business", t) and not has("design", t):
            s = _blank(s, a, b)
        elif has("outside", t):
            continue
        elif has("past", t) and not has("now", t):
            s = _blank(s, a, b)
        elif has("wish_of_other", t) and (re.match(r"\s*(?:xong\s+)?(?:rồi\s+)?(?:có người|co nguoi)", t, re.I) or has("complain", nxt)):
            s = _blank(s, a, b)
        elif has("other_thing", t) and not has("design", t):
            for m in _mentions(s, a, b, i, accented):
                if m.kind == "col":
                    s = _blank(s, m.a, m.b)
        elif (m := _rx("complain", accented).search(s, a, b)):
            for x in _mentions(s, a, m.start(), i, accented) + _mentions(s, m.end(), b, i, accented):
                if x.kind != "ground" or not has("wish_of_other", t):
                    if not (_rx("drop", accented).search(s, a, x.a) or _rx("to", accented).search(s, a, x.a)):
                        s = _blank(s, x.a, x.b)
    return s


def _branches(s: str, accented: bool, asks: list[str]) -> str:
    """"Nếu 7G thì A, còn 12G thì B": biết máy nào thì giữ nhánh đó; chưa biết thì bỏ cả hai và hỏi."""
    heads = list(_rx("gauge_if", accented).finditer(s))
    if heads:
        ends = []
        for i, h in enumerate(heads):
            stop = heads[i + 1].start() if i + 1 < len(heads) else next((m.start() for m in re.finditer(r"[.!?\n]", s[h.end():])), len(s) - h.end()) + h.end()
            ends.append(stop)
        spans = [(h.start(), h.end(), e, h.group(1).upper()) for h, e in zip(heads, ends)]
        if len(spans) == 1 and (m := _rx("else", accented).search(s, spans[0][1], spans[0][2])):
            a, h, e, g = spans[0]
            spans = [(a, h, m.start(), g), (m.start(), m.end(), e, "7G" if g == "12G" else "12G")]
        rest = s
        for a, _, e, _ in spans:
            rest = _blank(rest, a, e)
        said, gone = [], []
        for a, b, _ in _clauses(rest):
            for m in re.finditer(r"(?<!\w)(?:7|12)G(?!\w)", rest[a:b]):
                (gone if _rx("broken", accented).search(rest, a, b) else said).append(m.group())
        fact = said[-1] if said else ({"7G": "12G", "12G": "7G"}[gone[-1]] if gone else None)
        for a, h, e, g in reversed(spans):
            s = _blank(s, a, h if g == fact else e)
        if fact:
            for m in reversed(list(re.finditer(r"(?<!\w)(?:7|12)G(?!\w)", s))):
                if m.group() != fact:
                    s = _blank(s, *m.span())
            return s
        asks.append("Mẫu này chạy máy 7G hay 12G?")
        return s
    arms = []
    for i, (a, b, sent) in enumerate(_clauses(s)):
        m = _rx("then", accented).search(s, a, b)
        if m and _rx("head", accented).search(s, a, m.start()) and not re.search(r"^\s*(?:nền|nen|màu|mau|cổ|co)\s*$", s[a:m.start()], re.I):
            arms.append((i, m.end(), b, s[a:m.start()].strip(), a, sent))
    ends = [min([x[4] for x in arms[j + 1:j + 2]] + [e for _, e, st in _clauses(s) if st == arm[5]][-1:]) for j, arm in enumerate(arms)]
    if len(arms) >= 2 and any(x.kind in ("fig", "text", "ground", "col") for arm, e in list(zip(arms, ends))[1:] for x in _mentions(s, arm[1], e, 0, accented)):
        asks.append("Mẫu này thuộc trường hợp nào: " + ", hay ".join(f"“{arm[3]}”" for arm in arms[:3]) + "?")
        for arm, b in zip(arms, ends):
            a = arm[1]
            for x in _mentions(s, a, b, 0, accented):
                if x.kind in ("fig", "text", "place"):
                    s = _blank(s, x.a, x.b)
    return s


@lru_cache(maxsize=4096)
def _kind(name: str) -> str:
    """"hoa nhí" và "bông hoa" là một họa tiết engine; "cú" và "cú mèo" thì so tên."""
    return next((m for w, m in rules.MOTIF_WORDS if w == name and m != "text"), name)


class _State:
    """Các ý đang còn hiệu lực trong lúc đọc từng vế."""

    def __init__(self) -> None:
        self.all: list[Said] = []
        self.last: str = ""          # loại ý vừa bị đổi
        self.changed = False
        self.focus: Said | None = None   # hình đang nói tới
        self.main: Said | None = None
        self.attr: dict[int, dict] = {}

    def alive(self, *kinds: str) -> list[Said]:
        return [m for m in self.all if m.alive and m.kind in kinds]

    def figs(self) -> list[Said]:
        out: list[Said] = []
        for m in self.alive("fig", "text"):
            if not any(o.value == m.value or o.kind == m.kind == "fig" and _kind(o.value) == _kind(m.value) for o in out):
                out.append(m)
        return out

    def same(self, m: Said) -> list[Said]:
        return [o for o in self.all if o is not m and o.kind == m.kind and o.value == m.value]

    def kill(self, m: Said, keep_colour: Said | None = None) -> None:
        """Bỏ ý ``m`` và mọi lần nhắc lại nó; màu của hình bỏ theo, trừ khi chuyển cho hình thay thế."""
        for x in [m, *self.same(m)]:
            x.alive = False
            for c in self.all:
                if c.kind == "col" and c.owner is x:
                    if keep_colour:
                        c.owner = keep_colour
                    elif c.alive:
                        c.alive, c.lost = False, True
        self.changed, self.last = True, m.kind

    def of(self, m: Said) -> dict:
        first = next(o for o in self.all if o.kind == m.kind and o.value == m.value)
        return self.attr.setdefault(id(first), {})

    def colours(self, m: Said) -> list[Said]:
        return [c for c in self.alive("col") if c.owner and c.owner.kind == m.kind and c.owner.value == m.value]


def _nth(figs: list[Said], word: str) -> Said | None:
    i = ORDER.get(word.lower(), ORDER.get(next((k for k in ORDER if rules.strip_accents(k) == word.lower()), ""), 0))
    i = len(figs) // 2 if i is None else i
    return figs[i] if figs and -len(figs) <= i < len(figs) else None


def _luma(name: str) -> float:
    h = next((h for w, _, h in rules.COLOR_WORDS if w == name or rules.strip_accents(w) == name), "#808080")
    return sum(int(h[i:i + 2], 16) * k for i, k in ((1, 0.299), (3, 0.587), (5, 0.114)))


def _num(x: str) -> int:
    return int(x) if x.isdigit() else NUM.get(x.lower(), next((v for k, v in NUM.items() if rules.strip_accents(k) == x.lower()), 0))


def _step(st: _State, s: str, a: int, b: int, k: int, turn: bool, accented: bool, kept: list[str], asks: list[str]) -> None:
    """Một vế: xem nó xóa, thay hay thêm ý gì."""
    find = lambda n, x=a, y=b: _rx(n, accented).search(s, x, y)  # noqa: E731
    new = _mentions(s, a, b, k, accented)
    before = st.figs()
    for m in new:
        if m.kind == "fig":
            m.value = next((o.value for o in before if o.kind == "fig" and set(m.value.split()) <= set(o.value.split())), m.value)
    if find("aside") or find("plain") and not find("row_plain"):  # "bo tay để trơn": không phải mảnh đang làm
        for m in [m for m in new if m.kind == "piece"]:
            if len(st.alive("piece")) or find("aside"):
                new.remove(m)

    # trỏ theo thứ tự: "bỏ con thứ hai", "cái ở giữa là chính"
    refs = [(m, _nth(before, m.group(1))) for m in _rx("ordinal", accented).finditer(s, a, b)] if len(before) > 1 else []
    drop, to = find("drop"), find("to")
    only = find("only")
    gone: list[Said] = []
    if drop:
        stop = to.start() if to and to.start() > drop.end() else b
        objs = [m for m in new if drop.end() <= m.a < stop]
        for m in objs:
            new.remove(m)
            if m.kind == "text":
                word = kept[ord(m.value) - 0xE000].strip("\"“”'‘’«» ")
                for o in st.alive("text"):
                    i = ord(o.value) - 0xE000
                    if o.value != m.value and f" {word} " in f" {kept[i]} ":  # "bỏ chữ XANH" trong "BIỂN XANH"
                        kept[i] = " ".join(kept[i].replace(word, " ").split())
                        break
                else:
                    gone += [o for o in st.alive("text") if o.value == m.value]
            else:
                gone += [o for o in st.alive(m.kind) if o.value == m.value and o not in gone]
        gone += [r for m, r in refs if r and drop.end() <= m.end() and m.start() < stop]
        if not objs and not gone and before and find("drop_last") and not re.search(r"(?<!\w)m[àa]u(?!\w)", s[a:b], re.I):
            gone.append(before[-1])
    if m := re.search(r"(?<!\w)(?:thì\s+)?(?:khỏi|bỏ|thôi khỏi)\s*$", s[a:b]):  # "quân cờ thì khỏi"
        for x in [x for x in new if x.kind in ("fig", "text") and s[x.b:a + m.start()].strip() == ""]:
            new.remove(x)
            gone += [o for o in st.alive(x.kind) if o.value == x.value]
    old: list[Said] = []
    if to and new:
        into = find("into", to.end())
        cut = into.start() if into else to.end()
        old = [m for m in new if to.end() <= m.a < cut]
        for m in old:
            new.remove(m)
    target = next((r for m, r in refs if to and m.end() <= to.start() + 1 and r), None)
    if target and to:  # "con cuối đổi sang màu của con đầu"
        src = next((r for m, r in refs if m.start() > to.end() and r), None)
        cols = [m for m in new if m.kind == "col"] or (st.colours(src) if src else [])
        if cols:
            for c in st.colours(target):
                c.alive = False
            for c in cols:
                n = Said("col", c.value, a, a, k, owner=target)
                st.all.append(n)
            return
    swapped = to is not None or turn or bool(find("back_to"))

    if m := find("revert"):
        if not [x for x in new if x.kind in ("fig", "ground", "text")] or not st.last:
            kind = st.last if st.last in ("fig", "text", "ground", "col", "gauge", "place") else "fig"
            first = next((x for x in st.all if x.kind == kind), None)
            if first:
                first.alive = True
                for x in st.alive(kind):
                    if x.value != first.value:
                        st.kill(x, first if kind in ("fig", "text") else None)
                for c in st.all:
                    if c.kind == "col" and c.owner is first:
                        c.alive = True
                st.changed = True
                if kind in ("fig", "text"):
                    st.focus = first

    for m in new:
        same_kind = [o for o in st.alive(m.kind) if o.value != m.value]
        if m.kind in ("fig", "text"):
            others = [o for o in st.alive("fig", "text") if o.value != m.value]
            has_colour = any(c.kind == "col" and c.owner is m for c in new)
            if (swapped or gone) and others and not any(x.kind in ("fig", "text") and x is not m and x.a < m.a for x in new):
                prev = next((o for o in others if any(x.kind == o.kind and x.value == o.value for x in old)), None) or (gone[-1] if gone else others[-1])
                if prev.kind == m.kind or to:
                    st.all.append(m)
                    st.kill(prev, None if has_colour else m)
                    gone = [g for g in gone if g.value != prev.value]
                    st.focus = m
                    continue
            if not has_colour and not any(o.value == m.value and o.alive for o in st.all):  # nhắc lại hình đã bỏ: lấy lại màu của nó
                for c in st.all:
                    if c.kind == "col" and c.owner and c.owner.value == m.value and c.lost:
                        c.alive, c.lost = True, False
            if has_colour and turn:  # "à quên, con heo màu đen mới đúng"
                for c in st.colours(m):
                    c.alive = False
            if only and only.end() <= m.a:
                for o in others:
                    st.kill(o)
            st.focus = m
        elif m.kind == "ground":
            for o in same_kind:
                st.kill(o)
        elif m.kind == "gauge" and swapped:
            for o in same_kind:
                st.kill(o)
        elif m.kind == "col" and not m.owner:
            grounds = st.alive("ground")
            if swapped and not to and grounds and not [x for x in new if x.kind in ("fig", "text")] and st.all and st.all[-1].kind == "ground" and not st.focus:
                for o in grounds:
                    if o.value != m.value:
                        st.kill(o)
                m.kind = "ground"
            else:
                m.owner = next((r for _, r in refs if r), None) or (st.focus if find("pronoun") or (swapped and st.focus and to) else None)
                if m.owner and swapped and to and st.last != "col":  # "bỏ trắng ra, thay đỏ vào": chỉ thay màu vừa bỏ
                    for c in st.colours(m.owner):
                        c.alive = False
        st.all.append(m)
    for g in gone:
        st.kill(g)
    if old and not [m for m in new if m.kind in ("fig", "text")]:
        for m in old:
            for o in st.alive(m.kind):
                if o.value == m.value and [x for x in new if x.kind == m.kind or {x.kind, m.kind} == {"col", "ground"}]:
                    for x in new:
                        if x.kind == "col" and m.kind == "col":
                            x.owner = o.owner
                    st.kill(o)
    if swapped and to and not old:  # "thay đỏ vào chỗ đó"
        pass
    if refs and (r := refs[0][1]) and r.alive and not drop:
        st.focus = r
    if find("only_last") and len(st.figs()) > 1:
        for o in st.figs()[:-1]:
            st.kill(o)
    if find("undecided") and st.figs():
        asks.append("Mình chốt hình nào: " + " hay ".join(m.value for m in st.figs()[-2:]) + "?")
        for o in st.figs():
            st.kill(o)
    if (m := find("main")) and not drop:
        figs_here = [x for x in new if x.kind in ("fig", "text")]
        st.main = figs_here[0] if figs_here else (refs[0][1] if refs else st.focus) or st.main
    _attributes(st, s, a, b, new, accented)


def _attributes(st: _State, s: str, a: int, b: int, new: list[Said], accented: bool) -> None:
    """Chỗ đặt, cỡ, số lượng nói trong vế này là của hình nào."""
    find = lambda n, x=a, y=b: _rx(n, accented).search(s, x, y)  # noqa: E731
    figs = [m for m in new if m.kind in ("fig", "text") and m.alive]
    pieces = [m for m in new if m.kind == "piece"]
    who = lambda at: next((f for f in reversed(figs) if f.a <= at), None) or (figs[0] if figs else st.focus if st.focus and st.focus.alive else None)  # noqa: E731
    for m in new:
        if m.kind == "place":
            f = who(m.a)
            box = st.of(f) if f else st.attr.setdefault(0, {})
            if box.get("place") == "hang_ngang" and (m.value == "giua_than" or m.value == "giua_nguc" and box.get("k") == m.clause):
                continue
            box["place"], box["k"] = m.value, m.clause
    for f in figs:
        m = _rx("count", accented).search(s[a:f.a])
        if m and (n := _num(m.group(1))) > 1:
            st.of(f)["count"] = n * (2 if re.search(r"(?:mỗi|moi)\s+(?:đầu|bên|góc|dau|ben|goc)\s+(?:\w+\s+){0,2}$", s[a:a + m.start(1)], re.I) else 1)
    if (m := find("each_side")) and st.focus and not (figs and figs[-1].a > m.start()):
        st.of(st.focus)["count"] = 1 + 2 * _num(m.group(1))
    if (m := find("just_one")) and (f := who(m.start())):
        st.of(f)["count"] = 1
    f = who(b)
    if f or re.search(r"(?<!\w)h[iì]nh(?!\w)", s[a:b], re.I):
        box = st.of(f) if f else st.attr.setdefault(0, {})
        if (m := find("tall")) and not any(p.a < m.start() and not any(p.b <= g.a < m.start() for g in figs) for p in pieces):
            box["cm"] = float(m.group(1).replace(",", "."))
        elif m := find("ratio"):
            mult = {"doi": 2, "hai": 2, "ba": 3, "ruoi": 1.5}[rules.strip_accents(m.group(1).lower())]
            ref = next((v["cm"] for v in st.attr.values() if v.get("cm") and v is not box), None)
            if ref:
                box["cm"] = ref * mult
        elif m := find("fraction"):
            box["part"] = (0.5 if m.group(1) else int(m.group(2)) / int(m.group(3)), rules.strip_accents(m.group(4).lower()))
        if not box.get("cm"):
            for name, val in (("big", "to"), ("small", "nho")):
                if m := find(name):
                    st.of(who(m.start()))["size"] = val if who(m.start()) else None


def read(s: str, accented: bool, kept: list[str], whole: bool = False) -> Reading:
    """Đọc câu đã sửa lỗi gõ và tên màu, chữ cần dệt đã che (``kept``)."""
    from app.ai import phrases

    asks: list[str] = []
    original = s
    for p, r in phrases._GROUND:
        s = phrases._rx(p, accented).sub(r if accented else rules.strip_accents(r), s)
    if accented:
        s = phrases._rx(r"(?<!\w)(CW)\s+(?:là|làm)\s+(?:màu\s+)?(?:chính|chủ đạo|nền|chủ yếu)(?!\w)", True).sub(r"nền \1", s)  # "đen là chính"
    raw = s
    s = _story(s, accented)
    neg = phrases._rx(phrases._NEG if accented else phrases._NEG_FLAT, accented)
    if m := _rx("outside", accented).search(neg.sub(" ", s)):
        asks.append(f"“{' '.join(m.group().split())}” là cái nào? Gửi ảnh hoặc tả lại giúp em.")
    s = _branches(s, accented, asks)
    if m := _rx("same_ground", accented).search(s):  # "bé thích xanh biển nên áo màu đó"
        near = [x for x in _mentions(s, 0, m.start(), 0, accented) if x.kind in ("col", "ground", "wear")]
        if near:
            s = _blank(s, near[-1].a, near[-1].b)[:m.start()] + f"{'nền' if accented else 'nen'} {near[-1].value} " + s[m.end():]
    cut = s
    st, turn, plain_at, seq = _State(), False, None, None
    allowed = _rx("allowed", accented).search(s)
    if allowed:
        s_allowed = {m.group().lower() for m in phrases._rx("CW", accented).finditer(allowed.group())}
        s = _blank(s, *allowed.span())
    if m := _rx("decide", accented).search(s):
        tail = s[m.end():]
        if _figures(tail, accented) or _rx("plain", accented).search(tail):
            for name, x, y in reversed(_figures(s[:m.start()], accented)):
                s = _blank(s, x, y)
    for k, (a, b, _) in enumerate(_clauses(s)):
        t = s[a:b]
        head = _rx("turn", accented).match(t)
        turn_here = turn or bool(head)
        if head and not t[head.end():].strip():
            turn = True
            continue
        turn = False
        if (m := _rx("plain", accented).search(t)) and not _rx("row_plain", accented).search(t) and not _rx("aside", accented).search(t[:0]) and not any(
                x.kind == "piece" for x in _mentions(s, a, b, k, accented) if st.alive("fig", "text")):
            plain_at = k
        for m in reversed(list(neg.finditer(s, a, b))):
            s = _blank(s, *m.span())
        if seq is not None or _rx("respectively", accented).search(s, a, b):  # "màu lần lượt trắng, đỏ, xám"
            cols = [m for m in _mentions(s, a, b, k, accented)]
            if cols and all(m.kind == "col" for m in cols):
                seq = seq or 0
                for m in cols:
                    m.owner = st.figs()[seq] if seq < len(st.figs()) else None
                    st.all.append(m)
                    seq += 1
                continue
            seq = None
        _step(st, s, a, b, k, turn_here, accented, kept, asks)

    figs = st.figs()
    if plain_at is not None and any(f.clause > plain_at for f in figs):
        said_no = _rx("complain", accented).search(raw)
        if not st.changed and not said_no:
            asks.append(f"Vừa bảo trơn vừa có {figs[-1].value}: mình dệt hình này hay để trơn?")
        plain_at = None
    out = _finish(st, s, original, figs, plain_at is not None and not figs, accented, asks, s_allowed if allowed else None, whole)
    out.active = out.active or cut != raw or bool(allowed) or whole or len(_clauses(s)) >= LONG
    if not figs and not asks and plain_at is None:  # hỏi khi cuối cùng vẫn không biết dệt gì (service xem lại)
        if _rx("text_wanted", accented).search(s):
            out.vague = "Cần dệt chữ gì?"
        elif _rx("vague", accented).search(s) or 0 in st.attr or not st.all and _rx("order", accented).search(s):
            out.vague = "Dệt hình gì" + ("" if st.alive("ground", "wear", "col") else ", nền màu gì") + "?"
    return out


def _finish(st: _State, s: str, raw: str, figs: list[Said], plain: bool, accented: bool, asks: list[str], allowed: set[str] | None, whole: bool = False) -> Reading:
    """Chọn hình chính, xếp màu, viết lại câu gọn cho bộ luật, kiểm các chỗ mâu thuẫn."""
    from app.ai import phrases

    main = st.main if st.main and st.main.alive else None
    texts, shapes = [f for f in figs if f.kind == "text"], [f for f in figs if f.kind == "fig"]
    if not main and texts and shapes:
        t0 = texts[0]
        front = [f for f in shapes if f.a < t0.a]
        near = s[max(0, t0.a - 30):t0.b + 25]
        main = front[0] if front and (st.of(front[0]).get("place") or _rx("under", accented).search(near)) else t0
    main = main or (figs[0] if figs else None)
    extras = [f for f in figs if main and f.value != main.value]
    mine = {**st.attr.get(0, {}), **(st.of(main) if main else {})}

    grounds = st.alive("ground")
    ground = grounds[-1].value if grounds else None
    loose = [c for c in st.alive("col") if not c.owner]
    if not ground and (m := _rx("ground_same", accented).search(s)):  # "nền lấy cùng màu mỏ neo"
        ref = next((f for f in figs if f.a >= m.end() - 1 and False), None)
        after = _figures(s[m.end():], accented)
        ref = next((f for f in figs if after and f.value == after[0][0]), None)
        if ref and st.colours(ref):
            ground = st.colours(ref)[-1].value
    for name, pick in (("lighter", max), ("darker", min)):
        if not ground and loose and _rx(name, accented).search(s):
            ground = pick((c.value for c in loose), key=_luma)
    worn = st.alive("wear")
    if not ground and worn:  # "khăn đỏ", "áo cam": màu của món đồ là màu nền
        ground = worn[0].value
    loose += [w for w in worn if w.value != ground]
    colours = [c.value for c in (st.colours(main) if main else [])] + [c.value for f in extras for c in st.colours(f)] + [c.value for c in loose]
    if _rx("invert", accented).search(s) and ground and colours:
        ground, colours = colours[0], [ground, *colours[1:]]
        st.changed = True
    colours = [c for c in dict.fromkeys(colours) if c != ground]

    out = Reading(text=raw, main=main.value if main else None, plain=plain, extras=[Extra(f.value, st.of(f).get("place")) for f in extras],
                  place=mine.get("place"), size=mine.get("size"), cm=mine.get("cm"), count=mine.get("count"), asks=asks)
    width, height = _garment(s, accented)
    if part := mine.get("part"):
        side = width if part[1] in ("rong", "ngang") else height
        out.cm = round(side * part[0], 1) if side else None
    if out.cm:
        out.size = None
        if height and out.cm > height:
            asks.append(f"Hình cao {out.cm:g} cm lớn hơn mảnh cao {height:g} cm: mình thu hình lại hay làm mảnh to hơn?")
    if out.main == "sọc" or main and main.value.startswith(("sọc", "kẻ")):
        out.cm = out.size = None
    if (m := _rx("n_colours", accented).search(s)) and len({ground, *colours} - {None}) > _num(m.group(1)):
        asks.append(f"Nói {m.group(1)} màu nhưng kể {len({ground, *colours} - {None})} màu: bỏ bớt màu nào?")
    for f in figs:
        cs = {c.value for c in st.colours(f)}
        if not _rx("invert", accented).search(s) and ground and cs == {ground}:
            asks.append(f"{'Chữ' if f.kind == 'text' else f.value.capitalize()} trùng màu nền {ground} thì chìm mất: đổi màu nào?")
    if allowed and (over := [c for c in {ground, *colours} - {None} if c not in allowed]):
        asks.append(f"Chỉ được dùng {', '.join(sorted(allowed))} nhưng lại có {', '.join(over)}: theo ý nào?")
    gauges = list(dict.fromkeys(m.value.upper() for m in st.alive("gauge")))
    if len(gauges) > 1:
        asks.append("Mẫu này chạy máy 7G hay 12G?")
    if out.place == "rai_kin" and out.count == 1:
        asks.append("Phủ kín áo hay chỉ một hình thôi?")

    if whole and not main and not re.search(r"(?<!\w)h[iì]nh\s+(?:cao|to|nhỏ|nằm|đặt|rộng|nho|dat)", s, re.I):
        out.place = out.size = out.cm = out.count = None
    out.colours = [c for c in [ground, *colours] if c]
    same = bool(ground) and not grounds and not worn  # màu nền suy ra từ hình khác hay từ độ sáng
    out.active = bool(st.changed or same or len(gauges) > 1 or out.extras)
    worn_on = list(dict.fromkeys(m.value for m in st.alive("piece")))
    if any(rules.strip_accents(x) == "tay ao" for x in worn_on):  # "tay áo đi từ cổ tay lên"
        worn_on = [x for x in worn_on if rules.strip_accents(x) != "co tay"]
    piece = ", ".join(worn_on)
    bits = [piece, gauges[0] if len(gauges) == 1 else "", f"nền {ground}" if ground else "", " ".join(colours)]
    bits += [m.group() for m in re.finditer(r"(?<!\w)(?:noel|giáng sinh|pastel|giang sinh)(?!\w)", s, re.I)][:1]
    bits += [m.group() for m in [_rx("n_colours", accented).search(s)] if m]
    bits += [f"{width:g}x{height:g} cm"] if width and height else []
    plant = bool(main and re.search(r"cây|lá|thông|rừng", main.value))
    bits = [re.sub(r"(?<!\w)xanh(?=$| (?!lá|biển|dương|navy|rêu|ngọc|la\b|bien|duong|reu|ngoc))", "xanh lá" if plant else "xanh dương", b) for b in bits]
    out.text = ", ".join(b if accented else rules.strip_accents(b) for b in bits if b)
    return out


def _garment(s: str, accented: bool) -> tuple[float | None, float | None]:
    """Khổ mảnh (rộng, dài) nói bằng cm, ngoài các số của hình."""
    from app.ai import phrases

    for p, r in phrases._SIZE:
        if m := phrases._rx(p, accented).search(s):
            w, h = (float(x.replace(",", ".")) for x in m.expand(r).split(" ")[0].split("x"))
            return w, h
    one = lambda p: next((float(m.group(1).replace(",", ".")) for m in phrases._rx(p, accented).finditer(s)), None)  # noqa: E731
    return one(r"(?<!\w)(?:thân trước|thân sau|áo|khăn|tấm)\s+(?:\w+\s+)?rộng\s+(\d+(?:[.,]\d+)?)\s*cm"), one(
        r"(?<!\w)(?:thân trước|thân sau|áo|khăn|tấm)\s+(?:\w+\s+)?dài\s+(\d+(?:[.,]\d+)?)\s*cm")
