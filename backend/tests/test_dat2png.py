"""engine.dat2png (P2): read .DAT drawings and save them as PNG, plus a read report.

Fixtures are the KnitPaint A-51 re-saves of G0 lan 2-3 (tests/fixtures/knitpaint_dat), built
from samples/bmp. No customer data. The old drawings David sends (week-2 plan, due 16/12) are
read with the CLI outside the repo; they stay in customer/.
"""
import csv
import io
import json
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from engine import dat2png, dat_io

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knitpaint_dat"
COLLAR = FIXTURES / "g02_3_polo_collar_12g_8bit_idx1_kp.DAT"
CAL6 = FIXTURES / "g03_2_calibration_8bit_idx1_kp.DAT"
JAC = FIXTURES / "g02_2_jacquard_7g_8bit_idx1_jac_kp.DAT"
ALL = sorted(p.relative_to(FIXTURES).as_posix() for p in FIXTURES.rglob("*.DAT"))


@pytest.mark.parametrize("name", ALL)
def test_png_keeps_every_code(name):
    img = dat_io.read_dat_file(FIXTURES / name)
    png = dat2png.to_png(img, source=name)
    im = Image.open(io.BytesIO(png))
    assert im.mode == "P" and im.size == (img.width, img.height)
    assert np.array_equal(dat2png.png_codes(png), img.cells)
    assert im.text["knitai:source"] == name
    assert im.text["knitai:status"] == dat_io.STATUS_LABEL


@pytest.mark.parametrize("name", ALL)
def test_png_colours_are_the_dat_palette(name):
    img = dat_io.read_dat_file(FIXTURES / name)
    rgb = np.asarray(Image.open(io.BytesIO(dat2png.to_png(img))).convert("RGB"))
    for c in img.codes():
        assert tuple(int(v) for v in rgb[img.cells == c][0]) == img.color(c)


@pytest.mark.parametrize("dat, bmp", [
    (COLLAR, "polo_collar_12g_8bit_idx1.bmp"),
    (CAL6, "calibration_8bit_idx1.bmp"),
])
def test_png_looks_like_the_source_bmp(dat, bmp):
    """KnitPaint showed these files as the BMP they came from (G0 lan 2-3 photos): same
    orientation (top row on top) and the same colour in every stitch."""
    cells, pal = dat_io.read_bmp8(ROOT / "samples" / "bmp" / bmp)
    rgb = np.asarray(Image.open(io.BytesIO(dat2png.dat_to_png(dat.read_bytes()))).convert("RGB"))
    want = np.array(pal, dtype=np.uint8)[cells]
    assert np.array_equal(rgb, want)


def test_calibration_corner_mark_is_top_left():
    # KnitPaint (G0 lan 2 photo): red L mark in the top-left corner, black frame around.
    img = dat_io.read_dat_file(CAL6)
    rgb = np.asarray(dat2png.to_image(img).convert("RGB"))
    assert tuple(rgb[0, 0]) == (0, 0, 0)
    def red(block):
        return bool(((block[..., 0] > 150) & (block[..., 1] < 80)).any())

    assert red(rgb[1:8, 1:8])  # red mark in the top-left
    assert not red(rgb[-8:-1, 1:8])


def test_palette_rgb_reads_slot_code_xor_1():
    img = dat_io.read_dat_file(JAC)
    pal = dat2png.palette_rgb(img)
    assert pal.shape == (256, 3)
    assert all(tuple(int(v) for v in pal[c]) == img.color(c) for c in range(256))


@pytest.mark.parametrize("scale", [2, 5])
def test_scale_repeats_each_stitch(scale):
    img = dat_io.read_dat_file(COLLAR)
    png = dat2png.to_png(img, scale=scale)
    im = Image.open(io.BytesIO(png))
    assert im.size == (img.width * scale, img.height * scale)
    assert np.array_equal(dat2png.png_codes(png, scale=scale), img.cells)
    assert im.text["knitai:scale"] == str(scale)


def test_bad_scale_and_too_large_picture():
    img = dat_io.read_dat_file(COLLAR)
    for bad in (0, -1, 1.5):
        with pytest.raises(ValueError, match="scale"):
            dat2png.to_image(img, scale=bad)
    with pytest.raises(ValueError, match="too large"):
        dat2png.to_image(img, scale=4000)


def test_png_codes_rejects_rgb_png():
    buf = io.BytesIO()
    Image.new("RGB", (4, 4)).save(buf, "PNG")
    with pytest.raises(ValueError, match="palette"):
        dat2png.png_codes(buf.getvalue())


def test_describe_splits_stitch_and_special_codes():
    rep = dat2png.describe(dat_io.read_dat_file(JAC), JAC.name)
    assert (rep.width, rep.height, rep.compressed) == (110, 80, True)
    assert rep.stitch_codes == [] and rep.special_codes == [101, 102, 103, 104]
    assert sum(v["cells"] for v in rep.codes.values()) == 110 * 80
    rep = dat2png.describe(dat_io.read_dat_file(COLLAR), COLLAR.name)
    assert rep.stitch_codes == [1, 2, 3] and rep.special_codes == []


def test_package_codes_are_the_special_codes_from_200():
    rep = dat2png.DatReport(file="x.DAT", ok=True, codes={c: {"cells": 1, "rgb": [0, 0, 0]} for c in (1, 101, 201, 243)})
    assert rep.special_codes == [101, 201, 243] and rep.package_codes == [201, 243]
    assert rep.row()["package_codes"] == "201 243" and rep.to_dict()["package_codes"] == [201, 243]


# ------------------------------------------------------------------ folder / report / CLI

def _folder(tmp_path):
    src = tmp_path / "kho"
    (src / "sub").mkdir(parents=True)
    (src / "a.DAT").write_bytes(COLLAR.read_bytes())
    (src / "sub" / "a.dat").write_bytes(CAL6.read_bytes())  # same stem, lower-case suffix
    (src / "broken.DAT").write_bytes(COLLAR.read_bytes()[:300])
    (src / "notes.txt").write_text("not a drawing")
    return src


def test_convert_folder_writes_pngs_and_report(tmp_path):
    src, out = _folder(tmp_path), tmp_path / "out"
    reps = dat2png.convert([src], out, scale=2)
    assert [r.file for r in reps] == ["kho/a.DAT", "kho/broken.DAT", "kho/sub/a.dat"]
    assert [r.ok for r in reps] == [True, False, True]
    assert "DatFormatError" in reps[1].error and reps[1].png == ""
    pngs = sorted(p.name for p in out.glob("*.png"))
    assert pngs == ["kho__a.png", "kho__sub__a.png"]
    assert np.array_equal(dat2png.png_codes((out / "kho__a.png").read_bytes(), 2),
                          dat_io.read_dat_file(COLLAR).cells)

    with open(out / "dat2png_report.csv", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    assert [r["ok"] for r in rows] == ["True", "False", "True"]
    assert rows[0]["width"] == "190" and rows[0]["stitch_codes"] == "1 2 3"
    summary = json.loads((out / "dat2png_report.json").read_text(encoding="utf-8"))
    assert (summary["files"], summary["read_ok"], summary["read_failed"]) == (3, 2, 1)
    assert summary["reports"][0]["codes"]["1"]["rgb"] == list(dat_io.read_dat_file(COLLAR).color(1))


def test_png_names_do_not_collide(tmp_path):
    out = tmp_path / "out"
    reps = dat2png.convert([COLLAR, COLLAR], out)
    assert [r.png for r in reps] == [COLLAR.stem + ".png", COLLAR.stem + "_2.png"]


def test_cli_exit_codes(tmp_path, capsys):
    src = _folder(tmp_path)
    assert dat2png.main([str(src), "-o", str(tmp_path / "o1")]) == 1  # broken.DAT
    assert "FAIL kho/broken.DAT" in capsys.readouterr().out
    (src / "broken.DAT").unlink()
    assert dat2png.main([str(src), "-o", str(tmp_path / "o2"), "--no-png"]) == 0
    assert not list((tmp_path / "o2").glob("*.png"))
    assert "2 file(s), 2 read, 0 failed" in capsys.readouterr().out
    assert dat2png.main([str(FIXTURES), "-o", str(tmp_path / "o3"), "--scale", "3"]) == 0
    assert len(list((tmp_path / "o3").glob("*.png"))) == len(ALL)
    empty = tmp_path / "empty"
    empty.mkdir()
    assert dat2png.main([str(empty), "-o", str(tmp_path / "o4")]) == 1
