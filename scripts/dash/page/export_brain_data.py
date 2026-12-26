"""Xuất dữ liệu thật của Bộ não cho tab "Bộ não AI" trên Dash Knit (phòng thử chạy trong trình duyệt).

Phòng thử port logic của backend sang JS; file này lấy **số liệu và danh sách thật** từ code Python để
hai bên không lệch nhau:

* ``motifs`` → ``brain_motifs.json``: từ khóa của bộ luật (``app.ai.rules``), kho họa tiết dựng sẵn,
  nhóm đồng nghĩa, nhãn tin cậy (``app.library.motifs``), ngưỡng chọn của ``app.ai.freeform``, ngưỡng
  float theo cỡ kim (``engine.motif_blocks.float_limit``, số tạm của presets/machines.json).
* ``kb`` → ``brain_kb.json``: toàn bộ đoạn của kho tri thức kỹ thuật (``app.knowledge``: cắt đoạn, nguồn,
  nhãn tin cậy), từ điển đồng nghĩa và các tham số tìm kiếm (``app.search``).
* ``fit`` → ``brain_fit.json``: số chung của các mẫu đã dệt đạt (``engine.baseline``, chỉ có số) và kết quả so
  vài mảnh app tự sinh trong ``tests/shared/golden``. Không có tên, hình hay file của mẫu xưởng.

Chạy trong ``backend/`` của nhánh có code đó (sau khi PR #229 và #227 vào main thì chạy trên main)::

    python ../scripts/dash/page/export_brain_data.py motifs kb --out ../scripts/dash/page

Chỉ đọc repo, không gọi mạng, không cần model.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path


def _js(rx) -> str:
    """Mẫu của Python viết lại cho JavaScript (cờ ``giu``): ``\\w`` của JS không gồm chữ có dấu."""
    import re

    out, in_class, i, p = [], False, 0, rx if isinstance(rx, str) else rx.pattern
    word = r"\p{L}\p{N}_"
    while i < len(p):
        two = p[i:i + 2]
        if two in (r"\w", r"\W", r"\d", r"\s") or two[0] == "\\":
            if two == r"\w":
                out.append(word if in_class else f"[{word}]")
            elif two in (r"\ ", r"\&", r"\-") and not in_class:
                out.append(two[1])
            else:
                out.append(two)
            i += 2
            continue
        in_class = p[i] == "[" or in_class and p[i] != "]"
        out.append(p[i])
        i += 1
    return re.sub(r"\(\?P<", "(?<", "".join(out))


def export_phrases() -> dict:
    """Lớp viết lại câu (``app.ai.phrases``): đúng danh sách bước app đang chạy, cho câu có dấu và không dấu."""
    import re

    from app.ai import phrases as ph

    out: dict = {"quote": _js(ph._QUOTE), "title": _js(ph._TITLE), "caps": _js(ph._CAPS), "mask0": ph._MASK0,
                 "fixable": list(ph._FIXABLE), "real": sorted(ph.REAL_WORDS), "flat_known": sorted(ph._flat_known()),
                 "vocab": sorted(ph._vocab())}
    for key, acc in (("accented", True), ("flat", False)):
        steps = []
        for modes, step, new in ph.STEPS:
            if acc not in modes:
                continue
            if step in ("@corrections", "@swaps"):
                steps.append([step])
            elif step.startswith("@"):
                rx, conv = ph._table(step[1:], acc)
                steps.append([step, _js(rx), conv])
            else:
                new = new if acc else ph._flat(new)
                steps.append(["sub", _js(ph._rx(step, acc)), re.sub(r"\\(\d)", r"$\1", new)])
        out[key] = {"steps": steps, "oops": _js(ph._rx(ph._OOPS, acc)), "swap": _js(ph._rx(ph._SWAP, acc)),
                    "values": [[k, _js(rx)] for k, rx in ph._value_patterns(acc)],
                    "ask": _js(ph._rx(ph._ASK if acc else ph._ASK_FLAT, acc)), "broken": _js(ph._rx(ph._BROKEN, acc)),
                    "want": _js(ph._rx(ph._WANT, acc)), "design": _js(ph._rx(ph._DESIGN, acc))}
    return out


def export_motifs() -> dict:
    from app.ai import freeform, rules
    from app.library import motifs
    from app.search import text as stext
    from app.search.bm25 import BM25
    from engine.motif_blocks import float_limit

    seeds = []
    for r in motifs._seeds():
        seeds.append({k: r.get(k) for k in ("id", "name", "aliases", "motif", "cells", "colors", "width", "height",
                                             "label", "float", "tags")})
    return {
        "labels": motifs.LABELS,
        "concepts": motifs.CONCEPTS,
        "seeds": seeds,
        "seed_colors": motifs.SEED_COLORS,
        "rules": {
            "palettes": {k: list(v) for k, v in rules.PALETTES.items()},
            "motif_words": rules.MOTIF_WORDS,
            "palette_words": rules.PALETTE_WORDS,
            "color_words": rules.COLOR_WORDS,
            "piece_words": rules.PIECE_WORDS,
            "unsupported": rules.UNSUPPORTED_MOTIFS,
            "number_words": rules.NUMBER_WORDS,
        },
        "phrases": export_phrases(),
        "freeform": {
            "auto": freeform.AUTO, "suggest": freeform.SUGGEST, "max_suggest": freeform.MAX_SUGGEST,
            "generic": freeform.GENERIC, "en_colors": freeform.EN_COLORS, "cues": list(freeform.CUES),
        },
        # app.library.motifs.MotifIndex trên lõi chung app.search (tìm theo nghĩa chỉ khi có model ONNX)
        "index": {"suggest_bm25": motifs.SUGGEST_BM25, "suggest_semantic": motifs.SUGGEST_SEMANTIC,
                  "sem_top": motifs.SEM_TOP, "strong_min_len": 5, "k1": BM25([]).k1, "b": BM25([]).b,
                  "stop_accented": sorted(stext.STOP_ACCENTED), "stop_en": sorted(stext.STOP_EN),
                  "stopwords": sorted(stext.STOP_FOLDED)},
        "float_limit": {g: float_limit(g) for g in ("7G", "12G")},
    }


def export_kb() -> dict:
    from app.knowledge.service import GLOSSARY_PATH, cite
    from app.knowledge.sources import SUPERSEDED_BOOST, load_chunks
    from app.knowledge.trust import TRUST_NOTE
    from app.search import hybrid, rerank, text

    cfg = hybrid.SearchConfig()
    lex = rerank.LexicalReranker()
    chunks = load_chunks(None)
    return {
        "chunks": [{"t": c.title, "x": c.text, "c": cite(c), "tr": c.trust, "b": SUPERSEDED_BOOST if c.superseded else 0}
                   for c in chunks],
        "glossary": json.loads(GLOSSARY_PATH.read_text(encoding="utf-8")).get("nhom", []),
        "trust_note": TRUST_NOTE,
        "stop": {"accented": sorted(text.STOP_ACCENTED), "folded": sorted(text.STOP_FOLDED), "en": sorted(text.STOP_EN)},
        "cfg": {"candidates": cfg.candidates, "rerank_k": cfg.rerank_k, "rrf_k": cfg.rrf_k,
                "expansion_weight": cfg.expansion_weight, "vector_weight_ngram": 0.5, "dim": 4096,
                "prior_weight": lex.prior_weight, "key_weight": lex.key_weight},
    }


FIT_ROWS = [  # trait, tên, đơn vị, lấy số nhỏ nhất hay lớn nhất của mảnh
    ("float_bare", "Sợi thả sau vải một mặt", "kim", max), ("float_backed", "Sợi thả giữa hai mặt vải", "kim", max),
    ("tuck", "Mũi bắt sợi", "mũi", sum), ("yarns_row", "Sợi trên một hàng", "sợi", max),
    ("block_step", "Nấc giảm một lần", "kim", max), ("block_gap", "Khoảng cách hai nấc giảm", "hàng", min),
    ("widen_gap", "Khoảng cách hai lần tăng", "hàng", min), ("top_widen", "Tăng lại từ nách lên vai", "kim mỗi bên", max),
    ("rib_rows", "Bo gấu", "hàng", max), ("needles", "Khổ rộng nhất", "kim", max),
]
FIT_SAMPLES = [("garment_12g_default", 0, "Thân trước, hoa văn 2 màu"), ("garment_12g_default", 2, "Tay áo, hoa văn 2 màu"),
               ("garment_12g_own_sizes", 1, "Thân sau, số đo riêng"), ("studio_12g_collar_text", 0, "Bo cổ có chữ")]


def export_fit() -> dict:
    import gzip

    import numpy as np
    from engine import baseline, passes
    from engine.dat_check import load_limits
    from engine.dat_io import read_dat
    from engine.dat_layers import write_piece
    from engine.dat_text import find_pieces

    ref, limits = baseline.load(), load_limits("12G")
    golden = Path(__file__).resolve().parents[3] / "tests" / "shared" / "golden"
    samples = []
    for file, at, name in FIT_SAMPLES:
        req = json.loads(gzip.decompress((golden / f"{file}.json.gz").read_bytes()))["request"]
        p = req.get("pieces", [req])[at]
        grid, kind = np.array(p["grid"]), baseline.kind_of_name(p["piece"])
        data = write_piece(grid, np.array(p["stitches"]), limits, base=np.array(p["base_stitches"]) if p.get("base_stitches") else None,
                           float_limit=p.get("float_limit"), carriers=[5, 4, 3, 2][:int(grid.max()) + 1], kind=kind).data
        img = read_dat(data)
        traits = baseline.measure(passes.from_drawing(img, find_pieces(img, (1, 1))[0]), kind, one_loop=True)
        said = {d.trait: d for d in baseline.differences(traits, kind, ref)}
        rows = []
        for key, _, _, pick in FIT_ROWS:
            got = [n for c, n in traits["code"].items() if c in (11, 12)] if key == "tuck" else list(traits.get(key, {}))
            if got:
                name_ref = f"{key}_{kind}" if key in ("rib_rows", "needles") else key
                usual = sorted(v for v in ref.usual(name_ref) if v) if key != "tuck" else []
                d = said.get(key)
                rows.append({"key": key, "value": int(pick(got)), "state": "same" if d is None else "none" if d.new else "far", "usual": usual})
        samples.append({"name": name, "rows": rows})
    return {"drawings": ref.drawings, "pieces": ref.pieces, "gauge": baseline.GAUGE,
            "rows": {k: {"label": label, "unit": unit} for k, label, unit, _ in FIT_ROWS}, "samples": samples}


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("parts", nargs="+", choices=["motifs", "kb", "fit"])
    ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parent)
    a = ap.parse_args()
    sys.path.insert(0, str(Path.cwd()))
    for part in a.parts:
        data = {"motifs": export_motifs, "kb": export_kb, "fit": export_fit}[part]()
        p = a.out / f"brain_{part}.json"
        p.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{p}: {p.stat().st_size} B")


if __name__ == "__main__":
    main()
