import * as THREE from 'three';
import { Builder, polygon, edge } from '../geometry.js';

const WOOD = [0.19, 0.105, 0.052], DARK = [0.065, 0.043, 0.028];
const TILE = [0.20, 0.225, 0.22], TILE_EDGE = [0.30, 0.325, 0.30];
const PAPER = [0.78, 0.65, 0.44], GLOW = [0.63, 0.35, 0.12], BLACK = [0, 0, 0];

function randomFor(b, i) {
  let seed = (Math.imul(i + 1, 73856093) ^ Math.round(b.x * 100) ^ Math.imul(Math.round(b.z * 100), 19349663)) >>> 0;
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function face(b, a, c, d, e, color, light = BLACK, up = false) {
  const u = c.map((v, i) => v - a[i]), v = d.map((x, i) => x - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  if (up && n[1] < 0) for (let i = 0; i < 3; i++) n[i] = -n[i];
  b.quad(a, c, d, e, n.map(x => x / length), Math.hypot(...u), Math.hypot(...v), color, light);
}

function prism(b, x, y, z, radius, height, color, light = BLACK) {
  const rings = [[y - height / 2, radius * 0.68], [y - height * 0.3, radius], [y + height * 0.3, radius], [y + height / 2, radius * 0.68]];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = (i + 1) * Math.PI / 4;
    for (let j = 0; j < rings.length - 1; j++) {
      const [y0, r0] = rings[j], [y1, r1] = rings[j + 1];
      face(b, [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1],
        [x + Math.cos(c) * r1, y1, z + Math.sin(c) * r1], [x + Math.cos(c) * r0, y0, z + Math.sin(c) * r0], color, light);
    }
    for (const [cy, r, ny] of [[rings[0][0], rings[0][1], -1], [rings[3][0], rings[3][1], 1]]) {
      b.triangle([x, cy, z], [x + Math.cos(a) * r, cy, z + Math.sin(a) * r], [x + Math.cos(c) * r, cy, z + Math.sin(c) * r], [0, ny, 0], [[0, 0], [1, 0], [1, 1]], DARK, BLACK);
    }
  }
}

function roof(b, w, d, h, overhang, hip, detailed) {
  const x = w / 2 + overhang, z = d / 2 + 0.4, rise = w * 0.18, top = h + rise;
  const end = hip ? z - 1.5 : z, slope = rise / x, len = Math.hypot(slope, 1);
  for (const side of [-1, 1]) {
    b.quad([0, top, -end], [side * x, h, -z], [side * x, h, z], [0, top, end], [side * slope / len, 1 / len, 0], x, d, TILE);
    b.box(side * (x - 0.05), h - 0.10, 0, 0.16, 0.22, z * 2 + 0.12, DARK);
  }
  for (const side of [-1, 1]) {
    if (hip) {
      const slopeZ = rise / (z - end), n = Math.hypot(slopeZ, 1);
      b.triangle([-x, h, side * z], [x, h, side * z], [0, top, side * end], [0, 1 / n, side * slopeZ / n], [[0, 0], [w, 0], [w / 2, rise]], TILE, BLACK);
    } else {
      b.triangle([-w / 2, h - 0.06, side * d / 2], [w / 2, h - 0.06, side * d / 2], [0, top - 0.1, side * d / 2], [0, 0, side], [[0, 0], [w, 0], [w / 2, rise]], [0.46, 0.40, 0.30], BLACK);
    }
  }
  b.box(0, top + 0.07, 0, 0.30, 0.22, end * 2 + 0.28, TILE_EDGE);
  if (!detailed) return;
  for (const s of [-1, 1]) b.box(0, top + 0.20, s * end, 0.42, 0.44, 0.17, TILE_EDGE);
  for (let t = -end + 0.12; t < end; t += 0.38) {
    for (const side of [-1, 1]) {
      face(b, [0, top + 0.035, t - 0.045], [side * x, h + 0.035, t - 0.045], [side * x, h + 0.105, t], [0, top + 0.105, t], TILE_EDGE, BLACK, true);
      face(b, [0, top + 0.105, t], [side * x, h + 0.105, t], [side * x, h + 0.035, t + 0.045], [0, top + 0.035, t + 0.045], TILE, BLACK, true);
    }
  }
  for (let t = 0.65; t < x; t += 0.65) for (const side of [-1, 1]) {
    const y = top - t * slope + 0.027;
    b.quad([side * t, y, -end], [side * (t + 0.045), y - 0.045 * slope, -end], [side * (t + 0.045), y - 0.045 * slope, end], [side * t, y, end], [side * slope / len, 1 / len, 0], 0.045, end * 2, TILE_EDGE);
  }
}

function canProject(api, h, out, z = 0, r = 0.05) {
  const x = h.side * (h.w / 2 + out), c = Math.cos(h.rot), s = Math.sin(h.rot);
  return api.clearOfTrack(h.x + c * x + s * z, h.z - s * x + c * z, r);
}

function machiya(b, h, spec, detailed, api) {
  const { w, d, side } = h, { height, tint, variant, signed } = spec;
  const f = w / 2, box = (x, y, z, width, high, deep, color, light) => b.box(side * (f + x), y, z, width, high, deep, color, light);
  const plaster = tint.map(v => v * 0.86), frame = WOOD.map(v => v * spec.shade);
  if (!detailed) {
    b.box(0, height / 2, 0, w, height, d, frame);
    box(0.01, height * 0.74, 0, 0.04, height * 0.42, d - 0.25, plaster);
    box(0.05, 1.65, 0, 0.04, 1.7, d * 0.7, PAPER, GLOW);
    roof(b, w, d, height, signed ? 0.12 : 0.35, variant === 2, false);
    return;
  }
  b.box(-side * 0.28, height / 2, 0, w - 0.56, height, d, frame);
  for (const end of [-1, 1]) {
    const z = end * (d / 2 + 0.025);
    b.box(-side * 0.28, (height + 3.4) / 2, z, w - 0.6, height - 3.4, 0.05, plaster.map(v => v * 0.82));
    for (const x of [-w / 2 + 0.18, -w * 0.18, w * 0.18, w / 2 - 0.45]) b.box(x, height / 2, z + end * 0.045, 0.14, height, 0.14, frame);
    for (const y of [0.35, 3.28, height - 0.15]) b.box(-side * 0.28, y, z + end * 0.06, w - 0.5, 0.14, 0.14, frame);
    for (let y = 0.75; y < 3; y += 0.48) b.box(-side * 0.28, y, z + end * 0.03, w - 0.6, 0.035, 0.06, DARK);
    for (const x of [-w * 0.30, w * 0.30]) {
      const width = Math.min(1.65, w * 0.18), y = 4.76;
      b.box(x, y, z + end * 0.055, width + 0.20, 1.48, 0.08, DARK);
      b.box(x, y, z + end * 0.105, width, 1.22, 0.035, PAPER, GLOW.map(v => v * 0.20));
      for (let dx = -width / 2; dx <= width / 2; dx += 0.23) b.box(x + dx, y, z + end * 0.16, 0.065, 1.35, 0.12, frame);
      for (const dy of [-0.7, 0, 0.7]) b.box(x, y + dy, z + end * 0.16, width + 0.15, 0.08, 0.12, frame);
    }
  }
  box(-0.12, 0.20, 0, 0.30, 0.4, d + 0.05, [0.24, 0.23, 0.20]);
  const door = d * 0.22, doorW = 1.45;
  for (const z of [-d / 2 + 0.12, -d * 0.22, d * 0.10, d / 2 - 0.12]) box(-0.015, 1.75, z, 0.26, 3.5, 0.20, frame);
  for (const y of [0.48, 2.93, 3.22]) box(0.01, y, 0, 0.23, 0.14, d, frame);
  box(-0.29, 1.55, door, 0.09, 2.7, doorW, DARK);
  box(-0.21, 1.63, door, 0.06, 2.30, doorW - 0.25, PAPER, GLOW.map(v => v * 0.55));
  for (const z of [door - doorW / 2, door + doorW / 2]) box(-0.05, 1.58, z, 0.24, 2.9, 0.14, frame);
  for (let z = -d / 2 + 0.32; z < d / 2 - 0.2; z += 0.30) {
    if (Math.abs(z - door) < doorW / 2 + 0.1) continue;
    box(-0.23, 1.65, z, 0.055, 2.15, 0.28, PAPER, GLOW.map(v => v * spec.glow));
    box(0.065, 1.65, z, 0.15, 2.35, 0.065, frame);
  }
  for (const y of [0.57, 1.19, 2.15, 2.8]) box(0.08, y, -d * 0.18, 0.15, 0.065, d * 0.59, frame);
  const strips = spec.strips;
  for (let j = 0; j < strips; j++) box(0.12, 2.48, door - doorW / 2 + (j + 0.5) * doorW / strips, 0.045, 0.76, doorW / strips - 0.055, [0.14, 0.22, 0.19]);
  box(0.12, 2.92, door, 0.14, 0.10, doorW + 0.12, frame);
  for (let z = -d / 2 + 0.4; z < -d * 0.05; z += 0.32) {
    const points = [[0.43, 0.12], [0.35, 0.40], [0.17, 0.70], [0.03, 0.92]];
    for (let j = 0; j < points.length - 1; j++) {
      const [x0, y0] = points[j], [x1, y1] = points[j + 1];
      face(b, [side * (f + x0), y0, z - 0.035], [side * (f + x1), y1, z - 0.035], [side * (f + x1), y1, z + 0.035], [side * (f + x0), y0, z + 0.035], [0.31, 0.25, 0.13]);
    }
  }
  const over = canProject(api, h, 0.85) ? 0.85 : 0.45, inner = f - 0.20, outer = f + over;
  face(b, [side * inner, 3.58, -d / 2 - 0.15], [side * outer, 3.22, -d / 2 - 0.15], [side * outer, 3.22, d / 2 + 0.15], [side * inner, 3.58, d / 2 + 0.15], TILE, BLACK, true);
  box(over - 0.02, 3.16, 0, 0.14, 0.22, d + 0.38, DARK);
  box(over / 2, 3.23, 0, over, 0.08, d + 0.12, DARK);
  for (let z = -d / 2; z <= d / 2; z += 0.36) {
    face(b, [side * inner, 3.61, z - 0.03], [side * outer, 3.25, z - 0.03], [side * outer, 3.30, z + 0.02], [side * inner, 3.66, z + 0.02], TILE_EDGE, BLACK, true);
  }
  const wy = 4.75, wh = 1.25, ww = Math.min(d - 2.2, variant === 0 ? 3.8 : 5.5);
  box(-0.02, 3.95, 0, 0.18, 0.65, d, plaster);
  box(-0.02, (wy + wh / 2 + height) / 2, 0, 0.18, height - wy - wh / 2, d, plaster);
  for (const s of [-1, 1]) box(-0.02, wy, s * (ww / 2 + (d - ww) / 4), 0.18, wh + 0.3, (d - ww) / 2, plaster);
  box(-0.12, wy, 0, 0.10, wh + 0.14, ww + 0.1, DARK);
  box(-0.04, wy, 0, 0.04, wh - 0.13, ww - 0.13, PAPER, GLOW.map(v => v * 0.43));
  for (let z = -ww / 2; z <= ww / 2; z += variant === 0 ? 0.22 : 0.34) box(0.065, wy, z, 0.12, wh, 0.07, variant === 0 ? plaster : frame);
  for (const y of [wy - wh / 2, wy + wh / 2]) box(0.08, y, 0, 0.15, 0.12, ww + 0.25, frame);
  for (const z of [-d / 2 + 0.10, d / 2 - 0.10]) box(0.03, (height + 3.4) / 2, z, 0.23, height - 3.3, 0.18, frame);
  if (variant !== 0 && !signed) {
    box(0.27, 4.12, 0, 0.48, 0.14, ww + 0.4, frame);
    box(0.44, 4.90, 0, 0.09, 0.10, ww + 0.4, frame);
    for (let z = -ww / 2; z < ww / 2 + 0.1; z += 0.27) box(0.44, 4.51, z, 0.065, 0.76, 0.06, frame);
    if (variant === 2) for (let y = 5.05; y < 5.65; y += 0.11) box(0.15, y, 0, 0.06, 0.07, ww * 0.55, [0.40, 0.29, 0.15]);
  }
  const mainOver = signed ? 0.12 : canProject(api, h, 0.65) ? 0.65 : 0.40;
  roof(b, w, d, height, mainOver, variant === 2, true);
  if (spec.udatsu) for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) {
    box(-0.16, height - 0.25, z, 0.48, 1.25, 0.24, plaster);
    box(-0.16, height + 0.40, z, 0.62, 0.13, 0.42, TILE);
  }
  if (spec.lantern) {
    const out = canProject(api, h, 0.80, door - 0.95, 0.2) ? 0.55 : 0.22;
    box(out / 2, 2.96, door - 0.95, out + 0.12, 0.075, 0.075, DARK);
    prism(b, side * (f + out), 2.48, door - 0.95, 0.22, 0.70, PAPER, [0.95, 0.42, 0.10]);
    for (const y of [2.15, 2.81]) box(out, y, door - 0.95, 0.31, 0.07, 0.31, DARK);
  }
}

function modern(b, h, spec, detailed, api) {
  const { w, d, side } = h, floors = spec.floors, height = floors * 3.05;
  const concrete = [0.43, 0.42, 0.36], ledge = [0.60, 0.57, 0.49];
  const f = w / 2, box = (x, y, z, width, high, deep, color, light) => b.box(side * (f + x), y, z, width, high, deep, color, light);
  const poly = polygon(w - 0.45, d, 0.42, -side * 0.225);
  for (let floor = 0; floor < floors; floor++) {
    const inset = floor === floors - 1 ? 0.6 : 0, bottom = floor * 3.05, top = bottom + 3.05;
    const p = inset ? polygon(w - 1.65, d - 1.2, 0.32, -side * 0.225) : poly;
    for (let j = 0; j < p.length; j++) {
      const e = edge(p[j], p[(j + 1) % p.length]);
      b.quad(e.point(0, bottom), e.point(e.length, bottom), e.point(e.length, top), e.point(0, top), [e.n[0], 0, e.n[1]], e.length, 3.05, concrete);
    }
    b.cap(p, top, concrete);
    box(-inset, top - 0.12, 0, 0.22, 0.24, d - inset * 2, ledge);
    if (detailed) for (const end of [-1, 1]) {
      const z = end * (d / 2 - inset), span = w - 1.5 - inset * 2;
      b.box(-side * 0.225, top - 0.12, z, w - 0.7 - inset * 2, 0.24, 0.24, ledge);
      const bays = Math.max(2, Math.floor(span / 2.4)), pitch = span / bays;
      for (let j = 0; j < bays; j++) {
        const x = -side * 0.225 - span / 2 + (j + 0.5) * pitch, y = bottom + 1.52;
        b.box(x, y, z + end * 0.025, pitch - 0.24, 1.90, 0.075, [0.12, 0.15, 0.15]);
        b.box(x, y, z + end * 0.075, pitch - 0.46, 1.56, 0.035, [0.26, 0.30, 0.29], GLOW.map(v => v * (j % 3 === 0 ? 0.30 : 0.12)));
        for (const dx of [-pitch / 2 + 0.15, 0, pitch / 2 - 0.15]) b.box(x + dx, y, z + end * 0.14, 0.075, 1.95, 0.22, ledge);
        for (const dy of [-0.94, 0.94]) b.box(x, y + dy, z + end * 0.14, pitch - 0.20, 0.11, 0.22, ledge);
        if (floor > 0 && j % 2 === 0) {
          b.box(x, bottom + 0.46, z + end * 0.28, pitch - 0.14, 0.13, 0.52, ledge);
          b.box(x, bottom + 1.16, z + end * 0.50, pitch - 0.14, 0.07, 0.07, DARK);
          for (let dx = -pitch / 2 + 0.15; dx < pitch / 2; dx += 0.3) b.box(x + dx, bottom + 0.81, z + end * 0.50, 0.055, 0.65, 0.055, DARK);
        }
      }
    }
    const count = Math.max(2, Math.floor((d - 1) / 2.3)), pitch = (d - 1.2 - inset * 2) / count;
    for (let j = 0; j < count; j++) {
      const z = -d / 2 + 0.6 + inset + (j + 0.5) * pitch, y = bottom + 1.50;
      box(-0.14 - inset, y, z, 0.055, floor === 0 ? 2.45 : 1.60, pitch - 0.28, [0.13, 0.18, 0.18], GLOW.map(v => v * (floor === 0 ? 0.8 : 0.36)));
      if (!detailed) continue;
      for (const dz of [-pitch / 2 + 0.11, 0, pitch / 2 - 0.11]) box(-0.02 - inset, y, z + dz, 0.20, floor === 0 ? 2.6 : 1.80, 0.08, ledge);
      for (const dy of [-0.85, 0.85]) box(-0.02 - inset, y + dy, z, 0.22, 0.10, pitch - 0.12, ledge);
      if (floor > 0 && !spec.signed) {
        box(0.22 - inset, bottom + 0.48, z, 0.48, 0.14, pitch - 0.14, ledge);
        box(0.43 - inset, bottom + 1.20, z, 0.07, 0.08, pitch - 0.12, DARK);
        for (let dz = -pitch / 2 + 0.18; dz < pitch / 2; dz += 0.3) box(0.43 - inset, bottom + 0.85, z + dz, 0.055, 0.66, 0.055, DARK);
      }
    }
  }
  b.box(-side * 0.225, height + 0.16, 0, w - 1.3, 0.32, d - 1, ledge);
  if (!detailed) return;
  for (const z of [-d / 2 + 0.7, d / 2 - 0.7]) b.box(0, height + 0.55, z, w - 1.5, 0.08, 0.07, DARK);
  for (let x = -w / 2 + 1; x < w / 2 - 0.5; x += 1.4) for (const z of [-d / 2 + 0.7, d / 2 - 0.7]) b.box(x, height + 0.33, z, 0.065, 0.66, 0.065, DARK);
  for (const z of [-d * 0.2, d * 0.22]) {
    b.box(-side * w * 0.18, height + 0.60, z, 1.35, 0.90, 1.10, [0.36, 0.39, 0.38]);
    for (let y = height + 0.3; y < height + 0.9; y += 0.16) b.box(-side * (w * 0.18 - 0.68), y, z, 0.04, 0.055, 0.85, DARK);
  }
  for (const x of [-0.55, 0.55]) for (const z of [-0.55, 0.55]) b.box(x, height + 0.65, z, 0.10, 1.3, 0.10, DARK);
  prism(b, 0, height + 1.6, 0, 0.85, 1.2, [0.30, 0.33, 0.32]);
  b.box(-w * 0.3, height + 1.65, d * 0.2, 0.045, 3.3, 0.045, DARK);
  b.box(-w * 0.3, height + 2.75, d * 0.2, 1.1, 0.04, 0.04, DARK);
  if (canProject(api, h, 0.8)) {
    box(0.35, 2.93, 0, 0.9, 0.12, d - 1.3, [0.19, 0.25, 0.22]);
    box(0.75, 2.81, 0, 0.10, 0.22, d - 1.3, [0.19, 0.25, 0.22]);
  }
}

function material(api, wood) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, emissive: 0x000000 });
  m.onBeforeCompile = shader => {
    shader.uniforms.kyotoWood = { value: wood };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 windowLight; varying vec3 vWindowLight; varying vec2 vKyotoUV;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWindowLight=windowLight; vKyotoUV=uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWindowLight; varying vec2 vKyotoUV; uniform sampler2D kyotoWood;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float grain=texture2D(kyotoWood,vKyotoUV*vec2(0.17,0.28)).r;
        float isWood=step(diffuseColor.b*1.65,diffuseColor.r)*(1.0-step(0.45,diffuseColor.r));
        diffuseColor.rgb*=mix(1.0,0.88+grain*0.55,isWood);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*0.13 + vWindowLight;');
  };
  m.customProgramCacheKey = () => 'kyoto-machiya-window-light-v1';
  return api.fogMaterial(m);
}

export function buildHouses(api, houses, colors, wood) {
  const params = new URLSearchParams(location.search), low = params.has('lowres') || params.get('q') === 'low';
  const mat = material(api, wood), chunks = new Map(), stats = { triangles: 0, droppedTriangles: 0, houses: houses.length, chunks: 0 };
  houses.forEach((h, i) => {
    const bin = Math.floor(h.s / 200);
    if (!chunks.has(bin)) {
      const origin = api.track.sample((bin + 0.5) * 200).clone(); origin.y = 0;
      chunks.set(bin, { origin, builders: [new Builder(stats), new Builder(stats)] });
    }
    const chunk = chunks.get(bin), r = randomFor(h, i), variant = r() < 0.65 ? 0 : r() < 0.65 ? 1 : 2;
    const spec = { variant, height: h.h + (variant === 1 ? 0.65 : variant === 2 ? 1.25 : 0) + r() * 0.2,
      tint: colors[i].toArray(), shade: 0.87 + r() * 0.26, glow: 0.65 + r() * 0.35,
      strips: 2 + Math.floor(r() * 3), udatsu: r() < 0.25, lantern: i % 3 === 0 || variant > 0,
      signed: i % 11 === 0 || i % 23 === 0, floors: 3 + Math.floor(r() * 2) };
    const station = h.s >= 1000 && h.s <= 1300;
    chunk.builders.forEach((b, level) => {
      if (low && level === 0) return;
      b.place(h, chunk.origin);
      if (station) modern(b, h, spec, level === 0, api);
      else machiya(b, h, spec, level === 0, api);
    });
  });
  for (const [bin, chunk] of chunks) {
    const lod = new THREE.LOD(); lod.name = `kyoto-detail-${bin}`; lod.position.copy(chunk.origin);
    chunk.builders.forEach((b, level) => {
      const mesh = b.finish(mat, `kyoto-detail-${bin}-${level}`);
      if (mesh) lod.addLevel(mesh, level === 0 || low ? 0 : 240, 0.08);
    });
    api.scene.add(lod); stats.chunks++;
  }
  api.scene.userData.kyotoDetail = stats;
}
