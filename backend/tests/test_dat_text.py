"""engine.dat_text and /api/dat (P4): write text into an existing .DAT drawing.

Drawings are built here (frames with Option Line blocks as in docs/ky-thuat/03 s2.3) or come
from the G0 re-saves in tests/fixtures. No customer data.
"""
import base64
import io
import json
from pathlib import Path

import numpy as np
import pytest
from app.main import app
from engine import dat_io, dat_text, pixel_font
from engine.dat_text import DatTextError, find_pieces, write_text
from fastapi.testclient import TestClient
from PIL import Image

COLLAR = Path(__file__).parent / "fixtures" / "knitpaint_dat" / "g02_3_polo_collar_12g_8bit_idx1_kp.DAT"
RGB = [((c * 37) % 256, (c * 91) % 256, (c * 53) % 256) for c in range(256)]
client = TestClient(app)


def frame(cells, x, y, bed, carrier=5):
    """Put ``bed`` at (x, y) between two Option Line blocks."""
    h, w = bed.shape
    cells[y:y + h, x:x + w] = bed
    for k in range(20):
        cells[y:y + h, x - 40 + 2 * k] = 20 - k
        cells[y:y + h, x + w + 2 * k] = k + 1
    cells[y:y + h, x - 2] = cells[y:y + h, x + w] = 6  # direction on the L1 and R1 labels
    cells[y:y + h, x + w + 5] = carrier                # R3 value
    cells[y:y + h, x - 13] = 101                       # a function code outside the bed


def bed(h=60, w=120, base=1):
    b = np.full((h, w), base)
    b[:, [0, 1, -2, -1]] = 0   # empty edge
    b[:, 2] = 13               # feeder point
    b[-4:, 3:-2] = 2           # cast-on rows, so code 2 is in the piece
    return b


def rib(h=60, w=120):
    b = bed(h, w)
    b[:-4, 3:-2] = np.where(np.arange(w - 5) % 2, 2, 1)
    return b


def drawing(*beds):
    cells = np.zeros((20 + sum(b.shape[0] + 20 for b in beds), 260), dtype=np.int64)
    y = 10
    for b in beds:
        frame(cells, 60, y, b)
        y += b.shape[0] + 20
    return dat_io.write_dat(dat_io.new_dat(cells, RGB))


def assert_only_text_changed(src_bytes, res):
    a, b = dat_io.read_dat(src_bytes), dat_io.read_dat(res.data)
    r = res.report["region"]
    changed = a.cells != b.cells
    assert changed.sum() == res.report["diff"]["changed"] > 0
    changed[r["y"]:r["y"] + r["height"], r["x"]:r["x"] + r["width"]] = False
    assert not changed.any() and res.report["diff"]["outside"] == 0
    assert (a.header, a.palette, a.compressed) == (b.header, b.palette, b.compressed)
    assert b.codes() <= a.codes()


def test_find_pieces_returns_the_needle_beds():
    img = dat_io.read_dat(drawing(bed(60), bed(40)))
    assert [(p.index, p.x, p.y, p.width, p.height, p.option_line) for p in find_pieces(img)] == [
        (1, 60, 10, 120, 60, True), (2, 60, 90, 120, 40, True)]


def test_small_framed_blocks_are_not_pieces():
    with pytest.raises(DatTextError, match="không tách được mảnh"):
        find_pieces(dat_io.read_dat(drawing(bed(10))))


def test_drawing_without_option_line_is_one_piece():
    (p,) = find_pieces(dat_io.read_dat_file(COLLAR))
    assert (p.x, p.y, p.width, p.height, p.option_line) == (0, 0, 190, 40, False)


@pytest.mark.parametrize("base, ink", [(1, 2), (2, 1)])
def test_text_on_one_plain_code(base, ink):
    b = bed(base=base)
    b[0, 3:-2] = 1
    src = drawing(b)
    res = write_text(src, "Việt")
    assert_only_text_changed(src, res)
    box = res.report["text_box"]
    mask = pixel_font.render_text("VIỆT").astype(bool)
    out = dat_io.read_dat(res.data).cells[box["y"]:box["y"] + box["height"], box["x"]:box["x"] + box["width"]]
    assert np.array_equal(out, np.where(mask, ink, base))
    assert res.report["ink_code"] == ink and res.report["background_codes"] == [base]
    assert res.report["diff"]["code_changes"] == {f"{base}->{ink}": int(mask.sum())}
    assert res.report["warnings"] == []


def test_uncompressed_source_stays_uncompressed():
    img = dat_io.read_dat(drawing(bed()))
    img.compressed = False
    src = dat_io.write_dat(img)
    res = write_text(src, "A")
    assert_only_text_changed(src, res)
    assert not res.data.startswith(dat_io.SIG)


def test_rotate180():
    res = write_text(drawing(bed()), "F", rotate180=True)
    b = res.report["text_box"]
    out = dat_io.read_dat(res.data).cells[b["y"]:b["y"] + b["height"], b["x"]:b["x"] + b["width"]]
    assert np.array_equal(out == 2, pixel_font.render_text("F").astype(bool)[::-1, ::-1])


def test_rib_background_warns_and_panel_makes_it_readable():
    src = drawing(rib())
    plain = write_text(src, "KIM")
    assert_only_text_changed(src, plain)
    assert plain.report["background_codes"] == [1, 2] and plain.report["contrast"] < 0.7
    assert any("khó đọc" in w for w in plain.report["warnings"])

    res = write_text(src, "KIM", panel=True)
    assert_only_text_changed(src, res)
    r = res.report["region"]
    out = dat_io.read_dat(res.data).cells[r["y"]:r["y"] + r["height"], r["x"]:r["x"] + r["width"]]
    mask = np.pad(pixel_font.render_text("KIM").astype(bool), dat_text.MARGIN)
    ink = res.report["ink_code"]
    assert np.array_equal(out, np.where(mask, ink, 3 - ink))
    assert any("kém co giãn" in w for w in res.report["warnings"])


def test_structure_change_needs_consent():
    src = drawing(bed(base=3))
    with pytest.raises(DatTextError, match="đổi cấu trúc mũi"):
        write_text(src, "KIM")
    res = write_text(src, "KIM", allow_structure_change=True)
    assert_only_text_changed(src, res)
    assert res.report["ink_code"] == 2
    assert any("Thợ phải kiểm" in w for w in res.report["warnings"])
    with pytest.raises(DatTextError, match="đổi cấu trúc mũi"):
        write_text(src, "KIM", ink=2)


def test_tubular_rows_are_always_refused():
    b = bed()
    b[:-4:2, 3:-2] = 51
    b[1:-4:2, 3:-2] = 52
    with pytest.raises(DatTextError):
        write_text(drawing(b), "KIM", allow_structure_change=True)
    with pytest.raises(DatTextError, match="trộn"):
        write_text(drawing(b), "KIM", x=80, y=20, allow_structure_change=True)


@pytest.mark.parametrize("code", [0, 6, 13, 80, 99, 101, 202])
def test_non_plain_stitches_are_not_overwritten(code):
    b = bed()
    b[20, 40] = code
    with pytest.raises(DatTextError, match="không ghi đè"):
        write_text(drawing(b), "KIM", x=60 + 20, y=10 + 15)
    res = write_text(drawing(b), "KIM")  # automatic placement goes around it
    r = res.report["text_box"]
    assert not (r["x"] <= 100 < r["x"] + r["width"] and r["y"] <= 30 < r["y"] + r["height"])


def test_one_code_drawing_has_no_text_code():
    src = dat_io.write_dat(dat_io.new_dat(np.ones((50, 80), dtype=np.int64), RGB))
    with pytest.raises(DatTextError, match="không có mã mũi trơn nào khác"):
        write_text(src, "KIM")


@pytest.mark.parametrize("kw, message", [
    ({"ink": 1}, "trùng mã nền"),
    ({"ink": 52}, "chưa có trong bản vẽ"),
    ({"ink": 13}, "không dùng làm chữ"),
    ({"x": 80}, "cả x và y"),
    ({"x": 170, "y": 20}, "ra ngoài vùng kim"),
    ({"x": 5, "y": 20}, "không nằm trong vùng kim"),
    ({"piece": 4}, "Không có mảnh số 4"),
    ({"stroke_x": 6, "stroke_y": 6, "spacing": 4}, "Không có vùng trơn nào đủ chỗ"),
    ({"stroke_x": 1}, "stroke_x"),
    ({"x": 63, "y": 10, "panel": True}, "Làm nền phẳng"),
])
def test_refusals(kw, message):
    with pytest.raises(DatTextError, match=message):
        write_text(drawing(bed()), "KIM", **kw)


def test_several_pieces_need_a_choice():
    src = drawing(bed(60), bed(60))
    with pytest.raises(DatTextError, match="cần chọn mảnh"):
        write_text(src, "KIM")
    by_number = write_text(src, "KIM", piece=2)
    b = by_number.report["text_box"]
    assert by_number.report["piece"]["index"] == 2 and b["y"] >= 90
    assert write_text(src, "KIM", x=b["x"], y=b["y"]).data == by_number.data


def test_warns_when_text_rows_use_several_carriers():
    cells = dat_io.read_dat(drawing(bed())).cells.astype(np.int64)
    cells[10:40, 60 + 120 + 5] = 7
    res = write_text(dat_io.write_dat(dat_io.new_dat(cells, RGB)), "KIM")
    assert any("R3" in w for w in res.report["warnings"])


def test_previews_differ_only_inside_the_text_region():
    res = write_text(drawing(bed()), "KIM")
    a, b = (np.asarray(Image.open(io.BytesIO(p)).convert("RGB")).astype(int) for p in (res.before_png, res.after_png))
    ys, xs = np.nonzero((a != b).any(axis=2))
    scale, t, p = 8, res.report["text_box"], res.report["piece"]
    assert a.shape == b.shape == (20 + p["height"] * scale + 1, 44 + p["width"] * scale + 1, 3)
    assert xs.min() == 44 + (t["x"] - p["x"]) * scale
    assert ys.min() == 20 + (t["y"] - p["y"]) * scale
    assert xs.max() == 44 + (t["x"] - p["x"] + t["width"]) * scale - 1


def test_rle_size_is_checked_before_expanding(monkeypatch):
    monkeypatch.setattr(dat_io, "MAX_CELLS", 100)
    with pytest.raises(dat_io.DatFormatError, match="too large"):
        dat_io.read_dat(drawing(bed()))


def test_cli(tmp_path, capsys):
    src = tmp_path / "CO.DAT"
    src.write_bytes(drawing(bed()))
    assert dat_text.main([str(src), "--list"]) == 0
    assert "120 × 60" in capsys.readouterr().out
    assert dat_text.main([str(src), "KIM", "-o", str(tmp_path / "out")]) == 0
    assert sorted(p.name for p in (tmp_path / "out").iterdir()) == [
        "CO-KNITAI-bao-cao.json", "CO-KNITAI-sau.png", "CO-KNITAI-truoc.png", "CO-KNITAI.DAT"]
    rep = json.loads((tmp_path / "out" / "CO-KNITAI-bao-cao.json").read_text(encoding="utf-8"))
    assert rep["status"] == dat_io.STATUS_LABEL and rep["diff"]["outside"] == 0
    assert dat_text.main([str(src), "KIM", "-o", str(tmp_path / "out"), "--ink", "1"]) == 2
    assert "trùng mã nền" in capsys.readouterr().err


def test_api_inspect_and_text():
    src = drawing(bed(60), rib(60))
    up = {"file": ("Cổ áo.DAT", src, "application/octet-stream")}
    r = client.post("/api/dat/inspect", files=up)
    assert r.status_code == 200
    assert [p["index"] for p in r.json()["pieces"]] == [1, 2]
    r = client.post("/api/dat/text", files=up, data={"text": "KIM", "piece": 2, "panel": True})
    assert r.status_code == 200
    body = r.json()
    direct = write_text(src, "KIM", piece=2, panel=True)
    # the file for the machine holds only the piece with the text (David 22/12: one piece per file)
    out, whole = dat_io.read_dat(base64.b64decode(body["dat_base64"])), dat_io.read_dat(direct.data)
    (only,), piece = find_pieces(out), find_pieces(whole)[1]
    assert np.array_equal(only.bed(out.cells), piece.bed(whole.cells)) and body["pieces_left_out"] == 1
    check = body["report"].pop("check")  # P5 of the returned file against its source piece
    assert body["report"] == direct.report
    assert check["ok"] and check["file"] == body["filename"] and check["source"] == "Cổ áo.DAT"
    assert "option_line" not in check["not_run"]
    assert body["filename"] == "Co_ao-M02-PHU-KNITAI.DAT"
    assert body["before_png"].startswith("data:image/png;base64,")


@pytest.mark.parametrize("content, data, status", [
    (b"", {"text": "A"}, 400),
    (b"not a drawing", {"text": "A"}, 422),
    (b"\x00" * 40, {"text": "A"}, 422),
    (None, {"text": "KIM", "ink": 1}, 422),
    (None, {"text": "€"}, 422),
    (None, {"text": "A", "stroke_x": 1}, 422),
])
def test_api_errors(content, data, status):
    content = drawing(bed()) if content is None else content
    r = client.post("/api/dat/text", files={"file": ("a.DAT", content)}, data=data)
    assert r.status_code == status


def test_api_rejects_large_upload(monkeypatch):
    monkeypatch.setattr("app.api.dat.MAX_DAT_BYTES", 10)
    assert client.post("/api/dat/inspect", files={"file": ("a.DAT", b"x" * 11)}).status_code == 413


# --- AG-069..074 ---

def _post(content, **data):
    return client.post("/api/dat/text", files={"file": ("a.DAT", content)}, data=data)


def test_api_accepts_nfd_text_within_limit():  # AG-069
    import unicodedata
    nfd = unicodedata.normalize("NFD", "Ầ" * 14)
    assert len(nfd) == 42
    r = _post(drawing(bed(h=80, w=160)), text=nfd, stroke_x=2, spacing=0)
    assert r.status_code == 200
    assert _post(drawing(bed()), text="A" * 41).json()["detail"] == "Chữ tối đa 40 ký tự"


@pytest.mark.parametrize("data, fragment", [
    ({"text": ""}, "Cần nhập chữ"),
    ({"text": "A" * 41}, "tối đa 40"),
    ({"text": "A", "stroke_x": 1}, "stroke_x"),
    ({"text": "A", "stroke_y": 7}, "stroke_y"),
    ({"text": "A", "spacing": 5}, "Khoảng cách"),
    ({"text": "A", "spacing": -1}, "Khoảng cách"),
    ({"text": "A", "piece": 0}, "Không có mảnh"),
    ({"text": "A", "piece": -1}, "Không có mảnh"),
    ({"text": "A", "x": -1, "y": 20}, "không nằm trong"),
    ({"text": "A", "piece": 1, "x": -1, "y": 20}, "ra ngoài"),
    ({"text": "A", "ink": 256}, "không dùng làm chữ"),
    ({"text": "A", "ink": -1}, "không dùng làm chữ"),
    ({"text": "A", "ink": "abc"}, "Tham số không hợp lệ"),
])
def test_api_detail_is_vietnamese_string(data, fragment):  # AG-070
    r = _post(drawing(bed()), **data)
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], str) and fragment in r.json()["detail"]


def test_api_missing_text_is_vietnamese_string():  # AG-070
    r = client.post("/api/dat/text", files={"file": ("a.DAT", drawing(bed()))})
    assert r.status_code == 422 and isinstance(r.json()["detail"], str)


def test_ink_ignores_option_line_labels():  # AG-071
    b = np.full((60, 120), 1)
    b[:, [0, 1, -2, -1]] = 0
    src = drawing(b)  # Option Line labels hold 2..20, the bed holds only 0 and 1
    with pytest.raises(DatTextError, match="không có mã mũi trơn nào khác"):
        write_text(src, "A")
    with pytest.raises(DatTextError, match="chưa có trong bản vẽ gốc"):
        write_text(src, "A", ink=3, allow_structure_change=True)


def test_text_edge_spaces_are_trimmed():  # AG-073
    a = write_text(drawing(bed()), "  KIM  ").report
    b = write_text(drawing(bed()), "KIM").report
    assert a["text_box"]["width"] == b["text_box"]["width"]
    inner = pixel_font.render_text("A B", 2, 2, 1)
    assert inner.shape == pixel_font.render_text("  A B ", 2, 2, 1).shape
    with pytest.raises(DatTextError, match="Cần nhập chữ"):
        write_text(drawing(bed()), "   ")


def test_panel_near_edge_reports_margin():  # AG-074
    b = np.where(np.arange(120) % 2, 2, 1) * np.ones((60, 1), dtype=int)
    src = drawing(b)
    with pytest.raises(DatTextError, match="cách mép mảnh"):
        write_text(src, "A", piece=1, x=60, y=10, panel=True)
    assert write_text(src, "A", piece=1, x=62, y=12, panel=True).report["panel"]


def test_unreadable_dat_message_is_vietnamese_only():  # AG-070
    for content in (b"not a drawing", drawing(bed())[:60]):
        for url, kw in (("/api/dat/text", {"data": {"text": "A"}}), ("/api/dat/inspect", {})):
            r = client.post(url, files={"file": ("a.DAT", content)}, **kw)
            assert r.status_code == 422 and r.json()["detail"] == dat_text.UNREADABLE_MESSAGE
    with pytest.raises(DatTextError, match="hỏng hoặc không phải"):
        write_text(b"junk", "A")


def test_letters_that_change_no_cell_are_refused():
    b = bed()
    mask = pixel_font.render_text("AB").astype(bool)
    b[10:10 + mask.shape[0], 20:20 + mask.shape[1]] = np.where(mask, 1, 2)
    with pytest.raises(DatTextError, match="mọi ô của nét chữ"):
        write_text(drawing(b), "AB", x=80, y=20, ink=1)


@pytest.mark.parametrize("column, message", [(1, "số lặp"), (3, "số lặp"), (9, "hủy dệt")])
def test_warns_when_text_rows_repeat_or_are_not_knitted(column, message):
    img = dat_io.read_dat(drawing(bed()))
    img.cells[30:35, 180 + column] = 1  # value of R1, R2, R5 on 5 of the text rows
    res = write_text(dat_io.write_dat(img), "A", x=100, y=25)
    assert any(message in w for w in res.report["warnings"])


def test_warns_when_a_chosen_place_touches_the_piece_edge():
    src = drawing(bed())
    assert any("mép mảnh" in w for w in write_text(src, "A", x=63, y=10).report["warnings"])
    assert not write_text(src, "A", x=100, y=25).report["warnings"]
