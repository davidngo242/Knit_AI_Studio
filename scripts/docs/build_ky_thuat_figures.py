"""Build the figures of docs/ky-thuat/ into docs/ky-thuat/hinh/.

Usage (from the repo root, backend requirements installed): python scripts/docs/build_ky_thuat_figures.py
Every data figure is drawn from real inputs: machine photos in docs/thong-so-may/, the repo's
BMP samples, or the output of backend/engine/ on the inputs written below. Schematic figures
(V-bed, .DAT row) are labelled as schematics in the Markdown captions.
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
OUT = ROOT / "docs" / "ky-thuat" / "hinh"
PHOTOS = ROOT / "docs" / "thong-so-may" / "weihuan-wsg122sv" / "anh-man-hinh-2026-12-03"

from engine.denoise import mode_filter_preserve_lines, remove_small_clusters  # noqa: E402
from engine.float_check import find_floats  # noqa: E402
from engine.quantize import enforce_row_color_limit, quantize_lab  # noqa: E402
from engine.resample import grid_size_for_image, resample_to_grid  # noqa: E402
from engine.shaping import Density, Measurements, Rules, plan_body, plan_sleeve  # noqa: E402

FONT = "font-family:Segoe UI,Arial,sans-serif"


def save_svg(name: str, svg: str) -> None:
    (OUT / name).write_text(svg, encoding="utf-8")


def photos() -> None:
    """Machine screen photos, rotated upright (the phone held them sideways) and downsized."""
    for src, dst in [("01-khoi-dong.jpg", "may-01-khoi-dong.jpg"), ("03-sequential-knit.jpg", "may-03-seq.jpg"),
                     ("05-y-carr-pos.jpg", "may-05-y-carr-pos.jpg"), ("06-pat-development.jpg", "may-06-pat-dev.jpg"),
                     ("07-speed.jpg", "may-07-speed.jpg")]:
        im = Image.open(PHOTOS / src).convert("RGB").transpose(Image.Transpose.ROTATE_270)
        im.thumbnail((720, 720))
        im.save(OUT / dst, quality=72, optimize=True)


def grid_png(grid: np.ndarray, pal: np.ndarray, cell: int, flip: bool = True) -> Image.Image:
    """flip=True: row 0 = first knitted row, drawn at the bottom. flip=False: row 0 at the top (image order)."""
    rgb = pal[grid].astype(np.uint8)
    im = Image.fromarray(rgb[::-1] if flip else rgb)
    return im.resize((im.width * cell, im.height * cell), Image.Resampling.NEAREST)


def bmp_samples() -> None:
    for f, cell in [("polo_collar_12g_8bit", 4), ("jacquard_7g_8bit", 5)]:
        im = Image.open(ROOT / "samples" / "bmp" / f"{f}.bmp").convert("RGB")
        im.resize((im.width * cell, im.height * cell), Image.Resampling.NEAREST).save(OUT / f"mau-{f}.png", optimize=True)


def pipeline() -> None:
    """Run the real engine steps on a synthetic test picture and save the stages side by side."""
    w, h = 360, 300
    img = Image.new("RGB", (w, h), (178, 34, 52))
    d = ImageDraw.Draw(img)
    d.ellipse((60, 40, 300, 260), fill=(245, 240, 230))
    d.polygon([(180, 70), (215, 150), (300, 150), (230, 200), (255, 280), (180, 230), (105, 280), (130, 200),
               (60, 150), (145, 150)], fill=(24, 44, 92))
    d.rectangle((0, 0, w, 18), fill=(240, 196, 40))
    img = img.filter(ImageFilter.GaussianBlur(1.2))
    arr = np.asarray(img).astype(np.int16)
    rng = np.random.default_rng(7)
    arr = np.clip(arr + rng.normal(0, 18, arr.shape), 0, 255).astype(np.uint8)  # camera-like noise

    needles = 72
    _, rows = grid_size_for_image(w, h, needles, 28, 40)  # preset 7G density (provisional)
    small = resample_to_grid(arr, needles, rows)
    grid, pal = quantize_lab(small, 4, seed=0)
    grid2 = enforce_row_color_limit(grid, pal, 3)
    clean = mode_filter_preserve_lines(remove_small_clusters(grid2, 3))
    floats = find_floats(clean, 4)

    cell = 4
    stages = [Image.fromarray(arr).resize((needles * cell, rows * cell)),
              Image.fromarray(small).resize((needles * cell, rows * cell), Image.Resampling.NEAREST),
              grid_png(grid, pal, cell, flip=False),
              grid_png(clean, pal, cell, flip=False)]
    last = stages[-1].copy()
    dr = ImageDraw.Draw(last)
    for f in floats:  # rows here are in image order (row 0 at the top), as passed to the engine
        dr.rectangle((f.start * cell, f.row * cell, (f.start + f.length) * cell - 1, (f.row + 1) * cell - 1),
                     outline=(255, 0, 0), width=1)
    stages[-1] = last
    gap = 16
    W = sum(s.width for s in stages) + gap * (len(stages) - 1)
    canvas = Image.new("RGB", (W, stages[0].height), (255, 255, 255))
    x = 0
    for s in stages:
        canvas.paste(s, (x, 0))
        x += s.width + gap
    canvas.save(OUT / "pipeline-engine.png", optimize=True)
    (OUT / "pipeline-engine.txt").write_text(
        f"needles={needles} rows={rows} colours_after_quantize={len(pal)} floats_over_4={len(floats)}\n", encoding="utf-8")


def float_example() -> None:
    a, b = 0, 1
    rows = [
        [a, a, b, b, b, b, b, b, a, a, b, b, a, a, a, a],
        [a, b, b, a, a, b, b, a, a, b, b, a, a, b, b, a],
        [a, a, a, a, b, b, b, b, b, b, b, a, a, a, a, a],
    ]
    grid = np.array(rows)
    runs = find_floats(grid, 4)
    c, top = 26, 34
    W = grid.shape[1] * c + 140
    H = grid.shape[0] * c + top + 40
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" style="{FONT};font-size:13px">']
    s.append(f'<text x="0" y="16" fill="#1c2530">Kim 0 → {grid.shape[1]-1}. Ô đỏ viền: đoạn float dài hơn Lmax = 4 do engine (K8) tìm ra</text>')
    cols = {a: "#1f3a6b", b: "#f2efe6"}
    for y, row in enumerate(rows):
        for x, v in enumerate(row):
            s.append(f'<rect x="{x*c}" y="{top+y*c}" width="{c-2}" height="{c-2}" fill="{cols[v]}" stroke="#9aa5b1" stroke-width=".5"/>')
        found = [r for r in runs if r.row == y]
        label = "; ".join(f"màu {'navy' if r.color == a else 'kem'} trôi {r.length} kim" for r in found) or "không có float > 4"
        s.append(f'<text x="{grid.shape[1]*c+8}" y="{top+y*c+17}" fill="#1c2530">Hàng {y}: {label}</text>')
    for r in runs:
        s.append(f'<rect x="{r.start*c-1}" y="{top+r.row*c-1}" width="{r.length*c}" height="{c}" fill="none" stroke="#d11" stroke-width="2.5"/>')
    s.append('</svg>')
    svg = "\n".join(s).replace(f'viewBox="0 0 {W} {H}"', f'viewBox="0 0 {W+260} {H}"')
    save_svg("float-k8.svg", svg)


def shaping() -> None:
    d = Density(28, 40)  # preset 7G density, provisional
    m, r = Measurements(), Rules()
    pieces = [plan_body(m, d, r, front=True), plan_body(m, d, r, front=False), plan_sleeve(m, d, r)]
    sx, sy, gap = 1.6, 0.9, 40
    widths = [p.widest * sx for p in pieces]
    H = max(p.total_rows for p in pieces) * sy
    W = sum(widths) + gap * 2 + 150
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -30 {W:.0f} {H+60:.0f}" style="{FONT};font-size:11px">']
    x0 = 0.0
    for p, w in zip(pieces, widths):
        path = []
        for row, segs in enumerate(p.profile):
            y = H - (row + 1) * sy
            for a0, a1 in segs:
                path.append(f'M{x0+a0*sx:.1f},{y:.1f}h{(a1-a0)*sx:.1f}v{sy:.2f}h{-(a1-a0)*sx:.1f}z')
        s.append(f'<path d="{"".join(path)}" fill="#1f5f99"/>')
        s.append(f'<text x="{x0:.0f}" y="-14" fill="#1c2530">{p.label}</text>')
        s.append(f'<text x="{x0:.0f}" y="{H+18:.0f}" fill="#5a6675">{p.cast_on} kim lên, {p.total_rows} hàng, rộng nhất {p.widest}</text>')
        x0 += w + gap
    s.append('</svg>')
    save_svg("tinh-dang-size-m.svg", "\n".join(s))


def dat_row() -> None:
    parts = [("lề 10", 10, "#eef1f4"), ("Option Line trái L20…L1 (20 cột × 2 pixel)", 40, "#e3eef8"),
             ("đệm 4", 4, "#eef1f4"), ("13", 1, "#fdf0d9"), ("vùng kim (mã mũi)", 60, "#e2f3e8"),
             ("13", 1, "#fdf0d9"), ("đệm 4", 4, "#eef1f4"), ("Option Line phải R1…R20 (20 cột × 2 pixel)", 40, "#e3eef8"),
             ("lề 10", 10, "#eef1f4")]
    unit, x, h = 7.2, 0.0, 46
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {sum(p[1] for p in parts)*unit:.0f} 150" style="{FONT};font-size:12px">']
    for i, (name, n, col) in enumerate(parts):
        w = n * unit
        s.append(f'<rect x="{x:.1f}" y="40" width="{w:.1f}" height="{h}" fill="{col}" stroke="#5a6675"/>')
        if n >= 10:
            s.append(f'<text x="{x+w/2:.1f}" y="68" text-anchor="middle" fill="#1c2530">{"lề" if n == 10 else ("vùng kim" if n == 60 else ("L20 … L1" if "trái" in name else "R1 … R20"))}</text>')
        x += w
    s.append('<text x="0" y="20" fill="#1c2530">Một hàng của bản vẽ .DAT theo knitout_to_dat_python (sơ đồ, độ rộng không theo tỉ lệ ở vùng kim)</text>')
    s.append(f'<text x="{(10+40+4)*unit:.0f}" y="110" fill="#8a5200">↑ mã 13 (dấu biên) hai bên vùng kim, đệm 4 pixel giữa biên và Option Line</text>')
    s.append('<text x="0" y="135" fill="#5a6675">L1 và R1 nằm sát vùng kim; .DAT thật xưởng (MAU 1.DAT): 2 pixel [nhãn, giá trị] cả hai bên (knitout_to_dat_python bên trái: [giá trị, nhãn])</text>')
    s.append('</svg>')
    save_svg("dat-mot-hang.svg", "\n".join(s))


def vbed() -> None:
    s = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 420" style="{FONT};font-size:13px">
<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#5a6675"/></marker></defs>
<text x="0" y="18" fill="#1c2530">Mặt cắt ngang máy dệt kim phẳng 2 giường (chữ V ngược), sơ đồ nguyên lý, không theo tỉ lệ</text>
<line x1="200" y1="56" x2="480" y2="56" stroke="#5a6675" stroke-width="3"/><text x="490" y="60" fill="#1c2530">Ray dẫn sợi</text>
<rect x="326" y="46" width="28" height="20" fill="#c98a1b"/><text x="318" y="42" fill="#8a5200" text-anchor="end">Cò dẫn sợi</text>
<path d="M340 66 L340 196" stroke="#a3221b" stroke-width="2"/><text x="348" y="120" fill="#a3221b">sợi</text>
<polygon points="120,150 330,90 330,104 120,164" fill="#1f5f99" opacity=".85"/>
<polygon points="560,150 350,90 350,104 560,164" fill="#1f5f99" opacity=".85"/>
<text x="210" y="84" fill="#1f5f99" text-anchor="middle" transform="rotate(-16 210 84)">Xe dệt (cam) phía trên</text>
<text x="470" y="84" fill="#1f5f99" text-anchor="middle" transform="rotate(16 470 84)">chạy ngang giường kim</text>
<polygon points="90,300 320,200 320,224 90,324" fill="#d9dce1" stroke="#5a6675"/>
<polygon points="590,300 360,200 360,224 590,324" fill="#d9dce1" stroke="#5a6675"/>
<line x1="200" y1="252" x2="318" y2="201" stroke="#1c2530" stroke-width="2.5"/><line x1="480" y1="252" x2="362" y2="201" stroke="#1c2530" stroke-width="2.5"/>
<text x="140" y="318" fill="#1c2530" transform="rotate(-23 140 318)">Giường kim trước</text>
<text x="440" y="268" fill="#1c2530" transform="rotate(23 440 268)">Giường kim sau</text>
<text x="40" y="350" fill="#5a6675">Kim (vạch đen) trượt trong rãnh giường,</text><text x="40" y="368" fill="#5a6675">đầu kim nhô lên khe ở đỉnh để lấy sợi</text>
<path d="M340 205 L340 372" stroke="#a3221b" stroke-width="6" stroke-dasharray="2 3"/><text x="352" y="300" fill="#a3221b">Vải đi xuống</text><text x="352" y="318" fill="#a3221b">giữa hai giường</text>
<circle cx="322" cy="390" r="13" fill="#5a6675"/><circle cx="358" cy="390" r="13" fill="#5a6675"/>
<text x="380" y="396" fill="#1c2530">Trục kéo vải (takedown)</text>
<path d="M480 360 L580 360" stroke="#5a6675" stroke-width="1.5" marker-end="url(#ar)"/><text x="470" y="350" fill="#5a6675">Racking: giường sau trượt</text><text x="470" y="380" fill="#5a6675">ngang theo bước kim</text>
</svg>'''
    save_svg("v-bed.svg", s)


def code_swatches() -> None:
    codes = [(0, "#000000", "Miss / nền"), (1, "#ff0000", "Front knit"), (2, "#00ff00", "Back knit"),
             (3, "#ffff00", "Dệt 2 giường"), (4, "#0000ff", "Cable (dưới)"), (5, "#ff00ff", "Cable (trên)"),
             (6, "#00ffff", "Front knit + move 1P"), (11, "#ff67bd", "Front tuck"), (12, "#906cb4", "Back tuck"),
             (16, "#51ffde", "No needle selection"), (99, "#7f0000", "Links process")]
    cw, ch = 150, 74
    per = 6
    rows_n = (len(codes) + per - 1) // per
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {per*cw} {rows_n*ch}" style="{FONT};font-size:12px">']
    for i, (n, hx, name) in enumerate(codes):
        x, y = (i % per) * cw, (i // per) * ch
        s.append(f'<rect x="{x+2}" y="{y+2}" width="34" height="34" fill="{hx}" stroke="#5a6675"/>')
        s.append(f'<text x="{x+42}" y="{y+16}" font-weight="700" fill="currentColor">{n}</text><text x="{x+42}" y="{y+32}" fill="#5a6675">{hx}</text>')
        s.append(f'<text x="{x+2}" y="{y+54}" fill="currentColor">{name}</text>')
    s.append('</svg>')
    save_svg("ma-mau-table1.svg", "\n".join(s))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    photos()
    bmp_samples()
    pipeline()
    float_example()
    shaping()
    dat_row()
    vbed()
    code_swatches()
    print("figures written to", OUT.relative_to(ROOT))
