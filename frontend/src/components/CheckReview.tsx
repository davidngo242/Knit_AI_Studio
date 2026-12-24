"use client";

/* Bảng bên phải của bước Kiểm tra: nói mẫu đã xuất được chưa, rồi từng việc cần xem, mỗi lần mở một việc.
   Mục đã đạt gom vào một dòng để không lấn việc cần làm. */
import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import type { Issue } from "@/lib/knit/checks";
import type { Region } from "@/lib/knit/spots";
import Icon from "./Icon";
import InfoTip from "./InfoTip";

export type Tone = "ok" | "warn" | "err" | "wait";
export interface ReviewItem { key: string; it: Issue }

/** Câu đời thường cho từng luật; luật không có ở đây thì dùng nguyên câu của bộ kiểm. */
const PLAIN: Record<string, string> = {
  float: "Mặt trong có đoạn sợi thả dài, mặc vào dễ vướng tay. Để phần mềm ghim sợi lại bằng nút bên dưới.",
  float_front: "Hoa văn nằm trên phần bo, sợi màu khác chạy ngang phía trước nên có thể lộ ra mặt phải. Dời hoa văn khỏi bo, hoặc giữ nguyên nếu chấp nhận được.",
  gap: "Sợi chạy ngang qua chỗ trống rộng, như khe cổ. Nhờ thợ máy xem trước khi chạy.",
  k11: "Cò kéo sợi đi xa qua chỗ trống, như khe cổ. Nhờ thợ máy xem trước khi chạy.",
  narrow_fast: "Mép áo bớt kim dày quá, dệt ra dễ ngắn hơn số tính. Tăng chiều cao đoạn giảm (sâu cổ, cao mũ tay, cao nách), hoặc giữ nguyên nếu thợ đồng ý.",
  rib_multiple: "Số kim không chia hết theo gân của bo nên hai mép không đều. Đổi bề rộng mảnh vài kim.",
  tuck_adjacent: "Hai mũi bắt sợi nằm sát nhau, vải dễ bị thủng. Đổi một trong hai mũi ở bước Cách dệt, chế độ Chuyên sâu.",
};
const ruleOf = (it: Issue) => it.rule ?? it.check ?? "";

/** Hình mặt vải phóng to cho lỗi hay gặp. */
function Figure({ rule }: { rule: string }) {
  const vee = (x: number, y: number) => <path key={x + "." + y} className="st" d={`M${x} ${y} l9 11 l9 -11`} />;
  const bar = (x: number, y: number) => <path key={x + "." + y} className="st" d={`M${x} ${y + 5} h18`} />;
  const xs = Array.from({ length: 10 }, (_, i) => 20 + i * 24);
  let body: ReactNode = null;
  if (rule === "float") body = <>{xs.map((x) => [bar(x, 12), bar(x, 30), bar(x, 48)])}<path className="yarn" d="M29 36 C70 74 190 74 245 36" /><circle className="dot" cx="29" cy="36" r="4" /><circle className="dot" cx="245" cy="36" r="4" /></>;
  else if (rule === "float_front") body = <>{xs.map((x, i) => [12, 30, 48].map((y) => (i % 2 ? bar(x, y) : vee(x, y))))}<path className="yarn" d="M12 38 H268" /></>;
  else if (rule === "gap" || rule === "k11") body = <><path className="pc" d="M12 8 H92 V64 H12 Z M188 8 H268 V64 H188 Z" /><path className="yarn" d="M40 36 H240" /></>;
  else if (rule === "tuck_adjacent") body = <>{xs.map((x, i) => (i === 4 || i === 5 ? null : [12, 30, 48].map((y) => vee(x, y))))}<ellipse className="hole" cx="140" cy="38" rx="18" ry="22" /><path className="yarn" d="M118 14 V26 H138 V14 M142 14 V26 H162 V14" /></>;
  else if (rule === "neck_cut") body = <><path className="pc" d="M60 8 H112 L140 46 L168 8 H220 V68 H60 Z" /><circle className="yarn" cx="140" cy="40" r="17" /></>;
  return body && <svg className="rvfig" viewBox="0 0 280 72" aria-hidden="true">{body}</svg>;
}

export default function CheckReview({ tone, title, sub, items, open, setOpen, regions, at, goTo, rowNo, actions, more, table }: {
  tone: Tone; title: string; sub: string; items: ReviewItem[];
  open: string | null; setOpen: (key: string | null) => void;
  /** Các vùng của mục đang mở, vùng đang xem, và nhảy tới vùng. */
  regions: Region[]; at: number; goTo: (i: number) => void; rowNo: (r: number) => number;
  actions: (it: Issue) => ReactNode; more: (it: Issue) => ReactNode; table?: ReactNode;
}) {
  const { t } = useLang();
  const of = (l: Issue["l"]) => items.filter((x) => x.it.l === l), ok = of("ok"), info = of("info");
  const R = regions[Math.min(at, regions.length - 1)], total = regions.reduce((a, r) => a + r.n, 0);
  const span = (a: number, b: number) => (a === b ? `${a}` : `${Math.min(a, b)}–${Math.max(a, b)}`);

  const card = ({ key, it }: ReviewItem) => {
    const on = key === open, rule = ruleOf(it), plain = PLAIN[rule];
    return (
      <li key={key} className={"rvcard " + it.l + (on ? " on" : "")}>
        <button type="button" className="rvcard-h" aria-expanded={on} onClick={() => setOpen(on ? null : key)}>
          <i className={"rvdot " + it.l} aria-hidden="true" /><b>{it.t}</b><Icon n="next" />
        </button>
        {on && (
          <div className="rvcard-b">
            <Figure rule={rule} />
            <p>{plain ? t(plain) : it.d}{plain && <> <InfoTip text={it.d} /></>}</p>
            {R && (
              <div className={"rvnav" + (regions.length < 2 ? " one" : "")} role="group" aria-label={t("Chỗ cần xem trên lưới")}>
                {regions.length > 1 && <button type="button" className="tool" aria-label={t("Vùng trước")} onClick={() => goTo((at - 1 + regions.length) % regions.length)}><Icon n="back" /></button>}
                <button type="button" className="rvnav-at" title={t("Xem trên lưới")} onClick={() => goTo(at)}>
                  <b>{regions.length > 1 ? t("Vùng {a} / {b}", { a: at + 1, b: regions.length }) : t("Xem trên lưới")}</b>
                  <small>{t("Hàng {r} · Kim {c}", { r: span(rowNo(R.r1), rowNo(R.r0)), c: span(R.c0 + 1, R.c1 + 1) })}</small>
                </button>
                {regions.length > 1 && <button type="button" className="tool" aria-label={t("Vùng sau")} onClick={() => goTo((at + 1) % regions.length)}><Icon n="next" /></button>}
              </div>
            )}
            {R && total > 1 && <p className="rvmark"><i aria-hidden="true" />{t("{n} chỗ đang tô vàng trên lưới", { n: total })}</p>}
            <div className="rvact">{actions(it)}</div>
            {more(it)}
          </div>
        )}
      </li>
    );
  };
  // Chỉ một mức thì câu kết luận ở trên đã nói đủ, không lặp tên nhóm
  const both = of("err").length > 0 && of("warn").length > 0;
  const group = (l: "err" | "warn", name: string, level: string) => of(l).length > 0 && (
    <section aria-label={name}>{both && <h3 className="rvh">{name}<small>{level}</small></h3>}<ul className="rvlist">{of(l).map(card)}</ul></section>
  );

  return (
    <div className="rpane rv" role="tabpanel">
      <div className={"rvtop " + tone} aria-live="polite">
        <span className="rvtop-i" aria-hidden="true">{tone === "wait" ? <span className="spin" /> : <Icon n={tone === "ok" ? "check" : "alert"} />}</span>
        <div><h2>{title}</h2><p>{sub}</p></div>
      </div>
      {group("err", t("Phải sửa"), t("mục Đỏ"))}
      {group("warn", t("Nên xem lại"), t("mục Vàng"))}
      {ok.length > 0 && (
        <details className="rvmore"><summary><i className="rvdot ok" aria-hidden="true" />{t("{n} mục đã đạt", { n: ok.length })}</summary>
          <ul className="rvok">{ok.map(({ key, it }) => <li key={key}><Icon n="check" /><span>{it.t}</span><InfoTip text={it.d} /></li>)}</ul>
        </details>
      )}
      {info.length > 0 && (
        <details className="rvmore"><summary><i className="rvdot info" aria-hidden="true" />{t("{n} lưu ý thêm", { n: info.length })}</summary>
          <ul className="rvlist">{info.map(card)}</ul>
        </details>
      )}
      {table}
    </div>
  );
}
