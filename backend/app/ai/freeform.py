"""Hiểu câu gõ tự do: gõ sai, không dấu, tiếng Anh, từ đồng nghĩa, họa tiết trong kho xưởng.

Chạy sau bộ luật (``rules.parse``) và trước model ngôn ngữ (nếu bật). Không sửa những gì bộ luật đã
hiểu chắc; chỉ đọc phần câu bộ luật bỏ lại:

1. Bỏ khỏi câu các từ bộ luật đã dùng (màu, bảng màu, hình mảnh, cỡ kim, số đo, chữ trong ngoặc)
   và từ chung chung ("hoa văn", "họa tiết", "hình").
2. Tìm phần còn lại trong kho họa tiết (``app.library.motifs``: từ gọi, lỗi gõ, BM25, theo nghĩa).
   Khớp tên hay từ gọi chắc chắn (``AUTO``) thì chọn luôn: khối dựng sẵn của engine thì đặt
   ``motif``, khối có lưới thì đặt ``block_id``. Các khối khác hiện thành gợi ý để người dùng bấm.
3. Họa tiết người dùng muốn mà kho không có thì đưa vào ``missing`` (giữ trong ``unknown``), để
   giao diện mời tải ảnh lên.
4. Màu và hình mảnh gõ sai chính tả (bộ luật bỏ sót) thì sửa theo từ gần nhất, có ghi "(sửa lỗi gõ)".

Khi biến tấu từ kho mẫu (có ``base_motif``) thì không đổi họa tiết, chỉ đọc màu.
"""

from __future__ import annotations

import re
import unicodedata

from app.ai import phrases, rules
from app.ai.intent import MOTIF_LABEL, PIECE_LABEL, BlockMatch, DesignIntent, Understood
from app.library import motifs
from app.search.text import fold_words as fold
from app.search.text import folded_tokens as tokens
from app.search.text import phrase_score, words
from engine import motif_draw, motif_icons
from engine.motif_blocks import float_limit

AUTO = 0.75        # khớp từ gọi từ mức này: chọn luôn
# Tên màu tiếng Anh (bộ luật chỉ có tiếng Việt): (từ, tên hiển thị, hex) theo bảng của bộ luật
EN_COLORS = [("navy", "Xanh navy", "#1f3a5f"), ("blue", "Xanh biển", "#1d4e89"), ("green", "Xanh lá", "#2f6b3a"),
             ("red", "Đỏ", "#b3362f"), ("white", "Trắng", "#f6f5ef"), ("black", "Đen", "#1d1d1f"),
             ("yellow", "Vàng", "#d9a441"), ("gold", "Vàng", "#d9a441"), ("cream", "Kem", "#efe6d2"),
             ("pink", "Hồng", "#e9b8c8"), ("grey", "Xám", "#8a8f98"), ("gray", "Xám", "#8a8f98"),
             ("brown", "Nâu", "#6b4226"), ("orange", "Cam", "#e07b39"), ("purple", "Tím", "#9b7fcf"),
             ("beige", "Be", "#d8c3a5")]
SUGGEST = 0.5      # từ mức này: hiện gợi ý
MAX_SUGGEST = 5

GENERIC = ["hoa văn", "họa tiết", "hoạ tiết", "hình", "mẫu", "kiểu", "cái", "chiếc", "trên", "nền", "màu",
           "làm", "cho", "với", "và", "có", "giống", "dệt", "áo", "thân", "pattern", "motif", "with", "and"]


def _residual(text: str, intent: DesignIntent) -> str:
    """Câu sau khi bỏ phần bộ luật đã hiểu (dạng đã bỏ dấu, tách từ bằng khoảng trắng)."""
    s = _plain(text, intent).lower()
    s = re.sub(r"(?<!\w)với(?!\w)", " ", s)  # "với" bỏ dấu trùng "voi": bỏ trước khi bỏ dấu
    s = re.sub(r"\d+(?:[.,]\d+)?\s*[x×*]\s*\d+(?:[.,]\d+)?\s*(?:cm)?", " ", s)  # kích thước
    s = re.sub(r"\b(?:7|12)\s*g\b|\bkim\s*(?:7|12)\b|\b\d+\b", " ", s)
    words = [w for w, *_ in rules.COLOR_WORDS] + [w for w, _ in rules.PALETTE_WORDS] + \
            [w for w, _ in rules.PIECE_WORDS] + list(rules.NUMBER_WORDS)
    if intent.motif_found:
        words += [w for w, m in rules.MOTIF_WORDS if m == intent.motif]
    words += [u for u in intent.unknown if u in rules.WHOLE_MOTIFS or u == rules.ROSE]  # "sọc dọc": không để "sọc" kéo về sọc ngang
    folded = " " + fold(s) + " "
    for w in sorted(words + [g for g in GENERIC if g != "với"], key=len, reverse=True):
        fw = fold(w)
        if fw:
            folded = re.sub(rf"(?<= ){re.escape(fw)}(?= )", " ", folded)
    return " ".join(folded.split())


def _plain(text: str, intent: DesignIntent) -> str:
    """Câu không còn phần chữ cần dệt."""
    s = unicodedata.normalize("NFC", text)
    if rules.find_text(s):
        return rules.without_text(s)
    span = rules.caps_text(s) if intent.text else None
    return rules.blank(s, *span) if span else s


def _match(hit, rec: dict, gauge: str) -> BlockMatch:
    fl = (rec.get("float") or {}).get(gauge) or {}
    return BlockMatch(
        id=rec["id"], name=rec["name"], score=hit.score, via=hit.via, matched=hit.matched,
        motif=rec.get("motif"), label=rec.get("label", ""), label_text=motifs.LABELS.get(rec.get("label", ""), ""),
        width=rec.get("width") or 0, height=rec.get("height") or 0, thumb=motifs._thumb(rec),
        float_ok=fl.get("ok"), max_float=fl.get("max_float"), float_limit=fl.get("limit") or float_limit(gauge),
    )


def _drop_unknown(intent: DesignIntent, rec: dict) -> None:
    names = {fold(a) for a in motifs.expand_aliases(rec["name"], rec.get("aliases", []))}
    intent.unknown = [u for u in intent.unknown if not any(f" {fold(u)} " in f" {n} " for n in names)]


# Từ nối không bao giờ là chữ gõ sai của tên màu ("xanh trên", "xanh, viền" không phải "xanh biển")
JOINERS = {"tren", "nen", "vien", "va", "voi", "cho", "mau", "background", "on", "with", "and"}
XANH_KINDS = {"la", "bien", "duong", "navy", "reu", "ngoc", "dam", "nhat"}
PLANTS = {"cay", "thong", "rung"}


def _bare_xanh(res_tokens: list[str], intent: DesignIntent, found: list[tuple[int, str, str, str, bool]]) -> tuple[int, str, str, str, bool] | None:
    """"xanh" đứng một mình: cây cỏ thì xanh lá ("cây thông xanh"), còn lại xanh biển."""
    if any(n.startswith("Xanh") for n in [*intent.color_names, *(f[2] for f in found)]):
        return None
    for i, tok in enumerate(res_tokens):
        after = res_tokens[i + 1] if i + 1 < len(res_tokens) else ""
        if tok != "xanh" or after in XANH_KINDS:
            continue
        is_bg = i > 0 and res_tokens[i - 1] in ("nen", "background")
        green = not is_bg and bool(PLANTS & set(res_tokens[max(0, i - 3):i]))
        name, hexv = ("Xanh lá", "#2f6b3a") if green else ("Xanh biển", "#1d4e89")
        return i, tok, name, hexv, is_bg
    return None


def _misread(typed: list[str], word: str, exact: bool) -> bool:
    """Chữ người gõ là một từ thật khác tên màu ("đó" với "đỏ", "trong" với "trắng"), không phải gõ sai."""
    if any(rules.VN_MARKS.search(w) for w in typed) and " ".join(typed) != word and any(
            w in phrases.REAL_WORDS and w not in word.split() for w in typed):
        return True
    if exact:
        return False
    marked = set("".join(typed)) - set(word)
    return any(w in phrases.REAL_FLAT for w in typed) or any(rules.VN_MARKS.search(c) for c in marked)  # "tặng" có dấu mà "trắng" không có


def _fix_colors(typed: list[str], intent: DesignIntent) -> None:
    """Màu bộ luật bỏ sót (gõ sai, câu lẫn có dấu và không dấu, tiếng Anh).

    Câu chưa có màu nào: nhận cả màu gõ đúng mà bộ luật bỏ qua. Câu đã có màu: chỉ thêm màu gõ sai
    (mức khớp dưới 1) chưa có trong danh sách; màu đứng sau "nền" lên đầu.
    """
    res_tokens = [fold(w) for w in typed]
    if intent.palette_id and not intent.color_names or not res_tokens:
        return
    accented = any(rules.VN_MARKS.search(w) for w in typed)
    have = set(intent.colors[:len(intent.color_names)])
    found: list[tuple[int, str, str, str, bool]] = []  # (vị trí, chữ gõ, tên, hex, là nền)
    typo = ""
    for word, name, hexv in [*rules.COLOR_WORDS, *EN_COLORS]:
        s, span = phrase_score(res_tokens, word)
        if not span or s < AUTO:
            continue
        got = typed[span[0]:span[1]]
        if accented and got == ["tim"]:
            continue  # câu có dấu: "tim" là trái tim, màu thì gõ "tím"
        if intent.color_names and s >= 1.0 and not (accented and len("".join(got)) >= 4 and not any(rules.VN_MARKS.search(w) for w in got)
                                                    and " ".join(got) != word):
            continue  # đã có màu: chỉ nhận thêm màu gõ không dấu trong câu có dấu ("chữ KNIT trang nền đỏ")
        if s < 1.0 and JOINERS & set(res_tokens[span[0]:span[1]]) or _misread(typed[span[0]:span[1]], word, s >= 1.0):
            continue
        if hexv in have or any(f[3] == hexv for f in found):
            continue
        if any(f[0] < span[1] and span[0] < f[0] + len(f[1].split()) for f in found):
            continue  # chồng lên màu đã nhận ("xanh navy" và "navy")
        is_bg = rules.is_ground(" ".join(res_tokens[:span[0]]) + " ") or res_tokens[span[1]:span[1] + 1] == ["background"]
        typo = typo or (" (sửa lỗi gõ)" if s < 1.0 else "")
        found.append((span[0], " ".join(res_tokens[span[0]:span[1]]), name, hexv, is_bg))
    if xanh := _bare_xanh(res_tokens, intent, found):
        found.append(xanh)
        intent.unknown = [u for u in intent.unknown if fold(u) != "xanh"]
    if not found:
        return
    found.sort(key=lambda f: (not f[4], f[0]))
    old = list(zip(intent.color_names, intent.colors))
    lead = [(f[2], f[3]) for f in found if f[4]]
    tail = [(f[2], f[3]) for f in found if not f[4]]
    pairs = (lead + old + tail)[:4]
    hexes = [h for _, h in pairs]
    base = rules.PALETTES[intent.palette_id or "navy"][1]
    intent.colors = hexes if len(hexes) > 1 else hexes + [h for h in base if h not in hexes][: 4 - len(hexes)]
    intent.color_names = [n for n, _ in pairs]
    intent.understood = [u for u in intent.understood if not (u.field == "colors" and (u.source == "" or u.label.startswith("Màu:")))]
    intent.understood.append(Understood(field="colors", label="Màu: " + ", ".join(intent.color_names) + typo,
                                        source=", ".join(f[1] for f in found)))


def _fix_piece(res_tokens: list[str], intent: DesignIntent) -> None:
    if intent.piece or not res_tokens:
        return
    best = (0.0, "", None)
    for word, piece in rules.PIECE_WORDS:
        if " " not in word.strip():
            continue  # chỉ sửa cụm nhiều từ ("bo cổ", "tay áo"); từ đơn dễ nhầm
        s, span = phrase_score(res_tokens, word)
        if span and AUTO <= s < 1.0 and s > best[0]:
            got, want = res_tokens[span[0]:span[1]], tokens(word)
            if len(got) == len(want) and any(a != b and len(a) == len(b) <= 2 for a, b in zip(got, want)):
                continue  # từ hai chữ cái khác hẳn: "đồ len", "mũ len" không phải "áo len" gõ sai
            best = (s, " ".join(got), piece)
    if best[2]:
        intent.piece = best[2]  # type: ignore[assignment]
        intent.understood.append(Understood(field="piece", label=PIECE_LABEL[best[2]] + " (sửa lỗi gõ)", source=best[1]))


def enrich(text: str, intent: DesignIntent, base_motif: str | None = None) -> DesignIntent:
    out = intent.model_copy(deep=True)
    residual = _residual(text, out)
    res_tokens = tokens(residual)
    gauge = out.gauge or "12G"
    _fix_piece(res_tokens, out)
    whole = next((u for u in out.unknown if u in rules.WHOLE_MOTIFS or u == rules.ROSE), "")
    plain = re.sub(rf"(?<!\w)(?:trăng|{whole or 'trăng'}|{fold(whole) or 'trăng'})(?!\w)", " ", _plain(text, out), flags=re.I)
    _fix_colors(words(plain), out)  # "mặt trăng" không phải màu trắng
    if out.text:  # đã chọn chữ: hình nói kèm thì báo chưa làm được, không thay mất chữ
        names = [r["name"] for h, r in motifs.search(residual, k=3, min_score=AUTO, semantic=False) if h.via == "phrase"] if res_tokens else []
        rest = rules._Text(_plain(text, out))
        names += [w for w, m in rules.MOTIF_WORDS if m != "text" and w != "hoa" and rest.find(w)]
        for name in names:
            if not any(fold(u) in fold(name) or fold(name) in fold(u) for u in out.unknown):
                out.unknown.append(name)
        return _confidence(out)
    if base_motif is not None or not res_tokens and not whole:
        return _confidence(out)

    hits = motifs.search(residual, k=8, min_score=SUGGEST)
    if out.motif_found:
        hits = [(h, r) for h, r in hits if r.get("motif") != out.motif]
    chosen = None
    from_res = False
    if whole and not any(fold(whole) == fold(a) for h, r in motifs.search(whole, k=5, min_score=AUTO, semantic=False)
                         if r.get("cells") for a in [r["name"], *r.get("aliases", [])]):
        # kiểu hoa văn chưa có: báo đúng tên, không thay bằng khối gần giống
        if not out.motif_found:
            out.missing = [whole]
            _report_others(text, out)
            return _confidence(out)
    said = _where(text, next((u.source for u in out.understood if u.field == "motif"), ""))
    for u in out.unknown:  # bộ luật báo chưa hỗ trợ ("người tuyết") mà kho có: kho thắng
        if out.motif_found and said >= 0 and not _covers(text, u, said) and _where(text, u) > said:
            continue  # hình nói sau ("trái tim với ngôi sao"): giữ hình nói trước, hình này chỉ báo lại
        strong = [(h, r) for h, r in motifs.search(u, k=3, min_score=AUTO) if h.via == "phrase" and r.get("cells")]
        if strong:
            chosen = strong[0]
            hits = [chosen] + [x for x in hits if x[1]["id"] != chosen[1]["id"]]
            break
    if chosen is None and out.motif_found and not out.text:
        # cụm dài hơn thắng: "người tuyết" trong kho thắng "tuyết" (bông tuyết) bộ luật đã bắt
        msrc = tokens(next((u.source for u in out.understood if u.field == "motif"), ""))
        full = tokens(re.sub(r"[\"“”'‘’«»].*?[\"“”'‘’«»]", " ", text))
        for h, r in motifs.search(" ".join(full), k=5, min_score=AUTO, semantic=False):
            if (r.get("cells") and h.via == "phrase" and h.span and msrc
                    and len(tokens(h.matched)) > len(msrc) and set(msrc) <= set(full[h.span[0]:h.span[1]])):
                chosen = (h, r)
                out.understood = [u for u in out.understood if u.field != "motif"]
                hits = [chosen] + [x for x in hits if x[1]["id"] != r["id"]]
                break
    if chosen is None and not out.motif_found:
        chosen = next(((h, r) for h, r in hits if h.via == "phrase" and h.score >= AUTO), None)
        from_res = chosen is not None
    if chosen:
        h, rec = chosen
        src = " ".join(res_tokens[h.span[0]:h.span[1]]) if from_res and h.span else h.matched
        typo = " (sửa lỗi gõ)" if h.score < 1.0 else ""
        if rec.get("motif"):
            out.motif, out.motif_found = rec["motif"], True
            out.understood.append(Understood(field="motif", label=MOTIF_LABEL[rec["motif"]] + typo, source=src))
        else:
            out.block_id, out.motif_found = rec["id"], True
            out.understood = [u for u in out.understood if not (u.field == "motif" and u.source == "Noel")]
            out.trust_label = rec.get("label")
            out.understood.append(Understood(field="motif", label=f"Họa tiết kho: {rec['name']}{typo}", source=src))
        _drop_unknown(out, rec)
        if from_res is False and out.block_id:
            old = next((u for u in intent.understood if u.field == "motif" and u.source not in ("Noel", "")), None)
            if old and fold(old.source) not in fold(" ".join([rec["name"], h.matched])):
                out.understood = [u for u in out.understood if u != old]
                out.unknown.append(MOTIF_LABEL[intent.motif])
    out.blocks = [_match(h, r, gauge) for h, r in hits if r.get("cells")][:MAX_SUGGEST]
    if chosen and chosen[1].get("cells") and not any(b.id == chosen[1]["id"] for b in out.blocks):
        out.blocks.insert(0, _match(chosen[0], chosen[1], gauge))
    out.missing = [u for u in out.unknown if not motifs.search(u, k=1, min_score=AUTO, semantic=False)]
    if not out.motif_found and not hits and not out.missing:
        # "hình/con/họa tiết + X" mà không ai hiểu X: có thể là họa tiết kho chưa có ("con hươu sừng to")
        left = _after_cue(text, set(res_tokens))
        if left:
            out.missing.append(left)
    if not out.motif_found and not out.missing and (lone := _known_name(text)):
        out.missing.append(lone)
    _report_others(text, out)
    return _confidence(out)


def _where(text: str, phrase: str) -> int:
    """Vị trí (theo từ) của ``phrase`` trong câu, -1 nếu không có."""
    ws, ph = tokens(text), tokens(phrase)
    return next((i for i in range(len(ws) - len(ph) + 1) if ph and ws[i:i + len(ph)] == ph), -1)


def _covers(text: str, phrase: str, at: int) -> bool:
    i = _where(text, phrase)
    return i >= 0 and i <= at < i + len(tokens(phrase))


GARMENTS = {"găng tay", "găng", "mũ", "nón", "tất", "vớ", "giày", "áo", "quần", "váy", "khăn", "túi"}


def is_garment(name: str) -> bool:
    """"đôi găng tay" trong câu là món cần làm, không phải hình trên áo."""
    core = re.sub(r"^(?:cái|chiếc|đôi|cai|chiec|doi)\s+", "", name.lower())
    return core in GARMENTS or core in {fold(g) for g in GARMENTS}


def _report_others(text: str, out: DesignIntent) -> None:
    """Mỗi mẫu mới có một hình: hình thứ hai trong câu ("bông tuyết và tuần lộc") thì báo ở ``unknown``."""
    main = [fold(x) for x in out.missing] + [fold(u.source) for u in out.understood if u.field == "motif"]
    if out.block_id and (rec := motifs.get(out.block_id)):
        main += [fold(a) for a in motifs.expand_aliases(rec["name"], rec.get("aliases", []))]
    if out.motif_found and out.motif in MOTIF_LABEL:
        main += [fold(w) for w, m in rules.MOTIF_WORDS if m == out.motif]
    if not main:
        return
    t = rules._Text(_plain(text, out))
    names = [w for w, m in rules.MOTIF_WORDS if m != "text" and w not in ("hoa", "tim", "vằn")] + ["ngôi sao", "cây thông", "zigzag", "chấm bi"]
    for name in sorted(names, key=len, reverse=True):
        f = fold(name)
        if t.find(name) and not any(f" {f} " in f" {x} " or f" {x} " in f" {f} " for x in [*main, *map(fold, out.unknown)]):
            out.unknown.append(name)
    if out.motif_found and (icon := motif_icons.find(_plain(text, out))) and not is_garment(icon.text):
        f = fold(icon.text)
        if not any(f" {f} " in f" {x} " or f" {x} " in f" {f} " for x in [*main, *map(fold, out.unknown)]):
            out.unknown.append(icon.text)


def _known_name(text: str) -> str:
    """Tên hình Bộ não vẽ được mà câu không có từ báo ("voi xám nền trắng", "cat on white background")."""
    s = unicodedata.normalize("NFC", text).lower()
    accented = bool(rules.VN_MARKS.search(s))
    words = re.findall(r"[^\W_]+", s)
    skip = {w for g in GENERIC for w in g.split()} | {w for p, _ in rules.PIECE_WORDS for w in p.split()} | {"len"}
    skip = skip if accented else {fold(w) for w in skip}
    names = {a.lower() for p in motif_draw.PICTOGRAMS for a in p.aliases}
    folded = {fold(a) for a in names}
    for n in range(min(4, len(words)), 0, -1):
        for i in range(len(words) - n + 1):
            part = " ".join(words[i:i + n])
            if n == 1 and (len(part) < 2 or part in skip or any(part == w for w, *_ in rules.COLOR_WORDS)):
                continue
            if n == 1 and not accented and i > 0 and part not in names:
                continue  # câu không dấu: một chữ giữa câu dễ nhầm ("cho", "ca", "bo")
            if part in names or not accented and part in folded or motif_icons.lookup(part):
                return part
    return ""


PEOPLE = {"trai", "gai", "em", "anh", "chi", "nho", "minh", "toi", "tui", "be", "nha", "la"}  # "con trai", "con em": người mặc, không phải con vật
POINTING = {"em", "anh", "chi", "minh", "toi", "tui", "nay", "kia", "tren", "nhu", "gui", "dinh"}  # "hình em gửi", "hình này": ảnh kèm, không phải tên
CUES = ("hinh", "con", "hoa tiet", "hoa van", "in", "motif", "theo kieu")


def _after_cue(text: str, keep: set[str]) -> str:
    """Các từ còn lại (chưa ai hiểu) đứng ngay sau một từ báo họa tiết, giữ dấu như người gõ."""
    words = re.findall(r"\w+", unicodedata.normalize("NFC", text).lower())
    folded = [fold(w) for w in words]
    for i in range(len(words)):
        for cue in CUES:
            n = len(cue.split())
            if " ".join(folded[i:i + n]) == cue:
                if i + n < len(words) and folded[i + n] in {"con": PEOPLE, "hinh": POINTING}.get(cue, ()):
                    continue
                j, picked = i + n, []
                while j < len(words) and folded[j] in keep:
                    picked.append(words[j])
                    j += 1
                if picked:
                    lead = words[i] + " " if cue == "con" else ""
                    return (lead + " ".join(picked))[:40]
    return ""


def _confidence(out: DesignIntent) -> DesignIntent:
    strong = out.motif_found + bool(out.color_names or out.palette_id)
    out.confidence = "cao" if strong == 2 and not out.unknown else ("trung bình" if strong else "thấp")
    return out
