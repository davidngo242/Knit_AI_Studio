import sys, contextlib, io, collections
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
with contextlib.redirect_stdout(io.StringIO()):
    from verify import *
e = next(i for i in by[".DAT"] if i.filename.endswith("MAU 1.DAT"))
data, img, *_ = read_dat(z.read(e))
for (xl, xr), y0, y1 in sorted(find_pieces(img), key=lambda p: p[1])[:5]:
    print("piece xl", xl, "bedW", xr - xl - 40, "y", y0, y1)
    for y in (y1 + 1, y1 + 2):
        s = img[y, xl - 5: xr + 45]
        nz = np.flatnonzero(s)
        print("  row", y - y1, "first/last rel bed", (int(nz[0]) - 45, int(nz[-1]) - 45) if len(nz) else None, collections.Counter(s[nz].tolist()).most_common(4))
    print("  below", [int((img[y0 - k, xl - 5:xr + 45] != 0).sum()) for k in (1, 2, 3)])
