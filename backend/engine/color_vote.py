"""Bước 1 + 2 cho ảnh vào: về lưới và tách màu bằng bỏ phiếu trong từng mũi (spec K2, K3).

Thu ảnh thẳng về 1 điểm/mũi thì mép hình ra màu lai, màu lai có thể chiếm mất một cò sợi và nét
mảnh bị mờ. Ở đây ảnh được giữ ở SUB×SUB điểm mỗi mũi: chọn màu trên các điểm này rồi mỗi mũi lấy
màu chiếm nhiều điểm nhất.

Hai tình huống được xử lý riêng:
- Ảnh phẳng (rất ít màu, ví dụ mẫu trong thư viện vẽ lại 1 điểm/mũi): giữ đúng từng màu, không lọc.
- Ảnh chụp: chỗ sáng chỗ tối của cùng một màu sợi được nhập lại, nếu ranh giới giữa hai sắc độ
  không phải là mép hình thật.
"""

from __future__ import annotations

import cv2
import numpy as np
from sklearn.cluster import KMeans

from .quantize import KMEANS_SAMPLE, delta_e, rgb_to_lab

SUB = 4                # số điểm mỗi chiều trong một mũi
FLAT_COLORS = 16       # ảnh có không quá chừng này màu là ảnh phẳng
SEEDS = 14             # số sắc độ tách ban đầu, trước khi nhập
MIN_SHARE = 0.002      # màu chiếm ít hơn tỷ lệ này của mảnh thì không giữ riêng
SHADE_SPAN = 30.0      # chênh sáng tối đa của một màu sợi trên ảnh chụp (đơn vị ΔE)
SHADE_CHROMA = 12.0    # chênh sắc tối đa giữa hai sắc độ của cùng màu
SHADE_EDGE = 0.5       # bước nhảy ở ranh giới / chênh hai tâm màu: dưới mức này là chuyển dần
SHADE_STEP = 8.0       # bước nhảy ở ranh giới nhỏ hơn mức này (ΔE) là nhiễu ảnh, không phải mép
BLEND_CORE = 0.35      # tỷ lệ lõi thấp hơn mức này mới nghi là màu lai
BLEND_TOUCH = 0.15     # màu lai phải giáp cả hai màu gốc, mỗi bên ít nhất tỷ lệ này của viền
BLEND_DIST = 24.0      # cách đoạn nối hai màu gốc dưới mức này (RGB) thì có thể là màu lai ở mép
HIDE_PENALTY = 1.6     # hệ số tránh gán một hình vào đúng màu đang bao quanh nó


def _codes(image: np.ndarray) -> np.ndarray:
    r, g, b = (image[..., i].astype(np.uint32) for i in range(3))
    return r << 16 | g << 8 | b


def _flat_colors(image: np.ndarray) -> np.ndarray | None:
    """Bảng màu (xếp theo mã RGB) nếu ảnh có không quá FLAT_COLORS màu, ngược lại None."""
    u = np.unique(_codes(image))
    if len(u) > FLAT_COLORS:
        return None
    return np.stack([u >> 16, (u >> 8) & 255, u & 255], axis=1).astype(np.uint8)


def _to_sub(image: np.ndarray, needles: int, rows: int, flat: np.ndarray | None) -> np.ndarray:
    size = (needles * SUB, rows * SUB)
    shrink = image.shape[1] >= size[0] and image.shape[0] >= size[1]
    if flat is not None:
        if not shrink:
            return cv2.resize(image, size, interpolation=cv2.INTER_NEAREST)
        # Ảnh lớn hơn lưới: mỗi điểm lấy màu chiếm nhiều diện tích nhất; chỉ lấy một điểm ảnh thì nét mảnh bị lệch.
        codes = _codes(image)
        share = np.stack([cv2.resize((codes == c).astype(np.uint8) * 255, size, interpolation=cv2.INTER_AREA)
                          for c in _codes(flat)])
        return flat[share.argmax(axis=0)]
    out = cv2.resize(image, size, interpolation=cv2.INTER_AREA if shrink else cv2.INTER_LINEAR)
    return cv2.bilateralFilter(out, d=5, sigmaColor=30, sigmaSpace=3)


def _vote(labels: np.ndarray, k: int, needles: int, rows: int) -> np.ndarray:
    """Mỗi mũi lấy nhãn nhiều điểm nhất; hòa thì lấy nhãn nhỏ hơn."""
    cells = labels.reshape(rows, SUB, needles, SUB)
    votes = np.stack([(cells == i).sum(axis=(1, 3)) for i in range(k)])
    return votes.argmax(axis=0)


def _merge_shades(lab_img: np.ndarray, labels: np.ndarray, centers: np.ndarray) -> np.ndarray:
    """Nhập các sắc độ của cùng màu sợi. Trả về nhóm của từng tâm màu.

    Hai sắc độ cùng nhóm khi sắc gần nhau và bước nhảy ở ranh giới nhỏ so với chênh hai tâm, tức là
    ánh sáng chuyển dần. Mép hình thật nhảy trọn từ màu này sang màu kia nên không bị nhập.
    """
    k = len(centers)
    step, count = np.zeros((k, k)), np.zeros((k, k))
    # So hai điểm cách nhau 3 điểm (gần một mũi) để mép hơi mờ vẫn được tính là mép.
    for a, b, la, lb in ((labels[:, :-3], labels[:, 3:], lab_img[:, :-3], lab_img[:, 3:]),
                         (labels[:-3], labels[3:], lab_img[:-3], lab_img[3:])):
        diff = a != b
        if diff.any():
            i, j = a[diff], b[diff]
            d = np.linalg.norm(la[diff] - lb[diff], axis=-1)
            np.add.at(step, (i, j), d)
            np.add.at(count, (i, j), 1)
    step, count = step + step.T, count + count.T
    gap = delta_e(centers[:, None], centers[None])
    chroma = np.linalg.norm(centers[:, None, 1:] - centers[None, :, 1:], axis=-1)
    group = np.arange(k)
    pairs = []
    for i in range(k):
        for j in range(i + 1, k):
            if count[i, j] >= 8:
                s = step[i, j] / count[i, j]
                if s < SHADE_STEP or s < SHADE_EDGE * gap[i, j]:
                    pairs.append((s, i, j))
    for _, i, j in sorted(pairs):
        if group[i] == group[j]:
            continue
        a, b = np.flatnonzero(group == group[i]), np.flatnonzero(group == group[j])
        # Xét cả ranh giới chung của hai nhóm: viền màu lai mỏng không được bắc cầu cho hai màu thật
        # (người tuyết xám nhạt trên nền trắng).
        ab = np.ix_(a, b)
        n = count[ab].sum()
        s, g = step[ab].sum() / n, (gap[ab] * count[ab]).sum() / n
        if s >= SHADE_STEP and s >= SHADE_EDGE * g:
            continue
        if gap[ab].max() <= SHADE_SPAN and chroma[ab].max() <= SHADE_CHROMA:
            group[b] = group[i]
    return group


def _is_blend(g: int, chosen: list[int], rgb: dict[int, np.ndarray], touch: dict[int, np.ndarray]) -> bool:
    """Màu g là màu lai ở mép: nằm giữa hai màu đã chọn cả trên thang RGB (ảnh trộn màu ở RGB) lẫn trên ảnh.

    Nét mảnh màu trung gian chạy giữa một nền chỉ chạm một màu nên không bị coi là màu lai.
    """
    for n, a in enumerate(chosen):
        for b in chosen[n + 1:]:
            if min(touch[g][a], touch[g][b]) < BLEND_TOUCH * touch[g].sum():
                continue
            ab = rgb[b] - rgb[a]
            t = float((rgb[g] - rgb[a]) @ ab / max(ab @ ab, 1e-9))
            if 0.1 < t < 0.9 and np.linalg.norm(rgb[a] + t * ab - rgb[g]) < BLEND_DIST:
                return True
    return False


def image_to_labels(image: np.ndarray, needles: int, rows: int, n_colors: int,
                    min_delta_e: float = 10.0, mask: np.ndarray | None = None,
                    seed: int = 0) -> tuple[np.ndarray, np.ndarray]:
    """Ảnh RGB uint8 → (lưới chỉ số màu rows × needles, bảng màu RGB), màu nhiều mũi nhất đứng đầu.

    Ảnh được kéo vừa khít lưới (mũi không vuông nên tỷ lệ điểm ảnh khác tỷ lệ lưới là bình thường);
    cắt ảnh theo hình mảnh là việc của nơi gọi. Hai màu cách nhau dưới min_delta_e coi là một, trừ
    ảnh phẳng luôn giữ đúng từng màu.
    mask (rows × needles, True = trong mảnh): chỉ màu nằm trong mảnh mới được chọn làm màu sợi; ô
    ngoài mảnh vẫn nhận màu gần nhất. Ảnh có thể ra ít hơn n_colors màu.
    """
    if image.ndim != 3 or image.shape[2] != 3:
        raise ValueError("image phải có dạng (H, W, 3) RGB")
    if needles < 1 or rows < 1 or n_colors < 1:
        raise ValueError("needles, rows và n_colors phải >= 1")
    if mask is None or not mask.any():
        mask = np.ones((rows, needles), bool)
    image = np.ascontiguousarray(image, dtype=np.uint8)
    flat = _flat_colors(image)
    sub = _to_sub(image, needles, rows, flat)
    lab = rgb_to_lab(sub)
    inside = np.repeat(np.repeat(mask, SUB, axis=0), SUB, axis=1)

    if flat is not None:
        centers = rgb_to_lab(flat)
        labels = np.searchsorted(_codes(flat), _codes(sub))
        group = np.arange(len(centers))
    else:
        pts = lab[inside]
        if len(pts) > KMEANS_SAMPLE:
            pts = pts[np.random.default_rng(seed).choice(len(pts), KMEANS_SAMPLE, replace=False)]
        k = min(SEEDS, len(np.unique(pts, axis=0)))
        km = KMeans(n_clusters=k, init="k-means++", n_init=2, random_state=seed).fit(pts)
        centers = km.cluster_centers_.astype(np.float32)
        labels = km.predict(lab.reshape(-1, 3)).reshape(lab.shape[:2])
        group = _merge_shades(lab, labels, centers)

    # Lõi của một màu: điểm có cả 8 điểm quanh nó cùng màu. Viền màu lai ở mép hình gần như không có lõi.
    glab = group[labels]
    ids = [int(g) for g in np.unique(glab[inside])]
    kernel = np.ones((3, 3), np.uint8)
    reach = np.ones((2 * SUB + 1, 2 * SUB + 1), np.uint8)  # nhìn ra một mũi, vượt qua viền lai nhiều nấc
    size, core, mean, rgb, touch, tone = {}, {}, {}, {}, {}, {}
    for g in ids:
        region = (glab == g) & inside
        body = cv2.erode(region.astype(np.uint8), kernel, borderValue=1).astype(bool)
        size[g], core[g] = int(region.sum()), int(body.sum())
        pure = body if core[g] >= 8 else region
        mean[g], rgb[g] = lab[pure].mean(axis=0), sub[pure].mean(axis=0)
        tone[g] = np.round(np.median(sub[pure], axis=0)).astype(np.uint8)
        ring = cv2.dilate(region.astype(np.uint8), reach).astype(bool) & ~region & inside
        touch[g] = np.bincount(glab[ring], minlength=len(centers))

    # Chọn màu sợi: màu nhiều nhất trước, rồi màu vừa khác vừa đủ nhiều.
    total = int(inside.sum())
    order = sorted(ids, key=lambda g: -size[g])
    chosen = [order[0]]
    min_gap = 0.0 if flat is not None else min_delta_e
    while len(chosen) < n_colors:
        best, best_score = None, 0.0
        for g in order:
            if g in chosen or (flat is None and size[g] < total * MIN_SHARE):
                continue
            gap = min(float(np.linalg.norm(mean[g] - mean[c])) for c in chosen)
            if gap < min_gap:
                continue
            if flat is None and core[g] < BLEND_CORE * size[g] and _is_blend(g, chosen, rgb, touch):
                continue
            score = gap * np.sqrt(core[g] + 0.15 * (size[g] - core[g]))
            if score > best_score:
                best, best_score = g, score
        if best is None:
            break
        chosen.append(best)

    # Sắc độ thuộc nhóm đã chọn giữ nhóm đó, sắc độ còn lại về màu gần nhất. Ảnh nhiều màu hơn số sợi:
    # hình có màu riêng rõ thì tránh về đúng màu bao quanh nó, nếu không cả hình biến mất vào nền.
    cm = np.stack([mean[c] for c in chosen])
    lut = np.zeros(len(centers), int)
    for i, g in enumerate(group):
        if g in chosen:
            lut[i] = chosen.index(g)
            continue
        d = delta_e(cm, centers[i])
        if g in core and core[g] >= BLEND_CORE * size[g] and d.min() >= SHADE_SPAN:
            around = touch[g][chosen] > 0.5 * touch[g].sum()
            d = np.where(around, d * HIDE_PENALTY, d)
        lut[i] = int(d.argmin())
    sub_labels = lut[labels]
    grid = _vote(sub_labels, len(chosen), needles, rows)

    palette = np.stack([tone[c] for c in chosen])
    cnt = np.bincount(grid[mask], minlength=len(chosen))
    keep = [int(i) for i in np.argsort(-cnt, kind="stable") if cnt[i] > 0]
    # Màu chỉ còn ở ngoài mảnh thì về màu gần nhất trong các màu giữ lại.
    out = np.array([keep.index(i) if i in keep else int(delta_e(cm[keep], cm[i]).argmin())
                    for i in range(len(chosen))])
    return out[grid], palette[keep]
