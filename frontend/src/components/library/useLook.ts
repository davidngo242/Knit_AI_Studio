/* Ảnh áo của một ô thư viện: chỉ dựng khi ô lọt vào màn hình, có ảnh cất rồi thì dùng ngay. */
import { useEffect, useState, type RefObject } from "react";
import type { ProjectSummary } from "@/lib/api";
import { keepLook, keptLook, lookKey, lookOf, lookStamp, renderLook, setOf, type Kept } from "@/lib/garment/look";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";

export function useLook(rows: ProjectSummary[], gauges: Record<GaugeId, GaugeInfo>, box: RefObject<HTMLElement | null>): { look: Kept | null; busy: boolean } {
  const id = lookKey(rows) + "|" + lookStamp(rows), can = rows[0].kind !== "dat";
  const [got, setGot] = useState<{ id: string; look: Kept | null } | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [box]);
  useEffect(() => {
    if (!seen || !can) return;
    let off = false;
    const done = (look: Kept | null) => { if (!off) setGot({ id, look }); };
    (async () => {
      const had = await keptLook(rows);
      if (had) return done(had);
      const l = await lookOf(rows, gauges);
      if (!l) return done(keepLook(rows, null, false));
      if (off) return;
      const url = await renderLook(l.g, await setOf(l.g, gauges), 600, 600, () => off);
      done(keepLook(rows, url, l.own));
    })().catch(() => done(null)); // lỗi tạm thời: giữ ảnh lưới, lần sau thử lại
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- id đổi khi mẫu đổi
  }, [seen, can, id, gauges]);
  return { look: got?.id === id ? got.look : null, busy: can && seen && got?.id !== id };
}
