#!/usr/bin/env python3
"""One-off writer for Shima KnitPaint .DAT files (G0 lan 3). Not part of the app core.

Format (decoded from KnitPaint A-51 files, see docs/ky-thuat/03-dinh-dang-file.md 2.1-2.4):
  0x00  "SDS LZSS COMPRESS Ver 1.00" zero-padded to 0x40
  0x40  uint32 LE uncompressed size
  0x44  LZSS stream (Okumura: ring 4096 init 0, write ptr 4078, flags LSB first,
        1 = literal, 0 = match a,b: pos=a|((b&0xF0)<<4), len=(b&0x0F)+3);
        lzss_encode gives the same bytes as KnitPaint (tested in backend/tests/test_g0_write_dat.py)
  body: 512-byte header, 1024-byte palette (R,G,B planes + zeros; colour of code c at slot c^1),
        RLE image from 0x600 as [code,count] pairs, bottom row first, run<=255, no wrap across rows.

Usage:
  write_dat.py out_dir           builds the 2 G0 lan-3 files from samples/bmp
  write_dat.py --bmp in.bmp out.DAT   converts one 8-bit BMP (codes kept)
Every file is decoded again and compared byte by byte (body) and cell by cell before it is kept.
"""
import struct, sys, os

SIG = b"SDS LZSS COMPRESS Ver 1.00"
N, F, T = 4096, 18, 2

def read_bmp8(path):
    d = open(path, "rb").read()
    off = struct.unpack_from("<I", d, 10)[0]
    w, h = struct.unpack_from("<ii", d, 18)
    assert struct.unpack_from("<H", d, 28)[0] == 8 and h > 0
    rs = (w + 3) // 4 * 4
    rows = [list(d[off + (h - 1 - r) * rs: off + (h - 1 - r) * rs + w]) for r in range(h)]  # top row first
    pal = [tuple(d[54 + 4 * i:54 + 4 * i + 3][::-1]) for i in range(256)]
    return rows, pal

def rle_rows(rows):
    out = bytearray()
    for row in reversed(rows):  # bottom row first
        i = 0
        while i < len(row):
            j = i
            while j < len(row) and row[j] == row[i] and j - i < 255:
                j += 1
            out += bytes([row[i], j - i]); i = j
    return bytes(out)

def body(rows, pal):
    h, w = len(rows), len(rows[0])
    hdr = bytearray(512)
    struct.pack_into("<HHHH", hdr, 0, 0, 0, w - 1, h - 1)
    struct.pack_into("<H", hdr, 8, 1000); struct.pack_into("<H", hdr, 0x10, 1000)
    plane = [bytearray(256) for _ in range(3)]
    used = {c for row in rows for c in row}  # KnitPaint writes only the colours in use, other slots stay 0
    for c in sorted(used):
        for k in range(3):
            plane[k][c ^ 1] = pal[c][k]
    return bytes(hdr) + b"".join(bytes(p) for p in plane) + bytes(256) + rle_rows(rows)

def lzss_encode(data):
    """Okumura LZSS.C encoder (binary search tree), ring initialised with 0 instead of spaces.

    Byte-identical to the streams KnitPaint A-51 writes (checked on 12 workshop re-saves, G0 lan 2-3).
    Matches are searched in a buffer that already holds the look-ahead bytes, so overlapping
    matches decode to the same bytes the decoder rebuilds one by one.
    """
    nil = N
    text = bytearray(N + F - 1)
    lson = [nil] * (N + 1); rson = [nil] * (N + 257); dad = [nil] * (N + 1)
    match = [0, 0]  # position, length of the longest match found by the last insert

    def insert(r):
        cmp = 1; p = N + 1 + text[r]
        rson[r] = lson[r] = nil; match[1] = 0
        while True:
            if cmp >= 0:
                if rson[p] == nil:
                    rson[p] = r; dad[r] = p; return
                p = rson[p]
            else:
                if lson[p] == nil:
                    lson[p] = r; dad[r] = p; return
                p = lson[p]
            i = 1
            while i < F:
                cmp = text[r + i] - text[p + i]
                if cmp: break
                i += 1
            if i > match[1]:
                match[0], match[1] = p, i
                if i >= F: break
        # full-length match: node r replaces node p in the tree
        dad[r] = dad[p]; lson[r] = lson[p]; rson[r] = rson[p]
        dad[lson[p]] = r; dad[rson[p]] = r
        if rson[dad[p]] == p: rson[dad[p]] = r
        else: lson[dad[p]] = r
        dad[p] = nil

    def delete(p):
        if dad[p] == nil: return
        if rson[p] == nil: q = lson[p]
        elif lson[p] == nil: q = rson[p]
        else:
            q = lson[p]
            if rson[q] != nil:
                while rson[q] != nil: q = rson[q]
                rson[dad[q]] = lson[q]; dad[lson[q]] = dad[q]
                lson[q] = lson[p]; dad[lson[p]] = q
            rson[q] = rson[p]; dad[rson[p]] = q
        dad[q] = dad[p]
        if rson[dad[p]] == p: rson[dad[p]] = q
        else: lson[dad[p]] = q
        dad[p] = nil

    out = bytearray(); code = bytearray([0]); mask = 1
    s, r = 0, N - F
    look = min(F, len(data)); text[r:r + look] = data[:look]; nxt = look
    if look == 0:
        return b""
    for k in range(1, F + 1): insert(r - k)
    insert(r)
    while look > 0:
        if match[1] > look: match[1] = look
        if match[1] <= T:
            match[1] = 1; code[0] |= mask; code.append(text[r])
        else:
            pos, ln = match
            code += bytes([pos & 0xFF, ((pos >> 4) & 0xF0) | (ln - (T + 1))])
        mask = (mask << 1) & 0xFF
        if mask == 0:
            out += code; code = bytearray([0]); mask = 1
        last = match[1]; k = 0
        while k < last and nxt < len(data):
            delete(s); text[s] = data[nxt]
            if s < F - 1: text[s + N] = data[nxt]  # mirror so text[p + i] needs no wrap
            nxt += 1; s = (s + 1) & (N - 1); r = (r + 1) & (N - 1)
            insert(r); k += 1
        while k < last:
            k += 1
            delete(s); s = (s + 1) & (N - 1); r = (r + 1) & (N - 1)
            look -= 1
            if look: insert(r)
    if len(code) > 1:
        out += code
    return bytes(out)

def lzss_literal(data):
    out = bytearray()
    for k in range(0, len(data), 8):
        part = data[k:k + 8]
        out.append((1 << len(part)) - 1); out += part
    return bytes(out)

def lzss_decode(src, outlen):
    buf = bytearray(N); r = N - F; out = bytearray(); i = 0; flags = 0
    while len(out) < outlen and i < len(src):
        flags >>= 1
        if not flags & 0x100:
            flags = src[i] | 0xFF00; i += 1
            if i >= len(src): break
        if flags & 1:
            c = src[i]; i += 1; out.append(c); buf[r] = c; r = (r + 1) & (N - 1)
        else:
            a, b = src[i], src[i + 1]; i += 2
            pos = a | ((b & 0xF0) << 4); ln = (b & 0x0F) + T + 1
            for k in range(ln):
                c = buf[(pos + k) & (N - 1)]; out.append(c); buf[r] = c; r = (r + 1) & (N - 1)
    return bytes(out)

def build(rows, pal, literal=False):
    b = body(rows, pal)
    comp = lzss_literal(b) if literal else lzss_encode(b)
    return SIG.ljust(0x40, b"\0") + struct.pack("<I", len(b)) + comp

def decode(dat):
    assert dat[:len(SIG)] == SIG
    n = struct.unpack_from("<I", dat, 0x40)[0]
    b = lzss_decode(dat[0x44:], n)
    assert len(b) == n
    x0, y0, x1, y1 = struct.unpack_from("<HHHH", b, 0)
    w, h = x1 + 1, y1 + 1
    pal = {}
    for c in range(256):
        s = c ^ 1; pal[c] = (b[0x200 + s], b[0x300 + s], b[0x400 + s])
    px = []; p = 0x600
    while p < len(b):
        px += [b[p]] * b[p + 1]; p += 2
    assert len(px) == w * h, (len(px), w, h)
    rows = [px[(h - 1 - r) * w:(h - r) * w] for r in range(h)]
    return rows, pal

def write_checked(path, rows, pal, literal=False):
    dat = build(rows, pal, literal)
    b = body(rows, pal)
    assert lzss_decode(dat[0x44:], len(b)) == b, "body mismatch after LZSS round-trip"  # header/palette too, not only cells
    r2, p2 = decode(dat)
    assert r2 == rows, "pixel mismatch"
    used = {c for row in rows for c in row}
    assert all(p2[c] == pal[c] for c in used), "palette mismatch"
    open(path, "wb").write(dat)
    print(f"{os.path.basename(path)}: {len(rows[0])}x{len(rows)} codes {sorted(used)} {len(dat)} B, round-trip OK")

def make_a(rows_b, pal):
    """64x32, only codes 1..5: bg 1, border 2, mark 3, four blocks 2,3,4,5 (5th block slot left as bg)."""
    h, w = len(rows_b), len(rows_b[0])
    rows = [[1] * w for _ in range(h)]
    for x in range(w): rows[0][x] = rows[h - 1][x] = 2
    for y in range(h): rows[y][0] = rows[y][w - 1] = 2
    for x in range(2, 6): rows[2][x] = 3
    for y in range(2, 8): rows[y][2] = 3
    for k, code in enumerate((2, 3, 4, 5)):
        x0 = 8 + 10 * k
        for y in range(12, 30):
            for x in range(x0, x0 + 8): rows[y][x] = code
    return rows

if __name__ == "__main__":
    if sys.argv[1] == "--bmp":
        rows, pal = read_bmp8(sys.argv[2]); write_checked(sys.argv[3], rows, pal); sys.exit()
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    here = os.path.dirname(os.path.abspath(__file__))
    src = os.path.join(here, "..", "..", "samples", "bmp")
    rows_b, pal_b = read_bmp8(os.path.join(src, "calibration_8bit_idx1.bmp"))
    write_checked(os.path.join(out, "1_calibration_ma1-5.DAT"), make_a(rows_b, pal_b), pal_b)
    write_checked(os.path.join(out, "2_calibration_8bit_idx1.DAT"), rows_b, pal_b)
    write_checked(os.path.join(out, "3_calibration_ma1-5_literal.DAT"), make_a(rows_b, pal_b), pal_b, literal=True)
