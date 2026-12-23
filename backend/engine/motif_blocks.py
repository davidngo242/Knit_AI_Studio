"""Cut motif blocks out of old KnitPaint ``.DAT`` drawings, or out of a picture (motif_blocks).

A motif block is a small colour grid that the app tiles across a piece: ``cells[r][c]`` is a
colour index (0 = background, 1..k = motif yarns), ``colors`` the hex colour of each index as the
source showed it. Blocks feed the motif library (``app.library.motifs``), where a person names
them before they become searchable (c19: names and logos of customers stay out).

From a ``.DAT`` (status: thử nghiệm, chưa dệt kiểm chứng):

* only the needle bed of each piece is read (:func:`engine.dat_text.find_pieces` drops the
  Option Line columns);
* motif cells are the colour codes (101 and up: Jacquard colours 101..104 and the Package
  registered colours 2xx, docs/ky-thuat/03 s2.6). Relief made of front/back knit (1/2) is not cut;
* nearby motif cells are joined (gap of up to ``JOIN`` stitches) and each group is cut on its
  tight box; an all-over repeat is reduced to one tile (smallest exact period, both axes), with
  the phase chosen so the tile border holds as much background as possible;
* identical blocks are kept once with a count; every block gets a float report of the tile
  repeated 3 x 3 (floats across the repeat seam count).

From a picture: per-stitch colour vote (:func:`engine.color_vote.image_to_labels`, up to
``n_colors`` yarns), fit extra colours to the yarns without losing the outline, clean lone
stitches, then the same float report. Such a block is never knitted: label it so.

CLI::

    python -m engine.motif_blocks FILE_OR_FOLDER [...] -o OUT_DIR [--gauge 12G] [--max-side N]

``OUT_DIR`` gets ``blocks.json`` and one PNG preview per block.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from engine import dat_io
from engine.color_vote import image_to_labels
from engine.dat2png import palette_rgb
from engine.dat_io import DatImage, read_dat
from engine.denoise import remove_small_clusters
from engine.float_check import find_floats
from engine.quantize import delta_e, quantize_lab, rgb_to_lab
from engine.resample import resample_to_grid

COLOR_FROM = 101       # codes >= 101 are colour codes (Jacquard 101..104, Package 2xx)
JOIN = 2               # motif cells closer than this many stitches belong to one block
MIN_CELLS = 4          # smaller groups are specks, not motifs
MIN_SIDE = 3
MAX_SIDE = 200         # larger tiles are pictures, not repeat blocks
MAX_COLORS = 4         # background + 3 yarns, the most the app knits per row today
SPLIT_COLORS = 6       # colours split out of a picture before they are fitted to the yarns
OUTLINE_TOUCH = 0.2    # a patch with this share of its border on the background is part of the outline
CONTRAST = 30.0        # delta E from which a patch must stay visible inside the shape around it
DEFAULT_FLOAT = {"7G": 4, "12G": 6}  # presets/machines.json float_max_stitches (số tạm, chờ xưởng)
PRESETS = Path(__file__).resolve().parents[2] / "presets" / "machines.json"
DEFAULT_ASPECT = 67 / 47  # 12G course / wale per 10 cm in presets/machines.json (số tạm, chờ xưởng)


def float_limit(gauge: str | None) -> int:
    """``float_max_stitches`` of the gauge in presets/machines.json (pending_workshop numbers)."""
    g = gauge if gauge in DEFAULT_FLOAT else "12G"
    try:
        data = json.loads(PRESETS.read_text(encoding="utf-8"))
        for p in data.get("presets", []):
            if p.get("id") == g:
                return int(p["float_max_stitches"]["value"])
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return DEFAULT_FLOAT[g]


def aspect(gauge: str | None) -> float:
    """Mật độ hàng / mật độ kim của hồ sơ cỡ kim (số tạm, chờ xưởng).

    A stitch is wider than it is tall, so a shape that should keep its proportions in the knitted
    fabric needs this many rows per needle. Lives here (not in ``motif_shapes``, which imports this
    module) so :func:`from_image` can use it without a circular import.
    """
    try:
        for p in json.loads(PRESETS.read_text(encoding="utf-8")).get("presets", []):
            if p.get("id") == (gauge or "12G"):
                d = p["density_per_10cm"]
                return float(d["courses"]) / float(d["wales"])
    except (OSError, ValueError, KeyError, TypeError, ZeroDivisionError):
        pass
    return DEFAULT_ASPECT


@dataclass
class FloatReport:
    limit: int
    max_float: int
    runs_over: int
    ok: bool

    def to_dict(self) -> dict:
        return asdict(self)


def float_report(cells: np.ndarray, limit: int) -> FloatReport:
    """Floats of the block repeated 3 x 3, so a float across the repeat seam is counted."""
    tile = np.tile(np.asarray(cells, dtype=np.int16), (3, 3))
    runs = find_floats(tile, 0)
    longest = max((r.length for r in runs), default=0)
    over = sum(1 for r in runs if r.length > limit)
    return FloatReport(limit=limit, max_float=int(longest), runs_over=int(over), ok=over == 0)


@dataclass
class Block:
    cells: list[list[int]]
    colors: list[str]
    width: int
    height: int
    n_colors: int
    float: dict
    hash: str
    count: int = 1
    repeat: bool = False
    sources: list[dict] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


def block_hash(cells: np.ndarray) -> str:
    a = np.ascontiguousarray(cells, dtype=np.uint8)
    return hashlib.sha1(f"{a.shape}".encode() + a.tobytes()).hexdigest()[:16]


def _period(a: np.ndarray, axis: int) -> int:
    n = a.shape[axis]
    for p in range(1, n // 2 + 1):
        if axis == 0 and np.array_equal(a[p:], a[:-p]):
            return p
        if axis == 1 and np.array_equal(a[:, p:], a[:, :-p]):
            return p
    return n


def reduce_to_tile(cells: np.ndarray) -> tuple[np.ndarray, bool]:
    """Smallest exact repeat of ``cells``; ``(tile, True)`` when the region repeats at least twice."""
    py, px = _period(cells, 0), _period(cells, 1)
    if py == cells.shape[0] and px == cells.shape[1]:
        return cells, False
    tile = cells[:py, :px]
    motif = tile != 0
    # phase: start the tile on the row/column with the fewest motif cells (border on background)
    dy = int(np.argmin(motif.sum(axis=1))) if py < cells.shape[0] else 0
    dx = int(np.argmin(motif.sum(axis=0))) if px < cells.shape[1] else 0
    return np.roll(tile, (-dy, -dx), axis=(0, 1)), True


def _hex(rgb) -> str:
    return "#" + "".join(f"{int(v):02x}" for v in rgb[:3])


def _index_cells(sub: np.ndarray, design: np.ndarray) -> tuple[np.ndarray, list[int]]:
    """Codes → colour index: non-colour cells 0, colour codes 1..k by count (most common first)."""
    codes, counts = np.unique(sub[design], return_counts=True)
    order = [int(c) for _, c in sorted(zip(-counts, codes))]
    out = np.zeros(sub.shape, dtype=np.int16)
    for i, code in enumerate(order, start=1):
        out[(sub == code) & design] = i
    return out, order


def extract_from_dat(img: DatImage, *, gauge: str = "12G", max_side: int = MAX_SIDE,
                     source: str = "") -> list[Block]:
    """Motif blocks of one drawing, deduplicated (see module doc)."""
    from engine.dat_text import DatTextError, find_pieces

    try:
        pieces = find_pieces(img)
    except DatTextError:
        pieces = []
    pal = palette_rgb(img)
    limit = float_limit(gauge)
    found: dict[str, Block] = {}
    for pc in pieces:
        bed = pc.bed(img.cells).astype(np.int32)
        design = bed >= COLOR_FROM
        if int(design.sum()) < MIN_CELLS:
            continue
        plain = bed[~design & (bed > 0)]
        bg_code = int(np.bincount(plain).argmax()) if plain.size else 1
        k = 2 * JOIN + 1
        joined = cv2.dilate(design.astype(np.uint8), np.ones((k, k), np.uint8))
        n, labels, stats, _ = cv2.connectedComponentsWithStats(joined, connectivity=8)
        for lab in range(1, n):
            ys, xs = np.nonzero((labels == lab) & design)
            if ys.size < MIN_CELLS:
                continue
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            sub_design = design[y0:y1, x0:x1] & (labels[y0:y1, x0:x1] == lab)
            cells, order = _index_cells(bed[y0:y1, x0:x1], sub_design)
            if len(order) + 1 > MAX_COLORS:
                continue  # more yarns than a row can carry: a picture, not a block
            tile, rep = reduce_to_tile(cells)
            h, w = tile.shape
            if min(h, w) < MIN_SIDE or max(h, w) > max_side or not (tile != 0).any() or (tile != 0).all():
                continue
            hsh = block_hash(tile)
            src = {"file": source, "piece": pc.index, "x": int(pc.x + x0), "y": int(pc.y + y0),
                   "codes": [bg_code, *order]}
            if hsh in found:
                found[hsh].count += 1
                if len(found[hsh].sources) < 5:
                    found[hsh].sources.append(src)
                continue
            colors = [_hex(pal[bg_code])] + [_hex(pal[c]) for c in order]
            fr = float_report(tile, limit)
            found[hsh] = Block(cells=tile.astype(int).tolist(), colors=colors, width=int(w), height=int(h),
                               n_colors=len(colors), float=fr.to_dict(), hash=hsh, repeat=rep, sources=[src])
    return sorted(found.values(), key=lambda b: (-b.count, -b.width * b.height))


def _fit_yarns(grid: np.ndarray, palette: np.ndarray, keep: list[int]) -> np.ndarray:
    """Recolour the patches of dropped colours so the motif keeps its shape.

    ``keep[0]`` is the background. A patch on the outline joins the nearest motif yarn, never the
    background, so legs and wings stay. A patch enclosed by one yarn (eyes, windows) takes the
    nearest yarn other than that one when it stands out from it.
    """
    lab = rgb_to_lab(palette)
    gap = delta_e(lab[:, None], lab[None])
    out = np.where(np.isin(grid, keep), grid, -1)
    patches = []
    for c in range(len(palette)):
        if c not in keep:
            n, labels = cv2.connectedComponents((grid == c).astype(np.uint8), connectivity=8)
            patches += [(c, labels == i) for i in range(1, n)]
    # Large patches first: what they become is the surrounding of the small ones.
    for c, patch in sorted(patches, key=lambda x: -int(x[1].sum())):
        ring = cv2.dilate(patch.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & ~patch
        near = np.bincount(out[ring][out[ring] >= 0], minlength=len(palette))
        choices = keep[1:]
        if near[keep[0]] < OUTLINE_TOUCH * ring.sum():
            around = int(near.argmax())
            hidden = near.any() and gap[c, around] >= CONTRAST
            choices = [k for k in keep if not (hidden and k == around)]
        out[patch] = min(choices, key=lambda k: gap[c, k])
    return out


def _picture_cells(rgb: np.ndarray, needles: int, rows: int, n_colors: int) -> tuple[np.ndarray, np.ndarray]:
    """Colour grid of a picture and its palette, at most ``n_colors`` yarns used."""
    grid, palette = image_to_labels(rgb, needles, rows, max(n_colors, SPLIT_COLORS))
    if len(palette) < 2:
        # Too pale for the vote (light grey on white): plain k-means still splits shape and background.
        return quantize_lab(resample_to_grid(rgb, needles, rows), n_colors)
    if len(palette) <= n_colors:
        return grid, palette
    if n_colors == 2:
        keep = [0, 1]  # palette is sorted by stitch count: background and the main colour of the shape
    else:
        best = image_to_labels(rgb, needles, rows, n_colors)[1]
        keep = [i for i, c in enumerate(palette) if (best == c).all(axis=1).any()]
    return (_fit_yarns(grid, palette, keep), palette) if len(keep) > 1 else (grid, palette)


def from_image(rgb: np.ndarray, *, needles: int, rows: int | None = None, n_colors: int = 2,
               gauge: str = "12G", min_cluster: int = 2) -> Block:
    """A picture → one block of ``needles`` x ``rows`` stitches with up to ``n_colors`` yarns.

    ``rows`` defaults to the picture's aspect ratio times :func:`aspect` of the gauge (rows per
    needle for the same length of fabric), so the knitted motif keeps the picture's proportions;
    when that would pass ``MAX_SIDE`` rows, ``needles`` is lowered instead (the returned ``width``
    says how many were used), and a picture too tall even for 4 needles raises. An explicit ``rows``
    is only capped. The most common colour becomes index 0
    (background). Raises ValueError when the picture gives a single colour (no motif left).
    Status: from a picture, never knitted.
    """
    rgb = np.asarray(rgb)[..., :3].astype(np.uint8)
    if not (4 <= needles <= MAX_SIDE):
        raise ValueError(f"Số kim của khối phải từ 4 đến {MAX_SIDE}")
    if not (2 <= n_colors <= MAX_COLORS):
        raise ValueError(f"Số màu phải từ 2 đến {MAX_COLORS}")
    h0, w0 = rgb.shape[:2]
    if rows is None:
        per_needle = h0 / max(1, w0) * aspect(gauge)
        if round(needles * per_needle) > MAX_SIDE:
            needles = int(MAX_SIDE / per_needle)
            if needles < 4:
                raise ValueError(f"Hình quá cao so với bề ngang để giữ tỉ lệ trong {MAX_SIDE} hàng: "
                                 "cắt bớt chiều cao của ảnh")
        rows = max(4, round(needles * per_needle))
    rows = int(min(MAX_SIDE, max(4, rows)))
    grid, palette = _picture_cells(rgb, needles, rows, n_colors)
    grid = remove_small_clusters(grid, min_cluster) if min_cluster > 1 else grid
    counts = np.bincount(grid.ravel(), minlength=len(palette))
    order = [int(i) for i in np.argsort(-counts) if counts[i] > 0]
    if len(order) < 2:
        raise ValueError("Ảnh chỉ ra một màu nên không có hình: chọn ảnh có hình khác màu nền rõ hơn, "
                         "hoặc tăng số kim")
    remap = np.zeros(len(palette), dtype=np.int16)
    for new, old in enumerate(order):
        remap[old] = new
    cells = remap[grid]
    colors = [_hex(palette[i]) for i in order]
    fr = float_report(cells, float_limit(gauge))
    return Block(cells=cells.astype(int).tolist(), colors=colors, width=int(needles), height=int(rows),
                 n_colors=len(colors), float=fr.to_dict(), hash=block_hash(cells))


def preview_png(cells, colors: list[str], scale: int = 6) -> bytes:
    """PNG of the block, ``scale`` pixels per stitch."""
    a = np.asarray(cells, dtype=np.int64)
    pal = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in colors], dtype=np.uint8)
    rgb = pal[np.clip(a, 0, len(pal) - 1)]
    im = Image.fromarray(rgb, "RGB")
    if scale > 1:
        im = im.resize((a.shape[1] * scale, a.shape[0] * scale), Image.NEAREST)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return buf.getvalue()


def _dat_files(paths: list[str]) -> list[Path]:
    out: list[Path] = []
    for p in map(Path, paths):
        if p.is_dir():
            out += sorted(q for q in p.rglob("*") if q.is_file() and q.suffix.lower() == ".dat")
        elif p.is_file():
            out.append(p)
    return out


def extract_files(paths: list[str], *, gauge: str = "12G", max_side: int = MAX_SIDE) -> dict:
    """Blocks of many drawings, deduplicated across files; per-file errors are reported, not raised."""
    merged: dict[str, Block] = {}
    files = []
    for f in _dat_files(paths):
        try:
            img = read_dat(f.read_bytes())
            blocks = extract_from_dat(img, gauge=gauge, max_side=max_side, source=f.name)
            files.append({"file": f.name, "ok": True, "blocks": len(blocks)})
        except (OSError, dat_io.DatFormatError, ValueError) as e:
            files.append({"file": f.name, "ok": False, "error": str(e)})
            continue
        for b in blocks:
            if b.hash in merged:
                merged[b.hash].count += b.count
                merged[b.hash].sources = (merged[b.hash].sources + b.sources)[:5]
            else:
                merged[b.hash] = b
    blocks = sorted(merged.values(), key=lambda b: (-b.count, -b.width * b.height))
    return {"status": dat_io.STATUS_LABEL, "gauge": gauge, "files": files, "blocks": blocks}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m engine.motif_blocks", description=__doc__.split("\n\n")[0])
    ap.add_argument("paths", nargs="+", help=".DAT file(s) or folder(s)")
    ap.add_argument("-o", "--out", required=True, help="output folder")
    ap.add_argument("--gauge", default="12G", choices=sorted(DEFAULT_FLOAT))
    ap.add_argument("--max-side", type=int, default=MAX_SIDE)
    a = ap.parse_args(argv)
    res = extract_files(a.paths, gauge=a.gauge, max_side=a.max_side)
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    for i, b in enumerate(res["blocks"], start=1):
        (out / f"block-{i:03d}-{b.hash}.png").write_bytes(preview_png(b.cells, b.colors))
    data = {**res, "blocks": [b.to_dict() for b in res["blocks"]]}
    (out / "blocks.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    bad = sum(1 for f in res["files"] if not f["ok"])
    over = sum(1 for b in res["blocks"] if not b.float["ok"])
    print(f"{len(res['files'])} file, {bad} lỗi đọc; {len(res['blocks'])} khối (sau khi gộp trùng), "
          f"{over} khối có float vượt ngưỡng {float_limit(a.gauge)} mũi ({a.gauge}, số tạm). Trạng thái: {res['status']}.")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
