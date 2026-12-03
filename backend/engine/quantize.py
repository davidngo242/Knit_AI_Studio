"""Bước 2 – Giảm màu & ánh xạ màu sợi (spec K3, K4, K5)."""

from __future__ import annotations

import cv2
import numpy as np
from sklearn.cluster import KMeans

KMEANS_SAMPLE = 20000


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """RGB uint8 (..., 3) → CIELAB float32 (thang OpenCV 8-bit đã quy về L 0–100)."""
    arr = np.asarray(rgb, dtype=np.uint8).reshape(-1, 1, 3)
    lab = cv2.cvtColor(arr, cv2.COLOR_RGB2LAB).astype(np.float32).reshape(-1, 3)
    lab[:, 0] *= 100.0 / 255.0
    lab[:, 1:] -= 128.0
    return lab.reshape(np.asarray(rgb).shape)


def delta_e(lab_a: np.ndarray, lab_b: np.ndarray) -> np.ndarray:
    """ΔE76 (khoảng cách Euclid trong Lab)."""
    return np.linalg.norm(np.asarray(lab_a, float) - np.asarray(lab_b, float), axis=-1)


def quantize_lab(image: np.ndarray, n_colors: int, seed: int = 0) -> tuple[np.ndarray, np.ndarray]:
    """Gom ảnh về n_colors màu trong CIELAB bằng K-Means++, không dithering (K3).

    Trả về (grid chỉ số màu (rows, needles), palette RGB uint8 (n, 3)).
    Số màu thực tế có thể < n_colors nếu ảnh có ít màu hơn.
    """
    if n_colors < 1:
        raise ValueError("n_colors phải >= 1")
    h, w, _ = image.shape
    lab = rgb_to_lab(image).reshape(-1, 3)
    uniq = np.unique(np.asarray(image, dtype=np.uint8).reshape(-1, 3), axis=0)
    k = min(n_colors, len(uniq))
    km = KMeans(n_clusters=k, init="k-means++", n_init=4, random_state=seed)
    if len(lab) > KMEANS_SAMPLE:  # lưới lớn: học tâm cụm trên mẫu, gán nhãn cho toàn bộ
        idx = np.random.default_rng(seed).choice(len(lab), KMEANS_SAMPLE, replace=False)
        km.fit(lab[idx])
        labels = km.predict(lab)
    else:
        labels = km.fit(lab).labels_
    palette = np.zeros((k, 3), dtype=np.uint8)
    flat = np.asarray(image, dtype=np.uint8).reshape(-1, 3)
    for i in range(k):
        palette[i] = np.round(flat[labels == i].mean(axis=0)).astype(np.uint8)
    # Chỉ giữ cụm có mũi (KMeans có thể sinh cụm rỗng khi k sát số màu duy nhất)
    used = np.unique(labels)
    remap = {int(old): new for new, old in enumerate(used)}
    grid = np.vectorize(remap.get)(labels).reshape(h, w).astype(int)
    return grid, palette[used]


def merge_similar_colors(grid: np.ndarray, palette: np.ndarray,
                         min_delta_e: float = 10.0) -> tuple[np.ndarray, np.ndarray]:
    """Gộp các màu có ΔE < min_delta_e (màu thừa, mắt thường khó phân biệt).

    Màu có nhiều mũi hơn được giữ lại. Trả về (grid, palette) đã đánh số lại liên tục.
    """
    palette = np.asarray(palette, dtype=np.uint8)
    n = len(palette)
    counts = np.bincount(np.asarray(grid).ravel(), minlength=n)
    lab = rgb_to_lab(palette)
    parent = list(range(n))
    order = np.argsort(-counts)  # màu lớn nhất làm đại diện
    for idx, i in enumerate(order):
        if parent[i] != i or counts[i] == 0:
            continue
        for j in order[idx + 1:]:
            if parent[j] == j and counts[j] > 0 and delta_e(lab[i], lab[j]) < min_delta_e:
                parent[j] = i
    keep = [i for i in range(n) if parent[i] == i and counts[i] > 0]
    remap = {i: new for new, i in enumerate(keep)}
    lut = np.array([remap[parent[i]] if counts[i] > 0 else 0 for i in range(n)])
    return lut[np.asarray(grid)], palette[keep]


def map_to_yarn_palette(palette: np.ndarray, yarn_palette: np.ndarray) -> np.ndarray:
    """Ánh xạ từng màu về mã sợi gần nhất theo ΔE (K4).

    Trả về mảng chỉ số (len(palette),) vào yarn_palette.
    """
    pl = rgb_to_lab(np.asarray(palette, dtype=np.uint8))
    yl = rgb_to_lab(np.asarray(yarn_palette, dtype=np.uint8))
    d = delta_e(pl[:, None, :], yl[None, :, :])
    return d.argmin(axis=1)


def colors_per_row(grid: np.ndarray) -> np.ndarray:
    """Số màu khác nhau trên từng hàng dệt (dùng cho K5)."""
    return np.array([len(np.unique(row)) for row in grid], dtype=int)


def enforce_row_color_limit(grid: np.ndarray, palette: np.ndarray, max_colors: int) -> np.ndarray:
    """Gộp màu thừa trên hàng vượt K_row về màu gần nhất (K5).

    Với mỗi hàng quá giới hạn: giữ max_colors màu nhiều mũi nhất, các màu còn lại
    chuyển sang màu gần nhất (ΔE) trong số màu được giữ. Trả về grid mới.
    """
    if max_colors < 1:
        raise ValueError("max_colors phải >= 1")
    grid = np.array(grid, copy=True)
    lab = rgb_to_lab(np.asarray(palette, dtype=np.uint8))
    for y in range(grid.shape[0]):
        vals, cnt = np.unique(grid[y], return_counts=True)
        if len(vals) <= max_colors:
            continue
        order = np.argsort(-cnt, kind="stable")
        keep = vals[order[:max_colors]]
        for v in vals[order[max_colors:]]:
            target = keep[delta_e(lab[keep], lab[v]).argmin()]
            grid[y][grid[y] == v] = target
    return grid
