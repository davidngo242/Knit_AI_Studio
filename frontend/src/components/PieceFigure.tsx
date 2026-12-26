"use client";

/* Hình minh họa số đo: mảnh dệt phẳng có mũi tên cho từng số đo. Đang sửa ô nào thì mũi tên đó sáng lên; bấm mũi tên thì nhảy tới ô.
   Hình là sơ đồ cố định, không theo tỉ lệ số đo; hình thật của mảnh nằm ở lưới. */
import type { ShapeReq } from "@/lib/api";

export type Dim = "w" | "h" | "sh" | "sl" | "ah" | "nw" | "nd" | "hem" | "cw" | "cap" | "ct" | "la";

/** Khóa số đo ở Studio (tên của máy chủ) ứng với mũi tên nào. */
export const DIM_OF: Record<string, Dim> = {
  chest_width: "w", body_length: "h", hem_height: "hem", armhole_depth: "ah", shoulder_width: "sh", shoulder_slope: "sl", neck_width: "nw",
  neck_depth_front: "nd", neck_depth_back: "nd", cuff_width: "cw", cuff_height: "hem", upper_arm_width: "w", sleeve_length: "la",
  cap_height: "cap", cap_top_width: "ct", width_cm: "w", height_cm: "h",
};

type Line = [x1: number, y1: number, x2: number, y2: number];
interface Fig { d: string; ribs: Line[]; dims: Partial<Record<Dim, Line>> }

const ribs = (x1: number, x2: number, y1: number, y2: number): Line[] =>
  Array.from({ length: Math.floor((x2 - x1) / 6) }, (_, i): Line => [x1 + 3 + i * 6, y1, x1 + 3 + i * 6, y2]);

function figOf(kind: ShapeReq["kind"], neck: string | undefined, half: boolean, tall: boolean): Fig {
  if (kind === "sleeve") return {
    d: "M96 226 V206 L62 96 C80 92 92 62 104 52 H156 C168 62 180 92 198 96 L164 206 V226 Z", ribs: ribs(96, 164, 206, 226),
    dims: { w: [66, 110, 194, 110], cw: [96, 240, 164, 240], ct: [104, 38, 156, 38], cap: [214, 52, 214, 96], la: [214, 96, 214, 226], h: [234, 52, 234, 226], hem: [80, 206, 80, 226] },
  };
  if (kind === "band") return tall
    ? { d: "M108 36 H152 V226 H108 Z", ribs: ribs(108, 152, 36, 226), dims: { w: [108, 240, 152, 240], h: [170, 36, 170, 226] } }
    : { d: "M40 104 H220 V160 H40 Z", ribs: ribs(40, 220, 104, 160), dims: { w: [40, 178, 220, 178], h: [236, 104, 236, 160] } };
  const deep = kind === "back" ? 60 : neck === "v" ? 100 : neck === "u" ? 90 : 78;
  const cut = neck === "v" && kind === "front" ? `L130 ${deep} L152 50` : neck === "u" && kind === "front" ? `V${deep - 20} C108 ${deep} 152 ${deep} 152 ${deep - 20} V50` : `C110 ${deep + 8} 150 ${deep + 8} 152 50`;
  const side = "M66 226 V112 C76 110 82 102 82 90 V58 L108 50";
  if (half) return {
    d: `${side} C110 ${deep + 6} 124 ${deep} 130 ${deep} V226 Z`, ribs: ribs(66, 130, 206, 226),
    dims: { w: [66, 126, 130, 126], h: [150, 50, 150, 226], sh: [82, 18, 130, 18], nw: [108, 36, 130, 36], ah: [48, 58, 48, 112], nd: [130, 50, 130, deep], hem: [48, 206, 48, 226] },
  };
  return {
    d: `${side} ${cut} L178 58 V90 C178 102 184 110 194 112 V226 Z`, ribs: ribs(66, 194, 206, 226),
    dims: { w: [66, 126, 194, 126], h: [214, 50, 214, 226], sh: [82, 18, 178, 18], nw: [108, 36, 152, 36], ah: [48, 58, 48, 112], nd: [130, 50, 130, deep], sl: [196, 50, 196, 58], hem: [48, 206, 48, 226] },
  };
}

const arrow = ([x1, y1, x2, y2]: Line): string => {
  const flat = y1 === y2, s = Math.min(5, (Math.abs(x2 - x1) + Math.abs(y2 - y1)) / 3);
  return flat
    ? `M${x1} ${y1} H${x2} M${x1 + s} ${y1 - s} L${x1} ${y1} L${x1 + s} ${y1 + s} M${x2 - s} ${y2 - s} L${x2} ${y2} L${x2 - s} ${y2 + s}`
    : `M${x1} ${y1} V${y2} M${x1 - s} ${y1 + s} L${x1} ${y1} L${x1 + s} ${y1 + s} M${x2 - s} ${y2 - s} L${x2} ${y2} L${x2 + s} ${y2 - s}`;
};

export default function PieceFigure({ kind, neck, half = false, tall = false, bare = false, values, names, changed, on, onPick, label }: {
  kind: ShapeReq["kind"]; neck?: string; half?: boolean; tall?: boolean;
  /** Thân, tay không có bo liền: không vẽ vạch bo ở mép dưới. */
  bare?: boolean;
  /** Số đang có của từng mũi tên; chỉ mũi tên có số mới hiện. */
  values: Partial<Record<Dim, string>>;
  /** Tên từng số đo: có thì mỗi số là một nút, Tab và Enter dùng được. */
  names?: Partial<Record<Dim, string>>;
  /** Số vừa sửa, chưa tính lại. */
  changed?: Dim[]; on: Dim | null; onPick: (d: Dim) => void; label: string;
}) {
  const f = figOf(kind, neck, half, tall);
  const shown = (Object.keys(f.dims) as Dim[]).filter((k) => values[k] !== undefined).sort((a, b) => Number(a === on) - Number(b === on));
  return (
    <svg className="pfig" viewBox={kind === "band" && !tall ? "24 84 232 116" : "24 0 232 252"} role={names ? "group" : "img"} aria-label={label}>
      <path className="pfig-b" d={f.d} />
      {!bare && <g className="pfig-r">{f.ribs.map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} />)}</g>}
      {shown.map((k) => {
        const l = f.dims[k]!, flat = l[1] === l[3], mx = (l[0] + l[2]) / 2, my = (l[1] + l[3]) / 2, w = Math.max(20, values[k]!.length * 6.4 + 8);
        // số đo ngắn thì đặt số cạnh mũi tên thay vì đè lên
        const short = Math.abs(l[2] - l[0]) + Math.abs(l[3] - l[1]) < (flat ? w + 14 : 30);
        const cx = short ? (flat ? l[2] + w / 2 + 4 : l[0] < 130 ? l[0] - w / 2 + 2 : l[0] + w / 2 + 5) : mx, cy = my;
        return (
          <g key={k} className={"pfig-d" + (k === on ? " on" : "") + (changed?.includes(k) ? " new" : "")} onClick={() => onPick(k)}
            {...(names && { role: "button", tabIndex: 0, "aria-label": `${names[k]}: ${values[k]} cm`, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(k); } } })}>
            {names && <title>{names[k]}</title>}
            <path className="hit" d={`M${l[0]} ${l[1]} L${l[2]} ${l[3]}`} />
            <path d={arrow(l)} />
            <rect x={cx - w / 2} y={cy - 8} width={w} height={16} rx={3} />
            <text x={cx} y={cy + 4} textAnchor="middle">{values[k]}</text>
          </g>
        );
      })}
    </svg>
  );
}
