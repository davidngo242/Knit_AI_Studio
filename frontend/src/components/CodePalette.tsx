"use client";

/* Bảng mã mũi (Chuyên sâu) và dòng chú thích mũi. Mỗi mũi hiện hình, số và tên; bảng chỉ có số dành cho người đã thuộc mã. */
import { useLang } from "@/lib/i18n";
import { CODES, readableTextColor, stitchNameT } from "@/lib/knit/constants";
import { MAX_CODE } from "@/lib/knit/commands";
import { CODE_GROUPS, CODE_LIST, CODE_MAP, isUnverified, type CodeGroup } from "@/lib/knit/stitchCodes";
import { stitchSymbol } from "@/lib/knit/stitchSymbol";
import InfoTip from "./InfoTip";

const SHORT: Record<CodeGroup, string> = {
  knit: "Dệt", tuck: "Bắt sợi", miss: "Bỏ mũi", transfer: "Chuyển mũi", move: "Dịch mũi", cable: "Vặn thừng", feeder: "Cò dẫn sợi", control: "Điều khiển",
};
const ORDER: CodeGroup[] = ["knit", "tuck", "miss", "transfer", "move", "cable", "feeder", "control"];

const PATHS: Record<string, string> = {
  "knit-front": "M5 6 L12 18 L19 6", "knit-back": "M5 12 H19", "knit-both": "M5 6 L12 18 L19 6 M5 12 H19", miss: "M11 12 h2", tuck: "M6 6 V17 H18 V6",
  "move-left": "M19 12 H5 M10 7 L5 12 L10 17", "move-right": "M5 12 H19 M14 7 L19 12 L14 17", transfer: "M12 5 L19 12 L12 19 L5 12 Z", cable: "M6 6 L18 18 M18 6 L6 18",
};

/** Ô vuông màu của mã, có ký hiệu giống trên lưới; mã không có ký hiệu thì ghi số. */
export function StitchSwatch({ code }: { code: number }) {
  const def = CODES[code], sym = stitchSymbol(code);
  return (
    <i className="stsw" style={def ? { background: def[1], color: readableTextColor(def[1]) } : undefined} aria-hidden="true">
      {sym ? <svg viewBox="0 0 24 24"><path d={PATHS[sym]} /></svg> : code}
    </i>
  );
}

/** Dòng chú thích ở lớp mũi: các mũi có trong mẫu. */
export function StitchLegend({ codes }: { codes: number[] }) {
  const { t } = useLang();
  return (
    <div className="pal-group legend"><span className="pal-label">{t("Mũi trong mẫu")}</span>
      {codes.map((k) => <span key={k} className="lg"><StitchSwatch code={k} />{stitchNameT(k, t)}</span>)}
    </div>
  );
}

export default function CodePalette({ pen, onPen, group, onGroup, used }: { pen: number; onPen: (k: number) => void; group: string; onGroup: (g: string) => void; used: number[] }) {
  const { t } = useLang();
  const name = stitchNameT(pen, t), def = CODE_MAP[pen], full = (id: string) => t(CODE_GROUPS.find((g) => g.id === id)?.vi ?? "");
  const handy = [...new Set([1, 2, 3, 11, 12, 16, 0, ...used])];
  const list = group === "handy" ? handy : CODE_LIST.filter((c) => c.group === group).map((c) => c.code);
  const numbers = group === "all" || group === "free";
  return (
    <div className="codebox" role="group" aria-label={t("Mã màu lệnh mũi")}>
      <div className="codenow">
        <StitchSwatch code={pen} />
        <div>
          <span className="pal-label">{t("Mũi đang chọn")}</span>
          <b title={name}>{name}</b>
          <label className="codein">{t("Mã")} <input type="number" min={0} max={MAX_CODE} value={pen} aria-label={t("Nhập mã mũi 0–255")} onChange={(e) => { const v = Math.round(+e.target.value); if (v >= 0 && v <= MAX_CODE) onPen(v); }} />
            <InfoTip text={<>{def && <>{t("Nhóm")}: {full(def.group)}{def.note ? ` · ${t(def.note)}` : ""}. </>}{isUnverified(pen) ? t("Chưa kiểm chứng với file .dat thật. Xưởng quy ước ý nghĩa cuối cùng.") : t("Theo quy ước KnitPaint (tạm, chờ bảng mã của xưởng). Mã chưa gán vẫn dùng được, xưởng quy ước ý nghĩa.")}</>} />
            {isUnverified(pen) && <i className="tmp">{t("chưa kiểm chứng")}</i>}</label>
        </div>
      </div>
      <div className="codecol">
        <div className="codegroups" role="group" aria-label={t("Nhóm mã")}>
          <button aria-pressed={group === "handy"} onClick={() => onGroup("handy")}>{t("Hay dùng")}</button>
          {ORDER.map((id) => <button key={id} title={full(id)} aria-pressed={group === id} onClick={() => onGroup(id)}>{t(SHORT[id])}</button>)}
          <button aria-pressed={group === "all"} onClick={() => onGroup("all")}>{t("Bảng số")}</button>
          <button aria-pressed={group === "free"} onClick={() => onGroup("free")}>{t("Chưa gán")}</button>
        </div>
        {numbers ? (
          <div className="codegrid">
            {Array.from({ length: MAX_CODE + 1 }, (_, k) => k).filter((k) => (group === "free") !== !!CODE_MAP[k]).map((k) => {
              const d = CODES[k];
              return <button key={k} className="code" style={d ? { background: d[1], color: readableTextColor(d[1]) } : undefined} data-free={!d || undefined} aria-pressed={k === pen} title={`${k} · ${stitchNameT(k, t)}`} aria-label={t("Mã {k}: {name}", { k, name: stitchNameT(k, t) })} onClick={() => onPen(k)}>{k}</button>;
            })}
          </div>
        ) : (
          <div className="codelist">
            {list.map((k) => <button key={k} className="codebtn" aria-pressed={k === pen} aria-label={t("Mã {k}: {name}", { k, name: stitchNameT(k, t) })} onClick={() => onPen(k)}><StitchSwatch code={k} /><span>{stitchNameT(k, t)}</span><small>{k}</small></button>)}
          </div>
        )}
      </div>
    </div>
  );
}
