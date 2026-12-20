"""Nguồn của kho tri thức kỹ thuật và nhãn gốc của từng nguồn.

| Nguồn | Nhãn gốc |
|---|---|
| docs/ky-thuat/*.md | knitpaint_package |
| docs/ky-thuat/du-lieu/*.json | knitpaint_package |
| docs/tham-khao/knitpaint/*.md | knitpaint_package, nhưng file ghi "ĐÃ THAY THẾ"/"TÀI LIỆU LỊCH SỬ" hạ về external_unverified và bị xếp sau |
| presets/machines.json | pending_workshop nếu có số `pending_workshop: true`, không thì verified_workshop |
| presets/tech_profiles/*.json, <thư viện>/.context/*.md|json | pending_workshop (chưa có file nào, để sẵn cho hồ sơ kỹ thuật) |

Gốc tìm tài liệu: biến môi trường ``KNITAI_KNOWLEDGE_ROOT`` hoặc gốc repo.
"""

from __future__ import annotations

import hashlib
import os
import re
from dataclasses import dataclass
from pathlib import Path

from app.knowledge.chunker import CHUNKER_VERSION, Chunk, chunk_json, chunk_markdown
from app.knowledge.trust import chunk_trust, doc_labels

REPO_ROOT = Path(__file__).resolve().parents[3]
SUPERSEDED_RE = re.compile(r"ĐÃ THAY THẾ|TÀI LIỆU LỊCH SỬ", re.IGNORECASE)
SUPERSEDED_BOOST = -0.08


@dataclass(frozen=True)
class SourceSpec:
    pattern: str
    base_trust: str
    kind: str  # md | json | machines


SOURCES: tuple[SourceSpec, ...] = (
    SourceSpec("docs/ky-thuat/*.md", "knitpaint_package", "md"),
    SourceSpec("docs/ky-thuat/du-lieu/*.json", "knitpaint_package", "json"),
    SourceSpec("docs/tham-khao/knitpaint/*.md", "knitpaint_package", "md"),
    SourceSpec("presets/machines.json", "verified_workshop", "machines"),
    SourceSpec("presets/tech_profiles/*.json", "pending_workshop", "json"),
)


@dataclass
class KChunk:
    """Đoạn đã gắn nhãn, sẵn sàng đưa vào chỉ mục."""

    id: str
    source: str
    title: str
    line: int
    kind: str
    text: str
    trust: str
    trust_reasons: list[str]
    labels: list[str]
    superseded: bool


def knowledge_root() -> Path:
    env = os.environ.get("KNITAI_KNOWLEDGE_ROOT")
    return Path(env) if env else REPO_ROOT


def _extra_dirs() -> list[tuple[Path, str]]:
    """Thư mục bối cảnh trong thư viện (.context/), nếu có."""
    try:
        from app.db import library_dir

        ctx = library_dir() / ".context"
    except Exception:  # noqa: BLE001
        return []
    return [(ctx, "pending_workshop")] if ctx.is_dir() else []


def source_files(root: Path | None = None) -> list[tuple[Path, str, SourceSpec]]:
    root = root or knowledge_root()
    out: list[tuple[Path, str, SourceSpec]] = []
    for spec in SOURCES:
        for p in sorted(root.glob(spec.pattern)):
            if p.is_file():
                out.append((p, p.relative_to(root).as_posix(), spec))
    for d, trust in _extra_dirs():
        for p in sorted(d.glob("*")):
            if p.suffix.lower() in (".md", ".json") and p.is_file():
                kind = "md" if p.suffix.lower() == ".md" else "json"
                out.append((p, f".context/{p.name}", SourceSpec(str(d), trust, kind)))
    return out


def corpus_fingerprint(root: Path | None = None) -> str:
    h = hashlib.sha256(f"chunker={CHUNKER_VERSION}".encode())
    for p, rel, _ in source_files(root):
        h.update(rel.encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:20]


def _to_kchunks(chunks: list[Chunk], spec: SourceSpec, superseded: bool) -> list[KChunk]:
    out: list[KChunk] = []
    for i, c in enumerate(chunks):
        labels = doc_labels(c.heading_text + "\n" + c.text)
        reasons: list[str] = []
        base = spec.base_trust
        if spec.kind == "machines":
            if c.meta.get("pending"):
                base = "pending_workshop"
                reasons.append("hồ sơ máy còn số pending_workshop, chờ xưởng")
        elif c.meta.get("pending"):
            base = "pending_workshop"
            reasons.append("có số pending_workshop")
        if superseded:
            base = "external_unverified"
            reasons.append("tài liệu lịch sử, đã thay bằng docs/ky-thuat/")
        trust, reasons = chunk_trust(base, labels, reasons)
        out.append(
            KChunk(
                id=f"{c.source}#{i}",
                source=c.source,
                title=c.title,
                line=c.line,
                kind=c.kind,
                text=c.text,
                trust=trust,
                trust_reasons=reasons,
                labels=labels,
                superseded=superseded,
            )
        )
    return out


def load_chunks(root: Path | None = None) -> list[KChunk]:
    out: list[KChunk] = []
    for p, rel, spec in source_files(root):
        text = p.read_text(encoding="utf-8")
        if spec.kind == "md":
            superseded = bool(SUPERSEDED_RE.search("\n".join(text.splitlines()[:15])))
            out += _to_kchunks(chunk_markdown(text, rel), spec, superseded)
        else:
            try:
                out += _to_kchunks(chunk_json(text, rel), spec, False)
            except ValueError:
                continue
    return out
