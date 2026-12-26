#!/usr/bin/env python3
"""Chấm bộ 610 câu khó (``cau_kho.json``) cho bước Mô tả hoa văn, bộ luật + kho họa tiết, không model.

Câu do Claude viết theo cách thợ và khách hay nói, không phải câu thu từ người thật. Mỗi nhóm A đến O 14 câu chia
sẵn theo mã băm của câu: 8 câu phần ``sua`` (được xem lỗi để sửa), 6 câu phần ``giu`` (chỉ chấm, mặc định
không in chi tiết, để biết bộ luật có thật sự tốt lên hay chỉ học thuộc phần kia). Thêm 50 câu phần ``moi`` viết sau
khi đã sửa xong, vì người viết 210 câu đầu cũng là người sửa nên phần ``giu`` không hoàn toàn khách quan.

Một câu Đạt khi mọi điều sau đều đúng; điều câu không nói tới mà bộ luật tự nhận cũng tính là sai:
  hinh       họa tiết engine (snow, stripe...) hoặc khối dựng sẵn (seed-...), và không báo thừa "chưa hiểu"
  thieu      hình kho chưa có: phải báo thiếu đúng tên, không thay bằng hình khác
  khong_hinh câu không xin họa tiết: không chọn, không báo thiếu
  chu        chữ cần dệt;  bao  ý thứ hai phải được báo là chưa làm
  nen, mau   màu nền; đủ và đúng các màu đã nói;  bang  bảng màu theo chủ đề
  manh, kim, co, so_mau   hình mảnh, cỡ kim, khổ (rộng, cao cm), số màu
  hinh2      các hình khác còn muốn: phải có trong ``extras`` hoặc được báo là chưa làm
  hoi        người cẩn thận cũng phải hỏi lại (thiếu ý, mâu thuẫn): phải có câu hỏi ở ``asks``, câu khác thì không hỏi thừa
"a|b" là nhận a hoặc b; "a|" là nhận a hoặc để trống.

Kỹ thuật dệt (nhóm T; ``sk2``, ``sk3`` là hai nửa của một bộ, ``sk4`` là bộ viết sau khi đã sửa xong): ``mat_sau``, ``bo``, ``giam``, ``mat_do``...
so với ``knit``; ``loi`` là đúng tập cảnh báo theo ``presets/check_rules.json`` và ngưỡng ở ``presets/machines.json``, thiếu
hay thừa một cảnh báo đều là sai. Hai phần này không chấm ``bang``, ``so_mau`` vì người viết câu không được đưa hai ô đó.

Câu còn sai mang ô ``con_sai``: ``luat`` (thêm luật chung thì đọc được), ``app`` (app chưa có hình hay kiểu dệt đó), ``model`` (phải
hiểu nghĩa, tính toán hay biết chuyện đời, để dành thử model trên máy). ``pytest`` bắt mọi câu không mang ô này phải đạt.

Bố cục (``vi_tri``, ``co_hinh``, ``so_hinh`` của hình chính) chấm cột riêng, không tính vào Đạt. Phần ``sk1`` đến ``sk4`` là
câu siêu khó, do người viết không được xem code hay luật; điểm để riêng, không cộng với các phần khác.

    backend/.venv/bin/python scripts/eval/cau_kho_eval_run.py [--phan sua|giu|moi|l2|sk1..sk4] [--chi-tiet-giu] [--md FILE]

Không import script vào app, không thêm vào CI.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

REPO = Path(__file__).resolve().parents[2]
DATA = Path(__file__).with_name("cau_kho.json")
# bảng màu tương đương với một tên màu (bộ luật có thể trả bảng thay cho tên)
PALETTE_AS_NAMES = {"bw": {"Đen", "Trắng"}, "navy": {"Xanh navy"}, "forest": {"Xanh rêu"}, "earth": {"Nâu"}}
PARTS = {"sua": "sửa", "giu": "giữ lại", "moi": "mới", "l2": "lượt 2", "sk1": "siêu khó 1", "sk2": "dệt, sửa", "sk3": "dệt, nửa hai", "sk4": "dệt, bộ mới"}
FIELDS = {"hinh": "hình", "bao": "báo ý thứ hai", "thua": "báo thừa", "chu": "chữ", "nen": "màu nền", "mau": "các màu",
          "bang": "bảng màu", "manh": "hình mảnh", "kim": "cỡ kim", "co": "kích thước", "so_mau": "số màu",
          "hinh2": "hình thứ hai", "hoi": "phải hỏi lại", "hoi_thua": "hỏi thừa"}
KNIT = {"mat_sau": "mặt sau", "kieu": "kiểu dệt", "bo": "bo", "bo_hang": "bo mấy hàng", "bo_cm": "bo mấy cm", "so_kim": "số kim", "so_hang": "số hàng",
        "hinh_kim": "kim của hình", "hinh_hang": "hàng của hình", "mat_do": "mật độ", "mau_hang": "màu mỗi hàng", "giam": "nhịp giảm", "chi_so": "chi số sợi",
        "bat_soi": "chèn bắt sợi", "viec": "loại việc", "loi": "cảnh báo"}
FIELDS |= KNIT
LAYOUT = {"vi_tri": "vị trí", "co_hinh": "cỡ hình", "so_hinh": "số hình"}


def setup():
    tmp = tempfile.mkdtemp(prefix="knitai-caukho-")
    os.environ.update(KNITAI_APP_DIR=tmp, KNITAI_AI_PROVIDER="rules", KNITAI_AI_CONFIG_PATH=f"{tmp}/ai.json")
    for k in ("GEMINI_API_KEY", "ANTHROPIC_API_KEY", "KNITAI_LIBRARY_DIR"):
        os.environ.pop(k, None)
    sys.path.insert(0, str(REPO / "backend"))
    from app.ai import rules, service
    from app.search.text import fold_words

    return service.parse, rules, fold_words


def judge(m: dict, r, rules, fold, tech: bool = False) -> list[str]:
    """Các trường sai của một câu (rỗng là Đạt)."""
    bad: list[str] = []
    said = [fold(x) for x in [*r.missing, *r.unknown]]
    has = lambda x: any(f" {fold(x)} " in f" {s} " for s in said)  # noqa: E731
    one = lambda want, got: got in [w or None for w in (want or "").split("|")]  # noqa: E731

    chosen = r.block_id or (r.motif if r.motif_found else None)
    if "hinh" in m:
        ok = any(chosen in (h, f"{h}-nho") if h else chosen is None for h in m["hinh"].split("|"))
        if m["hinh"].startswith("text"):  # chữ chưa có nội dung: phải hỏi, không bịa
            ok = r.motif == "text" and not r.text
    elif "chu" in m:
        ok = r.motif == "text" and (r.text or "").upper() == m["chu"]
        if not ok:
            bad.append("chu")
        ok = True
    elif "thieu" in m:
        ok = chosen is None and any(map(has, m["thieu"].split("|")))
    else:
        ok = chosen is None
    if not ok:
        bad.append("hinh")
    if any(not any(map(has, b.split("|"))) for b in m.get("bao", [])):
        bad.append("bao")
    extras = [fold(e.name) for e in getattr(r, "extras", [])]
    second = lambda x: has(x) or any(f" {fold(x)} " in f" {e} " or f" {e} " in f" {fold(x)} " for e in extras)  # noqa: E731
    if any(not any(map(second, b.split("|"))) for b in m.get("hinh2", [])):
        bad.append("hinh2")
    asks = getattr(r, "asks", [])
    if m.get("hoi") and not asks:
        bad.append("hoi")
    if asks and not m.get("hoi") and not m.get("hinh", "").startswith("text"):
        bad.append("hoi_thua")
    if not {"thieu", "bao", "hinh2", "hoi"} & set(m) and said:
        bad.append("thua")

    names = set(r.color_names)
    if r.palette_id in PALETTE_AS_NAMES and not names:
        names = set(PALETTE_AS_NAMES[r.palette_id])
    want = [set(x.split("|")) for x in m.get("mau", [])]
    if any(not (w & names) for w in want) or names - set().union(*want):
        bad.append("mau")
    if "nen" in m:
        near = min(rules.COLOR_WORDS, key=lambda c: rules._dist(c[2], r.colors[0]))[1]
        if near not in m["nen"].split("|"):
            bad.append("nen")
    if not tech and not one(m.get("bang"), None if r.palette_id in PALETTE_AS_NAMES else r.palette_id):
        bad.append("bang")
    if not one(m.get("manh"), r.piece):
        bad.append("manh")
    if not one(m.get("kim"), r.gauge):
        bad.append("kim")
    knit = getattr(r, "knit", None)
    big = getattr(knit, "co", None)  # khổ ngoài mức ô nhập của app vẫn phải hiểu đúng để cảnh báo
    if (m.get("co") or None) != ([r.width_cm, r.height_cm] if r.width_cm else list(big) if big else None):
        bad.append("co")
    for k in KNIT if tech else ("loi",):
        got = sorted({w.rule for w in getattr(r, "warnings", [])}) if k == "loi" else getattr(knit, k, None)
        want = sorted(m.get("loi", [])) if k == "loi" else m.get(k)
        if (list(got) if isinstance(got, tuple) else got or None) != (want or None) and (got or want):
            bad.append(k)
    if not tech and m.get("so_mau") != r.n_colors:
        bad.append("so_mau")
    return bad


def judge_layout(m: dict, r) -> list[str]:
    """Vị trí, cỡ, số hình của hình chính; máy tự nhận điều câu không nói cũng là sai."""
    size = r.motif_cm if getattr(r, "motif_cm", None) else {"nho": "nho", "to": "to"}.get(getattr(r, "motif_size", None) or "")
    got = {"vi_tri": getattr(r, "place", None), "co_hinh": size, "so_hinh": getattr(r, "motif_count", None)}
    return [k for k in LAYOUT if m.get(k) != got[k]]


def short(r) -> str:
    bits = [f"hình={r.block_id or r.motif}" if r.motif_found else "hình=không"]
    bits += [f"chữ={r.text}"] if r.text else []
    bits += [f"màu={'/'.join(r.color_names) or '-'}", f"nền={r.colors[0]}"]
    bits += [f"{k}={v}" for k, v in (("bảng", r.palette_id), ("mảnh", r.piece), ("kim", r.gauge), ("số màu", r.n_colors)) if v]
    bits += [f"khổ={r.width_cm:g}x{r.height_cm:g}"] if r.width_cm else []
    bits += [f"thiếu={r.missing}"] if r.missing else []
    bits += [f"chưa hiểu={r.unknown}"] if r.unknown and r.unknown != r.missing else []
    bits += [f"{k}={v}" for k, a in (("chỗ", "place"), ("cỡ hình", "motif_size"), ("cỡ hình cm", "motif_cm"), ("số hình", "motif_count")) if (v := getattr(r, a, None))]
    bits += [f"dệt={k}"] if (k := getattr(r, "knit", None) and r.knit.model_dump(exclude_defaults=True)) else []
    bits += [f"cảnh báo={[w.rule for w in r.warnings]}"] if getattr(r, "warnings", None) else []
    bits += [f"hình khác={[e.name for e in r.extras]}"] if getattr(r, "extras", None) else []
    bits += [f"hỏi={r.asks}"] if getattr(r, "asks", None) else []
    return ", ".join(bits)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--phan", choices=list(PARTS))
    ap.add_argument("--chi-tiet-giu", action="store_true", help="in cả câu sai của phần giu")
    ap.add_argument("--md", help="ghi bảng kết quả vào file Markdown (giữ phần mở đầu)")
    a = ap.parse_args()
    parse, rules, fold = setup()
    rows, place = [], defaultdict(lambda: [0, 0])
    for d in json.loads(DATA.read_text(encoding="utf-8")):
        if a.phan in (None, d["phan"]):
            r = parse(d["cau"])
            assert r.provider == "rules", r.provider
            rows.append((d, judge(d["mong"], r, rules, fold, d["phan"] in ("sk2", "sk3", "sk4")), short(r)))
            if set(LAYOUT) & set(d["mong"]):
                off = judge_layout(d["mong"], r)
                place[d["phan"]][0] += not off
                place[d["phan"]][1] += 1
                if off and (d["phan"] not in ("giu", "sk4") or a.chi_tiet_giu):
                    print(f"{d['ma']} bố cục sai {', '.join(LAYOUT[b] for b in off)} | {d['cau']}\n     -> {short(r)}")
    score, field = defaultdict(lambda: [0, 0]), defaultdict(int)
    for d, bad, _ in rows:
        for key in ((d["phan"], "Tổng"), (d["phan"], d["nhom"])):
            score[key][0] += not bad
            score[key][1] += 1
        for b in bad:
            field[d["phan"], b] += 1
        if bad and (d["phan"] not in ("giu", "sk4") or a.chi_tiet_giu):
            print(f"{d['ma']} sai {', '.join(FIELDS[b] for b in bad)} | {d['cau']}\n     -> {_}")
    groups = ["Tổng", *dict.fromkeys(d["nhom"] for d, *_ in rows)]
    cell = lambda p, g: "{}/{}".format(*score[p, g]) if score[p, g][1] else "-"  # noqa: E731
    used = [p for p in PARTS if score[p, "Tổng"][1]]
    print(f"\n{'Nhóm':<52}" + "".join(f"{PARTS[p]:<9}" for p in used))
    for g in groups:
        print(f"{g:<52}" + "".join(f"{cell(p, g):<9}" for p in used))
    split = {p: [sum(score[p, g][i] for g in groups if g[0] == "T" and g[1].isdigit()) for i in (0, 1)] for p in used}
    print("Riêng câu kỹ thuật dệt:", {PARTS[p]: f"{x}/{y}" for p, (x, y) in split.items() if y})
    print("Bố cục (chỉ câu có nói vị trí, cỡ, số hình):", {PARTS[p]: f"{x}/{y}" for p, (x, y) in place.items()})
    print("Trường sai:", {f"{p}:{FIELDS[b]}": n for (p, b), n in sorted(field.items(), key=lambda x: -x[1])})
    if a.md:
        commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, cwd=REPO).stdout.strip()
        now = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%d/%m/%Y %H:%M")
        md = [f"## Bảng điểm ({now} giờ VN, commit `{commit}`)", "", "| Nhóm | " + " | ".join(PARTS[p].capitalize() for p in used) + " |", "|---" * (len(used) + 1) + "|"]
        md += [f"| {g} | " + " | ".join(cell(p, g) for p in used) + " |" for g in groups]
        md += ["", "Bố cục (chỉ câu có nói vị trí, cỡ, số hình): " + ", ".join(f"{PARTS[p]} {x}/{y}" for p, (x, y) in place.items())]
        md += ["", "## Từng câu", "", "| Mã | Phần | Câu | Kết quả | Máy hiểu |", "|---|---|---|---|---|"]
        md += [f"| {d['ma']} | {PARTS[d['phan']]} | `{d['cau'].replace(chr(10), ' / ')}` | "
               f"{'Đạt' if not bad else '**Sai** ' + ', '.join(FIELDS[b] for b in bad)} | {s} |" for d, bad, s in rows]
        out = Path(a.md)  # giữ phần mở đầu viết tay, chỉ thay từ "## Bảng điểm" trở xuống
        head = out.read_text(encoding="utf-8").split("## Bảng điểm")[0] if out.exists() else ""
        out.write_text(head + "\n".join(md) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
