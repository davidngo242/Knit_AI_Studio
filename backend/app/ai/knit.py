"""Đọc phần kỹ thuật dệt trong lời nhắn: mặt sau, sợi dài, màu mỗi hàng, cò, bo, cỡ kim, chi số sợi, mật độ, giảm kim.

Hai việc tách nhau: :func:`read` chỉ đọc số và chữ người ta nói; :func:`warn` so các số đó với đúng ngưỡng của app
(``presets/machines.json``) và đúng tên luật, mức của bộ kiểm lỗi chung (``presets/check_rules.json`` qua
``engine.rules``). Bộ não không có ngưỡng riêng: đổi ngưỡng ở hai file đó thì cảnh báo ở đây đổi theo.

Câu được so ở dạng không dấu, cùng độ dài với câu gốc, nên một mẫu từ dùng cho cả câu có dấu lẫn không dấu; chỗ bỏ dấu
gây nhầm ("còn 7" với "con 7", "có" với "cò", "bỏ" với "bo") thì soi lại chữ gốc.
"""

from __future__ import annotations

import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path

from engine import rules as shared

from app.ai import rules
from app.ai.intent import Knit, KnitWarning

MACHINES = Path(__file__).resolve().parents[3] / "presets" / "machines.json"
@lru_cache(maxsize=1)
def machine() -> dict[str, dict]:
    out = {}
    for p in json.loads(MACHINES.read_text(encoding="utf-8"))["presets"]:
        d = p["density_per_10cm"]
        out[p["id"]] = {"bed": p["bed_needles"]["value"], "wales": d["wales"], "courses": d["courses"], "float": p["float_max_stitches"]["value"],
                        "cluster": p["min_cluster_stitches"]["value"], "colors": p["max_colors_per_row"]["value"],
                        "colors_max": p["max_colors_per_row"]["range"][1], "nm": [(r["from"], r["to"]) for r in p["yarn_count_nm"]["ranges"]]}
    return out


CARRIERS = 8       # số cò của máy ảo xưởng (engine/dat_check.Limits.max_carrier)
_N = r"(\d+(?:[.,]\d+)?)"
_WORDS = {"mot": 1, "hai": 2, "ba": 3, "bon": 4, "tu": 4, "nam": 5, "sau": 6, "bay": 7, "tam": 8, "chin": 9, "muoi": 10}
_NOT = r"(?:khoi|khong|ko|k|hong|dung|chang|boo|chua|tranh|chu dung|cho dung)"

# Mẫu từ, so trên câu không dấu
K: dict[str, str] = {
    "gauge": r"(?<!\w)(?:may|con|co kim|len|xuong|qua|sang|chay|kim|det)\s+(?:may\s+|con\s+|so\s+)*(7|12)(?:\s*(?:kim|g|gg))?(?![\w.,/]*\d)(?!\s*(?:mui|hang|cm|phan|mau|co|cai|con|ngay|x|cuon|lan|gio|nguoi)(?!\w))|(?<![\w.,])(7|12)\s*(?:g|gg|ga|ghe|gauge)(?!\w)|(?<!\w)(?:gauge|ga)\s+(7|12)(?!\w)",
    "gauge_other": r"(?<!\w)(?:con|may|co)\s+(?:con lai|kia)(?!\w)",
    "back_float": r"(?<!\w)(?:tha|de|cho|chay)\s+(?:soi\s+|no\s+|nos\s+|cho\s+|chay\s+)*(?:noi|troi|tu do|float)(?!\w)|(?<!\w)tha\s+soi(?!\w)|(?<!\w)(?:soi noi|soi troi|mat sau noi|float|troi tu do)(?!\w)",
    "back_birdseye": r"(?<!\w)(?:mat (?:con )?chim|(?:lam tam\s+)?so le\s+(?:tung|(?:1|mot))\s+mui(?:\s+(?:1|mot)\s+mui)?|bird'?s?\s*-?eye|birdeye)(?!\w)",
    "back_ladder": r"(?<!\w)(?:mat sau|lung|sau lung|phia sau|mat trong|kieu|det|chay|lam|qua|sang)\s+(?:\w+\s+){0,3}?(?:(?:nhu|giong)\s+)?(?:cai\s+)?(?:bac\s+)?thang(?!\s+(?:\d|nay|sau|truoc|gieng))(?!\w)|(?<!\w)(?:ladder|bac thang|(?:nhu|giong|kieu)\s+(?:cai\s+)?thang)(?!\w)",
    "back_bag": r"(?<!\w)(?:bag|(?:hai|2)\s+lop|mat sau\s+(?:\w+\s+){0,2}(?:dac|kin)|(?:trong ngoai|hai mat|2 mat)\s+(?:deu\s+)?(?:kin|dac)|lung (?:dac|kin))(?!\w)",
    "hole": r"(?<!\w)(?:nghi|bo cach|trong|khoang|khoan|cach nhau|cach|doan|float|noi|vat|dai nhat|tha dai|chay ngam|soi ngam)(?!\w)",
    "recount": r"(?<!\w)(?:ua|dem lai|nham|do lai|coi lai|chinh xac la|that ra)(?!\w)",
    "row_colours": rf"(?<!\w)(\d|{'|'.join(_WORDS)})\s+mau\s+(?:chung\s+|tren\s+|cho\s+|trong\s+|cung\s+)*(?:/|1|mot|moi|cung|tren)?\s*(?:mot\s+|1\s+)?hang(?!\w)|(?<!\w)(?:moi|mot|1|hang nao|hang)\s*(?:hang|\d+|nang nhat)?[^,.;]{{0,40}}?(?<!\w)(\d|{'|'.join(_WORDS)})\s+mau(?!\w)",
    "more_colours": rf"(?<!\w)(\d|{'|'.join(_WORDS)})\s+mau\s+(?:nua|khac|nua khong|ngoai nen)",
    "merge": r"(?<!\w)(?:gop|nhap|don)\s+[^,.;]{1,20}?\s+(?:vo|vao|voi|va)\s+[^,.;]{1,20}?(?:mot|lam 1|lai|roi|luon)(?!\w)",
    "carriers": r"(?<![\w.,])(\d{1,2})\s+(?:cai\s+)?co(?!\w)",
    "off_carriers": r"(?<!\w)(?:go|boo|bo bot|bot|rut|thao)\s+(?:ra\s+|bot\s+)*(\d{1,2})\s+(?:cai|co)(?!\w)",
    "rib_words": r"(?<!\w)(mot|hai|1|2)\s+(?:len|phai)\s+(mot|hai|1|2)\s+(?:xuong|trai)(?!\w)|(?<![\w.,])([12])\s*[x×]\s*([12])(?![\w.,]|\s*(?:cm|phan|m)(?!\w))",
    "rib": r"(?<!\w)bo\s+(?:gan\s+|cao\s+|rib\s+)*(1|2|mot|hai)\s*(?:x|\*|×|-|/|\s)\s*(1|2|mot|hai)(?!\w)(?!\s*(?:cm|phan|hang|cai|mau))",
    "rib_again": r"(?<!\w)(?:xuong|qua|sang|doi|thanh|lay|lam|chay|doi)\s+(1|2|mot|hai)\s*(?:x|\*|×|-|\s)\s*(1|2|mot|hai)(?!\w)(?!\s*(?:cm|phan|hang|cai|mau|kim|mui))",
    "doubled": r"(?<!\w)(?:gap doi|gap 2|be doi|gap lai)(?!\w)",
    "narrow": r"(?<!\w)(?:mo nach|bot|rut\s+\d|co (?:chu )?[vu]|co tron|giam|an vo|an vao|siet|chiet|lay vo|bop|ha kim|vo nach|tang)(?!\w)",
    "tuck": r"(?<!\w)(?:om|gai|chap|cham|bat soi|tuck|ma\s*1[12]|ma so 1[12])(?!\w)",
    "side_by_side": r"(?<!\w)(?:(?:hai|2|may)\s+mui\s+(?:chap|gai|om|bat soi|tuck)\s+(?:nam\s+)?(?:\w+\s+){0,3}?(?:ke|sat|lien|canh)|(?:chap|bat soi|tuck)\s+(?:\w+\s+){0,3}?(?:ke|sat|lien|canh)\s+(?:nhau|ke|rit|sat))(?!\w)",
    "gap": r"(?<!\w)(?:vat|bang|bay|bac cau|keo|chay)\s+(?:ngang\s+|qua\s+|dai\s+)*(?:khe\s+|khoang\s+|cho\s+)*(?:trong\s+)?(\d{1,3})\s+kim(?!\w)|(?<!\w)(?:khe|khoang|cho)\s+(?:kim\s+)?trong\s+(?:\w+\s+){0,3}?(\d{1,3})\s+kim(?!\w)|(?<!\w)(?:khoang|quang|cho|khe)\s+(?:\w+\s+){0,2}?(?:rong|trong|ho)\s+(\d{1,3})\s+kim(?!\w)|(?<![\w.,])(\d{1,3})\s+kim\s+(?:trong|bo trong|cha\s+(?:coo?\s+)?mui|(?:khong|ko)\s+(?:coo?\s+)?(?:vong|mui|det)|bo khong)(?!\w)",
    "cluster": r"(?<!\w)(?:dom|cum|hat|cham|mat|net|oc)\s+(?:\w+\s+){0,4}?(\d)\s+mui(?!\w)",
    "tuck_in": r"(?<!\w)(?:chen|them|cai|nhet|gai|cho|moc|bat|dat|gan|cham)\s+(?:\w+\s+){0,4}?(?:bat soi|chap|tuck)(?!\w)",
    "cable": r"(?<!\w)(?:van thung|day xoan|xoan thung|cable|bim|\d\s*qua\s*\d)(?!\w)",
    "intarsia": r"(?<!\w)(?:intarsia|inta|moi mang (?:mot|1) (?:cuon|co|soi)|tung mang rieng)(?!\w)",
    "jacquard": r"(?<!\w)(?:jacquard|jacquad|jaca|giac ca|gia ca)(?!\w)",
    "plain": r"(?<!\w)(?:tron\s+(?:mot|1)\s+mau|(?:mot|1)\s+mau\s+tron|tron\s+\w+\s+mot mau)(?!\w)",
    "fault": r"(?<!\w)(?:loi|(?<!van )thung|bi xoan|lech|nhan|co rum|rut mep|queo|kep|hu|que quat|lung lo|bung|le)(?!\w)",
    "broken": r"(?<!\w)(?:rot mui|rot|tuot mui|dut (?:soi|chi|hoai|lien)|bi dut|gay\s+(?:\d+\s+)?(?:cay\s+)?kim|ket xe|ket(?!\s+(?:hang|thuc|qua|hop|cau))|fail|bung|noi cuc|mat tieu|matz tieu|ho ra|hut mat|hut matz|lo thung|cuu sao|tong (?:nhau|cai|vo|vao|xe)|bao do|bao loi|bi loi|(?:khong|ko) cho xuat|bi kim|kim cap|xi mui|thung (?:lo|vai)|bi thung)(?!\w)",
    "ask": r"\?|(?<!\w)(?:duoc (?:khong|ko|hong|hem|k|chua)|(?:khong|ko|(?<!mau )(?<!nen )hong|hem|chua|k|hay sao|sao day|sao ta|bi gi|cai gi|(?:vay|the|ky) sao)(?!\w)\s*(?:em|anh|e|a|chi|ta|day|vay|nhi|ha|ban)?(?:\s+(?:em|e|anh|a))?\s*(?=,|$)|(?:nao|bao nhieu)\s+(?:\w+\s+){0,4}(?:em|e|anh|a|chi)\s*(?=,|$)|ha (?:em|anh|e|a|chi)|sao ky|bao nhieu|may phan|tai sao|vi sao|(?:tinh|lam|chinh|sua) sao|hay phai|hay lo|vay co|co phai|co (?:sao|bi gi|lech|le|noi|on|dat))(?!\w)",
    "fix": r"(?<!\w)(?:fix|sua (?:huong|cho|the|kieu) nao|tai (?:nos|no|sao|gi) hay|sua sao|sua ma|sua gi|chinh sao|lam sao het|cach sua|sua the nao|go .{0,12}duoc chua|xu ly sao|khac phuc|coi lai)(?!\w)",
}


def _rx(name: str) -> re.Pattern:
    return _compile(K[name])


@lru_cache(maxsize=None)
def _compile(p: str) -> re.Pattern:
    return re.compile(p)


def _num(x: str) -> float:
    return float(_WORDS[x]) if x in _WORDS else float(x.replace(",", "."))


_UNITS: list[tuple[str, object]] = [
    # "1 mét 2", "mét tám", "2 tấc", "3 phân rưỡi", "1m2" → cm
    (r"(?<!\w)(\d+|mot|hai|ba)?\s*(?:met|m)\s*(\d|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|ruoi)(?!\w)(?!\s*(?:mau|cai|kim|hang|cuon))",
     lambda m: f" {(_num(m[1]) if m[1] else 1) * 100 + (50 if m[2] == 'ruoi' else _num(m[2]) * 10):g} cm "),
    (rf"(?<![\w.,]){_N}\s*(?:tac)(?!\w)", lambda m: f" {_num(m[1]) * 10:g} cm "),
    (r"(?<!\w)(?:mot\s+)?tac(?!\w)", lambda m: " 10 cm "),
    (r"(?<![\w.,])(\d+)\s*(?:phan|cm)\s*(?:ruoi)(?!\w)", lambda m: f" {int(m[1]) + 0.5:g} cm "),
    (rf"(?<![\w.,]){_N}\s*(?:phan|cm)(?!\w)", lambda m: f" {_num(m[1]):g} cm "),
    # số viết bằng chữ: "mười sáu hàng", "hai mươi bốn kim" (phải đổi trước các số một chữ)
    (r"(?<!\w)(?:(hai|ba|bon|nam|sau|bay|tam|chin)\s+)?muoi(?:\s+(mot|hai|ba|bon|tu|nam|lam|sau|bay|tam|chin))?(?=\s+(?:kim|hang|mui|co|phan|cm)(?!\w))",
     lambda m: str(10 * _WORDS.get(m[1], 1) + ({"lam": 5}.get(m[2]) or _WORDS.get(m[2], 0)))),
    (rf"(?<!\w)(mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\s+(?=(?:kim|hang|mui|co|phan|cm|inch)(?!\w))", lambda m: f"{_WORDS[m[1]]} "),
    (r"(?<!\w)(\d+) (?=phan(?!\w))", lambda m: f"{m[1]} "),
    (r"(?<=\d) phan(?!\w)", lambda m: " cm "),
]
# Chữ có dấu mà bỏ dấu thì lẫn với từ kỹ thuật: đổi sang chữ khác trước khi bỏ dấu ("còn 7" không phải "con 7")
_KEEP_APART = {"còn": "conn", "có": "coo", "cỡ": "cor", "cổ": "coor", "cố": "coos", "bỏ": "boo", "bò": "bof", "bó": "bos", "hạ": "haj", "thang máy": "thangmay",
               "tháng": "thangs", "thằng": "thangf", "thắng": "thangz", "đốm": "dom", "nó": "nos", "nổ": "nor", "mất": "matz", "thử": "thu", "thu": "thuz", "hông": "khong", "hổng": "khong", "hỏng": "hongr", "dụng": "dungj", "dùng": "dungf", "đúng": "dungs",
               "dừng": "dungw", "đo": "ddo", "khởi": "khoiw", "khối": "khoiz", "khói": "khois", "rỗng": "trong", "rộng": "rong", "độ": "dow"}


def _flat(clause: str) -> str:
    s = unicodedata.normalize("NFC", clause).lower()
    for w, x in _KEEP_APART.items():
        s = re.sub(rf"(?<!\w){w}(?!\w)", x, s)
    s = rules.strip_accents(s)
    for p, r in _UNITS:
        s = _compile(p).sub(r, s)
    return " ".join(s.split())


def _clauses(text: str) -> list[tuple[str, str]]:
    """(vế gốc, dấu câu đứng sau)."""
    parts = re.split(r"((?<!\d)[.,;:!?…\n]+|[.,;:!?…\n]+(?!\d)|\s+(?=(?:mà|nhưng|ủa|à|á)\s))", text)
    return [(parts[i], parts[i + 1] if i + 1 < len(parts) else "") for i in range(0, len(parts), 2) if parts[i].strip()]


def _denied(s: str, at: int) -> bool:
    """Ngay trước chỗ ``at`` có lời phủ định: "khỏi mắt chim", "đừng lên con 7"."""
    return bool(re.search(rf"(?<!\w){_NOT}\s+(?:\w+\s+){{0,2}}$", s[:at].replace("boo ", "bo "))) and not re.search(r"(?<!\w)(?:khong|ko)\s+(?:sao|can)\s", s[:at])


def read(text: str) -> tuple[Knit, str, dict]:
    """(thông số dệt, câu còn lại cho phần hình và màu, chi tiết phụ để kiểm)."""
    k, more = Knit(), {"asks": [], "gauge": None, "hits": 0}
    _flat_text = not rules.VN_MARKS.search(text.lower())
    backs: list[str] = []
    rest: list[str] = []
    gauges: list[str] = []
    denied_gauge: list[str] = []
    floats: list[int] = []
    cm_gap: float | None = None
    carriers = 0
    cable_said = False
    span_rows: int | None = None
    count_to: int | None = None
    tech_words = 0
    full = " , ".join(_flat(c) for c, _ in _clauses(text))
    back_talk = bool(re.search(r"(?<!\w)(?:mat sau|lung|phia sau|soi|float|noi|mui|troi|mat trong)(?!\w)", full))
    for raw, sep in _clauses(text):
        s = _flat(raw)
        got = 0
        find = lambda n: _rx(n).search(s)  # noqa: B023, E731

        for m in _rx("gauge").finditer(s):
            g = f"{m[1] or m[2] or m[3]}G"
            (denied_gauge if _denied(s, m.start()) or re.search(r"^\s*(?:\w+\s+)?(?:hu|hongr|sua|ban|ket)(?!\w)", s[m.end():]) else gauges).append(g)
        if m := re.search(r"(?<!\w)(?:(?:con|may)\s+(?:kim\s+)?(?=min|thua)|may\s+(?:kim\s+)?|con\s+kim\s+)(tho|thua|min|nhuyen|day)(?!\w)", s):  # "con mịn" là 12G, "con kim thưa" là 7G
            if not re.search(r"(?:hay|chiu sao|khong|hong|ko)(?!\w)", s[m.end():]) and "hay" not in s.split():
                gauges.append("12G" if m[1] in ("min", "nhuyen", "day") else "7G")
        if find("gauge_other") and (seen := denied_gauge or gauges):
            gauges.append({"7G": "12G", "12G": "7G"}[seen[-1]])

        for name in ("bag", "ladder", "birdseye", "float"):
            for m in _rx(f"back_{name}").finditer(s):
                got += 1
                if not _denied(s, m.start()) and not (name == "float" and re.search(r"(?:dut|bi|het|chong|khong con|so)\s+(?:\w+\s+)?$", s[:m.start()])):
                    if name == "float" and k.mat_sau and re.fullmatch(r"float|soi noi", m[0]) and k.mat_sau != "float" and "sau" not in s and "lung" not in s:
                        continue
                    if re.search(r"(?<!\w)(?:nang qua|thi nang|lac dau|che|moc tay|khong chiu|chet|khong thich|day qua)(?!\w)", s[m.end():m.end() + 40]):
                        continue  # "bag thì nặng", "thả thì móc tay chết": kể ra để loại
                    k.mat_sau = name  # type: ignore[assignment]
                    backs.append(name)

        got += _structure(s, k)
        if find("cable"):
            cable_said, got = True, got + 1
        got += _narrow(s, k, more)
        got += _density(s, k, more)

        # bo: kiểu, cao mấy hàng hay cm
        rib = find("rib") or find("rib_words") or (find("rib_again") if k.bo else None)
        if rib and not _denied(s, rib.start()):
            last_rib = [m for m in _rx("rib_words").finditer(s) if not _denied(s, m.start())]
            rib = last_rib[-1] if last_rib and last_rib[-1].start() > rib.start() else rib
            a, b = (int(_num(x)) for x in [g for g in rib.groups() if g][:2])
            if (max(a, b), min(a, b)) in ((1, 1), (2, 1), (2, 2)):
                k.bo, got = f"{max(a, b)}x{min(a, b)}", got + 1  # type: ignore[assignment]
                more["rib_open"] = more.get("rib_open", True)
        if re.search(r"(?<!\w)(?:bo|gau)(?!\w)", s) and rib:
            s = re.sub(r"(?<!\w)gau(?!\w)", "bo", s)
        if re.search(r"(?<!\w)bo(?!\w)(?!.*\d\s*(?:cm\s*)?x\s*\d+\s*cm)", s) or more.get("rib_open"):
            area = s[re.search(r"(?<!\w)bo(?!\w)", s).start():] if re.search(r"(?<!\w)bo(?!\w)", s) else s
            if m := re.search(r"(?:cao\s+(?:\w+\s+)?)?(?<![\w.,x])(\d{1,3})\s+hang(?!\w)", area):
                if not re.search(r"(?<!\w)(?:cu|moi|cach)\s+$", area[:m.start()]):
                    k.bo_hang, got = int(m[1]), got + 1
            if m := re.search(rf"(?:cao|cao len|xuong|len|lay|con|thanh|det)\s+(?:\w+\s+)?{_N}\s+cm", area) or re.search(rf"(?<![\w.,x]){_N}\s+cm", area):
                k.bo_cm, got = _num(m[1]), got + 1
            more["rib_open"] = not (k.bo_hang or k.bo_cm)
        if (m := re.search(r"(?:tuc(?: la)?|bang|nghia la)\s+(\d{1,3})\s+hang", s)) and k.bo_cm and not k.bo_hang:
            k.bo_hang, got = int(m[1]), got + 1
        if k.bo_cm and find("doubled") or more.get("double") and k.bo_cm:
            k.bo_cm, more["double"] = k.bo_cm * 2, False
        elif find("doubled") and not k.bo_cm:
            more["double"] = True

        # cò và màu mỗi hàng
        n = sum(int(m[1]) for m in _rx("carriers").finditer(s) if not re.search(r"(?:toi da|muc|gioi han|hang|nm)\s+(?:la\s+)?$", s[:m.start()])
                and not (m[0].endswith("co") and _flat_text and re.match(r"\s+(?:\d|hop|the|duoc|bi|sao|phai|khong|ko|bao|may|gi|len|bot|ai)(?!\w)", s[m.end():])) and not _rx("off_carriers").search(s[max(0, m.start() - 6):m.end()]))
        off = find("off_carriers")
        if n or off and carriers:
            carriers, got = carriers + n - (int(off[1]) if off else 0), got + 1
        got += _colours(s, k, more)

        if re.search(r"(?<!\w)(?:chung|cung)\s+(?:mot|1|mot cai)?\s*hang(?!\w)", s) and not k.mau_hang:  # "navy, kem, đỏ, cam chạy chung một hàng"
            left, named = text.lower(), set()
            for w, c, _ in sorted(rules.COLOR_WORDS, key=lambda x: -len(x[0])):  # tên dài trước: "đỏ đô" không đếm thêm "đỏ"
                left, n_ = re.subn(rf"(?<!\w){re.escape(w)}(?!\w)", " ", left)
                named |= {c} if n_ else set()
            if len(named) > 1:
                k.mau_hang, got = len(named), got + 1

        # chập, khe trống, cụm nhỏ, hoa văn trên bo
        got += _tucks(s, more)
        if (m := re.search(r"kim\s+(\d+)\s+(?:toi|den)\s+(?:kim\s+)?(\d+)", s)):  # hai khối "kim 40 tới 90", "kim 110 tới 150": khe ở giữa
            if (last := more.get("block")) and int(m[1]) > last and re.search(r"(?<!\w)trong(?!\w)", full):
                k.khe = int(m[1]) - last - 1
            more["block"], got = int(m[2]), got + 1
        if m := find("gap"):
            k.khe, got = int(next(g for g in m.groups() if g)), got + 1
        elif m := find("cluster"):
            k.cum, got = int(m[1]), got + 1
        if find("tuck_in") and not _denied(s, find("tuck_in").start()):
            k.bat_soi, got = True, got + 1

        # sợi dài mặt sau: mấy mũi trống
        if find("recount") and floats and not k.mat_do:
            nums = [int(m[1]) for m in re.finditer(r"(?<![\w.,-])(\d{1,2})(?!\w)(?!\s*(?:cm|cai|gio))", s)]
            floats = nums[-1:] or floats
        elif back_talk and not k.khe and not k.cum:
            for m in re.finditer(r"(?<![\w.,])(?:(\d{1,2})\s*-\s*)?(\d{1,2})\s+(?:mui|kim)(?!\w)", s):
                if re.search(r"(?:giam|chap|xoan|moi lan|le|day lot|lot|cao|vien)\s+(?:\w+\s+)?$", s[:m.start()]) or re.match(r"\s+(?:chap|bat soi|tuck|trai|phai)(?!\w)", s[m.end():]) or cable_said or k.giam and "kim" in m[0]:
                    continue
                if _rx("hole").search(s) or "soc doc" in full or m[0].endswith("mui") and re.search(r"(?<!\w)(?:soi|dai|xa)(?!\w)", s):
                    if not re.search(r"(?:con lai|toi da|(?:khong|ko) qua|gioi han|muc)[^,]*$", s[:m.start()]):
                        floats.append(int(m[2]))
                        got += 1
            if (m := re.search(rf"(?<!\w)(?:cach nhau|vat|soi|khoang trong)\s+(?:\w+\s+){{0,8}}?{_N}\s+cm", s)) and not re.search(r"(?<!\w)(?:bo|than|kho|mieng)(?!\w)", s):
                cm_gap, got = _num(m[1]), got + 1

        # kim, hàng của mảnh
        if more.get("side") and not span_rows and (m := re.search(r"(?<!\w)(?:trong|conn|conn dung|sau|chi conn)\s+(?:\w+\s+)?(\d{2,3})\s+hang(?!\w)", s)):
            span_rows = int(m[1])
        if m := re.search(r"(?<!\w)(?:rong|ngang)\s+(\d{1,3})\s+(?:mui|kim)\s+(?:\w+\s+)?(?:cao|doc|dai)\s+(\d{1,3})\s+hang", s):
            if not re.search(r"(?<!\w)(?:than|tam|manh|ao|khan|vai)(?!\w)", s[:m.start()]):  # "bông rộng 25 mũi cao 31 hàng": cỡ của hình
                k.hinh_kim, k.hinh_hang, got = int(m[1]), int(m[2]), got + 1
        if (m := re.search(r"(?<![\w.,])(\d{1,3})\s+kim\s+x\s+(\d{1,3})\s+hang", s)) and re.search(r"(?<!\w)(?:bong|hinh|con|cay|logo|qua|trai)\s+\w+\s*$", s[:m.start()]):
            k.hinh_kim, k.hinh_hang, got = int(m[1]), int(m[2]), got + 1  # "bông tuyết 41 kim x 41 hàng"
        used = got
        if m := re.search(r"moi ben\s+(?:\w+\s+){0,4}?(\d{1,3})\s+kim(?!\w)", s):  # "mỗi bên phải mất 24 kim"
            if int(m[1]) >= 8 and not re.search(r"(?<!\w)(?:bot|giam)\s+\d", s):
                more["side"], more["narrow"], got = int(m[1]), True, got + 1
        for m in re.finditer(r"(?<![\w.,/-])(?<!giuong )(\d{2,3})\s+(?:cay\s+)?kim(?!\w)", s):
            v, before = int(m[1]), s[:m.start()]
            if v < 24 or v in (k.khe, k.hinh_kim, more.get("side")) or more.get("swatch") not in (None, "done") or "ra" in s.split() and " cm" in s or re.search(r"(?:giam|gap|moi lan|cach|ngang qua|dong|conn|xuong|toi|den|tong)\s*$", before) and not re.search(r"(?:len|giu)\s*$", before):
                if re.search(r"(?:xuong|conn|toi|den)\s*$", before):
                    count_to = v
                continue
            if k.mat_do and v in k.mat_do or re.search(r"(?:mat do|10 cm|1 inch)", s) and v < 90:
                continue
            if k.so_kim and re.search(r"(?:trong|cho|khoang)\s*$", before):
                continue
            if re.search(r"(?:hinh|con \w+|logo|hoa|chu)\s+(?:\w+\s+){0,2}$", before) and not re.search(r"(?:than|may|manh|con (?:7|12))", before):
                k.hinh_kim = v
            else:
                k.so_kim = v
            got += 1
        for m in re.finditer(r"(?<![\w.,/-])(\d{2,4})\s+hang(?!\w)(?!\s+\d)", s):
            v, before = int(m[1]), s[:m.start()]
            if v in (k.bo_hang, k.hinh_hang) or more.get("courses") and " cm" in s or k.mat_do and v in k.mat_do or re.search(r"(?:moi|cu|cach|soc ngang|soc|di thang|thang)\s*(?:\w+\s+)?$", before) or v < 30 or re.search(r"(?<!\w)(?:rai|trong|giam)\s+(?:\w+\s+)?$", before) or more.get("side") or more.get("swatch") not in (None, "done") or "ra" in s.split() and " cm" in s:
                if re.search(r"(?:rai|trong)\s+(?:\w+\s+)?$", before) or more.get("side"):
                    span_rows = v
                continue
            if k.hinh_kim and not k.so_kim:
                k.hinh_hang = v
            else:
                k.so_hang = v
            got += 1

        swatch = more.get("swatch")
        sized = _size(s, k, more)  # chỉ nói khổ thì chưa phải câu kỹ thuật
        if swatch and swatch != "done":
            more["swatch"] = swatch
        # chi số sợi
        if (m := re.search(rf"(?<!\w)nm\s*{_N}\s*(?:/\s*(\d))?(?!\w)", s) or re.search(rf"(?<!\w)(?:chi so soi|soi)\s*(?:nm\s*|la\s*)*{_N}\s*(?:/\s*(\d))?(?!\s*(?:mui|kim|cm|hang|mau|cuon|ky|kg|cai|co|lop)(?!\w))(?!\w)", s)
                or re.search(rf"(?<![\w.,]){_N}\s*(?:/\s*(\d)\s*)?nm(?!\w)", s)
                or re.search(r"(?<![\w.,/-])(\d{2})\s*/\s*([234])(?![\w/])", s) and re.search(r"(?<!\w)(?:soi|ton|dau|cuon|cone|chap|kho)(?!\w)", s) and re.search(r"(?<![\w.,/-])(\d{2})\s*/\s*([234])(?![\w/])", s)):
            ply = m[2] or ("2" if re.search(r"(?:chap|xe|xoan)\s+(?:doi|hai|2|lai doi)|chap doi", s) else "3" if re.search(r"(?:chap|xe)\s+(?:ba|3)", s) else "1")
            ends = re.search(r"(?<!\w)(2|3|4|hai|ba|bon)\s+dau(?!\w)", s)  # "đút hai đầu chung một cò"
            k.chi_so, got = round(_num(m[1]) / int(ply) / (int(_num(ends[1])) if ends else 1), 2), got + 1
        elif k.chi_so and (m := re.search(r"(?:chap|xe)\s+(doi|hai|2|ba|3)", s)) and not more.get("plied"):
            k.chi_so, more["plied"], got = round(k.chi_so / (3 if m[1] in ("ba", "3") else 2), 2), True, got + 1

        got += bool(sized and tech_words)
        if got or gauges and not used and re.fullmatch(r"(?:\w+\s+){0,3}(?:7|12)\s*(?:g|kim)?(?:\s+\w+){0,2}", s):
            tech_words += bool(got)
            rest.append(_strip_tech(raw, bool(k.mau_hang)) + sep)
        else:
            rest.append(raw + sep)

    beds = {str(m["bed"]): g for g, m in machine().items()}
    bed = next((beds[m[1]] for m in re.finditer(r"giuong\s+(\d{3})\s+kim", full) if m[1] in beds), None)
    if bed and gauges and gauges[-1] != bed:
        more["bed_clash"], gauges, denied_gauge = f"Máy {gauges[-1]} chỉ có {machine()[gauges[-1]]['bed']} kim, giường {machine()[bed]['bed']} kim là máy {bed}: chạy máy nào?", [], []
    elif bed:
        gauges.append(bed)
    if len(backs) > 1 and re.search(r"(?:quay|tro|ve)\s+lai\s+(?:cai\s+)?(?:dau|ban dau|luc dau)", full):
        k.mat_sau = backs[0]  # type: ignore[assignment]
    elif len(set(backs)) > 1 and re.search(r"(?<!\w)ca (?:hai|2)(?!\w)", full):
        more["back_clash"], k.mat_sau = True, None
    if re.search(r"(?<!\w)(?:conn|con)\s+(?:cai\s+)?(?:nao|lai)\s+(?:thi\s+)?(?:lay|lam|dung|chon)", full):  # kể các kiểu mặt sau rồi loại dần
        listed = {n for n, p in (("bag", "bag|hai lop"), ("birdseye", "mat chim"), ("ladder", "thang"), ("float", "tha|float|soi noi|troi")) if re.search(rf"(?<!\w)(?:{p})(?!\w)", full)}
        out_ = {n for n, p in (("bag", "bag|hai lop"), ("birdseye", "mat chim"), ("ladder", "thang"), ("float", "tha|float|soi noi|troi"))
                if re.search(rf"(?<!\w)(?:{p})\s+(?:\w+\s+){{0,4}}?(?:nang|lac dau|che|moc tay|chet|day|khong chiu|khong thich|thua)(?!\w)", full)}
        if len(listed - out_) == 1:
            k.mat_sau = next(iter(listed - out_))  # type: ignore[assignment]
    more["gauge"] = gauges[-1] if gauges else None
    if not gauges and denied_gauge and len(set(denied_gauge)) == 1 and len(denied_gauge) == 1:
        more["gauge"] = {"7G": "12G", "12G": "7G"}[denied_gauge[0]]
    if cable_said:
        k.kieu = "cable"
    if carriers:
        k.so_co = carriers
    side = more.get("side") or (abs(k.so_kim - count_to) / 2 if k.so_kim and count_to else 0)
    if side and span_rows and k.giam is None and more.get("per_time"):  # "120 xuống 80 kim, mỗi lần 1 kim, rải trong 100 hàng"
        k.giam = (more["per_time"], int(span_rows / (side / more["per_time"])))
    if k.giam is None and more.get("per_time") and more.get("every") and not more.get("widen"):  # "6 hàng mới giảm", "mỗi lần 3 kim"
        k.giam = (more["per_time"], more["every"])
    if floats:
        k.soi_dai = max(floats)
    if k.kieu == "plain" and ((k.mau_hang or 0) > 1 or re.search(r"(?<!\w)(?:[2-9]|hai|ba|bon)\s+mau(?!\w)", full)) or _rx("plain").search(full) and _rx("jacquard").search(full):
        k.kieu, more["plain_and_colours"] = None, True
    on_rib = re.search(r"(?<!\w)(?:hoa van|hinh|logo|chu|jacquard|\d mau|nhieu mau|bong tuyet|soc)\s+(?:\w+\s+){0,5}?(?:len|tren|ngay|trong|o|vo|vao|chay)\s+(?:\w+\s+){0,2}?bo(?!\w)|(?<!\w)bo\s+(?:\w+\s+){0,3}?(?:co|coo|chay|det)\s+(?:\w+\s+){0,3}?(?:hoa van|hinh|[234] mau|jacquard|nhieu mau)(?!\w)", full)
    if on_rib and (k.bo or k.mau_hang or "mat phai" in full or "lo" in full.split()):
        more["front"] = True
    if cm_gap:
        more["cm_gap"] = cm_gap
    counts = re.search(r"(?<!\w)(?:bao nhieu|may|\d+)\s+(?:hang|kim|mui|co)(?!\w)|(?<!\w)(?:kim|mui) (?:voi|va) (?:hang|mui)(?!\w)", full)
    if not tech_words and counts and (_rx("broken").search(full) or _rx("ask").search(full) or re.search(r"(?<!\w)(?:quy|doi|tinh)\s+(?:\w+\s+)?(?:ra|sang|thanh)?", full)):
        tech_words = 1
    more["convert"] = bool(counts and re.search(r"(?<!\w)(?:quy|tu quy|quy doi|tinh ra|doi ra|bao nhieu (?:hang|kim)|may (?:hang|kim))(?!\w)", full))
    more["hits"] = tech_words
    if tech_words or more.get("tuck") or k.co and gauges:
        fault, fix, ask = _rx("fault").search(full), _rx("fix").search(full), _rx("ask").search(full + ("?" if "?" in text else ""))
        full = re.sub(r"(?<!\w)(?:dung|khoi|khong)\s+(?:coo?\s+)?bao (?:loi|do)|(?:con (?:7|12)|may)\s+(?:\w+\s+){0,2}ket(?!\w)|conn ket", " ", full)
        k.viec = "loi_may" if _rx("broken").search(full) or fix and (fault or more.get("tuck")) else "hoi_kt" if ask else None
    return k, " ".join("".join(rest).split()) if tech_words else text, more


def _structure(s: str, k: Knit) -> int:
    for name in ("jacquard", "intarsia", "plain"):
        if (m := _rx(name).search(s)) and not _denied(s, m.start()):
            if name == "plain" and re.search(r"(?<!\w)(?:bo|bo tay|vien)\s*$", s[:m.start()]):
                continue
            k.kieu = name if not (name == "jacquard" and k.kieu == "plain") else k.kieu  # type: ignore[assignment]
            return 1
    return 0


def _narrow(s: str, k: Knit, more: dict) -> int:
    """"giảm 1 kim mỗi 2 hàng", "cứ 4 hàng ăn vô 2 kim", "3 hàng 1 kim"; ý sau thay ý trước."""
    near = _rx("narrow").search(s) or re.search(r"(?<!\w)tu\s+\d+\s+kim\s+(?:\w+\s+)?(?:xuong|conn)(?!\w)", s)
    if near:
        more["narrow"] = True
    if not more.get("narrow"):
        return 0
    if m := re.search(r"(?:moi|mot|1)\s+(?:lan|phat)\s+(?:giam\s+|lay\s+|an\s+|vo\s+)*(\d{1,2})\s+kim", s):
        more["per_time"] = int(m[1])
    if m := re.search(r"(?<![\w.,])(\d{1,2})\s+hang\s+(?:moi|mot lan|1 lan|thi)?\s*(?:moi\s+)?giam(?!\w)", s):
        more["every"] = int(m[1])
    if m := re.search(r"(?<!\w)(?:bot|giam|rut|an vao|an vo|lay|boo|cung)\s+(?:di\s+|them\s+)?(\d)\s+kim(?!\w)", s):
        if int(m[1]) < 7:
            more["per_time"] = int(m[1])
    if m := re.search(r"(?<!\w)(?:cu|moi|cach)\s+(?:\w+\s+){0,3}?(\d{1,2})\s+hang(?!\w)|(?<![\w.,])(\d{1,2})\s+hang\s+(?:mot|1|moi)\s+(?:lan|ban|nhip|phat|bat)(?!\w)", s):
        more["every"] = int(m[1] or m[2])
        if k.giam and not re.search(r"\d\s+kim", s):  # "giãn ra 5 hàng một lần": chỉ đổi nhịp hàng
            k.giam = (k.giam[0], more["every"])
            return 1
    one = re.search(r"(?<![\w.,])(\d{1,2})\s+kim\s+(?:\w+\s+){0,3}?(\d{1,2})\s+hang(?!\w)", s)
    two = re.search(r"(?<![\w.,])(\d{1,2})\s+hang\s+(?:\w+\s+){0,3}?(\d{1,2})\s+kim(?!\w)", s)
    pick = (int(one[1]), int(one[2])) if one else (int(two[2]), int(two[1])) if two else None
    if not pick or pick[0] > 12 or pick[1] > 40:
        return int(bool(near))
    if re.search(r"(?<!\w)(?:tang|no|them)(?!\w)", s) and not re.search(r"(?<!\w)giam", s):
        more["widen"] = pick
        return 1
    k.giam = pick
    return 1


def _density(s: str, k: Knit, more: dict) -> int:
    """Mật độ đo trên miếng thử, đổi về số kim và số hàng trên 10 cm."""
    for key, w in (("wales", "kim|mui"), ("courses", "hang")):  # "60 kim ra 20 phân", "90 hàng ra 25 phân"
        if m := re.search(rf"(?<![\w.,]){_N}\s+(?:{w})\s+(?:ra|duoc|do duoc|bang|dai|la)\s+(?:dung\s+)?{_N}\s+cm", s):
            if 10 <= _num(m[1]) / _num(m[2]) * 10 <= 160 and (more.get("swatch") or "ra" in m[0].split()):
                more[key], more["ratio"] = _num(m[1]) / _num(m[2]) * 10, True
    if more.get("ratio"):
        if more.get("wales") and more.get("courses") and not k.mat_do:
            k.mat_do, more["swatch"] = (round(more["wales"]), round(more["courses"])), "done"
            return 1
        if re.search(r"(?:kim|mui|hang)\s+(?:ra|duoc|bang)", s):
            return 1
    if re.search(r"(?<!\w)(?:mieng (?:thu|thur|do|ddo|mau|vuong)|cat vuong|o vuong|mieng vai)(?!\w)", s):
        more["swatch"] = True
    if more.get("swatch") and not k.mat_do:  # "cắt vuông 5 phân, đếm 15 kim 21 hàng"; "100 kim 100 hàng, đo ngang 21,5 cao 15"
        box = more.setdefault("box", {})
        for key, p in (("k", rf"{_N}\s+(?:kim|mui)(?!\w)"), ("h", rf"{_N}\s+hang(?!\w)"), ("w", rf"(?:ngang|rong)\s+(?:\w+\s+)?{_N}\s+cm"),
                       ("t", rf"(?:cao|doc|dai)\s+(?:\w+\s+)?{_N}\s+cm"), ("sq", rf"{_N}\s+cm")):
            if m := re.search(rf"(?<![\w.,]){p}", s):
                box.setdefault(key, _num(m[1]))
        if {"k", "h"} <= box.keys() and ({"w", "t"} <= box.keys() or "sq" in box):
            w, t = (box["w"], box["t"]) if {"w", "t"} <= box.keys() else (box["sq"], box["sq"])
            a, b = box["k"] / w * 10, box["h"] / t * 10
            if 10 <= a <= 130 and 10 <= b <= 180:
                k.mat_do = (round(a), round(b))
                more["swatch"] = "done"
                return 1
        if box.keys() & {"k", "h", "sq", "w"}:
            return 1
    unit = next((u for u in (re.search(rf"(?<![\w.,]){_N}\s+cm(?!\w)", s), ) if u), None)
    inch = re.search(rf"(?<![\w.,]){_N}\s*inch", s)
    if re.search(r"(?<!\w)(?:khoang|cach nhau|bo|cao|kho|dai|rong)(?!\w)", s) and not re.search(r"(?<!\w)(?:mat do|duoc|dem|do)(?!\w)", s):
        unit = None
    base = _num(inch[1]) * 2.54 if inch else _num(unit[1]) if unit else None
    kim = re.search(rf"(?<![\w.,]){_N}\s+(?:kim|mui)(?!\w)", s)
    hang = re.search(rf"(?<![\w.,]){_N}\s+hang(?!\w)", s)
    if base and (kim or hang):
        both = bool(kim and hang)
        a = _num(kim[1]) / base * 10 if kim else None
        b = _num(hang[1]) / base * 10 if hang else None
        if both and 10 <= a <= 120 and 10 <= b <= 160:
            k.mat_do = (round(a), round(b))
            return 1
        if a and 10 <= a <= 120 and re.search(r"(?<!\w)(?:ngang|duoc|dem|do)(?!\w)", s):
            more["wales"] = a
        if b and 10 <= b <= 160 and re.search(r"(?<!\w)(?:doc|cao|duoc|dem|do)(?!\w)", s):
            more["courses"] = b
        if more.get("wales") and more.get("courses"):
            k.mat_do = (round(more["wales"]), round(more["courses"]))
            return 1
        return int(bool(more.get("wales") or more.get("courses")))
    if (m := re.search(r"(?<![\w.,])(\d{2,3})\s*x\s*(\d{2,3})(?!\s*(?:cm|\w))", s)) and re.search(r"(?<!\w)(?:mat do|giat|mieng thu|mieng do)(?!\w)", s):
        k.mat_do = (int(m[1]), int(m[2]))
        return 1
    if (kim or hang) and re.search(r"(?<!\w)(?:mat do|mieng thu|mieng do|giat|dem lai)(?!\w)", s) and kim and hang and _num(kim[1]) < 120 and _num(hang[1]) < 160:
        k.mat_do = (round(_num(kim[1])), round(_num(hang[1])))
        return 1
    return 0


def _colours(s: str, k: Knit, more: dict) -> int:
    got = 0
    if more.get("row_open") and not re.search(r"(?<!\w)mau(?!\w)", s) or re.search(r"hang (?:\w+ )?(?:ngang )?.*(?:dong|nhieu|nang) nhat", s) and "mau" not in s.split():  # "chỗ đông nhất mới có ba thôi"
        if m := re.search(rf"(?:coo?|la|moi|cung)\s+(\d|{'|'.join(_WORDS)})(?:\s+(?:thoi|a|ha))?\s*$", s):
            k.mau_hang, more["row_open"] = int(_num(m[1])), False
            return 1
    if m := re.search(rf"(?<!\w)(\d{{1,2}}|{'|'.join(_WORDS)})\s+(?:mau|sac)(?!\w)", s):
        n = int(_num(m[1]))
        if re.search(r"(?<!\w)hang(?!\w)", s) and not re.search(r"(?<!\w)(?:lo|don|kho|ra|giao|nhap|may|len)\s+hang(?!\w)|hang\s+(?:loat|hoa)(?!\w)", s) or more.get("row_open"):
            if not _denied(s, m.start()) and not re.search(r"(?:thay|thay co|nhin)\s+(?:\w+\s+){0,2}$", s[:m.start()]):
                k.mau_hang, got = n, 1
        elif _rx("more_colours").search(s):
            more["figure_colours"] = n
            got = 1
    elif re.search(r"(?<!\w)(?:hang (?:nao|nang nhat|nhieu nhat|con)|moi hang)(?!\w)", s):
        more["row_open"] = True
    if more.get("figure_colours") and re.search(r"(?<!\w)hang(?!\w)", s) and re.search(r"(?<!\w)(?:du|het|deu co)(?!\w)", s) and not k.mau_hang:
        k.mau_hang, got = more["figure_colours"] + 1, 1  # nền cộng các màu của hình
    if k.mau_hang and not more.get("merged") and _rx("merge").search(s):
        k.mau_hang, more["merged"], got = k.mau_hang - 1, True, 1
    return got


def _tucks(s: str, more: dict) -> int:
    code = re.search(r"(?<!\w)(?:ma|code)\s*(?:so\s*)?(1[12])(?!\w)", s)
    if code:
        more["code"] = code[1]
    bed = re.search(r"(?<!\w)(?:giuong|giuong kim|mat)\s+(truoc|sau)(?!\w)", s)
    if bed and re.search(r"(?<!\w)(?:vong|giu|kim|mui|loop)(?!\w)", s):
        more["bed"] = bed[1]
    if _rx("tuck").search(s):
        more["tuck"] = True
    if _rx("tuck").search(s) or more.get("tuck"):  # "kim 34 ôm sợi, kim 35 cũng ôm"
        for m in re.finditer(r"(?<!\w)kim\s+(\d{1,3})(?!\w)", s):
            if _rx("tuck").search(s):
                near = more.setdefault("tucked", [])
                more["adjacent"] = more.get("adjacent") or any(abs(int(m[1]) - n) == 1 for n in near)
                near.append(int(m[1]))
        if more.get("adjacent"):
            return 1
    if (m := re.search(r"(?<!\w)(?:chap|bat soi|tuck)\s+(?:\w+\s+){0,3}?kim\s+(\d+)\s*(?:voi|va|,|roi)?\s*(?:kim\s+)?(\d+)", s)) and int(m[2]) - int(m[1]) == 1:
        more["adjacent"] = True
        return 1
    if (m := _rx("side_by_side").search(s)) and not re.search(r"(?<!\w)(?:khong|ko|dung|tranh)(?!\w)", s[:m.end()]):
        more["adjacent"] = True
        return 1
    return int(bool(code))


def _size(s: str, k: Knit, more: dict) -> int:
    """Khổ mảnh: "50 ngang 60 dài", "khổ 125 cao 90", "55 x 68", "ngang 60 cao 70"."""
    if more.get("rib_open") and re.search(r"(?<!\w)bo(?!\w)", s) or more.pop("swatch", None) or re.search(r"(?<!\w)(?:bo|mieng thu|mat do|inch)(?!\w)", s) and not re.search(r"(?<!\w)(?:than|ngang|kho)(?!\w)", s):
        return 0
    num = rf"(\d{{2,3}}(?:[.,]\d)?)(?:\s+cm)?"
    for p, flip in ((rf"(?<!\w)(?:ngang|rong|kho)\s+(?:\w+\s+)?{num}\D{{1,14}}?(?:cao|dai|doc)\s+(?:\w+\s+)?{num}(?!\s*(?:kim|hang|mui))", False),
                    (rf"(?<![\w.,]){num}\s+(?:ngang|rong)\D{{1,8}}{num}\s+(?:cao|dai|doc)", False),
                    (rf"(?<!\w)(?:dai|cao)\s+(?:\w+\s+)?{num}\D{{1,14}}?(?:ngang|rong)\s+(?:\w+\s+)?{num}(?!\s*(?:kim|hang|mui))", True),
                    (rf"(?<![\w.,]){num}\s*x\s*{num}(?!\s*(?:kim|hang|mui|\d))", False)):
        if m := re.search(p, s):
            a, b = _num(m[1]), _num(m[2])
            if k.mat_do and (round(a), round(b)) == k.mat_do or re.search(r"(?<!\w)giat(?!\w)", s):
                return 0
            k.co = (b, a) if flip else (a, b)
            return 1
    one, two = (re.search(rf"(?<!\w)(?:{w})\s+(?:\w+\s+)?{num}(?!\s*(?:kim|hang|mui))", s) for w in ("ngang|rong|kho", "cao|dai|doc"))
    if one:
        more["w"] = _num(one[1])
    if two and not k.bo_cm:
        more["h"] = _num(two[1])
    if more.get("w") and more.get("h") and not k.co:
        k.co = (more["w"], more["h"])
        return 1
    return 0


_TECH = re.compile(r"(?<!\w)(?:thang|thước kẻ|kim thưa|(?<!bo )gấu(?=\s+(?:\d|thân|áo|tính|bung|hai|một|cao|bo))|đi thẳng|đo(?=\s)|do(?=\s+(?:ngang|doc|cao|lai|duoc|xong|thu)(?!\w))|thả sợi|tha soi|để trôi|thả trôi|miếng thử|mieng thu|bị kẹt|\d+(?:[.,/]\d+)?\s*(?:kim|hàng|hang|mũi|mui|cò|phân|cm|tấc|nm|inch|g|gg)|(?:kim|hàng|hang|con|máy|may|mã|ma|nm|bo)\s*\d+(?:[x/]\d+)?|"
                   r"mắt chim|mat chim|sợi nổi|soi noi|bag|jacquard|intarsia|(?:gộp|nhập|dồn)[^,.;]{1,20}?(?:vô|vào|với|và)[^,.;]{1,14}|sau lung|cò|mũi|giường|chập|kim|hàng|hang|lưng|mặt sau|mat sau|phía sau|sau lưng|mặt trong)(?!\w)", re.I)


def _strip_tech(clause: str, row_colours: bool) -> str:
    """Vế kỹ thuật vẫn có thể kèm hình, màu: bỏ số và từ kỹ thuật, giữ phần còn lại."""
    s = _TECH.sub(" ", clause)
    if not rules.VN_MARKS.search(clause.lower()):  # không dấu: "do" thường là đo, độ, đó; chỉ bỏ ở chỗ chắc chắn không phải màu đỏ
        s = re.sub(r"(?<!\w)(?:(?<=mat )|(?<=bao )|(?<=cai )|(?<=cho )|(?<=thu ))do(?!\w)|(?<!\w)do(?=\s+(?:ra|duoc|lai|tam|dai|rong|kho|bi|nen)(?!\w))", " ", s, flags=re.I)
    return re.sub(r"(?<!\w)\d+\s*(?:màu|mau)(?!\w)", " ", s, flags=re.I) if row_colours else s


def warn(k: Knit, gauge: str | None, more: dict, text: str) -> tuple[list[KnitWarning], list[str]]:
    """So thông số với ngưỡng chung. Trả về (cảnh báo, câu cần hỏi lại)."""
    out: list[KnitWarning] = []
    asks: list[str] = []
    all_machines = machine()
    lim = all_machines.get(gauge or "")

    def add(rule: str, msg: str) -> None:
        if not any(w.rule == rule for w in out):
            out.append(KnitWarning(rule=rule, level=shared.level(rule), text=msg))

    wales = (k.mat_do or (lim["wales"],))[0] if lim else k.mat_do[0] if k.mat_do else None
    if lim:
        if k.so_kim and k.so_kim > lim["bed"]:
            add("bed_width", f"{k.so_kim} kim vượt giường {lim['bed']} kim của máy {gauge}: giảm bề ngang hoặc chia hai mảnh.")
        elif k.co and round(k.co[0] * wales / 10) > lim["bed"]:
            add("bed_width", f"Rộng {k.co[0]:g} cm cần khoảng {round(k.co[0] * wales / 10)} kim, vượt giường {lim['bed']} kim của máy {gauge}: giảm bề ngang hoặc chia hai mảnh.")
    colours, usual, top = k.mau_hang or 0, 3, 4
    if lim:
        usual, top = lim["colors"], lim["colors_max"]
    if colours > top:
        add("row_colors", f"{colours} màu trong một hàng vượt mức {top}: gộp hoặc bỏ màu ở hàng đó mới dệt được.")
    elif colours > usual:
        add("row_colors_many", f"{colours} màu trong một hàng: dệt được nhưng hơn mức thường là {usual}, vải dày và chậm hơn.")
    gap = k.soi_dai or (round(more["cm_gap"] * wales / 10) if more.get("cm_gap") and wales else None)
    if gap and k.mat_sau != "bag":
        if lim and gap > lim["float"]:
            add("float", f"Sợi mặt sau dài {gap} mũi, quá {lim['float']} mũi của máy {gauge}: chèn bắt sợi, hoặc đổi mặt sau đặc.")
        elif not lim and gap > min(m["float"] for m in all_machines.values()):
            asks.append(f"Chạy máy 7G hay 12G? Sợi dài {gap} mũi thì 7G chỉ cho {all_machines['7G']['float']}, 12G cho {all_machines['12G']['float']}.")
    if more.get("adjacent"):
        add("tuck_adjacent", "Hai mũi bắt sợi sát nhau dễ thủng vải: dời một mũi ra, chừa ít nhất một mũi thường ở giữa.")
    if more.get("code") and more.get("bed") and {"11": "truoc", "12": "sau"}[more["code"]] != more["bed"]:
        right = {"truoc": ("trước", "11"), "sau": ("sau", "12")}[more["bed"]]
        add("tuck_bed", f"Vòng của kim ở giường {right[0]} thì mũi bắt sợi phải là mã {right[1]}, không phải {more['code']}.")
    if k.giam:
        rows, needles, bindoff = shared.narrowing()
        if k.giam[0] < bindoff and (k.giam[1] < rows or k.giam[0] > needles):
            add("narrow_fast", f"Giảm {k.giam[0]} kim mỗi {k.giam[1]} hàng là gắt: nên cách từ {rows} hàng, mỗi lần tối đa {needles} kim, không thì mép rút ngắn.")
    if k.so_kim and k.bo == "2x2" and k.so_kim % 4:
        add("rib_multiple", f"Bo 2x2 cần số kim chia hết cho 4: {k.so_kim} đổi thành {k.so_kim // 4 * 4} hoặc {k.so_kim // 4 * 4 + 4}.")
    if k.so_kim and k.bo == "2x1" and k.so_kim % 3 != 2:
        low = (k.so_kim - 2) // 3 * 3 + 2
        add("rib_multiple", f"Bo 2x1 cần số kim là bội của 3 cộng 2: {k.so_kim} đổi thành {low} hoặc {low + 3}.")
    drag, _ = shared.carrier_drag()
    if k.khe and k.khe >= drag:
        add("k11", f"Cò kéo sợi qua khe trống {k.khe} kim, từ {drag} kim trở lên dễ đứt hoặc kẹp sợi: tách cò hoặc bắt sợi ở mép.")
    elif k.khe and k.khe > shared.open_gap():
        add("gap", f"Sợi vắt qua khe trống {k.khe} kim, rộng hơn {shared.open_gap()} kim: bắt sợi ở mép hoặc cho cò vào riêng.")
    if k.so_co and k.so_co > CARRIERS:
        add("max_carrier", f"Đang tính {k.so_co} cò, quá {CARRIERS}: bớt ít nhất {k.so_co - CARRIERS} cò, hoặc gộp sợi.")
    if k.cum:
        if lim and k.cum < lim["cluster"]:
            add("small_cluster", f"Cụm màu {k.cum} mũi nhỏ hơn {lim['cluster']} mũi của máy {gauge}: vẽ to ra hoặc gộp vào màu bên cạnh.")
        elif not lim and k.cum < max(m["cluster"] for m in all_machines.values()):
            asks.append("Chạy máy 7G hay 12G? Cụm màu nhỏ nhất được phép khác nhau.")
    if more.get("front"):
        add("float_front", "Hoa văn nhiều màu trên hàng bo thì sợi lộ ra mặt phải: đưa hoa văn lên khỏi bo, hoặc bo một màu.")
    if k.chi_so and lim and not any(a <= k.chi_so <= b for a, b in lim["nm"]):
        said = " hoặc ".join(f"{a:g} đến {b:g}" for a, b in lim["nm"])
        add("yarn_count", f"Sợi Nm {k.chi_so:g} ngoài khoảng tham khảo của máy {gauge} (Nm {said}): dệt miếng thử trước.")

    if lim and k.co and k.so_kim and abs(k.co[0] * wales / 10 - k.so_kim) > 0.15 * k.so_kim:
        asks.append(f"Rộng {k.co[0]:g} cm ở máy {gauge} cần khoảng {round(k.co[0] * wales / 10)} kim, không khớp {k.so_kim} kim: theo số nào?")
    if lim and k.bo_cm and k.bo_hang and abs(k.bo_cm * (k.mat_do or (0, lim["courses"]))[1] / 10 - k.bo_hang) > 0.25 * k.bo_hang:
        asks.append(f"Bo cao {k.bo_cm:g} cm ở máy {gauge} là khoảng {round(k.bo_cm * (k.mat_do or (0, lim['courses']))[1] / 10)} hàng, không phải {k.bo_hang} hàng: theo số nào?")
    if more.get("bed_clash"):
        asks.append(more["bed_clash"])
    if more.get("back_clash"):
        asks.append("Mặt sau đặc hai lớp hay để sợi nổi cho nhẹ? Chỉ chọn được một.")
    if not gauge and not k.mat_do and more.get("convert") and not more.get("bed_clash"):
        asks.append("Chạy máy 7G hay 12G, mật độ đo được bao nhiêu? Có số đó mới đổi ra kim, hàng được.")
    if more.get("plain_and_colours"):
        asks.append("Trơn một màu hay hoa văn nhiều màu mỗi hàng?")
    return out, asks
