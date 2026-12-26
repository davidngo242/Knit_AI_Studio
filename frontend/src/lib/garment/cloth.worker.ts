/* Tính vải rơi ở luồng riêng để nút, tab, chuyển màn không phải chờ. Dựng lại đúng áo và người từ số đo nên thứ tự điểm trùng với bên màn hình. */
import { makeBody } from "./body";
import { buildCloth, stepCloth, type ClothSet } from "./cloth";
import type { BodySize, Sex } from "./types";

export interface ClothJob { set: ClothSet; sex: Sex; size: BodySize; /** Bước đầu còn rối, không gửi về. */ skip: number; steps: number }
export interface ClothFrame { X: Float32Array; Q: Float32Array; at: number }

const GAP = 15; // ms giữa hai lần gửi: khoảng một khung hình
const post = (f: ClothFrame) => (self as unknown as Worker).postMessage(f, [f.X.buffer, f.Q.buffer]);

self.onmessage = (e: MessageEvent<ClothJob>) => {
  const { set, sex, size, skip, steps } = e.data, sim = buildCloth(set, makeBody(sex, size));
  let last = 0;
  for (let i = 1; i <= steps; i++) {
    stepCloth(sim);
    if (i < skip || (i < steps && performance.now() - last < GAP)) continue;
    last = performance.now();
    post({ X: sim.X.slice(), Q: sim.Q.slice(), at: i });
  }
};
