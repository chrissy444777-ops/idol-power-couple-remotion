import { clamp, mix, type Quad } from './motion';
import { createCanvas, width, height, scale, stride, type Print } from './print';

export type Sheet = {
  quad: Quad;
  design: Print;
  paper: number; // linear control over exposure on the out-of-focus sheets
  contrast: number;
  blur: number;
  bend?: number; // signed displacement of the long edges
  curl?: number;
  depth?: number;
  shutter?: number;
  rim?: number;
  vertical?: boolean;
  shade?: number;
};
export type Atlas = Record<Print, Uint8Array>;
type Point = { x: number; y: number; u: number; v: number };

// Project a bowed patch onto the image plane. Corner depths supply the
// foreshortening, while the spine and lip of the sheet can bend separately.
function surface(s: Sheet, ox: number, oy: number) {
  const q = s.quad,
    dz = s.depth ?? 0.035;
  const z = [1 + dz, 1 - dz, 0.99 - dz, 0.99 + dz];
  const angle = Math.atan2(q[3] - q[1], q[2] - q[0]);
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  return (u: number, v: number): Point => {
    const a = (1 - u) * (1 - v) * z[0],
      b = u * (1 - v) * z[1],
      c = u * v * z[2],
      d = (1 - u) * v * z[3];
    const Z = a + b + c + d;
    const X = q[0] * a + q[2] * b + q[4] * c + q[6] * d;
    const Y = q[1] * a + q[3] * b + q[5] * c + q[7] * d;
    const arch = 4 * v * (1 - v) * (s.bend ?? 0) * (1 - 0.374 * u);
    const lip = 4 * u * (1 - u) * (s.curl ?? 0) * (1 - 0.22 * v);
    return { x: X / Z + arch * dx - lip * dy - ox, y: Y / Z + arch * dy + lip * dx - oy, u, v };
  };
}

// The exposure is integrated on premultiplied colours, so the blurred
// silhouette stays neutral even in front of a saturated background.
function integrate(src: ImageData, length: number) {
  const { width: w, height: h, data: p } = src;
  const out = new ImageData(w, h);
  const r = Math.floor(length / 2);
  for (let x = 0; x < w; x++) {
    let red = 0,
      green = 0,
      blue = 0,
      alpha = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h) {
        const k = ((y + r) * w + x) * 4,
          a = p[k + 3];
        red += a * p[k] ** 2;
        green += a * p[k + 1] ** 2;
        blue += a * p[k + 2] ** 2;
        alpha += a;
      }
      if (y < 0) continue;
      if (y > r) {
        const k = ((y - r - 1) * w + x) * 4,
          a = p[k + 3];
        red -= a * p[k] ** 2;
        green -= a * p[k + 1] ** 2;
        blue -= a * p[k + 2] ** 2;
        alpha -= a;
      }
      if (alpha > 0) {
        const k = (y * w + x) * 4;
        out.data[k] = Math.sqrt(red / alpha);
        out.data[k + 1] = Math.sqrt(green / alpha);
        out.data[k + 2] = Math.sqrt(blue / alpha);
        out.data[k + 3] = alpha / (r * 2 + 1);
      }
    }
  }
  return out;
}

export function paint(ctx: CanvasRenderingContext2D, s: Sheet, atlas: Atlas, t: number) {
  const q = s.quad;
  const xs = [q[0], q[2], q[4], q[6]],
    ys = [q[1], q[3], q[5], q[7]];
  const extra = 4 + Math.abs(s.bend ?? 0) + Math.abs(s.curl ?? 0);
  const pad = Math.ceil(extra + (s.shutter ?? 0) / 2);
  const ox = Math.floor(Math.max(-100, Math.min(...xs) - extra));
  const oy = Math.floor(Math.max(-100, Math.min(...ys) - pad));
  const ss = s.design === 'question' ? 2 : 1;
  const w = ss * Math.ceil(Math.min(820, Math.max(...xs) + extra)) - ox * ss;
  const h = ss * Math.ceil(Math.min(1380, Math.max(...ys) + pad)) - oy * ss;
  if (w <= 0 || h <= 0) return;
  const img = new ImageData(w, h);
  const dst = img.data,
    tex = atlas[s.design];
  const hero = s.design === 'question';
  const time = t / 76;
  const print = hero ? [65, 2, 13] : [89, 17, 26];
  const project = surface(s, ox, oy);
  const vertex = (u: number, v: number) => {
    const p = project(u, v);
    return { x: p.x * ss, y: p.y * ss, u, v };
  };
  // Tiny triangles give the bent surface continuous texture coordinates,
  // without using browser-dependent WebGL or loading an external video.
  function triangle(a: Point, b: Point, c: Point) {
    const lx = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)));
    const rx = Math.min(w, Math.ceil(Math.max(a.x, b.x, c.x)));
    const ty = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)));
    const by = Math.min(h, Math.ceil(Math.max(a.y, b.y, c.y)));
    const det = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(det) < 1e-8) return;
    const bx = (c.y - a.y) / det,
      bY = (a.x - c.x) / det,
      cx = (a.y - b.y) / det,
      cy = (b.x - a.x) / det;
    for (let row = ty; row < by; row++) {
      const ly = row + 0.5 - a.y;
      for (let col = lx; col < rx; col++) {
        const x0 = col + 0.5 - a.x;
        const f = bx * x0 + bY * ly,
          g = cx * x0 + cy * ly;
        if (f < -0.000001 || g < -0.000001 || f + g > 1.000001) continue;
        const u = a.u + f * (b.u - a.u) + g * (c.u - a.u);
        const v = a.v + f * (b.v - a.v) + g * (c.v - a.v);
        const x = u - 0.5,
          y = v - 0.5;
        const mx = (0.5 - Math.abs(x)) * width,
          my = (0.5 - Math.abs(y)) * height;
        const edge = mx < 12 && my < 12 ? 12 - Math.hypot(12 - mx, 12 - my) : Math.min(mx, my);
        if (edge < 0) continue;
        const px = clamp((s.vertical ? v : u) * stride - 0.5, 0, stride - 1.001);
        const py = clamp((s.vertical ? 1 - u : v) * height * scale - 0.5, 0, height * scale - 1.001);
        const k = (py | 0) * stride + (px | 0),
          tx = px - (px | 0),
          ty = py - (py | 0);
        const ink =
          (mix(mix(tex[k], tex[k + 1], tx), mix(tex[k + stride], tex[k + stride + 1], tx), ty) / 255) *
          s.contrast;

        // Broad key light from upper left, grazing reflection on the rim,
        // and a moving falloff as the face turns out of the light.
        const tone = hero
          ? 209 -
            9 * time -
            3 * time * time -
            (55 + 6 * time) * x -
            (88 + 4 * time) * x * x -
            16 * x * x * x +
            (8 - 38 * time - 17 * time * time) * y -
            (51 - 6 * time) * y * y +
            (9 - 21 * time) * x * y
          : s.paper + 7 - 35 * x * x - 23 * y * y - 15 * x - 6 * y - (s.shade ?? 0) * y;
        const shine = (s.rim ?? 0) * clamp(1.35 - edge) * (0.16 + 0.84 * u) * (mx < my ? 1 : 0.17);
        const warm = hero ? 1.9 + 4.7 * x + 11 * x * x + 3.8 * y * y : 4 + (225 - tone) * 0.066;
        const idx = (row * w + col) * 4;
        dst[idx] = mix(tone + warm + shine, print[0], ink);
        dst[idx + 1] = mix(tone + shine, print[1], ink);
        dst[idx + 2] = mix(tone - warm * 0.47 + shine, print[2], ink);
        dst[idx + 3] = 255;
      }
    }
  }
  const nx = hero ? 26 : 10,
    ny = hero ? 22 : 10;
  let prev = Array.from({ length: nx + 1 }, (_, i) => vertex(i / nx, 0));
  for (let j = 1; j <= ny; j++) {
    const next = Array.from({ length: nx + 1 }, (_, i) => vertex(i / nx, j / ny));
    for (let i = 1; i <= nx; i++) {
      triangle(prev[i - 1], prev[i], next[i - 1]);
      triangle(next[i - 1], prev[i], next[i]);
    }
    prev = next;
  }
  const buffer = createCanvas(w, h);
  buffer
    .getContext('2d')!
    .putImageData((s.shutter ?? 0) >= 1.25 ? integrate(img, s.shutter! * ss) : img, 0, 0);
  ctx.save();
  ctx.filter = 'blur(' + s.blur + 'px)';
  ctx.drawImage(buffer, ox, oy, w / ss, h / ss);
  ctx.restore();
}
