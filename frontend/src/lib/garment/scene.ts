/* Hình 3D của áo (three.js). Chỉ nạp khi mở màn Áo 3D. */
import * as T from "three";
import type { Body } from "./body";
import { buildCloth, stepCloth, strain, type Panel, type Sim } from "./cloth";
import { paintStitches } from "./draw";
import { gridKey, type Grid } from "./garment";
import { clothSet, type PieceSet } from "./pieces";
import type { PieceKey } from "./types";

const SETTLE = 230; // số bước mô phỏng tới khi áo nằm yên
type TexId = PieceKey | "collar";
const texOf = (p: Panel): TexId => (p.id === "sleeveL" || p.id === "sleeveR" ? "sleeve" : p.id);

export interface Point3 { piece: PieceKey; /** cm từ mép trái, từ hàng trên cùng */ x: number; y: number }

export class GarmentScene {
  private ren: T.WebGLRenderer;
  private scene = new T.Scene();
  private cam = new T.PerspectiveCamera(30, 1, 10, 900);
  private floor: T.Mesh;
  private orbit = { a: -14, e: 4, d: 212, to: -14 };
  private look = new T.Vector3(0, -32, 0);
  private tex = {} as Record<TexId, T.CanvasTexture>;
  private cvs = {} as Record<TexId, HTMLCanvasElement>;
  private keys: Partial<Record<TexId, string>> = {};
  private wear: { p: Panel; id: TexId; mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> }[] = [];
  private zip: { v: number[]; mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> } | null = null;
  private doll: T.Group | null = null;
  private sim: Sim | null = null;
  private set: PieceSet | null = null;
  private left = 0;
  private need = true;
  private heat = false;
  private ground = "#888888";
  private raf = 0;
  private ray = new T.Raycaster();
  private pin: T.Mesh;
  private spot: Point3 | null = null;

  constructor(private canvas: HTMLCanvasElement, private onReady: (ready: boolean) => void) {
    this.ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.ren.shadowMap.enabled = true;
    this.ren.toneMapping = T.NoToneMapping;
    this.scene.add(new T.HemisphereLight("#ffffff", "#b5aca4", 2));
    const key = new T.DirectionalLight("#fff4e6", 2.1);
    key.position.set(-70, 80, 130); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -70, right: 70, top: 60, bottom: -110, near: 10, far: 420 });
    key.shadow.bias = -.0006; key.shadow.normalBias = .6;
    const back = new T.DirectionalLight("#f4f1ff", 1);
    back.position.set(80, 40, -120);
    this.floor = new T.Mesh(new T.CircleGeometry(60, 64), new T.ShadowMaterial({ opacity: .16 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true;
    this.pin = new T.Mesh(new T.RingGeometry(1.7, 2.4, 40), new T.MeshBasicMaterial({ color: "#2159c9", side: T.DoubleSide, depthTest: false, transparent: true }));
    this.pin.renderOrder = 9; this.pin.visible = false;
    this.scene.add(key, back, this.floor, this.pin);
    for (const id of ["front", "back", "sleeve", "collar"] as TexId[]) {
      const cv = (this.cvs[id] = document.createElement("canvas")), t = (this.tex[id] = new T.CanvasTexture(cv));
      t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    }
    this.raf = requestAnimationFrame(this.frame);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.scene.traverse((o) => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } });
    Object.values(this.tex).forEach((t) => t.dispose());
    this.ren.dispose();
  }

  /** Mặc áo mới lên người: may lại và thả cho vải rơi. */
  dress(set: PieceSet, body: Body) {
    this.set = set;
    const sim = (this.sim = buildCloth(clothSet(set), body));
    if (this.doll) this.drop(this.doll);
    this.scene.add((this.doll = this.mannequin(body)));
    for (const w of this.wear) this.drop(w.mesh);
    if (this.zip) this.drop(this.zip.mesh);
    this.wear = sim.panels.map((p) => {
      const id = texOf(p), geo = new T.BufferGeometry(), n = p.nr * p.nc;
      geo.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 3), 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(p.uv, 2));
      geo.setAttribute("color", new T.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      geo.setIndex(p.faces);
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: this.tex[id], roughness: 1, side: T.DoubleSide }));
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      this.scene.add(mesh);
      return { p, id, mesh };
    });
    const v: number[] = [], f: number[] = []; // dải khép đường may giữa hai mép có số điểm khác nhau
    for (const [A, a, B, b] of sim.zips) {
      const o = v.length;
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
    this.zip = { v, mesh: new T.Mesh(zg, new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide })) };
    this.zip.mesh.frustumCulled = false;
    this.scene.add(this.zip.mesh);
    this.keys = {};
    this.left = SETTLE;
    this.onReady(false);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? SETTLE : 70;
    for (let i = 0; i < calm; i++, this.left--) stepCloth(sim);
    this.sync();
  }

  /** Vẽ lại vải; mảnh nào không đổi thì bỏ qua. */
  paint(grids: Record<PieceKey, Grid>, ground: string) {
    if (!this.set) return;
    this.ground = ground;
    const cell: [number, number] = this.set.npc < 3.5 ? [10, 7] : this.set.npc < 6 ? [6, 4] : [4, 3], { w, h: full } = this.set.collar, h = Math.max(1, Math.round(full / 2));
    const all: Record<TexId, Parameters<typeof paintStitches>[1]> = { ...grids, collar: { W: w, H: h, hem: h, pal: [ground], g: new Uint8Array(w * h) } };
    for (const id of Object.keys(all) as TexId[]) {
      const gr = all[id], key = gridKey(gr.g, gr.W) + gr.pal.join();
      if (this.keys[id] === key) continue;
      this.keys[id] = key;
      const cv = this.cvs[id], size = cv.width * 1e5 + cv.height;
      paintStitches(cv, gr, ...cell);
      if (cv.width * 1e5 + cv.height !== size) this.tex[id].dispose(); // đổi cỡ ảnh: cấp lại bộ nhớ
      this.tex[id].needsUpdate = true;
    }
    this.zip?.mesh.material.color.set(ground).multiplyScalar(.7);
    this.need = true;
  }

  setHeat(on: boolean) { this.heat = on; if (this.sim) this.sync(); }
  turn(angle: number) { this.orbit.to = angle + Math.round((this.orbit.a - angle) / 360) * 360; this.need = true; }
  spin(da: number, de: number, soft = false) {
    this.orbit.to += da;
    if (!soft) this.orbit.a = this.orbit.to;
    this.orbit.e = Math.max(-25, Math.min(55, this.orbit.e + de));
    this.need = true;
  }
  zoom(k: number) { this.orbit.d = Math.max(80, Math.min(300, this.orbit.d * k)); this.need = true; }
  redraw() { this.need = true; }

  /** Xoay áo tới một chỗ trên vải và khoanh lại; null = bỏ khoanh. */
  focus(p: Point3 | null) {
    this.spot = p;
    const n = this.place();
    if (n) { this.turn((Math.atan2(n[0], n[2]) * 180) / Math.PI); this.orbit.e = 4; }
    this.need = true;
  }
  private place(): number[] | null {
    const p = this.spot, w = p && this.wear.find((q) => q.id === p.piece);
    this.pin.visible = !!w;
    if (!p || !w || !this.set) return null;
    const o = this.set.out[p.piece], u = (p.x * this.set.npc) / o.widest, v = 1 - (p.y * this.set.rpc) / o.total_rows, { uv, position, normal } = w.mesh.geometry.attributes;
    let k = 0, best = 1e9;
    for (let i = 0; i < uv.count; i++) { const d = (uv.getX(i) - u) ** 2 + (uv.getY(i) - v) ** 2; if (d < best) { best = d; k = i; } }
    const N = [normal.getX(k), normal.getY(k), normal.getZ(k)], X = [position.getX(k), position.getY(k), position.getZ(k)];
    this.pin.position.set(X[0] + N[0] * .5, X[1] + N[1] * .5, X[2] + N[2] * .5);
    this.pin.lookAt(X[0] + N[0] * 9, X[1] + N[1] * 9, X[2] + N[2] * 9);
    return N;
  }

  /** Ảnh PNG của áo nhìn từ trước, để làm ảnh mẫu trong thư viện và gói xuất. */
  shot(w: number, h: number, back = "#f3f0ea"): string {
    const cv = document.createElement("canvas"), x = cv.getContext("2d")!, o = { ...this.orbit }, pin = this.pin.visible;
    cv.width = w; cv.height = h;
    this.pin.visible = false;
    Object.assign(this.orbit, { a: -14, e: 4, d: 190, to: -14 });
    this.render(w, h, 1);
    x.fillStyle = back; x.fillRect(0, 0, w, h); x.drawImage(this.canvas, 0, 0, w, h);
    Object.assign(this.orbit, o); this.pin.visible = pin; this.need = true;
    return cv.toDataURL("image/png");
  }

  /** Điểm trên vải dưới con trỏ. */
  pick(clientX: number, clientY: number): Point3 | null {
    if (!this.set) return null;
    const b = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), this.cam);
    const h = this.ray.intersectObjects(this.wear.map((w) => w.mesh))[0], w = this.wear.find((q) => q.mesh === h?.object);
    if (!h?.uv || !w || w.id === "collar") return null;
    const o = this.set.out[w.id];
    return { piece: w.id, x: (h.uv.x * o.widest) / this.set.npc, y: ((1 - h.uv.y) * o.total_rows) / this.set.rpc };
  }

  private drop(o: T.Object3D) {
    this.scene.remove(o);
    o.traverse((q) => { if (q instanceof T.Mesh) { q.geometry.dispose(); (q.material as T.Material).dispose(); } });
  }

  private mannequin(m: Body): T.Group { // dựng từ đúng khối dùng để va chạm
    const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: "#efe7db", roughness: .95, side: T.DoubleSide }), wood = new T.MeshStandardMaterial({ color: "#6d4a36", roughness: .6 });
    const loft = (rings: ((a: number) => number[])[], seg = 48) => {
      const v: number[] = [], f: number[] = [];
      rings.forEach((r, i) => { for (let j = 0; j <= seg; j++) { v.push(...r((j / seg) * 6.28319)); if (i && j < seg) { const p = i * (seg + 1) + j, q = p - seg - 1; f.push(q, p, q + 1, q + 1, p, p + 1); } } });
      const b = new T.BufferGeometry();
      b.setAttribute("position", new T.Float32BufferAttribute(v, 3)); b.setIndex(f); b.computeVertexNormals();
      return b;
    };
    const add = (b: T.BufferGeometry, mt: T.Material = skin) => { const q = new T.Mesh(b, mt); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    add(loft(Array.from({ length: 71 }, (_, i) => { const s = m.at(m.bottom + ((m.top - m.bottom) * i) / 70); return (a: number) => [Math.sin(a) * s[1], s[0], Math.cos(a) * s[2] + s[3]]; })));
    const top = m.at(m.top), cap = add(new T.SphereGeometry(1, 32, 16), wood);
    cap.scale.set(top[1], 2, top[2]); cap.position.set(0, m.top, top[3]);
    for (const A of m.arms) {
      const d = new T.Vector3(...A.d), o = new T.Vector3(...A.a), u = new T.Vector3(0, 0, 1).cross(d).normalize(), w = d.clone().cross(u);
      add(loft(Array.from({ length: 27 }, (_, i) => {
        const t = i / 26, round = (k: number) => Math.sqrt(Math.max(0, 1 - Math.max(0, k) ** 2)), r = m.rad(A, t * A.len) * round((t - .95) / .05) * round((.07 - t) / .07);
        return (a: number) => o.clone().addScaledVector(d, t * A.len - 3).addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r).toArray();
      }), 24));
    }
    add(new T.CylinderGeometry(1.3, 1.3, 14, 20), wood).position.y = m.bottom - 4;
    add(new T.CylinderGeometry(15, 16, 2, 48), wood).position.y = m.bottom - 11;
    this.floor.position.y = m.bottom - 12;
    return g;
  }

  /** Chép vị trí vải từ mô phỏng sang hình, khép kín đường may (chỉ khi vẽ). */
  private sync() {
    const sim = this.sim!, X = Float32Array.from(sim.X), nrm = new Float32Array(X.length);
    for (const l of sim.links) for (let q = 0; q < 3; q++) {
      const a = l[0] * 3 + q, b = l[1] * 3 + q;
      if (l.length === 2) X[a] = X[b] = (X[a] + X[b]) / 2; else X[a] = X[b] * (1 - l[3]) + X[l[2] * 3 + q] * l[3];
    }
    for (const { p } of this.wear) for (let k = 0; k < p.faces.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => (p.base + p.faces[k + q]) * 3), ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2];
      const N = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (const o of [a, b, c]) for (let q = 0; q < 3; q++) nrm[o + q] += N[q];
    }
    for (const l of sim.links) if (l.length === 2) for (let q = 0; q < 3; q++) nrm[l[0] * 3 + q] = nrm[l[1] * 3 + q] = nrm[l[0] * 3 + q] + nrm[l[1] * 3 + q];
    const st = this.heat ? strain(sim) : null, lo = [.31, .53, .78], md = [.94, .9, .78], hi = [.78, .2, .17];
    const copy = (geo: T.BufferGeometry, i: number, n: number) => {
      const L = Math.hypot(nrm[n * 3], nrm[n * 3 + 1], nrm[n * 3 + 2]) || 1, P = geo.attributes.position.array, N = geo.attributes.normal.array;
      for (let q = 0; q < 3; q++) { P[i * 3 + q] = X[n * 3 + q]; N[i * 3 + q] = nrm[n * 3 + q] / L; }
    };
    const done = (geo: T.BufferGeometry) => { geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
    for (const { p, id, mesh } of this.wear) {
      const geo = mesh.geometry, n = p.nr * p.nc;
      for (let i = 0; i < n; i++) copy(geo, i, p.base + i);
      done(geo);
      if (st) {
        const C = geo.attributes.color.array;
        for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, st[p.base + i] / .3)), a = t < .5 ? lo : md, b = t < .5 ? md : hi, k = t < .5 ? t * 2 : t * 2 - 1; for (let q = 0; q < 3; q++) C[i * 3 + q] = (a[q] + (b[q] - a[q]) * k) ** 2.2; }
        geo.attributes.color.needsUpdate = true;
      }
      if (mesh.material.vertexColors !== this.heat) { mesh.material.vertexColors = this.heat; mesh.material.map = this.heat ? null : this.tex[id]; mesh.material.needsUpdate = true; }
      geo.computeBoundingSphere(); // để bắt điểm khi kéo
    }
    if (this.zip) { const z = this.zip; z.v.forEach((n, i) => copy(z.mesh.geometry, i, n)); done(z.mesh.geometry); z.mesh.material.color.set(this.ground).multiplyScalar(.7); }
    this.place();
    this.need = true;
  }

  private frame = () => {
    this.raf = requestAnimationFrame(this.frame);
    if (this.sim && this.left > 0) {
      for (let i = 0; i < 3 && this.left > 0; i++, this.left--) stepCloth(this.sim);
      this.sync();
      if (this.left === 0) this.onReady(true);
    }
    const o = this.orbit, da = o.to - o.a;
    if (Math.abs(da) > .05) { o.a += da * .18; this.need = true; }
    if (!this.need) return;
    this.need = false;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (w && h) this.render(w, h, Math.min(2, devicePixelRatio));
  };

  private render(w: number, h: number, ratio: number) {
    const o = this.orbit, a = (o.a * Math.PI) / 180, e = (o.e * Math.PI) / 180;
    this.ren.setPixelRatio(ratio); this.ren.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const d = o.d * Math.max(1, .92 / this.cam.aspect), L = this.look;
    this.cam.position.set(L.x + Math.sin(a) * Math.cos(e) * d, L.y + Math.sin(e) * d, L.z + Math.cos(a) * Math.cos(e) * d);
    this.cam.lookAt(L);
    this.ren.render(this.scene, this.cam);
  }
}
