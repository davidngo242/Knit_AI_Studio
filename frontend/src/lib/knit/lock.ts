/* Giữ chỗ mẫu khi mở: máy khác đang mở thì hỏi trước. */
import { lockProject } from "@/lib/api";
import type { TFn } from "@/lib/i18n";

/** true = được mở. */
export async function claimProject(id: string, t: TFn): Promise<boolean> {
  const lock = await lockProject(id).catch(() => null);
  if (!lock || lock.ok || !lock.holder) return true;
  const who = lock.holder.user ? t("{user} trên máy {machine}", { user: lock.holder.user, machine: lock.holder.machine }) : t("máy {machine}", { machine: lock.holder.machine });
  if (!window.confirm(t("Mẫu này đang được mở bởi {who}. Hai người cùng sửa thì bản lưu sau sẽ đè bản trước. Vẫn mở?", { who }))) return false;
  await lockProject(id, true).catch(() => null);
  return true;
}
