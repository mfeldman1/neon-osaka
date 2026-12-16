// Istanbul near-road facades: Ottoman cumba houses, stone hans and Beyoğlu apartments.
// Geometry goes through the shared Builder (zero-area / zero-normal triangles are dropped there)
// and is textured from Istanbul's own facade atlas so the street keeps its colours.
import * as THREE from 'three';
import { Builder } from '../geometry.js';

const ONE = [1, 1, 1], NO_LIGHT = [0, 0, 0], CHUNK = 150, DETAIL_RANGE = 260, EPS = 0.004;
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const GREY = [0.82, 0.86, 0.92];

function seeded(a, b) {
  let seed = (Math.imul(a + 1, 73856093) ^ Math.imul(b + 7, 19349663)) >>> 0;
  return () => {
    seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function region(cell, x0, y0, x1, y1) {
  const cx = cell % 4 * 512, cy = Math.floor(cell / 4) * 512;
  return [(cx + x0) / 2048, 1 - (cy + y1) / 2048, (cx + x1) / 2048, 1 - (cy + y0) / 2048];
}

const atlasRegions = new Map();
function regions(cell) {
  if (atlasRegions.has(cell)) return atlasRegions.get(cell);
  const pane = lit => {
    for (let f = 0; f < 3; f++) for (let c = 0; c < 3; c++) if (((cell + c + f * 3) % 5 !== 0) === lit) {
      const x = 34 + c * 160, y = 28 + f * 126; return region(cell, x + 17, y + 4, x + 49, y + 33);
    }
  };
  const walls = new Map();
  const r = {
    wall: (w, h) => {
      const span = Math.round(Math.max(4, Math.min(104, h * 31)));
      if (!walls.has(span)) walls.set(span, region(cell, 154, 240 - span, 184, 240));
      return walls.get(span);
    },
    trim: region(cell, 6, 144, 14, 236), dark: region(cell, 2, 444, 10, 500), wood: region(cell, 87.5, 34, 90.5, 62),
    band: region(cell, 1.5, 394, 4.5, 416), shop: region(cell, 13, 423, 161, 506), sign: region(cell, 10, 389, 502, 420),
    lit: pane(true), unlit: pane(false),
    roof: region(0, 1.5, 394, 4.5, 416), red: region(1, 1.5, 394, 4.5, 416), green: region(2, 1.5, 394, 4.5, 416),
  };
  atlasRegions.set(cell, r);
  return r;
}

const plane = (ox, oz, tx, tz, nx, nz) => ({ ox, oz, tx, tz, nx, nz });
const at = (p, u, y, d) => [p.ox + p.tx * u + p.nx * d, y, p.oz + p.tz * u + p.nz * d];
function towards(a, b, hint) {
  const tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz);
  let nx = -tz / l, nz = tx / l;
  if (nx * hint[0] + nz * hint[1] < 0) { nx = -nx; nz = -nz; }
  return plane(a[0], a[2], tx / l, tz / l, nx, nz);
}

class Emitter {
  constructor(builder) { this.B = builder; }
  quad(a, b, c, d, n, uv, col = ONE) {
    const B = this.B, start = B.uv.length;
    B.quad(a, b, c, d, n, 1, 1, col, NO_LIGHT);
    if (B.uv.length !== start) B.uv.data.set([uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], start);
  }
  tri(a, b, c, n, uv, col = ONE) { this.B.triangle(a, b, c, n, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]]], col, NO_LIGHT); }
  sloped(a, b, c, d, uv, col, hint) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz); if (l < 1e-7) return;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) l > 0 && (nx = -nx, ny = -ny, nz = -nz);
    this.quad(a, b, c, d, [nx / l, ny / l, nz / l], uv, col);
  }
  face(p, u0, u1, y0, y1, d, uv, col = ONE) {
    if (u1 - u0 < EPS || y1 - y0 < EPS) return;
    const r = typeof uv === 'function' ? uv(u1 - u0, y1 - y0) : uv;
    this.quad(at(p, u0, y0, d), at(p, u1, y0, d), at(p, u1, y1, d), at(p, u0, y1, d), [p.nx, 0, p.nz], r, col);
  }
  back(p, u0, u1, y0, y1, d, uv, col = ONE) {
    if (u1 - u0 < EPS || y1 - y0 < EPS) return;
    this.quad(at(p, u0, y0, d), at(p, u1, y0, d), at(p, u1, y1, d), at(p, u0, y1, d), [-p.nx, 0, -p.nz], uv, col);
  }
  side(p, u, y0, y1, d0, d1, sign, uv, col = ONE) {
    if (y1 - y0 < EPS || d1 - d0 < EPS) return;
    this.quad(at(p, u, y0, d0), at(p, u, y0, d1), at(p, u, y1, d1), at(p, u, y1, d0), [p.tx * sign, 0, p.tz * sign], uv, col);
  }
  level(p, u0, u1, y, d0, d1, up, uv, col = ONE) {
    if (u1 - u0 < EPS || d1 - d0 < EPS) return;
    this.quad(at(p, u0, y, d0), at(p, u1, y, d0), at(p, u1, y, d1), at(p, u0, y, d1), [0, up, 0], uv, col);
  }
  slab(p, u0, u1, y0, y1, d0, d1, uv, col = ONE, faces = 'ftblr') {
    if (u1 - u0 < EPS || y1 - y0 < EPS || d1 - d0 < EPS) return;
    if (faces.includes('f')) this.face(p, u0, u1, y0, y1, d1, uv, col);
    if (faces.includes('t')) this.level(p, u0, u1, y1, d0, d1, 1, uv, col);
    if (faces.includes('b')) this.level(p, u0, u1, y0, d0, d1, -1, uv, mul(col, 0.62));
    if (faces.includes('l')) this.side(p, u0, y0, y1, d0, d1, -1, uv, mul(col, 0.84));
    if (faces.includes('r')) this.side(p, u1, y0, y1, d0, d1, 1, uv, mul(col, 0.84));
    if (faces.includes('k')) this.back(p, u0, u1, y0, y1, d0, uv, col);
  }
  wall(p, U0, U1, Y0, Y1, holes, uv, col = ONE) {
    let u = U0;
    for (const h of holes.sort((a, b) => a.u0 - b.u0)) {
      this.face(p, u, h.u0, Y0, Y1, 0, uv, col);
      this.face(p, h.u0, h.u1, Y0, Math.max(Y0, h.y0), 0, uv, col);
      this.face(p, h.u0, h.u1, Math.min(Y1, h.y1), Y1, 0, uv, col);
      u = h.u1;
    }
    this.face(p, u, U1, Y0, Y1, 0, uv, col);
  }
  opening(p, R, u0, u1, y0, y1, depth, glass, mullions = 1, transom = 0.66) {
    this.side(p, u0, y0, y1, -depth, 0, 1, R.dark, [0.8, 0.8, 0.8]);
    this.side(p, u1, y0, y1, -depth, 0, -1, R.dark, [0.8, 0.8, 0.8]);
    this.level(p, u0, u1, y0, -depth, 0, 1, R.dark, ONE);
    this.level(p, u0, u1, y1, -depth, 0, -1, R.dark, [0.55, 0.55, 0.55]);
    this.face(p, u0, u1, y0, y1, -depth, glass);
    for (let k = 1; k < mullions + 1; k++) { const u = u0 + (u1 - u0) * k / (mullions + 1); this.face(p, u - 0.03, u + 0.03, y0, y1, -depth + 0.04, R.wood); }
    if (transom) { const y = y0 + (y1 - y0) * transom; this.face(p, u0, u1, y - 0.03, y + 0.03, -depth + 0.045, R.wood); }
  }
}

function windowUnit(E, p, R, rnd, u0, u1, y0, y1, depth, opts = {}) {
  E.opening(p, R, u0, u1, y0, y1, depth, rnd() < 0.72 ? R.lit : R.unlit, opts.mullions ?? 1, opts.transom ?? 0.66);
  if (!opts.door) E.slab(p, u0 - 0.08, u1 + 0.08, y0 - 0.1, y0, 0, 0.13, R.trim);
  if (opts.frame) {
    E.slab(p, u0 - 0.11, u0, y0, y1, 0, 0.06, R.trim, ONE, 'fl');
    E.slab(p, u1, u1 + 0.11, y0, y1, 0, 0.06, R.trim, ONE, 'fr');
  }
  if (opts.shutters && rnd() < 0.4) {
    const w = (u1 - u0) / 2;
    E.face(p, u0 - w - 0.02, u0 - 0.02, y0, y1, 0.03, R.wood, [0.9, 0.85, 0.8]);
    E.face(p, u1 + 0.02, u1 + w + 0.02, y0, y1, 0.03, R.wood, [0.9, 0.85, 0.8]);
  }
}

function acUnit(E, p, R, u, y) {
  E.slab(p, u, u + 0.78, y, y + 0.52, 0, 0.3, R.trim, GREY, 'ftblr');
  E.face(p, u + 0.38, u + 0.72, y + 0.07, y + 0.45, 0.302, R.dark);
}

function shopfront(E, p, R, rnd, g, awning, canopy) {
  const { W, yb, F } = g, top = yb + F, head = top - 0.7, sill = yb + 0.5, depth = 0.55, pil = 0.32;
  E.slab(p, 0, pil, yb - 0.3, top, 0, 0.12, R.trim, ONE, 'ftlr');
  E.slab(p, W - pil, W, yb - 0.3, top, 0, 0.12, R.trim, ONE, 'ftlr');
  E.slab(p, pil, W - pil, head, top - 0.05, 0, 0.1, R.band, ONE, 'b');
  E.face(p, pil, W - pil, head, top - 0.05, 0.1, R.sign);
  const left = rnd() < 0.5, dw = Math.min(1.05, (W - 2 * pil) * 0.3);
  const d0 = left ? pil : W - pil - dw, d1 = d0 + dw, g0 = left ? d1 : pil, g1 = left ? W - pil : d0;
  E.side(p, pil, yb, head, -depth, 0, 1, R.dark, [0.75, 0.75, 0.75]);
  E.side(p, W - pil, yb, head, -depth, 0, -1, R.dark, [0.75, 0.75, 0.75]);
  E.level(p, pil, W - pil, head, -depth, 0, -1, R.dark, [0.5, 0.5, 0.5]);
  E.face(p, g0, g1, yb - 0.3, sill, 0, R.band, [0.8, 0.8, 0.8]);
  E.level(p, g0, g1, sill, -depth, 0, 1, R.trim, [0.7, 0.7, 0.7]);
  E.side(p, left ? g0 : g1, yb, sill, -depth, 0, left ? -1 : 1, R.band, [0.6, 0.6, 0.6]);
  E.level(p, d0, d1, yb + 0.02, -depth, 0, 1, R.dark);
  E.face(p, g0, g1, sill, head, -depth, R.shop);
  E.face(p, d0, d1, yb + 0.02, head - 0.45, -depth, R.lit);
  E.face(p, d0, d1, head - 0.45, head, -depth, R.lit, [0.85, 0.85, 0.85]);
  const bars = Math.max(1, Math.round((g1 - g0) / 1.5));
  for (let k = 0; k <= bars; k++) {
    const u = g0 + (g1 - g0) * k / bars;
    E.slab(p, u - 0.04, u + 0.04, sill, head, -depth, -depth + 0.08, R.wood, ONE, 'flr');
  }
  E.slab(p, pil, W - pil, head - 0.49, head - 0.43, -depth, -depth + 0.08, R.wood, ONE, 'ftb');
  E.slab(p, d0 + dw / 2 - 0.03, d0 + dw / 2 + 0.03, yb, head - 0.45, -depth, -depth + 0.06, R.wood, ONE, 'f');
  if (awning) {
    const reach = 1.25, n = Math.max(4, Math.round((W - 0.8) / 0.45)), y0 = head + 0.02, y1 = head - 0.42;
    for (let k = 0; k < n; k++) {
      const u0 = 0.4 + (W - 0.8) * k / n, u1 = 0.4 + (W - 0.8) * (k + 1) / n, uv = k % 2 ? R.trim : canopy;
      E.sloped(at(p, u0, y0, 0.1), at(p, u1, y0, 0.1), at(p, u1, y1, reach), at(p, u0, y1, reach), uv, ONE, [p.nx, 1, p.nz]);
      E.face(p, u0, u1, y1 - 0.24, y1, reach, uv);
    }
  }
  E.slab(p, 0, W, top - 0.05, top + 0.18, 0, 0.2, R.trim, ONE, 'ftb');
}

function eave(E, p, R, g, reach, wood) {
  const { W, yTopL, yTopR, ridge, depth } = g, drop = reach * ridge / (depth / 2);
  const a = at(p, 0, yTopL, 0), b = at(p, W, yTopR, 0), c = at(p, W, yTopR - drop, reach), d = at(p, 0, yTopL - drop, reach);
  E.sloped(a, b, c, d, R.roof, ONE, [0, 1, 0]);
  const lo = v => [v[0], v[1] - 0.12, v[2]];
  E.sloped(lo(a), lo(b), lo(c), lo(d), wood ? R.wood : R.trim, [0.6, 0.6, 0.6], [0, -1, 0]);
  E.quad(lo(d), lo(c), c, d, [p.nx, 0, p.nz], wood ? R.wood : R.trim);
}

function frieze(E, p, R, g, y) {
  const { W, yTopL, yTopR } = g;
  if (Math.min(yTopL, yTopR) - y > EPS) E.quad(at(p, 0, y, 0), at(p, W, y, 0), at(p, W, yTopR, 0), at(p, 0, yTopL, 0), [p.nx, 0, p.nz], R.wall(W, 0.7));
}

function pitchedClutter(E, p, R, rnd, g) {
  const { W, yTop, ridge, depth } = g, half = depth / 2, roofAt = d => yTop + ridge * (1 - Math.abs(d + half) / half);
  const u = 0.6 + rnd() * (W - 1.6), d1 = -2.6 - rnd() * 2.5, d0 = d1 - 0.55;
  E.slab(p, u, u + 0.5, roofAt(d1) - 0.2, roofAt(d0) + 0.9, d0, d1, R.wall, [0.85, 0.85, 0.85], 'flrk');
  E.slab(p, u - 0.06, u + 0.56, roofAt(d0) + 0.9, roofAt(d0) + 1.02, d0 - 0.06, d1 + 0.06, R.trim, ONE, 'ftblrk');
  if (rnd() < 0.7) {
    const au = 0.8 + rnd() * (W - 1.6), d = -half, y = yTop + ridge;
    E.slab(p, au - 0.03, au + 0.03, y - 0.1, y + 2.6, d - 0.03, d + 0.03, R.dark, ONE, 'flrk');
    for (const [k, w] of [[1.7, 0.7], [2.1, 0.55], [2.45, 0.4]]) E.slab(p, au - w, au + w, y + k, y + k + 0.04, d - 0.02, d + 0.02, R.dark, ONE, 'ftb');
  }
  if (rnd() < 0.35) {
    const du = 0.9 + rnd() * (W - 1.8), d = -1.4, y = roofAt(d) + 0.5, rad = 0.42, hint = [p.nx, 0.6, p.nz];
    const c = at(p, du, y, d + 0.2), ring = [];
    for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; ring.push(at(p, du + Math.cos(a) * rad, y + Math.sin(a) * rad, d)); }
    for (let k = 0; k < 6; k++) E.sloped(c, ring[k], ring[k + 1], ring[k + 1], R.trim, GREY, hint);
    E.slab(p, du - 0.03, du + 0.03, roofAt(d - 0.1) - 0.1, y, d - 0.15, d - 0.09, R.dark, ONE, 'fl');
  }
}

function tank(E, p, R, u, d, y, r, h, uv, col) {
  const pts = [];
  for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI * 2; pts.push([u + Math.cos(a) * r, d + Math.sin(a) * r]); }
  for (let k = 0; k < 8; k++) {
    const [ua, da] = pts[k], [ub, db] = pts[k + 1], mx = (Math.cos((k + 0.5) / 8 * Math.PI * 2)), mz = Math.sin((k + 0.5) / 8 * Math.PI * 2);
    const hint = [p.tx * mx + p.nx * mz, 0, p.tz * mx + p.nz * mz];
    E.sloped(at(p, ua, y, da), at(p, ub, y, db), at(p, ub, y + h, db), at(p, ua, y + h, da), uv, col, hint);
    E.tri(at(p, u, y + h + 0.12, d), at(p, ua, y + h, da), at(p, ub, y + h, db), [0, 1, 0], uv, mul(col, 1.1));
  }
}

function flatClutter(E, p, R, rnd, g) {
  const { W, yTop } = g, y = yTop;
  const tanks = 1 + Math.floor(rnd() * 3);
  for (let k = 0; k < tanks; k++) {
    const u = 0.9 + rnd() * (W - 1.8), d = -2.4 - k * 1.5 - rnd(), black = rnd() < 0.6;
    E.slab(p, u - 0.5, u + 0.5, y, y + 0.35, d - 0.5, d + 0.5, R.dark, ONE, 'ftlrk');
    tank(E, p, R, u, d, y + 0.35, 0.5, 1.05, black ? R.dark : R.trim, black ? ONE : [0.95, 0.95, 0.95]);
  }
  if (rnd() < 0.6) {
    const u = 0.7 + rnd() * (W - 2.8), d = -7.5;
    E.sloped(at(p, u, y + 0.3, d + 0.9), at(p, u + 2, y + 0.3, d + 0.9), at(p, u + 2, y + 1.3, d - 0.3), at(p, u, y + 1.3, d - 0.3), R.unlit, [0.55, 0.65, 0.8], [p.nx, 1, p.nz]);
    E.slab(p, u, u + 2, y + 1.2, y + 1.6, d - 0.6, d - 0.2, R.trim, GREY, 'ftblrk');
  }
  for (let k = 0; k < 1 + Math.floor(rnd() * 2); k++) {
    const u = 0.6 + rnd() * (W - 1.6), d = -1.2 - rnd() * 5;
    E.slab(p, u, u + 0.9, y, y + 0.62, d - 0.65, d, R.trim, GREY, 'ftlrk');
    E.face(p, u + 0.1, u + 0.8, y + 0.08, y + 0.54, d + 0.002, R.dark);
  }
  if (rnd() < 0.75) {
    const u = 0.8 + rnd() * (W - 1.6), d = -4 - rnd() * 4;
    E.slab(p, u - 0.03, u + 0.03, y, y + 3.2, d - 0.03, d + 0.03, R.dark, ONE, 'flrk');
    for (const [k, w] of [[2.2, 0.75], [2.6, 0.55], [2.95, 0.38]]) E.slab(p, u - w, u + w, y + k, y + k + 0.04, d - 0.02, d + 0.02, R.dark, ONE, 'ftb');
  }
  if (W > 4.5 && rnd() < 0.55) {
    const u = 0.5 + rnd() * (W - 3.4), d0 = -6.8, d1 = -4.4, top = y + 2.5;
    E.slab(p, u, u + 2.4, y, top, d0, d1, R.wall, [0.92, 0.92, 0.92], 'ftlrk');
    E.face(p, u + 0.8, u + 1.6, y, y + 2.05, d1 + 0.004, R.dark);
    E.slab(p, u - 0.08, u + 2.48, top, top + 0.12, d0 - 0.08, d1 + 0.12, R.trim, ONE, 'ftblrk');
  }
}

function railing(E, p, R, u0, u1, y, d, h = 0.95, step = 0.15) {
  E.slab(p, u0, u1, y + h - 0.05, y + h, d - 0.04, d + 0.04, R.dark, ONE, 'ftb');
  E.slab(p, u0, u1, y + 0.08, y + 0.12, d - 0.03, d + 0.03, R.dark, ONE, 'ft');
  for (let u = u0 + step / 2; u < u1; u += step) E.face(p, u - 0.017, u + 0.017, y + 0.1, y + h - 0.04, d, R.dark);
}

function ottoman(E, p, R, rnd, g, clear) {
  const { W, yb, F, nU, fh } = g, yA = yb + F + 0.25, yB = yb + F + nU * fh;
  const cw = Math.min(4.4, Math.max(2.4, W * 0.56)), ub0 = (W - cw) / 2, ub1 = ub0 + cw, P = 0.85, ch = 0.5;
  const bay = cw < W - 1 && clear(P + 0.2, 0);
  const segments = bay ? [[0, ub0], [ub1, W]] : [[0, W]];
  for (let j = 0; j < nU; j++) {
    const y0 = yb + F + j * fh, y1 = y0 + fh, s0 = y0 + 0.88, s1 = Math.min(y1 - 0.38, s0 + 1.55);
    for (const [a, b] of segments) {
      const holes = [], n = bay ? (b - a >= 1.35 ? 1 : 0) : Math.max(2, Math.round(W / 2.2));
      for (let k = 0; k < n; k++) { const c = a + (b - a) * (k + 0.5) / n; holes.push({ u0: c - 0.4, u1: c + 0.4, y0: s0, y1: s1 }); }
      E.wall(p, a, b, y0, y1, holes, R.wall);
      for (const h of holes) windowUnit(E, p, R, rnd, h.u0, h.u1, h.y0, h.y1, 0.14, { shutters: true });
      if (holes.length && rnd() < 0.25) acUnit(E, p, R, holes[0].u0 - 0.05, y0 + 0.2);
    }
    if (bay && j === 0) E.face(p, ub0, ub1, y0, yA, 0, R.wall);
  }
  if (bay) {
    const A = at(p, ub0, 0, 0), B = at(p, ub0 + ch, 0, P), C = at(p, ub1 - ch, 0, P), D = at(p, ub1, 0, 0);
    const front = plane(B[0], B[2], p.tx, p.tz, p.nx, p.nz);
    const left = towards(A, B, [p.nx - p.tx, p.nz - p.tz]), right = towards(C, D, [p.nx + p.tx, p.nz + p.tz]);
    const wf = cw - 2 * ch, ls = Math.hypot(P, ch);
    for (let j = 0; j < nU; j++) {
      const y0 = j ? yb + F + j * fh : yA, y1 = yb + F + (j + 1) * fh, s0 = yb + F + j * fh + 0.75, s1 = Math.min(y1 - 0.32, s0 + 1.6);
      const n = wf > 2.3 ? 2 : 1, ww = Math.min(1, (wf - 0.32 * (n + 1)) / n), holes = [];
      for (let k = 0; k < n; k++) { const c = wf * (k + 0.5) / n; holes.push({ u0: c - ww / 2, u1: c + ww / 2, y0: s0, y1: s1 }); }
      E.wall(front, 0, wf, y0, y1, holes, R.wall);
      for (const h of holes) windowUnit(E, front, R, rnd, h.u0, h.u1, h.y0, h.y1, 0.1, { mullions: 1, transom: 0.6 });
      for (const side of [left, right]) {
        const hole = ls > 0.85 ? [{ u0: ls / 2 - 0.25, u1: ls / 2 + 0.25, y0: s0, y1: s1 }] : [];
        E.wall(side, 0, ls, y0, y1, hole, R.wall, [0.9, 0.9, 0.9]);
        for (const h of hole) E.opening(side, R, h.u0, h.u1, h.y0, h.y1, 0.08, rnd() < 0.6 ? R.lit : R.unlit, 0, 0.6);
      }
      if (j) E.slab(front, -0.02, wf + 0.02, y0 - 0.07, y0 + 0.07, 0, 0.06, R.wood, ONE, 'ftb');
    }
    E.quad(at(p, ub0, yA, 0), at(p, ub1, yA, 0), at(p, ub1 - ch, yA, P), at(p, ub0 + ch, yA, P), [0, -1, 0], R.wood, [0.6, 0.6, 0.6]);
    E.quad(at(p, ub0, yB, 0), at(p, ub1, yB, 0), at(p, ub1 - ch, yB, P), at(p, ub0 + ch, yB, P), [0, 1, 0], R.roof);
    for (const u of [ub0 + 0.3, (ub0 + ub1) / 2, ub1 - 0.3]) {
      const lo = at(p, u, yA - 0.75, 0);
      for (const s of [-0.06, 0.06]) E.tri(at(p, u + s, yA - 0.75, 0), at(p, u + s, yA, 0), at(p, u + s, yA, P * 0.8), [p.tx * Math.sign(s), 0, p.tz * Math.sign(s)], R.wood);
      E.sloped(at(p, u - 0.06, yA - 0.75, 0), at(p, u + 0.06, yA - 0.75, 0), at(p, u + 0.06, yA, P * 0.8), at(p, u - 0.06, yA, P * 0.8), R.wood, [0.75, 0.75, 0.75], [p.nx, -1, p.nz]);
      void lo;
    }
  }
  frieze(E, p, R, g, yB);
  E.slab(p, 0, W, yB - 0.06, yB + 0.12, 0, bay ? P + 0.08 : 0.16, R.wood, ONE, 'fb');
  eave(E, p, R, g, clear(1.1, 0) ? 1.1 : 0.4, true);
  pitchedClutter(E, p, R, rnd, g);
}

function beyoglu(E, p, R, rnd, g, clear) {
  const { W, yb, F, nU, fh } = g, top = yb + F + nU * fh;
  const n = W >= 6.2 ? 3 : 2, centres = [], ww = 0.92;
  for (let k = 0; k < n; k++) centres.push(0.55 + (W - 1.1) * (k + 0.5) / n);
  const long = rnd() < 0.35, canBalcony = clear(1.0, 0);
  for (let j = 0; j < nU; j++) {
    const y0 = yb + F + j * fh, y1 = y0 + fh, head = y1 - 0.55, balcony = canBalcony && (j === 0 || (j === 2 && rnd() < 0.7) || rnd() < 0.2);
    const mid = Math.floor(n / 2), holes = centres.map((c, k) => ({ u0: c - ww / 2, u1: c + ww / 2, y0: balcony && (long || k === mid) ? y0 + 0.12 : y0 + 0.78, y1: head }));
    E.wall(p, 0, W, y0, y1, holes, R.wall);
    holes.forEach((h, k) => {
      const door = h.y0 < y0 + 0.5;
      windowUnit(E, p, R, rnd, h.u0, h.u1, h.y0, h.y1, 0.22, { door, frame: true, transom: door ? 0.74 : 0.68 });
      E.slab(p, h.u0 - 0.18, h.u1 + 0.18, head + 0.1, head + 0.26, 0, 0.17, R.trim);
      E.slab(p, (h.u0 + h.u1) / 2 - 0.1, (h.u0 + h.u1) / 2 + 0.1, head - 0.06, head + 0.12, 0, 0.1, R.trim, ONE, 'fb');
      if (j === 0) {
        const a = at(p, h.u0 - 0.16, head + 0.26, 0.12), b = at(p, h.u1 + 0.16, head + 0.26, 0.12), c = at(p, (h.u0 + h.u1) / 2, head + 0.6, 0.12);
        E.tri(a, b, c, [p.nx, 0, p.nz], R.trim);
        E.sloped(at(p, h.u0 - 0.16, head + 0.26, 0), a, c, at(p, (h.u0 + h.u1) / 2, head + 0.6, 0), R.trim, [0.85, 0.85, 0.85], [-p.tx, 1, -p.tz]);
        E.sloped(c, b, at(p, h.u1 + 0.16, head + 0.26, 0), at(p, (h.u0 + h.u1) / 2, head + 0.6, 0), R.trim, [0.85, 0.85, 0.85], [p.tx, 1, p.tz]);
      } else if (!door && rnd() < 0.3) railing(E, p, R, h.u0 - 0.05, h.u1 + 0.05, h.y0, 0.2, 0.55, 0.12);
      if (!door && rnd() < 0.12) acUnit(E, p, R, h.u1 + 0.2 < W - 0.9 ? h.u1 + 0.2 : h.u0 - 0.95, y0 + 0.25);
    });
    if (balcony) {
      const bu0 = long ? 0.45 : centres[mid] - 0.95, bu1 = long ? W - 0.45 : centres[mid] + 0.95, BD = 0.85;
      E.slab(p, bu0, bu1, y0 - 0.02, y0 + 0.14, 0, BD, R.trim);
      for (const u of [bu0 + 0.15, (bu0 + bu1) / 2, bu1 - 0.15]) {
        E.sloped(at(p, u - 0.07, y0 - 0.5, 0), at(p, u + 0.07, y0 - 0.5, 0), at(p, u + 0.07, y0 - 0.02, BD * 0.75), at(p, u - 0.07, y0 - 0.02, BD * 0.75), R.trim, [0.8, 0.8, 0.8], [p.nx, -1, p.nz]);
        for (const s of [-0.07, 0.07]) E.tri(at(p, u + s, y0 - 0.5, 0), at(p, u + s, y0 - 0.02, 0), at(p, u + s, y0 - 0.02, BD * 0.75), [p.tx * Math.sign(s), 0, p.tz * Math.sign(s)], R.trim);
      }
      railing(E, p, R, bu0, bu1, y0 + 0.14, BD - 0.04);
      const side = (u, sign) => {
        E.slab(p, u - 0.025, u + 0.025, y0 + 1.04, y0 + 1.09, 0, BD, R.dark, ONE, 'tlr');
        for (let d = 0.2; d < BD - 0.05; d += 0.2) E.side(p, u, y0 + 0.14, y0 + 1.04, d - 0.02, d + 0.02, sign, R.dark);
      };
      side(bu0 + 0.03, -1); side(bu1 - 0.03, 1);
      E.slab(p, bu0, bu1, y0 + 0.4, y0 + 0.45, BD - 0.07, BD - 0.01, R.dark, ONE, 'ft');
    }
    E.slab(p, 0, W, y0 - 0.08, y0 + 0.06, 0, 0.14, R.trim, ONE, 'ftb');
  }
  for (let y = yb + F + 0.1, k = 0; y + 0.5 < top; y += 0.62, k++) {
    const w = k % 2 ? 0.34 : 0.55;
    E.slab(p, 0, w, y, y + 0.56, 0, 0.07, R.trim, ONE, 'ftbr');
    E.slab(p, W - w, W, y, y + 0.56, 0, 0.07, R.trim, ONE, 'ftbl');
  }
  E.slab(p, 0, W, top, top + 0.18, 0, 0.14, R.trim, ONE, 'ftb');
  E.slab(p, 0, W, top + 0.18, top + 0.36, 0, 0.32, R.trim, ONE, 'ftblr');
  for (let u = 0.12; u < W - 0.1; u += 0.28) E.slab(p, u, u + 0.13, top + 0.36, top + 0.5, 0.32, 0.44, R.trim, [0.88, 0.88, 0.88], 'fb');
  E.slab(p, 0, W, top + 0.5, top + 0.66, 0, 0.56, R.trim, ONE, 'ftblr');
  frieze(E, p, R, g, top + 0.66);
  eave(E, p, R, g, 0.35, false);
  pitchedClutter(E, p, R, rnd, g);
}

function arch(E, p, R, rnd, u0, u1, yb, spring, rise, ytop, door) {
  const c = (u0 + u1) / 2, r = (u1 - u0) / 2, ring = 0.3, depth = 0.6, N = 8, abl = [R.trim, R.red];
  E.face(p, u0 - ring, u0, yb - 0.3, spring, 0.05, R.trim);
  E.face(p, u1, u1 + ring, yb - 0.3, spring, 0.05, R.trim);
  E.side(p, u0 - ring, yb - 0.3, spring, 0, 0.05, -1, R.trim); E.side(p, u1 + ring, yb - 0.3, spring, 0, 0.05, 1, R.trim);
  E.side(p, u0, yb, spring, -depth, 0.05, 1, R.dark, [0.8, 0.8, 0.8]);
  E.side(p, u1, yb, spring, -depth, 0.05, -1, R.dark, [0.8, 0.8, 0.8]);
  const inner = k => { const a = Math.PI - k / N * Math.PI; return [c + Math.cos(a) * r, spring + Math.sin(a) * rise]; };
  const outer = k => { const a = Math.PI - k / N * Math.PI; return [c + Math.cos(a) * (r + ring), spring + Math.sin(a) * (rise + ring)]; };
  for (let k = 0; k < N; k++) {
    const [ia, ya] = inner(k), [ib, yb2] = inner(k + 1), [oa, za] = outer(k), [ob, zb] = outer(k + 1);
    E.quad(at(p, ia, ya, 0.05), at(p, ib, yb2, 0.05), at(p, ob, zb, 0.05), at(p, oa, za, 0.05), [p.nx, 0, p.nz], abl[k % 2]);
    E.quad(at(p, oa, za, 0), at(p, ob, zb, 0), at(p, ob, ytop, 0), at(p, oa, ytop, 0), [p.nx, 0, p.nz], R.wall(0.4, 0.5));
    const mid = (k + 0.5) / N * Math.PI, hint = [p.tx * Math.cos(mid) - 0, -Math.sin(mid), p.tz * Math.cos(mid)];
    E.sloped(at(p, ia, ya, 0.05), at(p, ib, yb2, 0.05), at(p, ib, yb2, -depth), at(p, ia, ya, -depth), R.dark, [0.6, 0.6, 0.6], hint);
    E.tri(at(p, c, spring, -depth), at(p, ia, ya, -depth), at(p, ib, yb2, -depth), [p.nx, 0, p.nz], R.lit);
  }
  E.slab(p, c - 0.13, c + 0.13, spring + rise - 0.05, spring + rise + ring + 0.05, 0.05, 0.14, R.trim);
  E.slab(p, u0, u1, spring - 0.05, spring + 0.05, -depth, -depth + 0.1, R.wood, ONE, 'ftb');
  const sill = door ? yb + 0.02 : yb + 0.55;
  E.face(p, u0, u1, sill, spring - 0.05, -depth, door ? R.lit : R.shop);
  if (!door) E.face(p, u0, u1, yb, sill, -depth + 0.3, R.band, [0.75, 0.75, 0.75]);
  E.level(p, u0, u1, door ? yb + 0.02 : sill, door ? -depth : -depth + 0.3, 0.05, 1, R.dark);
  for (const k of door ? [0.5] : [1 / 3, 2 / 3]) { const u = u0 + (u1 - u0) * k; E.slab(p, u - 0.035, u + 0.035, sill, spring, -depth, -depth + 0.07, R.wood, ONE, 'f'); }
}

function han(E, p, R, rnd, g, clear) {
  const { W, yb, F, nU, fh } = g, top = yb + g.top, pier = 0.45;
  const nA = W >= 6 ? 2 : 1, bw = (W - 2 * pier - 0.5 * (nA - 1) - 0.6 * nA) / nA, rise = Math.min(bw / 2, 0.95);
  const spring = yb + F - 0.75 - rise - 0.3, holes = [];
  for (let k = 0; k < nA; k++) {
    const u0 = pier + 0.3 + k * (bw + 0.6 + 0.5);
    holes.push({ u0: u0 - 0.3, u1: u0 + bw + 0.3, y0: yb - 0.3, y1: spring + rise + 0.5 });
  }
  E.wall(p, 0, W, yb - 0.3, yb + F, holes, R.wall);
  holes.forEach((h, k) => arch(E, p, R, rnd, h.u0 + 0.3, h.u1 - 0.3, yb, spring, rise, h.y1, k === 0 && nA > 1));
  E.slab(p, 0.3, W - 0.3, yb + F - 0.66, yb + F - 0.12, 0.02, 0.12, R.band, ONE, 'tblr');
  E.face(p, 0.3, W - 0.3, yb + F - 0.66, yb + F - 0.12, 0.121, R.sign);
  E.slab(p, 0, W, yb + F - 0.08, yb + F + 0.16, 0, 0.22, R.trim, ONE, 'ftb');
  const loggia = nU >= 3 && rnd() < 0.55, nw = Math.max(2, Math.round((W - 2 * pier) / 1.7)), ww = 0.74;
  for (let j = 0; j < nU; j++) {
    const y0 = yb + F + j * fh, y1 = y0 + fh, last = j === nU - 1;
    if (last && loggia) {
      const back = plane(p.ox - p.nx * 1.6, p.oz - p.nz * 1.6, p.tx, p.tz, p.nx, p.nz), hs = [];
      for (let k = 0; k < nw; k++) { const c = pier + (W - 2 * pier) * (k + 0.5) / nw; hs.push({ u0: c - 0.45, u1: c + 0.45, y0: y0 + 0.15, y1: y1 - 0.45 }); }
      E.wall(back, pier, W - pier, y0, top, hs, R.wall, [0.85, 0.85, 0.85]);
      for (const h of hs) windowUnit(E, back, R, rnd, h.u0, h.u1, h.y0, h.y1, 0.12, { door: true, transom: 0.75 });
      E.level(p, pier, W - pier, y0 + 0.02, -1.6, 0, 1, R.dark, [0.9, 0.9, 0.9]);
      E.level(p, pier, W - pier, top, -1.6, 0, -1, R.dark, [0.6, 0.6, 0.6]);
      for (const u of [pier, W - pier]) E.side(p, u, y0, top, -1.6, 0.12, u === pier ? 1 : -1, R.wall(1.7, fh), [0.8, 0.8, 0.8]);
      for (let k = 1; k < nw; k++) { const u = pier + (W - 2 * pier) * k / nw; E.slab(p, u - 0.11, u + 0.11, y0, top, -0.22, 0, R.trim, ONE, 'flr'); }
      railing(E, p, R, pier, W - pier, y0 + 0.02, -0.05, 0.9, 0.13);
      continue;
    }
    const hs = [];
    for (let k = 0; k < nw; k++) { const c = pier + (W - 2 * pier) * (k + 0.5) / nw; hs.push({ u0: c - ww / 2, u1: c + ww / 2, y0: y0 + 0.95, y1: Math.min(y1 - 0.5, y0 + 2.4) }); }
    E.wall(p, pier, W - pier, y0, y1, hs, R.wall);
    for (const h of hs) {
      windowUnit(E, p, R, rnd, h.u0, h.u1, h.y0, h.y1, 0.38, { mullions: 1, transom: 0.7 });
      E.slab(p, h.u0 - 0.14, h.u1 + 0.14, h.y1, h.y1 + 0.2, 0, 0.06, R.trim, ONE, 'ftlr');
      E.slab(p, (h.u0 + h.u1) / 2 - 0.09, (h.u0 + h.u1) / 2 + 0.09, h.y1 - 0.04, h.y1 + 0.28, 0, 0.11, R.trim, [0.9, 0.9, 0.9], 'ft');
      if (j === 0) for (const k of [0.25, 0.5, 0.75]) { const u = h.u0 + (h.u1 - h.u0) * k; E.face(p, u - 0.018, u + 0.018, h.y0, h.y1, -0.12, R.dark); }
    }
    if (rnd() < 0.15) acUnit(E, p, R, hs.at(-1).u1 + 0.08 < W - pier - 0.8 ? hs.at(-1).u1 + 0.08 : hs[0].u0 - 0.9, y0 + 0.3);
    if (j) E.slab(p, pier, W - pier, y0 - 0.06, y0 + 0.06, 0, 0.1, R.trim, ONE, 'ftb');
  }
  for (const [a, b, sign] of [[0, pier, 1], [W - pier, W, -1]]) {
    const chamferU = sign > 0 ? a : b, inner = sign > 0 ? b : a, faceU = sign > 0 ? a + 0.12 : b - 0.12;
    E.face(p, Math.min(faceU, inner), Math.max(faceU, inner), yb - 0.3, top, 0.12, R.wall);
    E.sloped(at(p, chamferU, yb - 0.3, 0), at(p, faceU, yb - 0.3, 0.12), at(p, faceU, top, 0.12), at(p, chamferU, top, 0), R.trim, [0.85, 0.85, 0.85], [p.nx - p.tx * sign, 0, p.nz - p.tz * sign]);
    E.side(p, inner, yb + F + 0.16, top, 0, 0.12, sign, R.trim, [0.8, 0.8, 0.8]);
  }
  E.slab(p, 0, W, top - 0.14, top + 0.12, 0, 0.3, R.trim, ONE, 'ftb');
  const { yTopL, yTopR } = g, low = rnd() < 0.4, ph = low ? 0.45 : 0.9;
  E.quad(at(p, 0, top + 0.12, 0), at(p, W, top + 0.12, 0), at(p, W, yTopR + ph, 0), at(p, 0, yTopL + ph, 0), [p.nx, 0, p.nz], R.wall(W, 0.8));
  E.quad(at(p, 0, top, -0.25), at(p, W, top, -0.25), at(p, W, yTopR + ph, -0.25), at(p, 0, yTopL + ph, -0.25), [-p.nx, 0, -p.nz], R.wall(W, 0.8), [0.8, 0.8, 0.8]);
  E.quad(at(p, 0, yTopL + ph, -0.3), at(p, W, yTopR + ph, -0.3), at(p, W, yTopR + ph, 0.1), at(p, 0, yTopL + ph, 0.1), [0, 1, 0], R.trim);
  E.quad(at(p, 0, yTopL + ph - 0.1, 0.1), at(p, W, yTopR + ph - 0.1, 0.1), at(p, W, yTopR + ph, 0.1), at(p, 0, yTopL + ph, 0.1), [p.nx, 0, p.nz], R.trim);
  if (low) railing(E, p, R, 0.1, W - 0.1, Math.max(yTopL, yTopR) + ph, -0.1, 0.8, 0.3);
  flatClutter(E, p, R, rnd, g);
}

export function istanbulStyle(i, side, cell) {
  const rnd = seeded(i, side > 0 ? 1 : 0), r = rnd(), r2 = rnd(), r3 = rnd();
  const kind = cell < 8 ? (r < 0.72 ? 'ottoman' : 'beyoglu') : (r < 0.5 ? 'han' : 'beyoglu');
  const roof = kind === 'han' ? { type: 'flat', ridge: 0 } : kind === 'ottoman' ? { type: 'hip', ridge: 1.5 + r2 * 0.8 } : { type: r2 < 0.5 ? 'gable' : 'hip', ridge: 2 + r3 * 0.9 };
  return { kind, roof, rnd };
}

export function createIstanbulFacades(api, material) {
  const query = new URLSearchParams(location.search);
  if (query.has('lowres') || query.get('q') === 'low' || query.has('flatfacades')) return null;
  const T = api.THREE, stats = { buildings: 0, chunks: 0, triangles: 0, droppedTriangles: 0 }, chunks = new Map();
  function add(spec) {
    const t0 = performance.now(), ok = build(spec);
    stats.ms = (stats.ms || 0) + performance.now() - t0;
    return ok;
  }
  function build({ s, i, side, cell, e0, e1, h, depth }) {
    const style = istanbulStyle(i, side, cell), road = api.track.sample(s, 0);
    let tx = e1[0] - e0[0], tz = e1[2] - e0[2]; const W = Math.hypot(tx, tz); if (W < 2) return false;
    tx /= W; tz /= W;
    const cx = (e0[0] + e1[0]) / 2, cz = (e0[2] + e1[2]) / 2;
    let ox = -tz, oz = tx; if ((road.x - cx) * ox + (road.z - cz) * oz < 0) { ox = -ox; oz = -oz; }
    const rot = Math.atan2(-oz, ox), zl = q => (q[0] - cx) * -oz + (q[2] - cz) * ox;
    const [L, Rt] = zl(e0) > zl(e1) ? [e0, e1] : [e1, e0];
    const bin = Math.floor(s / CHUNK);
    let chunk = chunks.get(bin);
    if (!chunk) {
      const origin = api.track.sample((bin + 0.5) * CHUNK).clone(); origin.y = 0;
      chunk = { origin, near: new Builder(stats), far: new Builder(stats) }; chunks.set(bin, chunk);
    }
    const frame = { x: cx, z: cz, rot }, c = Math.cos(rot), sn = Math.sin(rot);
    chunk.near.place(frame, chunk.origin); chunk.far.place(frame, chunk.origin);
    const p = plane(0, W / 2, 0, -1, 1, 0);
    const uv = [(cell % 4 * 512 + 2) / 2048, 1 - (Math.floor(cell / 4) * 512 + 510) / 2048, (cell % 4 * 512 + 510) / 2048, 1 - (Math.floor(cell / 4) * 512 + 2) / 2048];
    new Emitter(chunk.far).quad(at(p, 0, L[1], 0), at(p, W, Rt[1], 0), at(p, W, Rt[1] + h, 0), at(p, 0, L[1] + h, 0), [1, 0, 0], uv);
    const yb = Math.min(L[1], Rt[1]), F = style.kind === 'han' ? 4.2 : 3.4, top = h - (style.kind === 'han' ? 0.25 : 0.75);
    const nU = Math.max(1, Math.round((top - F) / 3.3));
    const g = { W, yb, F, top, nU, fh: (top - F) / nU, yTopL: L[1] + h, yTopR: Rt[1] + h, yTop: Math.max(L[1], Rt[1]) + h, ridge: style.roof.ridge, depth };
    const clear = (x, z) => api.clearOfTrack(cx + c * x + sn * z, cz - sn * x + c * z, 0.5);
    const E = new Emitter(chunk.near), R = regions(cell), rnd = style.rnd;
    shopfrontFor(E, p, R, rnd, g, style.kind, i, clear);
    if (style.kind === 'ottoman') ottoman(E, p, R, rnd, g, clear);
    else if (style.kind === 'beyoglu') beyoglu(E, p, R, rnd, g, clear);
    else han(E, p, R, rnd, g, clear);
    stats.buildings++;
    return true;
  }
  function shopfrontFor(E, p, R, rnd, g, kind, i, clear) {
    if (kind === 'han') return;
    const awning = clear(1.4, 0) && rnd() < (kind === 'ottoman' ? 0.75 : 0.5);
    shopfront(E, p, R, rnd, g, awning, i % 3 === 0 ? R.red : R.green);
  }
  function finish() {
    const t0 = performance.now();
    for (const [bin, chunk] of chunks) {
      const lod = new T.LOD(); lod.name = `istanbul-facade-detail-${bin}`; lod.position.copy(chunk.origin);
      for (const [level, builder, distance] of [[0, chunk.near, 0], [1, chunk.far, DETAIL_RANGE]]) {
        const mesh = builder.finish(material, `istanbul-facade-${level ? 'flat' : 'detail'}-${bin}`);
        lod.addLevel(mesh || new T.Group(), distance, 0.08);
      }
      api.scene.add(lod); stats.chunks++;
    }
    stats.finishMs = performance.now() - t0;
    api.scene.userData.istanbulFacadeDetail = stats;
    return stats;
  }
  return { add, finish, stats };
}
