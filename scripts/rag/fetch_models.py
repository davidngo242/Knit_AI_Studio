#!/usr/bin/env python3
"""Tải model nhúng và reranker (ONNX) về máy xưởng, một lần, để tìm kho tri thức chạy offline.

    python scripts/rag/fetch_models.py               # tải cả hai vào <thư mục app>/models/
    python scripts/rag/fetch_models.py --only embed
    python scripts/rag/fetch_models.py --dest D:/KnitAI/models

Mặc định (chọn cho máy văn phòng, CPU, không GPU):
- embed:  Xenova/multilingual-e5-small, bản lượng tử hóa (~120 MB), 100+ ngôn ngữ có tiếng Việt.
- rerank: cross-encoder/mmarco-mMiniLMv2-L12-H384-v1 (~120 MB lượng tử hóa / ~470 MB đầy đủ),
          cross-encoder đa ngôn ngữ train trên mMARCO.
Đổi model: --embed-repo/--embed-file, --rerank-repo/--rerank-file. Sau khi tải, chạy
``python -m app.knowledge build --force`` trong backend/ để dựng lại vector.

Chỉ tải từ huggingface.co qua HTTPS; không gửi dữ liệu nào đi. Máy không ra mạng được thì tải ở máy
khác rồi chép nguyên thư mục ``models/`` sang (đường dẫn in ra ở cuối).
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.request
from pathlib import Path

DEFAULTS = {
    "embed": {
        "repo": "Xenova/multilingual-e5-small",
        "onnx": "onnx/model_quantized.onnx",
        "cfg": {"query_prefix": "query: ", "passage_prefix": "passage: ", "pooling": "mean", "max_length": 512},
    },
    "rerank": {
        "repo": "cross-encoder/mmarco-mMiniLMv2-L12-H384-v1",
        "onnx": "onnx/model_qint8_avx512.onnx",
        "cfg": {"max_length": 512},
    },
}


def app_models_dir() -> Path:
    env = os.environ.get("KNITAI_APP_DIR")
    if env:
        return Path(env) / "models"
    base = os.environ.get("APPDATA")  # khớp app.db.app_dir()
    return (Path(base) / "KnitAI" if base else Path.home() / ".knitai") / "models"


def _get(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"  tải {url}")
    with urllib.request.urlopen(url, timeout=60) as r, open(tmp, "wb") as f:  # noqa: S310 - chỉ https cố định
        while chunk := r.read(1 << 20):
            f.write(chunk)
    os.replace(tmp, dest)


def fetch(kind: str, repo: str, onnx_file: str, dest_root: Path) -> Path:
    out = dest_root / kind
    base = f"https://huggingface.co/{repo}/resolve/main/"
    _get(base + onnx_file, out / "model.onnx")
    _get(base + "tokenizer.json", out / "tokenizer.json")
    cfg = dict(DEFAULTS[kind]["cfg"], id=repo, file=onnx_file)
    (out / "knitai_model.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding="utf-8")
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dest", type=Path, default=None)
    ap.add_argument("--only", choices=["embed", "rerank"])
    ap.add_argument("--embed-repo", default=DEFAULTS["embed"]["repo"])
    ap.add_argument("--embed-file", default=DEFAULTS["embed"]["onnx"])
    ap.add_argument("--rerank-repo", default=DEFAULTS["rerank"]["repo"])
    ap.add_argument("--rerank-file", default=DEFAULTS["rerank"]["onnx"])
    a = ap.parse_args()
    dest = a.dest or app_models_dir()
    jobs = [("embed", a.embed_repo, a.embed_file), ("rerank", a.rerank_repo, a.rerank_file)]
    for kind, repo, f in jobs:
        if a.only and a.only != kind:
            continue
        print(f"{kind}: {repo}")
        try:
            print(f"  xong: {fetch(kind, repo, f, dest)}")
        except Exception as e:  # noqa: BLE001
            print(f"  LỖI: {e}. Thử --{kind}-file onnx/model.onnx (bản đầy đủ) hoặc repo khác.", file=sys.stderr)
            return 1
    print(f"Model ở {dest}. Chạy trong backend/: python -m app.knowledge build --force")
    return 0


if __name__ == "__main__":
    sys.exit(main())
