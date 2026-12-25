"use client";
/* Kho hoa văn bày bằng hình: bấm một hình là đặt lên mảnh. Chỉ nằm ở bảng Thêm hoa văn của Studio. */
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { errorText, getMotif, listMotifs, type MotifBlock } from "@/lib/api";
import { useLang } from "@/lib/i18n";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");

export default function MotifShelf({ online, add }: { online: boolean | null; add: (b: { name: string; cells: number[][] }) => void }) {
  const { t } = useLang();
  const [lib, setLib] = useState<MotifBlock[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    listMotifs("named").then((r) => { if (alive) setLib(r.items.filter((b) => b.thumb)); }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được kho họa tiết."))); });
    return () => { alive = false; };
  }, [online, t]);

  /* Hình tải xong khi người dùng đã sang bước khác thì thôi, không tự đặt lên vải. */
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const pick = async (b: MotifBlock) => {
    setBusy(b.id); setErr("");
    try {
      const full = await getMotif(b.id);
      if (!full.cells?.length) throw new Error(t("Khối này không có lưới mũi."));
      if (here.current) add({ name: full.name, cells: full.cells });
    } catch (e) { setErr(errorText(e, t, t("Không lấy được hoa văn"))); } finally { setBusy(null); }
  };
  const found = (lib ?? []).filter((b) => !q.trim() || [b.name, ...b.aliases].some((n) => plain(n).includes(plain(q.trim()))));

  if (online !== true) return <p className="muted" style={{ fontSize: 13 }}>{t("Cần máy chủ KnitAI để mở kho hoa văn.")}</p>;
  return (
    <>
      <input className="input sm" style={{ marginBottom: 8 }} type="search" value={q} placeholder={t("Tìm: trái tim, tuần lộc…")} aria-label={t("Tìm hoa văn")} onChange={(e) => setQ(e.target.value)} />
      {lib === null && !err && <p className="muted"><span className="spin" /> {t("Đang tải kho họa tiết…")}</p>}
      <div className="mo-lib">
        {found.map((b) => (
          <button key={b.id} type="button" disabled={busy !== null} title={`${t(b.name)} · ${b.width}×${b.height}`} onClick={() => pick(b)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.thumb!} alt="" /><span>{t(b.name)}</span>
          </button>
        ))}
      </div>
      {lib !== null && !found.length && <p className="muted" style={{ fontSize: 13 }}>{t("Không có hoa văn nào khớp.")}</p>}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </>
  );
}
