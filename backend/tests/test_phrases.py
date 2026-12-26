"""Câu nói đời thường của thợ và khách: lớp viết lại (app.ai.phrases) và kết quả cuối của bộ luật."""
import pytest
from app.ai import phrases, service


@pytest.mark.parametrize("text, said", [
    ("áo sọc tím than với trắng", "áo sọc xanh navy với trắng"),
    ("caro nâu da bò với kem", "caro nâu với kem"),
    ("áo xanh cổ vịt", "áo xanh ngọc"),
    ("sọc xanh đen trắng", "sọc xanh đen trắng"),            # ba màu, không phải "xanh đen"
    ("nền trắng chứ không phải nền đen, sọc đỏ", "nền trắng , sọc đỏ"),
    ("trái tim đỏ không viền nền trắng", "trái tim đỏ nền trắng"),
    ("trái tim đỏ có được không em", "trái tim đỏ có được không em"),  # câu hỏi, không phủ định
    ("nền đen, à nhầm nền xanh navy, sọc vàng", ", nền xanh navy, sọc vàng"),
    ("đổi nền đỏ sang đen", "nền đen"),
    ("đổi nền sang đỏ", "đổi nền sang đỏ"),
    ("bỏ chữ KNIT vô giữa ngực", "bỏ chữ KNIT vô giữa ngực"),  # "bỏ vô" là đặt vào
    ("áo cổ tim sọc đỏ", "áo cổ v sọc đỏ"),
    ("bo cổ trái tim đỏ", "bo cổ trái tim đỏ"),
    ("bo cổ 40cm x 8cm", "bo cổ 40x8 cm"),
    ("thân dài 62 rộng 48", "thân 48x62 cm"),
    ("may 12 cái áo sọc", "may 12 cái áo sọc"),               # 12 cái, không phải máy 12
    ("đen là chính, điểm sao vàng", "nền đen, điểm sao vàng"),
    ("cham bi xanh la nen trang", "cham bi xanh la nen trang"),  # "xanh lá, nền trắng", không phải "xanh là nền"
    ("hoa hong do nen trang", "hoa hong do nen trang"),        # "hồng", không phải "hông" (không)
    ("vàg, hồg, đenn, nèn đỏ", "vàng, hồng, đen, nền đỏ"),
    ("mẹ nên muốn trong nhà có bóng", "mẹ nên muốn trong nhà có bóng"),
    ('chữ "KHÔNG BỎ CUỘC" trắng', 'chữ "KHÔNG BỎ CUỘC" trắng'),
    ("chữ Hồng Cánh Sen trắng", "chữ Hồng Cánh Sen trắng"),
])
def test_prepare(text, said):
    assert phrases.prepare(text) == said


@pytest.mark.parametrize("text, off", [
    ("máy bị rớt mũi ở hàng 40 thì làm sao", True), ("cảm ơn em nhé", True), ("vải bị lỗi sọc ngang màu trắng là do đâu", True),
    ("tim giup anh file hom truoc", True), ("cho chị hỏi có làm được áo hình con gấu nâu nền kem không", False),
    ("cảm ơn em, làm áo đỏ hình con mèo nhé", False), ("bông tuyết đỏ trắng", False),
])
def test_off_topic(text, off):
    assert phrases.off_topic(text) is off


def test_off_topic_sentence_picks_nothing():
    r = service.parse("sao bo cổ cứ bị xoắn vậy em")
    assert not r.motif_found and not r.missing and not r.unknown and not r.color_names and r.piece == "polo"


@pytest.mark.parametrize("text, check", [
    ("bông tuyết và tuần lộc, nền đỏ hình trắng", lambda r: r.motif == "snow" and r.motif_found and "tuần lộc" in r.unknown),
    ("trái tim với ngôi sao, nền đen", lambda r: r.motif == "heart" and r.block_id is None and "ngôi sao" in r.unknown),
    ("sọc dọc đen trắng", lambda r: not r.motif_found and r.missing == ["sọc dọc"]),
    ("áo hình hoa hồng đỏ nền đen", lambda r: r.missing == ["hoa hồng"] and r.color_names == ["Đen", "Đỏ"]),
    ("nền kem hoa hồng nhạt", lambda r: r.motif == "flower" and r.color_names == ["Kem", "Hồng"]),
    ("đỏ đen trắng xám caro", lambda r: r.color_names == ["Đỏ", "Đen", "Trắng", "Xám"] and r.palette_id is None),
    ("áo nền navy, bi trắng, chấm bi", lambda r: r.color_names == ["Xanh navy", "Trắng"]),
    ("người tuyết trắng khăn đỏ, nền xanh dương", lambda r: r.piece is None and r.colors[0] == "#1d4e89"),
    ("tặng mẹ áo hoa nhí, nền kem", lambda r: r.color_names == ["Kem"]),
    ("alo có ai ở đó không", lambda r: not r.color_names),
    ("con voi tim nen do", lambda r: not r.motif_found and r.color_names == ["Đỏ", "Tím"]),
    ("áo bông đỏ nền trắng", lambda r: r.motif == "flower" and r.motif_found),
    ("gấu bông nâu nền kem", lambda r: not r.motif_found and r.missing == ["gấu bông"]),
    ("đồ len hình trái tim", lambda r: r.piece is None),
    ("vặn thừng màu kem", lambda r: r.colors[0] == "#efe6d2"),
])
def test_everyday_sentences(text, check):
    r = service.parse(text)
    assert check(r), r.model_dump(include={"motif", "motif_found", "block_id", "colors", "color_names", "piece", "missing", "unknown", "palette_id"})


@pytest.mark.parametrize("text, said", [
    ("chữ KNIT cao 5cm ở giữa lưng, nền đen", "KNIT"), ("chữ cái đầu tên em là T, màu vàng", "T"),
    ("dệt tên bé Minh Anh lên áo, chữ trắng nền hồng", "MINH ANH"), ("số 10 trắng sau lưng, nền đỏ", "10"),
    ("áo ghi chữ Mẹ Là Nhất, nền đỏ", "MẸ LÀ NHẤT"), ("TẾT 2027 vàng nền đỏ", "TẾT 2027"),
    ("logo công ty anh lên ngực trái, nền trắng", None), ("đừng làm chữ, chỉ sọc ngang xám trắng thôi", None),
    ("cò số 3 đứt sợi hoài", None),
])
def test_text_to_knit(text, said):
    assert service.parse(text).text == said


def test_hard_sentences_do_not_slip():
    """Bộ câu khó (scripts/eval/cau_kho.json): mọi câu không mang ``con_sai`` phải đạt, 260 câu đầu không câu nào được mang."""
    import importlib.util
    import json
    from pathlib import Path

    folder = Path(__file__).resolve().parents[2] / "scripts" / "eval"
    spec = importlib.util.spec_from_file_location("cau_kho_eval_run", folder / "cau_kho_eval_run.py")
    ev = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ev)
    from app.ai import rules
    from app.search.text import fold_words
    rows = json.loads((folder / "cau_kho.json").read_text(encoding="utf-8"))
    assert not [d["ma"] for d in rows if d["phan"] in ("sua", "giu", "moi") and "con_sai" in d]
    bad = [(d["ma"], d["cau"], b) for d in rows if "con_sai" not in d
           and (b := ev.judge(d["mong"], service.parse(d["cau"]), rules, fold_words, d["phan"] in ("sk2", "sk3", "sk4")))]
    assert not bad
