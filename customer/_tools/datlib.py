"""Throwaway helpers for the KnitPaint .DAT checks (G0). Not part of the app."""
import io
import struct
import zipfile
from pathlib import Path

import numpy as np

ZIP = Path(__file__).resolve().parents[1] / "pm.zip"
MAGIC = b"SDS LZSS COMPRESS Ver 1.00"
W, H = 4096, 8192
N, R0, F, THR = 4096, 0xFEE, 18, 2


def entries():
    z = zipfile.ZipFile(ZIP)
    return z, [i for i in z.infolist() if not i.is_dir()]


def lzss_decode(src, size):
    ring = bytearray(N)
    r, i, flags, out = R0, 0, 0, bytearray()
    n = len(src)
    while len(out) < size and i < n:
        flags >>= 1
        if not flags & 0x100:
            flags = src[i] | 0xFF00
            i += 1
        if flags & 1:
            c = src[i]
            i += 1
            out.append(c)
            ring[r] = c
            r = (r + 1) & (N - 1)
        else:
            a, b = src[i], src[i + 1]
            i += 2
            pos = a | ((b & 0xF0) << 4)
            for k in range((b & 0x0F) + THR + 1):
                c = ring[(pos + k) & (N - 1)]
                out.append(c)
                ring[r] = c
                r = (r + 1) & (N - 1)
    return bytes(out), i


def lzss_encode(data):
    """Greedy Okumura encoder. Matches only reference bytes already emitted (or the zeroed ring)."""
    buf = bytes(N) + data  # position p in buf lives at ring index (R0 + p - N) % N
    p, end = N, len(buf)
    out = bytearray()
    heads = {}
    for q in range(F, N):  # index the initial zero window
        heads.setdefault(buf[q:q + 3], []).append(q)
    while p < end:
        flags, chunk = 0, bytearray()
        for bit in range(8):
            if p >= end:
                break
            best, bpos = 0, 0
            limit = min(F, end - p)
            if limit > THR:
                for q in reversed(heads.get(buf[p:p + 3], [])[-32:]):
                    if p - q > N - F:
                        continue
                    k = 0
                    while k < limit and buf[q + k] == buf[p + k]:
                        k += 1
                    if k > best:
                        best, bpos = k, q
                        if k == limit:
                            break
            if best > THR:
                idx = (R0 + bpos - N) & (N - 1)
                chunk += bytes((idx & 0xFF, ((idx >> 4) & 0xF0) | (best - THR - 1)))
                step = best
            else:
                flags |= 1 << bit
                chunk.append(buf[p])
                step = 1
            for q in range(p, p + step):
                heads.setdefault(buf[q:q + 3], []).append(q)
            p += step
        out.append(flags)
        out += chunk
    return bytes(out)


def unwrap(raw):
    if not raw.startswith(MAGIC):
        return raw
    size = struct.unpack_from("<I", raw, 0x40)[0]
    return lzss_decode(raw[0x44:], size)[0]


def wrap(data):
    return MAGIC + bytes(0x40 - len(MAGIC)) + struct.pack("<I", len(data)) + lzss_encode(data)


def rle_decode(body):
    a = np.frombuffer(body, np.uint8)
    codes, runs = a[0::2], a[1::2].astype(np.int64)
    ends = np.cumsum(runs)
    crossing = int(np.sum((ends - runs) // W != (ends - 1) // W))
    return np.repeat(codes, runs), int(ends[-1]), int(runs.min()), crossing


def rle_encode(img):
    out = bytearray()
    for row in img:
        cut = np.flatnonzero(np.diff(row)) + 1
        starts = np.concatenate(([0], cut))
        lens = np.diff(np.concatenate((starts, [len(row)])))
        for s, ln in zip(starts, lens):
            c, ln = int(row[s]), int(ln)
            while ln:
                k = min(ln, 255)
                out += bytes((c, k))
                ln -= k
    return bytes(out)


def read_dat(raw):
    data = unwrap(raw)
    px, total, rmin, crossing = rle_decode(data[0x600:])
    return data, px.reshape(H, W) if total == W * H else None, total, rmin, crossing
