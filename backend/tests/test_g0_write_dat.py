"""G0 .DAT writer (scripts/g0/write_dat.py) against files KnitPaint A-51 saved at the workshop.

Fixtures in tests/fixtures/knitpaint_dat are KnitPaint re-saves (Compress ON) of KnitAI test files
built from samples/bmp, G0 lan 2 and lan 3 (12/12/2026). No customer data.
"""
import importlib.util
import struct
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knitpaint_dat"
CALIBRATION_BMP = ROOT / "samples" / "bmp" / "calibration_8bit_idx1.bmp"

_spec = importlib.util.spec_from_file_location("g0_write_dat", ROOT / "scripts" / "g0" / "write_dat.py")
write_dat = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(write_dat)


def _unwrap(dat):
    assert dat[:len(write_dat.SIG)] == write_dat.SIG
    size = struct.unpack_from("<I", dat, 0x40)[0]
    stream = dat[0x44:]
    body = write_dat.lzss_decode(stream, size)
    assert len(body) == size
    return body, stream


@pytest.mark.parametrize("name", sorted(p.name for p in FIXTURES.glob("*.DAT")))
def test_encoder_matches_knitpaint_stream(name):
    body, stream = _unwrap((FIXTURES / name).read_bytes())
    assert write_dat.lzss_encode(body) == stream


def test_build_matches_knitpaint_resave():
    # KnitPaint opened the uncompressed-LZSS file 3 and saved it compressed; the body is ours unchanged.
    rows_b, pal_b = write_dat.read_bmp8(CALIBRATION_BMP)
    dat = write_dat.build(write_dat.make_a(rows_b, pal_b), pal_b)
    assert dat == (FIXTURES / "g03_3_calibration_ma1-5_literal_kp.DAT").read_bytes()


@pytest.mark.parametrize("which", ["ma1-5", "idx1"])
def test_lzss_round_trip_keeps_header_and_palette(which):
    # Regression: overlapping matches used to decode 334 wrong bytes in header and palette.
    rows_b, pal_b = write_dat.read_bmp8(CALIBRATION_BMP)
    rows = write_dat.make_a(rows_b, pal_b) if which == "ma1-5" else rows_b
    body = write_dat.body(rows, pal_b)
    decoded, _ = _unwrap(write_dat.build(rows, pal_b))
    assert decoded == body


def test_encoder_round_trip_edge_cases():
    for data in (b"", b"\x00", b"\x00" * 5000, bytes(range(256)) * 20, b"ab" * 3000 + b"xyz"):
        assert write_dat.lzss_decode(write_dat.lzss_encode(data), len(data)) == data
