"""Uncompressed BMP export for flat-knitting CAD import (spec EX4).

Writes Windows BMP files with a BITMAPINFOHEADER (40 bytes) and
``BI_RGB`` (no compression), exactly 1 pixel = 1 stitch:

* 8-bit indexed: the stitch grid holds palette indices (yarn/colour codes),
  the colour table is always written with 256 entries.
* 24-bit BGR: each stitch is written as its palette colour.

Rows are stored bottom-up and padded to a multiple of 4 bytes, as required
by the BMP format. No scaling, smoothing or dithering is ever applied.

Target CAD systems: Shima Seiki SDS-ONE APEX3 / KnitPaint, Hengqiang
HQ-PDS and Raynen KnitCAD. The exact flavour each workshop expects is still
pending the P1 survey, so the variants are kept in ``EXPORT_PROFILES``.
"""

from __future__ import annotations

import struct
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Sequence

import numpy as np

BitDepth = Literal[8, 24]
RGB = tuple[int, int, int]

FILE_HEADER_SIZE = 14
INFO_HEADER_SIZE = 40
BI_RGB = 0
MAX_PALETTE = 256
# Largest grid accepted: far above any flat-bed width (≈ 2 m at 18G).
MAX_SIDE = 10_000

INCH_PER_METER = 39.37007874


@dataclass(frozen=True)
class ExportProfile:
    """BMP flavour for one CAD system (defaults until confirmed at P1)."""

    key: str
    label: str
    bit_depth: BitDepth
    # Index written for palette entry 0. Some CADs reserve code 0 as
    # "empty"; setting 1 shifts every stitch code by +1.
    index_offset: int = 0
    confirmed: bool = False


EXPORT_PROFILES: dict[str, ExportProfile] = {
    "apex3": ExportProfile("apex3", "Shima Seiki APEX3 / KnitPaint", 8),
    "hq_pds": ExportProfile("hq_pds", "Hengqiang HQ-PDS", 8),
    "raynen": ExportProfile("raynen", "Raynen KnitCAD", 8),
    "rgb24": ExportProfile("rgb24", "BMP 24-bit RGB (generic)", 24),
}


class BmpExportError(ValueError):
    """Raised when a grid/palette cannot be written as a valid BMP."""


def _row_stride(width: int, bit_depth: int) -> int:
    return ((width * bit_depth + 31) // 32) * 4


def _ppm_from_gauge(gauge: float | None) -> int:
    """Horizontal resolution: needles per inch → pixels per metre."""
    if gauge is None:
        return 2835  # 72 dpi, neutral default
    if gauge <= 0:
        raise BmpExportError(f"gauge must be > 0, got {gauge}")
    return round(gauge * INCH_PER_METER)


def _validate(grid: np.ndarray, palette: Sequence[RGB], index_offset: int) -> np.ndarray:
    if grid.ndim != 2:
        raise BmpExportError(f"grid must be 2-D (rows × needles), got shape {grid.shape}")
    height, width = grid.shape
    if not (1 <= width <= MAX_SIDE and 1 <= height <= MAX_SIDE):
        raise BmpExportError(f"grid size {width}×{height} outside 1..{MAX_SIDE}")
    if not np.issubdtype(grid.dtype, np.integer):
        raise BmpExportError(f"grid must hold integer palette indices, got {grid.dtype}")
    if not palette:
        raise BmpExportError("palette is empty")
    if index_offset < 0 or len(palette) + index_offset > MAX_PALETTE:
        raise BmpExportError(
            f"palette of {len(palette)} colours with offset {index_offset} exceeds {MAX_PALETTE} entries"
        )
    for i, colour in enumerate(palette):
        if len(colour) != 3 or any(not (0 <= int(c) <= 255) for c in colour):
            raise BmpExportError(f"palette[{i}] = {colour!r} is not an RGB triple 0..255")
    lo, hi = int(grid.min()), int(grid.max())
    if lo < 0 or hi >= len(palette):
        raise BmpExportError(f"grid indices {lo}..{hi} outside palette 0..{len(palette) - 1}")
    return grid.astype(np.int64, copy=False)


def encode_bmp(
    grid: np.ndarray | Sequence[Sequence[int]],
    palette: Sequence[RGB],
    *,
    bit_depth: BitDepth = 8,
    index_offset: int = 0,
    gauge: float | None = None,
) -> bytes:
    """Encode a stitch grid to uncompressed BMP bytes.

    ``grid[row][needle]`` holds a palette index; row 0 is the top row as
    seen on screen (it is written last, BMP being bottom-up).
    ``index_offset`` only applies to 8-bit output: palette entry *i* is
    written as code ``i + index_offset`` and lower codes are left black.
    ``gauge`` (needles/inch) is stored as the horizontal resolution; the
    vertical one is set equal because course density is not known yet.
    """
    if bit_depth not in (8, 24):
        raise BmpExportError(f"bit_depth must be 8 or 24, got {bit_depth}")
    arr = _validate(np.asarray(grid), palette, index_offset if bit_depth == 8 else 0)
    height, width = arr.shape
    stride = _row_stride(width, bit_depth)
    pal = np.asarray(palette, dtype=np.uint8).reshape(-1, 3)

    if bit_depth == 8:
        pixels = (arr + index_offset).astype(np.uint8)
        table = np.zeros((MAX_PALETTE, 4), dtype=np.uint8)  # B, G, R, reserved
        table[index_offset : index_offset + len(pal), 0] = pal[:, 2]
        table[index_offset : index_offset + len(pal), 1] = pal[:, 1]
        table[index_offset : index_offset + len(pal), 2] = pal[:, 0]
        colour_table = table.tobytes()
        clr_used = MAX_PALETTE
        row_bytes = width
    else:
        pixels = pal[arr][:, :, ::-1].reshape(height, width * 3)  # RGB → BGR
        colour_table = b""
        clr_used = 0
        row_bytes = width * 3

    body = np.zeros((height, stride), dtype=np.uint8)
    body[:, :row_bytes] = pixels
    pixel_data = body[::-1].tobytes()  # bottom-up

    offset = FILE_HEADER_SIZE + INFO_HEADER_SIZE + len(colour_table)
    file_size = offset + len(pixel_data)
    ppm = _ppm_from_gauge(gauge)

    file_header = struct.pack("<2sIHHI", b"BM", file_size, 0, 0, offset)
    info_header = struct.pack(
        "<IiiHHIIiiII",
        INFO_HEADER_SIZE,
        width,
        height,  # positive = bottom-up
        1,  # planes
        bit_depth,
        BI_RGB,
        len(pixel_data),
        ppm,
        ppm,
        clr_used,
        0,  # all colours important
    )
    return file_header + info_header + colour_table + pixel_data


def export_bmp(
    path: str | Path,
    grid: np.ndarray | Sequence[Sequence[int]],
    palette: Sequence[RGB],
    *,
    profile: str | ExportProfile = "apex3",
    gauge: float | None = None,
) -> Path:
    """Write ``grid`` to ``path`` using a CAD export profile."""
    prof = EXPORT_PROFILES[profile] if isinstance(profile, str) else profile
    data = encode_bmp(
        grid,
        palette,
        bit_depth=prof.bit_depth,
        index_offset=prof.index_offset,
        gauge=gauge,
    )
    out = Path(path)
    out.write_bytes(data)
    return out


@dataclass(frozen=True)
class BmpInfo:
    width: int
    height: int
    bit_depth: int
    compression: int
    pixel_offset: int
    file_size: int
    colours_used: int
    x_ppm: int
    y_ppm: int


def read_bmp_info(data: bytes) -> BmpInfo:
    """Parse the headers of a BMP (used by tests and the export checklist)."""
    if len(data) < FILE_HEADER_SIZE + INFO_HEADER_SIZE or data[:2] != b"BM":
        raise BmpExportError("not a BMP file")
    _, file_size, _, _, offset = struct.unpack_from("<2sIHHI", data, 0)
    (_, width, height, _, bpp, comp, _, xppm, yppm, used, _) = struct.unpack_from(
        "<IiiHHIIiiII", data, FILE_HEADER_SIZE
    )
    return BmpInfo(width, height, bpp, comp, offset, file_size, used, xppm, yppm)
