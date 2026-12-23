"""The old yarn-line writer against the shared one: every line of a random piece must be the same (`.DAT` unchanged)."""

import numpy as np

from engine import old_checks, passes


def test_shared_reader_draws_the_lines_of_the_old_writer():
    rng = np.random.default_rng(7)
    for _ in range(60):
        h, w = int(rng.integers(2, 8)), int(rng.integers(6, 40))
        colors = np.repeat(rng.integers(0, 4, (h, w // 3 + 1)), 3, axis=1)[:, :w]
        colors[rng.random((h, w)) < 0.05] = -1
        base = np.where(colors < 0, 0, rng.choice([1, 2], (h, w)))
        stitches = np.where((colors >= 0) & (rng.random((h, w)) < 0.15), rng.choice([11, 12, 20, 41, 90, 99], (h, w)), base)
        limit = int(rng.integers(0, 7))
        new = passes.from_layers(colors, stitches, base, limit)
        old = [old_checks._course(colors[r], stitches[r], base[r], limit) for r in range(h - 1, -1, -1)]
        assert [[p.carrier for p in row] for row in new] == [[c + 1 for c, _ in row] for row in old]
        for a, b in zip(new, old):
            for p, (_, codes) in zip(a, b):
                np.testing.assert_array_equal(p.codes, codes)
