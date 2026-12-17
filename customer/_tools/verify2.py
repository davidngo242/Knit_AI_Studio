import collections, re, sys, contextlib, io
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
with contextlib.redirect_stdout(io.StringIO()):
    from verify import *

h = collections.Counter(); small = []; tot = collections.Counter(); wd = collections.Counter(); st = collections.Counter(); real_rows = collections.Counter()
for e in by[".DAT"]:
    data, img, *_ = read_dat(z.read(e))
    for (xl, xr), y0, y1 in find_pieces(img):
        bed = img[y0:y1 + 1, xl + 40: xr]
        n = y1 - y0 + 1
        kind = "short" if n <= 3 else "long"
        tot[kind] += 1; real_rows[kind] += n
        st[kind] += int((bed == 13).any())
        if n <= 3: small.append((n, bed.shape[1]))
        if y1 + 2 < H:
            ones = np.flatnonzero(img[y1 + 2] == 1)
            row = img[y1 + 2, xl + 40: xr]
            m = int((row == 1).sum())
            wd[(kind, m - bed.shape[1])] += 1
print("pieces", tot, "rows", real_rows, "with13", st)
print("short sizes", collections.Counter(small).most_common(6))
print("width row: count(1 in bed) - bedW", wd.most_common(8))
for k, v in g.items():
    for x in v[:1]:
        pass
allm = [(x[5], x[4]) for v in g.values() for x in v]
for tag in (b"\x80\x00\x02\xf6", b"\x80\x00\x02\xd4\x03\x03\x80"):
    hit = [n for n, b in allm if tag in b]
    print(tag.hex(), len(hit), collections.Counter(n.rsplit(".", 1)[-1] for n in hit), "offsets", collections.Counter(b.find(tag) for n, b in allm if tag in b).most_common(3))
a = [(n, b) for n, b in allm if re.search(r"/(MAU ?[13]/|M1-)|MAU [13]/", n) or n.split("/")[-1].startswith("M1")]
print("dirs of .000", collections.Counter(n.split("/")[1] for n, b in allm if n.endswith(".000")))
print("zero 0x20-0x1ff", sum(not any(b[0x20:0x200]) for n, b in allm), "CR-only", sum(b.count(b"\r") > 50 and b.count(b"\r\n") < 20 for n, b in allm))
codes_c = collections.defaultdict(dict)
for x in g["C"]:
    recs = re.findall(rb"\x80(.)\x10(.)\x11(.)\x12(.)\x13(.)\x20(.)\x21(.)\x22(.)\x23(.)", x[4], re.S)
    style = x[5].split("/")[-1].split("-")[0]
    d = {r[0][0]: tuple(y[0] for y in r[1:]) for r in recs[::-1]}
    print(style, x[5].rsplit(".", 1)[-1], len(recs), "#9", sorted(set(d.get(9, ()))), "#10", sorted(set(d.get(10, ()))), "#11", sorted(set(d.get(11, ()))),
          "range", (min(min(v) for v in d.values()), max(max(v) for v in d.values())) if d else None,
          "below44", sorted(k for k, v in d.items() if min(v) < 44))
