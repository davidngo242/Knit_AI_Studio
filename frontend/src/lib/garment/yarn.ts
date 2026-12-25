/* Vật liệu len: mỗi mũi một ô ảnh (màu + loại mũi), hình mũi phải chữ V, mũi trái gợn ngang tính ngay trên card đồ họa,
   nên phóng gần tới đâu cũng nét và đúng số kim, số hàng của mảnh. Chỉ để nhìn, không ảnh hưởng lưới dệt. */
import * as T from "three";
import { hex2 } from "@/lib/knit/engine";
import { backOf } from "./back";
import { isPurl, type Swatch } from "./draw";

export type Box = [number, number, number, number];
export interface Yarn { mat: T.MeshLambertMaterial; /** Nạp lưới mới của mảnh. */ load: (gr: Swatch) => void; plain: (on: boolean) => void; /** Lộn trái áo: mặt ngoài hiện mặt trong vải. */ inside: (on: boolean) => void; /** Khung đứt quanh một vùng [trái, dưới, phải, trên] tính bằng mũi; null = bỏ. */ frame: (box: Box | null) => void; dispose: () => void }

const PALS = 24; // số màu tối đa của một mảnh khi xem mặt trong
const HEAD = /* glsl */`
varying vec2 vSt; uniform sampler2D uCells; uniform vec2 uSize; uniform float uPlain; uniform vec4 uBox;
uniform sampler2D uBack, uFar, uWool; uniform float uFlip; uniform vec3 uPal[${PALS}]; // mặt trong: sợi chạy ngang, mũi giường sau (back.ts)
vec2 kSlope; float kNear, kFuzz;
// một mũi phải nhìn xa: hai nhánh chữ V, trung bình bằng 0
float vee(vec2 s) { float a = abs(fract(s.x) - .5), d = (a - .25) / .27; return max(0., 1. - d * d) * (.8 + .5 * cos(6.2832 * (s.y - 1.25 * a - .19))) - .56; }
vec4 cellAt(vec2 c) { return textureLod(uCells, (clamp(floor(c), vec2(0.), uSize - 1.) + .5) / uSize, 0.); }
vec4 backAt(vec2 c) { return floor(textureLod(uBack, (clamp(floor(c), vec2(0.), uSize - 1.) + .5) / uSize, 0.) * 255. + .5); }
`;
const COLOR = /* glsl */`
{
  vec2 st = uFlip > .5 ? vec2(uSize.x - vSt.x, vSt.y) : vSt;   // lộn áo thì trái phải đổi bên
  float px = max(length(dFdx(st)), length(dFdy(st)));          // số mũi trên một điểm ảnh
  kNear = 1. - smoothstep(.13, .34, px);
  vec4 fine = texture2D(uWool, st / vec2(13., 9.3)), soft = texture2D(uWool, st / vec2(151., 108.));
  float ply = 1. - smoothstep(.05, .14, px);                   // vân se của sợi: chỉ khi đủ gần, xa thì gây sọc nhiễu
  float pc = length(vec2(dFdx(st.x), dFdy(st.x))), ribs = 1. - smoothstep(.3, .6, pc), u = fract(st.x), side = u < .5 ? -1. : 1.;
  bool inside = gl_FrontFacing == (uFlip > .5);
  float own = cellAt(st).a, h, ao; vec4 cell;
  bool purl = inside ? own > .75 : own < .75;                  // mặt trong áo thấy mặt kia của mũi
  if (purl) {
    float w = st.y + .17 * cos(6.2832 * st.x), f = fract(w) - .5;
    cell = cellAt(vec2(st.x, w));
    h = sqrt(max(0., 1. - pow(f / .46, 2.)));
    kSlope = vec2(.35 * sin(6.2832 * st.x), f * 2.1);
    ao = mix(.42, 1.04, h) * (1. + ply * .09 * sin(40. * st.x + 9. * w));
  } else {
    float a = abs(u - .5), w = st.y - 1.25 * a + .31, f = fract(w) - .5, d = (a - .25) / .27;
    cell = cellAt(vec2(st.x, w));
    h = sqrt(max(0., 1. - d * d)) * (1. - .55 * smoothstep(.3, .5, abs(f)));
    kSlope = vec2(d * side * 1.05, f * .55);
    ao = mix(.34, 1.1, pow(h, .7)) * (1. + ply * .15 * sin(26. * (f + d * .32 * side)));
  }
  if (inside && uFlip > .5) {
    float a = abs(u - .5), w = st.y - 1.25 * a + .31, over = backAt(vec2(st.x, w)).b;
    if (over > 0.) { // mũi dệt ở giường sau: nhìn từ trong là mũi phải của sợi đó
      float f = fract(w) - .5, d = (a - .25) / .27;
      cell.rgb = uPal[int(over) - 1]; h = sqrt(max(0., 1. - d * d)) * (1. - .55 * smoothstep(.3, .5, abs(f)));
      kSlope = vec2(d * side * 1.05, f * .55); ao = mix(.42, 1.05, pow(h, .7));
    } else {
      vec4 b = backAt(st);
      float v = fract(st.y) - .05 * sin(st.x * 1.7), two = step(.5, b.g), top = two * step(.5, v), id = top > .5 ? b.g : b.r;
      float e = (v - mix(.5, mix(.26, .74, top), two)) / mix(.25, .2, two);
      if (id > 0. && abs(e) < 1. && !(b.a > 0. && a < .3)) { h = sqrt(1. - e * e); cell.rgb = uPal[int(id) - 1]; kSlope = vec2(0., e * 1.3); ao = mix(.55, 1.1, h); }
      else if (id > 0.) ao *= .72;
    }
  }
  // bo: gân mặt phải nổi, rãnh mặt trái chìm
  float L = cellAt(st - vec2(1., 0.)).a, R = cellAt(st + vec2(1., 0.)).a, groove = 1.;
  if (own < .75) { if (max(L, R) > .75) groove = 1. - .56 * sin(3.1416 * u); }
  else { float e = (L < .75 ? smoothstep(.6, 0., u) : 0.) - (R < .75 ? smoothstep(.4, 1., u) : 0.); kSlope.x -= e * 1.1; groove = 1.06 - .3 * abs(e); }
  if (inside) groove = 1.;
  vec4 mean = texture2D(uCells, st / uSize);
  if (inside && uFlip > .5) mean.rgb = texture2D(uFar, st / uSize).rgb;
  vec3 col = mix(cell.rgb, mean.rgb, smoothstep(.45, .95, px));
  col = mix(col, vec3(.93), uPlain);
  diffuseColor.rgb *= col * mix(.93, ao, kNear) * mix(.8, groove, ribs) / .93 * (gl_FrontFacing ? 1. : .72);
  if (uFlip > .5) kSlope.x = -kSlope.x;
  if (own > .75 && L > .75 && R > .75) diffuseColor.rgb *= mix(1.08, 1., ribs);
  // nhìn xa, gân bo nhỏ hơn điểm ảnh: gộp 2, 4, 8 gân làm một cho mắt vẫn thấy là bo
  float lod = log2(max(pc * 3., 1.)), n0 = floor(lod), w0 = 3.14159 * st.x / exp2(n0);
  float wave = mix(cos(w0), cos(w0 * .5), smoothstep(.35, .65, lod - n0));
  // nhìn xa, mũi nhỏ hơn điểm ảnh: cũng gộp 2, 4, 8 mũi cho mặt vải còn vân len
  float lodV = log2(max(px / .2, 1.)), nV = floor(lodV), sV = exp2(nV);
  float knit = mix(vee(st / sV), vee(st / sV * .5), smoothstep(.3, .7, lodV - nV));
  if (!inside) diffuseColor.rgb *= 1. + .15 * knit * (1. - kNear) * smoothstep(.95, .99, mean.a) * (1. - uPlain);
  // sợi len không đều màu: chỗ đậm chỗ nhạt trên cả áo, xơ nhỏ khi nhìn gần
  kFuzz = fine.r;
  diffuseColor.rgb *= 1. + ((soft.g - .5) * .09 + (fine.g - .5) * .08) * (1. - uPlain);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + .02, fine.r * .5 * kNear * (1. - uPlain));
  diffuseColor.rgb *= 1. + .2 * wave * (1. - ribs) * smoothstep(.97, .85, mean.a) * (1. - uPlain);
}
#include <color_fragment>
`;
const NORMAL = /* glsl */`
#include <normal_fragment_maps>
{
  vec3 p = -vViewPosition, p1 = dFdx(p), p2 = dFdy(p); vec2 s1 = dFdx(vSt), s2 = dFdy(vSt);
  float k = s1.x * s2.y - s2.x * s1.y;
  if (abs(k) > 1e-9) {
    vec3 X = normalize((p1 * s2.y - p2 * s1.y) * sign(k)), Y = normalize((p2 * s1.x - p1 * s2.x) * sign(k));
    normal = normalize(normal + (X * kSlope.x + Y * kSlope.y) * .8 * kNear);
  }
}
`;
const FUZZ = /* glsl */`
{ float rim = 1. - saturate(dot(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), normalize(vViewPosition))); outgoingLight += (diffuseColor.rgb * .85 + .035) * pow(rim, 2.2) * (.3 + .5 * kFuzz); } // xơ len hắt sáng ở rìa
if (uBox.z > uBox.x) { // khung vùng đang chọn: nét đứt trắng trên viền tối, luôn dày khoảng 2 điểm ảnh
  vec2 w = max(fwidth(vSt), vec2(1e-4)), a = (vSt - uBox.xy) / w, b = (uBox.zw - vSt) / w;
  float d = min(min(a.x, a.y), min(b.x, b.y)), on = step(.4, fract((vSt.x + vSt.y) / 5.));
  if (d > -1.5 && d < 2.5) outgoingLight = mix(vec3(.04), vec3(1.), on * step(-.4, d) * step(d, 1.7));
  else if (d >= 2.5) outgoingLight = mix(outgoingLight, vec3(1.), .03);
}
#include <opaque_fragment>
`;

let wool: T.DataTexture | null = null;
/** Ảnh xơ len lặp kín, dùng chung mọi mảnh: đỏ = xơ mảnh, lục = đậm nhạt. */
function woolOf(): T.DataTexture {
  if (wool) return wool;
  const N = 256, a = new Float32Array(N * N), b = new Float32Array(N * N), out = new Uint8Array(N * N * 4), seed = { v: 7 };
  const rand = () => { seed.v = (seed.v * 16807) % 2147483647; return seed.v / 2147483647; };
  for (let k = 0; k < 1500; k++) { // xơ cong, rải mọi hướng
    let x = rand() * N, y = rand() * N, t = rand() * 6.283; const turn = (rand() - .5) * .16, v = .25 + rand() * .75;
    for (let i = 0; i < 34; i++, t += turn, x += Math.cos(t), y += Math.sin(t)) { const o = (((Math.floor(y) % N) + N) % N) * N + (((Math.floor(x) % N) + N) % N); a[o] = Math.min(1, a[o] + v * Math.sin((i / 33) * Math.PI)); }
  }
  for (const [cells, w] of [[8, .3], [32, .3], [128, .4]]) { // nhiễu mượt ba cỡ
    const g = Array.from({ length: cells * cells }, rand), s = cells / N, e = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.floor(x * s), j = Math.floor(y * s), u = e(x * s - i), v = e(y * s - j), at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)]; b[y * N + x] += w * ((at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v); }
  }
  for (let i = 0; i < N * N; i++) { out[i * 4] = a[i] * 255; out[i * 4 + 1] = Math.min(1, Math.max(0, (b[i] - .5) * 1.7 + .5)) * 255; out[i * 4 + 3] = 255; }
  wool = new T.DataTexture(out, N, N, T.RGBAFormat);
  wool.wrapS = wool.wrapT = T.RepeatWrapping; wool.generateMipmaps = true; wool.minFilter = T.LinearMipmapLinearFilter; wool.magFilter = T.LinearFilter; wool.needsUpdate = true;
  return wool;
}

export function makeYarn(maxAniso: number): Yarn {
  const uCells = { value: null as T.DataTexture | null }, uSize = { value: new T.Vector2(1, 1) }, uPlain = { value: 0 }, uBox = { value: new T.Vector4() }, uFlip = { value: 0 };
  const uBack = { value: null as T.DataTexture | null }, uFar = { value: null as T.DataTexture | null }, uPal = { value: Array.from({ length: PALS }, () => new T.Color()) };
  let now: Swatch | null = null, made: Swatch | null = null;
  /** Mặt trong chỉ tính khi đang lộn áo, để kéo hoa văn vẫn nhẹ. */
  const back = () => {
    if (!now || made === now || !uFlip.value) return;
    const { W, H, g } = now, { d } = backOf(now, now.back), at = new Uint8Array(W * H * 4), far = new Uint8Array(W * H * 4), pal = now.pal.map(hex2);
    made = now;
    now.pal.slice(0, PALS).forEach((h, i) => uPal.value[i].set(h));
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = (r * W + c) * 4, o = ((H - 1 - r) * W + c) * 4, v = g[r * W + c], own = pal[v === 255 ? 0 : v], over = d[i + 2], a = d[i], b = d[i + 1];
      for (let q = 0; q < 4; q++) at[o + q] = d[i + q];
      for (let q = 0; q < 3; q++) far[o + q] = over ? pal[over - 1][q] : a ? own[q] * (b ? .25 : .5) + pal[a - 1][q] * (b ? .375 : .5) + (b ? pal[b - 1][q] * .375 : 0) : own[q];
      far[o + 3] = 255;
    }
    uBack.value?.dispose(); uFar.value?.dispose();
    uBack.value = new T.DataTexture(at, W, H, T.RGBAFormat); uBack.value.needsUpdate = true;
    const f = (uFar.value = new T.DataTexture(far, W, H, T.RGBAFormat));
    f.colorSpace = T.SRGBColorSpace; f.generateMipmaps = true; f.minFilter = T.LinearMipmapLinearFilter; f.magFilter = T.LinearFilter; f.anisotropy = maxAniso; f.needsUpdate = true;
  };
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCells, uSize, uPlain, uBox, uBack, uFar, uFlip, uPal, uWool: { value: woolOf() } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vSt; uniform vec2 uSize;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvSt = uv * uSize;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + HEAD).replace("#include <color_fragment>", COLOR).replace("#include <normal_fragment_maps>", NORMAL).replace("#include <opaque_fragment>", FUZZ);
  };
  return {
    mat,
    load(gr) {
      const { W, H } = gr, d = new Uint8Array(W * H * 4), pal = gr.pal.map(hex2);
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { // hàng 0 của lưới ở trên, của ảnh ở dưới
        const v = gr.g[r * W + c], p = pal[v === 255 ? 0 : v], o = ((H - 1 - r) * W + c) * 4;
        d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = isPurl(gr, r, c) ? 128 : 255;
      }
      uCells.value?.dispose();
      const t = (uCells.value = new T.DataTexture(d, W, H, T.RGBAFormat));
      t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = maxAniso; t.needsUpdate = true;
      uSize.value.set(W, H);
      now = gr; back();
    },
    inside(on) { uFlip.value = on ? 1 : 0; back(); },
    plain(on) { uPlain.value = on ? 1 : 0; },
    frame(box) { uBox.value.set(...(box ?? ([0, 0, 0, 0] as Box))); },
    dispose() { uCells.value?.dispose(); uBack.value?.dispose(); uFar.value?.dispose(); mat.dispose(); },
  };
}
