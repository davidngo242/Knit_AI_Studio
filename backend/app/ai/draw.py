"""Bộ não tự vẽ họa tiết khi kho chưa có (SPEC-BONAO-01 mục 2.9).

Thứ tự thử:
  1. kho     từ gọi đã có trong kho họa tiết (thợ đã duyệt lần trước): dùng luôn, không vẽ lại
  2. biểu tượng kho biểu tượng mở ``engine.motif_icons`` khớp trọn tên (289 hình, không cần mạng; 7G chỉ một phần)
     dựng sẵn hình KnitAI tự vẽ trong ``engine.pictograms`` khớp trọn tên (33 hình); tên trùng thì theo ``icons.txt``
  3. model   module AI đang chọn cho việc "Hiểu mô tả" (Ollama, Gemini, dịch vụ tương thích OpenAI,
             Claude nếu xưởng bật) tả hình bằng khối dạng JSON (``engine.motif_shapes``). ``prefer_model`` thì hỏi model trước bước 2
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

import json
import re
import unicodedata
from typing import Any

import numpy as np
from pydantic import BaseModel, Field, ValidationError

from app.ai import providers, rules
from app.library import motifs
from engine import motif_blocks as mb
from engine import motif_draw as md
from engine import motif_icons
from engine import motif_shapes as ms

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
    sym: bool = Field(False, description="true: chỉ tả nửa trái, máy soi gương qua x=50")
    shapes: list[list[Any]] = Field(default_factory=list, description='các khối, ví dụ ["e",50,50,30,20]')


SYSTEM = """Bạn thiết kế họa tiết cho áo len dệt kim phẳng 2 màu. Trả về JSON đúng schema.
Tả hình bằng các khối trên khung vuông 100 x 100 (x sang phải, y đi XUỐNG), hình chiếm gần hết khung.
Mỗi khối trong shapes là một mảng: ["e",cx,cy,rx,ry,góc] bầu dục; ["p",[x,y,...]] đa giác; ["c",[x,y,...]] khối cong
kín qua các điểm; ["l",dày,[x,y,...]] nét gấp khúc; ["s",dày,[x,y,...]] nét cong. Thêm "-" trước tên khối ("-e", "-l",
"-s"...) để khoét thành nền. Khối sau đè khối trước.
Lưới dệt chỉ rộng %(wmax)d mũi, một mũi rộng khoảng %(unit)d đơn vị: nét và khe dày ít nhất %(thick)d, mắt bán kính ít nhất %(eye)d.
Chọn dáng dễ nhận nhất: con vật bốn chân nhìn nghiêng; mặt, côn trùng, đồ vật cân đối nhìn thẳng và đặt sym=true, khi đó
chỉ tả nửa trái, máy tự soi gương qua x=50. Phóng to nét đặc trưng (tai thỏ, vòi voi, mai rùa). Các phần dính liền nhau
thành một bóng khối. Thân lớn thì khoét 1 đến 4 vân hoặc khe theo đúng cấu tạo thật. 5 đến 16 khối. Không chữ.
Ví dụ con cá: {"refuse":false,"reason":"","name_vi":"con cá","name_en":"fish","sym":false,"shapes":%(fish)s}
Không vẽ nhân vật hoạt hình, logo hay thương hiệu có bản quyền: khi đó refuse=true và shapes rỗng."""


def _system(gauge: str) -> str:
    wmax = md.size_of(gauge)["max"]
    fish = next(p for p in md.PICTOGRAMS if p.id == "ca")
    return SYSTEM % {"wmax": wmax, "unit": round(100 / wmax), "thick": round(110 / wmax), "eye": round(105 / wmax),
                     "fish": json.dumps(fish.shapes, separators=(",", ":"))}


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
            if cue == "cai" and i + 2 == len(words) and len(folded[i + 1]) == 1:
                continue  # "cái ô": bỏ "cái" thì còn một chữ, không rõ là gì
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
    out = providers.call_json(pid, _system(gauge), f"Vẽ: {subject}", DrawnArt)
    try:
        art = DrawnArt.model_validate(out)
    except ValidationError:
        return None, {"error": "Model trả về không đúng khuôn"}
    meta = {"name_vi": art.name_vi, "name_en": art.name_en}
    if art.refuse:
        return None, {**meta, "refused": art.reason or "Model từ chối vẽ chủ thể này"}
    try:
        cells = ms.rasterize(art.shapes, art.sym, gauge, md.size_of(gauge)["max"])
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
         use_model: bool = True, prefer_model: bool = False, large: bool = False) -> dict:
    """Vẽ chủ thể trong ``text`` (chưa lưu vào kho). Xem docstring của module.

    ``large``: thân 7G vẽ hình khổ 24 kim như 12G (khoảng 9 cm) cho dễ nhận, dùng được cả hình chỉ rõ ở 12G;
    mũi đỡ sợi và bộ kiểm vẫn theo ngưỡng 7G."""
    gauge = gauge if gauge in md.SIZE else "12G"
    size = "12G" if large else gauge
    subject, core = subject_of(text)
    bare = re.sub(r"^(?:(?:hình|con|cái|chiếc)\s+)+", "", unicodedata.normalize("NFC", text or "").strip().lower())
    icon = motif_icons.lookup(text, bare, subject, core)  # "con hồng hạc" tra "hồng hạc" trước khi mất chữ màu
    if icon and not motif_icons.lookup(subject, core):  # chữ màu nằm trong tên ("hồng hạc", "quả cam")
        subject = core = unicodedata.normalize("NFC", text).strip().lower()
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
    if hit and hit[0].id in md.FINE_ONLY and size == "7G":
        if not icon:
            notes.append(f"Hình \"{hit[0].name}\" chỉ rõ ở 12G")
        hit, full = None, False
    symbol = icon.grid(size) if icon else None
    if icon and symbol is None:
        notes.append(f"Hình \"{icon.name}\" trong kho biểu tượng chỉ rõ ở 12G")
    if symbol is not None and not prefer_model:
        cells, via, meta = symbol, "bieu_tuong", {"name_vi": icon.name}
    elif full and not prefer_model:  # hình dựng sẵn khớp trọn: chắc, chạy không cần mạng, không tốn lượt model
        cells, via, meta = hit[0].grid(size), "dung_san", {"name_vi": hit[0].name}
    pid = _model_provider() if use_model else None
    if cells is None and pid:
        try:
            cells, meta = _from_model(pid, subject, size)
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
    if cells is None and symbol is not None:
        cells, via, meta = symbol, "bieu_tuong", {"name_vi": icon.name}
    if cells is None and hit is not None:
        cells, via = hit[0].grid(size), "dung_san"
        if full:
            meta = {"name_vi": hit[0].name}
        else:  # "cá voi" chỉ khớp "cá": vẽ tạm, không lấy tên hình làm từ gọi
            notes.append(f"Chưa có hình \"{core}\", dùng tạm hình \"{hit[0].name}\"")
    if cells is None and (icon or (notes and "chỉ rõ ở 12G" in notes[0])):
        return _result(subject, core, gauge, None, provider=pid, notes=notes,
                       message=f"Chưa vẽ được \"{subject}\": {notes[0][0].lower()}{notes[0][1:]}. Đổi sang 12G hoặc tải ảnh lên.")
    if cells is None:
        msg = ("Chưa vẽ được \"" + subject + "\": hình dựng sẵn chưa có. Bật Ollama hoặc Gemini ở Cài đặt > Kết nối AI "
               "để Bộ não tự vẽ mọi từ, hoặc tải ảnh lên.") if not pid else \
              ("Chưa vẽ được \"" + subject + "\". Thử gõ khác đi hoặc tải ảnh lên.")
        return _result(subject, core, gauge, None, provider=pid, message=msg, notes=notes)

    drawn = md.repair(cells, gauge, n_colors, size)
    aliases = [a for a in dict.fromkeys([subject, core, meta.get("name_vi", ""), meta.get("name_en", "")]) if a]
    return _result(subject, core, gauge, via, provider=provider, label=DRAFT_LABEL,
                   label_text=motifs.LABELS[DRAFT_LABEL], aliases=aliases, notes=notes,
                   block=_drawn_block(drawn, cols, gauge), ok=drawn.checks["ok"],
                   message={"model": "Bộ não tự vẽ", "bieu_tuong": "Hình từ kho biểu tượng"}.get(via, "Hình dựng sẵn") + f" \"{subject}\": chưa dệt thử, "
                           "thợ duyệt thì vào kho.")


def save(name: str, cells: list[list[int]], *, aliases: list[str] | None = None, colors: list[str] | None = None,
         gauge: str = "12G", via: str = "", n_colors: int = 3) -> dict:
    """Thợ duyệt bản vẽ: kiểm lại phía máy chủ rồi đưa vào kho, tìm được bằng tên và từ gọi."""
    if is_protected(name) or any(is_protected(a) for a in aliases or []):
        raise ValueError("Không đưa nhân vật, logo hay thương hiệu có bản quyền vào kho")
    a = np.asarray(cells, dtype=np.int16)
    if a.ndim != 2 or a.size == 0 or not a.any() or a.min() < 0 or a.max() > 2 or max(a.shape) > 60:
        raise ValueError("Lưới không hợp lệ (0 nền, 1 sợi chính, 2 sợi phụ; tối đa 60 ô mỗi cạnh)")
    chk = md.checks(a, gauge)  # bộ kiểm chạy lại ở máy chủ, không tin lưới gửi lên
    if chk["ok"]:  # đạt thì lưu đúng lưới thợ vừa xem
        drawn = md.Drawn(cells=a.tolist(), width=int(a.shape[1]), height=int(a.shape[0]), fixes=[], checks=chk)
    else:
        drawn = md.repair(a, gauge, n_colors)
    if not drawn.checks["ok"]:
        raise ValueError("Bản vẽ chưa qua bộ kiểm: " + "; ".join(i["text"] for i in drawn.checks["items"] if not i["ok"]))
    cols = (list(colors or []) + DEFAULT_COLORS[len(colors or []):])[:3]
    return motifs.add(md.to_block(drawn, cols), name=name, aliases=aliases, label=SAVED_LABEL,
                      source={"kind": "draw", "via": via or "", "fixes": drawn.fixes}, gauge=gauge,
                      tags=["tự vẽ"])
