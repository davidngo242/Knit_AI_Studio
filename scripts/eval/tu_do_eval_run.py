#!/usr/bin/env python3
"""Đo bộ câu gõ tự do (sai chính tả, không dấu, tiếng Anh, từ đồng nghĩa) cho bước Mô tả hoa văn.

Bổ sung cho G1-EVAL (không thay, không tính vào mốc 17/20). Chạy offline, bộ luật + kho họa tiết,
không model ngôn ngữ, không model nhúng:

* vòng A: kho chỉ có khối dựng sẵn (như máy mới cài);
* vòng B: thêm một khối "tuần lộc" tạo từ ảnh vẽ tay (giả lập xưởng đã có mẫu), đo các câu gọi
  tuần lộc bằng nhiều cách (giải tình huống C01 của bộ câu bối cảnh).

    backend/.venv/bin/python scripts/eval/tu_do_eval_run.py [--md docs/test-log/tu-do-eval.md]

Không import script vào app, không thêm vào CI.
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

REPO = Path(__file__).resolve().parents[2]
RED, WHITE, NAVY, YELLOW, PINK, GREY, BLACK = "#b3362f", "#f6f5ef", "#1f3a5f", "#d9a441", "#e9b8c8", "#8a8f98", "#1d1d1f"

CASES_A = [
    ("T01", "ao len 7g bong tuyêt do trang", "câu lẫn có dấu và không dấu",
     lambda r: r["motif"] == "snow" and r["motif_found"] and r["gauge"] == "7G" and r["colors"][:2] == [RED, WHITE]),
    ("T02", "bông tuyêt đỏ trắg", "gõ sai 2 chỗ",
     lambda r: r["motif"] == "snow" and r["motif_found"] and RED in r["colors"][:2] and WHITE in r["colors"][:2]),
    ("T03", "snowflakes red and white", "tiếng Anh",
     lambda r: r["motif"] == "snow" and r["motif_found"] and r["colors"][:2] == [RED, WHITE]),
    ("T04", "bo co polo 12g soc ngang xanh navy", "không dấu",
     lambda r: r["piece"] == "polo" and r["gauge"] == "12G" and r["motif"] == "stripe" and r["motif_found"]),
    ("T05", "bo coo polo kẻ caro", "gõ sai hình mảnh",
     lambda r: r["piece"] == "polo" and r["motif"] == "check" and r["motif_found"]),
    ("T06", "than ao zic zac den trang", "không dấu, tách từ khác",
     lambda r: r["block_id"] == "seed-zigzag" and r["piece"] == "body"),
    ("T07", "bo cổ 12G hình ngôi xao vàng nền đỏ", "gõ sai họa tiết, màu nền",
     lambda r: r["block_id"] == "seed-ngoi-sao" and r["colors"][0] == RED and YELLOW in r["colors"][:2]),
    ("T08", "khăn quàng cây thông noel", "họa tiết kho + bảng màu",
     lambda r: r["block_id"] == "seed-cay-thong" and r["palette_id"] == "noel" and r["piece"] == "scarf"),
    ("T09", "ao len hoa tiet cham bi nen trắg xanh navy", "không dấu + gõ sai màu nền",
     lambda r: r["block_id"] == "seed-cham-bi" and r["colors"][0] == WHITE and NAVY in r["colors"][:2]),
    ("T10", "áo len hình chữ thập đỏ", "họa tiết bộ luật chưa có",
     lambda r: r["block_id"] == "seed-chu-thap" and RED in r["colors"][:1] and not r["unknown"]),
    ("T11", "christmas tree sweater green red", "tiếng Anh, từ đồng nghĩa",
     lambda r: r["block_id"] == "seed-cay-thong"),
    ("T12", "polka dot navy", "tiếng Anh",
     lambda r: r["block_id"] == "seed-cham-bi" and r["palette_id"] == "navy"),
    ("T13", "áo có con mèo", "kho chưa có: báo thiếu, không bịa",
     lambda r: not r["motif_found"] and "mèo" in r["missing"] and r["block_id"] is None),
    ("T14", "áo sát nách 7G hình tuần lộc đỏ kem", "như G1 Q07, kho chưa có tuần lộc",
     lambda r: not r["motif_found"] and "tuần lộc" in r["unknown"] and "tuần lộc" in r["missing"]),
    ("T15", "hinh trai tim hong", "không dấu",
     lambda r: r["motif"] == "heart" and r["motif_found"] and PINK in r["colors"][:1]),
    ("T16", "tay ao ke o vuong xam", "không dấu",
     lambda r: r["piece"] == "sleeve" and r["motif"] == "check" and GREY in r["colors"][:1]),
    ("T17", "stripes blue white", "tiếng Anh",
     lambda r: r["motif"] == "stripe" and r["motif_found"] and WHITE in r["colors"][:2]),
    ("T18", "kim cuong vang den", "không dấu",
     lambda r: r["motif"] == "diamond" and r["motif_found"] and YELLOW in r["colors"][:2] and BLACK in r["colors"][:2]),
    ("T19", "làm cho tôi cái áo đẹp", "không nói họa tiết: không bịa",
     lambda r: not r["motif_found"] and r["block_id"] is None and r["confidence"] == "thấp"),
    ("T20", "tại sao float dài vậy", "câu hỏi lạc đề: không chọn khối",
     lambda r: r["block_id"] is None and not r["blocks"]),
]
CASES_B = [
    ("K01", "áo sát nách 7G hình tuần lộc đỏ kem", "kho đã có tuần lộc (C01)",
     lambda r, bid: r["block_id"] == bid and r["motif_found"] and not r["unknown"] and r["trust_label"] == "external_unverified"),
    ("K02", "ao len co con huou", "từ đồng nghĩa, không dấu", lambda r, bid: r["block_id"] == bid),
    ("K03", "reindeer sweater red", "tiếng Anh", lambda r, bid: r["block_id"] == bid),
    ("K04", "con tuần lôc", "gõ sai dấu", lambda r, bid: r["block_id"] == bid),
]


def _short(r: dict) -> str:
    keys = ("motif", "motif_found", "block_id", "piece", "gauge", "palette_id")
    s = ", ".join(f"{k}={r[k]!r}" for k in keys if r.get(k) not in (None, False))
    return s + f", colors={r['colors'][:2]}" + (f", missing={r['missing']}" if r["missing"] else "")


def run() -> tuple[list, list]:
    tmp = tempfile.mkdtemp(prefix="knitai-tudo-")
    os.environ.update(KNITAI_APP_DIR=tmp, KNITAI_AI_PROVIDER="rules", KNITAI_AI_CONFIG_PATH=f"{tmp}/ai.json")
    for k in ("GEMINI_API_KEY", "ANTHROPIC_API_KEY", "KNITAI_LIBRARY_DIR"):
        os.environ.pop(k, None)
    sys.path.insert(0, str(REPO / "backend"))
    import numpy as np
    from fastapi.testclient import TestClient

    from app.library import motifs
    from app.main import app

    client = TestClient(app)
    ask = lambda text: client.post("/api/ai/parse", json={"text": text}).json()  # noqa: E731
    out_a = []
    for code, text, kind, check in CASES_A:
        r = ask(text)
        assert r["provider"] == "rules", r["provider"]
        out_a.append((code, text, kind, bool(check(r)), _short(r)))
    art = np.full((40, 40, 3), 245, dtype=np.uint8)
    art[8:30, 14:26] = (150, 40, 35)          # thân
    art[2:10, 10:14] = art[2:10, 26:30] = (150, 40, 35)  # sừng
    rec = motifs.import_image(art, name="tuần lộc", needles=20, gauge="7G")
    out_b = []
    for code, text, kind, check in CASES_B:
        r = ask(text)
        out_b.append((code, text, kind, bool(check(r, rec["id"])), _short(r)))
    return out_a, out_b


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--md", help="ghi bảng kết quả ra file Markdown")
    a = ap.parse_args()
    out_a, out_b = run()
    ok_a, ok_b = sum(x[3] for x in out_a), sum(x[3] for x in out_b)
    for code, text, kind, ok, short in out_a + out_b:
        print(f"{code} | {'Đạt ' if ok else 'Không'} | {text}\n    -> {short}")
    print(f"Vòng A (kho dựng sẵn): {ok_a}/{len(out_a)}; vòng B (kho có tuần lộc): {ok_b}/{len(out_b)}")
    if a.md:
        commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True,
                                cwd=REPO).stdout.strip()
        now = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%d/%m/%Y %H:%M")
        lines = [
            "# Bộ câu gõ tự do (bước Mô tả hoa văn)", "",
            f"- Đo: {now} (giờ VN), commit gốc `{commit}` cộng thay đổi của PR này.",
            "- Chế độ: offline, bộ luật + kho họa tiết, không model ngôn ngữ, không model nhúng "
            "(`KNITAI_AI_PROVIDER=rules`). Không tính vào mốc G1 17/20.",
            "- Lệnh: `backend/.venv/bin/python scripts/eval/tu_do_eval_run.py --md docs/test-log/tu-do-eval.md`",
            f"- **Vòng A** (kho chỉ có khối dựng sẵn): **{ok_a}/{len(out_a)}**. "
            f"**Vòng B** (thêm khối tuần lộc từ ảnh): **{ok_b}/{len(out_b)}**.", "",
            "| Mã | Câu | Loại | Kết quả | Thực tế (rút gọn) |", "|---|---|---|---|---|",
        ]
        lines += [f"| {c} | `{t}` | {k} | {'Đạt' if ok else '**Không**'} | {s} |" for c, t, k, ok, s in out_a + out_b]
        Path(a.md).write_text("\n".join(lines) + "\n", encoding="utf-8")
    return 0 if ok_a == len(out_a) and ok_b == len(out_b) else 1


if __name__ == "__main__":
    sys.exit(main())
