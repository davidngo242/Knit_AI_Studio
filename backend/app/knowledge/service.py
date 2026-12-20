"""Kho tri thức kỹ thuật: dựng chỉ mục, lưu SQLite trên máy, tìm và trả đoạn kèm nguồn + nhãn tin cậy.

Chỉ mục lưu ở ``<thư mục app>/index/knowledge.sqlite`` (đổi bằng ``KNITAI_KNOWLEDGE_INDEX``),
nằm trên từng máy, dựng lại được, không đặt trong Drive (nguyên tắc local-first 03/12).
Tự dựng lại khi tài liệu nguồn đổi (so dấu vân tay nội dung) hoặc khi đổi model nhúng.
"""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import time
from dataclasses import asdict
from functools import lru_cache
from pathlib import Path

import numpy as np

from app.knowledge.sources import SUPERSEDED_BOOST, KChunk, corpus_fingerprint, load_chunks
from app.knowledge.trust import TRUST_NOTE
from app.search.embed import Embedder, NgramEmbedder, load_embedder
from app.search.hybrid import Doc, Hit, HybridIndex, SearchConfig
from app.search.text import fold, has_diacritics, words

GLOSSARY_PATH = Path(__file__).with_name("glossary.json")
SCHEMA_VERSION = "1"


# --- từ điển đồng nghĩa ---------------------------------------------------------------
@lru_cache
def _glossary() -> list[list[tuple[str, str]]]:
    data = json.loads(GLOSSARY_PATH.read_text(encoding="utf-8"))
    groups = []
    for g in data.get("nhom", []):
        groups.append([(" ".join(words(m)), " ".join(fold(w) for w in words(m))) for m in g])
    return groups


def expand_query(query: str) -> list[str]:
    """Các cách gọi đồng nghĩa của cụm có trong câu hỏi."""
    acc = f" {' '.join(words(query))} "
    fol = f" {' '.join(fold(w) for w in words(query))} "
    accented = has_diacritics(query)
    extra: list[str] = []
    for group in _glossary():
        hit = False
        for m_acc, m_fold in group:
            if not m_fold:
                continue
            if accented and has_diacritics(m_acc):
                hit = f" {m_acc} " in acc
            else:
                # gõ không dấu: bỏ qua cụm một âm tiết ngắn dễ trùng (co = cổ/cò/có)
                if not accented and " " not in m_fold and len(m_fold) < 4 and not m_fold.isdigit() and has_diacritics(m_acc):
                    continue
                hit = f" {m_fold} " in fol
            if hit:
                break
        if hit:
            extra += [m for m, _ in group if f" {m} " not in acc]
    return extra


# --- lưu trữ ----------------------------------------------------------------------------
def index_path() -> Path:
    env = os.environ.get("KNITAI_KNOWLEDGE_INDEX")
    if env:
        return Path(env)
    from app.db import app_dir

    return app_dir() / "index" / "knowledge.sqlite"


def _save(path: Path, chunks: list[KChunk], vectors: np.ndarray, fp: str, emb: Embedder) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    if tmp.exists():
        tmp.unlink()
    con = sqlite3.connect(tmp)
    try:
        con.executescript(
            "CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT);"
            "CREATE TABLE chunks(ord INTEGER PRIMARY KEY, data TEXT NOT NULL, vec BLOB);"
        )
        meta = {
            "schema": SCHEMA_VERSION,
            "fingerprint": fp,
            "embedder": emb.name,
            "embedder_state": json.dumps(emb.state()),
            "dim": str(vectors.shape[1] if vectors.ndim == 2 else 0),
            "built_at": time.strftime("%Y-%m-%dT%H:%M:%S"),
        }
        con.executemany("INSERT INTO meta VALUES(?,?)", meta.items())
        con.executemany(
            "INSERT INTO chunks VALUES(?,?,?)",
            [(i, json.dumps(asdict(c), ensure_ascii=False), vectors[i].astype(np.float32).tobytes()) for i, c in enumerate(chunks)],
        )
        con.commit()
    finally:
        con.close()
    os.replace(tmp, path)


def _load(path: Path, fp: str, emb: Embedder) -> tuple[list[KChunk], np.ndarray] | None:
    if not path.exists():
        return None
    try:
        con = sqlite3.connect(path)
        try:
            meta = dict(con.execute("SELECT key, value FROM meta").fetchall())
            if meta.get("schema") != SCHEMA_VERSION or meta.get("fingerprint") != fp or meta.get("embedder") != emb.name:
                return None
            rows = con.execute("SELECT data, vec FROM chunks ORDER BY ord").fetchall()
        finally:
            con.close()
        emb.load_state(json.loads(meta.get("embedder_state") or "{}"))
        dim = int(meta["dim"])
        chunks = [KChunk(**json.loads(d)) for d, _ in rows]
        vecs = np.stack([np.frombuffer(v, dtype=np.float32) for _, v in rows]) if rows else np.zeros((0, dim), np.float32)
        return chunks, vecs
    except (sqlite3.Error, ValueError, KeyError, TypeError):
        return None


# --- kho ---------------------------------------------------------------------------------
class KnowledgeBase:
    def __init__(self, chunks: list[KChunk], index: HybridIndex, fingerprint: str):
        self.chunks = chunks
        self.index = index
        self.fingerprint = fingerprint

    @classmethod
    def build(
        cls,
        root: Path | None = None,
        *,
        embedder: Embedder | None = None,
        reranker: str = "default",
        persist: bool = True,
        force: bool = False,
    ) -> KnowledgeBase:
        emb = embedder or load_embedder()
        fp = corpus_fingerprint(root)
        path = index_path()
        loaded = None if (force or not persist) else _load(path, fp, emb)
        if loaded:
            chunks, vecs = loaded
        else:
            chunks = load_chunks(root)
            vecs = None
        docs = [
            Doc(
                id=c.id,
                text=c.text,
                title=c.title,
                meta={"i": i},
                boost=SUPERSEDED_BOOST if c.superseded else 0.0,
            )
            for i, c in enumerate(chunks)
        ]
        idx = HybridIndex(docs, embedder=emb, reranker=reranker, expand=expand_query, vectors=vecs)
        if persist and not loaded:
            try:
                _save(path, chunks, idx.vectors, fp, emb)
            except OSError:
                pass  # không ghi được thì vẫn tìm trong bộ nhớ
        return cls(chunks, idx, fp)

    @property
    def info(self) -> dict:
        r = self.index.reranker
        return {
            "chunks": len(self.chunks),
            "embedder": self.index.embedder.name,
            "reranker": r.name if r is not None else "off",
            "fingerprint": self.fingerprint,
        }

    def search_hits(self, query: str, cfg: SearchConfig | None = None) -> list[Hit]:
        return self.index.search(query, cfg)

    def search(self, query: str, k: int = 5, mode: str = "hybrid", rerank: bool = True) -> list[dict]:
        hits = self.search_hits(query, SearchConfig(k=k, mode=mode, rerank=rerank))
        return [self._hit_dict(h) for h in hits]

    def _hit_dict(self, h: Hit) -> dict:
        c = self.chunks[h.doc.meta["i"]]
        return {
            "id": c.id,
            "source": c.source,
            "section": c.title,
            "line": c.line,
            "kind": c.kind,
            "text": c.text,
            "trust": c.trust,
            "trust_note": TRUST_NOTE[c.trust],
            "trust_reasons": c.trust_reasons,
            "labels": c.labels,
            "superseded": c.superseded,
            "cite": cite(c),
            "score": h.score,
        }


def cite(c: KChunk) -> str:
    """Chuỗi dẫn nguồn ngắn, vd ``docs/ky-thuat/01-dac-ta-ky-thuat-det.md:109 (5. Bảng ngưỡng và nguồn gốc)``."""
    section = c.title.split(" > ")[-1]
    return f"{c.source}:{c.line} ({section})"


def context_for_llm(hits: list[dict], max_chars: int = 6000) -> str:
    """Khối ngữ cảnh đưa cho model: đánh số [1]..[n], kèm nguồn và nhãn; dặn model dẫn nguồn."""
    parts = [
        "Tài liệu kỹ thuật KnitAI tìm được (chỉ trả lời dựa trên các đoạn này; ghi số [n] sau mỗi ý "
        "lấy từ đoạn đó; đoạn nhãn pending_workshop là số tạm chờ xưởng, external_unverified là nguồn "
        "ngoài chưa kiểm: phải nói rõ, không trình bày như sự thật chắc chắn; không có trong đoạn nào "
        "thì nói là chưa có trong tài liệu):"
    ]
    used = len(parts[0])
    for n, h in enumerate(hits, start=1):
        block = f"[{n}] {h['cite']} | nhãn: {h['trust']}\n{h['text']}"
        if used + len(block) > max_chars:
            block = block[: max(0, max_chars - used)]
        if not block:
            break
        parts.append(block)
        used += len(block)
    return "\n\n".join(parts)


# --- bản dùng chung trong app ----------------------------------------------------------
_lock = threading.Lock()
_kb: KnowledgeBase | None = None
_checked_at = 0.0


def get_kb(max_age_s: float = 30.0) -> KnowledgeBase:
    """Kho dùng chung; cứ ``max_age_s`` giây kiểm tài liệu nguồn có đổi không, đổi thì dựng lại."""
    global _kb, _checked_at
    with _lock:
        now = time.monotonic()
        if _kb is not None and now - _checked_at < max_age_s:
            return _kb
        if _kb is None or corpus_fingerprint() != _kb.fingerprint:
            _kb = KnowledgeBase.build()
        _checked_at = now
        return _kb


def reset_kb() -> None:
    global _kb
    with _lock:
        _kb = None


def rebuild_kb() -> KnowledgeBase:
    """Dựng lại chỉ mục từ đầu và dùng bản mới cho cả app."""
    global _kb, _checked_at
    with _lock:
        _kb = KnowledgeBase.build(force=True)
        _checked_at = time.monotonic()
        return _kb


__all__ = ["KnowledgeBase", "NgramEmbedder", "context_for_llm", "expand_query", "get_kb", "rebuild_kb", "reset_kb"]
