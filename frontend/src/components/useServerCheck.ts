"use client";

import { useEffect, useMemo, useState } from "react";
import { checkPackages, checkProgram, errorText, tryProgram, type CheckedProgramPiece, type PackageIn, type ProgramBody } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { MACHINES } from "@/lib/knit/constants";
import { carrierKey } from "@/lib/knit/carriers";
import { ONE_SIZE, oldWay } from "@/lib/knit/keep";
import { packageOfDoc } from "@/lib/knit/package";
import { programOfDoc, sizeOfDoc } from "@/lib/knit/program";
import { packageOf, type Fabric } from "@/lib/garment/fabric";
import { isSaved } from "@/lib/garment/kho";
import { programOfGarment } from "@/lib/garment/program";
import type { Garment } from "@/lib/garment/types";
import type { Doc, GaugeInfo, GridResult, Kept } from "@/lib/knit/types";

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

/** Bản sắp xuất của mẫu Studio, dùng chung cho bước Kiểm tra và Xuất xưởng. `clean`: bản đang mở đúng là bản đã lưu. */
export function planOfDoc(doc: Pick<Doc, "P" | "set" | "edits" | "sedits" | "serverId" | "carriers"> & Partial<Pick<Doc, "yarn">>, g: GridResult, now: GaugeInfo, clean: boolean): ExportPlan {
  const { P, set, edits, sedits, serverId, carriers, yarn = [] } = doc;
  return {
    stored: clean ? serverId : null, id: serverId, kind: "app", name: P.name, size: sizeOfDoc(P),
    program: { ...programOfDoc({ P, set, edits, sedits, yarn }, now, g), carriers: carriersFor({ carriers }, serverId) },
    old: () => [packageOfDoc({ P, set, yarn: [] }, g, now, { project_id: null, machine: MACHINES[0].id, mockup_png: null })],
  };
}

/** Bản sắp xuất của cả áo, dùng chung cho tab Cách dệt, Từng bước và màn Xuất cả áo. */
export const planOfGarment = (g: Garment, parts: Fabric[], G: GaugeInfo): ExportPlan => ({
  stored: isSaved(g) && g.rev ? g.sid! : null, id: g.sid ?? null, kind: "garment", name: g.name.trim() || "Áo 3D", size: g.size,
  program: { ...programOfGarment(g, parts, G), carriers: carriersFor(g, g.sid) }, old: () => parts.map((p) => packageOf(p, g, "", MACHINES[0].id)),
});

async function ask(p: ExportPlan): Promise<CheckedProgramPiece[]> {
  if (oldWay()) return (await checkPackages(p.old())).pieces.map((x, i) => ({ ...x, id: String(i), signed: null, carriers: p.old()[i].palette.map((_, k) => k + 1) }));
  return (await (p.stored ? checkProgram(p.stored, pickOf(p)) : tryProgram({ project_id: p.id, kind: p.kind, name: p.name.trim().slice(0, 120) || "KnitAI", size: p.size || ONE_SIZE, program: p.program }))).pieces;
}

export interface ServerCheck { checking: boolean; out: CheckedProgramPiece[] | null; err: string }
/** Kết quả kiểm quyết định của máy chủ cho đúng các mảnh sắp xuất. `plan` phải giữ nguyên tham chiếu khi mẫu không đổi; null = chưa cần kiểm. `wait`: chờ ngừng sửa bấy nhiêu ms rồi mới hỏi. */
export function useServerCheck(plan: ExportPlan | null, online: boolean | null, wait = 0): ServerCheck {
  const t = useT();
  const [res, setRes] = useState<{ plan: ExportPlan; out: CheckedProgramPiece[] | null; err: string } | null>(null);
  useEffect(() => {
    if (!online || !plan) return;
    let alive = true;
    const run = () => ask(plan)
      .then((out) => { if (alive) setRes({ plan, out, err: "" }); })
      .catch((e) => { if (alive) setRes({ plan, out: null, err: errorText(e, t, t("Máy chủ chưa kiểm được mẫu")) }); });
    const timer = wait ? setTimeout(run, wait) : (run(), undefined);
    return () => { alive = false; clearTimeout(timer); };
  }, [plan, online, t, wait]);
  const cur = plan && res?.plan === plan ? res : null;
  return { checking: !!online && !!plan && !cur, out: cur?.out ?? null, err: cur?.err ?? "" };
}

/** Cò (R3) của từng chỉ số màu như file sẽ xuất, lấy từ máy chủ; null = chưa biết. Vẽ thêm mũi mà cách chia cò không đổi thì không hỏi lại. */
export function useCarriers(doc: Doc, g: GridResult, now: GaugeInfo, clean: boolean, online: boolean | null, on: boolean): number[] | null {
  const key = useMemo(() => (on ? carrierKey(doc, g) : ""), [on, doc, g]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ dựng lại khi `key` đổi, dựng theo từng nét vẽ thì chậm
  const plan = useMemo(() => (key ? planOfDoc(doc, g, now, clean) : null), [key, now]);
  return useServerCheck(plan, online, 300).out?.[0]?.carriers ?? null;
}
