"""Bộ kiểm lỗi kiểu "Locate" của KnitPaint: quét lưới, trả danh sách lỗi có vị trí.

Mức (Severity):
  error  – Lỗi: chắc chắn không dệt được / vượt giới hạn cứng, phải sửa.
  warning – Cảnh báo: vượt ngưỡng đã được xưởng xác nhận, nên sửa.
  verify – Cần xác minh: vượt ngưỡng mặc định nhưng ngưỡng đó còn là số TẠM
           (pending_workshop), cần thợ máy xác nhận.
Quy tắc: vượt giới hạn cứng (range tối đa) → error; vượt giá trị mặc định → warning,
hoặc verify nếu ngưỡng còn pending.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Literal

import numpy as np

from engine.denoise import find_small_clusters
from engine.float_check import find_floats

Severity = Literal["error", "warning", "verify"]
SEVERITY_LABEL = {"error": "Lỗi", "warning": "Cảnh báo", "verify": "Cần xác minh"}
BACK_STYLE_LABEL = {"float": "sợi nổi", "birdseye": "mắt chim", "ladder": "thang", "bag": "bag đặc"}
_SEV_ORDER = {"error": 0, "warning": 1, "verify": 2}


@dataclass(frozen=True)
class CheckLimits:
    max_float: int          # L_max mặc định (mũi)
    max_float_hard: int     # giới hạn cứng
    max_colors: int         # K_row mặc định
    max_colors_hard: int
    min_cluster: int        # A_min
    pending: bool = True    # ngưỡng còn là số tạm, chờ xưởng
    back_style: str = "float"   # kiểu mặt sau (K8): float | birdseye | ladder | bag
    check_float: bool = True    # False khi mặt sau đặc (bag): không kiểm float
    max_needles: int | None = None  # khổ kim tối đa của mẫu; None = không kiểm (opt-in, AG-011)

    @classmethod
    def from_preset(cls, preset, back_style: str = "float", check_width: bool = False) -> "CheckLimits":
        """`check_width=True` lấy khổ kim từ preset (`max_pattern_needles`) để kiểm BED_WIDTH như checks.ts."""
        fl = preset.float_limit_for(back_style)  # ValueError nếu kiểu lạ
        return cls(
            max_float=(fl or preset.float_max_stitches).value,
            max_float_hard=(fl or preset.float_max_stitches).range[1],
            max_colors=preset.max_colors_per_row.value,
            max_colors_hard=preset.max_colors_per_row.range[1],
            min_cluster=preset.min_cluster_stitches.value,
            pending=preset.pending_workshop or bool(fl and fl.pending_workshop),
            back_style=back_style,
            check_float=fl is not None,
            max_needles=getattr(preset, "max_pattern_needles", None) if check_width else None,
        )


@dataclass(frozen=True)
class Issue:
    severity: Severity
    code: str            # BED_WIDTH | FLOAT | ROW_COLORS | SMALL_CLUSTER
    row: int             # chỉ số hàng trong lưới (từ 0, hàng 0 = hàng trên cùng màn hình); -1 nếu cả lưới
    needle: int          # kim bắt đầu (từ 0); -1 nếu cả hàng
    length: int          # số kim liên quan
    message: str
    suggestion: str
    color: int | None = None
    knit_row: int = 0    # số hàng hiển thị cho thợ: hàng 1 = hàng dệt đầu tiên (dưới cùng ảnh)

    def to_dict(self) -> dict:
        d = asdict(self)
        d["severity_label"] = SEVERITY_LABEL[self.severity]
        return d


def _level(value: int, soft: int, hard: int, pending: bool) -> Severity | None:
    if value > hard:
        return "error"
    if value > soft:
        return "verify" if pending else "warning"
    return None


def knit_row_no(n_rows: int, row: int) -> int:
    """Đổi chỉ số hàng của lưới (0 = trên cùng màn hình) ra số hàng hiển thị cho thợ máy:
    hàng 1 = hàng dệt đầu tiên ở dưới cùng ảnh, đếm từ dưới lên (khớp rowNo ở frontend)."""
    return n_rows - row


def check_grid(grid: np.ndarray, limits: CheckLimits) -> list[Issue]:
    """Kiểm khổ kim (nếu `limits.max_needles`), float, số màu mỗi hàng và ô lẻ/cụm nhiễu.
    Kết quả sắp theo mức rồi hàng.

    `grid[0]` là hàng trên cùng màn hình; `Issue.row` giữ chỉ số đó, còn `Issue.knit_row`
    và nội dung thông báo dùng số hàng dệt (hàng 1 ở dưới cùng, đếm từ dưới lên).
    """
    grid = np.asarray(grid)
    if grid.ndim != 2:
        raise ValueError("grid phải là mảng 2D (hàng × kim)")
    n_rows = grid.shape[0]
    issues: list[Issue] = []

    # 0) Khổ kim: vượt khổ máy là lỗi chặn (cùng điều kiện với checks.ts `bed_width`)
    width = grid.shape[1]
    if limits.max_needles and width > limits.max_needles:
        issues.append(Issue(
            "error", "BED_WIDTH", -1, -1, width,
            f"Lưới {width} kim vượt khổ máy {limits.max_needles} kim.",
            f"Giảm chiều rộng mẫu xuống ≤ {limits.max_needles} kim.", knit_row=0))

    # 1) Float dài
    for f in (find_floats(grid, limits.max_float) if limits.check_float else []):
        sev = _level(f.length, limits.max_float, limits.max_float_hard, limits.pending)
        style = "" if limits.back_style == "float" else f", mặt sau {BACK_STYLE_LABEL[limits.back_style]}"
        issues.append(Issue(
            sev or "warning", "FLOAT", f.row, f.start, f.length,
            f"Sợi màu {f.color} trôi {f.length} mũi ở mặt sau (ngưỡng {limits.max_float}{style}).",
            "Thêm mũi bắt sợi (tuck) giữa đoạn, chèn thêm 1 mũi cùng màu, hoặc đổi sang Birdseye.",
            f.color, knit_row_no(n_rows, f.row)))

    # 2) Số màu mỗi hàng
    for y in range(grid.shape[0]):
        n = len(np.unique(grid[y][grid[y] >= 0]))  # ô ngoài mảnh không tính là màu
        sev = _level(n, limits.max_colors, limits.max_colors_hard, limits.pending)
        if sev:
            issues.append(Issue(
                sev, "ROW_COLORS", y, -1, grid.shape[1],
                f"Hàng {knit_row_no(n_rows, y)} dùng {n} màu, vượt số cò sợi {limits.max_colors}.",
                f"Gộp màu ít dùng về màu gần nhất để còn ≤ {limits.max_colors} màu/hàng.",
                knit_row=knit_row_no(n_rows, y)))

    # 3) Ô lẻ / cụm nhiễu
    if limits.min_cluster > 1:
        for c in find_small_clusters(grid, limits.min_cluster):
            sev: Severity = "verify" if limits.pending else "warning"
            kind = "Ô lẻ" if c["size"] == 1 else f"Cụm nhỏ {c['size']} mũi"
            issues.append(Issue(
                sev, "SMALL_CLUSTER", c["row"], c["needle"], c["size"],
                f"{kind} màu {c['color']} (ngưỡng tối thiểu {limits.min_cluster} mũi).",
                "Gộp vào màu xung quanh hoặc vẽ lại cho đủ lớn.", c["color"],
                knit_row_no(n_rows, c["row"])))

    issues.sort(key=lambda i: (_SEV_ORDER[i.severity], i.row, i.needle))
    return issues


def summarize(issues: list[Issue]) -> dict[str, int]:
    return {s: sum(1 for i in issues if i.severity == s) for s in ("error", "warning", "verify")}
