"""Bộ não tự vẽ họa tiết khi kho chưa có (SPEC-BONAO-01 mục 2.9).

Thứ tự thử:
  1. kho     từ gọi đã có trong kho họa tiết (thợ đã duyệt lần trước): dùng luôn, không vẽ lại
  2. dựng sẵn hình pixel KnitAI tự vẽ trong ``engine.pictograms`` khớp trọn tên (24 hình, không cần mạng)
  3. model   module AI đang chọn cho việc "Hiểu mô tả" (Ollama, Gemini, dịch vụ tương thích OpenAI,
             Claude nếu xưởng bật) vẽ lưới pixel dạng JSON. ``prefer_model`` thì hỏi model trước bước 2
  4. dựng sẵn khớp một phần ("cá voi" → hình cá), ghi rõ là hình tạm
Không đường nào ra hình thì trả ``via=None`` kèm lời nhắn (mời tải ảnh lên hoặc bật model).

Lưới nào cũng qua ``engine.motif_draw.repair`` (thu khổ, bỏ mũi lẻ, giới hạn màu mỗi hàng, thêm mũi
đỡ sợi) rồi bộ kiểm. Bản vẽ chưa duyệt mang nhãn ``external_unverified`` (phỏng đoán, khóa xuất .DAT).
Thợ duyệt thì ``save`` đưa vào kho với tên và từ gọi vừa gõ, nhãn ``synthetic_draft`` (đã qua bộ
kiểm, chưa dệt thử); lần sau gõ lại từ đó thì tìm thấy ngay trong kho.

Không vẽ nhân vật, logo, thương hiệu có bản quyền: chặn bằng danh sách ngắn trước khi gọi model,
và model được dặn từ chối.
"""

from __future__ import annotations

import re
import unicodedata

import numpy as np
from pydantic import BaseModel, Field

from app.ai import providers, rules
from app.library import motifs
from engine import motif_blocks as mb
from engine import motif_draw as md

fold = md._fold  # cùng cách bỏ dấu với hình dựng sẵn; không phụ thuộc lõi tìm kiếm

CUES = ("hinh", "con", "cai", "chiec", "hoa tiet", "hoa van", "motif", "in", "theo kieu", "kieu", "mau")
# Nhân vật, thương hiệu hay gặp: không vẽ (bản quyền). Danh sách ngắn, model còn được dặn tự từ chối.
PROTECTED = ("mickey", "minnie", "donald", "pikachu", "pokemon", "hello kitty", "doraemon", "nobita", "sonic",
             "mario", "elsa", "spiderman", "spider man", "batman", "superman", "snoopy", "minion", "totoro",
             "nike", "adidas", "puma", "gucci", "louis vuitton", "chanel", "disney", "marvel", "logo")
DRAFT_LABEL = "external_unverified"   # bản vẽ chưa duyệt: phỏng đoán, khóa xuất .DAT
SAVED_LABEL = "synthetic_draft"       # thợ đã duyệt, đã qua bộ kiểm, chưa dệt thử
DEFAULT_COLORS = ["#efe6d2", "#1f3a5f", "#b3362f"]


class DrawnArt(BaseModel):
    """Câu trả lời model phải theo (JSON)."""
    refuse: bool = Field(False, description="true nếu là nhân vật, logo, thương hiệu có bản quyền hoặc không vẽ được")
    reason: str = Field("", description="lý do từ chối, tiếng Việt, ngắn")
    name_vi: str = Field("", description="tên chủ thể tiếng Việt có dấu, ví dụ 'con rùa'")
    name_en: str = Field("", description="tên tiếng Anh, ví dụ 'turtle'")
    rows: list[str] = Field(default_factory=list, description="các hàng lưới từ trên xuống, chỉ gồm . # +")


SYSTEM = """Bạn vẽ họa tiết pixel cho áo len dệt kim phẳng (jacquard 2 màu).
Trả về JSON đúng schema. rows là các hàng lưới từ trên xuống, mỗi ký tự một mũi:
'.' nền, '#' sợi chính, '+' sợi phụ (rất ít: mắt, đốm).
Yêu cầu hình: rộng {wmin}–{wmax} ký tự, cao {wmin}–{wmax} hàng, các hàng dài bằng nhau.
Hình là bóng (silhouette) khối liền, nhìn nghiêng hoặc chính diện, đặc trưng của chủ thể dễ nhận ra
ở cỡ nhỏ (tai thỏ dài, mai rùa, vòi voi...), không nét mảnh rời rạc, không chữ.
Không vẽ nhân vật hoạt hình, logo hay thương hiệu có bản quyền: khi đó refuse=true và rows rỗng."""


def subject_of(phrase: str) -> tuple[str, str]:
    """(chủ thể hiển thị, lõi): "hình con rùa xanh" → ("con rùa xanh", "rùa xanh"). Giữ dấu như người gõ."""
    s = unicodedata.normalize("NFC", phrase or "").strip().lower()
    s = re.sub(r"[\"“”'‘’«»]", " ", s)
    words = s.split()
    folded = [fold(w) for w in words]
    i = 0
    while i < len(words):  # bỏ từ báo họa tiết ở đầu ("hình", "họa tiết"), giữ "con" để hiển thị
        for cue in CUES:
            n = len(cue.split())
            if " ".join(folded[i:i + n]) == cue and cue != "con":
                i += n
                break
        else:
            break
    words = _drop_colors(words[i:])
    subject = " ".join(words)[:40]
    core = " ".join(words[1:]) if words and fold(words[0]) in ("con", "cai", "chiec") and len(words) > 1 else subject
    return subject, core


def _drop_colors(words: list[str]) -> list[str]:
    """Bỏ tên màu ("con rùa xanh lá" → "con rùa"): màu đi vào bảng màu, không phải chủ thể."""
    colors = sorted({fold(w) for w, _, _ in rules.COLOR_WORDS} | {"xanh", "mau", "nen"}, key=len, reverse=True)
    folded = [fold(w) for w in words]
    keep = [True] * len(words)
    for i in range(len(words)):
        for c in colors:
            n = len(c.split())
            if keep[i] and " ".join(folded[i:i + n]) == c:
                for j in range(i, min(len(words), i + n)):
                    keep[j] = False
                break
    out = [w for w, k in zip(words, keep) if k]
    return out or words


def is_protected(text: str) -> bool:
    s = " " + fold(text) + " "
    return any(f" {fold(p)} " in s for p in PROTECTED)


def _model_provider() -> str | None:
    pid = providers.load_config().get("tasks", {}).get("parse", "rules")
    return pid if pid != "rules" and providers.is_configured(pid) else None


def _from_model(pid: str, subject: str, gauge: str) -> tuple[np.ndarray | None, dict]:
    sz = md.size_of(gauge)
    system = SYSTEM.format(wmin=sz["min"], wmax=sz["max"])
    out = providers.call_json(pid, system, f"Vẽ: {subject}", DrawnArt)
    art = DrawnArt.model_validate(out)
    meta = {"name_vi": art.name_vi, "name_en": art.name_en}
    if art.refuse:
        return None, {**meta, "refused": art.reason or "Model từ chối vẽ chủ thể này"}
    if not md.rows_ok(art.rows):
        return None, {**meta, "error": "Lưới model trả về không đúng định dạng"}
    try:
        cells = md.parse_rows(art.rows)
    except ValueError as e:
        return None, {**meta, "error": str(e)}
    fill = np.count_nonzero(cells) / cells.size
    if cells.shape[0] < 4 or cells.shape[1] < 4 or not 0.12 <= fill <= 0.9:
        return None, {**meta, "error": "Hình model vẽ quá nhỏ hoặc gần như kín ô"}
    return cells, meta


def _result(subject: str, core: str, gauge: str, via: str | None, **kw) -> dict:
    return {"subject": subject, "core": core, "gauge": gauge, "via": via, "provider": kw.pop("provider", None),
            "block": kw.pop("block", None), "label": kw.pop("label", None), "message": kw.pop("message", ""), **kw}


def _drawn_block(drawn: md.Drawn, colors: list[str], gauge: str) -> dict:
    blk = md.to_block(drawn, colors)
    rec = {"cells": blk.cells, "colors": blk.colors, "width": blk.width, "height": blk.height}
    return {**rec, "thumb": motifs._thumb(rec), "float": mb.float_report(np.asarray(blk.cells), mb.float_limit(gauge)).to_dict(),
            "fixes": drawn.fixes, "checks": drawn.checks}


def draw(text: str, *, gauge: str = "12G", colors: list[str] | None = None, n_colors: int = 2,
         use_model: bool = True, prefer_model: bool = False) -> dict:
    """Vẽ chủ thể trong ``text`` (chưa lưu vào kho). Xem docstring của module."""
    gauge = gauge if gauge in md.SIZE else "12G"
    subject, core = subject_of(text)
    cols = (list(colors or []) + DEFAULT_COLORS[len(colors or []):])[:3]
    if not subject:
        return _result(subject, core, gauge, None, message="Chưa thấy chủ thể để vẽ (ví dụ: con rùa, quả táo)")
    if is_protected(subject):
        return _result(subject, core, gauge, None, refused=True,
                       message="Không tự vẽ nhân vật, logo hay thương hiệu có bản quyền. Dùng hình của khách có giấy phép (tải ảnh lên).")

    for q in dict.fromkeys([subject, core]):
        hits = [(h, r) for h, r in motifs.search(q, k=3, min_score=0.75, semantic=False)
                if h.via == "phrase" and r.get("cells")]
        if hits:
            h, r = hits[0]
            return _result(subject, core, gauge, "kho", label=r.get("label"), block_id=r["id"],
                           block={**motifs.public(r, with_cells=True)},
                           message=f"Kho đã có \"{r['name']}\" ({motifs.LABELS.get(r.get('label', ''), '')})")

    notes: list[str] = []
    cells, via, provider, meta = None, None, None, {}
    hit = md.match_pictogram(subject) or md.match_pictogram(core)
    full = hit is not None and hit[1] in (fold(subject), fold(core))
    if full and not prefer_model:  # hình dựng sẵn khớp trọn: chắc, chạy không cần mạng, không tốn lượt model
        cells, via, meta = hit[0].cells, "dung_san", {"name_vi": hit[0].name}
    pid = _model_provider() if use_model else None
    if cells is None and pid:
        try:
            cells, meta = _from_model(pid, subject, gauge)
        except providers.ProviderError as e:
            meta = {"error": str(e)}
        if meta.get("refused"):
            return _result(subject, core, gauge, None, refused=True, provider=pid,
                           message=f"Model không vẽ: {meta['refused']}")
        if cells is not None:
            via, provider = "model", pid
        elif meta.get("error"):
            notes.append(f"Model ({pid}): {meta['error']}; dùng hình dựng sẵn")
            meta = {}
    if cells is None and hit is not None:
        cells, via = hit[0].cells, "dung_san"
        if full:
            meta = {"name_vi": hit[0].name}
        else:  # "cá voi" chỉ khớp "cá": vẽ tạm, không lấy tên hình làm từ gọi
            notes.append(f"Chưa có hình \"{core}\", dùng tạm hình \"{hit[0].name}\"")
    if cells is None:
        msg = ("Chưa vẽ được \"" + subject + "\": hình dựng sẵn chưa có. Bật Ollama hoặc Gemini ở Cài đặt > Kết nối AI "
               "để Bộ não tự vẽ mọi từ, hoặc tải ảnh lên.") if not pid else \
              ("Chưa vẽ được \"" + subject + "\". Thử gõ khác đi hoặc tải ảnh lên.")
        return _result(subject, core, gauge, None, provider=pid, message=msg, notes=notes)

    drawn = md.repair(cells, gauge, n_colors)
    aliases = [a for a in dict.fromkeys([subject, core, meta.get("name_vi", ""), meta.get("name_en", "")]) if a]
    return _result(subject, core, gauge, via, provider=provider, label=DRAFT_LABEL,
                   label_text=motifs.LABELS[DRAFT_LABEL], aliases=aliases, notes=notes,
                   block=_drawn_block(drawn, cols, gauge), ok=drawn.checks["ok"],
                   message=("Bộ não tự vẽ" if via == "model" else "Hình dựng sẵn") + f" \"{subject}\": chưa dệt thử, "
                           "thợ duyệt thì vào kho.")


def save(name: str, cells: list[list[int]], *, aliases: list[str] | None = None, colors: list[str] | None = None,
         gauge: str = "12G", via: str = "", n_colors: int = 3) -> dict:
    """Thợ duyệt bản vẽ: kiểm lại phía máy chủ rồi đưa vào kho, tìm được bằng tên và từ gọi."""
    if is_protected(name) or any(is_protected(a) for a in aliases or []):
        raise ValueError("Không đưa nhân vật, logo hay thương hiệu có bản quyền vào kho")
    a = np.asarray(cells, dtype=np.int16)
    if a.ndim != 2 or a.size == 0 or a.min() < 0 or a.max() > 2 or max(a.shape) > 60:
        raise ValueError("Lưới không hợp lệ (0 nền, 1 sợi chính, 2 sợi phụ; tối đa 60 ô mỗi cạnh)")
    drawn = md.repair(a, gauge, n_colors)  # bộ kiểm chạy lại ở máy chủ, không tin lưới gửi lên
    if not drawn.checks["ok"]:
        raise ValueError("Bản vẽ chưa qua bộ kiểm: " + "; ".join(i["text"] for i in drawn.checks["items"] if not i["ok"]))
    cols = (list(colors or []) + DEFAULT_COLORS[len(colors or []):])[:3]
    return motifs.add(md.to_block(drawn, cols), name=name, aliases=aliases, label=SAVED_LABEL,
                      source={"kind": "draw", "via": via or "", "fixes": drawn.fixes}, gauge=gauge,
                      tags=["tự vẽ"])
