"use client";

import { useEffect, useState } from "react";
import { checkPackages, errorText, type CheckedPiece, type PackageIn } from "@/lib/api";
import { useT } from "@/lib/i18n";

/** Kết quả kiểm quyết định của máy chủ cho đúng các mảnh sắp xuất. `pieces` phải giữ nguyên tham chiếu khi lưới không đổi. */
export function useServerCheck(pieces: PackageIn[], online: boolean | null): { checking: boolean; out: CheckedPiece[] | null; err: string } {
  const t = useT();
  const [res, setRes] = useState<{ pieces: PackageIn[]; out: CheckedPiece[] | null; err: string } | null>(null);
  useEffect(() => {
    if (!online) return;
    let alive = true;
    checkPackages(pieces)
      .then((r) => { if (alive) setRes({ pieces, out: r.pieces, err: "" }); })
      .catch((e) => { if (alive) setRes({ pieces, out: null, err: errorText(e, t, t("Máy chủ chưa kiểm được mẫu")) }); });
    return () => { alive = false; };
  }, [pieces, online, t]);
  const cur = res?.pieces === pieces ? res : null;
  return { checking: !!online && !cur, out: cur?.out ?? null, err: cur?.err ?? "" };
}
