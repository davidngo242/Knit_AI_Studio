"""Lõi tìm kiếm dùng chung app.search: tiếng Việt có/không dấu, BM25, RRF, rerank, ONNX."""

import json

import numpy as np
import pytest

from app.search import Doc, HybridIndex, SearchConfig
from app.search.bm25 import BM25
from app.search.embed import NgramEmbedder, load_embedder
from app.search.fusion import rrf
from app.search.rerank import Candidate, LexicalReranker, load_reranker
from app.search.text import fold, index_terms, query_terms


def test_fold_and_terms():
    assert fold("Mật độ ĐỎ") == "mat do do"
    t = index_terms("mật độ máy")
    assert "mat" in t and "~mật" in t and "mat_do" in t
    # gõ không dấu chỉ ra dạng bỏ dấu
    assert all(not x.startswith("~") for x in query_terms("mat do may"))
    # từ hư có dấu bị bỏ, "máy" không bị bỏ nhầm
    assert "la" not in index_terms("là máy") and "may" in index_terms("là máy")


DOCS = [
    Doc("a", "Mật độ máy 12G là 6–7 kim/cm, chưa đo sợi thật.", "Sợi, mật độ"),
    Doc("b", "Bo cổ polo dệt bằng mã 3 hai giường.", "Bo cổ"),
    Doc("c", "Cò sợi số 5 chạy bên trái, ray 3.", "Cò sợi"),
    Doc("d", "Float tối đa 12G là 6 mũi theo preset.", "Bảng ngưỡng"),
]


@pytest.mark.parametrize("q", ["mật độ máy 12G", "mat do may 12g"])
def test_hybrid_accent_insensitive(q):
    idx = HybridIndex(DOCS, reranker="lexical")
    assert idx.search(q, SearchConfig(k=1))[0].doc.id == "a"


def test_accented_query_prefers_exact_word():
    # "cổ" (bo cổ) không lẫn với "cò" (cò sợi) khi gõ có dấu
    idx = HybridIndex(DOCS, reranker="off")
    assert idx.search("cổ", SearchConfig(k=1, mode="bm25"))[0].doc.id == "b"
    assert idx.search("cò", SearchConfig(k=1, mode="bm25"))[0].doc.id == "c"


def test_bm25_and_rrf_basics():
    bm = BM25([["a", "b"], ["b", "c"], ["c", "c", "d"]])
    assert bm.top(["d"], 1)[0][0] == 2
    assert bm.top(["zzz"], 3) == []
    fused = rrf([[1, 2, 3], [3, 1]])
    assert [d for d, _ in fused][:2] == [1, 3]


def test_expand_adds_synonyms_with_lower_weight():
    idx = HybridIndex(DOCS, reranker="off", expand=lambda q: ["mật độ"] if "density" in q else [])
    assert idx.search("density", SearchConfig(k=1, mode="bm25"))[0].doc.id == "a"


def test_rerank_flag_off(monkeypatch):
    monkeypatch.setenv("KNITAI_RERANK", "off")
    assert load_reranker() is None
    assert HybridIndex(DOCS).reranker is None
    monkeypatch.setenv("KNITAI_RERANK", "lexical")
    assert isinstance(load_reranker(), LexicalReranker)


def test_lexical_reranker_row_key_and_heading():
    r = LexicalReranker()
    table = "| Mã | Nghĩa |\n|---|---|\n| 3 | Front/back knit |\n| 51, 52 | without links |"
    s = r.score("mã 51 là gì", [Candidate("Mã 1, 2, 3, 51 đều có trong file.", "Ghi chú"), Candidate(table, "Mã mũi")])
    assert s[1] > s[0]


def test_ngram_embedder_typo_tolerant():
    e = NgramEmbedder(dim=1024)
    docs = ["Option Line R11 bật tắt", "Font pixel bo cổ"]
    e.fit(docs)
    v = e.encode(docs)
    q = e.encode(["optionline r11 bat tat"], kind="query")[0]
    assert np.argmax(v @ q) == 0
    e2 = NgramEmbedder()
    e2.load_state(e.state())
    assert np.allclose(e2.encode(["abc"]), e.encode(["abc"]))


def test_load_embedder_falls_back_without_model(monkeypatch, tmp_path):
    monkeypatch.setenv("KNITAI_EMBED_MODEL_DIR", str(tmp_path / "none"))
    assert isinstance(load_embedder(), NgramEmbedder)


# --- đường ONNX: model nhỏ tự dựng, kiểm phần nạp/tokenizer/pooling ------------------------------
def _tiny_models(tmp_path):
    onnx = pytest.importorskip("onnx")
    pytest.importorskip("onnxruntime")
    tk = pytest.importorskip("tokenizers")
    from onnx import TensorProto, helper

    vocab = {"[PAD]": 0, "[UNK]": 1, "query:": 2, "passage:": 3, "mat": 4, "do": 5, "bo": 6, "co": 7, "may": 8}
    tok = tk.Tokenizer(tk.models.WordLevel(vocab, unk_token="[UNK]"))
    tok.pre_tokenizer = tk.pre_tokenizers.Whitespace()
    tok.normalizer = tk.normalizers.Lowercase()
    rng = np.random.default_rng(0)
    table = rng.normal(size=(len(vocab), 8)).astype(np.float32)
    table[0] = 0

    def save(dirname, graph, cfg):
        d = tmp_path / dirname
        d.mkdir()
        tok.save(str(d / "tokenizer.json"))
        model = helper.make_model(graph, opset_imports=[helper.make_opsetid("", 13)])
        model.ir_version = 8
        onnx.save(model, str(d / "model.onnx"))
        (d / "knitai_model.json").write_text(json.dumps(cfg))
        return d

    ids = helper.make_tensor_value_info("input_ids", TensorProto.INT64, ["B", "T"])
    mask = helper.make_tensor_value_info("attention_mask", TensorProto.INT64, ["B", "T"])
    emb = helper.make_tensor("E", TensorProto.FLOAT, table.shape, table.flatten())
    g1 = helper.make_graph(
        [helper.make_node("Gather", ["E", "input_ids"], ["h"])],
        "embed",
        [ids, mask],
        [helper.make_tensor_value_info("h", TensorProto.FLOAT, ["B", "T", 8])],
        [emb],
    )
    w = helper.make_tensor("W", TensorProto.FLOAT, (8, 1), np.ones(8, np.float32))
    g2 = helper.make_graph(
        [
            helper.make_node("Gather", ["E", "input_ids"], ["h"]),
            helper.make_node("ReduceMean", ["h"], ["m"], axes=[1], keepdims=0),
            helper.make_node("MatMul", ["m", "W"], ["logits"]),
        ],
        "ce",
        [ids, mask],
        [helper.make_tensor_value_info("logits", TensorProto.FLOAT, ["B", 1])],
        [emb, w],
    )
    return save("embed", g1, {"id": "tiny-embed"}), save("rerank", g2, {"id": "tiny-ce"})


def test_onnx_embedder_and_cross_encoder(tmp_path, monkeypatch):
    from app.search.embed import OnnxEmbedder
    from app.search.rerank import OnnxCrossEncoder

    d_emb, d_ce = _tiny_models(tmp_path)
    e = OnnxEmbedder(d_emb)
    v = e.encode(["mat do", "bo co may", "mat do"])
    assert v.shape == (3, 8)
    assert np.allclose(np.linalg.norm(v, axis=1), 1, atol=1e-5)
    assert float(v[0] @ v[2]) == pytest.approx(1.0, abs=1e-5)
    ce = OnnxCrossEncoder(d_ce)
    s = ce.score("mat do", [Candidate("bo co"), Candidate("mat do", prior=1.0)])
    assert len(s) == 2 and all(0 <= x <= 1 for x in s)

    monkeypatch.setenv("KNITAI_EMBED_MODEL_DIR", str(d_emb))
    monkeypatch.setenv("KNITAI_RERANK_MODEL_DIR", str(d_ce))
    monkeypatch.setenv("KNITAI_RERANK", "auto")
    assert load_embedder().name == "onnx:tiny-embed"
    assert load_reranker().name == "onnx:tiny-ce"
    # model nhỏ tự dựng chấm ngẫu nhiên: chỉ kiểm đường chạy, không kiểm chất lượng
    idx = HybridIndex([Doc("x", "mat do may"), Doc("y", "bo co")], embedder=load_embedder())
    assert idx.reranker.name == "onnx:tiny-ce"
    assert {h.doc.id for h in idx.search("bo co", SearchConfig(k=2))} == {"x", "y"}
    assert HybridIndex(idx.docs, embedder=e, reranker="off").search("bo co", SearchConfig(k=1, mode="vector"))[0].doc.id == "y"
