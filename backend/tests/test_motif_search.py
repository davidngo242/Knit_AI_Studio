"""Kho họa tiết trên lõi tìm kiếm chung (app.search) và hiểu câu gõ tự do (app.ai.freeform)."""

import base64
import io

import numpy as np
import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.ai import providers, service
from app.library import motifs
from app.main import app
from app.search.text import fold_words, folded_tokens, levenshtein, phrase_score
from engine import dat_io
from engine import motif_blocks as mb

client = TestClient(app)


@pytest.fixture(autouse=True)
def _rules_only(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_AI_CONFIG_PATH", str(tmp_path / "ai.json"))
    monkeypatch.delenv("KNITAI_AI_PROVIDER", raising=False)
    monkeypatch.setenv("KNITAI_EMBED", "ngram")
    monkeypatch.setenv("KNITAI_RERANK", "lexical")
    motifs._index_cache = None


# ---------------- app.search.text: khớp từ gọi có lỗi gõ ----------------

def test_fold_words_and_tokens():
    assert fold_words("Bông Tuyết, ĐỎ!") == "bong tuyet do"
    assert folded_tokens("ngôi-sao  vàng") == ["ngoi", "sao", "vang"]


def test_levenshtein_transposition_and_cutoff():
    assert levenshtein("nayv", "navy") == 1
    assert levenshtein("abc", "abcdefgh", cutoff=2) == 3


@pytest.mark.parametrize("query, phrase, ok", [
    ("bong tuyet", "bông tuyết", 1.0),
    ("bongtuyet", "bông tuyết", 0.97),
    ("ngoi xao", "ngôi sao", 0.85),
    ("cay thongg", "cây thông", 0.85),
    ("tin", "tim", 0.0),        # từ ngắn phải đúng hẳn
    ("hong", "bông", 0.0),
])
def test_phrase_score(query, phrase, ok):
    assert phrase_score(folded_tokens(query), phrase)[0] == ok


def test_motif_index_suggests_by_shared_word_and_ignores_noise():
    hits = motifs.search("cây noel nhỏ xinh")
    assert hits and hits[0][0].id == "seed-cay-thong"  # "cây noel" là từ gọi của cây thông
    assert motifs.search("tại sao float dài vậy") == []
    assert motifs.search("làm cho tôi cái áo đẹp") == []


class _FakeOnnx:
    """Model nhúng giả (thay cho ONNX thật): "thú kéo xe" gần "tuần lộc"."""

    name = "fake-onnx"

    def fit(self, passages):
        pass

    def encode(self, texts, kind="passage"):
        rows = [[1.0, 0.0] if ("tuan loc" in fold_words(t) or "keo xe" in fold_words(t)) else [0.0, 1.0] for t in texts]
        return np.asarray(rows, dtype=np.float32)

    def state(self):
        return {}

    def load_state(self, state):
        pass


def test_semantic_suggestion_only_with_real_embedder(tmp_path, monkeypatch):
    rgb = np.full((20, 20, 3), 240, dtype=np.uint8)
    rgb[5:15, 5:15] = (150, 30, 30)
    rec = motifs.import_image(rgb, name="tuần lộc", needles=10)
    motifs._index_cache = None
    hits = [h for h, _ in motifs.search("thú kéo xe ông già", semantic=True)]
    assert all(h.via != "semantic" for h in hits)  # bản n-gram dự phòng không gợi ý theo nghĩa
    monkeypatch.setattr(motifs, "load_embedder", lambda: _FakeOnnx())
    motifs._index_cache = None
    hit, r = motifs.search("vẽ thú kéo xe")[0]
    assert r["id"] == rec["id"] and hit.via == "semantic" and hit.score < freeform_auto()
    intent = service.parse("áo len vẽ thú kéo xe")
    assert intent.block_id is None and intent.blocks[0].id == rec["id"]  # gợi ý, không tự chọn


def freeform_auto():
    from app.ai.freeform import AUTO
    return AUTO


# ---------------- engine.motif_blocks ----------------

def test_reduce_to_tile_and_phase():
    tile = np.array([[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0]])
    big = np.tile(tile, (3, 4))[1:, 1:]  # vùng lặp bị cắt lệch pha
    out, rep = mb.reduce_to_tile(big)
    assert rep and out.shape == (3, 4)
    assert out[0].sum() == 0 and out[:, 0].sum() == 0  # viền ô lặp nằm trên nền


def test_float_report_counts_repeat_seam():
    cells = np.array([[1, 0, 0, 0, 0, 0, 0, 0]])  # tự nó float 0, lặp ngang thì màu 1 trôi 7 mũi
    r = mb.float_report(cells, 6)
    assert r.max_float == 7 and not r.ok


def _dat_with_motifs():
    cells = np.ones((40, 60), dtype=np.uint8)
    star = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    for y in (5, 25):
        for x in (5, 30):
            cells[y:y + 3, x:x + 3][star == 1] = 201
    two = np.array([[1, 201, 1, 201, 1], [201, 202, 201, 202, 201], [1, 201, 202, 201, 1], [1, 1, 201, 1, 1]])
    cells[15:19, 45:50] = two  # khối 2 màu
    return dat_io.new_dat(cells, {1: (240, 230, 210), 201: (180, 50, 47), 202: (31, 58, 95)})


def test_extract_from_dat_dedupes_and_reports():
    blocks = mb.extract_from_dat(_dat_with_motifs(), gauge="12G", source="T.DAT")
    star = next(b for b in blocks if b.width == 3 and b.height == 3)
    assert star.count == 4 and star.cells == [[0, 1, 0], [1, 1, 1], [0, 1, 0]]
    assert star.colors[1] == "#b4322f" and star.float["ok"]
    assert all(src["file"] == "T.DAT" for b in blocks for src in b.sources)


def test_from_image_two_colors():
    rgb = np.full((40, 40, 3), 240, dtype=np.uint8)
    rgb[10:30, 10:30] = (180, 20, 20)
    b = mb.from_image(rgb, needles=10, n_colors=2)
    a = np.array(b.cells)
    # Ảnh vuông, 12G: 10 kim cần round(10 * 67/47) = 14 hàng để hình dệt ra vẫn vuông.
    assert a.shape == (14, 10) and (b.width, b.height) == (10, 14) and set(np.unique(a)) == {0, 1}
    assert a[7, 5] == 1 and a[0, 0] == 0 and b.colors[0] != b.colors[1]


@pytest.mark.parametrize("gauge, rows", [("7G", 34), ("12G", 34)])
def test_from_image_rows_follow_gauge_density(gauge, rows):
    """Số hàng = kim x (cao/rộng của ảnh) x (mật độ hàng / mật độ kim) của cỡ kim."""
    rgb = np.full((60, 60, 3), 240, dtype=np.uint8)
    rgb[15:45, 15:45] = (180, 20, 20)
    b = mb.from_image(rgb, needles=24, n_colors=2, gauge=gauge)
    assert mb.aspect(gauge) == pytest.approx({"7G": 40 / 28, "12G": 67 / 47}[gauge])
    assert (b.width, b.height) == (24, rows) == (24, round(24 * mb.aspect(gauge)))
    a = np.array(b.cells)
    side = (a == 1).sum(axis=0).max() / (a == 1).sum(axis=1).max()  # hàng / kim của ô vuông giữa
    assert side == pytest.approx(mb.aspect(gauge), abs=0.15)


def test_from_image_wide_picture_and_row_cap():
    wide = np.full((40, 120, 3), 240, dtype=np.uint8)
    wide[10:30, 30:90] = (20, 20, 180)
    assert mb.from_image(wide, needles=30, gauge="12G").height == round(30 / 3 * 67 / 47)  # 14
    tall = np.full((120, 120, 3), 240, dtype=np.uint8)
    tall[30:90, 30:90] = (20, 20, 180)
    b = mb.from_image(tall, needles=150, gauge="12G")  # 214 hàng > trần: giảm kim để giữ tỉ lệ
    assert (b.width, b.height) == (140, mb.MAX_SIDE)
    needle = np.full((600, 10, 3), 230, np.uint8)
    needle[150:450, 2:8] = 20
    with pytest.raises(ValueError, match="quá cao"):
        mb.from_image(needle, needles=24, gauge="12G")
    assert mb.from_image(tall, needles=12, rows=12, gauge="12G").height == 12  # truyền rows thì giữ nguyên


def _disc(rgb, c, r, color):
    yy, xx = np.mgrid[:rgb.shape[0], :rgb.shape[1]]
    rgb[(yy - c[0]) ** 2 + (xx - c[1]) ** 2 <= r * r] = color


def test_from_image_two_colors_keeps_outline_and_inner_details():
    """Cá thân xanh nhạt, lưng xanh đậm, mắt đen: 2 màu vẫn ra trọn dáng, mắt vẫn thấy."""
    rgb = np.full((240, 240, 3), 255, dtype=np.uint8)
    _disc(rgb, (120, 120), 90, (115, 200, 235))
    top = rgb[:100]
    top[(top != 255).any(axis=2)] = (30, 95, 165)
    _disc(rgb, (140, 90), 16, (20, 20, 20))
    b = mb.from_image(rgb, needles=24, rows=24, n_colors=2)  # lưới vuông để giữ tọa độ dò
    a = np.array(b.cells)
    assert b.n_colors == 2
    assert a[5, 12] == 1 and a[18, 12] == 1 and a[0, 0] == 0  # lưng và bụng cùng là hình
    assert a[14, 9] == 0                                       # mắt không bị thân nuốt


def test_from_image_pale_shape_and_blank_picture():
    rgb = np.full((240, 240, 3), 250, dtype=np.uint8)
    _disc(rgb, (120, 120), 70, (226, 226, 228))
    rgb = np.clip(rgb + np.random.default_rng(0).integers(-2, 3, rgb.shape), 0, 255).astype(np.uint8)
    a = np.array(mb.from_image(rgb, needles=24, n_colors=2).cells)
    assert a.shape == (34, 24) and a[17, 12] == 1 and a[0, 0] == 0
    with pytest.raises(ValueError, match="một màu"):
        mb.from_image(np.full((40, 40, 3), 200, np.uint8), needles=12)


# ---------------- kho họa tiết ----------------

def test_seeds_are_searchable_and_expand_concepts():
    ids = [h.id for h, _ in motifs.search("cay thong")]
    assert ids[0] == "seed-cay-thong"
    assert "reindeer" in motifs.expand_aliases("tuần lộc", [])
    assert "con hươu" in motifs.expand_aliases("hươu", [])


def test_imported_dat_blocks_hidden_until_named(tmp_path):
    p = tmp_path / "MAU.DAT"
    p.write_bytes(dat_io.write_dat(_dat_with_motifs()))
    r = motifs.import_dat([str(p)], gauge="12G")
    assert r["blocks"] >= 2
    unnamed = motifs.list_blocks(include_seeds=False, status="unnamed")
    assert len(unnamed) == r["blocks"] and all(b["label"] == "pending_workshop" for b in unnamed)
    assert motifs.search("tuần lộc") == []
    bid = next(b["id"] for b in unnamed if b["width"] == 3)
    motifs.update(bid, name="tuần lộc", aliases=["hình Noel"])
    hit, rec = motifs.search("con tuan loc")[0]
    assert rec["id"] == bid and hit.via == "phrase"
    # nhập lại cùng file: không thêm bản trùng
    motifs.import_dat([str(p)], gauge="12G")
    assert len(motifs.list_blocks(include_seeds=False)) == r["blocks"]
    assert motifs.delete(bid) and motifs.get(bid) is None


def test_seed_cannot_be_edited():
    with pytest.raises(PermissionError):
        motifs.update("seed-ngoi-sao", name="x")


# ---------------- hiểu câu gõ tự do ----------------

@pytest.mark.parametrize("text, check", [
    ("ao len 7g bong tuyêt do trang", lambda r: r.motif == "snow" and r.color_names == ["Đỏ", "Trắng"] and r.gauge == "7G"),
    ("snowflakes red and white", lambda r: r.motif == "snow" and r.colors[0] == "#b3362f"),
    ("bo cổ 12G hình ngôi xao vàng nền đỏ", lambda r: r.block_id == "seed-ngoi-sao" and r.colors[0] == "#b3362f"),
    ("than ao zic zac den trang", lambda r: r.block_id == "seed-zigzag" and r.palette_id == "bw"),
    ("khăn quàng cây thông noel", lambda r: r.block_id == "seed-cay-thong" and r.palette_id == "noel"),
    ("ao len hoa tiet cham bi nen trắg xanh navy", lambda r: r.block_id == "seed-cham-bi" and r.colors[0] == "#f6f5ef"),
    ("bo coo polo kẻ caro", lambda r: r.piece == "polo" and r.motif == "check"),
    ("cây thông xanh trên nền đỏ", lambda r: r.color_names == ["Đỏ", "Xanh lá"] and not any("gõ" in u.label for u in r.understood)),
    ("cây thông trên nền xanh", lambda r: r.color_names == ["Xanh biển"]),
    ("ngôi sao vàng nền đỏ", lambda r: r.motif_found and not r.unknown),
    ("cây thông xanh, viền kẻ", lambda r: r.color_names == ["Xanh lá"] and not any("gõ" in u.label for u in r.understood)),
    ("bông tuyết trắng nền xanh, viền đỏ", lambda r: r.color_names[0] == "Xanh biển" and not any("gõ" in u.label for u in r.understood)),
    ("caro xanh và trắng", lambda r: r.color_names == ["Trắng", "Xanh biển"]),
    ("trái tim đỏ nền xanh bien", lambda r: r.color_names == ["Xanh biển", "Đỏ"]),
    ("áo có con mèo", lambda r: "mèo" in r.missing and not r.motif_found),
    ("con hươu sừng to", lambda r: r.missing == ["con hươu sừng to"] and not r.motif_found),
])
def test_freeform_parse(text, check):
    r = service.parse(text)
    assert r.provider == "rules"
    assert check(r), r.model_dump(include={"motif", "block_id", "colors", "color_names", "piece", "missing"})


@pytest.mark.parametrize("text, said, colors", [
    ("chữ TET 2027 vàng nền đỏ", "TET 2027", ["#b3362f", "#d9a441"]),
    ("TET 2027 vàng nền đỏ", "TET 2027", ["#b3362f", "#d9a441"]),
    ("chu tet 2027 vang nen do", "TET 2027", ["#b3362f", "#d9a441"]),
    ("chữ TẾT 2027 màu vàng trên nền màu đỏ", "TẾT 2027", ["#b3362f", "#d9a441"]),
    ("CHỮ TẾT VÀNG NỀN ĐỎ", "TẾT", ["#b3362f", "#d9a441"]),
    ("chữ vàng TET 2027 nền đỏ", "TET 2027", ["#b3362f", "#d9a441"]),
    ("chữ Hồng Hà trắng nền đỏ", "HỒNG HÀ", ["#b3362f", "#f6f5ef"]),
    ("chữ “HỒNG” xanh lá nền trắng", "HỒNG", ["#f6f5ef", "#2f6b3a"]),
    ("chữ chúc mừng năm mới vàng nền đỏ", "CHÚC MỪNG NĂM MỚI", ["#b3362f", "#d9a441"]),
    ("chữ ABC vàng", "ABC", ["#1f3a5f", "#d9a441"]),
    ("logo KNIT nền đỏ", "KNIT", ["#b3362f", "#efe6d2"]),
])
def test_text_and_its_colours(text, said, colors):
    r = service.parse(text)
    assert (r.motif, r.text, r.colors[:2]) == ("text", said, colors)
    assert r.motif_found and r.block_id is None and not r.unknown and not r.missing


@pytest.mark.parametrize("text", ["áo cổ chữ V sọc đỏ", "áo POLO sọc", "áo NOEL đỏ trắng", "hình MÈO đen nền trắng", "chữ thập đỏ", "sọc 12G"])
def test_not_text(text):
    assert service.parse(text).text is None


def test_text_without_content_is_asked_not_invented():
    r = service.parse("chữ đỏ nền trắng")
    assert r.text is None and r.unknown == ["nội dung chữ"] and r.confidence != "cao"


def test_text_wins_and_other_motif_is_reported():
    for text, name in (("chữ NOEL và cây thông đỏ", "cây thông"), ("chữ LOVE và trái tim đỏ nền trắng", "trái tim")):
        r = service.parse(text)
        assert r.text and r.block_id is None and r.unknown == [name]


@pytest.mark.parametrize("text, subject, colors", [
    ("con mèo đen nền trắng", "mèo", ["#f6f5ef", "#1d1d1f"]),
    ("con mèo đen", "mèo", ["#efe6d2", "#1d1d1f"]),
    ("con mèo trắng trên áo đỏ", "mèo", ["#b3362f", "#f6f5ef"]),
    ("con voi xám nền trắng", "con voi", ["#f6f5ef", "#8a8f98"]),   # "với" bỏ dấu cũng là "voi"
    ("voi xám nền trắng", "voi", ["#f6f5ef", "#8a8f98"]),
    ("gà vàng nền đỏ", "gà", ["#b3362f", "#d9a441"]),
    ("cat black on white background", "cat", ["#f6f5ef", "#1d1d1f"]),
    ("con dê vàng nền đỏ", "con dê", ["#b3362f", "#d9a441"]),
])
def test_animals_are_named_and_drawable(text, subject, colors):
    r = service.parse(text)
    assert r.missing == [subject] and r.colors[:2] == colors
    d = client.post("/api/motifs/draw", json={"text": subject, "colors": colors, "use_model": False}).json()
    assert d["ok"] and d["block"]["colors"] == colors and not d["notes"]


def test_large_figure_on_7g_piece():
    def ask(name, **kw):
        return client.post("/api/motifs/draw", json={"text": name, "gauge": "7G", "use_model": False, **kw}).json()
    small, big = ask("con mèo"), ask("con mèo", large=True)
    assert big["block"]["width"] > small["block"]["width"] and big["ok"]
    assert big["block"]["float"]["limit"] == mb.float_limit("7G")
    assert ask("con hổ")["block"] is None and ask("con hổ", large=True)["ok"]  # hình chỉ rõ ở khổ 24 kim


@pytest.mark.parametrize("text", ["lam cho toi cai ao dep", "làm cho tôi cái áo đẹp", "trai tim voi soc trang"])
def test_common_words_are_not_animals(text):
    assert service.parse(text).missing == []


def test_single_colour_after_figure_is_the_figure():
    assert service.parse("trái tim đỏ").colors[:2] == ["#efe6d2", "#b3362f"]
    assert service.parse("trái tim nền đỏ").colors[:2] == ["#b3362f", "#efe6d2"]
    assert service.parse("sọc đỏ").colors[0] == "#b3362f"


def test_star_and_tree_seeds_are_readable_and_small_ones_stay():
    for bid in ("seed-ngoi-sao", "seed-cay-thong"):
        rec = motifs.get(bid)
        assert rec["width"] >= 15 and all(f["ok"] for f in rec["float"].values())
        assert motifs.get(bid + "-nho")["width"] == 7


def test_api_text_fits_piece():
    def ask(**kw):
        return client.post("/api/motifs/text", json={"text": "TẾT 2027", "max_needles": 188, "max_rows": 50, **kw})
    r = ask().json()
    assert r["dropped"] == "" and r["width"] <= 188 and r["height"] <= 50 and {v for row in r["cells"] for v in row} == {0, 1}
    big = ask(max_needles=235, max_rows=340).json()
    assert big["width"] > r["width"]
    assert ask(text="A&B!").json()["dropped"] == "&!"
    assert ask(text="&&").status_code == 422
    long = ask(text="CHÚC MỪNG NĂM MỚI", max_needles=40, max_rows=20)
    assert long.status_code == 422 and "dài quá khổ" in long.json()["detail"]


def test_q07_reindeer_missing_then_found_after_naming(tmp_path):
    r = service.parse("áo sát nách 7G hình tuần lộc đỏ kem")
    assert "tuần lộc" in r.unknown and "tuần lộc" in r.missing and not r.motif_found  # G1 Q07 giữ nguyên
    rgb = np.full((30, 30, 3), 240, dtype=np.uint8)
    rgb[5:25, 12:18] = (150, 30, 30)
    rec = motifs.import_image(rgb, name="tuần lộc", needles=12)
    r = service.parse("ao sat nach 7g hinh con tuan loc do kem")
    assert r.block_id == rec["id"] and r.motif_found and not r.unknown and not r.missing
    assert r.trust_label == "external_unverified" and r.blocks[0].label_text.endswith("chưa dệt thử")


def test_variation_keeps_base_motif():
    r = service.parse("đổi sang ngôi sao màu đỏ", base_motif="stripe")
    assert r.motif == "stripe" and r.block_id is None


# ---------------- model ngôn ngữ chọn khối trong kho ----------------

def _gemini(monkeypatch):
    providers.update_provider("gemini", {"api_key": "k" * 12})
    providers.set_tasks({"parse": "gemini"})


def test_llm_picks_block_only_from_kho(monkeypatch):
    _gemini(monkeypatch)
    seen = {}

    def fake(pid, system, user, schema):
        seen["enum"] = schema.model_json_schema()["properties"]["block_id"]
        seen["system"] = system
        return {"block_id": "seed-cay-thong", "colors": ["Xanh lá", "Đỏ"], "unsupported": []}

    monkeypatch.setattr(providers, "call_json", fake)
    r = service.parse("áo len có cái cây nhọn nhọn mùa đông")
    assert r.block_id == "seed-cay-thong" and r.provider == "gemini"
    assert r.colors[:2] == ["#2f6b3a", "#b3362f"]
    assert "seed-cay-thong" in str(seen["enum"]) and "seed-snow" not in str(seen["enum"])
    assert "KHO" in seen["system"]


def test_llm_invented_id_retried_once_then_rules(monkeypatch):
    _gemini(monkeypatch)
    calls = []

    def fake(pid, system, user, schema):
        calls.append(user)
        return {"block_id": "tuan-loc-bia"}

    monkeypatch.setattr(providers, "call_json", fake)
    r = service.parse("áo len hình con lạ")
    assert len(calls) == 2 and "sai mẫu" in calls[1]
    assert r.provider == "rules" and r.block_id is None and "sai mẫu" in r.fallback_reason


# ---------------- API ----------------

def _png(color=(200, 30, 30)) -> bytes:
    im = Image.new("RGB", (40, 40), (245, 245, 240))
    im.paste(color, (10, 10, 30, 30))
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def test_api_from_image_search_patch_delete():
    r = client.post("/api/motifs/from-image", files={"file": ("a.png", _png(), "image/png")},
                    data={"name": "người tuyết", "aliases": "snowman, ông tuyết", "needles": "16"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["label"] == "external_unverified" and body["width"] == 16 and body["cells"]
    assert body["thumb"].startswith("data:image/png;base64,")
    bid = body["id"]
    hits = client.get("/api/motifs/search", params={"q": "ong tuyet"}).json()["items"]
    assert hits[0]["id"] == bid
    intent = client.post("/api/ai/parse", json={"text": "áo len hình người tuyết"}).json()
    assert intent["block_id"] == bid and intent["blocks"][0]["id"] == bid
    assert client.patch(f"/api/motifs/{bid}", json={"aliases": ["frosty"]}).json()["aliases"] == ["frosty"]
    assert client.get(f"/api/motifs/{bid}").json()["cells"]
    assert client.delete(f"/api/motifs/{bid}").json() == {"ok": True}
    assert client.get(f"/api/motifs/{bid}").status_code == 404
    assert client.delete("/api/motifs/seed-ngoi-sao").status_code == 403
    assert client.patch("/api/motifs/../x", json={"name": "a"}).status_code in (404, 405)


def test_api_import_dat_and_bad_upload():
    data = dat_io.write_dat(_dat_with_motifs())
    r = client.post("/api/motifs/import-dat", files={"file": ("M.DAT", data, "application/octet-stream")})
    assert r.status_code == 200 and r.json()["blocks"] >= 2
    assert client.get("/api/motifs", params={"status": "unnamed"}).json()["unnamed"] == r.json()["blocks"]
    bad = client.post("/api/motifs/import-dat", files={"file": ("x.DAT", b"not a dat", "application/octet-stream")})
    assert bad.status_code == 400
    img = client.post("/api/motifs/from-image", files={"file": ("a.png", b"xx", "image/png")}, data={"name": "a"})
    assert img.status_code == 400


def _phone_jpeg(orientation: int | None, size=(400, 200)) -> bytes:
    """Ảnh lưu nằm ngang, hình ở nửa trái; Orientation=6 thì phải xoay 90 độ mới đúng chiều chụp."""
    im = Image.new("RGB", size, (245, 245, 240))
    im.paste((200, 30, 30), (40, 40, 160, 160))
    exif = Image.Exif()
    if orientation:
        exif[0x0112] = orientation
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=95, exif=exif)
    return buf.getvalue()


def _from_image(data: bytes, path="", **form):
    return client.post("/api/motifs/from-image" + path, files={"file": ("a", data, "image/jpeg")}, data=form)


def test_api_from_image_follows_exif_orientation():
    flat = _from_image(_phone_jpeg(None), name="ngang", needles=24).json()
    up = _from_image(_phone_jpeg(6), name="dung", needles=24).json()
    assert (flat["width"], flat["height"]) == (24, 17)
    assert (up["width"], up["height"]) == (24, round(24 * 2 * mb.aspect("12G")))
    a, b = np.asarray(flat["cells"]), np.asarray(up["cells"])
    assert a[:, :12].any() and not a[:, 12:].any()  # nửa trái
    half = b.shape[0] // 2
    assert b[:half].any() and not b[half + 1:].any()  # xoay phải 90 độ: trái lên trên


@pytest.mark.parametrize("size", [(8000, 5001), (13000, 13000)])  # hơn 40 triệu; hơn 160 triệu thì PIL chặn khi mở
def test_api_from_image_too_many_pixels_rejected_before_decoding(size, monkeypatch):
    from PIL.PngImagePlugin import PngImageFile
    buf = io.BytesIO()
    Image.new("1", size).save(buf, "PNG")
    monkeypatch.setattr(PngImageFile, "load", lambda self: pytest.fail("không được giải mã"))
    for path, form in (("", {"name": "to"}), ("/preview", {})):
        assert _from_image(buf.getvalue(), path, **form).status_code == 413
    assert not motifs.kho_dir().exists()


def test_api_from_image_preview_matches_saved_and_writes_nothing():
    form = {"needles": 30, "n_colors": 3, "gauge": "7G"}
    r = _from_image(_phone_jpeg(6), "/preview", **form)
    assert r.status_code == 200, r.text
    pre = r.json()
    assert not motifs.kho_dir().exists()  # xem trước không ghi gì
    saved = _from_image(_phone_jpeg(6), name="thật", **form).json()
    assert {k: pre[k] for k in ("width", "height", "cells", "colors", "float")} == \
           {k: saved[k] for k in ("width", "height", "cells", "colors", "float")}
    assert pre["float"]["7G"]["limit"] == mb.float_limit("7G")
    head, data = pre["thumb"].split(",", 1)
    im = Image.open(io.BytesIO(base64.b64decode(data)))
    assert head == "data:image/png;base64"
    stitch = (im.width / pre["width"]) / (im.height / pre["height"])
    assert stitch == pytest.approx(mb.aspect("7G"), abs=0.01)  # rộng/cao một mũi
    assert im.width / im.height == pytest.approx(200 / 400, abs=0.02)  # giữ tỉ lệ ảnh gốc


def test_api_from_image_preview_errors():
    plain = io.BytesIO()
    Image.new("RGB", (50, 50), (255, 255, 255)).save(plain, "PNG")
    assert _from_image(plain.getvalue(), "/preview").status_code == 422
    assert _from_image(b"xx", "/preview").status_code == 400
    assert _from_image(_phone_jpeg(None), "/preview", needles=3).status_code == 422


def test_thumb_draws_stitches_wider_than_tall():
    rec = {"cells": [[0, 1], [1, 0]], "colors": ["#000000", "#ffffff"], "width": 2, "height": 2}
    png = base64.b64decode(motifs._thumb(rec).split(",", 1)[1])
    assert Image.open(io.BytesIO(png)).size == (6 * 10, 6 * 7)  # lặp 3x3, mũi 10 x 7
    big = {"cells": np.zeros((200, 100), int).tolist(), "colors": ["#000000"], "width": 100, "height": 200}
    png = base64.b64decode(motifs._thumb(big).split(",", 1)[1])
    w, h = Image.open(io.BytesIO(png)).size
    assert h == 480 and abs(w - 480 * 1000 / 1400) <= 1
