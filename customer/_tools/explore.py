import sys
import numpy as np
sys.path.insert(0, str(__import__("pathlib").Path(__file__).parent))
from datlib import *

z, fs = entries()
e = next(i for i in fs if i.filename.endswith("MAU 1.DAT"))
raw = z.read(e)
data, img, total, rmin, crossing = read_dat(raw)
print("size", len(raw), "->", len(data), "pixels", total, "crossing", crossing)
print("hdr nonzero", [(i, data[i]) for i in range(512) if data[i]])
nz = np.flatnonzero(img.any(axis=1))
print("rows", nz.min(), nz.max(), len(nz))
blocks = np.split(nz, np.flatnonzero(np.diff(nz) > 1) + 1)
print([(int(b[0]), int(b[-1])) for b in blocks])
for y in list(blocks[0][:3]) + [blocks[0][len(blocks[0]) // 2], blocks[0][-1]] + list(blocks[1][:2]):
    row = img[y]
    cut = np.flatnonzero(np.diff(row)) + 1
    s = np.concatenate(([0], cut))
    l = np.diff(np.concatenate((s, [W])))
    print(y, [(int(a), int(row[a]), int(b)) for a, b in zip(s, l) if row[a]][:90])
