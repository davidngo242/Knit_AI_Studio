import io

import numpy as np
import pytest
from PIL import Image

from engine.bmp_export import (
    BI_RGB,
    EXPORT_PROFILES,
    BmpExportError,
    colour_table_rgb,
    encode_bmp,
    export_bmp,
    read_bmp_info,
)

PALETTE = [(255, 255, 255), (200, 16, 46), (0, 51, 160), (20, 20, 20)]


def sample_grid(width: int, height: int) -> np.ndarray:
    rng = np.random.default_rng(width * 1000 + height)
    return rng.integers(0, len(PALETTE), size=(height, width))


@pytest.mark.parametrize("width", [1, 2, 3, 4, 5, 7, 110, 221])
@pytest.mark.parametrize("bit_depth", [8, 24])
def test_header_and_size(width, bit_depth):
    height = 6
    data = encode_bmp(sample_grid(width, height), PALETTE, bit_depth=bit_depth)
    info = read_bmp_info(data)
    stride = ((width * bit_depth + 31) // 32) * 4
    table = 256 * 4 if bit_depth == 8 else 0
    assert info.width == width and info.height == height  # bottom-up
    assert info.bit_depth == bit_depth
    assert info.compression == BI_RGB
    assert info.pixel_offset == 14 + 40 + table
    assert info.file_size == len(data) == 14 + 40 + table + stride * height
    assert info.colours_used == (256 if bit_depth == 8 else 0)


@pytest.mark.parametrize("width", [1, 3, 5, 110, 221])
def test_8bit_roundtrip_indices_and_palette(width):
    grid = sample_grid(width, 9)
    img = Image.open(io.BytesIO(encode_bmp(grid, PALETTE, bit_depth=8)))
    assert img.mode == "P" and img.size == (width, 9)
    assert np.array_equal(np.asarray(img), grid)  # 1 pixel = 1 stitch, row 0 on top
    pal = img.getpalette()
    for i, colour in enumerate(PALETTE):
        assert tuple(pal[i * 3 : i * 3 + 3]) == colour


@pytest.mark.parametrize("width", [1, 3, 5, 110, 221])
def test_24bit_roundtrip_colours(width):
    grid = sample_grid(width, 9)
    img = Image.open(io.BytesIO(encode_bmp(grid, PALETTE, bit_depth=24)))
    assert img.mode == "RGB"
    assert np.array_equal(np.asarray(img), np.asarray(PALETTE, dtype=np.uint8)[grid])


def test_row_padding_is_zero():
    data = encode_bmp([[1, 2, 3]], PALETTE, bit_depth=8)
    info = read_bmp_info(data)
    assert data[info.pixel_offset :] == bytes([1, 2, 3, 0])


def test_bottom_up_order():
    data = encode_bmp([[1, 1, 1, 1], [2, 2, 2, 2]], PALETTE, bit_depth=8)
    off = read_bmp_info(data).pixel_offset
    assert data[off : off + 4] == bytes([2] * 4)  # last screen row stored first
    assert data[off + 4 : off + 8] == bytes([1] * 4)


def test_palette_written_as_bgr_and_padded_to_256():
    data = encode_bmp([[0]], PALETTE, bit_depth=8)
    table = data[54 : 54 + 1024]
    assert table[4:8] == bytes([46, 16, 200, 0])  # (200, 16, 46) → B, G, R, 0
    assert len({tuple(table[i * 4 : i * 4 + 3]) for i in range(256)}) == 256  # G0: every entry its own RGB


def test_index_offset_shifts_codes():
    grid = [[0, 1, 2, 3]]
    data = encode_bmp(grid, PALETTE, bit_depth=8, index_offset=1)
    img = Image.open(io.BytesIO(data))
    assert np.asarray(img).tolist() == [[1, 2, 3, 4]]
    assert tuple(img.getpalette()[3:6]) == PALETTE[0]
    assert tuple(img.getpalette()[0:3]) not in set(PALETTE)  # code 0 = empty, distinct filler colour


@pytest.mark.parametrize("gauge, ppm", [(7, 276), (12, 472), (None, 2835)])
def test_gauge_resolution(gauge, ppm):
    info = read_bmp_info(encode_bmp([[0]], PALETTE, gauge=gauge))
    assert info.x_ppm == info.y_ppm == ppm


def test_export_profiles(tmp_path):
    grid = sample_grid(10, 4)
    for key, prof in EXPORT_PROFILES.items():
        path = export_bmp(tmp_path / f"{key}.bmp", grid, PALETTE, profile=key, gauge=12)
        assert read_bmp_info(path.read_bytes()).bit_depth == prof.bit_depth


def test_cad_profiles_follow_g0_findings(tmp_path):
    """G0 09/12/2026: only 8-bit with a colour table, codes start at 1, no code >= 100."""
    assert "rgb24" not in EXPORT_PROFILES
    for key, prof in EXPORT_PROFILES.items():
        assert prof.bit_depth == 8 and prof.index_offset == 1 and prof.max_code == 99
        path = export_bmp(tmp_path / f"{key}.bmp", [[0, 1], [2, 3]], PALETTE, profile=key)
        img = Image.open(path)
        assert np.asarray(img).tolist() == [[1, 2], [3, 4]]  # no code 0
        assert 0 not in np.asarray(img)


def test_black_palette_entry_does_not_collide_with_unused_entries():
    """calibration_8bit_idx1 (G0): code 2 (black) was merged into 0 because unused entries were black too."""
    palette = [(255, 255, 255), (0, 0, 0), (200, 16, 46)]
    table = colour_table_rgb(palette, index_offset=1)
    assert len(set(table)) == 256
    assert table[1:4] == palette  # used entries keep their exact colour
    assert table[0] not in palette


def test_equal_palette_colours_are_nudged_apart():
    palette = [(10, 20, 30), (10, 20, 30), (10, 20, 30)]
    table = colour_table_rgb(palette, index_offset=1)
    assert len(set(table)) == 256
    assert table[1] == (10, 20, 30)
    assert all(max(abs(a - b) for a, b in zip(table[i], (10, 20, 30))) <= 2 for i in (2, 3))


def test_codes_from_100_are_refused_for_cad_profiles():
    ok = [(i, 255 - i, 7) for i in range(99)]  # codes 1..99
    encode_bmp([[98]], ok, index_offset=1, max_code=99)
    with pytest.raises(BmpExportError, match="control codes"):
        encode_bmp([[0]], ok + [(1, 2, 3)], index_offset=1, max_code=99)


@pytest.mark.parametrize(
    "grid, palette, kwargs",
    [
        ([[0, 4]], PALETTE, {}),  # index outside palette
        ([[-1]], PALETTE, {}),
        ([[0.5]], PALETTE, {}),  # not integer
        ([0, 1], PALETTE, {}),  # not 2-D
        (np.zeros((0, 3), dtype=int), PALETTE, {}),
        ([[0]], [], {}),
        ([[0]], [(256, 0, 0)], {}),
        ([[0]], [(0, 0, 0)] * 257, {}),
        ([[0]], [(0, 0, 0)] * 256, {"index_offset": 1}),
        ([[0]], PALETTE, {"bit_depth": 16}),
        ([[0]], PALETTE, {"gauge": 0}),
    ],
)
def test_rejects_invalid_input(grid, palette, kwargs):
    with pytest.raises(BmpExportError):
        encode_bmp(grid, palette, **kwargs)


def test_full_256_colour_palette():
    palette = [(i, 255 - i, i // 2) for i in range(256)]
    grid = np.arange(256).reshape(16, 16)
    img = Image.open(io.BytesIO(encode_bmp(grid, palette)))
    assert np.array_equal(np.asarray(img), grid)


def test_sample_generator(tmp_path):
    from scripts.make_bmp_samples import main

    files = main(tmp_path)
    assert len(files) == 9
    for f in files:
        info = read_bmp_info(f.read_bytes())
        assert info.compression == BI_RGB and info.bit_depth in (8, 24)


@pytest.mark.parametrize("bit_depth", [8, 24])
def test_export_pack_export_bmp(tmp_path, bit_depth):
    from engine.export_pack import export_bmp as pack_export

    grid = sample_grid(7, 5)
    out = pack_export(grid, np.asarray(PALETTE), tmp_path / "x.bmp", bit_depth=bit_depth)
    info = read_bmp_info(out.read_bytes())
    assert (info.width, info.height, info.bit_depth, info.compression) == (7, 5, bit_depth, BI_RGB)
