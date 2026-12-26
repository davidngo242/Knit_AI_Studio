"""Bộ não tự vẽ họa tiết khi kho chưa có (engine.motif_draw, app.ai.draw, /api/motifs/draw)."""

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.ai import draw, providers, rules, service
from app.library import motifs
from app.main import app
from engine import motif_blocks as mb
from engine import motif_draw as md
from engine import motif_icons
from engine import motif_shapes as ms

client = TestClient(app)


@pytest.fixture(autouse=True)
def _rules_only(tmp_path, monkeypatch):
    monkeypatch.setenv("KNITAI_AI_CONFIG_PATH", str(tmp_path / "ai.json"))
    monkeypatch.delenv("KNITAI_AI_PROVIDER", raising=False)
    monkeypatch.setenv("KNITAI_EMBED", "ngram")
    monkeypatch.setenv("KNITAI_RERANK", "lexical")
    motifs._index_cache = None


# ---------------- engine.motif_draw ----------------

@pytest.mark.parametrize("gauge", ["7G", "12G"])
@pytest.mark.parametrize("n_colors", [2, 3])
def test_every_pictogram_repairs_to_pass_checks(gauge, n_colors):
    lim = mb.float_limit(gauge)
    for p in md.PICTOGRAMS:
        d = md.repair(p.grid(gauge), gauge, n_colors)
        a = np.asarray(d.cells)
        assert d.checks["ok"], (p.id, d.checks)
        assert mb.float_report(a, lim).ok, p.id
        assert a.shape[1] <= md.size_of(gauge)["max"] + 2 * md.MARGIN[1], p.id
        assert a.shape[0] <= md.max_rows(gauge) + 2 * md.MARGIN[0], p.id
        assert np.array_equal(np.asarray(md.ms.tie_even(a, lim)[0]), a), p.id  # đạt rồi thì không thêm chấm
        assert max(len(np.unique(r)) for r in a) <= md.max_colors_per_row(gauge)
        if n_colors == 2:
            assert a.max() <= 1


def test_pictograms_cover_common_subjects():
    assert len(md.PICTOGRAMS) >= 33
    for word in ["con rùa", "con rua", "turtle", "tuần lộc", "quả táo", "con mèo đen", "butterfly", "khủng long", "cá voi"]:
        assert md.find_pictogram(word) is not None, word
    assert md.find_pictogram("con rùa").id == "rua"
    assert md.find_pictogram("lạc đà") is None
    assert md.find_pictogram("ô vuông") is None  # "ô" một chữ không khớp cái ô (dễ nhầm caro)


@pytest.mark.parametrize("word,pid", [("con rồng", "rong"), ("rồng", "rong"), ("con rong", "rong"), ("đại bàng", "daibang"), ("con ong", "ong"), ("con tôm", "tom"), ("dragon", "rong")])
def test_new_animals_are_drawn_offline(word, pid):
    assert md.find_pictogram(word).id == pid
    for gauge in ("7G", "12G"):
        r = draw.draw(word, gauge=gauge, use_model=False, large=True)
        assert r["via"] == "dung_san" and r["ok"] and not r["notes"], (word, gauge, r)


@pytest.mark.parametrize("word", ["con rồng", "con ong", "con tôm"])
def test_fine_animals_are_not_offered_on_the_small_7g_size(word):
    r = draw.draw(word, gauge="7G", use_model=False)
    assert r["via"] is None and "12G" in r["message"]
    assert draw.draw(word, gauge="12G", use_model=False)["via"] == "dung_san"


def test_peacock_is_not_built_in():
    assert md.find_pictogram("con công") is None


@pytest.mark.parametrize("phrase", ["áo rộng", "ông già noel", "đường cong"])
def test_short_animal_names_need_their_accents(phrase):
    assert md.find_pictogram(phrase) is None


def test_tie_down_breaks_long_floats_on_wrapped_row():
    row = np.array([[1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1]])  # nền trôi 0, sợi 1 trôi 11 (và qua mối nối)
    out, n = md.tie_down(row, 4)
    assert n > 0
    assert mb.float_report(out, 4).ok
    assert out[0, 0] == 1 and out[0, 12] == 1  # mũi cũ giữ nguyên


def test_clean_specks_drops_lone_yarn_but_keeps_holes():
    a = np.zeros((7, 7), dtype=np.int16)
    a[1:5, 1:5] = 1
    a[2, 2] = 0       # mắt: lỗ nền trong thân, giữ
    a[6, 6] = 1       # mũi lẻ giữa nền, bỏ
    out, n = md.clean_specks(a)
    assert n == 1 and out[6, 6] == 0 and out[2, 2] == 0 and out[1, 1] == 1


def test_fit_keeps_fabric_ratio():
    big = np.ones((60, 30), dtype=np.int16)
    small, note = md.fit(big, "12G")
    assert small.shape[0] <= md.max_rows("12G") and small.shape[1] <= 24 and note
    ok = np.ones((34, 24), dtype=np.int16)
    assert md.fit(ok, "12G")[1] is None


# ---------------- engine.motif_shapes ----------------

def test_rasterize_circle_is_round_on_fabric():
    g = ms.rasterize([["e", 50, 50, 40, 40]], False, "12G", 24)
    assert g.shape[1] == 24
    assert g.shape[0] / g.shape[1] == pytest.approx(ms.aspect("12G"), abs=0.05)


def test_cut_and_symmetry():
    g = ms.rasterize([["e", 50, 50, 40, 40], ["-e", 30, 40, 1, 1]], True, "12G", 24)
    assert (g == g[:, ::-1]).all()
    assert (g[5:20, 4:10] == 0).any()  # mắt nhỏ hơn một mũi vẫn còn một mũi


@pytest.mark.parametrize("bad", [[], "abc", [["x", 1]], [["e", 1, 2]], [["e", "a", 1, 1, 1]], [["p", [1, 2, 3]]],
                                 [["e", 1e9, 1, 1, 1]], [["e", float("nan"), 1, 1, 1]], [["-e", 50, 50, 9, 9]],
                                 [["e", 1, 1, 1, 1]] * 61, [["e", 50, 50, 0.1, 0.1]]])
def test_rasterize_rejects_bad_shapes(bad):
    with pytest.raises(ValueError):
        ms.rasterize(bad, False, "12G", 24)


def test_tie_even_limits_every_float_and_avoids_outline():
    g = md.add_margin(ms.rasterize([["e", 50, 50, 40, 40]], False, "12G", 24))
    out, n = ms.tie_even(g, 6)
    assert n and mb.float_report(out, 6).ok
    dots = [(y, x) for y, x in zip(*np.nonzero(out != g)) if g[y, x] == 0]
    near = [d for d in dots if g[max(0, d[0] - 1):d[0] + 2, max(0, d[1] - 1):d[1] + 2].any()]
    assert len(near) <= len(dots) * 0.15


# ---------------- app.ai.draw ----------------

def test_subject_of_strips_cues_and_colors():
    assert draw.subject_of("hình con rùa xanh lá") == ("con rùa", "rùa")
    assert draw.subject_of("họa tiết quả táo") == ("quả táo", "quả táo")
    assert draw.is_protected("con Pikachu vàng") and not draw.is_protected("con rùa")


def test_draw_offline_uses_pictogram_with_unverified_label():
    r = draw.draw("con rùa")
    assert r["via"] == "dung_san" and r["subject"] == "con rùa"
    assert r["label"] == "external_unverified" and r["ok"]
    b = r["block"]
    assert b["checks"]["ok"] and b["float"]["ok"] and b["thumb"].startswith("data:image/png")
    assert "rùa" in r["aliases"]


def test_draw_unknown_offline_asks_for_model_or_image():
    r = draw.draw("con tê giác")
    assert r["via"] is None and r["block"] is None
    assert "Ollama" in r["message"]


def test_common_words_are_not_dropped_as_filler():
    assert draw.draw("con voi")["via"] == "dung_san"
    assert draw.draw("cái ô")["via"] == "dung_san"


def test_draw_refuses_protected_characters():
    r = draw.draw("chuột Mickey")
    assert r["via"] is None and r.get("refused")


def _fake_model(monkeypatch, answer):
    calls = []
    monkeypatch.setattr(draw, "_model_provider", lambda: "ollama")

    def fake(pid, system, user, schema):
        calls.append(user)
        if isinstance(answer, Exception):
            raise answer
        return answer
    monkeypatch.setattr(providers, "call_json", fake)
    return calls


CAMEL = [["c", [20, 45, 40, 30, 60, 45, 80, 40, 85, 65, 20, 65]], ["l", 8, [30, 60, 30, 95]], ["l", 8, [75, 60, 75, 95]],
         ["s", 9, [22, 55, 10, 45, 12, 20]], ["e", 9, 16, 8, 5]]


def test_draw_with_model_repairs_its_grid(monkeypatch):
    calls = _fake_model(monkeypatch, {"refuse": False, "name_vi": "lạc đà", "name_en": "camel", "shapes": CAMEL})
    r = draw.draw("con tê giác", gauge="12G")
    assert calls == ["Vẽ: con tê giác"]
    assert r["via"] == "model" and r["provider"] == "ollama" and r["ok"]
    assert "camel" in r["aliases"]
    assert any("mũi đỡ sợi" in f for f in r["block"]["fixes"])


def test_pictogram_first_unless_model_preferred(monkeypatch):
    calls = _fake_model(monkeypatch, {"refuse": False, "name_vi": "rùa", "shapes": CAMEL})
    assert draw.draw("con rùa")["via"] == "dung_san" and calls == []
    assert draw.draw("con rùa", prefer_model=True)["via"] == "model" and calls


def test_draw_model_bad_output_falls_back_to_pictogram(monkeypatch):
    _fake_model(monkeypatch, {"refuse": False, "shapes": [["xyz", 1]]})
    r = draw.draw("con rùa", prefer_model=True)
    assert r["via"] == "dung_san" and r["notes"]
    _fake_model(monkeypatch, providers.ProviderError("Hết thời gian chờ phản hồi"))
    r = draw.draw("con mèo", prefer_model=True)
    assert r["via"] == "dung_san" and "Hết thời gian" in r["notes"][0]


def test_draw_model_refusal_is_reported(monkeypatch):
    _fake_model(monkeypatch, {"refuse": True, "reason": "nhân vật có bản quyền", "shapes": []})
    r = draw.draw("con tê giác")
    assert r["via"] is None and r["refused"]


def test_approve_puts_drawing_in_library_and_next_search_finds_it():
    r = draw.draw("con rùa")
    rec = draw.save(r["subject"], r["block"]["cells"], aliases=r["aliases"], colors=r["block"]["colors"],
                    via=r["via"])
    assert motifs.get(rec["id"])["cells"] == r["block"]["cells"]  # lưu đúng lưới thợ vừa xem
    assert rec["label"] == "synthetic_draft" and rec["status"] == "named" and rec["source"]["kind"] == "draw"
    motifs._index_cache = None
    again = draw.draw("hình con rùa")
    assert again["via"] == "kho" and again["block_id"] == rec["id"]
    # câu gõ tự do ở bước Mô tả hoa văn chọn luôn khối vừa duyệt
    intent = service.parse("áo len 12G con rùa nền kem")
    assert intent.block_id == rec["id"] and not intent.missing


def test_save_rejects_protected_and_bad_grids():
    with pytest.raises(ValueError):
        draw.save("pikachu", [[0, 1], [1, 0]])
    with pytest.raises(ValueError):
        draw.save("rùa", [[0, 5], [1, 0]])
    with pytest.raises(ValueError):
        draw.save("rùa", [[0, 0], [0, 0]])


# ---------------- API ----------------

def test_api_draw_and_save_round_trip():
    r = client.post("/api/motifs/draw", json={"text": "con thỏ", "gauge": "7G", "colors": ["#ffffff", "#b3362f"]})
    assert r.status_code == 200
    d = r.json()
    assert d["via"] == "dung_san" and d["block"]["colors"][:2] == ["#ffffff", "#b3362f"]
    s = client.post("/api/motifs/draw/save", json={"name": d["subject"], "aliases": d["aliases"],
                                                   "cells": d["block"]["cells"], "colors": d["block"]["colors"],
                                                   "gauge": "7G", "via": d["via"]})
    assert s.status_code == 200 and s.json()["label"] == "synthetic_draft"
    motifs._index_cache = None
    found = client.get("/api/motifs/search", params={"q": "con thỏ"}).json()["items"]
    assert found and found[0]["id"] == s.json()["id"]
    bad = client.post("/api/motifs/draw/save", json={"name": "logo nike", "cells": [[0, 1]]})
    assert bad.status_code == 422


def test_rules_color_words_still_cover_draw_stripping():
    assert any(w == "xanh lá" for w, _, _ in rules.COLOR_WORDS)


def test_partial_pictogram_match_is_flagged_and_not_aliased():
    r = draw.draw("con cá ngựa")
    assert r["via"] == "dung_san" and any("dùng tạm" in n for n in r["notes"])
    assert "cá" not in r["aliases"] and "fish" not in r["aliases"]


def test_dash_page_copy_of_pictograms_is_in_sync():
    """brain-draw.js (tab Bộ não AI) giữ bản sao hình dựng sẵn: lệch thì chạy gen_brain_draw.py."""
    import subprocess
    import sys
    from pathlib import Path
    script = Path(__file__).resolve().parents[2] / "scripts" / "dash" / "page" / "gen_brain_draw.py"
    r = subprocess.run([sys.executable, str(script), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_icon_library_draws_every_icon_offline():
    """289 hình kho biểu tượng: tra bằng tên ra đúng hình, không model, qua bộ kiểm ở cỡ kim có lưới."""
    icons = motif_icons.all_icons()
    assert len(icons) >= 289
    for icon in icons:
        coarse = icon.grid("7G")
        if coarse is not None:
            assert md.repair(coarse, "7G").checks["ok"], icon.name
        r = draw.draw(icon.name, gauge="12G", use_model=False)
        # "cây thông noel" ra khối "cây thông" đã có trong kho: kho thắng
        assert r["via"] == "kho" or (r["via"] == "bieu_tuong" and r["ok"]), (icon.name, r["via"], r["message"])


def test_icon_names_keep_colour_words_and_gauge_limit():
    r = draw.draw("con hồng hạc", use_model=False)
    assert r["via"] == "bieu_tuong" and r["subject"] == "con hồng hạc"
    r = draw.draw("con vẹt", gauge="7G", use_model=False)
    assert r["via"] is None and "12G" in r["message"]


@pytest.mark.parametrize("text,name,colors", [
    ("khăn 12G con hồng hạc trắng nền xanh navy", "hồng hạc", ["Xanh navy", "Trắng"]),
    ("áo len hình quả cam", "quả cam", []),
    ("áo len hình hoa hướng dương vàng", "hoa hướng dương", ["Vàng"]),
])
def test_parse_keeps_the_whole_icon_name(text, name, colors):
    out = service.parse(text, provider="rules")
    assert out.missing == [name] and not out.motif_found and out.color_names == colors


def test_parse_leaves_other_motifs_alone():
    assert service.parse("áo 12G bông tuyết", provider="rules").motif == "snow"
    assert not service.parse('chữ "con ếch" nền trắng', provider="rules").missing


def test_approved_icon_is_picked_next_time_without_colouring_it():
    r = draw.draw("hồng hạc", use_model=False)
    rec = draw.save(r["subject"], r["block"]["cells"], aliases=r["aliases"], via=r["via"])
    motifs._index_cache = None
    out = service.parse("khăn hình con hồng hạc trắng nền xanh navy", provider="rules")
    assert out.block_id == rec["id"] and not out.missing and out.color_names == ["Xanh navy", "Trắng"]


def test_thumb_softens_lone_tie_stitches_only():
    from app.library import motifs

    cells = np.zeros((5, 5), dtype=np.int16)
    cells[2, 2] = 1          # mũi đỡ đứng riêng
    cells[:, 4] = 1          # nét dọc thật
    colors = ["#ffffff", "#000000"]
    out = motifs._soften(cells, colors)
    assert out[2, 2] == 2 and colors[2] == "#b2b2b2"
    assert (out[:, 4] == 1).all() and cells[2, 2] == 1
