"""engine.dat_check (P5): checks on a .DAT drawing before the machine. No customer data."""
import json
import zipfile
from pathlib import Path

import numpy as np
import pytest
from app.main import app
from engine import dat_check, dat_io, passes
from engine.dat_check import (
    ERROR,
    INFO,
    WARNING,
    Limits,
    check_bytes,
    load_limits,
)
from engine.dat_text import Piece, write_text
from fastapi.testclient import TestClient

from tests.test_dat_text import bed, drawing, rib

FIXTURES = Path(__file__).parent / "fixtures" / "knitpaint_dat"
LIMITS = Limits("12G", 576, 6)
client = TestClient(app)


def edit(data: bytes, where, value) -> bytes:
    img = dat_io.read_dat(data)
    img.cells[where] = value
    return dat_io.write_dat(img)


def found(rep, level, check):
    return [f for f in rep.findings if (f.level, f.check) == (level, check)]


def test_limits_come_from_the_machine_presets():
    assert load_limits("12G") == Limits("12G", 576, 6, 8, max_float_hard=7, max_colors=3, max_colors_hard=4)
    assert load_limits("7G").bed_needles == 336
    with pytest.raises(ValueError, match="14G"):
        load_limits("14G")


def test_clean_drawing_has_no_red_or_yellow():
    rep = check_bytes(drawing(bed(), rib()), LIMITS)
    assert rep.ok and {f.check for f in rep.findings} <= {"baseline"} and len(rep.pieces) == 2
    assert rep.not_run == {"option_line": "không có file gốc để so"}


# The frame of tests.test_dat_text: bed at x 60..179, y 10..69, R1 label at x 180, R3 value at x 185.

def test_too_many_carrier_combinations_is_a_warning():
    def carriers(n):
        return edit(drawing(bed()), (slice(10, 10 + n), 185), np.arange(1, n + 1))

    assert not found(check_bytes(carriers(8), LIMITS), WARNING, "max_carrier")
    rep = check_bytes(carriers(9), LIMITS)
    assert rep.ok and len(found(rep, WARNING, "max_carrier")) == 1


def test_r3_value_above_max_carrier_is_only_info():
    rep = check_bytes(edit(drawing(bed()), (slice(10, 70), 185), 9), LIMITS)
    assert rep.ok and rep.count(WARNING) == 0 and len(found(rep, INFO, "max_carrier")) == 1


def test_piece_wider_than_the_bed_is_red():
    data = drawing(bed())  # 120 needles, 2 empty on each side: 116 used
    assert check_bytes(data, Limits("12G", 116, 6)).ok
    rep = check_bytes(data, Limits("12G", 115, 6))
    assert not rep.ok and "116 kim" in found(rep, ERROR, "bed_width")[0].message


@pytest.mark.parametrize("code, level", [(99, None), (100, ERROR), (199, ERROR), (200, WARNING), (222, WARNING)])
def test_special_codes_on_the_bed(code, level):
    rep = check_bytes(edit(drawing(bed()), (20, 100), code), LIMITS)
    assert [f.level for f in rep.findings if f.check == "codes"] == ([level] if level else [])
    assert rep.ok == (level != ERROR)


def test_jacquard_colours_sent_from_paint_are_red():
    data = (FIXTURES / "g02_2_jacquard_7g_8bit_idx1_jac_kp.DAT").read_bytes()  # codes 101-104, needs Dev.
    assert found(check_bytes(data, LIMITS), ERROR, "codes")


@pytest.mark.parametrize("path", [p for p in sorted(FIXTURES.rglob("*.DAT")) if "_jac_" not in p.name],
                         ids=lambda p: p.stem)
def test_g0_drawings_have_no_red(path):
    data = path.read_bytes()
    rep = check_bytes(data, LIMITS, data)
    assert rep.ok and set(rep.not_run) == {"max_carrier"}  # no Option Line in these files


def test_text_written_by_knitai_passes_against_its_source():
    src = drawing(rib())
    rep = check_bytes(write_text(src, "AB", panel=True).data, LIMITS, src)
    assert rep.ok and rep.count(WARNING) == 0 and not rep.not_run
    assert [f.level for f in rep.findings] == [INFO]  # cells changed on the bed


@pytest.mark.parametrize("x, column", [(185, "R3"), (191, "R6"), (180, "R1"), (59, "L1"), (21, "L20")])
def test_changed_option_line_is_red_and_names_the_column(x, column):
    src = drawing(bed())
    rep = check_bytes(edit(src, (30, x), 77), LIMITS, src)
    assert any(f"cột {column} " in f.message for f in found(rep, ERROR, "option_line"))


def test_broken_label_column_is_red():
    src = drawing(bed(), bed())
    # R5 label of the whole first piece: that piece is no longer found in the new file
    rep = check_bytes(edit(src, (slice(10, 70), 188), 0), LIMITS, src)
    text = " ".join(f.message for f in found(rep, ERROR, "option_line"))
    assert "1 mảnh, file gốc 2 mảnh" in text and "cột R5 " in text


def test_change_outside_the_pieces_palette_header_and_size_are_red():
    src = drawing(bed())

    def message(data):
        return found(check_bytes(data, LIMITS, src), ERROR, "option_line")[0].message

    assert "ngoài vùng kim" in message(edit(src, (2, 2), 1))
    img = dat_io.read_dat(src)
    img.palette = bytes([img.palette[0] ^ 1]) + img.palette[1:]
    assert "Bảng màu" in message(dat_io.write_dat(img))
    img = dat_io.read_dat(src)
    img.header = img.header[:-1] + b"\x01"
    assert "Header" in message(dat_io.write_dat(img))
    assert "Khổ bản vẽ" in message(drawing(bed(), bed()))


@pytest.mark.parametrize("gap, check", [(7, None), (13, None), (14, "gap"), (29, "gap"), (30, "k11"), (81, "k11")])
def test_gap_between_knitted_needles_is_only_a_warning(gap, check):
    rep = check_bytes(edit(drawing(bed()), (30, slice(70, 70 + gap)), 0), LIMITS)
    assert rep.ok and [f.check for f in rep.findings if f.check != "baseline"] == ([check] if check else [])
    if check:
        assert rep.findings[0].level == WARNING and f"{gap} kim, ở x=70, y=30" in rep.findings[0].message


def spots(row, max_float=6):
    lim = Limits("12G", 576, max_float)
    row = np.array(row)
    img = dat_io.DatImage(cells=row.astype(np.uint8), header=b"", palette=b"")
    return passes.measure(passes.courses(passes.from_drawing(img, Piece(0, 0, 0, row.shape[1], row.shape[0], False))),
                          lim.max_float, 7, 30)


def test_gaps_need_knitting_on_both_sides():
    row = [[0] * 10 + [1] + [16] * 8 + [2] + [0] * 9 + [80] + [0] * 9 + [1] + [0] * 10]
    assert [(s.rule, s.y, s.x, s.length) for s in spots(row)] == [("gap", 0, 11, 8)]
    assert spots([[1, 1, 1], [1, 1, 1]]) == []  # never across rows


def test_unreadable_file_and_unframed_piece_are_red_not_silent():
    for data in (b"not a drawing", drawing(bed(10))):
        rep = check_bytes(data, LIMITS)
        assert not rep.ok and set(rep.not_run) == set(dat_check.CHECKS)


def test_cli(tmp_path, capsys):
    src = drawing(bed())
    (tmp_path / "goc.DAT").write_bytes(src)
    (tmp_path / "hong.DAT").write_bytes(edit(src, (30, 185), 7))
    out = tmp_path / "bao-cao.json"
    goc, hong = str(tmp_path / "goc.DAT"), str(tmp_path / "hong.DAT")
    assert dat_check.main([goc, "--json", str(out)]) == 0
    assert json.loads(out.read_text(encoding="utf-8"))[0]["ok"] is True
    assert dat_check.main([hong, "--source", goc]) == 1
    assert "[ĐỎ] option_line mảnh 1" in capsys.readouterr().out
    assert dat_check.main([str(tmp_path), "--gauge", "14G"]) == 2
    with pytest.raises(SystemExit):
        dat_check.main([str(tmp_path), "--source", goc])


@pytest.mark.parametrize("damage", [
    [(slice(30, 34), 20)],                       # label L20 of 4 rows
    [(slice(30, 34), 20), (slice(30, 34), 182)],  # and R2: both sides of the same rows
])
def test_rows_with_a_damaged_option_line_are_red_not_silent(damage):
    data = edit(drawing(bed()), (31, 100), 150)  # a control code on the needle bed of a damaged row
    for where in damage:
        data = edit(data, where, 0)
    rep = check_bytes(data, LIMITS)
    assert len(rep.pieces) == 2 and "4 hàng" in found(rep, ERROR, "option_line")[0].message


def test_piece_without_its_right_block_is_red_not_silent():
    rep = check_bytes(edit(drawing(bed(), bed()), (slice(90, 150), 182), 0), LIMITS)
    assert len(rep.pieces) == 1 and "60 hàng" in found(rep, ERROR, "option_line")[0].message


def test_block_too_narrow_to_be_a_piece_is_reported():
    rep = check_bytes(drawing(bed(), bed(60, 20)), LIMITS)
    assert rep.ok and "20 kim, 60 hàng" in found(rep, WARNING, "option_line")[0].message
    rep = check_bytes(drawing(bed(), bed(10, 20)), LIMITS)
    assert not [f for f in rep.findings if f.check != "baseline"]  # package base pattern


@pytest.mark.parametrize("code", [20, 30, 41, 42, 88, 91, 95])
def test_knit_and_transfer_or_tuck_codes_also_hold_a_float(code):
    assert [(s.x, s.length) for s in spots([[code] + [0] * 8 + [1]])] == [(1, 8)]


# --------------------------------------------------------------------------- POST /api/dat/check

def post_check(data, source=None, **form):
    files = {"file": ("Cổ.DAT", data, "application/octet-stream")}
    if source is not None:
        files["source"] = ("goc.DAT", source, "application/octet-stream")
    return client.post("/api/dat/check", files=files, data=form)


def test_api_check_clean_file_without_source():
    r = post_check(drawing(bed()))
    assert r.status_code == 200
    body = r.json()
    assert body == check_bytes(drawing(bed()), load_limits("12G"), name="Cổ.DAT").to_dict()
    assert body["ok"] and body["errors"] == 0 and "option_line" in body["not_run"]


def test_api_check_control_code_on_the_bed_is_red():
    b = bed()
    b[10, 10] = 120
    body = post_check(drawing(b), source=drawing(bed())).json()
    assert not body["ok"] and body["source"] == "goc.DAT" and "option_line" not in body["not_run"]
    assert {(f["level"], f["check"]) for f in body["findings"]} >= {("error", "codes")}


def test_api_check_yellow_does_not_fail_and_gauge_changes_limits():
    data = edit(drawing(bed()), (slice(10, 19), 185), np.arange(1, 10))  # 9 carrier combinations
    body = post_check(data, gauge="7G").json()
    assert body["ok"] and body["warnings"] == 1 and body["limits"]["gauge"] == "7G"


@pytest.mark.parametrize("data, source, status", [
    (b"", None, 400),
    (b"not a drawing", None, 422),
    (None, b"not a drawing", 422),
])
def test_api_check_bad_uploads(data, source, status):
    r = post_check(drawing(bed()) if data is None else data, source=source)
    assert r.status_code == status and isinstance(r.json()["detail"], str)


# --------------------------------------------------------------------------- one rule set (spec A5 23/12)

def test_what_a_knitted_drawing_already_has_is_info_and_new_parts_are_yellow():
    src = edit(drawing(bed()), (30, slice(70, 90)), 0)
    assert check_bytes(src, LIMITS).count(WARNING) == 1
    assert check_bytes(src, LIMITS, knitted=True).count(WARNING) == 0
    rep = check_bytes(edit(src, (40, slice(70, 90)), 0), LIMITS, src, knitted=True)
    assert [(f.level, "y=40" in f.message) for f in rep.findings if f.check == "gap"] == [(WARNING, True), (INFO, False)]


def test_one_piece_cut_out_of_a_knitted_drawing_is_compared_with_its_own_piece():
    """Text and stitch edits give a file with one piece only (PR 252), so places are not those of the source."""
    second = bed()
    second[20, 20:40] = 0
    whole = dat_io.read_dat(drawing(rib(), second))
    alone = dat_io.read_dat(drawing(second))
    assert dat_check.check_dat(alone, LIMITS).count(WARNING) == 1
    assert dat_check.check_dat(alone, LIMITS, good=whole).count(WARNING) == 0


def test_key_of_a_yellow_finding_follows_its_content():
    one = edit(drawing(bed()), (30, slice(70, 90)), 0)
    keys = [check_bytes(d, LIMITS).yellow[0].key for d in (one, one, edit(one, (40, slice(70, 90)), 0))]
    assert keys[0] and keys[0] == keys[1] != keys[2]


OLD = Path(__file__).resolve().parents[2] / "customer" / "pm.zip"


@pytest.mark.skipif(not OLD.exists(), reason="không có customer/pm.zip trên máy này")
def test_old_workshop_drawings_are_never_red_and_need_no_signature():
    """The 12 workshop drawings, all knitted OK (David 22/12)."""
    with zipfile.ZipFile(OLD) as z:
        files = {n: z.read(n) for n in z.namelist() if n.lower().endswith(".dat")}
    assert len(files) == 12
    for name, data in files.items():
        rep = check_bytes(data, load_limits("12G"), knitted=True)
        assert (rep.count(ERROR), rep.count(WARNING)) == (0, 0), name
