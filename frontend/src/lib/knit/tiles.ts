/* Vẽ lưới hàng chục nghìn ô mà chỉ có vài trăm kiểu ô: mỗi kiểu vẽ một lần, còn lại chép điểm ảnh theo từng hàng.
   Gọi lệnh vẽ cho từng ô làm đứng màn hình mỗi lần chuyển mảnh, đổi cách nhìn. */

/** `keyOf` = -1 thì để trống; `draw` vẽ ô (r, c) tại gốc (0, 0), chỉ được gọi cho ô đầu tiên của mỗi kiểu.
    Ghi đè cả canvas từ góc trái trên, không hoà với hình đang có. */
export function paintTiles(...a: Parameters<typeof tileRows>) { for (const row of tileRows(...a)) void row; }

/** Như paintTiles nhưng nghỉ sau mỗi hàng, để chia việc ra nhiều khung hình (soon). */
export function* tileRows(
  x: CanvasRenderingContext2D, W: number, H: number, w: number, h: number,
  keyOf: (r: number, c: number) => number,
  draw: (t: CanvasRenderingContext2D, r: number, c: number) => void,
): Generator<void> {
  const one = document.createElement("canvas"); one.width = w; one.height = h;
  const t = one.getContext("2d", { willReadFrequently: true })!;
  const tiles = new Map<number, Uint32Array>();
  const line = W * w, band = x.createImageData(line, h), px = new Uint32Array(band.data.buffer);
  for (let r = 0; r < H; r++) {
    px.fill(0);
    for (let c = 0; c < W; c++) {
      const key = keyOf(r, c);
      if (key === -1) continue;
      let tile = tiles.get(key);
      if (!tile) {
        t.clearRect(0, 0, w, h); draw(t, r, c);
        tiles.set(key, (tile = new Uint32Array(t.getImageData(0, 0, w, h).data.buffer)));
      }
      for (let y = 0, i = 0, o = c * w; y < h; y++, o += line) for (let k = 0; k < w; k++) px[o + k] = tile[i++];
    }
    x.putImageData(band, 0, r * h);
    yield;
  }
}

const SLICE = 7; // ms mỗi khung hình: còn chỗ cho chuyển động khác
/** Làm `work` từng chút một, phần đầu làm ngay; xong thì gọi `done(late)`, late = đã phải sang khung hình sau. Trả về hàm bỏ dở. */
export function soon(work: Iterator<void>, done: (late: boolean) => void): () => void {
  let raf = 0;
  const step = (late: boolean) => {
    const t0 = performance.now();
    while (performance.now() - t0 < SLICE) if (work.next().done) { done(late); return; }
    raf = requestAnimationFrame(() => step(true));
  };
  step(false);
  return () => cancelAnimationFrame(raf);
}
