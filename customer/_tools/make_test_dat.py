"""Throwaway G0 step A2: write one tiny EXPERIMENTAL .DAT (raw and LZSS) to try opening in KnitPaint.
Not a knitting program: no cast-on, no cast-off. Do not run on a machine."""
import struct
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from datlib import *

OUT = Path(__file__).resolve().parents[1] / "_out"
z, fs = entries()
ref = unwrap(z.read(next(i for i in fs if i.filename.endswith("MAU 1.DAT"))))

head = bytearray(0x200)
struct.pack_into("<4H", head, 0, 0, 0, W - 1, H - 1)
struct.pack_into("<H", head, 0x08, 1000)
struct.pack_into("<H", head, 0x10, 1000)
palette = ref[0x200:0x500] + bytes(0x100)

BW, BH, XL, Y0 = 40, 40, 2000, 100
xr = XL + 40 + BW
img = np.zeros((H, W), np.uint8)

bed = np.ones((BH, BW), np.uint8)      # code 1 = front knit; row 0 = bottom
bed[8:32, 10:14] = 2                    # letter F in code 2: upright and not mirrored when read correctly
bed[28:32, 10:30] = 2
bed[19:23, 10:24] = 2
img[Y0:Y0 + BH, XL + 40:xr] = bed

for r in range(BH):
    y = Y0 + r
    left = {7: 13, 11: 4, 12: 14}
    right = {2: 102, 3: 5, 6: 5, 11: 1}
    direction = 6 if r % 2 == 0 else 7
    for k in range(2, 21):
        xl_k = XL + (20 - k) * 2
        img[y, xl_k], img[y, xl_k + 1] = k, left.get(k, 0)
        xr_k = xr + (k - 1) * 2
        img[y, xr_k], img[y, xr_k + 1] = k, right.get(k, 0)
    img[y, XL + 38] = direction          # L1
    img[y, xr] = direction               # R1
img[Y0 + BH + 1, XL + 39:xr] = 1        # width row: BW + 1 pixels of code 1

raw = bytes(head) + palette + rle_encode(img)
assert head == ref[:0x200], "header differs from the workshop file"
OUT.mkdir(exist_ok=True)
for name, blob in (("KNITAI-A2-RAW.DAT", raw), ("KNITAI-A2-LZSS.DAT", wrap(raw))):
    (OUT / name).write_bytes(blob)
    data, back, total, rmin, crossing = read_dat((OUT / name).read_bytes())
    assert data == raw and np.array_equal(back, img) and total == W * H and crossing == 0
    print(OUT / name, len(blob), "round-trip OK")

# encoder sanity on a real file: decode, re-encode, decode again
big = wrap(ref)
assert unwrap(big) == ref
print("re-encode MAU 1 round-trip OK", len(big))

from PIL import Image
view = img[Y0 - 2:Y0 + BH + 4, XL - 2:xr + 42][::-1]
rgb = np.frombuffer(palette, np.uint8)[:768].reshape(3, 256).T[view ^ 1]  # palette is stored pair-swapped
Image.fromarray(rgb).resize((view.shape[1] * 8, view.shape[0] * 8), Image.NEAREST).save(OUT / "KNITAI-A2-preview.png")
