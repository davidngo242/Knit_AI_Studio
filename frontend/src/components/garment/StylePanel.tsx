"use client";

/* Kiểu dệt (mặt trong của cả áo) và kiểu cổ: mỗi lựa chọn là một hình, bấm là áo đổi theo. */
import { useEffect, useMemo, useRef } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { useT } from "@/lib/i18n";
import type { BackStyle } from "@/lib/knit/types";
import { paintBack, type Swatch } from "@/lib/garment/draw";
import { NECK_STYLES } from "@/lib/garment/pieces";
import type { NeckKind } from "@/lib/garment/types";

const BACKS: [BackStyle, string][] = [["float", "Sợi nổi"], ["ladder", "Thang"], ["bag", "Ống 2 màu"], ["birdseye", "Mắt chim"]];
/** Mẩu vải nhỏ để vẽ mặt trong: một ô vuông màu hoa văn trên nền. */
const sample = (pal: string[], back: BackStyle): Swatch => {
  const W = 14, H = 12, g = new Uint8Array(W * H);
  for (let r = 2; r < 10; r++) for (let c = 4; c < 10; c++) g[r * W + c] = 1;
  for (let r = 0; r < H; r++) { g[r * W] = 1; g[r * W + W - 1] = 1; }
  return { W, H, g, pal, hem: 0, back };
};
function BackPic({ ground, yarn, back }: { ground: string; yarn: string; back: BackStyle }) {
  const ref = useRef<HTMLCanvasElement>(null), gr = useMemo(() => sample([ground, yarn], back), [ground, yarn, back]);
  useEffect(() => { if (ref.current) paintBack(ref.current, gr, 16, 12); }, [gr]);
  return <canvas ref={ref} aria-hidden="true" />;
}

/** Nửa trên áo với từng kiểu cổ: [đường khoét, bo cổ]. */
const NECK_PIC: Record<NeckKind, [string, string]> = {
  round: ["M23 13C24 25 40 25 41 13", "M21 12C22 29 42 29 43 12L40 11C39 23 25 23 24 11Z"],
  v: ["M23 12L32 35L41 12", "M20 12L32 41L44 12L40 11L32 32L24 11Z"],
  u: ["M23 12V22C23 34 41 34 41 22V12", "M20 12V22C20 38 44 38 44 22V12L40 11V22C40 32 24 32 24 22V11Z"],
  mock: ["M25 14C27 18 37 18 39 14", "M25 5C27 7 37 7 39 5L40 14C38 19 26 19 24 14Z"],
  turtle: ["M25 14C27 18 37 18 39 14", "M25 2C28 4 36 4 39 2L42 15C38 20 26 20 22 15Z M24 8C28 11 36 11 40 8"],
};
const NeckPic = ({ kind }: { kind: NeckKind }) => (
  <svg viewBox="0 0 64 50" aria-hidden="true"><path className="b" d={`M24 12L10 18L2 34L11 38V49H53V38L62 34L54 18L40 12`} /><path className="c" d={NECK_PIC[kind][1]} /></svg>
);

export function BackPicker({ value, ground, yarn, colors, onPick }: { value: BackStyle; ground: string; yarn: string; /** Số màu nhiều nhất trong một hàng. */ colors: number; onPick: (b: BackStyle) => void }) {
  const t = useT();
  return (
    <div className="a3-f"><b>{t("Kiểu dệt mặt trong")} <InfoTip text={t("Mặt ngoài giống nhau, khác ở mặt trong. Sợi nổi: mỏng, sợi chạy tự do sau hình. Thang: cứ 4 kim có một mũi giữ sợi, hợp hình rộng. Ống 2 màu: hai lớp, mặt trong đảo màu, dày hơn.")} /></b>
      <div className="a3-kinds" role="group" aria-label={t("Kiểu dệt mặt trong")}>
        {BACKS.filter(([k]) => k !== "birdseye" || value === k).map(([k, n]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}><BackPic ground={ground} yarn={yarn} back={k} />{t(n)}</button>)}
      </div>
      {value !== "float" && (colors < 2
        ? <p className="a3-s">{t("Áo đang một màu nên các kiểu giống nhau. Đặt hoa văn lên áo để thấy khác.")}</p>
        : <div className="block info"><Icon n="info" /><span>{t("Chưa ghi vào file .DAT: file vẫn dệt sợi nổi. Thợ dựng mặt trong ở KnitPaint.")}</span></div>)}
      {value === "bag" && colors > 2 && <div className="block warn"><Icon n="alert" /><span>{t("Có hàng dùng {n} màu. Ống 2 màu chỉ dệt được hàng tối đa 2 màu.", { n: colors })}</span></div>}
    </div>
  );
}

export function NeckPicker({ value, onPick }: { value: NeckKind; onPick: (k: NeckKind) => void }) {
  const t = useT();
  return (
    <div className="a3-kinds a3-necks" role="group" aria-label={t("Kiểu cổ")}>
      {NECK_STYLES.map((s) => <button key={s.kind} type="button" aria-pressed={value === s.kind} onClick={() => onPick(s.kind)}><NeckPic kind={s.kind} />{t(s.name)}</button>)}
    </div>
  );
}
