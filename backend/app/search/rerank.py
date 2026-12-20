"""Xếp hạng lại nhóm ứng viên sau khi gộp BM25 + vector.

- ``OnnxCrossEncoder``: cross-encoder đa ngôn ngữ nhỏ dạng ONNX (mặc định
  ``cross-encoder/mmarco-mMiniLMv2-L12-H384-v1``, khoảng 120 MB), đọc cặp (câu hỏi, đoạn) cùng lúc.
- ``LexicalReranker``: dự phòng không cần model. Chấm theo độ phủ thuật ngữ câu hỏi (trọng số IDF),
  khớp ở tiêu đề mục, khớp cụm hai từ, độ gần nhau của các từ, và thứ hạng sau khi gộp.

Cờ ``KNITAI_RERANK``: ``auto`` (mặc định: có model thì dùng cross-encoder, không thì bản dự phòng),
``onnx``, ``lexical`` hoặc ``off`` (tắt hẳn khi máy yếu). Thư mục model:
``KNITAI_RERANK_MODEL_DIR`` (mặc định ``<thư mục app>/models/rerank``).
"""

from __future__ import annotations

import math
import os
import re
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

import numpy as np

from app.search.embed import _find_onnx, _read_cfg, default_models_dir, load_tokenizer
from app.search.text import content_words, fold, words


@dataclass
class Candidate:
    """Ứng viên đưa vào reranker. ``title`` là đường dẫn mục cha, ``prior`` là điểm sau gộp (0..1)."""

    text: str
    title: str = ""
    prior: float = 0.0


class Reranker(Protocol):
    name: str

    def score(self, query: str, cands: Sequence[Candidate]) -> list[float]: ...


class LexicalReranker:
    name = "lexical"

    def __init__(self, idf: dict[str, float] | None = None, prior_weight: float = 0.8, key_weight: float = 0.12):
        # idf theo dạng bỏ dấu; không có thì coi mọi từ như nhau
        self.idf = idf or {}
        self.prior_weight = prior_weight
        self.key_weight = key_weight

    def _w(self, t: str) -> float:
        return self.idf.get(t, 1.0)

    def score(self, query: str, cands: Sequence[Candidate]) -> list[float]:
        qw = content_words(query)
        qf = list(dict.fromkeys(fold(w) for w in qw))
        if not qf:
            return [c.prior for c in cands]
        q_bi = {f"{a} {b}" for a, b in zip(qf, qf[1:], strict=False)}
        q_codes = {t for t in qf if any(ch.isdigit() for ch in t)}
        # "mã 3", "cột R11", "thanh L5": hỏi tra đúng một mã thì khớp ô đầu dòng bảng nặng hơn
        all_f = [fold(w) for w in words(query)]
        lookup = any(a in _CODE_WORDS and any(ch.isdigit() for ch in b) for a, b in zip(all_f, all_f[1:], strict=False))
        kw = self.key_weight * (2.5 if lookup else 1.0)
        total_w = sum(self._w(t) for t in qf) or 1.0
        out: list[float] = []
        for c in cands:
            folded = [fold(w) for w in content_words(c.text)]
            fset = set(folded)
            # chỉ xét mục gần nhất (không xét tên file) để tên file dài không lấn át
            head = c.title.split(" > ")[-1] if c.title else ""
            head_f = {fold(w) for w in content_words(head)}
            found = [t for t in qf if t in fset or t in head_f]
            cov = sum(self._w(t) for t in found) / total_w
            hcov = sum(self._w(t) for t in qf if t in head_f) / total_w
            joined = " " + " ".join(folded) + " "
            phrase = (sum(1 for bg in q_bi if f" {bg} " in joined) / len(q_bi)) if q_bi else 0.0
            prox = 0.0
            if len(found) >= 2:
                pos = {t: [i for i, f in enumerate(folded) if f == t] for t in found if t in fset}
                if len(pos) >= 2:
                    prox = len(pos) / max(_min_span(pos), len(pos))
            key = 0.0
            if q_codes:
                keys = _row_keys(c.text)
                key = len(q_codes & keys) / len(q_codes)
            s = self.prior_weight * c.prior + 0.18 * cov + 0.12 * hcov + 0.08 * phrase + 0.06 * prox + kw * key
            out.append(s)
        return out


_CODE_WORDS = frozenset({"ma", "code", "cot", "thanh", "column", "bar"})
_ROW_KEY_RE = re.compile(r"^\s*\|\s*([^|]+?)\s*\|", re.MULTILINE)
_JSON_KEY_RE = re.compile(r"^(?:id|ma|mã|thanh|code)\s*:\s*(.+)$", re.MULTILINE)


def _row_keys(text: str) -> set[str]:
    """Từ ở ô đầu mỗi dòng bảng (vd ``51, 52``, ``R11``) và khóa mã của đoạn JSON."""
    keys: set[str] = set()
    for m in _ROW_KEY_RE.finditer(text):
        keys.update(fold(w) for w in content_words(m.group(1)))
    for m in _JSON_KEY_RE.finditer(text):
        keys.update(fold(w) for w in content_words(m.group(1)))
    return keys


def _min_span(pos: dict[str, list[int]]) -> int:
    """Khung ngắn nhất chứa mỗi từ ít nhất một lần."""
    events = sorted((p, t) for t, ps in pos.items() for p in ps)
    need = len(pos)
    have: dict[str, int] = {}
    best = math.inf
    left = 0
    for right, (p, t) in enumerate(events):
        have[t] = have.get(t, 0) + 1
        while len(have) == need:
            best = min(best, p - events[left][0] + 1)
            lt = events[left][1]
            have[lt] -= 1
            if not have[lt]:
                del have[lt]
            left += 1
    return int(best) if best != math.inf else 10**6


class OnnxCrossEncoder:
    def __init__(self, model_dir: str | Path, batch_size: int = 8, threads: int | None = None):
        import onnxruntime as ort

        self.dir = Path(model_dir)
        onnx_path = _find_onnx(self.dir)
        if onnx_path is None or not (self.dir / "tokenizer.json").exists():
            raise FileNotFoundError(f"Thiếu model.onnx hoặc tokenizer.json trong {self.dir}")
        cfg = _read_cfg(self.dir)
        self.name = "onnx:" + cfg.get("id", self.dir.name)
        self.batch_size = batch_size
        self.tok = load_tokenizer(self.dir / "tokenizer.json", int(cfg.get("max_length", 512)))
        so = ort.SessionOptions()
        if threads:
            so.intra_op_num_threads = threads
        self.sess = ort.InferenceSession(str(onnx_path), so, providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.sess.get_inputs()}

    def score(self, query: str, cands: Sequence[Candidate]) -> list[float]:
        out: list[float] = []
        for s in range(0, len(cands), self.batch_size):
            pairs = [(query, (c.title + "\n" + c.text) if c.title else c.text) for c in cands[s : s + self.batch_size]]
            enc = self.tok.encode_batch(pairs)
            ids = np.asarray([e.ids for e in enc], dtype=np.int64)
            feed = {"input_ids": ids, "attention_mask": np.asarray([e.attention_mask for e in enc], dtype=np.int64)}
            if "token_type_ids" in self.inputs:
                feed["token_type_ids"] = np.asarray([e.type_ids for e in enc], dtype=np.int64)
            logits = np.asarray(self.sess.run(None, feed)[0], dtype=np.float32)
            col = logits[:, -1] if logits.ndim == 2 else logits.reshape(-1)
            out.extend(
                0.9 / (1 + math.exp(-float(x))) + 0.1 * c.prior
                for x, c in zip(col, cands[s : s + self.batch_size], strict=False)
            )
        return out


def rerank_model_dir() -> Path:
    env = os.environ.get("KNITAI_RERANK_MODEL_DIR")
    return Path(env) if env else default_models_dir() / "rerank"


def load_reranker(mode: str | None = None, idf: dict[str, float] | None = None) -> Reranker | None:
    """Trả ``None`` khi tắt rerank."""
    mode = (mode or os.environ.get("KNITAI_RERANK", "auto")).lower()
    if mode in ("off", "0", "false", "none"):
        return None
    if mode == "lexical":
        return LexicalReranker(idf)
    d = rerank_model_dir()
    if mode == "onnx":
        return OnnxCrossEncoder(d)
    if _find_onnx(d) is not None and (d / "tokenizer.json").exists():
        try:
            return OnnxCrossEncoder(d)
        except Exception:  # noqa: BLE001 - model hỏng thì lùi về bản dự phòng
            return LexicalReranker(idf)
    return LexicalReranker(idf)
