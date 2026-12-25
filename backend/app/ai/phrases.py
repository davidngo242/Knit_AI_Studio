"""Đưa câu nói đời thường về cách nói bộ luật đã hiểu, trước ``rules.parse`` và ``freeform.enrich``.

Bộ luật tìm từ khóa ("cổ v", "gấu áo", "nền đỏ", "xanh navy"). Thợ và khách lại hay nói cách khác: "cổ tim",
"lai áo", "đen là chính", "tím than", "không lấy màu đỏ", "nền đen, à nhầm nền trắng". Lớp này viết lại
những cụm đó, bộ luật phía sau giữ nguyên. Câu gõ không dấu thì viết lại cũng không dấu.

Thứ tự trong :func:`prepare`: lỗi gõ → tên màu → sửa lời và phủ định → hình mảnh, cỡ kim, khổ → màu nền.
Chữ cần dệt (trong ngoặc, viết HOA, hay đứng sau "chữ") được che lại nên không bao giờ bị đổi.

:func:`off_topic` nhận câu hỏi, câu báo máy hỏng, lời chào: không phải mô tả hoa văn.
"""

from __future__ import annotations

import re
import unicodedata
from functools import lru_cache

from app.ai import reader, rules

# ---------------- bảng từ ----------------

# Tên màu dân dã, tiếng Anh → tên màu bộ luật biết. Cụm dài trước cụm ngắn (tự xếp khi biên dịch).
COLOR_PHRASES: dict[str, str] = {
    # xanh
    "xanh tím than": "xanh navy", "tím than": "xanh navy", "xanh than": "xanh navy", "xanh đậm": "xanh navy",
    "xanh lam": "xanh dương", "xanh da trời": "xanh dương", "xanh nước biển": "xanh dương", "xanh cô ban": "xanh dương",
    "xanh coban": "xanh dương", "xanh cổ vịt": "xanh ngọc", "xanh két": "xanh ngọc", "xanh bạc hà": "xanh ngọc",
    "xanh mint": "xanh ngọc", "xanh ngọc bích": "xanh ngọc", "xanh lơ": "xanh ngọc", "xanh lá cây": "xanh lá",
    "xanh lá mạ": "xanh lá", "xanh lá chuối": "xanh lá", "xanh cốm": "xanh lá", "xanh nõn chuối": "xanh lá",
    "xanh chuối": "xanh lá", "xanh lục": "xanh lá", "xanh lá đậm": "xanh rêu", "xanh bộ đội": "xanh rêu",
    "xanh quân đội": "xanh rêu", "xanh lính": "xanh rêu", "xanh ô liu": "xanh rêu", "xanh olive": "xanh rêu",
    # đỏ, hồng, cam
    "đỏ bọc đô": "đỏ đô", "bọc đô": "đỏ đô", "đỏ boóc đô": "đỏ đô", "bordeaux": "đỏ đô", "burgundy": "đỏ đô",
    "đỏ rượu vang": "đỏ đô", "đỏ rượu": "đỏ đô", "đỏ vang": "đỏ đô", "màu rượu vang": "đỏ đô", "đỏ mận": "đỏ đô", "mận chín": "đỏ đô", "màu mận": "đỏ đô",
    "đỏ sẫm": "đỏ đô", "đỏ đậm": "đỏ đô", "đỏ thẫm": "đỏ đô", "đỏ tươi": "đỏ", "đỏ cờ": "đỏ", "đỏ gạch": "đỏ",
    "màu gạch": "màu đỏ", "hồng cánh sen": "hồng", "màu cánh sen": "màu hồng", "hồng sen": "hồng", "hoa hồng nhạt": "hoa màu hồng", "hoa hồng phấn": "hoa màu hồng", "hoa hồng đậm": "hoa màu hồng", "hồng phấn": "hồng",
    "hồng đào": "hồng", "hồng đất": "hồng", "da cam": "cam", "cam đất": "cam", "cam cháy": "cam",
    # tả màu bằng vật quen
    "lá chuối non": "xanh lá", "lá mạ non": "xanh lá", "màu lá cây": "màu xanh lá", "da trời": "xanh dương", "màu trời": "màu xanh dương",
    "nước biển": "xanh dương", "trời khuya": "xanh navy", "trời đêm": "xanh navy", "bạc hà": "xanh ngọc", "nền rêu": "nền xanh rêu", "màu rêu": "màu xanh rêu", "màu ngọc": "màu xanh ngọc",
    "rượu vang": "đỏ đô", "tro bếp": "xám", "xi măng": "xám", "xanh đít chai": "xanh rêu", "đít chai": "xanh rêu", "tím cà": "tím", "màu bộ đội": "màu xanh rêu", "màu củ dền": "màu đỏ đô", "cốt dừa": "kem", "màu mỡ gà": "màu vàng",
    "nước biển ban đêm": "xanh navy", "nước biển đêm": "xanh navy", "màu than": "màu đen", "màu đất": "màu nâu", "màu nghệ": "màu vàng", "nghệ tươi": "vàng", "màu mơ": "màu cam",
    "cam mật ong": "cam", "màu mật ong": "màu vàng", "mật ong": "vàng", "màu gỗ": "màu nâu", "màu kem": "màu kem", "màu cỏ": "màu xanh lá", "màu lúa chín": "màu vàng",
    # vàng, nâu, be, kem
    "vàng mù tạt": "vàng", "màu mù tạt": "màu vàng", "vàng nghệ": "vàng", "vàng chanh": "vàng", "vàng mỡ gà": "vàng",
    "vàng đồng": "vàng", "vàng cát": "be", "nâu da bò": "nâu", "màu da bò": "màu nâu", "nâu cánh gián": "nâu",
    "màu cánh gián": "màu nâu", "nâu tây": "nâu", "nâu cà phê": "nâu", "cà phê sữa": "be", "cà phê đen": "nâu",
    "màu cà phê": "màu nâu", "nâu socola": "nâu", "nâu sô cô la": "nâu", "màu socola": "màu nâu", "màu sô cô la": "màu nâu",
    "màu da": "màu be", "màu da cam": "màu cam", "màu cát": "màu be", "màu nude": "màu be", "be đậm": "be", "trắng ngà": "kem", "màu ngà": "màu kem",
    "trắng sữa": "kem", "trắng kem": "kem", "kem sữa": "kem", "cháo lòng": "kem",
    # trắng, đen, xám, tím
    "trắng tinh": "trắng", "trắng muốt": "trắng", "trắng toát": "trắng", "đen tuyền": "đen", "đen nhánh": "đen",
    "đen thui": "đen", "xám tro": "xám", "xám khói": "xám", "xám lông chuột": "xám", "xám chuột": "xám", "xám bạc": "xám",
    "lông chuột": "xám", "màu tro": "màu xám", "màu khói": "màu xám", "màu bạc": "màu xám", "tím hoa cà": "tím",
    "màu hoa cà": "màu tím", "tím hoa sim": "tím", "tím huế": "tím", "tím lavender": "tím", "tím oải hương": "tím",
    # tiếng Anh
    "navy blue": "navy", "dark blue": "xanh navy", "light blue": "xanh dương", "sky blue": "xanh dương", "blue": "xanh dương",
    "dark green": "xanh rêu", "olive": "xanh rêu", "mint": "xanh ngọc", "teal": "xanh ngọc", "green": "xanh lá",
    "maroon": "đỏ đô", "wine red": "đỏ đô", "red": "đỏ", "off white": "kem", "off-white": "kem", "ivory": "kem", "cream": "kem",
    "white": "trắng", "black": "đen", "mustard": "vàng", "yellow": "vàng", "gold": "vàng", "pink": "hồng",
    "charcoal": "xám", "silver": "xám", "grey": "xám", "gray": "xám", "dark brown": "nâu", "brown": "nâu", "orange": "cam",
    "purple": "tím", "violet": "tím", "beige": "be",
}
# Cách gọi khác của hình mảnh → từ bộ luật biết
PIECE_PHRASES: dict[str, str] = {
    "cổ chữ v": "cổ v", "cổ chữ u": "cổ u", "cổ bẻ": "cổ polo", "cổ trụ": "cổ polo",
    "đầu tay": "tay áo", "bo lai tay": "bo tay", "bo lai": "bo gấu", "lai áo": "gấu áo", "ống tay áo": "tay áo", "ống tay": "tay áo",
    "cánh tay áo": "tay áo", "măng séc": "bo tay", "măng sét": "bo tay", "manchette": "bo tay",
    "mặt lưng áo": "thân sau", "mặt lưng": "thân sau", "sau lưng": "thân sau", "lưng áo": "thân sau", "giữa lưng": "thân sau",
    "ngực áo": "thân trước", "mặt trước áo": "thân trước", "mặt sau áo": "thân sau",
    "ghi lê": "gi lê", "ghi-lê": "gi lê", "gi-lê": "gi lê", "gi-le": "gi lê", "gile": "gi lê", "gilet": "gi lê", "3 lỗ": "ba lỗ", "ba lổ": "ba lỗ",
    "tank top": "vest", "waistcoat": "vest", "choàng cổ": "khăn quàng", "crewneck": "cổ tròn", "crew neck": "cổ tròn",
    "round neck": "cổ tròn", "v neck": "v-neck", "bao tay": "găng",
}
ABBREV = {"tt": "thân trước", "ts": "thân sau", "bc": "bo cổ"}

# Từ được sửa khi gõ hỏng dấu ("nèn", "kẽ", "dỏ"), và các từ thật bỏ dấu trùng với chúng (không được sửa).
_FIXABLE = ("áo len nền cổ sọc đỏ đen trắng vàng xám hồng nâu quàng khăn tuyết trám thỏ mèo vuông trước tròn chấm bông trái ngang gấu nẹp thân "
            "sát nách").split()
REAL_WORDS = frozenset("""
thò thỏa thoả thóc thòi thói thơm vườn vuốt trầu chọ đỏng

nên nén nến nện kể kê kế kệ ké kè cô có cò cỏ cố cờ cỡ cớ cơ cọ cỏ cồ sóc sốc sộc đó đo độ đồ đổ đỗ đô dò dỗ dở dơ do đơ đờ đỡ dọ
đến đèn đền đén trang tráng trạng tràng trăng vâng vắng vang vẳng váng vãng xạm xăm xâm xẩm hông hỏng họng hóng hống hổng nấu nẫu náu
quảng quãng quăng quặng quang quẳng khán khản khẩn khan khàn khấn tuyệt trạm trảm trầm trâm trăm thơ thô thọ thờ thợ thở thổ mẹo méo
vương vướng vượng trơn trộn trốn trọn trợn châm chậm chăm chằm chạm chàm bóng bòng bỏng bổng bồng bỗng bọng trai trại trải ngàng ngáng
ảo ào lền lèn lẹn gàu gầu gâu nếp nép thận thần than thán thẩn thắn sạt sắt sật
cảm cầm cấm cằm cám cẩm căm câm kém kèm bé bè bẻ bế bệ bể bề bê bẹ ghì tìm tiệm lên lén lại là lạ lả
tháng thắng thằng thẳng tầng tặng tăng trống trong trọng tròng trung trúng trưng tranh tránh
""".split())
# Từ không dấu chỉ khác tên màu một chữ ("trong" và "trang"): không sửa thành màu
REAL_FLAT = frozenset("trong trung thang tang tranh rang".split())

_MASK0 = 0xE000  # ký tự thay cho chữ cần dệt trong lúc viết lại câu
_M = "[\ue000-\ue0ff]"


def _flat(s: str) -> str:
    return rules.strip_accents(s)


@lru_cache(maxsize=None)
def _rx(pattern: str, accented: bool) -> re.Pattern:
    """Mẫu viết có dấu; câu không dấu thì so bằng bản bỏ dấu. ``CW`` là một tên màu, ``MASK`` là chữ đã che."""
    p = (pattern if accented else _flat(pattern)).replace("CW", _color_words(accented)).replace("MASK", _M)
    return re.compile(p, re.I)


@lru_cache(maxsize=None)
def _color_words(accented: bool) -> str:
    ws = sorted({w for w, *_ in rules.COLOR_WORDS} | {"xanh"}, key=lambda w: (-len(w), w))
    return "(?:" + "|".join(re.escape(w if accented else _flat(w)) for w in ws) + r")(?!\w)"


@lru_cache(maxsize=None)
def _table(name: str, accented: bool) -> tuple[re.Pattern, dict[str, str]]:
    src = {"color": COLOR_PHRASES, "piece": PIECE_PHRASES, "abbrev": ABBREV}[name]
    conv = {k if accented else _flat(k): v if accented else _flat(v) for k, v in src.items()}
    keys = "|".join(re.escape(k).replace(r"\ ", r"\s+") for k in sorted(conv, key=lambda k: (-len(k), k)))
    return re.compile(rf"(?<![\w-])(?:{keys})(?![\w-])", re.I), conv


def _swap(s: str, name: str, accented: bool) -> str:
    rx, conv = _table(name, accented)
    return rx.sub(lambda m: conv.get(" ".join(m.group().lower().split()), m.group()), s)


# ---------------- lỗi gõ ----------------

@lru_cache(maxsize=1)
def _fixable() -> dict[str, str]:
    return {_flat(w): w for w in _FIXABLE}


@lru_cache(maxsize=1)
def _flat_known() -> frozenset[str]:
    """Câu không dấu: chỉ sửa tên màu và vài từ chính, vì chữ ngắn dễ trùng tiếng Anh ("dog", "week")."""
    return frozenset({_flat(x) for c, *_ in rules.COLOR_WORDS for x in c.split()} | {"nen", "bong", "quang"})


def _undouble(w: str) -> str:
    """"đenn" → "đen", "naâu" → "nâu": hai chữ liền cùng gốc thì giữ chữ có dấu."""
    out = ""
    for c in w:
        if out and _flat(out[-1]) == _flat(c):
            out = out[:-1] + (c if rules.VN_MARKS.search(c) else out[-1])
        else:
            out += c
    return out


def _fix_word(w: str) -> str:
    """Sửa một từ gõ hỏng dấu, thiếu "n" trong "ng", hay lặp chữ; không chắc thì trả lại nguyên từ."""
    if w in REAL_WORDS:
        return w
    known = _fixable()
    once = _undouble(w)
    longer = w[:-1] + "ng" if len(w) > 2 and w[-1] == "g" and w[-2] != "n" else w  # "vàg", "hồg", "quàg"
    if len(w) >= 4 and _flat(w) not in known:  # gõ đảo chữ: "tuếyt", "nvay"
        for f, want in [*known.items(), ("navy", "navy")]:
            g = _flat(w)
            if sorted(g) == sorted(f) and (g[0], g[-1]) == (f[0], f[-1]):
                return want
    for t in (w, once, longer):
        want = known.get(_flat(t))
        if want and t not in REAL_WORDS and (t == want or rules.VN_MARKS.search(t)):
            return want
    return w


# ---------------- gõ Telex mà máy chưa bật dấu, lẫn l với n ----------------

_TELEX2 = {"aa": "â", "aw": "ă", "ee": "ê", "oo": "ô", "ow": "ơ", "uw": "ư", "dd": "đ"}
_TONE = {"s": "\u0301", "f": "\u0300", "r": "\u0309", "x": "\u0303", "j": "\u0323"}


@lru_cache(maxsize=1)
def _vocab() -> frozenset[str]:
    """Mọi từ có dấu app biết, để xem giải mã Telex hay đổi l/n có ra từ thật không."""
    names = reader._names(True)
    src = [*names, *COLOR_PHRASES, *PIECE_PHRASES, *(w for w, *_ in rules.COLOR_WORDS), *(w for w, _ in rules.PIECE_WORDS), *_FIXABLE, *REAL_WORDS,
           "ở", "phải", "trái", "ngực", "giữa", "hình", "màu", "nhé", "mẫu", "dệt", "chữ", "làm", "đừng", "không", "được", "viền", "gấu", "hàng", "mũi"]
    return frozenset(w for x in src for w in x.split() if rules.VN_MARKS.search(w))


def _telex_word(w: str) -> str:
    """"neenf" → "nền", "nguwcj" → "ngực"; không ra được thì trả nguyên."""
    s, tone = w.lower(), ""
    if len(s) > 2 and (m := re.search(r"(?<=[a-zăâêôơưđ])([sfrxj])(?=[a-z]{0,2}$)", s)) and re.search(r"[aeiouy]", s[:m.start()]):
        tone, s = _TONE[m.group(1)], s[:m.start()] + s[m.end():]
    for k, v in _TELEX2.items():
        s = s.replace(k, v)
    s = s.replace("uơ", "ươ")
    if tone:
        vs = [i for i, c in enumerate(s) if c in "aăâeêioôơuưy" and not (i and s[i - 1:i + 1] in ("qu", "gi") and i + 1 < len(s) and s[i + 1] in "aăâeêioôơuưy")]
        if not vs:
            return w
        marked = [i for i in vs if s[i] in "ăâêôơư"]
        at = marked[-1] if marked else vs[-1] if len(vs) > 1 and vs[-1] < len(s) - 1 else vs[max(0, len(vs) - 2)]
        s = unicodedata.normalize("NFC", s[:at + 1] + tone + s[at + 1:])
    return s


def _telex(s: str) -> str:
    """Cả câu gõ kiểu Telex mà không ra dấu ("neenf trawngs"): từ ba từ trở lên giải được thì giải cả câu."""
    words = re.findall(r"[a-zA-Z]+", s)
    good = {w for w in words if w.islower() and _telex_word(w) != w and _telex_word(w) in _vocab()}
    return re.sub(r"[a-zA-Z]+", lambda m: _telex_word(m.group()) if m.group() in good else m.group(), s) if len(good) >= 3 else s


def _l_n(s: str) -> str:
    """Lẫn l với n ("nền lâu", "nàm cho", "nạc đà"): chỉ đổi khi câu có từ sai chắc chắn ("nàm", "lền"), và đổi xong ra từ app biết."""
    if not re.search(r"(?<!\w)(?:nàm|lền|lày|nấy|lhé|lữa|nên trên|nông|lâu đậm|nớn)(?!\w)", s, re.I):
        return s
    turn = lambda w: ("n" if w[0] == "l" else "l") + w[1:]  # noqa: E731
    s = re.sub(r"(?<!\w)([ln])hé(?!\w)", "nhé", s)
    s = re.sub(r"(?<!\w)[ln][^\W\d_]+", lambda m: turn(m.group()) if m.group().islower() and turn(m.group()) in (_vocab() | {"lạc", "làm", "nền", "nâu", "lên"})
               and m.group() not in ("nền", "nâu", "lên", "len", "làm", "lá", "nẹp") else m.group(), s)
    return re.sub(r"(?<!\w)cổ chòn(?!\w)", "cổ tròn", s)


def _typos(s: str, accented: bool) -> str:
    if accented:
        return re.sub(r"[^\W\d_]+", lambda m: _fix_word(m.group()) if m.group().islower() else m.group(), s)
    known = _flat_known()

    def fix(m: re.Match) -> str:
        w = m.group()
        if not w.islower() or w in known:
            return w
        g = w[:-1] + "ng" if re.search(r"[aeiou]g$", w) and len(w) > 2 else ""
        d = re.sub(r"(.)\1+", r"\1", w)
        return g if g in known else d if d in known and len(d) > 2 else w
    return re.sub(r"[^\W\d_]+", fix, s)


# ---------------- phủ định, sửa lời ----------------

_STOP = r"(?=\s*(?:[,.;:!?\n]|$|(?<!\w)(?:mà|nhưng|chỉ|chứ|thay bằng|đổi thành|đổi sang|thay vào đó|hãy|nền|áo|thân|khăn|but|only|instead)(?!\w)))"
_NEG = (r"(?<!\w)(?:"
        r"(?:chứ\s+)?(?:không|khong|ko|kg|hông|hổng|chẳng|chả)\s+(?:phải(?:\s+là)?|lấy|dùng|cần|muốn|thích|làm|có|in|dệt|để|xài|ưa|chọn|kèm|thêm)(?!\w)"
        r"|(?:chứ\s+)?(?:không|khong|ko|hông|hổng)(?=\s+(?:màu|nền|hình|họa tiết|hoạ tiết|hoa văn|chữ|logo|viền|sọc|caro|CW))"
        r"|đừng(?:\s+(?:có|làm|dùng|lấy|cho|in|dệt|để|xài|thêm|nhầm(?:\s+(?:ra|sang|thành))?|lộn(?:\s+(?:ra|sang|thành))?|mang))*(?!\w)|khỏi(?:\s+(?:cần|làm|in|dệt))?(?!\w)"
        r"|trừ(?=\s+(?:màu|CW))|tránh(?!\w)|thay vì(?!\w)|thay cho(?!\w)|instead of|without|not|no(?=\s+\w)|don'?t(?:\s+\w+)?"
        r")(?:\s+(?!(?:mà|nhưng|chỉ|chứ|thay bằng|đổi thành|but|only)(?!\w))[^\s,.;:!?]+)+?" + _STOP)
_NEG_FLAT = _NEG.replace("|kg|hông|hổng|chẳng|chả)", ")").replace("|hông|hổng)", ")").replace(r"|khỏi(?:\s+(?:cần|làm|in|dệt))?(?!\w)", "").replace(
    r"|tránh(?!\w)", "")
_DROP = r"(?<!\w)(?:bỏ|bớt|xóa|xoá)\s+(?!(?:qua|vào|vô|lên)(?!\w))(?:(?!(?:vào|vô|lên|giữa|thay|đổi|mà)(?!\w))[^\s,.;:!?]+\s*)+?(?=[,.;:!?]|$|(?<!\w)(?:thay|đổi|mà)(?!\w))"
_SWAP = r"(?<!\w)(?:thay|đổi)\s+(?P<old>[^,.;:]{2,40}?)\s+(?:thành|sang|bằng)\s+(?P<new>[^,.;:]+)"
_OOPS = r"[\s,.;]*(?<!\w)(?:à\s+(?:nhầm|quên|không)|ý\s+(?:em|anh|chị|mình|tôi)?\s*là|nhầm(?:\s+rồi)?|quên|sửa lại(?:\s+là)?|đổi lại(?:\s+là)?|sorry|i mean|(?<=[,.] )không(?=\s*,))(?!\w)[\s,.:;]*(?:là\s+)?"


@lru_cache(maxsize=None)
def _value_patterns(accented: bool) -> list[tuple[str, re.Pattern]]:
    """Các loại ý có thể bị sửa lời: nền, màu, kim, hình, mảnh."""
    from app.library import motifs  # nhập muộn: kho họa tiết đọc thư mục thư viện

    figures = [w for w, k in rules.MOTIF_WORDS if k != "text"] + list(rules.UNSUPPORTED_MOTIFS) + [n for _, n, *_ in motifs.GRID_SEEDS]
    out = [("nền", r"(?<!\w)nền\s+(?:màu\s+)?CW"), ("màu", r"(?<!\w)(?:màu\s+)?CW"), ("kim", r"(?<!\w)(?:7|12)\s*G(?!\w)")]
    for kind, words in (("hình", figures), ("mảnh", [w for w, _ in rules.PIECE_WORDS])):
        out.append((kind, r"(?<!\w)(?:" + "|".join(sorted(set(words), key=lambda w: (-len(w), w))) + r")(?!\w)"))
    return [(k, _rx(p, accented)) for k, p in out]


def _said_values(s: str, accented: bool) -> list[tuple[str, int, int]]:
    """Các ý có thể bị sửa trong ``s``: (loại, đầu, cuối)."""
    out: list[tuple[str, int, int]] = []
    for kind, rx in _value_patterns(accented):
        for m in rx.finditer(s):
            if not any(a < m.end() and m.start() < b for _, a, b in out):
                out.append((kind, m.start(), m.end()))
    return out


def _corrections(s: str, accented: bool) -> str:
    """"nền đen, à nhầm nền trắng": ý nói lại thay ý cùng loại nói ngay trước đó."""
    m = _rx(_OOPS, accented).search(s)
    if not m or not s[:m.start()].strip() or not s[m.end():].strip():
        return s
    before, after = s[:m.start()], s[m.end():]
    clause = re.split(r"[,.;]", after)[0]
    old = _said_values(before, accented)
    for kind in dict.fromkeys(k for k, *_ in _said_values(clause, accented)):
        same = [(a, b, k) for k, a, b in old if k == kind or {k, kind} == {"nền", "màu"}]
        if same:
            a, b, k = max(same)
            keep = ("nền " if accented else "nen ") if k == "nền" and kind == "màu" else ""
            before = before[:a] + " " * (b - a) + before[b:]
            after = keep + after
    return f"{before}, {after}"


def _swaps(s: str, accented: bool) -> str:
    """"thay trái tim bằng ngôi sao", "đổi nền đỏ sang đen": giữ ý mới."""
    def new(m: re.Match) -> str:
        kinds = [k for k, *_ in _said_values(m["old"], accented)]
        if not kinds:
            return m.group()  # "đổi nền sang đỏ": không có giá trị cũ
        ground = "nền " if "nền" in kinds and not re.match(_flat(m["new"]).split()[0], "nen") else ""
        return (ground if accented else _flat(ground)) + m["new"]
    return _rx(_SWAP, accented).sub(new, s)


# ---------------- cỡ kim, khổ, màu nền ----------------

_NUM = r"(\d+(?:[.,]\d+)?)"
_CM = r"\s*(?:cm|phân)?(?!\w)"
_GAUGE = [
    (r"(?<![\w.,])(7|12)\s*(?:gg|gauge|ghê|ghe|g)(?!\w)", r"\1G"),
    (r"(?<!\w)(?:máy|cỡ kim|kim)\s*(?:số\s*)?(7|12)(?!\w|[.,/]\d|/)(?!\s*(?:cm|màu|x|cái|chiếc|bộ|áo|hàng|mũi)(?!\w))", r"\1G"),
    (r"(?<!rộng )(?<!ngang )(?<!cách )(?<!khổ )(?<!bớt )(?<!thêm )(?<![\w.,])(7|12)\s*kim(?!\w)(?!\s*cương)", r"\1G"),
]
_SIDE = r"(?:\s+(?:áo|thân|khăn|khoảng|tầm|là|cỡ))*\s*:?\s*"
_SIZE = [
    (rf"(?<![\w.,]){_NUM}{_CM}\s*(?:x|×|\*|nhân)\s*{_NUM}{_CM}", r"\1x\2 cm"),
    (rf"(?<!\w)(?:rộng|ngang){_SIDE}{_NUM}{_CM}(?:[\s,]|và)*(?:dài|cao|dọc){_SIDE}{_NUM}{_CM}", r"\1x\2 cm"),
    (rf"(?<!\w)(?:cao|dọc){_SIDE}{_NUM}{_CM}(?:[\s,]|và)*(?:dài|rộng|ngang){_SIDE}{_NUM}{_CM}", r"\2x\1 cm"),
    (rf"(?<!\w)dài{_SIDE}{_NUM}{_CM}(?:[\s,]|và)*cao{_SIDE}{_NUM}{_CM}", r"\1x\2 cm"),
    (rf"(?<!\w)dài{_SIDE}{_NUM}{_CM}(?:[\s,]|và)*(?:rộng|ngang){_SIDE}{_NUM}{_CM}", r"\2x\1 cm"),
]
_GARMENT_EN = "sweater|jumper|shirt|scarf|cardigan|vest|polo|hoodie|beanie|pullover"
_GROUND = [
    (r"(?<!\w)(?:phần\s+)?nền(?:\s+(?:thì|là|để|làm|lấy|chọn|dùng|phải|cho|áo|vải|màu))+\s+(?=CW)", "nền "),
    (r"(?<!\w)(?:(?:màu|tông|tone|sợi)\s+)*(?:chủ đạo|chính|chủ yếu)(?:\s+(?:thì|là|màu))*\s*:?\s+(?=CW)", "nền "),
    (r"(?<!\w)đáy(?:\s+(?:áo|vải|màu))*\s+(?=CW)", "nền "),
    (r"(?<!\w)base(?:\s+(?:color|màu|là))*\s+(?=CW)", "nền "),
    (r"(?<!\w)(?:phần\s+)?còn lại(?:\s+(?:thì|là|để|cho|toàn|màu))*\s+(?=CW)", "nền "),
    (r"(?<!\w)trên(?:\s+(?:một|cái|chiếc|áo|khăn|mũ|nón|vải|thân|len|nền|màu))*\s+(?=CW)", "nền "),
    (r"(?<!\w)on(?:\s+(?:a|an|the))?\s+(CW)(?:\s+(?:background|base|ground))?", r"nền \1"),
    (r"(?<!\w)(CW)\s+(?:background|base|ground)(?!\w)", r"nền \1"),
    (r"(?<!\w)(CW)\s+nền(?=\s*(?:[,.;]|$))", r"nền \1"),
    (rf"(?<!\w)(CW)\s+(?=(?:{_GARMENT_EN})(?!\w))", r"nền \1 "),
]


_BOTH, _ACC, _FLAT = (True, False), (True,), (False,)  # bước chạy cho câu có dấu, không dấu
_EN_PLURAL = r"(?<!\w)(star|heart|flower|tree|cat|dog|bird|cross(?=es)|stripe|check|diamond|dot|rose|snowflake)(?:e?s)(?!\w)"
# Các bước viết lại, theo thứ tự: (cho loại câu nào, tên bảng hoặc mẫu, chữ thay). Tab Bộ não AI trên Dash Knit
# chạy đúng danh sách này (scripts/dash/page/export_brain_data.py xuất ra), nên thêm bước ở đây là đủ.
STEPS: list[tuple[tuple[bool, ...], str, str | None]] = [
    # tiếng địa phương, viết tắt khi nhắn tin
    (_BOTH, r"(?<!\w)(?:hok|hk|hem|hăm|hong|kô|k)(?=\s+(?:phải|pải|lấy|có|cần|thích|muốn|dùng|làm|cho)(?!\w))", "không"),
    (_FLAT, r"(?<!\w)be\s+(?=(?:ti|xiu|nho)(?!\w))", ""),
    (_BOTH, r"(?<!\w)pải(?!\w)", "phải"), (_BOTH, r"(?<!\w)mún(?!\w)", "muốn"), (_ACC, r"(?<!\w)(?:mần|lm)(?!\w)", "làm"),
    (_ACC, r"(?<!\w)con tru(?!\w)|(?<!\w)tru(?=\s+(?:chớ|chứ|đen))", "con trâu"), (_ACC, r"(?<!\w)chớ(?=\s+không)", "chứ"),
    (_BOTH, r"(?<!\w)(?:gòi|gồi)(?!\w)", "rồi"),
    (_BOTH, r"(?<!\w)(?:background|base|ground)\s+(?:(?:color|màu|là)\s+)*(?=(?:beige|cream|white|black|red|navy|grey|gray|brown|pink|green|blue|yellow|orange|purple)(?!\w))", "nền "),
    # hình tả bằng lời: vuông đứng bằng góc là thoi, đường gấp khúc là zigzag
    (_BOTH, r"(?<!\w)(?:hình\s+)?(?:ô\s+)?vuông(?:\s+\w+){0,3}\s+(?:xoay chéo|xoay nghiêng|đứng bằng (?:một\s+)?góc|dựng góc)(?!\w)", "quả trám"),
    (_BOTH, r"(?<!\w)(?:đường|nét|vạch)(?:\s+\w+){0,2}\s+(?:gấp khúc|răng cưa|lên xuống như răng cưa)(?:(?:\s+\w+){0,3}\s+răng cưa)?(?!\w)", "zigzag"),
    (_ACC, r"(?<!\w)(?<!thước )kẻ(?=\s+(?:(?:\w+\s+){0,3})?(?:CW|màu|đậm|nhạt|to|nhỏ))(?!\s+(?:ô|ca|caro|dọc|chéo|ngang|sọc|viền|vuông))", "sọc"),
    (_ACC, r"(?<!\w)đầu tay áo(?!\w)", "bo tay"),
    (_ACC, r"(?<!\w)kẽ(?=\s+(?:sọc|ngang|dọc|ô|ca))", "kẻ"),  # "xen kẽ" thì đúng rồi
    (_BOTH, "@abbrev", None),
    (_BOTH, r"(?<!\w)ghi\s+(?=(?:chữ|tên|dòng|số|câu|chiều|lại|rõ|chú|nhận|giùm|giúp|vào|vô|cho|xuống|sổ|phiếu|code|mã)(?!\w))", ""),  # "ghi chữ" là viết, không phải màu ghi
    (_BOTH, r"(?<!\w)ghi\s+(?=MASK)", "chữ "),
    (_BOTH, r"(?<!\w)(?:cảm ơn|cám ơn|hoa cả mắt|hoa mắt)(?!\w)", " "),
    (_BOTH, _EN_PLURAL, r"\1"),
    (_BOTH, "@color", None),
    (_BOTH, r"(?<!\w)xanh\s+đen(?!\w)(?!\s+(?:(?:và|với)\s+)?CW)", "xanh navy"),
    (_BOTH, r"(?<!\w)(CW)\s+(?:nhạt|tươi|đậm|sẫm)(?!\w)", r"\1"),  # sắc độ: chưa có, lấy màu gốc
    (_ACC, r"(?<!\w)bạc(?!\w)(?!\s+màu)", "xám"),
    *[(_BOTH, p, r) for p, r in _GAUGE],
    (_BOTH, "@corrections", None),
    (_BOTH, r"(?<!\w)(?:không|khong|ko|k)\s+(?:có\s+)?tay(?!\w)", "sát nách"),
    (_BOTH, r"(?<!\w)không\s+chỉ(?!\w)", " "),
    (_BOTH, "@swaps", None),
    (_ACC, _NEG, " "),
    (_ACC, _DROP, " "),
    (_FLAT, _NEG_FLAT, " "),  # bỏ dấu thì "hồng" trùng "hông", "khói" trùng "khỏi", "bo" trùng "bỏ": chỉ nhận từ phủ định rõ
    (_ACC, r"(?<!\w)(?<!bo )cổ tim(?!\w)", "cổ v"),  # "bo cổ tim đỏ" là bo cổ có hình tim; không dấu thì "co tim" còn là "có tim"
    (_BOTH, "@piece", None),
    *[(_BOTH, p, r) for p, r in _SIZE],
    *[(_BOTH, p, r) for p, r in _GROUND],
    (_ACC, r"(?<!\w)(CW)\s+(?:là|làm)\s+(?:màu\s+)?(?:chính|chủ đạo|nền|chủ yếu)(?!\w)", r"nền \1"),
    (_FLAT, r"(?<!\w)(CW)\s+làm\s+(?:màu\s+)?(?:chính|nền)(?!\w)", r"nền \1"),  # "xanh la nen trang" là xanh lá, nền trắng
]


_AT = next(i for i, (_, step, _) in enumerate(STEPS) if step == "@corrections")  # chỗ chen reader.read vào


def _run(s: str, accented: bool, steps: list | None = None) -> str:
    for modes, step, new in STEPS if steps is None else steps:
        if accented not in modes:
            continue
        if step == "@corrections":
            s = _corrections(s, accented)
        elif step == "@swaps":
            s = _swaps(s, accented)
        elif step.startswith("@"):
            s = _swap(s, step[1:], accented)
        else:
            s = _rx(step, accented).sub(new if accented else _flat(new), s)
    return s


_QUOTE = "[\"“”'‘’«](.+?)[\"“”'‘’»]"
_TITLE = rf"(?<=chữ |tên |ogo |chu |ten )(?![VU](?!\w))[{rules.UPPER}][\w&]*(?:\.\w+)*(?: [{rules.UPPER}0-9][\w&]*(?:\.\w+)*)*"  # "chữ Hà Nội 1954"
_CAPS = rf"(?<!\w)(?!(?:(?<!chữ )(?<!logo )(?<!chu )(?:POLO|NOEL)|KHÔNG|KHONG|KO|ĐỪNG|NOT|NO|GG|CM|NM|QC|KCS|OK|HD|SL|VIP|ASAP|PO|MS|DAT|BMP|KP)(?!\w))[{rules.UPPER}]{{2,}}(?!\w)(?: (?:[{rules.UPPER}]{{2,}}|\d+[{rules.UPPER}]?)(?!\w)(?!\s*(?:màu|mau|cm|cái|x\d|%)))*"


def _mask(raw: str) -> tuple[str, list[str]]:
    """Che chữ cần dệt: trong ngoặc, cụm viết HOA, tên riêng đứng sau "chữ", "tên", "logo"."""
    kept: list[str] = []

    def hide(m: re.Match) -> str:
        kept.append(m.group())
        return chr(_MASK0 + len(kept) - 1)

    s = re.sub(_QUOTE, hide, raw)
    if not raw.isupper():
        s = re.sub(_TITLE, hide, s)
        s = re.sub(_CAPS, hide, s)
    return s, kept


def _unmask(s: str, kept: list[str]) -> str:
    for i in reversed(range(len(kept))):
        s = s.replace(chr(_MASK0 + i), kept[i])
    return s


def understand(text: str, whole: bool = False) -> tuple[str, "reader.Reading"]:
    """Câu đã viết lại bằng từ bộ luật hiểu, và những gì đọc được từ cả lời nhắn (hình chính, chỗ đặt, chỗ cần hỏi).

    ``whole``: câu kỹ thuật dệt, luôn đọc theo ý đã tách, không cho kho hình đoán gần đúng."""
    raw = unicodedata.normalize("NFC", text)
    raw = _l_n(_telex(raw))
    accented = bool(rules.VN_MARKS.search(raw.lower()))
    s, kept = _mask(raw)
    if len(kept) > 0xFF:
        return raw, reader.Reading(raw)
    s = _run(_typos(s, accented), accented, STEPS[:_AT])
    got = reader.read(s, accented, kept, whole)
    if got.main:
        got.main = _unmask(got.main, kept)
    for e in got.extras:
        e.name = f"chữ {_unmask(e.name, kept)}" if e.name != _unmask(e.name, kept) else e.name
    got.quoted = [re.sub("[\"“”'‘’«»]", "", k).strip() for k in kept]
    if got.main in kept:
        got.main = got.quoted[kept.index(got.main)]
    got.asks = [_unmask(a, kept) for a in got.asks]
    s = _run(got.text if got.active else s, accented, STEPS[_AT:])
    return " ".join(_unmask(s, kept).split()) or ("" if got.active else raw), got


def prepare(text: str) -> str:
    """Câu đã viết lại bằng từ bộ luật hiểu, chỉ qua các bước thay chữ (không đọc theo lượt nói như ``understand``).

    Câu bộ luật vốn hiểu được thì giữ nguyên. Tab Bộ não AI trên Dash Knit chạy đúng hàm này bằng JavaScript."""
    raw = _l_n(_telex(unicodedata.normalize("NFC", text)))
    accented = bool(rules.VN_MARKS.search(raw.lower()))
    s, kept = _mask(raw)
    if len(kept) > 0xFF:
        return raw
    return " ".join(_unmask(_run(_typos(s, accented), accented, STEPS), kept).split()) or text


# ---------------- câu không xin hoa văn ----------------

_ASK = (r"(?<!\w)(?:bị|hỏng|gãy|đứt|kẹt|tuột|xoắn|rớt mũi|lỗi|làm sao|tại sao|vì sao|sao lại|thế nào|kiểu gì|cách nào|bao nhiêu|bao lâu"
        r"|mấy giờ|cảm ơn|cám ơn|xin chào|chào|alo|hello|giá|tiền|file|phiếu|màn hình|lưu|mở|xuất|gửi|tìm|in giúp|hôm qua|hôm nay|hôm trước)(?!\w)")
_ASK_FLAT = (r"(?<!\w)(?:bi loi|bi hong|bi rot|bi xoan|gay kim|kim gay|dut soi|rot mui|lam sao|tai sao|vi sao|the nao|kieu gi|bao nhieu|bao lau"
             r"|cam on|xin chao|chao em|chao anh|alo|hello|file|phieu|man hinh|tim (?:giup|ho|lai|file)|hom qua|hom nay|hom truoc)(?!\w)")
_BROKEN = (r"(?<!\w)(?:bị\s+(?:lỗi|rớt|đứt|gãy|xoắn|hỏng|kẹt|tuột|co|nhăn|thủng|lệch|móc|bung)|do đâu|làm sao|tại sao|vì sao"
           r"|bi (?:loi|rot|dut|gay|xoan|hong|ket|tuot|thung|lech))(?!\w)")
_WANT = r"(?<!\w)(?:muốn|cần|thích|đặt|vẽ|thiết kế|làm (?:cho|giúp|được)|hình|họa tiết|nền)(?!\w)"
_DESIGN = r"(?<!\w)(?:(?<!màn )hình(?!\s+như)|tông|cái gì|họa tiết|hoạ tiết|hoa văn|nền|màu|chữ|logo|pattern|background|sọc|kẻ|caro|ca rô|zigzag|bông tuyết|trái tim|ngôi sao)(?!\w)"


def off_topic(text: str) -> bool:
    """Câu hỏi, báo lỗi máy, chào hỏi, nhờ việc khác: có từ hỏi và không có từ nào nói về hoa văn."""
    raw = unicodedata.normalize("NFC", text)
    accented = bool(rules.VN_MARKS.search(raw.lower()))
    ask = _rx(_ASK, True) if accented else _rx(_ASK_FLAT, False)
    if _rx(_BROKEN, accented).search(raw) and not _rx(_WANT, accented).search(raw):
        return True  # "vải bị lỗi sọc ngang": tả lỗi, không phải xin mẫu sọc
    return bool(ask.search(raw)) and not _rx(_DESIGN, accented).search(raw)
