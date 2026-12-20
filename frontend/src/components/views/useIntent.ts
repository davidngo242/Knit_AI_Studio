"use client";

import { useEffect, useState } from "react";
import { aiParse, type DesignIntent } from "@/lib/api";
import { localParse } from "@/lib/knit/localParse";
import type { Motif } from "@/lib/knit/types";
import type { TFn } from "@/lib/i18n";

/** Gọi AI hiểu mô tả (có trễ 350 ms khi gõ). Mất máy chủ thì dùng bộ luật rút gọn trên trình duyệt. */
export function useIntent(text: string, base: Motif | null, online: boolean | null, rev = 0) {
  const t = text.trim();
  const [res, setRes] = useState<{ key: string; intent: DesignIntent } | null>(null);
  const key = t + "|" + (base ?? "") + "|" + rev;

  useEffect(() => {
    if (!t) return;
    let alive = true;
    const h = setTimeout(() => {
      const done = (intent: DesignIntent) => { if (alive) setRes({ key, intent }); };
      if (online === false) done(localParse(t, base));
      else aiParse(t, base).then(done).catch(() => done(localParse(t, base)));
    }, 350);
    return () => { alive = false; clearTimeout(h); };
  }, [t, base, key, online]);

  if (!t) return { intent: null, loading: false };
  return { intent: res?.intent ?? null, loading: res?.key !== key, stale: res?.key !== key };
}

/** Nguồn của một ý: bộ luật (source là chữ khớp trong câu) hay module AI ngoài (source dạng "(Tên module)"). */
export const sourceOf = (s: string, t: TFn) =>
  s.startsWith("(") ? { ext: true, tag: s.slice(1, -1).split(" (")[0], title: t("Module AI đã kết nối điền ý này") } : { ext: false, tag: t("luật"), title: s ? t("Bộ luật nhận ra từ: “{s}”", { s }) : t("Bộ luật dùng mặc định") };
