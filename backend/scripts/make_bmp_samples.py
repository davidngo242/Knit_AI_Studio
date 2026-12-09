"""Generate BMP sample files for import trials in APEX3, HQ-PDS and Raynen.

Usage (from backend/):  python -m scripts.make_bmp_samples [out_dir]
Default out_dir: ../samples/bmp
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

from engine.bmp_export import encode_bmp

WHITE, NAVY, RED, BLACK, YELLOW, GREEN = (
    (255, 255, 255),
    (0, 40, 104),
    (200, 16, 46),
    (0, 0, 0),
    (255, 205, 0),
    (0, 132, 61),
)

# 5×7 pixel font, enough for the sample text.
FONT = {
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
    " ": ["00000"] * 7,
}


def draw_text(grid: np.ndarray, text: str, top: int, left: int, colour: int) -> None:
    for n, ch in enumerate(text):
        for r, row in enumerate(FONT[ch]):
            for c, bit in enumerate(row):
                if bit == "1":
                    grid[top + r, left + n * 6 + c] = colour


def calibration() -> tuple[np.ndarray, list]:
    """64×32: 1-stitch border, colour bars, an L marker at the top-left.

    Checks orientation (marker must stay top-left, not mirrored/flipped),
    1 pixel = 1 stitch (border is exactly 1 needle wide) and colour codes.
    """
    palette = [WHITE, BLACK, RED, NAVY, YELLOW, GREEN]
    g = np.zeros((32, 64), dtype=np.uint8)
    g[0, :] = g[-1, :] = g[:, 0] = g[:, -1] = 1
    g[2:8, 2] = 2  # vertical arm of the L
    g[2, 2:6] = 2  # horizontal arm of the L
    for i in range(5):
        g[12:30, 8 + i * 10 : 16 + i * 10] = i + 1
    return g, palette


def polo_collar_12g() -> tuple[np.ndarray, list]:
    """12G polo collar strip, 190 needles (~40 cm) × 40 courses, 3 colours."""
    palette = [WHITE, NAVY, RED]
    g = np.zeros((40, 190), dtype=np.uint8)
    g[2:5, :] = g[35:38, :] = 1
    g[7, :] = g[32, :] = 2
    text = "KNITAI 12G"
    draw_text(g, text, top=16, left=(190 - len(text) * 6) // 2, colour=1)
    return g, palette


def jacquard_7g() -> tuple[np.ndarray, list]:
    """7G jacquard body panel, 110 needles (~40 cm) × 80 courses, 4 colours.

    Loading-test sample only: floats run up to 19 needles (limit 5), so do not knit it (AG-007).
    """
    palette = [NAVY, WHITE, RED, YELLOW]
    g = np.zeros((80, 110), dtype=np.uint8)
    y, x = np.mgrid[0:80, 0:110]
    dist = np.abs((x % 10) - 5) + np.abs((y % 10) - 5)
    g[dist <= 2] = 1
    g[dist == 0] = 2
    g[(y // 10) % 2 == 1] = np.where(g[(y // 10) % 2 == 1] == 1, 3, g[(y // 10) % 2 == 1])
    g[:3, :] = g[-3:, :] = 2
    g[34:45, 46:62] = 0  # clear a navy box behind the label
    draw_text(g, "7G", top=36, left=49, colour=1)
    return g, palette


SAMPLES = {
    "calibration": (calibration, None),
    "polo_collar_12g": (polo_collar_12g, 12),
    "jacquard_7g": (jacquard_7g, 7),
}

VARIANTS = {
    "8bit": {"bit_depth": 8, "index_offset": 0},
    "8bit_idx1": {"bit_depth": 8, "index_offset": 1},
    "24bit": {"bit_depth": 24},
}


def main(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for name, (build, gauge) in SAMPLES.items():
        grid, palette = build()
        for suffix, kwargs in VARIANTS.items():
            path = out_dir / f"{name}_{suffix}.bmp"
            path.write_bytes(encode_bmp(grid, palette, gauge=gauge, **kwargs))
            written.append(path)
    return written


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "samples" / "bmp"
    for p in main(target):
        print(p)
