"use client";

import { useEffect, useState } from "react";
import { checkPackages, checkProgram, errorText, tryProgram, type CheckedProgramPiece, type PackageIn, type ProgramBody } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { ONE_SIZE, oldWay } from "@/lib/knit/keep";
import type { Kept } from "@/lib/knit/types";

/** Bản sắp xuất. `stored`: mã mẫu khi bản đang mở đúng là bản đã lưu, kiểm và xuất thẳng từ hồ sơ. */
export interface ExportPlan {
  stored: string | null;
  id: string | null; kind: "app" | "garment"; name: string; size: string; program: ProgramBody & { pieces: NonNullable<ProgramBody["pieces"]> };
  /** Cùng các mảnh theo khuôn gói cũ, chỉ dùng khi bật đường xuất cũ. */
  old: () => PackageIn[];
}
export const pickOf = (p: ExportPlan) => ({ size: p.size || ONE_SIZE, pieces: p.program.pieces.map((x) => x.id) });
/** Cách đặt cò gửi kèm: mẫu mới theo bảng sợi, mẫu cũ giữ như đang có. */
export const carriersFor = (k: Kept, id: string | null | undefined) => k.carriers ?? (id ? undefined : "table");

async function ask(p: ExportPlan): Promise<CheckedProgramPiece[]> {
  if (oldWay()) return (await checkPackages(p.old())).pieces.map((x, i) => ({ ...x, id: String(i), signed: null, carriers: p.old()[i].palette.map((_, k) => k + 1) }));
  return (await (p.stored ? checkProgram(p.stored, pickOf(p)) : tryProgram({ project_id: p.id, kind: p.kind, name: p.name.trim().slice(0, 120) || "KnitAI", size: p.size || ONE_SIZE, program: p.program }))).pieces;
}

/** Kết quả kiểm quyết định của máy chủ cho đúng các mảnh sắp xuất. `plan` phải giữ nguyên tham chiếu khi mẫu không đổi. */
export function useServerCheck(plan: ExportPlan, online: boolean | null): { checking: boolean; out: CheckedProgramPiece[] | null; err: string } {
  const t = useT();
  const [res, setRes] = useState<{ plan: ExportPlan; out: CheckedProgramPiece[] | null; err: string } | null>(null);
  useEffect(() => {
    if (!online) return;
    let alive = true;
    ask(plan)
      .then((out) => { if (alive) setRes({ plan, out, err: "" }); })
      .catch((e) => { if (alive) setRes({ plan, out: null, err: errorText(e, t, t("Máy chủ chưa kiểm được mẫu")) }); });
    return () => { alive = false; };
  }, [plan, online, t]);
  const cur = res?.plan === plan ? res : null;
  return { checking: !!online && !cur, out: cur?.out ?? null, err: cur?.err ?? "" };
}
