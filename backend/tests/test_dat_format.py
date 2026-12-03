import struct

import pytest

from engine.dat_codes import is_verified, load_dat_codes, operation_code
from engine.dat_format import (DATA_OFFSET, HEADER_SIZE, DatFormatError, DatImage, decode_dat,
                               encode_dat, read_dat, rle_encode_row, write_dat)


def test_rle_pairs_and_cap():
    assert rle_encode_row([5, 5, 5, 7]) == bytes([5, 3, 7, 1])
    assert rle_encode_row([9] * 300) == bytes([9, 255, 9, 45])
    with pytest.raises(DatFormatError):
        rle_encode_row([256])


def test_header_layout():
    blob = encode_dat(DatImage(rows=[[1, 2, 3]] * 4))
    assert struct.unpack_from("<HHHH", blob, 0) == (0, 0, 2, 3)
    assert struct.unpack_from("<H", blob, 0x08)[0] == 1000
    assert struct.unpack_from("<H", blob, 0x10)[0] == 1000
    assert blob[0x0A:0x10] == bytes(6) and blob[0x12:HEADER_SIZE] == bytes(HEADER_SIZE - 0x12)
    assert len(blob) == DATA_OFFSET + 4 * 6


def test_round_trip(tmp_path):
    rows = [[51] * 7 + [11] * 3, [0] * 10, [216, 217] * 5, [3] * 300 + [4]][:3]
    rows4 = rows + [[1] * 10]
    pal = bytes(range(256)) * 3
    img = DatImage(rows=rows4, palette=pal)
    assert decode_dat(encode_dat(img)) == img
    p = write_dat(img, tmp_path / "a.dat")
    assert read_dat(p) == img


def test_round_trip_wide_row_over_255():
    img = DatImage(rows=[[7] * 600, [8] * 599 + [9]])
    assert decode_dat(encode_dat(img)) == img


def test_encode_errors():
    with pytest.raises(DatFormatError):
        encode_dat(DatImage(rows=[]))
    with pytest.raises(DatFormatError):
        encode_dat(DatImage(rows=[[1, 2], [1]]))
    with pytest.raises(DatFormatError):
        encode_dat(DatImage(rows=[[1]], palette=b"x"))


def test_decode_errors():
    good = encode_dat(DatImage(rows=[[1, 1, 2], [3, 3, 3]]))
    with pytest.raises(DatFormatError):
        decode_dat(good[:100])
    with pytest.raises(DatFormatError):
        decode_dat(good[:-1])                      # byte lẻ
    with pytest.raises(DatFormatError):
        decode_dat(good[:-2])                      # thiếu hàng
    bad_magic = bytearray(good); bad_magic[0x08] = 0
    with pytest.raises(DatFormatError):
        decode_dat(bytes(bad_magic))
    zero_run = bytearray(good); zero_run[DATA_OFFSET + 1] = 0
    with pytest.raises(DatFormatError):
        decode_dat(bytes(zero_run))
    wide = bytearray(good); struct.pack_into("<H", wide, 4, 1)  # width 2, nhưng run dài 3
    with pytest.raises(DatFormatError):
        decode_dat(bytes(wide))


def test_codes_table_marked_unverified():
    d = load_dat_codes()
    assert d["verified_with_workshop"] is False and not is_verified()
    assert operation_code("KNIT_FRONT") == 51 and operation_code("TUCK_BACK") == 12
    assert operation_code("MISS_FRONT") == 216 and d["no_carriers"] == 255
    with pytest.raises(KeyError):
        operation_code("NOPE")
    assert all(0 <= v <= 255 for v in d["operations"].values())
