"""Vector nhúng cho tìm theo nghĩa.

Hai bản:
- ``OnnxEmbedder``: model nhúng đa ngôn ngữ nhỏ dạng ONNX đặt sẵn trên máy (mặc định
  ``intfloat/multilingual-e5-small``, tải bằng ``scripts/rag/fetch_models.py``). Chạy offline
  bằng onnxruntime, không cần torch.
- ``NgramEmbedder``: dự phòng khi máy chưa có model. Vector TF-IDF n-gram ký tự trên dạng bỏ dấu,
  băm vào 4096 chiều. Bắt được gõ thiếu dấu, sai một hai chữ, biến thể từ; KHÔNG hiểu đồng nghĩa
  như model thật.

Chọn bằng biến môi trường ``KNITAI_EMBED``: ``auto`` (mặc định: có model thì dùng ONNX),
``onnx`` hoặc ``ngram``. Thư mục model: ``KNITAI_EMBED_MODEL_DIR`` (mặc định
``<thư mục app>/models/embed``).
"""

from __future__ import annotations

import json
import math
import os
import zlib
from collections import Counter
from collections.abc import Sequence
from pathlib import Path
from typing import Protocol

import numpy as np

from app.search.text import char_ngrams


class Embedder(Protocol):
    name: str

    def fit(self, passages: Sequence[str]) -> None: ...

    def encode(self, texts: Sequence[str], kind: str = "passage") -> np.ndarray: ...

    def state(self) -> dict: ...

    def load_state(self, state: dict) -> None: ...


def _l2(m: np.ndarray) -> np.ndarray:
    n = np.linalg.norm(m, axis=1, keepdims=True)
    n[n == 0] = 1.0
    return (m / n).astype(np.float32)


class NgramEmbedder:
    """TF-IDF n-gram ký tự, băm chiều cố định. Dự phòng chạy được ở mọi máy."""

    def __init__(self, dim: int = 4096):
        self.dim = dim
        self.name = f"ngram-tfidf-{dim}"
        self.idf = np.ones(dim, dtype=np.float32)

    def _counts(self, text: str) -> Counter[int]:
        return Counter(zlib.crc32(g.encode("utf-8")) % self.dim for g in char_ngrams(text))

    def fit(self, passages: Sequence[str]) -> None:
        df = np.zeros(self.dim, dtype=np.float64)
        for p in passages:
            for h in self._counts(p):
                df[h] += 1
        n = max(len(passages), 1)
        self.idf = np.log((1 + n) / (1 + df)).astype(np.float32) + 1.0

    def encode(self, texts: Sequence[str], kind: str = "passage") -> np.ndarray:
        m = np.zeros((len(texts), self.dim), dtype=np.float32)
        for i, t in enumerate(texts):
            for h, c in self._counts(t).items():
                m[i, h] = 1.0 + math.log(c)
        return _l2(m * self.idf)

    def state(self) -> dict:
        return {"dim": self.dim, "idf": self.idf.tolist()}

    def load_state(self, state: dict) -> None:
        self.dim = int(state["dim"])
        self.name = f"ngram-tfidf-{self.dim}"
        self.idf = np.asarray(state["idf"], dtype=np.float32)


def load_tokenizer(path: Path, max_length: int):
    """Nạp tokenizer.json, cắt ở ``max_length``, đệm theo câu dài nhất trong lô.

    Hỗ trợ cả ``tokenizers`` 0.x (``enable_truncation``) và 1.x (``truncation`` + ``compile()``).
    Cả hai trả đối tượng có ``encode_batch`` ra các encoding có ``ids``, ``attention_mask``, ``type_ids``.
    """
    import tokenizers as tk

    tok = tk.Tokenizer.from_file(str(path))
    if hasattr(tok, "enable_truncation"):
        tok.enable_truncation(max_length)
        tok.enable_padding()
        return tok
    tok.truncation = tk.Truncation(max_length=max_length)
    tok.padding = tk.Padding()
    return tok.compile()


def _find_onnx(model_dir: Path) -> Path | None:
    for cand in ("model.onnx", "onnx/model.onnx", "model_quantized.onnx", "onnx/model_quantized.onnx"):
        p = model_dir / cand
        if p.exists():
            return p
    return None


def _read_cfg(model_dir: Path) -> dict:
    p = model_dir / "knitai_model.json"
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {}
    return {}


class OnnxEmbedder:
    """Model nhúng ONNX (kiểu BERT/E5) + tokenizer.json của thư viện ``tokenizers``.

    ``knitai_model.json`` trong thư mục model (tùy chọn) cho biết: ``query_prefix``,
    ``passage_prefix`` (E5 dùng ``"query: "``/``"passage: "``), ``pooling`` (``mean``/``cls``),
    ``max_length``.
    """

    def __init__(self, model_dir: str | Path, batch_size: int = 16, threads: int | None = None):
        import onnxruntime as ort

        self.dir = Path(model_dir)
        onnx_path = _find_onnx(self.dir)
        if onnx_path is None or not (self.dir / "tokenizer.json").exists():
            raise FileNotFoundError(f"Thiếu model.onnx hoặc tokenizer.json trong {self.dir}")
        cfg = _read_cfg(self.dir)
        self.query_prefix = cfg.get("query_prefix", "query: ")
        self.passage_prefix = cfg.get("passage_prefix", "passage: ")
        self.pooling = cfg.get("pooling", "mean")
        self.max_length = int(cfg.get("max_length", 512))
        self.name = "onnx:" + cfg.get("id", self.dir.name)
        self.batch_size = batch_size
        self.tok = load_tokenizer(self.dir / "tokenizer.json", self.max_length)
        so = ort.SessionOptions()
        if threads:
            so.intra_op_num_threads = threads
        self.sess = ort.InferenceSession(str(onnx_path), so, providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.sess.get_inputs()}

    def fit(self, passages: Sequence[str]) -> None:  # model đã train sẵn
        return None

    def encode(self, texts: Sequence[str], kind: str = "passage") -> np.ndarray:
        prefix = self.query_prefix if kind == "query" else self.passage_prefix
        out: list[np.ndarray] = []
        for s in range(0, len(texts), self.batch_size):
            batch = [prefix + t for t in texts[s : s + self.batch_size]]
            enc = self.tok.encode_batch(batch)
            ids = np.asarray([e.ids for e in enc], dtype=np.int64)
            mask = np.asarray([e.attention_mask for e in enc], dtype=np.int64)
            feed = {"input_ids": ids, "attention_mask": mask}
            if "token_type_ids" in self.inputs:
                feed["token_type_ids"] = np.zeros_like(ids)
            hidden = self.sess.run(None, feed)[0]
            if hidden.ndim == 2:  # model đã tự gộp
                vec = hidden
            elif self.pooling == "cls":
                vec = hidden[:, 0]
            else:
                m = mask[..., None].astype(np.float32)
                vec = (hidden * m).sum(1) / np.clip(m.sum(1), 1e-9, None)
            out.append(vec.astype(np.float32))
        return _l2(np.concatenate(out)) if out else np.zeros((0, 1), dtype=np.float32)

    def state(self) -> dict:
        return {}

    def load_state(self, state: dict) -> None:
        return None


def default_models_dir() -> Path:
    from app.db import app_dir

    return app_dir() / "models"


def embed_model_dir() -> Path:
    env = os.environ.get("KNITAI_EMBED_MODEL_DIR")
    return Path(env) if env else default_models_dir() / "embed"


def load_embedder(mode: str | None = None) -> Embedder:
    mode = (mode or os.environ.get("KNITAI_EMBED", "auto")).lower()
    if mode == "ngram":
        return NgramEmbedder()
    d = embed_model_dir()
    if mode == "onnx":
        return OnnxEmbedder(d)
    if _find_onnx(d) is not None and (d / "tokenizer.json").exists():
        try:
            return OnnxEmbedder(d)
        except Exception:  # noqa: BLE001 - model hỏng thì lùi về bản dự phòng
            return NgramEmbedder()
    return NgramEmbedder()
