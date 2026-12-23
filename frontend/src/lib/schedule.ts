/* Lịch tăng giảm mũi từng hàng của một mảnh (AG-105), đọc từ profile máy chủ (engine/shaping.py):
   profile[r] = các đoạn kim [a, b) của hàng dệt thứ r, hàng 0 = hàng dệt đầu (mép dưới mảnh). */

/** Một hàng có số kim đổi so với hàng dưới nó. Số dương = tăng, âm = giảm; `neck` = phần đổi ở giữa (khoét cổ, gập vai hai bên cổ). */
export interface RowChange { row: number; needles: number; delta: number; left: number; right: number; neck: number }

const width = (segs: number[][]) => segs.reduce((s, [a, b]) => s + Math.max(0, b - a), 0);

/** Các hàng có số kim hoặc mép mảnh đổi, hàng đếm từ 1 như bảng theo đoạn. */
export function rowChanges(profile: number[][][]): RowChange[] {
  const out: RowChange[] = [];
  for (let r = 1; r < profile.length; r++) {
    const prev = profile[r - 1], cur = profile[r];
    const n0 = width(prev), n = width(cur), delta = n - n0;
    // Mép trái, mép phải lấy theo đoạn ngoài cùng; hàng trống (hết kim) thì cả phần đổi ghi vào `neck`.
    const both = prev.length > 0 && cur.length > 0;
    const left = both ? prev[0][0] - cur[0][0] : 0;
    const right = both ? cur[cur.length - 1][1] - prev[prev.length - 1][1] : 0;
    const neck = delta - left - right;
    if (delta || left || right) out.push({ row: r + 1, needles: n, delta, left, right, neck });
  }
  return out;
}

const signed = (v: number) => (v > 0 ? `+${v}` : `−${-v}`);

/** Chữ mô tả một hàng đổi, theo ngôn ngữ người dùng qua `t`. */
export function changeText(c: RowChange, t: (vi: string, vars?: Record<string, string | number>) => string): string {
  const parts: string[] = [];
  if (c.left) parts.push(t("trái {n}", { n: signed(c.left) }));
  if (c.right) parts.push(t("phải {n}", { n: signed(c.right) }));
  if (c.neck) parts.push(t("giữa {n}", { n: signed(c.neck) }));
  return parts.join(", ");
}
