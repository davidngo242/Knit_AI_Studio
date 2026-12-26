/* Hình 3D của áo (three.js). Chỉ nạp khi mở màn Áo 3D. */
import * as T from "three";
import type { Body } from "./body";
import type { ClothFrame, ClothJob } from "./cloth.worker";
import { buildCloth, stepCloth, strain, type Panel, type Sim } from "./cloth";
import type { Swatch } from "./draw";
import { foldsOf, raise, shade, type Folds } from "./folds";
import { gridKey } from "./garment";
import { clothSet, wornRows, type PieceSet } from "./pieces";
import { refine, wholeBody, type Fine } from "./surface";
import type { PieceKey } from "./types";
import { makeYarn, type Box, type Yarn } from "./yarn";

const HOME = { a: -14, e: 4, d: 196, y: -34 }; // góc nhìn lúc mở
const SETTLE = 230; // số bước mô phỏng tới khi áo nằm yên
const START = 70; // bước đầu vải còn rối, chưa cho hiện
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Áo đã nằm yên của vài lần mặc gần nhất: quay lại màn Áo 3D hay mở lại áo cũ thì hiện ngay, không may lại. */
const RESTED = new Map<string, Pick<Sim, "X" | "Q">>();
const restKey = (set: PieceSet, b: Body) => JSON.stringify([clothSet(set), b.sex, b.size]);
function rest(key: string, s: Sim) {
  RESTED.delete(key); RESTED.set(key, { X: s.X.slice(), Q: s.Q.slice() });
  if (RESTED.size > 8) RESTED.delete(RESTED.keys().next().value!);
}

/** Lưới mịn và nếp của từng mảnh, chỉ theo áo và người: tính sẵn từng mảnh trong lúc chờ vải rơi, áo cũ thì dùng lại. */
type Cut = { f: Fine; folds?: Folds };
const CUTS = new Map<string, Cut[]>();
function cutsOf(key: string): Cut[] {
  const had = CUTS.get(key) ?? [];
  CUTS.delete(key); CUTS.set(key, had);
  if (CUTS.size > 3) CUTS.delete(CUTS.keys().next().value!);
  return had;
}
function foldsFor(p: Panel, f: Fine, sim: Sim, set: PieceSet): Folds {
  const cloth = clothSet(set), top = p.rows[p.nr - 1] / set.rpc;
  return foldsOf(p, f, sim, texOf(p) === "sleeve" ? { hemCm: cloth.sleeve.hem / set.rpc, pit: cloth.m.sleeve_length } : { hemCm: cloth.front.hem / set.rpc, pit: top - set.m.armhole_depth });
}

/** Một bước của lò xo tắt dần: bắt đầu êm, dừng êm, bấm giữa chừng thì đổi hướng không giật. Trả về [vị trí, vận tốc]. */
export function ease(x: number, v: number, to: number, dt: number, w = 9): [number, number] {
  const d = x - to, k = (v + w * d) * dt, e = Math.exp(-w * dt);
  return [to + (d + k) * e, (v - w * k) * e];
}
export type TexId = PieceKey | "collar";
const texOf = (p: Panel): TexId => (p.id === "sleeveL" || p.id === "sleeveR" ? "sleeve" : p.id);

export type TapeId = "neck" | "chest" | "waist" | "hip" | "shoulder" | "arm" | "sleeve";
const GIRTHS: TapeId[] = ["neck", "chest", "waist", "hip"];
export interface Point3 { piece: PieceKey; /** cm từ mép trái, từ hàng trên cùng */ x: number; y: number }

/** Trình duyệt vẽ 3D bằng bộ xử lý thường (không có card đồ họa dùng được). */
let soft: boolean | undefined;
function softwareGL(): boolean {
  if (soft !== undefined) return soft; // mở thử một lần là đủ
  const gl = document.createElement("canvas").getContext("webgl2"), x = gl?.getExtension("WEBGL_debug_renderer_info"), n = gl && x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return (soft = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n));
}

/** Bàn tay khép: [cách cổ tay, nửa rộng trước sau, nửa dày, lệch ra trước], đơn vị = bán kính cổ tay / 2,42. */
const HAND = [[2, 2.75, 1.9, 0], [4.5, 3.5, 1.75, .15], [7.5, 4, 1.6, .25], [9.5, 3.95, 1.45, .25], [12, 3.6, 1.25, .1], [14.5, 3.05, 1.05, -.1], [16.4, 2.2, .8, -.3], [17.3, 1.1, .45, -.4], [17.5, .01, .01, -.4]];
/** Bo tay dài quá cổ tay thì ôm ra ngoài bàn tay; mô phỏng chỉ biết ống tay tròn. */
function clearHand(P: Float32Array, m: Body, A: Body["arms"][number]) {
  const h = m.rad(A, A.wrist) / 2.42, d = new T.Vector3(...A.d), fwd = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), out = d.clone().cross(fwd), p = new T.Vector3(), o = new T.Vector3(...A.a), rows = [[-1.5, 2.6, 2.05, 0], ...HAND];
  for (let i = 0; i < P.length; i += 3) {
    p.set(P[i], P[i + 1], P[i + 2]).sub(o);
    const t = (p.dot(d) - A.wrist) / h, k = rows.findIndex((r) => r[0] > t);
    if (k < 1) continue;
    const a = rows[k - 1], b = rows[k], u = (t - a[0]) / (b[0] - a[0]), at = (q: number) => a[q] + (b[q] - a[q]) * u, x = p.dot(fwd) - at(3) * h, y = p.dot(out), e = Math.hypot(x / (at(1) * h + .4), y / (at(2) * h + .4));
    if (e < 1 && e > .05) { const g = 1 / e - 1; for (let q = 0; q < 3; q++) P[i + q] += (fwd.getComponent(q) * x + out.getComponent(q) * y) * g; }
  }
}
/** Bóng mềm dưới chân đế. */
function pool(): T.CanvasTexture {
  const cv = document.createElement("canvas"), x = cv.getContext("2d")!, g = x.createRadialGradient(128, 128, 8, 128, 128, 126);
  cv.width = cv.height = 256;
  for (const [t, a] of [[0, .5], [.18, .34], [.45, .13], [.75, .03], [1, 0]]) g.addColorStop(t, `rgba(38,28,22,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(cv);
}

export class GarmentScene {
  private weak = softwareGL();
  private ren: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam = new T.PerspectiveCamera(30, 1, 10, 900);
  private floor: T.Mesh;
  private orbit = { a: HOME.a, e: HOME.e, d: HOME.d, to: HOME.a, dto: HOME.d };
  /** Vận tốc xoay, phóng, nâng hạ của góc nhìn. */
  private vel = { a: 0, d: 0, y: 0 };
  private look = new T.Vector3(0, HOME.y, 0);
  private lookTo = HOME.y;
  private auto = false;
  private yarn = {} as Record<TexId, Yarn>;
  private keys: Partial<Record<TexId, string>> = {};
  private wear: { p: Panel; f: Fine; folds: Folds; id: TexId; mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial> }[] = [];
  private zip: { /** [mảnh, điểm mịn] */ v: [number, number][]; mesh: T.Mesh<T.BufferGeometry, T.MeshLambertMaterial> } | null = null;
  private doll: T.Group | null = null;
  private tapes: T.Group | null = null;
  private bare: { labels: Record<TapeId, string>; focus: TapeId | null } | null = null;
  private body: Body | null = null;
  private sim: Sim | null = null;
  private set: PieceSet | null = null;
  private left = 0;
  private next: { set: PieceSet; body: Body; sim: Sim; left: number } | null = null;
  /** Luồng riêng tính vải; null = máy không chạy được, tính ngay trên màn hình. */
  private hand: Worker | null = null;
  /** Kết quả mới nhất của luồng riêng, chờ khung hình kế tiếp. */
  private got: ClothFrame | null = null;
  private key = "";
  /** Việc chuẩn bị áo mới, mỗi khung hình làm một ít; xong hết mới đụng tới vải. */
  private jobs: (() => void)[] = [];
  /** Đang chờ card đồ họa chuẩn bị cách vẽ: chưa vẽ khung nào, để màn hình không đứng. */
  private cold = true;
  private gone = false;
  private need = true;
  private flip = false;
  private heat = false;
  private hot = false;
  private ground = "#888888";
  private raf = 0;
  /** Độ nét lúc đang chuyển động: tự hạ khi máy vẽ không kịp, đứng yên thì vẽ lại nét đủ. */
  private quick = this.weak ? 1 : 9;
  private last = 0;
  private tick = 0;
  private slow = 0;
  private size = [0, 0, 0];
  private still = 0;
  private ray = new T.Raycaster();
  private pin: T.Mesh;
  private spot: Point3 | null = null;
  private boxes: Partial<Record<TexId, Box>> = {};

  constructor(private canvas: HTMLCanvasElement, private onReady: (ready: boolean) => void) {
    this.ren = new T.WebGLRenderer({ canvas, antialias: !this.weak, alpha: true });
    this.ren.shadowMap.enabled = true; this.ren.shadowMap.autoUpdate = false; // bóng chỉ vẽ lại khi vải hoặc người đổi, xoay thì dùng lại
    this.ren.toneMapping = T.NoToneMapping;
    // Phòng chụp: đèn chính lớn bên trái cao, tường phản sáng ấm bên phải, đèn ven phía sau tách áo khỏi phông
    this.scene.add(new T.HemisphereLight("#fafaff", "#bbb1a8", 1.56));
    const key = new T.DirectionalLight("#fffbf6", 2.9);
    key.position.set(-105, 95, 92); key.castShadow = true; key.shadow.mapSize.setScalar(this.weak ? 1024 : 2048); key.shadow.radius = 6;
    Object.assign(key.shadow.camera, { left: -85, right: 85, top: 70, bottom: -120, near: 10, far: 460 });
    key.shadow.bias = -.0006; key.shadow.normalBias = .6;
    const back = new T.DirectionalLight("#eef1ff", 1.9), side = new T.DirectionalLight("#fff5ec", .6);
    back.position.set(95, 60, -110); side.position.set(120, 5, 60);
    this.floor = new T.Mesh(new T.PlaneGeometry(150, 150), new T.MeshBasicMaterial({ map: pool(), transparent: true, depthWrite: false }));
    this.floor.rotation.x = -Math.PI / 2;
    this.pin = new T.Mesh(new T.RingGeometry(1.7, 2.4, 40), new T.MeshBasicMaterial({ color: "#2159c9", side: T.DoubleSide, depthTest: false, transparent: true }));
    this.pin.renderOrder = 9; this.pin.visible = false;
    this.scene.add(key, back, side, this.floor, this.pin);
    for (const id of ["front", "back", "sleeve", "collar"] as TexId[]) this.yarn[id] = makeYarn(this.ren.capabilities.getMaxAnisotropy());
    this.ren.debug.checkShaderErrors = false; // hỏi lỗi shader bắt màn hình đứng chờ card đồ họa dịch xong
    this.raf = requestAnimationFrame(this.frame);
  }

  dispose() {
    cancelAnimationFrame(this.raf); this.gone = true; delete this.canvas.dataset.on;
    this.fire(); this.jobs = [];
    this.scene.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } });
    Object.values(this.yarn).forEach((t) => t.dispose());
    this.ren.dispose();
  }

  /** Mặc áo mới lên người: may lại và thả cho vải rơi. `still` = chỉ cần áo đã nằm yên (chụp ảnh). */
  dress(set: PieceSet, body: Body, still = false) {
    const key = restKey(set, body), had = RESTED.get(key), start = still || calm() ? SETTLE : START;
    this.fire(); this.key = key;
    if (!had) this.hire({ set: clothSet(set), sex: body.sex, size: body.size, skip: start, steps: SETTLE });
    const cuts = cutsOf(key);
    this.next = null;
    this.jobs = [() => {
      const sim = buildCloth(clothSet(set), body);
      if (had) { sim.X.set(had.X); sim.Q.set(had.Q); sim.t = SETTLE; }
      this.next = { set, body, sim, left: had ? 0 : start };
      this.jobs.push(...sim.panels.flatMap((p, i) => [() => { cuts[i] ??= { f: refine(p) }; }, () => { cuts[i].folds ??= foldsFor(p, cuts[i].f, sim, set); }]));
    }];
    if (!this.doll) { this.body = body; this.jobs.unshift(() => { if (!this.doll) this.scene.add((this.doll = this.mannequin(body))); }); }
    else if (this.bare && body !== this.body) { // đang xem người: đổi dáng ngay, áo tính sau
      this.body = body; this.drop(this.doll); if (this.tapes) this.drop(this.tapes);
      this.scene.add((this.doll = this.mannequin(body)), (this.tapes = this.measure(body)));
    }
    this.onReady(false); this.need = true;
    if (this.cold) this.jobs.splice(-1, 0, () => { if (this.cold) this.warm(); });
  }
  /** Dịch shader ở nền; người và vải dùng hai kiểu chất liệu nên thêm sẵn một mẩu vải. */
  private warm() {
    const bit = new T.Mesh(new T.PlaneGeometry(.01, .01), this.yarn.front.mat), go = () => { if (this.gone || !this.cold) return; this.cold = false; this.need = true; this.canvas.dataset.on = ""; };
    bit.receiveShadow = true; this.scene.add(bit);
    this.ren.compileAsync(this.scene, this.cam).then(go, go).finally(() => { this.scene.remove(bit); bit.geometry.dispose(); });
    setTimeout(go, 4000);
  }
  private fire() { this.hand?.terminate(); this.hand = null; this.got = null; }
  private hire(job: ClothJob) {
    if (typeof Worker === "undefined") return;
    try {
      const w = new Worker(new URL("./cloth.worker.ts", import.meta.url), { type: "module" });
      w.onmessage = (e: MessageEvent<ClothFrame>) => { if (this.hand === w) this.got = e.data; };
      w.onerror = () => { if (this.hand === w) this.fire(); }; // tính tiếp trên màn hình
      w.postMessage(job);
      this.hand = w;
    } catch { this.hand = null; }
  }
  /** Nhận vải từ luồng riêng; true = khung này có vải mới. */
  private take(): boolean {
    const f = this.got, n = this.next;
    if (!f) return false;
    this.got = null;
    const sim = n?.sim ?? this.sim!;
    sim.X.set(f.X); sim.Q.set(f.Q); sim.t = f.at;
    if (n) { this.next = null; this.swap({ ...n, start: f.at }); } else { this.left = SETTLE - f.at; this.sync(); if (this.left <= 0) this.rested(); }
    return true;
  }
  private rested() { this.fire(); rest(this.key, this.sim!); this.onReady(true); }
  /** Áo mới đã qua đoạn đầu còn rối: thay cho áo đang hiện. */
  private swap({ set, body, sim, start }: { set: PieceSet; body: Body; sim: Sim; start: number }) {
    if (this.tapes) this.drop(this.tapes);
    this.scene.add((this.tapes = this.measure(body)));
    if (!this.doll || this.body !== body) { if (this.doll) this.drop(this.doll); this.scene.add((this.doll = this.mannequin(body))); }
    this.set = set; this.body = body; this.sim = sim;
    for (const w of this.wear) this.drop(w.mesh);
    if (this.zip) this.drop(this.zip.mesh);
    const cuts = cutsOf(this.key);
    this.wear = sim.panels.map((p, i) => {
      const id = texOf(p), geo = new T.BufferGeometry(), { f } = (cuts[i] ??= { f: refine(p) }), folds = (cuts[i].folds ??= foldsFor(p, f, sim, set)), n = f.n;
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(f.uv, 2));
      geo.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      geo.setIndex(f.faces);
      const mesh = new T.Mesh(geo, this.yarn[id].mat);
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      this.scene.add(mesh);
      return { p, f, folds, id, mesh };
    });
    const v: [number, number][] = [], f: number[] = []; // dải khép đường may giữa hai mép có số điểm khác nhau
    const fine = (e: number[], t: number[]): [[number, number][], number[]] => { // mép theo lưới mịn, vị trí chia đều giữa hai điểm mô phỏng
      const at = (n: number) => this.wear.findIndex(({ p }) => n >= p.base && n < p.base + p.nr * p.nc), V: [number, number][] = [], s: number[] = [];
      e.forEach((n, i) => {
        const k = at(n), F = this.wear[k].f, run = i ? F.between(e[i - 1], n) : null;
        if (run) run.slice(1).forEach((q, j) => { V.push([k, q]); s.push(t[i - 1] + ((t[i] - t[i - 1]) * (j + 1)) / (run.length - 1)); });
        else { V.push([k, F.between(n, n)![0]]); s.push(t[i]); }
      });
      return [V, s];
    };
    for (const [ea, ta, eb, tb] of sim.zips) {
      const o = v.length, [A, a] = fine(ea, ta), [B, b] = fine(eb, tb);
      v.push(...A, ...B);
      let i = 0, j = 0;
      while (i < A.length - 1 || j < B.length - 1) {
        const next = j === B.length - 1 || (i < A.length - 1 && a[i + 1] <= b[j + 1]);
        f.push(o + i, o + A.length + j, next ? o + i + 1 : o + A.length + j + 1);
        if (next) i++; else j++;
      }
    }
    const zg = new T.BufferGeometry();
    zg.setAttribute("position", new T.BufferAttribute(new Float32Array(v.length * 3), 3));
    zg.setAttribute("normal", new T.BufferAttribute(new Float32Array(v.length * 3), 3));
    zg.setIndex(f);
    this.zip = { v, mesh: new T.Mesh(zg, new T.MeshLambertMaterial({ side: T.DoubleSide })) };
    this.zip.mesh.frustumCulled = false;
    this.scene.add(this.zip.mesh);
    this.left = SETTLE - start;
    if (this.bare) { for (const w of this.wear) w.mesh.visible = false; this.zip.mesh.visible = false; }
    this.sync();
    if (this.left <= 0) this.rested();
  }

  /** Vẽ lại vải; mảnh nào không đổi thì bỏ qua. */
  paint(all: Record<TexId, Swatch>, ground: string) {
    this.ground = ground;
    for (const id of Object.keys(all) as TexId[]) {
      const gr = all[id], key = gridKey(gr.g, gr.W) + gr.pal.join() + gr.hem + (gr.st ? gridKey(gr.st.flat(), gr.W) : "") + (gr.back ?? "");
      if (this.keys[id] === key) continue;
      this.keys[id] = key;
      this.yarn[id].load(gr);
    }
    this.zip?.mesh.material.color.set(ground).multiplyScalar(.8);
    this.need = true;
  }

  /** Lộn trái áo để xem mặt trong vải. */
  setInside(on: boolean) { this.flip = on; for (const y of Object.values(this.yarn)) y.inside(on); this.mark(this.boxes); }
  setHeat(on: boolean) { this.heat = on; if (this.sim) this.sync(); }
  turn(angle: number) { this.orbit.to = angle + Math.round((this.orbit.a - angle) / 360) * 360; this.need = true; }
  spin(da: number, de: number, soft = false) {
    this.orbit.to += da;
    if (!soft) { this.orbit.a = this.orbit.to; this.vel.a = 0; }
    this.orbit.e = Math.max(-25, Math.min(55, this.orbit.e + de));
    this.need = true;
  }
  /** Phóng; `y` = độ cao trên áo (cm) muốn nhìn vào khi lại gần. */
  zoom(k: number, y?: number) {
    this.orbit.dto = Math.max(45, Math.min(280, this.orbit.dto * k));
    if (this.orbit.dto >= HOME.d) this.lookTo = HOME.y; else if (y !== undefined && k < 1) this.lookTo += (y - this.lookTo) * Math.min(1, (1 - k) * 2.2);
    this.need = true;
  }
  /** Độ cao (cm) của điểm trên trục áo dưới con trỏ. */
  heightAt(clientY: number) { const b = this.canvas.getBoundingClientRect(); return this.look.y + (.5 - (clientY - b.top) / b.height) * 2 * Math.tan(Math.PI / 12) * this.orbit.d; }
  /** Lại gần đủ để thấy từng mũi, ở độ cao `y` (cm từ vai xuống). */
  near(y: number) { this.orbit.dto = Math.min(this.orbit.dto, 78); this.lookTo = -y; this.need = true; }
  /** Về góc nhìn lúc mở. */
  home() { this.turn(HOME.a); this.orbit.e = HOME.e; this.orbit.dto = HOME.d; this.lookTo = HOME.y; this.need = true; }
  /** Xoay tới một mảnh; bo cổ thì lại gần. */
  show(id: TexId) {
    this.turn({ front: 0, back: 180, sleeve: 68, collar: 0 }[id]);
    this.orbit.dto = id === "collar" ? 92 : HOME.d; this.lookTo = id === "collar" ? -5 : HOME.y; this.orbit.e = id === "collar" ? 14 : HOME.e;
    this.need = true;
  }
  setAuto(on: boolean) { this.auto = on; this.need = true; }
  /** Đóng khung vùng đang chọn trên từng mảnh. */
  mark(boxes: Partial<Record<TexId, Box>>) {
    this.boxes = boxes;
    for (const id of Object.keys(this.yarn) as TexId[]) {
      const b = boxes[id], o = this.flip && b && id !== "collar" && this.set?.out[id];
      const up = b && id !== "collar" && this.set ? wornRows(this.set, id) - this.set.out[id].total_rows : 0; // khung đo từ mép dưới mảnh đem dệt
      this.yarn[id].frame(b ? [o ? o.widest - b[2] : b[0], b[1] + up, o ? o.widest - b[0] : b[2], b[3] + up] : null);
    }
    this.need = true;
  }
  /** Cởi áo để xem người và các vòng đo; null = mặc lại. `focus` = số đo đang bấm, chỉ hiện nhãn của nó. */
  setBare(labels: Record<TapeId, string> | null, focus: TapeId | null = null) {
    const same = !!this.bare === !!labels;
    this.bare = labels && { labels, focus };
    if (this.body) { if (!same) { if (this.doll) this.drop(this.doll); this.scene.add((this.doll = this.mannequin(this.body))); } if (this.tapes) this.drop(this.tapes); this.scene.add((this.tapes = this.measure(this.body))); }
    for (const w of this.wear) w.mesh.visible = !labels;
    this.ren.shadowMap.needsUpdate = true;
    if (this.zip) this.zip.mesh.visible = !labels;
    this.need = true;
  }
  redraw() { this.need = true; }

  /** Xoay áo tới một chỗ trên vải và khoanh lại; null = bỏ khoanh. */
  focus(p: Point3 | null) {
    this.spot = p;
    const n = this.place();
    if (n) { this.turn((Math.atan2(n[0], n[2]) * 180) / Math.PI); this.orbit.e = 4; this.orbit.dto = Math.min(this.orbit.dto, 110); this.lookTo = this.pin.position.y; }
    this.need = true;
  }
  private place(): number[] | null {
    const p = this.spot, w = p && this.wear.find((q) => q.id === p.piece);
    this.pin.visible = !!w;
    if (!p || !w || !this.set) return null;
    const o = this.set.out[p.piece], u0 = (p.x * this.set.npc) / o.widest, u = this.flip ? 1 - u0 : u0, v = 1 - (p.y * this.set.rpc) / wornRows(this.set, p.piece), { uv, position, normal } = w.mesh.geometry.attributes;
    let k = 0, best = 1e9;
    for (let i = 0; i < uv.count; i++) { const d = (uv.getX(i) - u) ** 2 + (uv.getY(i) - v) ** 2; if (d < best) { best = d; k = i; } }
    const N = [normal.getX(k), normal.getY(k), normal.getZ(k)], X = [position.getX(k), position.getY(k), position.getZ(k)];
    this.pin.position.set(X[0] + N[0] * .5, X[1] + N[1] * .5, X[2] + N[2] * .5);
    this.pin.lookAt(X[0] + N[0] * 9, X[1] + N[1] * 9, X[2] + N[2] * 9);
    return N;
  }

  /** May cho xong ngay: bấm Lưu khi áo còn đang may thì ảnh mẫu chỉ có người mẫu trần hoặc áo cũ. */
  private settle() {
    while (this.jobs.length) this.jobs.shift()!();
    this.take(); this.fire();
    const n = this.next;
    if (n) {
      while (n.left > 0) { stepCloth(n.sim); n.left--; }
      this.next = null;
      this.swap({ ...n, start: n.sim.t });
    }
    if (this.sim && this.left > 0) {
      while (this.left > 0) { stepCloth(this.sim); this.left--; }
      this.sync();
      this.rested();
    }
  }

  /** Ảnh PNG của áo nhìn từ trước, để làm ảnh mẫu trong thư viện và gói xuất. */
  shot(w: number, h: number, back = "#f3f0ea", far = 180): string {
    this.settle();
    const cv = document.createElement("canvas"), x = cv.getContext("2d")!, o = { ...this.orbit }, pin = this.pin.visible;
    cv.width = w; cv.height = h;
    this.pin.visible = false;
    const y = this.look.y, bare = this.bare, boxes = this.boxes, flip = this.flip;
    if (flip) this.setInside(false);
    if (bare) this.setBare(null);
    this.mark({});
    Object.assign(this.orbit, { a: HOME.a, e: HOME.e, d: far, to: HOME.a }); this.look.y = HOME.y;
    this.render(w, h, 1);
    x.fillStyle = back; x.fillRect(0, 0, w, h); x.drawImage(this.canvas, 0, 0, w, h);
    if (bare) this.setBare(bare.labels, bare.focus);
    if (flip) this.setInside(true);
    this.mark(boxes);
    this.look.y = y; Object.assign(this.orbit, o); this.pin.visible = pin; this.need = true;
    return cv.toDataURL("image/png");
  }

  private hit(clientX: number, clientY: number) {
    if (!this.set || this.bare) return null;
    const b = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), this.cam);
    const h = this.ray.intersectObjects(this.wear.map((w) => w.mesh))[0], w = this.wear.find((q) => q.mesh === h?.object);
    if (h?.uv && this.flip) h.uv.x = 1 - h.uv.x;
    return h?.uv && w ? { id: w.id, uv: h.uv } : null;
  }
  /** Mảnh nào dưới con trỏ. */
  over(clientX: number, clientY: number): TexId | null { return this.hit(clientX, clientY)?.id ?? null; }
  /** Điểm trên vải dưới con trỏ (bo cổ không đặt hoa văn nên không tính). */
  pick(clientX: number, clientY: number): Point3 | null {
    const h = this.hit(clientX, clientY);
    if (!h || h.id === "collar") return null;
    const o = this.set!.out[h.id];
    return { piece: h.id, x: (h.uv.x * o.widest) / this.set!.npc, y: ((1 - h.uv.y) * wornRows(this.set!, h.id)) / this.set!.rpc };
  }

  private drop(o: T.Object3D) {
    this.scene.remove(o);
    o.traverse((q) => {
      if (q instanceof T.Mesh) { q.geometry.dispose(); if (!Object.values(this.yarn).some((y) => y.mat === q.material)) (q.material as T.Material).dispose(); }
      if (q instanceof T.Sprite) { q.material.map?.dispose(); q.material.dispose(); }
    });
  }

  /** Thước dây trên người, kèm nhãn số đo. */
  private measure(m: Body): T.Group {
    const g = new T.Group();
    g.visible = !!this.bare;
    if (!this.bare) return g;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2159c9", onAccent = getComputedStyle(document.documentElement).getPropertyValue("--accent-fg").trim() || "#fff";
    const focus = this.bare.focus, A = m.arms[0], V = (p: number[]) => new T.Vector3(p[0], p[1], p[2]);
    const ring = (y: number) => Array.from({ length: 72 }, (_, i) => V(m.skin(y, (i / 72) * Math.PI * 2, .25)));
    const axis = V(A.d), base = V(A.a), side = new T.Vector3(-A.d[1], A.d[0], 0).normalize(), fwd = axis.clone().cross(side).normalize(), on = (t: number, a: number, out: number) => base.clone().addScaledVector(axis, t).addScaledVector(side, Math.cos(a) * (m.rad(A, t) + out)).addScaledVector(fwd, Math.sin(a) * (m.rad(A, t) + out));
    const upper = A.wrist * .3, half = m.size.shoulder / 2;
    const line: Record<TapeId, () => [T.Vector3[], boolean, T.Vector3]> = {
      neck: () => [ring(1.5), true, new T.Vector3(0, -2.5, 18)], chest: () => [ring(m.chestY), true, new T.Vector3(0, m.chestY + 4, 18)],
      waist: () => [ring(m.waistY), true, new T.Vector3(0, m.waistY + 4, 18)], hip: () => [ring(m.hipY), true, new T.Vector3(0, m.hipY + 4, 18)],
      shoulder: () => [Array.from({ length: 49 }, (_, i) => V(m.skin(-5.5, ((i / 24) - 1) * Math.PI * .5, 1.1))).filter((p) => Math.abs(p.x) <= half), false, new T.Vector3(0, -10, 18)],
      arm: () => [Array.from({ length: 40 }, (_, i) => on(upper, (i / 40) * Math.PI * 2, .4)), true, on(upper, 0, 9)],
      sleeve: () => [[base.clone().addScaledVector(side, m.rad(A, 0) * .7).addScaledVector(axis, -m.rad(A, 0) * .75), ...Array.from({ length: 20 }, (_, i) => on((A.wrist * i) / 19, 0, .5))], false, on(A.wrist * .55, 0, 9)],
    };
    for (const id of focus && !GIRTHS.includes(focus) ? [...GIRTHS, focus] : GIRTHS) {
      const [pts, loop, spot] = line[id](), dim = focus !== null && focus !== id;
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, loop), 144, dim ? .14 : focus ? .48 : .3, 8, loop), new T.MeshBasicMaterial({ color: dim ? "#a59c90" : accent })));
      if (dim) continue;
      const cv = document.createElement("canvas"), x = cv.getContext("2d")!, font = `600 44px ${getComputedStyle(document.body).fontFamily}`;
      x.font = font;
      const w = Math.ceil(x.measureText(this.bare.labels[id]).width) + 44;
      cv.width = w; cv.height = 72;
      x.fillStyle = accent; x.beginPath(); x.roundRect(0, 0, w, 72, 20); x.fill();
      x.fillStyle = onAccent; x.font = font; x.textBaseline = "middle"; x.fillText(this.bare.labels[id], 22, 38);
      const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
      const tag = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false }));
      tag.scale.set((w / 72) * 4.2, 4.2, 1); tag.position.copy(spot); tag.renderOrder = 8;
      g.add(tag);
    }
    return g;
  }

  private mannequin(m: Body): T.Group { // dựng từ đúng khối dùng để va chạm
    const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: "#e6dccd", roughness: .9 }), wood = new T.MeshStandardMaterial({ color: "#7a5540", roughness: .5 }), metal = new T.MeshStandardMaterial({ color: "#b9b4ae", roughness: .35, metalness: .6 });
    const loft = (rings: ((a: number) => number[])[], seg = 72) => {
      const v: number[] = [], f: number[] = [];
      rings.forEach((r, i) => { for (let j = 0; j < seg; j++) { v.push(...r((j / seg) * Math.PI * 2)); if (i) { const p = i * seg + j, q = p - seg, n = (j + 1) % seg; f.push(q, i * seg - seg + n, p, i * seg - seg + n, i * seg + n, p); } } });
      const b = new T.BufferGeometry();
      b.setAttribute("position", new T.Float32BufferAttribute(v, 3)); b.setIndex(f); b.computeVertexNormals();
      return b;
    };
    const add = (b: T.BufferGeometry, mt: T.Material = skin) => { const q = new T.Mesh(b, mt); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    const N = 150, ys = Array.from({ length: N + 1 }, (_, i) => m.bottom + ((m.top - m.bottom) * i) / N);
    const bare = !!this.bare, hide = (y: number) => (bare ? 0 : -.9 * Math.min(1, Math.max(0, (1 - y) / 4))); // mặc áo: phần dưới vải thu vào một chút để không lộ da giữa hai mũi
    if (bare) {
      const s = wholeBody(m), b = new T.BufferGeometry();
      b.setAttribute("position", new T.BufferAttribute(s.pos, 3)); b.setAttribute("normal", new T.BufferAttribute(s.nrm, 3)); b.setIndex(s.faces);
      add(b);
    } else add(loft([(a) => m.skin(m.bottom - .6, a, -1.4), (a) => m.skin(m.bottom - .4, a, -.4), ...ys.map((y) => (a: number) => m.skin(y, a, hide(y)))], 120));
    for (const [y, r0, h] of [[m.top, .15, 1.1], [m.bottom - 1.4, -.9, 1]] as const) add(loft([(a) => { const p = m.skin(y, a, -9); return [p[0], y, p[2]]; }, (a) => { const p = m.skin(y, a, r0); return [p[0], y, p[2]]; }, (a) => { const p = m.skin(y, a, r0); return [p[0], y + h * .7, p[2]]; }, (a) => { const p = m.skin(y, a, r0 - .5); return [p[0], y + h, p[2]]; }, (a) => { const p = m.skin(y, a, -9); return [p[0] * .01, y + h, p[2]]; }]), wood);
    for (const A of m.arms) {
      const d = new T.Vector3(...A.d), o = new T.Vector3(...A.a), fwd = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), out = d.clone().cross(fwd);
      const tube = (list: [t: number, rf: number, ro: number, f?: number][]) => loft(list.map(([t, rf, ro, f = 0]) => (a: number) => o.clone().addScaledVector(d, t).addScaledVector(fwd, Math.cos(a) * rf + f).addScaledVector(out, Math.sin(a) * ro).toArray()), 40);
      const r0 = m.rad(A, 0) - .6, W = A.wrist, wr = m.rad(A, W), arm: [number, number, number, number?][] = [];
      if (!bare) for (let i = 0; i <= 14; i++) { const q = (i / 14) * Math.PI / 2; arm.push([-Math.cos(q) * r0 * .8, Math.max(.01, Math.sin(q) * r0), Math.max(.01, Math.sin(q) * r0)]); } // đầu vai tròn
      for (let i = bare ? 57 : 1; i <= 60; i++) { const t = (W * i) / 60, k = Math.max(0, (i - 40) / 20), r = m.rad(A, t) - (bare ? .08 * (60 - i) : .6 * Math.min(1, (60 - i) / 12)); arm.push([t, r * (1 + .1 * k), r * (1 - .14 * k)]); } // cổ tay hơi dẹt
      const h = wr / 2.42; // bàn tay khép, dẹt, ngón hơi thon
      for (const [t, f, w, z] of HAND) arm.push([W + t * h, f * h, w * h, z * h]);
      add(tube(arm));
      // ngón cái; mặc áo thì bắt đầu thấp hơn để không đâm qua bo tay
      add(tube((bare ? [[2, .01, 1.2], [3, 1.3, 1.7], [5, 1.18, 2.8], [7, .93, 3.8], [8.6, .71, 4.3], [9.5, .35, 4.45], [9.7, .01, 4.45]] : [[5.5, .01, 1.6], [6.3, 1, 2], [7.6, 1.02, 2.7], [9, .86, 3.4], [10.4, .66, 3.8], [11.2, .34, 3.9], [11.4, .01, 3.9]]).map(([t, r, z]) => [W + t * h, r * h, r * h, z * h])));
    }
    const pole = add(new T.CylinderGeometry(1.1, 1.1, 12, 24), metal); pole.position.y = m.bottom - 6;
    const foot = add(new T.CylinderGeometry(15, 16, 1.6, 64), wood); foot.position.y = m.bottom - 11.2;
    this.floor.position.y = m.bottom - 12;
    return g;
  }

  /** Chép vị trí vải từ mô phỏng sang hình, khép kín đường may (chỉ khi vẽ). */
  private sync() {
    const sim = this.sim!, X = Float32Array.from(sim.X), nrm = new Float32Array(X.length), co = sim.panels.find((p) => p.id === "collar");
    if (co) for (let n = 0, m = co.nc - 1; n < 5; n++) for (let i = 1; i < co.nr; i++) { // bo cổ: vuốt tròn các góc gãy
      const row = Array.from({ length: m }, (_, j) => co.at(i, j) * 3), was = row.map((o) => [X[o], X[o + 1], X[o + 2]]);
      row.forEach((o, j) => { if (co.mitre !== undefined && Math.abs(j - co.mitre - .5) < 3) return; const a = was[(j + m - 1) % m], b = was[(j + 1) % m]; for (let q = 0; q < 3; q++) X[o + q] = was[j][q] * .5 + (a[q] + b[q]) * .25; });
    }
    for (const l of sim.links) for (let q = 0; q < 3; q++) {
      const a = l[0] * 3 + q, b = l[1] * 3 + q;
      if (l.length === 2) X[a] = X[b] = (X[a] + X[b]) / 2; else X[a] = X[b] * (1 - l[3]) + X[l[2] * 3 + q] * l[3];
    }
    for (const { p } of this.wear) for (let k = 0; k < p.faces.length; k += 3) {
      const [a, b, c] = (p.fold && p.faces[k] >= p.fold * p.nc ? [0, 2, 1] : [0, 1, 2]).map((q) => (p.base + p.faces[k + q]) * 3), ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
      const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const o of [a, b, c]) for (let q = 0; q < 3; q++) nrm[o + q] += N[q];
    }
    for (const l of sim.links) if (l.length === 2) for (let q = 0; q < 3; q++) nrm[l[0] * 3 + q] = nrm[l[1] * 3 + q] = nrm[l[0] * 3 + q] + nrm[l[1] * 3 + q];
    const st = this.heat ? strain(sim) : null, lo = [.31, .53, .78], md = [.94, .9, .78], hi = [.78, .2, .17];
    for (let i = 0; i < nrm.length; i += 3) { const L = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1; nrm[i] /= L; nrm[i + 1] /= L; nrm[i + 2] /= L; }
    const done = (geo: T.BufferGeometry) => { geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
    for (const { p, f, folds, id, mesh } of this.wear) {
      const geo = mesh.geometry, n = f.n, P = geo.attributes.position.array, N = geo.attributes.normal.array, { start, node, w } = f;
      for (let i = 0; i < n; i++) {
        let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0;
        for (let k = start[i]; k < start[i + 1]; k++) { const o = node[k] * 3, g = w[k]; x += X[o] * g; y += X[o + 1] * g; z += X[o + 2] * g; a += nrm[o] * g; b += nrm[o + 1] * g; c += nrm[o + 2] * g; }
        const L = Math.hypot(a, b, c) || 1, o = i * 3;
        P[o] = x; P[o + 1] = y; P[o + 2] = z; N[o] = a / L; N[o + 1] = b / L; N[o + 2] = c / L;
      }
      raise(P as Float32Array, N as Float32Array, folds);
      if (id === "sleeve") clearHand(P as Float32Array, sim.m, sim.m.arms[p.id === "sleeveL" ? 0 : 1]);
      done(geo);
      if (st) {
        const C = geo.attributes.color.array;
        for (let i = 0; i < n; i++) { let s = 0; for (let k = start[i]; k < start[i + 1]; k++) s += st[node[k]] * f.l[k]; const t = Math.min(1, Math.max(0, s / .3)), a = t < .5 ? lo : md, b = t < .5 ? md : hi, k = t < .5 ? t * 2 : t * 2 - 1; for (let q = 0; q < 3; q++) C[i * 3 + q] = (a[q] + (b[q] - a[q]) * k) ** 2.2; }
        geo.attributes.color.needsUpdate = true;
      }
      else if (this.left <= 0 || this.hot || !geo.userData.lit) { // lúc vải còn rơi thì dùng tạm bóng tính lần đầu
        geo.userData.lit = true; shade(P, N, folds, sim.m, p.id === "sleeveL" ? 0 : p.id === "sleeveR" ? 1 : -1, geo.attributes.color.array as Float32Array); geo.attributes.color.needsUpdate = true; }
      this.yarn[id].plain(this.heat);
      geo.computeBoundingSphere(); // để bắt điểm khi kéo
    }
    this.hot = this.heat;
    if (this.zip) { const z = this.zip, to = z.mesh.geometry.attributes;
      z.v.forEach(([k, n], i) => { const from = this.wear[k].mesh.geometry.attributes; for (let q = 0; q < 3; q++) { to.position.array[i * 3 + q] = from.position.array[n * 3 + q]; to.normal.array[i * 3 + q] = from.normal.array[n * 3 + q]; } });
      done(z.mesh.geometry); z.mesh.material.color.set(this.ground).multiplyScalar(.8); }
    this.place();
    if (!this.weak || this.left <= 0) this.ren.shadowMap.needsUpdate = true;
    this.need = true;
  }

  private frame = () => {
    this.raf = requestAnimationFrame(this.frame);
    const t0 = performance.now(), dt = Math.min(.1, (t0 - this.tick) / 1000), budget = Math.min(60, Math.max(9, dt * 700)); // máy chậm vẫn xoay, phóng đúng tốc độ
    this.tick = t0;
    if (this.jobs.length) do this.jobs.shift()!(); while (this.jobs.length && performance.now() - t0 < 5);
    else if (this.next && !this.next.left) { const n = this.next; this.next = null; this.swap({ ...n, start: SETTLE }); } // áo vừa mặc lúc nãy
    else if (this.hand) this.take();
    else if (this.next) { // tính áo mới từng chút một, màn hình không đứng
      const n = this.next;
      while (n.left > 0 && performance.now() - t0 < 12) { stepCloth(n.sim); n.left--; }
      if (n.left <= 0) { this.next = null; this.swap({ ...n, start: n.sim.t }); }
    } else if (this.sim && this.left > 0) {
      for (let i = 0; i < 40 && this.left > 0 && (i < 3 || performance.now() - t0 < budget); i++, this.left--) stepCloth(this.sim);
      this.sync();
      if (this.left === 0) this.rested();
    }
    const o = this.orbit, v = this.vel;
    if (Math.abs(o.to - o.a) > .05 || Math.abs(v.a) > .5) { [o.a, v.a] = ease(o.a, v.a, o.to, dt); this.need = true; } else v.a = 0;
    if (Math.abs(o.dto - o.d) > .05 || Math.abs(v.d) > .5) { [o.d, v.d] = ease(o.d, v.d, o.dto, dt); this.need = true; } else v.d = 0;
    if (Math.abs(this.lookTo - this.look.y) > .02 || Math.abs(v.y) > .2) { [this.look.y, v.y] = ease(this.look.y, v.y, this.lookTo, dt); this.need = true; } else v.y = 0;
    if (this.auto) { o.to += 21 * dt; this.need = true; }
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, full = this.weak ? Math.max(1.5, Math.min(2, devicePixelRatio)) : Math.max(1, Math.min(2, Math.sqrt(5e6 / (w * h)))), now = performance.now();
    if (!w || !h || this.cold) return;
    if (!this.need) {
      if (this.still && now - this.still > 160) { this.still = 0; this.render(w, h, full); }
      this.last = 0;
      return;
    }
    this.need = false;
    if (this.last) { // trung bình trượt thời gian một khung; quá 30 ms thì bớt điểm ảnh
      this.slow = this.slow * .8 + (now - this.last) * .2;
      if (this.slow > 30 && this.quick > .6) { this.quick = Math.max(.6, Math.min(full, this.quick) * .75); this.slow = 16; }
    }
    const once = !this.last && !this.weak && this.quick >= 1; // vẽ lại một khung lẻ (rê chuột, đổi màu) thì giữ nguyên độ nét
    this.last = now;
    const ratio = once ? full : Math.min(full, this.quick, Math.max(1, devicePixelRatio)); // đứng yên thì vẽ dày gấp đôi cho rõ sợi
    this.render(w, h, ratio);
    this.still = ratio < full ? now : 0;
  };

  private render(w: number, h: number, ratio: number) {
    const o = this.orbit, a = (o.a * Math.PI) / 180, e = (o.e * Math.PI) / 180;
    if (this.size[0] !== w || this.size[1] !== h || this.size[2] !== ratio) { this.size = [w, h, ratio]; this.ren.setPixelRatio(ratio); this.ren.setSize(w, h, false); }
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const d = o.d * Math.max(1, .86 / this.cam.aspect), L = this.look;
    this.cam.position.set(L.x + Math.sin(a) * Math.cos(e) * d, L.y + Math.sin(e) * d, L.z + Math.cos(a) * Math.cos(e) * d);
    this.cam.lookAt(L);
    this.ren.render(this.scene, this.cam);
  }
}
