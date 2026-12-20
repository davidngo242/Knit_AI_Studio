"""Kho tri thức kỹ thuật app.knowledge: cắt đoạn giữ bảng, nhãn tin cậy, lưu SQLite, truy hồi."""

from pathlib import Path

import pytest

from app.knowledge import sources
from app.knowledge.chunker import chunk_json, chunk_markdown
from app.knowledge.evaluate import CONFIGS, evaluate, load_eval
from app.knowledge.service import KnowledgeBase, context_for_llm, expand_query, index_path
from app.knowledge.trust import chunk_trust, doc_labels, lowest
from app.search.embed import NgramEmbedder

MD = """# 99. Tài liệu thử

Đoạn mở đầu.

## 1. Bảng dài

Câu dẫn của bảng.

| Mã | Nghĩa |
|---|---|
""" + "\n".join(f"| {i} | nghĩa số {i} rất dài để bảng vượt ngưỡng cắt {'x' * 40} |" for i in range(40)) + """

## 2. Mục có nhãn [Nguồn ngoài]

### 2.1 Mục con
Số tạm [Nội bộ/giả định] cho máy 12G.
"""


def test_long_table_split_repeats_header_and_intro():
    chunks = chunk_markdown(MD, "docs/x.md", max_table=600)
    tables = [c for c in chunks if c.kind == "table"]
    assert len(tables) > 2
    for c in tables:
        lines = c.text.splitlines()
        assert lines[0] == "Câu dẫn của bảng."
        assert "| Mã | Nghĩa |" in lines and "|---|---|" in lines
    rows = [ln for c in tables for ln in c.text.splitlines() if ln.startswith("| ") and "Mã" not in ln]
    assert len(rows) == 40  # không mất, không lặp dòng nào
    # câu dẫn không thành đoạn văn riêng
    assert not any(c.kind == "text" and c.text == "Câu dẫn của bảng." for c in chunks)


def test_heading_path_and_inherited_labels():
    chunks = chunk_markdown(MD, "docs/x.md")
    sub = next(c for c in chunks if "Mục con" in c.title)
    assert sub.path == ["99. Tài liệu thử", "2. Mục có nhãn [Nguồn ngoài]", "2.1 Mục con"]
    labels = doc_labels(sub.heading_text + "\n" + sub.text)
    assert labels == ["Nguồn ngoài", "Nội bộ/giả định"]
    trust, reasons = chunk_trust("knitpaint_package", labels)
    assert trust == "external_unverified" and reasons


def test_trust_lowest_wins():
    assert lowest("verified_workshop", "pending_workshop", "knitpaint_package") == "pending_workshop"
    assert chunk_trust("knitpaint_package", ["Đã kiểm chứng"])[0] == "knitpaint_package"


def test_json_chunks_machines_pending():
    text = (Path(sources.REPO_ROOT) / "presets/machines.json").read_text(encoding="utf-8")
    chunks = chunk_json(text, "presets/machines.json")
    assert any("WSG122SV" in c.title for c in chunks)
    assert any(c.meta.get("pending") for c in chunks)


def test_real_corpus_tables_keep_header():
    chunks = sources.load_chunks()
    assert len(chunks) > 300
    srcs = {c.source for c in chunks}
    assert "docs/ky-thuat/02-bang-ma-va-option-line.md" in srcs and "presets/machines.json" in srcs
    for c in chunks:
        if c.kind != "table":
            continue
        tl = [ln for ln in c.text.splitlines() if ln.lstrip().startswith("|")]
        assert len(tl) >= 2 and set(tl[1].replace("|", "").replace(":", "").strip()) <= {"-", " "}, c.id
    # tài liệu lịch sử bị hạ nhãn, hồ sơ máy còn số tạm thì pending_workshop
    old = [c for c in chunks if c.source.startswith("docs/tham-khao/knitpaint/")]
    assert old and all(c.superseded and c.trust == "external_unverified" for c in old)
    assert {c.trust for c in chunks if c.source == "presets/machines.json"} >= {"pending_workshop"}


def test_expand_query_accent_aware():
    assert "density" in expand_query("mật độ máy 12G")
    assert "carrier" in expand_query("cò sợi số 5")
    # gõ có dấu "cổ" không kéo nghĩa cò sợi
    assert "carrier" not in expand_query("bo cổ polo")


@pytest.fixture(scope="module")
def kb(tmp_path_factory):
    mp = pytest.MonkeyPatch()
    mp.setenv("KNITAI_KNOWLEDGE_INDEX", str(tmp_path_factory.mktemp("kidx") / "knowledge.sqlite"))
    mp.setenv("KNITAI_RERANK", "lexical")
    kb = KnowledgeBase.build(embedder=NgramEmbedder())
    yield kb
    mp.undo()


def test_search_returns_cite_and_trust(kb):
    hits = kb.search("khe kim 12G bao nhiêu mm", k=3)
    assert hits[0]["source"] == "docs/ky-thuat/01-dac-ta-ky-thuat-det.md"
    assert "1.3 Công thức" in hits[0]["section"]
    assert hits[0]["cite"].startswith("docs/ky-thuat/01-dac-ta-ky-thuat-det.md:")
    assert hits[0]["trust"] in {"knitpaint_package", "external_unverified", "pending_workshop"}
    ctx = context_for_llm(hits)
    assert "[1] docs/ky-thuat/01" in ctx and "nhãn:" in ctx


def test_persist_and_reload_without_rechunk(kb, monkeypatch, tmp_path):
    path = tmp_path / "k.sqlite"
    monkeypatch.setenv("KNITAI_KNOWLEDGE_INDEX", str(path))
    first = KnowledgeBase.build(embedder=NgramEmbedder())
    assert index_path() == path and path.exists()

    def boom(*_a, **_k):
        raise AssertionError("không được cắt lại khi chỉ mục còn mới")

    monkeypatch.setattr("app.knowledge.service.load_chunks", boom)
    again = KnowledgeBase.build(embedder=NgramEmbedder())
    assert again.fingerprint == first.fingerprint and len(again.chunks) == len(first.chunks)
    assert again.search("R11", k=1)[0]["id"] == first.search("R11", k=1)[0]["id"]


def test_retrieval_quality_floor(kb):
    """Ngưỡng sàn với bản dự phòng (n-gram + rerank từ khóa); model ONNX thật phải bằng hoặc hơn."""
    rep = evaluate(kb, {"hybrid+rerank": CONFIGS["hybrid+rerank"]})
    m = rep["configs"]["hybrid+rerank"]
    assert m["hit@5"] >= 0.9 and m["mrr@10"] >= 0.75, m
    held = evaluate(kb, {"r": CONFIGS["hybrid+rerank"]}, load_eval(Path(__file__).parents[1] / "app/knowledge/eval_heldout.json"))
    assert held["configs"]["r"]["hit@5"] >= 0.85, held


def test_api_search():
    from fastapi.testclient import TestClient

    from app.main import app

    c = TestClient(app)
    r = c.get("/api/knowledge/search", params={"q": "mã 51 52 without links", "k": 3, "context": True})
    assert r.status_code == 200
    body = r.json()
    assert len(body["hits"]) == 3 and "context" in body
    assert {"source", "section", "line", "trust", "cite", "text"} <= set(body["hits"][0])
    assert c.get("/api/knowledge/search", params={"q": "x", "mode": "sai"}).status_code == 422
