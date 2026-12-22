"""Read and write Shima KnitPaint ``.DAT`` drawings (P1, week-2 plan; c17 "MVP xuất dat").

Status: **thử nghiệm, chưa dệt kiểm chứng** (experimental, not yet proven on a knitting
machine) until the workshop run of week 2 passes. Files written here are checked by
KnitPaint (open, Auto Process) and by the pre-machine checks before they go near a machine.

Format (decoded from KnitPaint A-51 files, ``docs/ky-thuat/03-dinh-dang-file.md`` 2.1-2.4a):

* wrapper: ``"SDS LZSS COMPRESS Ver 1.00"`` zero-padded to 0x40, ``uint32 LE`` body size at
  0x40, LZSS stream from 0x44. KnitPaint saves with Compress OFF write the body bare.
* LZSS: Okumura LZSS.C, ring 4096 initialised with 0, write pointer 4078, flag bits LSB first
  (1 = literal, 0 = match ``a,b``: ``pos = a | ((b & 0xF0) << 4)``, ``len = (b & 0x0F) + 3``).
  :func:`lzss_encode` gives the same bytes as KnitPaint (12 workshop re-saves, G0 lan 2-3).
* body: 512-byte header (``uint16 LE`` x_min, y_min, x_max, y_max; 1000 at 0x08 and 0x10),
  1024-byte palette (R, G, B planes of 256 bytes + 256 zero bytes; the colour of code ``c``
  sits at slot ``c ^ 1``), then the image as RLE ``[code, count]`` pairs from 0x600,
  bottom row first, run <= 255, never across rows.

Two write modes:

* :func:`new_dat` / :func:`write_dat`: a new drawing from a code grid (as the G0 lan-3 files).
* :func:`write_into`: change only the cells of one region of an existing drawing. Header,
  palette, wrapper and every cell outside the region (function columns, Option Line) stay
  byte-identical; the region may only use codes already present in the source. The result is
  decoded again and compared with the source before it is returned (:func:`dat_diff`).

Grid convention as the rest of the engine: ``numpy`` 2D array ``(rows, needles)``, row 0 is the
top row on screen (the last knitted row). The file stores the bottom row first.
"""

from __future__ import annotations

import argparse
import struct
import sys
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

STATUS_LABEL = "thử nghiệm, chưa dệt kiểm chứng"

SIG = b"SDS LZSS COMPRESS Ver 1.00"
WRAP_SIZE = 0x44
HEADER_SIZE = 0x200
PALETTE_SIZE = 0x400
IMAGE_OFFSET = HEADER_SIZE + PALETTE_SIZE  # 0x600
MAX_BODY = 64 * 1024 * 1024  # largest known body (pm.zip, 4096 x 8192) is well under this
MAX_CELLS = 1 << 27  # 4 x the workshop frame (4096 x 8192)
KEEP = -1  # patch value: leave the source cell as it is

_N, _F, _T = 4096, 18, 2  # LZSS ring size, longest match, shortest match - 1


class DatFormatError(ValueError):
    """The bytes are not a .DAT drawing this module understands."""


# --------------------------------------------------------------------------- LZSS

def lzss_encode(data: bytes) -> bytes:
    """Okumura LZSS.C encoder (binary search tree), ring initialised with 0 instead of spaces.

    Byte-identical to the streams KnitPaint A-51 writes (checked on 12 workshop re-saves, G0
    lan 2-3). Matches are searched in a buffer that already holds the look-ahead bytes, so
    overlapping matches decode to the same bytes the decoder rebuilds one by one.
    """
    N, F, T = _N, _F, _T
    nil = N
    text = bytearray(N + F - 1)
    lson = [nil] * (N + 1)
    rson = [nil] * (N + 257)
    dad = [nil] * (N + 1)
    match = [0, 0]  # position, length of the longest match found by the last insert

    def insert(r):
        cmp = 1
        p = N + 1 + text[r]
        rson[r] = lson[r] = nil
        match[1] = 0
        while True:
            if cmp >= 0:
                if rson[p] == nil:
                    rson[p] = r
                    dad[r] = p
                    return
                p = rson[p]
            else:
                if lson[p] == nil:
                    lson[p] = r
                    dad[r] = p
                    return
                p = lson[p]
            i = 1
            while i < F:
                cmp = text[r + i] - text[p + i]
                if cmp:
                    break
                i += 1
            if i > match[1]:
                match[0], match[1] = p, i
                if i >= F:
                    break
        # full-length match: node r replaces node p in the tree
        dad[r] = dad[p]
        lson[r] = lson[p]
        rson[r] = rson[p]
        dad[lson[p]] = r
        dad[rson[p]] = r
        if rson[dad[p]] == p:
            rson[dad[p]] = r
        else:
            lson[dad[p]] = r
        dad[p] = nil

    def delete(p):
        if dad[p] == nil:
            return
        if rson[p] == nil:
            q = lson[p]
        elif lson[p] == nil:
            q = rson[p]
        else:
            q = lson[p]
            if rson[q] != nil:
                while rson[q] != nil:
                    q = rson[q]
                rson[dad[q]] = lson[q]
                dad[lson[q]] = dad[q]
                lson[q] = lson[p]
                dad[lson[p]] = q
            rson[q] = rson[p]
            dad[rson[p]] = q
        dad[q] = dad[p]
        if rson[dad[p]] == p:
            rson[dad[p]] = q
        else:
            lson[dad[p]] = q
        dad[p] = nil

    out = bytearray()
    code = bytearray([0])
    mask = 1
    s, r = 0, N - F
    look = min(F, len(data))
    text[r:r + look] = data[:look]
    nxt = look
    if look == 0:
        return b""
    for k in range(1, F + 1):
        insert(r - k)
    insert(r)
    while look > 0:
        match[1] = min(match[1], look)
        if match[1] <= T:
            match[1] = 1
            code[0] |= mask
            code.append(text[r])
        else:
            pos, ln = match
            code += bytes([pos & 0xFF, ((pos >> 4) & 0xF0) | (ln - (T + 1))])
        mask = (mask << 1) & 0xFF
        if mask == 0:
            out += code
            code = bytearray([0])
            mask = 1
        last = match[1]
        k = 0
        while k < last and nxt < len(data):
            delete(s)
            text[s] = data[nxt]
            if s < F - 1:
                text[s + N] = data[nxt]  # mirror so text[p + i] needs no wrap
            nxt += 1
            s = (s + 1) & (N - 1)
            r = (r + 1) & (N - 1)
            insert(r)
            k += 1
        while k < last:
            k += 1
            delete(s)
            s = (s + 1) & (N - 1)
            r = (r + 1) & (N - 1)
            look -= 1
            if look:
                insert(r)
    if len(code) > 1:
        out += code
    return bytes(out)


def lzss_literal(data: bytes) -> bytes:
    """LZSS stream with literals only (no compression); KnitPaint opens it (G0 lan 3)."""
    out = bytearray()
    for k in range(0, len(data), 8):
        part = data[k:k + 8]
        out.append((1 << len(part)) - 1)
        out += part
    return bytes(out)


def lzss_decode(src: bytes, outlen: int) -> bytes:
    """Decode ``outlen`` bytes; a shorter result means the stream ended early."""
    N, F, T = _N, _F, _T
    buf = bytearray(N)
    r = N - F
    out = bytearray()
    i = 0
    flags = 0
    n = len(src)
    while len(out) < outlen and i < n:
        flags >>= 1
        if not flags & 0x100:
            flags = src[i] | 0xFF00
            i += 1
            if i >= n:
                break
        if flags & 1:
            c = src[i]
            i += 1
            out.append(c)
            buf[r] = c
            r = (r + 1) & (N - 1)
        else:
            if i + 1 >= n:
                break
            a, b = src[i], src[i + 1]
            i += 2
            pos = a | ((b & 0xF0) << 4)
            for k in range((b & 0x0F) + T + 1):
                c = buf[(pos + k) & (N - 1)]
                out.append(c)
                buf[r] = c
                r = (r + 1) & (N - 1)
    return bytes(out[:outlen])


# --------------------------------------------------------------------------- body

def rle_encode(cells: np.ndarray) -> bytes:
    """RLE image part as KnitPaint writes it: bottom row first, run <= 255, no wrap across rows."""
    flat = cells[::-1].reshape(-1)
    new_run = np.ones(flat.size, dtype=bool)
    new_run[1:] = flat[1:] != flat[:-1]
    new_run[::cells.shape[1]] = True
    starts = np.flatnonzero(new_run)
    lengths = np.diff(np.append(starts, flat.size))
    parts = -(-lengths // 255)  # a run longer than 255 takes several pairs; only the last is short
    pairs = np.empty((int(parts.sum()), 2), dtype=np.uint8)
    pairs[:, 0] = np.repeat(flat[starts], parts)
    pairs[:, 1] = 255
    pairs[np.cumsum(parts) - 1, 1] = lengths - 255 * (parts - 1)
    return pairs.tobytes()


def rle_decode(data: bytes, width: int, height: int) -> np.ndarray:
    if len(data) % 2:
        raise DatFormatError("RLE part has an odd number of bytes")
    pairs = np.frombuffer(data, dtype=np.uint8).reshape(-1, 2)
    total = int(pairs[:, 1].sum(dtype=np.int64))
    if total != width * height:
        raise DatFormatError(f"RLE gives {total} cells, header says {width} x {height}")
    if total > MAX_CELLS:  # checked before expanding: a small file can declare a huge drawing
        raise DatFormatError(f"drawing {width} x {height} is too large")
    flat = np.repeat(pairs[:, 0], pairs[:, 1])
    return flat.reshape(height, width)[::-1].copy()  # file: bottom row first


def _check_cells(cells) -> np.ndarray:
    arr = np.asarray(cells)
    if arr.ndim != 2 or arr.shape[0] < 1 or arr.shape[1] < 1:
        raise ValueError("cells must be a non-empty 2D grid")
    if arr.shape[0] > 0xFFFF + 1 or arr.shape[1] > 0xFFFF + 1:
        raise ValueError("grid larger than the .DAT header can hold")
    if arr.min() < 0 or arr.max() > 255:
        raise ValueError("codes must be 0..255")
    return arr.astype(np.uint8)


@dataclass
class DatImage:
    """One decoded drawing. ``header`` and ``palette`` are the raw bytes of the file."""

    header: bytes
    palette: bytes
    cells: np.ndarray  # uint8 (rows, needles), row 0 = top row
    compressed: bool = True

    @property
    def width(self) -> int:
        return int(self.cells.shape[1])

    @property
    def height(self) -> int:
        return int(self.cells.shape[0])

    def codes(self) -> set[int]:
        return {int(c) for c in np.unique(self.cells)}

    def color(self, code: int) -> tuple[int, int, int]:
        s = code ^ 1
        return self.palette[s], self.palette[256 + s], self.palette[512 + s]

    def body(self) -> bytes:
        return self.header + self.palette + rle_encode(self.cells)


def make_header(width: int, height: int) -> bytes:
    hdr = bytearray(HEADER_SIZE)
    struct.pack_into("<HHHH", hdr, 0, 0, 0, width - 1, height - 1)
    struct.pack_into("<H", hdr, 0x08, 1000)
    struct.pack_into("<H", hdr, 0x10, 1000)
    return bytes(hdr)


def make_palette(colors, codes) -> bytes:
    """Palette part with the colours of ``codes`` only (other slots 0), as KnitPaint writes it
    for a G0 lan-3 file. ``colors`` maps code -> (r, g, b) (dict or 256-entry sequence)."""
    plane = [bytearray(256) for _ in range(3)]
    for c in sorted(codes):
        rgb = colors[c]
        for k in range(3):
            plane[k][c ^ 1] = int(rgb[k])
    return b"".join(bytes(p) for p in plane) + bytes(256)


def new_dat(cells, colors) -> DatImage:
    """A new drawing (frame fits the grid, no Option Line), as the G0 lan-3 files."""
    arr = _check_cells(cells)
    return DatImage(
        header=make_header(arr.shape[1], arr.shape[0]),
        palette=make_palette(colors, {int(c) for c in np.unique(arr)}),
        cells=arr,
        compressed=True,
    )


# --------------------------------------------------------------------------- file I/O

def unwrap(data: bytes) -> tuple[bytes, bool]:
    """Body bytes of a .DAT file and whether it was LZSS-compressed."""
    if data[:len(SIG)] == SIG:
        if len(data) < WRAP_SIZE:
            raise DatFormatError("file ends inside the LZSS header")
        size = struct.unpack_from("<I", data, 0x40)[0]
        if size < IMAGE_OFFSET or size > MAX_BODY:
            raise DatFormatError(f"declared body size {size} out of range")
        body = lzss_decode(data[WRAP_SIZE:], size)
        if len(body) != size:
            raise DatFormatError(f"LZSS stream gives {len(body)} bytes, header says {size}")
        return body, True
    return bytes(data), False


def read_dat(data: bytes) -> DatImage:
    body, compressed = unwrap(data)
    if len(body) < IMAGE_OFFSET:
        raise DatFormatError("body shorter than header + palette")
    x0, y0, x1, y1 = struct.unpack_from("<HHHH", body, 0)
    if x1 < x0 or y1 < y0:
        raise DatFormatError("header frame is empty")
    cells = rle_decode(body[IMAGE_OFFSET:], x1 - x0 + 1, y1 - y0 + 1)
    return DatImage(
        header=body[:HEADER_SIZE],
        palette=body[HEADER_SIZE:IMAGE_OFFSET],
        cells=cells,
        compressed=compressed,
    )


def read_dat_file(path) -> DatImage:
    return read_dat(Path(path).read_bytes())


def write_dat(img: DatImage, *, literal: bool = False) -> bytes:
    """File bytes. ``img.compressed`` False writes the bare body (KnitPaint Compress OFF);
    ``literal`` writes an LZSS wrapper with literals only (G0 lan-3 file 3)."""
    body = img.body()
    if not img.compressed:
        return body
    stream = lzss_literal(body) if literal else lzss_encode(body)
    return SIG.ljust(0x40, b"\0") + struct.pack("<I", len(body)) + stream


def write_checked(img: DatImage, *, literal: bool = False) -> bytes:
    """:func:`write_dat`, then decode the bytes again and require the same body and cells."""
    data = write_dat(img, literal=literal)
    body, _ = unwrap(data)
    if body != img.body():
        raise AssertionError("body changed after LZSS round-trip")
    again = read_dat(data)
    if not np.array_equal(again.cells, img.cells):
        raise AssertionError("cells changed after round-trip")
    return data


# --------------------------------------------------------------------------- compare

Region = tuple[int, int, int, int]  # x, y (row from the top), width, height


@dataclass
class DatDiff:
    """Cell-by-cell comparison of two drawings (``a`` = source, ``b`` = result)."""

    same_size: bool
    header_same: bool
    palette_same: bool
    wrapper_same: bool
    changed: int = 0
    bbox: Region | None = None
    by_region: dict[str, int] = field(default_factory=dict)
    outside: int = 0
    code_changes: dict[str, int] = field(default_factory=dict)  # "old->new": count

    @property
    def only_inside_regions(self) -> bool:
        return self.same_size and self.header_same and self.palette_same and self.outside == 0

    def to_dict(self) -> dict:
        return {
            "same_size": self.same_size,
            "header_same": self.header_same,
            "palette_same": self.palette_same,
            "wrapper_same": self.wrapper_same,
            "changed": self.changed,
            "bbox": list(self.bbox) if self.bbox else None,
            "by_region": dict(self.by_region),
            "outside": self.outside,
            "code_changes": dict(self.code_changes),
            "only_inside_regions": self.only_inside_regions,
        }


def dat_diff(a: DatImage, b: DatImage, regions: dict[str, Region] | None = None) -> DatDiff:
    """Which cells differ, in which named region, and how many outside every region.

    Regions use the engine convention (x = needle from the left, y = row from the top).
    A cell in two regions counts in both; ``outside`` counts cells in none.
    """
    regions = regions or {}
    d = DatDiff(
        same_size=a.cells.shape == b.cells.shape,
        header_same=a.header == b.header,
        palette_same=a.palette == b.palette,
        wrapper_same=a.compressed == b.compressed,
    )
    if not d.same_size:
        return d
    diff = a.cells != b.cells
    d.changed = int(diff.sum())
    inside = np.zeros_like(diff)
    for name, (x, y, w, h) in regions.items():
        m = np.zeros_like(diff)
        m[max(y, 0):max(y + h, 0), max(x, 0):max(x + w, 0)] = True
        d.by_region[name] = int((diff & m).sum())
        inside |= m
    d.outside = int((diff & ~inside).sum())
    if d.changed:
        ys, xs = np.nonzero(diff)
        d.bbox = (int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1))
        pairs = Counter(zip(a.cells[diff].tolist(), b.cells[diff].tolist()))
        d.code_changes = {f"{o}->{n}": c for (o, n), c in sorted(pairs.items())}
    return d


# --------------------------------------------------------------------------- write into existing

def write_into(src: DatImage, x: int, y: int, patch, allowed_codes=None) -> DatImage:
    """Copy of ``src`` with ``patch`` written at needle ``x``, row ``y`` (from the top).

    ``patch`` is a 2D grid of codes; :data:`KEEP` (-1) leaves the source cell, so a text mask
    only touches the stitches of the letters. Every code written must already be used in the
    source (or be in ``allowed_codes``), so the palette stays as it is.
    """
    p = np.asarray(patch)
    if p.ndim != 2 or p.size == 0:
        raise ValueError("patch must be a non-empty 2D grid")
    h, w = p.shape
    if x < 0 or y < 0 or x + w > src.width or y + h > src.height:
        raise ValueError(f"region {x},{y} {w}x{h} is outside the {src.width}x{src.height} drawing")
    allowed = src.codes() if allowed_codes is None else {int(c) for c in allowed_codes}
    written = {int(c) for c in np.unique(p) if c != KEEP}
    bad = sorted(written - allowed)
    if bad:
        raise ValueError(f"codes {bad} are not used in the source drawing (allowed {sorted(allowed)})")
    cells = src.cells.copy()
    view = cells[y:y + h, x:x + w]
    mask = p != KEEP
    view[mask] = p[mask].astype(np.uint8)
    return DatImage(header=src.header, palette=src.palette, cells=cells, compressed=src.compressed)


def write_into_bytes(src_bytes: bytes, x: int, y: int, patch, allowed_codes=None) -> tuple[bytes, DatDiff]:
    """:func:`write_into` on file bytes. The output is decoded again and compared with the
    source; any change to header, palette, wrapper or a cell outside the region raises."""
    src = read_dat(src_bytes)
    out = write_into(src, x, y, patch, allowed_codes)
    data = write_checked(out)
    h, w = np.asarray(patch).shape
    report = dat_diff(src, read_dat(data), {"patch": (x, y, w, h)})
    if not (report.only_inside_regions and report.wrapper_same):
        raise AssertionError(f"write_into changed more than the region: {report.to_dict()}")
    return data, report


# --------------------------------------------------------------------------- BMP input (G0 path)

def read_bmp8(path) -> tuple[np.ndarray, list[tuple[int, int, int]]]:
    """8-bit BMP as (codes, 256 RGB colours); codes are the palette indices, unchanged."""
    d = Path(path).read_bytes()
    if len(d) < 54:
        raise DatFormatError("not a BMP or cut short")
    if d[:2] != b"BM" or struct.unpack_from("<H", d, 28)[0] != 8:
        raise DatFormatError("not an 8-bit BMP")
    if struct.unpack_from("<I", d, 30)[0] != 0:
        raise DatFormatError("compressed (RLE) BMP is not supported, save it uncompressed")
    off = struct.unpack_from("<I", d, 10)[0]
    hdr = struct.unpack_from("<I", d, 14)[0]
    w, h = struct.unpack_from("<ii", d, 18)
    if w <= 0 or h == 0:
        raise DatFormatError("bad BMP size")
    stride = (w + 3) // 4 * 4
    top_down = h < 0
    h = abs(h)
    if len(d) < off + stride * h:
        raise DatFormatError("BMP pixel data is cut short")
    rows = np.frombuffer(d, dtype=np.uint8, count=stride * h, offset=off).reshape(h, stride)[:, :w]
    cells = rows.copy() if top_down else rows[::-1].copy()
    base = 14 + hdr
    pal = [tuple(d[base + 4 * i:base + 4 * i + 3][::-1]) for i in range(256)]
    return cells, pal


# --------------------------------------------------------------------------- CLI

def _parse_region(text: str) -> tuple[str, Region]:
    name, _, spec = text.rpartition("=")
    vals = [int(v) for v in spec.split(",")]
    if len(vals) != 4:
        raise argparse.ArgumentTypeError("region is NAME=x,y,w,h")
    return name or f"r{vals[0]}_{vals[1]}", tuple(vals)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m engine.dat_io", description=f".DAT tools ({STATUS_LABEL})")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p_info = sub.add_parser("info", help="size, codes and colours of a .DAT")
    p_info.add_argument("file")
    p_diff = sub.add_parser("diff", help="cells that differ between two .DAT files (dat_diff)")
    p_diff.add_argument("a")
    p_diff.add_argument("b")
    p_diff.add_argument("--region", action="append", default=[], type=_parse_region,
                        help="NAME=x,y,w,h (x from the left, y from the top); repeatable")
    p_bmp = sub.add_parser("from-bmp", help="new .DAT from an 8-bit BMP (codes kept)")
    p_bmp.add_argument("bmp")
    p_bmp.add_argument("out")
    args = ap.parse_args(argv)

    if args.cmd == "info":
        img = read_dat_file(args.file)
        print(f"{args.file}: {img.width} x {img.height}, {'LZSS' if img.compressed else 'not compressed'}")
        for c in sorted(img.codes()):
            print(f"  code {c:3d}: {int((img.cells == c).sum()):7d} cells, RGB {img.color(c)}")
        return 0
    if args.cmd == "diff":
        rep = dat_diff(read_dat_file(args.a), read_dat_file(args.b), dict(args.region))
        for k, v in rep.to_dict().items():
            print(f"{k}: {v}")
        return 0 if rep.only_inside_regions else 1
    cells, pal = read_bmp8(args.bmp)
    data = write_checked(new_dat(cells, pal))
    Path(args.out).write_bytes(data)
    print(f"{args.out}: {cells.shape[1]} x {cells.shape[0]}, {len(data)} B ({STATUS_LABEL})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
