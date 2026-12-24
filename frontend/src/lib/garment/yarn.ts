/* Vật liệu len: mỗi mũi một ô ảnh (màu + loại mũi), hình mũi phải chữ V, mũi trái gợn ngang tính ngay trên card đồ họa,
   nên phóng gần tới đâu cũng nét và đúng số kim, số hàng của mảnh. Chỉ để nhìn, không ảnh hưởng lưới dệt. */
import * as T from "three";
import { hex2 } from "@/lib/knit/engine";
import { backOf } from "./back";
import { isPurl, type Swatch } from "./draw";

export type Box = [number, number, number, number];
export interface Yarn { mat: T.MeshStandardMaterial; /** Nạp lưới mới của mảnh. */ load: (gr: Swatch) => void; plain: (on: boolean) => void; /** Lộn trái áo: mặt ngoài hiện mặt trong vải. */ inside: (on: boolean) => void; /** Khung đứt quanh một vùng [trái, dưới, phải, trên] tính bằng mũi; null = bỏ. */ frame: (box: Box | null) => void; dispose: () => void }

const PALS = 24; // số màu tối đa của một mảnh khi xem mặt trong
const HEAD = /* glsl */`
varying vec2 vSt; uniform sampler2D uCells; uniform vec2 uSize; uniform float uPlain; uniform vec4 uBox;
uniform sampler2D uBack, uFar; uniform float uFlip; uniform vec3 uPal[${PALS}]; // mặt trong: sợi chạy ngang, mũi giường sau (back.ts)
vec2 kSlope; float kNear;
vec4 cellAt(vec2 c) { return textureLod(uCells, (clamp(floor(c), vec2(0.), uSize - 1.) + .5) / uSize, 0.); }
vec4 backAt(vec2 c) { return floor(textureLod(uBack, (clamp(floor(c), vec2(0.), uSize - 1.) + .5) / uSize, 0.) * 255. + .5); }
`;
const COLOR = /* glsl */`
{
  vec2 st = uFlip > .5 ? vec2(uSize.x - vSt.x, vSt.y) : vSt;   // lộn áo thì trái phải đổi bên
  float px = max(length(dFdx(st)), length(dFdy(st)));          // số mũi trên một điểm ảnh
  kNear = 1. - smoothstep(.16, .42, px);
  float ribs = 1. - smoothstep(.75, 1.2, px), u = fract(st.x), side = u < .5 ? -1. : 1.;
  bool inside = gl_FrontFacing == (uFlip > .5);
  float own = cellAt(st).a, h, ao; vec4 cell;
  bool purl = inside ? own > .75 : own < .75;                  // mặt trong áo thấy mặt kia của mũi
  if (purl) {
    float w = st.y + .17 * cos(6.2832 * st.x), f = fract(w) - .5;
    cell = cellAt(vec2(st.x, w));
    h = sqrt(max(0., 1. - pow(f / .46, 2.)));
    kSlope = vec2(.35 * sin(6.2832 * st.x), f * 2.1);
    ao = mix(.5, 1., h) * (1. + .05 * sin(40. * st.x + 9. * w));
  } else {
    float a = abs(u - .5), w = st.y - 1.25 * a + .31, f = fract(w) - .5, d = (a - .25) / .27;
    cell = cellAt(vec2(st.x, w));
    h = sqrt(max(0., 1. - d * d)) * (1. - .55 * smoothstep(.3, .5, abs(f)));
    kSlope = vec2(d * side * 1.05, f * .55);
    ao = mix(.42, 1.05, pow(h, .7)) * (1. + .07 * sin(26. * (f + d * .32 * side)));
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
  if (own < .75) { if (max(L, R) > .75) groove = .46; }
  else { float e = (L < .75 ? smoothstep(.5, 0., u) : 0.) - (R < .75 ? smoothstep(.5, 1., u) : 0.); kSlope.x -= e * .9; groove = 1. - .22 * abs(e); }
  if (inside) groove = 1.;
  vec4 mean = texture2D(uCells, st / uSize);
  if (inside && uFlip > .5) mean.rgb = texture2D(uFar, st / uSize).rgb;
  vec3 col = mix(cell.rgb, mean.rgb, smoothstep(.45, .95, px));
  col = mix(col, vec3(.93), uPlain);
  diffuseColor.rgb *= col * mix(.93, ao, kNear) * mix(.8, groove, ribs) / .93 * (gl_FrontFacing ? 1. : .72);
  if (uFlip > .5) kSlope.x = -kSlope.x;
  if (own > .75 && L > .75 && R > .75) diffuseColor.rgb *= mix(1.08, 1., ribs);
  // nhìn xa, gân bo nhỏ hơn điểm ảnh: gộp 2, 4, 8 gân làm một cho mắt vẫn thấy là bo
  float lod = log2(max(px * 2., 1.)), n0 = floor(lod), w0 = 3.14159 * st.x / exp2(n0);
  float wave = mix(cos(w0), cos(w0 * .5), smoothstep(.35, .65, lod - n0));
  diffuseColor.rgb *= 1. + .15 * wave * (1. - ribs) * smoothstep(.97, .85, mean.a) * (1. - uPlain);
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
    normal = normalize(normal + (X * kSlope.x + Y * kSlope.y) * .62 * kNear);
  }
}
`;
const FUZZ = /* glsl */`
{ float rim = 1. - saturate(dot(normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * pow(rim, 2.5) * .32; } // xơ len hắt sáng ở rìa
if (uBox.z > uBox.x) { // khung vùng đang chọn: nét đứt trắng trên viền tối, luôn dày khoảng 2 điểm ảnh
  vec2 w = max(fwidth(vSt), vec2(1e-4)), a = (vSt - uBox.xy) / w, b = (uBox.zw - vSt) / w;
  float d = min(min(a.x, a.y), min(b.x, b.y)), on = step(.4, fract((vSt.x + vSt.y) / 5.));
  if (d > -1.5 && d < 2.5) outgoingLight = mix(vec3(.04), vec3(1.), on * step(-.4, d) * step(d, 1.7));
  else if (d >= 2.5) outgoingLight = mix(outgoingLight, vec3(1.), .03);
}
#include <opaque_fragment>
`;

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
  const mat = new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCells, uSize, uPlain, uBox, uBack, uFar, uFlip, uPal });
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
