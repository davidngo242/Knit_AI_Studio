/* May năm mảnh và cho mặc lên ma nơ canh: lưới khối lượng, ràng buộc khoảng cách (PBD), va chạm với thân người.
   Đơn vị cm, y hướng lên, y = 0 ở đỉnh vai. Chỉ để nhìn dáng: độ co giãn là số giả định, chưa đo vải thật. */
import type { Body } from "./body";
import type { NeckKind } from "./types";

/** Mảnh phẳng: hàng đếm từ dưới lên; span[r] = [kim trái, kim phải]; nl = đường cổ [hàng, trái, phải]. */
export interface FlatPiece { w: number; h: number; hem: number; span: [number, number][]; nl: number[][]; /** Khổ mảnh đem dệt khi có chừa đường may: hình ở đây lệch vào `dx` kim, thiếu các hàng trên cùng. */ full?: { w: number; h: number; dx: number } }
export interface ClothSet { npc: number; rpc: number; sloped: boolean; m: Record<string, number>; front: FlatPiece; back: FlatPiece; sleeve: FlatPiece; collar: { w: number; h: number; kind?: NeckKind } }
export type PanelId = "front" | "back" | "sleeveL" | "sleeveR" | "collar";
export interface Panel {
  id: PanelId; base: number; nr: number; nc: number; rows: number[]; rest: number[]; uv: number[]; faces: number[]; used: Uint8Array; i0: number;
  /** Bo cổ tim: cột bên trái đường ghép góc. Cổ lọ: từ hàng này là lớp gập ra ngoài. */
  mitre?: number; fold?: number;
  face: (i: number, j: number) => boolean; at: (i: number, j: number) => number;
}
/** Dải khép đường may giữa hai mép có số điểm khác nhau: [điểm A, vị trí 0–1, điểm B, vị trí 0–1]. */
export type Zip = [number[], number[], number[], number[]];
export interface Sim {
  X: Float32Array; Q: Float32Array; n: number; ca: Int32Array; cr: Float32Array; kind: Uint8Array; links: number[][]; zips: Zip[]; panels: Panel[];
  live: Uint8Array; sleeveOf: Int8Array; /** Lớp ngoài của cổ lọ: [điểm ngoài, điểm trong], luôn nằm ngay ngoài lớp trong. */ over: number[][]; seam: { cap: number; hole: number }; m: Body; t: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- lưới từng mảnh ----------
type Span = (row: number) => [number, number];
function smoothSpan(pc: FlatPiece, rpc: number, cm = 2.2): Span { // mép mảnh theo cm, làm mượt bậc thang của lần gập kim
  const n = Math.max(1, Math.round(cm * rpc / 2)), L: number[] = [], R: number[] = [];
  for (let r = 0; r < pc.h; r++) { const [a, b] = pc.span[r]; L.push(a); R.push(b); }
  const sm = (a: number[]) => a.map((_, r) => { let s = 0, c = 0; for (let k = -n; k <= n; k++) { const q = Math.min(a.length - 1, Math.max(0, r + k)); s += a[q]; c++; } return s / c; });
  const l = sm(L), r = sm(R);
  return row => { const q = Math.min(pc.h - 1, Math.max(0, row)), i = Math.floor(q), j = Math.min(pc.h - 1, i + 1); return [lerp(l[i], l[j], q - i), lerp(r[i], r[j], q - i)]; };
}
function rowsOf(h: number, stops: number[], rpc: number, cm: number) {
  const out = [0]; stops = [...new Set([...stops.map(Math.round), h])].filter(v => v > 0).sort((a, b) => a - b);
  for (const s of stops) { const a = out[out.length - 1], n = Math.max(1, Math.round((s - a) / rpc / cm)); for (let k = 1; k <= n; k++) out.push(a + (s - a) * k / n); }
  return out;
}

export function buildCloth(set: ClothSet, m: Body): Sim {
  const { npc, rpc } = set, cw = 1 / npc, ch = 1 / rpc, panels: Panel[] = [], P: number[] = [], C: number[][] = [], links: number[][] = [], zips: Zip[] = [];
  const pull = (row: number, hem: number) => { if (!hem) return 1; const t = Math.min(1, Math.max(0, (row - hem) / rpc / 5)); return .9 + .1 * t * (2 - t); }; // bo thắt lại, phần trên nới dần ra trong 5 cm
  const mesh = (id: PanelId, rows: number[], cols: number, fn: (row: number, j: number, i: number) => number, opt: { w: number; h: number; full?: FlatPiece["full"]; hem?: number; skip?: (i: number, j: number) => boolean }): Panel => { // fn(row, j) → số kim (thực)
    const base = P.length / 3, nr = rows.length, nc = cols + 1, rest: number[] = [], uv: number[] = [], used = new Uint8Array(nr * nc), faces: number[] = [];
    rows.forEach((row, i) => { for (let j = 0; j < nc; j++) { const c = fn(row, j, i); rest.push((opt.w / 2 + (c - opt.w / 2) * pull(row, opt.hem || 0)) * cw, row * ch); uv.push((c + (opt.full?.dx ?? 0)) / (opt.full?.w ?? opt.w), row / (opt.full?.h ?? opt.h)); P.push(0, 0, 0); } });
    for (let i = 0; i + 1 < nr; i++) for (let j = 0; j + 1 < nc; j++) if (!opt.skip || !opt.skip(i, j)) {
      const a = i * nc + j; faces.push(a, a + 1, a + nc + 1, a, a + nc + 1, a + nc); used[a] = used[a + 1] = used[a + nc] = used[a + nc + 1] = 1;
    }
    const p: Panel = { id, base, nr, nc, rows, rest, uv, faces, used, i0: 0, face: () => true, at: (i, j) => base + i * nc + j }; panels.push(p); return p;
  };
  const cons = (p: Panel, hor = .55, ver = .75, sh = .12, bend = .06) => {
    const has = (i: number, j: number) => i >= 0 && j >= 0 && i < p.nr - 1 && j < p.nc - 1 && p.face(i, j), D = (a: number, b: number) => Math.hypot(p.rest[a * 2] - p.rest[b * 2], p.rest[a * 2 + 1] - p.rest[b * 2 + 1]);
    const add = (i: number, j: number, k: number, l: number, s: number, kind: number) => { const a = i * p.nc + j, b = k * p.nc + l; C.push([p.base + a, p.base + b, D(a, b), s, kind]); };
    for (let i = 0; i < p.nr; i++) for (let j = 0; j < p.nc; j++) {
      if (j + 1 < p.nc && (has(i, j) || has(i - 1, j))) add(i, j, i, j + 1, hor, 0);
      if (i + 1 < p.nr && (has(i, j) || has(i, j - 1))) add(i, j, i + 1, j, ver, 1);
      if (has(i, j)) { add(i, j, i + 1, j + 1, sh, 2); add(i, j + 1, i + 1, j, sh, 2); }
      if (j + 2 < p.nc && has(i, j) && has(i, j + 1)) add(i, j, i, j + 2, bend, 3);
      if (i + 2 < p.nr && has(i, j) && has(i + 1, j)) add(i, j, i + 2, j, bend, 3);
    }
  };
  // thân
  const nA = 10, nB = 6, f = set.front, b = set.back, a0 = f.h - Math.round(set.m.armhole_depth * rpc);
  const slope = set.sloped ? Math.round(set.m.shoulder_slope * rpc) : 0, nf = f.nl[0][0], nb = b.nl[0][0];
  const rows = rowsOf(f.h, [f.hem, a0, nf, nb, f.h - slope], rpc, 2);
  const bodyPanel = (id: PanelId, pc: FlatPiece) => {
    const sp = smoothSpan(pc, rpc), n0 = pc.nl[0][0], [n1, n2] = [pc.nl[0][1], pc.nl[0][2]], thin = (n2 - n1) * cw < 3; // đáy cổ tim gần như một điểm: bên dưới cho cột lưới xòe dần ra
    const nl = (r: number) => { if (r <= n0) { const e = thin ? Math.min(1, (n0 - r) * ch / 10) * pc.w * .1 : 0; return [n1 - e, n2 + e]; } const k = Math.min(pc.nl.length - 1, Math.round(r - n0)); return [pc.nl[k][1], pc.nl[k][2]]; };
    const i0 = rows.findIndex(r => Math.abs(r - n0) < .01), skip = (i: number, j: number) => i >= i0 && j >= nA && j < nA + nB;
    const p = mesh(id, rows, nA * 2 + nB, (row, j) => {
      const [L, R] = sp(row); let [h0, h1] = nl(row); h0 = Math.max(h0, L + 1); h1 = Math.min(h1, R - 1);
      return j <= nA ? lerp(L, h0, j / nA) : j <= nA + nB ? lerp(h0, h1, (j - nA) / nB) : lerp(h1, R, (j - nA - nB) / nA);
    }, { w: pc.w, h: pc.h, full: pc.full, hem: pc.hem, skip });
    p.face = (i, j) => !skip(i, j); p.i0 = i0; cons(p); return p;
  };
  const F = bodyPanel('front', f), B = bodyPanel('back', b), N = F.nc - 1, ia = rows.findIndex(r => Math.abs(r - a0) < .01), is = rows.findIndex(r => Math.abs(r - (f.h - slope)) < .01), top = rows.length - 1;
  const wF = Array.from({ length: F.nr }, (_, i) => F.rest[(i * F.nc + N) * 2] - F.rest[(i * F.nc) * 2]);
  for (const [p, dir] of [[F, 1], [B, -1]] as [Panel, number][]) for (let i = 0; i < p.nr; i++) for (let j = 0; j < p.nc; j++) {
    const u = (p.rest[(i * p.nc + j) * 2] - (p.rest[i * p.nc * 2] + p.rest[(i * p.nc + N) * 2]) / 2), y = -(f.h - rows[i]) * ch, s = m.at(y), half = Math.max(wF[i] / 2, 1);
    const yy = y - .16 * Math.max(0, Math.abs(u) - 7) * Math.max(0, 1 + y / 20), S = m.at(yy), t = Math.min(1, Math.abs(u) / half) * Math.PI / 2, sx = Math.max(S[1] + 1.5, half * .7), sz = S[2] + 2;
    const o = (p.base + i * p.nc + j) * 3, arm = y > -(set.m.armhole_depth);
    P[o] = dir * Math.sign(u) * (arm ? Math.abs(u) : Math.sin(t) * sx); P[o + 1] = yy + (arm ? 1.5 : 0); P[o + 2] = dir * (Math.cos(t * (arm ? .93 : 1)) * sz + .4) + s[3];
  }
  for (let i = 0; i <= top; i++) if (i <= ia || i >= is) { links.push([F.at(i, N), B.at(i, 0)], [F.at(i, 0), B.at(i, N)]); }
  for (let j = 1; j <= nA; j++) links.push([F.at(top, j), B.at(top, N - j)], [F.at(top, N - j), B.at(top, j)]);
  // tay
  const sl = set.sleeve, len = Math.round(set.m.sleeve_length * rpc), sr = rowsOf(sl.h, [sl.hem, len], rpc, 2), nS = 18, il = sr.findIndex(r => Math.abs(r - len) < .01), ss = smoothSpan(sl, rpc);
  const attach = (nodes: number[], edge: number[]) => { // khâu từng điểm của mũ tay vào đường nách theo tỉ lệ chiều dài
    const q = (n: number) => { const p = panels.find(p => n >= p.base && n < p.base + p.nr * p.nc)!, k = (n - p.base) * 2; return [p.rest[k], p.rest[k + 1]]; };
    const cum = (e: number[]) => { const o = [0]; for (let i = 1; i < e.length; i++) { const a = q(e[i - 1]), b = q(e[i]); o.push(o[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } return o; };
    const cn = cum(nodes), ce = cum(edge), T = cn[cn.length - 1], E = ce[ce.length - 1]; zips.push([nodes, cn.map(v => v / T), edge, ce.map(v => v / E)]);
    nodes.forEach((n, i) => { const t = cn[i] / T * E; let k = 0; while (k + 2 < ce.length && ce[k + 1] < t) k++; links.push([n, edge[k], edge[k + 1], (t - ce[k]) / ((ce[k + 1] - ce[k]) || 1)]); });
    edge.forEach((n, i) => { if (!i || i === edge.length - 1) return; const t = ce[i] / E * T; let k = 0; while (k + 2 < cn.length && cn[k + 1] < t) k++; links.push([n, nodes[k], nodes[k + 1], (t - cn[k]) / ((cn[k + 1] - cn[k]) || 1)]); });
    return [T, E];
  };
  const seam = { cap: 0, hole: 0 };
  for (const arm of m.arms) {
    const p = mesh(arm.s > 0 ? 'sleeveL' : 'sleeveR', sr, nS, (row, j) => { const [L, R] = ss(row); return lerp(L, R, j / nS); }, { w: sl.w, h: sl.h, full: sl.full, hem: sl.hem });
    p.face = () => true; cons(p);
    const s = arm.s, d = arm.d, tl = Math.hypot(d[0], d[1]), o3 = [-d[1] / tl * s, d[0] / tl * s, 0], full = sl.w * cw, tip = [arm.a[0] - d[0] * 3, arm.a[1] - d[1] * 3, arm.a[2]];
    for (let i = 0; i < p.nr; i++) for (let j = 0; j <= nS; j++) {
      const k = i * p.nc + j, wr = p.rest[(i * p.nc + nS) * 2] - p.rest[i * p.nc * 2], u = p.rest[k * 2] - (p.rest[i * p.nc * 2] + wr / 2), W = i <= il ? wr : full, ax = (sl.h - sr[i]) * ch, r = Math.max(W / 6.283, m.rad(arm, ax) + .8), ph = u / W * 6.283, x = (p.base + k) * 3;
      const cz = Math.sin(ph) * r * -s;
      P[x] = tip[0] + d[0] * ax + o3[0] * Math.cos(ph) * r; P[x + 1] = tip[1] + d[1] * ax + o3[1] * Math.cos(ph) * r; P[x + 2] = tip[2] + d[2] * ax + cz * s * (s > 0 ? 1 : -1);
    }
    for (let i = 0; i <= il; i++) links.push([p.at(i, 0), p.at(i, nS)]);
    const cap = (side: number) => { const o: number[] = []; for (let i = il; i < p.nr; i++) o.push(p.at(i, side ? nS : 0)); for (let j = 1; j <= nS / 2; j++) o.push(p.at(p.nr - 1, side ? nS - j : j)); return o; };
    const edge = (q: Panel, j: number) => { const o: number[] = []; for (let i = ia; i <= is; i++) o.push(q.at(i, j)); return o; };
    const r1 = attach(cap(0), s > 0 ? edge(F, N) : edge(B, N)); attach(cap(1), s > 0 ? edge(B, 0) : edge(F, 0));
    seam.cap = r1[0]; seam.hole = r1[1];
  }
  // bo cổ
  const loop: number[] = []; const neck = (p: Panel) => { for (let i = top; i > p.i0; i--) loop.push(p.at(i, nA)); for (let j = nA; j <= nA + nB; j++) loop.push(p.at(p.i0, j)); for (let i = p.i0 + 1; i < top; i++) loop.push(p.at(i, nA + nB)); };
  neck(F); loop.push(F.at(top, nA + nB)); neck(B); // F trái→phải, B phải→trái
  const pos = loop.map(n => [P[n * 3], P[n * 3 + 1], P[n * 3 + 2]]); const cum = [0];
  loop.push(loop[0]); pos.push(pos[0]);
  const flat = (n: number): [Panel, number, number] => { const p = n < B.base ? F : B, k = (n - p.base) * 2; return [p, p.rest[k], p.rest[k + 1]]; };
  for (let i = 1; i < pos.length; i++) { const a = flat(loop[i - 1]), b = flat(loop[i]); cum.push(cum[i - 1] + (a[0] === b[0] ? Math.max(.01, Math.hypot(a[1] - b[1], a[2] - b[2])) : .01)); }
  const cut = set.collar.kind, tall = set.collar.h / 2, turtle = cut === 'turtle', colW = set.collar.w, J = 60, round = cum[cum.length - 1];
  // Cổ tim: hai đầu dải gặp nhau theo đường ghép góc ở giữa trước, mỗi bên bớt `cut` kim theo độ cao
  const tip = cut === 'v' ? cum[loop.indexOf(F.at(F.i0, nA + nB / 2))] / round : 0, jm = Math.round(tip * J), nC = tip ? J + 1 : J;
  const s = (j: number) => !tip ? j / J : j <= jm ? tip * j / jm : tip + (1 - tip) * (j - jm - 1) / (J - jm);
  const q0 = f.nl[Math.min(f.nl.length - 1, Math.round(8 * rpc))], steep = tip ? 8 / Math.max(1, (q0[2] - q0[1]) * cw / 2) : 0, near = tip ? Math.min(.6 * tip * colW, steep * tall * ch * npc * 1.7) : 1;
  const needle = (row: number, j: number) => { const c = s(j) * colW; if (!tip) return c; const d = Math.abs(c - tip * colW), k = Math.max(0, 1 - d / near) * steep * row * ch * npc; return c + (j <= jm ? -k : k); };
  const up = rowsOf(tall, [], rpc, .9), crows = turtle ? [...up, ...up.slice(1, -1).reverse().map(r => 2 * tall - r)] : up, split = (_: number, j: number) => tip > 0 && j === jm;
  const co = mesh('collar', crows, nC, needle, { w: colW, h: turtle ? 2 * tall : tall, skip: split });
  co.face = (i, j) => !split(i, j) && i < up.length - 1; cons(co, .35, .9, ...(cut === 'mock' || turtle ? [.5, .9] : [.2, .15])); co.face = (i, j) => !split(i, j); // lớp gập ngoài đi theo lớp trong nên không cần ràng buộc
  if (tip) co.mitre = jm;
  const over: number[][] = [];
  if (turtle) { co.fold = up.length - 1; for (let i = up.length; i < co.nr; i++) for (let j = 0; j <= nC; j++) over.push([co.at(i, j), co.at(co.nr - i, j)]); }
  for (let j = 0; j <= nC; j++) {
    const t = s(j) * cum[cum.length - 1]; let k = 0; while (k + 2 < cum.length && cum[k + 1] < t) k++;
    const w = (t - cum[k]) / (cum[k + 1] - cum[k]); links.push([co.at(0, j), loop[k], loop[k + 1], w]);
    for (let i = 0; i < co.nr; i++) for (let q = 0; q < 3; q++) P[co.at(i, j) * 3 + q] = lerp(pos[k][q], pos[k + 1][q], w) * (q === 1 ? 1 : 1 - Math.min(i, turtle ? up.length : i) * .02) + (q === 1 ? Math.min(i, turtle ? co.nr - i : i) * .9 : 0);
  }
  for (let i = 1; i < co.nr; i++) { links.push([co.at(i, 0), co.at(i, nC)]); if (tip) links.push([co.at(i, jm), co.at(i, jm + 1)]); }
  zips.push([Array.from({ length: nC + 1 }, (_, j) => co.at(0, j)), Array.from({ length: nC + 1 }, (_, j) => s(j)), loop, cum.map(v => v / cum[cum.length - 1])]);

  // ràng buộc theo mảng phẳng cho nhanh
  const n = P.length / 3, X = Float32Array.from(P), Q = Float32Array.from(P), ca = Int32Array.from(C.flatMap(c => [c[0], c[1]])), cr = Float32Array.from(C.flatMap(c => [c[2], c[3]])), kind = Uint8Array.from(C.map(c => c[4]));
  const live = new Uint8Array(n); for (const p of panels) p.used.forEach((u, i) => { live[p.base + i] = u; });
  const sleeveOf = new Int8Array(n).fill(-1); panels.forEach(p => { if (p.id === 'sleeveL') sleeveOf.fill(0, p.base, p.base + p.nr * p.nc); if (p.id === 'sleeveR') sleeveOf.fill(1, p.base, p.base + p.nr * p.nc); });
  return { X, Q, n, ca, cr, kind, links, zips, panels, live, sleeveOf, over, seam, m, t: 0 };
}

function collide(S: Sim) {
  const { X, Q, n, live, sleeveOf, m } = S, off = .45;
  for (let i = 0; i < n; i++) if (live[i]) {
    const o = i * 3; let x = X[o], y = X[o + 1], z = X[o + 2], hit = false;
    if (y < m.top && y > m.bottom) {
      const f = m.F(x, y, z) - off;
      if (f < 0) {
        const e = .15, gx = (m.F(x + e, y, z) - f - off) / e, gy = (m.F(x, y + e, z) - f - off) / e, gz = (m.F(x, y, z + e) - f - off) / e, g2 = gx * gx + gy * gy + gz * gz + 1e-6, k = Math.min(3, -f) / Math.max(.25, g2);
        x += gx * k; y += gy * k; z += gz * k; hit = true;
      }
    }
    for (let a = 0; a < 2; a++) { const A = m.arms[a]; if (sleeveOf[i] === 1 - a) continue;
      const dx = x - A.a[0], dy = y - A.a[1], dz = z - A.a[2], t = Math.min(A.len, Math.max(0, dx * A.d[0] + dy * A.d[1] + dz * A.d[2])), rx = dx - A.d[0] * t, ry = dy - A.d[1] * t, rz = dz - A.d[2] * t, r = Math.hypot(rx, ry, rz) || 1e-6, R = m.rad(A, t) + off;
      if (r < R) { const k = (R - r) / r; x += rx * k; y += ry * k; z += rz * k; hit = true; }
    }
    if (hit) { X[o] = x; X[o + 1] = y; X[o + 2] = z; Q[o] += (x - Q[o]) * .45; Q[o + 1] += (y - Q[o + 1]) * .45; Q[o + 2] += (z - Q[o + 2]) * .45; }
  }
}
export function stepCloth(S: Sim, iters = 12) {
  const { X, Q, n, ca, cr, links } = S, damp = S.t < 60 ? .86 : .96, g = -.03;
  for (let i = 0; i < n * 3; i++) { let v = (X[i] - Q[i]) * damp; v = Math.max(-1.2, Math.min(1.2, v)); Q[i] = X[i]; X[i] += v + (i % 3 === 1 ? g : 0); }
  const soft = Math.min(1, .08 + S.t / 50);
  for (let it = 0; it < iters; it++) {
    for (let k = 0; k < ca.length; k += 2) {
      const a = ca[k] * 3, b = ca[k + 1] * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, f = (d - cr[k]) / d * .5 * cr[k + 1];
      X[a] += dx * f; X[a + 1] += dy * f; X[a + 2] += dz * f; X[b] -= dx * f; X[b + 1] -= dy * f; X[b + 2] -= dz * f;
    }
    for (const l of links) {
      const a = l[0] * 3, b = l[1] * 3;
      if (l.length === 2) for (let q = 0; q < 3; q++) { const e = (X[b + q] - X[a + q]) * .5 * soft; X[a + q] += e; X[b + q] -= e; }
      else { const c = l[2] * 3, t = l[3], w = 1 / (1 + t * t + (1 - t) * (1 - t)); for (let q = 0; q < 3; q++) { const e = (X[b + q] * (1 - t) + X[c + q] * t - X[a + q]) * w * soft; X[a + q] += e; X[b + q] -= e * (1 - t); X[c + q] -= e * t; } }
    }
    if (it % 4 === 3) collide(S);
  }
  collide(S);
  for (const [a, b] of S.over) { // lớp gập ngoài của cổ lọ đi theo lớp trong, cách 8 mm
    const o = a * 3, i = b * 3, z = S.m.at(X[i + 1])[3], r = Math.hypot(X[i], X[i + 2] - z) || 1, k = 1 + .8 / r;
    Q[o] = X[o] = X[i] * k; Q[o + 1] = X[o + 1] = X[i + 1]; Q[o + 2] = X[o + 2] = z + (X[i + 2] - z) * k;
  }
  S.t++;
  let mv = 0; for (let i = 0; i < n * 3; i++) mv += Math.abs(X[i] - Q[i]); return mv / n;
}
/** Độ giãn ngang tại từng điểm (0 = đúng khổ đo trên vải phẳng). */
export function strain(S: Sim) {
  const s = new Float32Array(S.n), c = new Float32Array(S.n);
  for (let k = 0; k < S.kind.length; k++) if (S.kind[k] === 0) { const a = S.ca[k * 2], b = S.ca[k * 2 + 1], d = Math.hypot(S.X[a * 3] - S.X[b * 3], S.X[a * 3 + 1] - S.X[b * 3 + 1], S.X[a * 3 + 2] - S.X[b * 3 + 2]) / S.cr[k * 2] - 1; s[a] += d; c[a]++; s[b] += d; c[b]++; }
  for (let i = 0; i < S.n; i++) s[i] /= c[i] || 1; return s;
}
export function report(S: Sim) {
  let gap = 0, pen = 0; const X = S.X;
  for (const l of S.links) { const a = l[0] * 3, b = l[1] * 3, c = (l[2] ?? l[1]) * 3, t = l[3] || 0; gap = Math.max(gap, Math.hypot(...[0, 1, 2].map(q => X[b + q] * (1 - t) + X[c + q] * t - X[a + q]))); }
  for (let i = 0; i < S.n; i++) if (S.live[i] && X[i * 3 + 1] < S.m.top) pen = Math.min(pen, S.m.F(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]));
  const st = strain(S), v = [...st].filter((_, i) => S.live[i]).sort((a, b) => a - b); return { gap, pen, p5: v[v.length * .05 | 0], p50: v[v.length / 2 | 0], p95: v[v.length * .95 | 0] };
}
