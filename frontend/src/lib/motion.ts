/* Chuyển động chung của app: mềm như vải, dừng êm, không làm thao tác chậm đi.
   Chỉ đổi transform và opacity để trình duyệt chạy ở luồng riêng: màn hình đang bận tính vẫn không giật.
   Nhịp và đường cong cũng khai ở globals.css (--nhip, --em) cho phần chỉ dùng CSS. */

/** Đường cong chung: đi nhanh lúc đầu, thả êm lúc cuối. Trùng --em. */
const SOFT = "cubic-bezier(.22,.8,.24,1)";
const calm = () => typeof matchMedia === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Màn mới hiện lên. Gọi trong layout effect, lúc nội dung đã dựng xong nhưng chưa vẽ.
    Chỉ đổi opacity: transform trên cả màn làm lệch các khung đặt theo cửa sổ (lời chỉ dẫn, bảng nổi). */
export function enter(el: Element | null) {
  if (el && !calm()) el.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 280, easing: SOFT });
}

/** Vật vừa vẽ xong hiện lên. */
export function appear(el: Element) { if (!calm()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: SOFT }); }

/** Phần nhỏ trong bảng vừa đổi nội dung; `dx` khác 0 thì trượt vào từ bên phải. */
export function rise(el: Element, dx = 0) {
  if (!calm()) el.animate([{ opacity: 0, transform: `translate(${dx}px,${dx ? 0 : 6}px)` }, { opacity: 1, transform: "none" }], { duration: dx ? 300 : 220, easing: SOFT });
}

type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;
/** Biến đổi đưa khung `to` về đúng chỗ và cỡ của khung `from` (gốc ở góc trái trên). */
export const between = (from: Box, to: Box) => `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
/** Hai khung coi như trùng nhau: khỏi chạy. */
export const same = (a: Box, b: Box) => (["left", "top", "width", "height"] as const).every((k) => Math.abs(a[k] - b[k]) < 1);

const gliding = new WeakMap<Element, Animation>();
/** Vật lướt từ khung cũ (toạ độ màn hình) về chỗ và cỡ đang có; bấm giữa chừng thì đi tiếp từ chỗ đang đứng. */
export function glide(el: HTMLElement, from: Box) {
  gliding.get(el)?.cancel();
  const to = el.getBoundingClientRect();
  if (calm() || !to.width || !to.height || !from.width || !from.height || same(from, to)) return;
  gliding.set(el, el.animate([{ transformOrigin: "0 0", transform: between(from, to) }, { transformOrigin: "0 0", transform: "none" }], { duration: 340, easing: SOFT }));
}

let now: ViewTransition | null = null;
/** Đổi mảnh vải khác: vải cũ tan vào vải mới thay vì nháy. Khung quanh vải phải giữ nguyên chỗ; khung đổi thì dùng glide. `swap` phải vẽ xong ngay khi trả về (flushSync). */
export function crossfade(swap: () => void) {
  if (calm() || !document.startViewTransition) { swap(); return; }
  const root = document.documentElement, v = document.startViewTransition(swap);
  root.dataset.vai = "";
  const off = () => { if (now === v) { now = null; delete root.dataset.vai; } };
  now = v;
  v.ready.catch(() => undefined); // bị lượt sau thay thì thôi
  v.finished.then(off, off);
}

const ON = ["aria-pressed", "aria-selected", "aria-current"];
const GROUP = ".seg,.rtabs,.a3-tabs";
const lit = (v: string | null) => v !== null && v !== "false";
/** Nền của nút đang chọn trượt từ nút cũ sang nút mới trong cùng một nhóm. Nền đó là ::after của nút (globals.css, mục Chuyển động). */
export function slidePicks(root: Element): () => void {
  const mo = new MutationObserver((list) => {
    const off = new Map<Element, HTMLElement>(), on: HTMLElement[] = [];
    for (const m of list) {
      const b = m.target as HTMLElement, box = b.closest(GROUP);
      if (!box) continue;
      const was = lit(m.oldValue), is = lit(b.getAttribute(m.attributeName!));
      if (was && !is) off.set(box, b); else if (!was && is) on.push(b);
    }
    if (!on.length || calm()) return;
    for (const b of on) {
      const from = off.get(b.closest(GROUP)!)?.getBoundingClientRect(), to = b.getBoundingClientRect();
      if (from?.width && to.width && Math.abs(from.top - to.top) < 4) b.animate([{ transformOrigin: "0 0", transform: between(from, to) }, { transformOrigin: "0 0", transform: "none" }], { duration: 260, easing: SOFT, pseudoElement: "::after" });
    }
  });
  mo.observe(root, { subtree: true, attributes: true, attributeFilter: ON, attributeOldValue: true });
  return () => mo.disconnect();
}
