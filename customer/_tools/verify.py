"""Throwaway: re-check the claims of document 03 against pm.zip. Prints aggregates only."""
import collections
import math
import os
import re
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from datlib import *

z, fs = entries()
ext = lambda i: os.path.splitext(i.filename)[1].upper()
by = collections.defaultdict(list)
for i in fs:
    by[ext(i)].append(i)
print("entries", len(z.infolist()), "files", len(fs), "dirs", len(z.infolist()) - len(fs))
print("zip bytes", ZIP.stat().st_size, "unzipped", sum(i.file_size for i in fs))
for k, v in sorted(by.items()):
    print(" ", k, len(v), min(i.file_size for i in v), max(i.file_size for i in v))


def find_pieces(img):
    ml = img[:, :-38] == 20
    for k in range(1, 19):
        ml[:, : W - 38] &= img[:, 2 * k: W - 38 + 2 * k] == 20 - k
    mr = img[:, 2:-36] == 2  # index x = xR1
    for k in range(2, 20):
        mr &= img[:, 2 * (k - 1) + 2: 2 * (k - 1) + 2 + mr.shape[1]] == k + 1 if False else True
    base = img[:, : W - 38]
    mr = np.ones_like(base, dtype=bool)
    for k in range(2, 21):
        mr &= img[:, 2 * (k - 1): 2 * (k - 1) + W - 38] == k
    rows = collections.defaultdict(list)  # (xL, xR1) -> [y]
    for y in np.flatnonzero(ml.any(axis=1)):
        ls = np.flatnonzero(ml[y])
        rs = np.flatnonzero(mr[y])
        for xl in ls:
            cand = rs[rs >= xl + 40]
            if len(cand):
                rows[(int(xl), int(cand[0]))].append(int(y))
    pieces = []
    for key, ys in rows.items():
        start = prev = ys[0]
        for y in ys[1:] + [None]:
            if y != prev + 1 if y is not None else True:
                pieces.append((key, start, prev))
                start = y
            prev = y if y is not None else prev
    return pieces


L = collections.defaultdict(collections.Counter)
R = collections.defaultdict(collections.Counter)
codes = collections.Counter()
per_file = []
npieces = nrows = stop_pieces = width_ok = blank_ok = l12ok = l12n = r9ok = r9n = 0
stop_pos = collections.Counter()
pals, hdrs, sizes = set(), set(), []
for e in sorted(by[".DAT"], key=lambda i: i.filename):
    raw = z.read(e)
    data, img, total, rmin, crossing = read_dat(raw)
    sizes.append(len(data))
    pals.add(data[0x200:0x600])
    hdrs.add(data[:0x200])
    print(e.filename, "lzss", raw.startswith(MAGIC), len(raw), "->", len(data), "declared ok",
          len(data) == int.from_bytes(raw[0x40:0x44], "little"), "pixels ok", img is not None, "rmin", rmin, "crossing", crossing,
          "pad0", not any(data[0x500:0x600]))
    pcs = find_pieces(img)
    mine = set()
    for (xl, xr), y0, y1 in pcs:
        npieces += 1
        a = img[y0:y1 + 1]
        nrows += len(a)
        for k in range(1, 21):
            L[k].update(a[:, xl + 38] if k == 1 else a[:, xl + (20 - k) * 2 + 1])
            R[k].update(a[:, xr] if k == 1 else a[:, xr + (k - 1) * 2 + 1])
        l11, l12 = a[:, xl + 19].astype(int), a[:, xl + 17].astype(int)
        m = (l11 != 0) | (l12 != 0)
        l12n += int(m.sum()); l12ok += int((l12[m] == l11[m] + 10).sum())
        r5, r9 = a[:, xr + 9], a[:, xr + 17]
        r9n += int((r5 == 1).sum()); r9ok += int(((r5 == 1) & (r9 == 1)).sum())
        bed = a[:, xl + 40: xr]
        u, c = np.unique(bed, return_counts=True)
        for uu, cc in zip(u, c):
            if uu:
                codes[int(uu)] += int(cc); mine.add(int(uu))
        if (bed == 13).any():
            stop_pieces += 1
            cols = np.flatnonzero((bed == 13).any(axis=0))
            stop_pos[(int(cols[0]), int(bed.shape[1] - 1 - cols[-1]))] += 1
        if y1 + 2 < H:
            blank_ok += int(not img[y1 + 1, xl:xr + 40].any())
            ones = np.flatnonzero(img[y1 + 2, xl:xr + 40] == 1)
            width_ok += int(len(ones) == bed.shape[1] + 1)
    per_file.append(mine)
print("unpacked", min(sizes), max(sizes), "palettes", len(pals), "headers", len(hdrs))
print("header nonzero", [(i, b) for i, b in enumerate(next(iter(hdrs))) if b])
print("pieces", npieces, "rows", nrows, "blank row above", blank_ok, "width row", width_ok)
for name, t in (("L", L), ("R", R)):
    for k in range(1, 21):
        c = t[k]
        if set(map(int, c)) != {0}:
            print(f" {name}{k}", [(int(v), n) for v, n in c.most_common(14)])
    print(name, "all-zero", [k for k in range(1, 21) if set(map(int, t[k])) == {0}])
print("L12=L11+10", l12ok, "/", l12n, " R9 where R5=1", r9ok, "/", r9n)
print("bed codes", len(codes), codes.most_common())
print("in all 12 files", sorted(set.intersection(*per_file)))
print("pieces with code 13", stop_pieces, stop_pos.most_common(5))

# other formats
fl = [z.read(i) for i in by[".FLS"]]
print("fls identical", len(set(fl)) == 1, len(fl[0]))
print("fls tags", re.findall(r"[^\n]*(?:SES|Carrier|Gage|Gauge|BedSize|Machine)[^\n]*", fl[0].decode("cp932", "replace"))[:12])
grp = [z.read(i) for i in by[".GRP"]]
print("grp nonzero", {tuple((i, b) for i, b in enumerate(g) if b) for g in grp})
print("pid magic", {b"PICTURE DIRECTORY 01.00" in z.read(i)[:64] for i in by[".PID"]})
seq = [z.read(i) for i in by[".SEQ"]]
print("seq start", sum(s.startswith(b"START\r\n") for s in seq), "I=1/T=1", sum(b"I=1\t" in s and b"T=1\t" in s for s in seq),
      "copyright", sum(b"Copyright SHIMA SEIKI KNICAD" in s for s in seq), "REPEAT", sum(b"REPEAT=" in s for s in seq),
      "tail 10xFF", sum(s.endswith(b"\xff" * 10) for s in seq))
q = {i.filename.split("/", 1)[1]: z.read(i) for i in by[".QFD"]}
print("qfd REV4", all(b"AUTOMATIC SETTINGS REV  4." in v[:32] for v in q.values()), "QFD4 chunks", {v.count(b"QFD4") for v in q.values()})
ks = sorted(q)
for a in range(len(ks)):
    for b in range(a + 1, len(ks)):
        d = [i for i in range(len(q[ks[a]])) if q[ks[a]][i] != q[ks[b]][i]]
        print(" ", ks[a], "vs", ks[b], len(d), [hex(i) for i in d[:3]])


def entropy(b):
    c = np.bincount(np.frombuffer(b, np.uint8), minlength=256)
    p = c[c > 0] / len(b)
    return float(-(p * np.log2(p)).sum())


mc = [i for k in (".000", ".2026", ".999", ".666", ".CHUADAO") for i in by[k]]
print("machine files", len(mc))
g = collections.defaultdict(list)
for i in mc:
    b = z.read(i)
    env = b.startswith(b"START") and b"I=0\t" in b[:200] and b"T=0\t" in b[:200] and b"Copyright SHIMA SEIKI KNICAD" in b
    kind = "C" if ext(i) != ".000" else ("A" if not any(b[0x20:0x200]) else "B")
    g[kind].append((env, entropy(b), b[0x12B:0x132].hex(), b.endswith(b"\xff" * 10), b, i.filename))
for k, v in sorted(g.items()):
    print(" group", k, len(v), "envelope", sum(x[0] for x in v), "entropy %.2f-%.2f" % (min(x[1] for x in v), max(x[1] for x in v)),
          "tailFF", sum(x[3] for x in v), "at12B", collections.Counter(x[2][:8] for x in v).most_common(4))
dens = collections.defaultdict(set)
allv = []
for env, en, tag, tail, b, name in g["C"]:
    recs = re.findall(rb"\x80(.)\x10(.)\x11(.)\x12(.)\x13(.)\x20(.)\x21(.)\x22(.)\x23(.)", b, re.S)
    for r in recs:
        n = r[0][0]
        vals = tuple(x[0] for x in r[1:])
        allv += vals
        dens[n].add(vals)
print("density records numbers", sorted(dens)[:40], "value range", (min(allv), max(allv)) if allv else None)
for n in (9, 10, 11):
    print(" #%d" % n, sorted(dens.get(n, []))[:4])
five = {x[5].split("/")[-1]: [r[1][0] for r in re.findall(rb"\x80(\x05)\x10(.)\x11.\x12.\x13.\x20.\x21.\x22.\x23.", x[4], re.S)] for x in g["C"] if "AT04-B5" in x[5]}
print(" AT04-B5 #05", five)
