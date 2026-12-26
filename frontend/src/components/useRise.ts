/* Phần bên trong một bảng vừa đổi (sang tab khác, sang bước khác) thì hiện lên êm; lần dựng đầu thì để màn lo. */
import { useLayoutEffect, useRef, type RefObject } from "react";
import { rise } from "@/lib/motion";

/** `pick`: các phần con cần hiện lên, tính sau khi đổi. */
export function useRise(box: RefObject<HTMLElement | null>, key: unknown, pick: string) {
  const was = useRef(key);
  useLayoutEffect(() => {
    if (was.current === key) return;
    was.current = key;
    box.current?.querySelectorAll(pick).forEach((el) => rise(el));
  }, [box, key, pick]);
}
