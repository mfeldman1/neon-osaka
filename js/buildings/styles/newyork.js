import * as THREE from 'three';
import { Builder, edge } from '../geometry.js';
import { materials } from '../materials.js';

// New York near-road facade kit: brownstones with stoops, cast-iron SoHo fronts,
// pre-war limestone towers with setbacks and water tanks, tenement fire escapes,
// Midtown curtain walls. Built on the shared Builder; distant buildings stay simple.

const SHADE = [0.16, 0.16, 0.17], DARK = [0.07, 0.07, 0.08], IRON = [0.2, 0.22, 0.23], WOOD = [0.42, 0.3, 0.2];
const CHUNK = 250, FAR = 250;
const SHOPS = 10, INTERIORS = 8;

function hex(h, k = 1) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255 * k, (n >> 8 & 255) / 255 * k, (n & 255) / 255 * k]; }
const mul = (c, k) => c.map(v => v * k);
function hash(...v) {
  let seed = 0x9e3779b9;
  for (const x of v) seed = Math.imul(seed ^ Math.round(x * 131), 0x85ebca6b) ^ seed >>> 13;
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function windowLight(random, fraction = 0.45) {
  if (random() > fraction) return [0, 0, 0];
  const power = 0.2 + random() * 0.4;
  return (random() < 0.7 ? [1, 0.78, 0.52] : [0.72, 0.84, 1]).map(c => c * power);
}
function normal(a, b, d) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  return l > 1e-9 ? n.map(x => x / l) : null;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// Planar quad with a geometric normal, flipped to face `toward` when given.
function quad(B, a, b, c, d, color, light, toward) {
  let n = normal(a, b, d); if (!n) return;
  if (toward && n[0] * toward[0] + n[1] * toward[1] + n[2] * toward[2] < 0) n = n.map(x => -x);
  B.quad(a, b, c, d, n, Math.max(dist(a, b), 0.01), Math.max(dist(b, c), 0.01), color, light);
}

// Facade-space helpers: u along the street, y up, w into the building (w<0 projects to the street).
function front(B, e, u0, u1, y0, y1, w, color, light) {
  if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
  B.quad(e.point(u0, y0, w), e.point(u1, y0, w), e.point(u1, y1, w), e.point(u0, y1, w), [e.n[0], 0, e.n[1]], u1 - u0, y1 - y0, color, light);
}
function slab(B, e, u0, u1, y0, y1, w0, w1, color, light, { bottom = true, top = true, sides = true } = {}) {
  if (u1 - u0 < 0.005 || y1 - y0 < 0.005 || w1 - w0 < 0.005) return;
  const p = e.point, n = [e.n[0], 0, e.n[1]], t = [-e.n[1], 0, e.n[0]];
  front(B, e, u0, u1, y0, y1, w0, color, light);
  if (top) B.quad(p(u0, y1, w0), p(u1, y1, w0), p(u1, y1, w1), p(u0, y1, w1), [0, 1, 0], u1 - u0, w1 - w0, mul(color, 1.05), light);
  if (bottom) B.quad(p(u0, y0, w0), p(u1, y0, w0), p(u1, y0, w1), p(u0, y0, w1), [0, -1, 0], u1 - u0, w1 - w0, mul(color, 0.55));
  if (sides) {
    B.quad(p(u0, y0, w1), p(u0, y0, w0), p(u0, y1, w0), p(u0, y1, w1), [-t[0], 0, -t[2]], w1 - w0, y1 - y0, mul(color, 0.8), light);
    B.quad(p(u1, y0, w0), p(u1, y0, w1), p(u1, y1, w1), p(u1, y1, w0), t, w1 - w0, y1 - y0, mul(color, 0.8), light);
  }
  void n;
}
// Punched opening: dark reveals (baked AO) and recessed glazing.
function opening(M, e, u0, u1, y0, y1, depth, glassColor, light, wallColor) {
  const p = e.point, t = [-e.n[1], 0, e.n[0]];
  M.wall.quad(p(u0, y0, 0), p(u0, y1, 0), p(u0, y1, depth), p(u0, y0, depth), t, y1 - y0, depth, SHADE);
  M.wall.quad(p(u1, y0, 0), p(u1, y1, 0), p(u1, y1, depth), p(u1, y0, depth), [-t[0], 0, -t[2]], y1 - y0, depth, SHADE);
  M.wall.quad(p(u0, y1, 0), p(u1, y1, 0), p(u1, y1, depth), p(u0, y1, depth), [0, -1, 0], u1 - u0, depth, DARK);
  M.wall.quad(p(u0, y0, 0), p(u1, y0, 0), p(u1, y0, depth), p(u0, y0, depth), [0, 1, 0], u1 - u0, depth, mul(wallColor, 0.75));
  front(M.glass, e, u0, u1, y0, y1, depth, glassColor, light);
}

// Wall with a regular grid of punched windows; returns nothing, writes piers/spandrels around openings.
function punchedFloor(M, e, y0, y1, bays, opts) {
  const { color, winW, sill, head, depth, random, lit = 0.45, sash = true, hood = 0, sillBox = true } = opts;
  const L = e.length, bw = L / bays, ys = y0 + sill, yh = y1 - head;
  front(M.wall, e, 0, L, y0, ys, 0, mul(color, 0.92));
  front(M.wall, e, 0, L, yh, y1, 0, color);
  for (let k = 0; k < bays; k++) {
    const c = (k + 0.5) * bw, u0 = c - winW / 2, u1 = c + winW / 2;
    front(M.wall, e, k * bw, u0, ys, yh, 0, color);
    front(M.wall, e, u1, (k + 1) * bw, ys, yh, 0, color);
    opening(M, e, u0, u1, ys, yh, depth, [0.85, 0.9, 0.95], windowLight(random, lit), color);
    if (sash) {
      slab(M.metal, e, u0, u1, (ys + yh) / 2 - 0.03, (ys + yh) / 2 + 0.03, depth - 0.06, depth, [0.62, 0.6, 0.55], undefined, { bottom: false, sides: false });
      if (winW > 1.1) front(M.metal, e, c - 0.03, c + 0.03, ys, yh, depth - 0.04, [0.6, 0.58, 0.53]);
    }
    if (sillBox) slab(M.wall, e, u0 - 0.08, u1 + 0.08, ys - 0.12, ys, -0.1, 0, mul(color, 1.12), undefined, { bottom: false });
    if (hood) slab(M.wall, e, u0 - 0.15, u1 + 0.15, yh, yh + hood, -0.14, 0, mul(color, 1.1));
  }
}
function cornice(M, e, y, h, proj, color, brackets = 0) {
  const L = e.length;
  slab(M.wall, e, -0.02, L + 0.02, y, y + h * 0.3, -proj * 0.45, 0, mul(color, 0.95), undefined, { sides: false, bottom: false });
  slab(M.wall, e, -0.02, L + 0.02, y + h * 0.65, y + h, -proj, 0, mul(color, 1.08), undefined, { sides: false });
  front(M.wall, e, -0.02, L + 0.02, y + h * 0.3, y + h * 0.65, -proj * 0.2, mul(color, 0.7));
  if (brackets) for (let u = 0.35; u < L - 0.2; u += brackets) slab(M.wall, e, u, u + 0.22, y + h * 0.3, y + h * 0.65, -proj * 0.85, -proj * 0.2, color, undefined, { top: false });
}
function parapet(M, e, y, h, color) {
  slab(M.wall, e, 0, e.length, y, y + h, 0, 0.3, color, undefined, { bottom: false, sides: false });
  const p = e.point;
  M.wall.quad(p(0, y, 0.3), p(e.length, y, 0.3), p(e.length, y + h, 0.3), p(0, y + h, 0.3), [-e.n[0], 0, -e.n[1]], e.length, h, mul(color, 0.6));
}
function prism(B, e, u, w, y0, y1, r, sides, color, light, lid = 0) {
  const ring = [];
  for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2; ring.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const at = (q, y) => e.point(u + q[0], y, w + q[1]);
  for (let k = 0; k < sides; k++) {
    const a = ring[k], b = ring[(k + 1) % sides], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const ml = Math.hypot(...m), toward = e.point(u + m[0], 0, w + m[1]), center = e.point(u, 0, w);
    const out = [toward[0] - center[0], 0, toward[2] - center[2]]; void ml;
    quad(B, at(a, y0), at(b, y0), at(b, y1), at(a, y1), mul(color, 0.85 + 0.15 * Math.sin(k)), light, out);
    if (lid) {
      const apex = e.point(u, y1 + lid, w);
      const n = normal(at(a, y1), at(b, y1), apex);
      if (n) B.triangle(at(a, y1), at(b, y1), apex, n[1] < 0 ? n.map(x => -x) : n, [[0, 0], [1, 0], [0.5, 1]], mul(color, 0.7), [0, 0, 0]);
    } else {
      const c = e.point(u, y1, w);
      B.triangle(at(a, y1), at(b, y1), c, [0, 1, 0], [[0, 0], [1, 0], [0.5, 1]], mul(color, 0.8), [0, 0, 0]);
    }
  }
}
function waterTank(M, e, u, w, y, scale = 1) {
  const r = 1.9 * scale;
  for (const du of [-1, 1]) for (const dw of [-1, 1]) slab(M.metal, e, u + du * r * 0.6 - 0.09, u + du * r * 0.6 + 0.09, y, y + 2.6, w + dw * r * 0.6 - 0.09, w + dw * r * 0.6 + 0.09, IRON, undefined, { bottom: false, top: false });
  slab(M.metal, e, u - r * 0.85, u + r * 0.85, y + 2.6, y + 2.85, w - r * 0.85, w + r * 0.85, IRON);
  prism(M.wood, e, u, w, y + 2.85, y + 2.85 + 4.3 * scale, r, 10, WOOD);
  for (const band of [0.25, 0.55, 0.85]) prism(M.metal, e, u, w, y + 2.85 + 4.3 * scale * band, y + 2.85 + 4.3 * scale * band + 0.07, r + 0.03, 10, IRON);
  prism(M.metal, e, u, w, y + 2.85 + 4.3 * scale, y + 2.95 + 4.3 * scale, r + 0.1, 10, [0.25, 0.25, 0.26], undefined, 1.2 * scale);
}
function acUnit(M, e, u, w, y, s = 1) {
  slab(M.metal, e, u - 0.9 * s, u + 0.9 * s, y, y + 1.1, w - 0.6 * s, w + 0.6 * s, [0.6, 0.62, 0.6], undefined, { bottom: false });
  prism(M.metal, e, u, w, y + 1.1, y + 1.18, 0.45 * s, 8, DARK);
}
function railing(M, e, u0, u1, y, w, h = 1.05, step = 1.6) {
  slab(M.metal, e, u0, u1, y + h - 0.06, y + h, w - 0.03, w + 0.03, IRON, undefined, { sides: false });
  slab(M.metal, e, u0, u1, y + h * 0.45 - 0.03, y + h * 0.45, w - 0.02, w + 0.02, IRON, undefined, { sides: false, bottom: false });
  for (let u = u0; u <= u1 + 0.01; u += step) slab(M.metal, e, u - 0.03, u + 0.03, y, y + h - 0.06, w - 0.03, w + 0.03, IRON, undefined, { top: false, bottom: false });
}
function fireEscape(M, e, u0, u1, y0, y1, fh) {
  const p = e.point;
  for (let y = y0; y < y1 - 1; y += fh) {
    slab(M.metal, e, u0, u1, y - 0.08, y, -1.25, 0, IRON);
    railing(M, e, u0, u1, y, -1.25, 0.95, (u1 - u0) / 4);
    slab(M.metal, e, u0, u0 + 0.04, y, y + 0.95, -1.25, -0.02, IRON, undefined, { top: false, bottom: false });
    slab(M.metal, e, u1 - 0.04, u1, y, y + 0.95, -1.25, -0.02, IRON, undefined, { top: false, bottom: false });
    if (y + fh < y1 - 1) {
      // Diagonal stair between landings.
      const a = u0 + 0.35, b = u1 - 0.9;
      quad(M.metal, p(a, y, -1.15), p(a, y, -0.5), p(b, y + fh, -0.5), p(b, y + fh, -1.15), [0.22, 0.23, 0.24], undefined, [0, 1, 0]);
      quad(M.metal, p(a, y + 0.9, -1.2), p(b, y + fh + 0.9, -1.2), p(b, y + fh + 0.96, -1.2), p(a, y + 0.96, -1.2), IRON, undefined, [e.n[0], 0, e.n[1]]);
    }
  }
  slab(M.metal, e, u1 - 0.75, u1 - 0.3, y0 - 3.2, y0 - 0.1, -1.05, -0.98, IRON, undefined, { top: false, bottom: false });
}

function shopAtlas(api) {
  const names = ['DELI & GROCERY', 'PIZZA', 'BODEGA', 'PHARMACY', 'DINER', 'BAGELS', 'LAUNDROMAT', 'WINE & SPIRITS', 'BANK', 'COFFEE'];
  const signBg = ['#1c3b2c', '#6c1f1a', '#20324c', '#d8d6cc', '#7d1d23', '#5a3a1f', '#244a68', '#331f2e', '#1f2a33', '#3a2418'];
  const signInk = ['#f6d58a', '#ffe9c4', '#ffd46b', '#c0242d', '#ffe6a8', '#f4d7a0', '#e9f4ff', '#e6c27a', '#e8e0c9', '#f0d6a6'];
  return api.makeCanvasTexture(1024, 1024, c => {
    for (let k = 0; k < INTERIORS; k++) {
      const x = k % 4 * 256, y = Math.floor(k / 4) * 256;
      const g = c.createLinearGradient(0, y, 0, y + 256); g.addColorStop(0, ['#f3e2b8', '#fff1cf', '#e6f0f2', '#f8dca8'][k % 4]); g.addColorStop(1, '#6b5640');
      c.fillStyle = g; c.fillRect(x, y, 256, 256);
      c.fillStyle = 'rgba(255,255,240,.9)'; for (let l = 0; l < 3; l++) c.fillRect(x + 20 + l * 80, y + 8, 50, 6);
      for (let row = 0; row < 4; row++) for (let col = 0; col < 12; col++) {
        c.fillStyle = ['#c84a32', '#e8c45a', '#3d7bb0', '#5c9a58', '#f2efe4', '#8a3f6a'][(row * 5 + col * 3 + k) % 6];
        c.fillRect(x + 10 + col * 20, y + 40 + row * 34, 14, 22 - (col + row) % 3 * 4);
      }
      c.fillStyle = '#3a2c22'; c.fillRect(x, y + 186, 256, 70);
      c.fillStyle = '#b7a07a'; c.fillRect(x + 12, y + 178, 232, 10);
      c.fillStyle = 'rgba(40,30,25,.8)'; c.beginPath(); c.arc(x + 70 + k * 13, y + 170, 18, 0, Math.PI * 2); c.fill(); c.fillRect(x + 56 + k * 13, y + 186, 28, 60);
    }
    for (let k = 0; k < SHOPS; k++) {
      const x = k % 2 * 512, y = 512 + Math.floor(k / 2) * 102;
      c.fillStyle = '#111'; c.fillRect(x, y, 512, 102);
      c.fillStyle = signBg[k]; c.fillRect(x + 4, y + 6, 504, 90);
      c.fillStyle = signInk[k]; c.font = 'bold 52px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(names[k], x + 256, y + 53, 480);
    }
  });
}
function interiorUV(k) { const x = k % 4 / 4, y = Math.floor(k / 4) / 4; return [x + 0.003, 1 - y - 0.25 + 0.003, x + 0.247, 1 - y - 0.003]; }
function signUV(k) { const x = k % 2 / 2, y = 512 / 1024 + Math.floor(k / 2) * 102 / 1024; return [x + 0.004, 1 - y - 0.0996 + 0.004, x + 0.496, 1 - y - 0.004]; }
function tile(B, e, u0, u1, y0, y1, w, uv) {
  B.tile(e.point(u0, y0, w), e.point(u1, y0, w), e.point(u1, y1, w), e.point(u0, y1, w), [e.n[0], 0, e.n[1]], uv);
}

export function createNewYorkDetail(api) {
  const params = new URLSearchParams(location.search), low = params.has('lowres') || params.get('q') === 'low';
  const T = api.THREE || THREE;
  const surf = materials(m => api.fogMaterial(m), low);
  const shopMat = api.fogMaterial(new T.MeshBasicMaterial({ map: shopAtlas(api), color: new T.Color(1.25, 1.12, 0.95), vertexColors: true }));
  const woodMat = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, emissive: 0x2a1c10, emissiveIntensity: 0.5 }));
  const mats = { stone: surf[0], brick: surf[1], metal: surf[2], conc: surf[3], glass: surf[4], far: surf[5], shop: shopMat, wood: woodMat };
  const stats = { segments: 0, chunks: 0, triangles: 0, droppedTriangles: 0 };
  const segments = [], chunks = new Map(), tr = api.track;

  function chunkFor(s) {
    const bin = Math.floor(s / CHUNK);
    let chunk = chunks.get(bin);
    if (!chunk) {
      const origin = tr.sample((bin + 0.5) * CHUNK).clone(); origin.y = 0;
      const near = {}; for (const k of ['stone', 'brick', 'metal', 'conc', 'glass', 'shop', 'wood']) near[k] = new Builder(stats);
      chunk = { bin, origin, near, far: { far: new Builder(stats) } };
      chunks.set(bin, chunk);
    }
    return chunk;
  }

  function frame(seg) {
    const { s, next, side } = seg, ms = (s + next) / 2;
    const A = tr.sample(s, side * 21), B = tr.sample(next, side * 21), mid = tr.sample(ms, side * 21);
    const rot = Math.atan2(B.x - A.x, B.z - A.z), c = Math.cos(rot), sn = Math.sin(rot);
    const local = v => { const dx = v.x - mid.x, dz = v.z - mid.z; return [c * dx - sn * dz, sn * dx + c * dz]; };
    const street = local(tr.sample(ms, 0));
    const edgeAt = (o, s0 = s, s1 = next) => {
      const a = local(tr.sample(s0, side * o)), b = local(tr.sample(s1, side * o));
      const e = edge(a, b);
      return e.n[0] * street[0] + e.n[1] * street[1] > 0 ? e : edge(b, a);
    };
    const toWorld = q => [mid.x + c * q[0] + sn * q[2], mid.z - sn * q[0] + c * q[2]];
    return { building: { x: mid.x, z: mid.z, rot }, base: Math.min(A.y, B.y, mid.y), edgeAt, local, toWorld };
  }

  function tiersFor(seg) {
    const { district: d, height: h, variant: v, block, side } = seg;
    if (h < 8 || seg.screens) return [];
    const r = hash(block, side, 17);
    if (d === 0 && h >= 58) {
      const steps = 1 + (v % 2), out = []; let y = h;
      for (let k = 0; k < steps; k++) { const th = 8 + r() * 10; out.push({ inset: 3.5 * (k + 1), y0: y, y1: y + th, chamfer: 2.2 }); y += th; }
      return out;
    }
    if (d === 1 && h >= 33) {
      const out = [], steps = 2 + (v % 2); let y = h;
      for (let k = 0; k < steps; k++) { const th = 3.4 * (2 - (k > 1 ? 1 : 0)); out.push({ inset: 2.4 * (k + 1), y0: y, y1: y + th, chamfer: 0 }); y += th; }
      return out;
    }
    return [];
  }

  function styleColor(seg) {
    return hex(seg.color, 1.25).map(x => Math.min(1, x));
  }

  function groundFloor(M, e, seg, base, random, fr) {
    const L = e.length, top = base + 4.3, d = seg.district, color = styleColor(seg);
    const stone = d === 0 ? [0.55, 0.55, 0.56] : d === 2 ? mul(color, 0.9) : d === 1 ? [0.78, 0.74, 0.66] : mul(color, 0.85);
    const W = { wall: M.stone, glass: M.glass };
    const pier = d === 2 ? 0.45 : 0.6;
    const shop = seg.variant % 10, interior = (seg.variant + seg.i) % INTERIORS;
    slab(M.conc, e, -0.01, L + 0.01, base - 0.4, base + 0.35, -0.05, 0, [0.42, 0.42, 0.42], undefined, { bottom: false, sides: false });
    // piers
    for (const [u0, u1] of [[0, pier], [L - pier, L]]) slab(M.stone, e, u0, u1, base + 0.35, top - 0.9, -0.12, 0, stone, undefined, { bottom: false, top: false });
    const u0 = pier, u1 = L - pier, depth = 0.55, door = random() < 0.5 ? u0 + 0.2 : u1 - 1.4;
    // shop recess: interior back wall, kick plate, glazing frame
    W.wall.quad(e.point(u0, base + 0.35, 0), e.point(u0, top - 1.1, 0), e.point(u0, top - 1.1, depth + 0.6), e.point(u0, base + 0.35, depth + 0.6), [-e.n[1], 0, e.n[0]], 1, 1, SHADE);
    W.wall.quad(e.point(u1, base + 0.35, 0), e.point(u1, top - 1.1, 0), e.point(u1, top - 1.1, depth + 0.6), e.point(u1, base + 0.35, depth + 0.6), [e.n[1], 0, -e.n[0]], 1, 1, SHADE);
    W.wall.quad(e.point(u0, top - 1.1, 0), e.point(u1, top - 1.1, 0), e.point(u1, top - 1.1, depth + 0.6), e.point(u0, top - 1.1, depth + 0.6), [0, -1, 0], 1, 1, [0.9, 0.75, 0.5]);
    tile(M.shop, e, u0, u1, base + 0.35, top - 1.1, depth + 0.6, interiorUV(interior));
    slab(M.metal, e, u0, u1, base + 0.35, base + 0.85, depth - 0.05, depth + 0.6, [0.32, 0.27, 0.22], undefined, { bottom: false, sides: false });
    const mullions = Math.max(2, Math.round((u1 - u0) / 1.6));
    for (let k = 0; k <= mullions; k++) {
      const u = u0 + (u1 - u0) * k / mullions;
      slab(M.metal, e, u - 0.04, u + 0.04, base + 0.85, top - 1.1, depth - 0.08, depth, [0.12, 0.12, 0.12], undefined, { bottom: false, top: false });
    }
    slab(M.metal, e, u0, u1, top - 1.55, top - 1.48, depth - 0.08, depth, [0.12, 0.12, 0.12], undefined, { bottom: false, sides: false });
    front(M.stone, e, door - 0.02, door + 1.22, base + 0.36, top - 1.55, depth - 0.07, [0.15, 0.13, 0.12]);
    // sign fascia (lit, keeps the existing shop names) and cornice
    front(M.stone, e, 0, L, top - 1.1, top - 0.95, -0.02, mul(stone, 0.8));
    tile(M.shop, e, u0 - 0.1, u1 + 0.1, top - 0.95, top - 0.15, -0.1, signUV(shop));
    slab(M.metal, e, u0 - 0.15, u1 + 0.15, top - 1.0, top - 0.1, -0.08, 0, [0.12, 0.12, 0.13], undefined, { bottom: true, top: false, front: false });
    slab(M.stone, e, -0.01, L + 0.01, top - 0.15, top, -0.4, seg.setback + 0.02, mul(stone, 1.05), undefined, { sides: false });
    // awning
    if (seg.variant % 4 !== 3) {
      const tip = fr.toWorld(e.point(L / 2, top - 1.4, -1.6));
      if (api.clearOfTrack(tip[0], tip[1], 1.2)) {
        const ac = seg.awning, a0 = u0 + 0.2, a1 = u1 - 0.2, p = e.point, yT = top - 1.15, yB = top - 1.75;
        quad(M.conc, p(a0, yT, 0), p(a1, yT, 0), p(a1, yB, -1.5), p(a0, yB, -1.5), ac, mul(ac, 0.25), [0, 1, 0]);
        quad(M.conc, p(a0, yT - 0.02, 0), p(a1, yT - 0.02, 0), p(a1, yB - 0.02, -1.5), p(a0, yB - 0.02, -1.5), mul(ac, 0.6), mul(ac, 0.35), [0, -1, 0]);
        front(M.conc, e, a0, a1, yB - 0.3, yB, -1.5, mul(ac, 0.9), mul(ac, 0.2));
        for (const u of [a0, a1]) {
          const n = [u === a0 ? e.n[1] : -e.n[1], 0, u === a0 ? -e.n[0] : e.n[0]];
          const tri = [p(u, yT, 0), p(u, yB, -1.5), p(u, yB - 0.3, -1.5)];
          const nn = normal(tri[0], tri[1], tri[2]);
          if (nn) M.conc.triangle(...tri, nn[0] * n[0] + nn[2] * n[2] < 0 ? nn.map(x => -x) : nn, [[0, 0], [1, 0], [1, 1]], mul(ac, 0.8), [0, 0, 0]);
        }
      }
    }
  }

  function brownstoneGround(M, e, seg, base, random, fr) {
    const L = e.length, color = styleColor(seg), top = base + 4.3, W = { wall: M.stone, glass: M.glass };
    const stoopU = seg.i % 2 ? L - 2.3 : 0.5, stoopW = 1.8, parlor = base + 1.7;
    slab(M.stone, e, -0.01, L + 0.01, base - 0.4, base + 0.25, -0.06, 0, mul(color, 0.7), undefined, { bottom: false, sides: false });
    // rusticated base with garden windows
    front(M.stone, e, 0, L, base + 0.25, parlor, 0, mul(color, 0.82));
    for (let y = base + 0.55; y < parlor; y += 0.42) front(M.stone, e, 0, L, y, y + 0.035, -0.01, mul(color, 0.5));
    const gw = stoopU < 1 ? [stoopU + stoopW + 0.8, L - 0.6] : [0.6, stoopU - 0.8];
    if (gw[1] - gw[0] > 1.4) {
      const g0 = gw[0] + (gw[1] - gw[0]) / 2 - 0.65;
      opening(W, e, g0, g0 + 1.3, base + 0.55, parlor - 0.25, 0.3, [0.85, 0.9, 0.95], windowLight(random, 0.5), color);
      for (let u = g0 + 0.15; u < g0 + 1.3; u += 0.25) slab(M.metal, e, u, u + 0.03, base + 0.55, parlor - 0.25, -0.05, 0, IRON, undefined, { top: false, bottom: false });
    }
    // parlor floor: door + tall windows with hoods
    const bays = Math.max(1, Math.round((L - stoopW - 1.5) / 2.1));
    front(M.stone, e, 0, L, parlor, parlor + 0.3, 0, color);
    front(M.stone, e, 0, L, top - 0.35, top, 0, color);
    const doorU = stoopU + 0.2, segs = [[0, stoopU], [stoopU + stoopW, L]];
    front(M.stone, e, stoopU, doorU, parlor + 0.3, top - 0.35, 0, color);
    front(M.stone, e, doorU + 1.4, stoopU + stoopW, parlor + 0.3, top - 0.35, 0, color);
    opening({ wall: M.stone, glass: M.wood }, e, doorU, doorU + 1.4, parlor + 0.3, top - 0.35, 0.4, [0.55, 0.38, 0.25], [0.04, 0.025, 0.01], color);
    front(M.glass, e, doorU + 0.15, doorU + 1.25, top - 0.85, top - 0.5, 0.39, [1, 1, 1], [0.6, 0.45, 0.25]);
    slab(M.stone, e, doorU - 0.25, doorU + 1.65, top - 0.35, top - 0.1, -0.3, 0, mul(color, 1.15));
    for (const [a, b] of segs) {
      if (b - a < 1.6) { front(M.stone, e, a, b, parlor + 0.3, top - 0.35, 0, color); continue; }
      const n = Math.max(1, Math.min(bays, Math.round((b - a) / 2.2))), bw = (b - a) / n;
      for (let k = 0; k < n; k++) {
        const c = a + (k + 0.5) * bw, w0 = c - 0.55, w1 = c + 0.55;
        front(M.stone, e, a + k * bw, w0, parlor + 0.3, top - 0.35, 0, color);
        front(M.stone, e, w1, a + (k + 1) * bw, parlor + 0.3, top - 0.35, 0, color);
        opening(W, e, w0, w1, parlor + 0.3, top - 0.35, 0.3, [0.85, 0.9, 0.95], windowLight(random, 0.6), color);
        slab(M.stone, e, w0 - 0.15, w1 + 0.15, top - 0.35, top - 0.15, -0.16, 0, mul(color, 1.15));
      }
    }
    // stoop: steps, cheek walls and iron rails
    const tip = fr.toWorld(e.point(stoopU + stoopW / 2, base, -3));
    if (api.clearOfTrack(tip[0], tip[1], 1)) {
      const steps = 7, run = 0.36, rise = (parlor - base) / steps;
      for (let k = 0; k < steps; k++) slab(M.stone, e, stoopU, stoopU + stoopW, base, parlor - k * rise, -(k + 1) * run, -k * run, mul(color, 0.95 - k * 0.02), undefined, { bottom: false, sides: false });
      const p = e.point, depth = steps * run;
      for (const u of [stoopU - 0.2, stoopU + stoopW]) {
        const t = [-e.n[1], 0, e.n[0]];
        for (const [uu, n] of [[u, [-t[0], 0, -t[2]]], [u + 0.2, t]]) quad(M.stone, p(uu, base, -depth - 0.2), p(uu, base, 0), p(uu, parlor + 0.6, 0), p(uu, base + 0.9, -depth - 0.2), mul(color, 0.85), undefined, n);
        quad(M.stone, p(u, base + 0.9, -depth - 0.2), p(u + 0.2, base + 0.9, -depth - 0.2), p(u + 0.2, parlor + 0.6, 0), p(u, parlor + 0.6, 0), mul(color, 1.05), undefined, [0, 1, 0]);
        quad(M.metal, p(u + 0.08, base + 1.75, -depth - 0.1), p(u + 0.12, base + 1.75, -depth - 0.1), p(u + 0.12, parlor + 1.5, 0), p(u + 0.08, parlor + 1.5, 0), IRON, undefined, [0, 1, 0]);
        slab(M.metal, e, u + 0.07, u + 0.13, base + 0.9, base + 1.8, -depth - 0.16, -depth - 0.1, IRON, undefined, { bottom: false });
      }
      // areaway railing
      const r0 = stoopU < 1 ? stoopU + stoopW + 0.25 : 0.2, r1 = stoopU < 1 ? L - 0.2 : stoopU - 0.45;
      if (r1 - r0 > 1) railing(M, e, r0, r1, base, -1.4, 0.95, 0.5);
    }
    slab(M.stone, e, -0.01, L + 0.01, top - 0.12, top, -0.25, seg.setback + 0.02, mul(color, 1.05), undefined, { sides: false });
  }

  function upper(M, e, seg, y0, y1, random) {
    const d = seg.district, color = styleColor(seg), L = e.length, v = seg.variant;
    if (y1 - y0 < 1) return;
    if (d === 0) {
      // Midtown: curtain wall or stone grid tower.
      const fh = 3.6, glassC = [0.75, 0.85, 0.95];
      if (v % 3 !== 1) {
        front(M.glass, e, 0, L, y0, y1, 0.2, glassC, [-1, 0.32 + random() * 0.2, 0]);
        for (let y = y0 + fh; y < y1 - 0.2; y += fh) slab(M.metal, e, 0, L, y - 0.45, y, 0.05, 0.2, [0.25, 0.3, 0.34], undefined, { sides: false });
        for (let u = 0; u <= L + 0.01; u += L / Math.max(1, Math.round(L / 1.5))) slab(M.metal, e, u - 0.05, u + 0.05, y0, y1, -0.1, 0.2, [0.42, 0.47, 0.5], undefined, { bottom: false, top: false });
      } else {
        const bays = Math.max(2, Math.round(L / 2.8));
        for (let y = y0; y < y1 - 0.5; y += fh) punchedFloor({ wall: M.stone, glass: M.glass, metal: M.metal }, e, y, Math.min(y + fh, y1), bays, { color: [0.72, 0.7, 0.66], winW: L / bays - 0.7, sill: 0.7, head: 0.45, depth: 0.45, random, lit: 0.55, sillBox: false });
        for (let u = 0; u <= L + 0.01; u += L / bays) slab(M.stone, e, u - 0.18, u + 0.18, y0, y1, -0.2, 0, [0.76, 0.74, 0.7], undefined, { bottom: false, top: false });
      }
      return;
    }
    if (d === 2) {
      // SoHo cast-iron: tall floors, columns, entablatures, big sash windows.
      const fh = 4.2, bays = Math.max(2, Math.round(L / 2.7)), bw = L / bays;
      for (let y = y0; y < y1 - 0.6; y += fh) {
        const top = Math.min(y + fh, y1);
        punchedFloor({ wall: M.stone, glass: M.glass, metal: M.metal }, e, y, top, bays, { color, winW: bw - 0.75, sill: 0.55, head: 0.75, depth: 0.4, random, lit: 0.5, sillBox: false });
        slab(M.stone, e, -0.01, L + 0.01, top - 0.55, top - 0.3, -0.32, 0, mul(color, 1.1), undefined, { sides: false });
        for (let k = 0; k <= bays; k++) {
          const u = Math.min(L - 0.2, Math.max(0.2, k * bw));
          slab(M.stone, e, u - 0.17, u + 0.17, y + 0.2, top - 0.75, -0.22, 0, mul(color, 1.05), undefined, { bottom: false, top: false });
          slab(M.stone, e, u - 0.26, u + 0.26, top - 0.75, top - 0.55, -0.3, 0, mul(color, 1.15), undefined, { bottom: false });
          slab(M.stone, e, u - 0.24, u + 0.24, y, y + 0.2, -0.28, 0, mul(color, 0.95), undefined, { bottom: false });
        }
      }
      if (seg.i % 4 === 1) fireEscape(M, e, L * 0.25, L * 0.25 + 4.2, y0 + fh * 0.9, y1, fh);
      return;
    }
    const fh = d === 1 ? 3.4 : 3.2, bays = Math.max(2, Math.round(L / (d === 1 ? 2.1 : 2.6)));
    const wallB = d === 1 ? M.stone : M.brick;
    const W = { wall: wallB, glass: M.glass, metal: M.metal };
    for (let y = y0; y < y1 - 0.6; y += fh) {
      const top = Math.min(y + fh, y1);
      punchedFloor(W, e, y, top, bays, { color, winW: d === 1 ? 1.0 : 1.15, sill: 0.85, head: 0.55, depth: d === 1 ? 0.35 : 0.3, random, lit: 0.42, hood: d === 4 ? 0.22 : d === 3 ? 0.14 : 0 });
      if (d === 1 && Math.round((y - y0) / fh) % 3 === 0) slab(wallB, e, -0.01, L + 0.01, y - 0.06, y + 0.16, -0.12, 0, mul(color, 1.1), undefined, { sides: false });
      if (d === 1 && y - y0 < fh) for (let yy = y + 0.3; yy < top; yy += 0.55) front(wallB, e, 0, L, yy, yy + 0.04, -0.01, mul(color, 0.6));
    }
    if (d === 3 && seg.i % 3 === 0) fireEscape(M, e, L / 2 - 2.4, L / 2 + 2.4, y0 + 3.0, y1, fh);
    if (d === 1 && v % 2) for (const u of [0.15, L - 0.45]) slab(wallB, e, u, u + 0.3, y0, y1, -0.08, 0, mul(color, 1.08), undefined, { bottom: false, top: false });
  }

  function roof(M, e, seg, y, depth, random, tierTop) {
    const d = seg.district, color = styleColor(seg), L = e.length, r = hash(seg.i, seg.side, 5);
    if (d === 0) {
      parapet({ wall: M.metal }, e, y, 1.0, [0.35, 0.38, 0.4]);
      if (tierTop) {
        if (seg.i % 2 === 0) slab(M.conc, e, 1.2, Math.min(L - 0.5, 7), y, y + 4, 3, Math.min(depth - 3, 10), [0.5, 0.5, 0.5], [0.02, 0.02, 0.02]);
        if (seg.i % 4 === 0) {
          slab(M.metal, e, 3.4, 3.7, y + 4, y + 18, 6, 6.3, [0.75, 0.75, 0.75], undefined, { bottom: false });
          slab(M.metal, e, 3.2, 3.9, y + 18, y + 18.6, 5.8, 6.5, [1, 0.3, 0.3], [2.5, 0.2, 0.2]);
        }
      }
      if (seg.i % 3 === 1) for (let k = 0; k < 2; k++) acUnit(M, e, 1.8 + k * 2.4, depth * 0.6, y);
      return;
    }
    const brackets = d === 1 ? 0 : d === 2 ? 0.9 : 0.75;
    cornice({ wall: d === 3 || d === 4 ? M.metal : M.stone }, e, y - 1.05, 1.05, d === 1 ? 0.55 : 0.7, d === 3 || d === 4 ? mul(color, 0.8) : mul(color, 1.1), brackets);
    if (d === 4 && seg.variant % 3 === 0 && !tierTop) {
      // mansard with dormers
      const p = e.point, h = 2.3;
      quad(M.conc, p(0, y, 0), p(L, y, 0), p(L, y + h, 1.3), p(0, y + h, 1.3), [0.27, 0.27, 0.3], undefined, [e.n[0], 0.5, e.n[1]]);
      for (const u of [L * 0.3, L * 0.7]) {
        slab(M.stone, e, u - 0.6, u + 0.6, y + 0.3, y + 1.8, 0.1, 0.9, mul(color, 1.1), undefined, { bottom: false });
        front(M.glass, e, u - 0.4, u + 0.4, y + 0.45, y + 1.5, 0.08, [0.85, 0.9, 0.95], windowLight(r, 0.5));
      }
      return;
    }
    parapet({ wall: d === 1 ? M.stone : M.brick }, e, y, 0.8, mul(color, 0.9));
    if (!tierTop) {
      if (d === 1 || (seg.i + seg.block) % 4 === 0) waterTank(M, e, L * (0.3 + r() * 0.4), Math.min(depth - 3, 6 + r() * 6), y, d === 1 ? 1.15 : 1);
      if (r() < 0.6) slab(M.brick, e, L * 0.6, L * 0.6 + 2.6, y, y + 2.6, depth * 0.5, depth * 0.5 + 3, mul(color, 0.85), undefined, { bottom: false });
      if (r() < 0.5) acUnit(M, e, L * 0.25, 3, y);
      if (r() < 0.4) slab(M.metal, e, L * 0.85, L * 0.85 + 0.12, y, y + 5, 4, 4.12, [0.6, 0.6, 0.6], undefined, { bottom: false });
      if (d === 3 || d === 2) for (let u = 0.6; u < L - 0.4; u += 2.8) slab(M.brick, e, u, u + 0.6, y + 0.8, y + 2.0, depth - 2, depth - 1.4, mul(color, 0.8), undefined, { bottom: false });
    } else if (d === 1) {
      // pre-war crown: hipped pyramid top
      const p = e.point, apex = p(L / 2, y + 4.5, depth / 2);
      for (const [a, b] of [[p(0, y + 0.8, 0.3), p(L, y + 0.8, 0.3)], [p(L, y + 0.8, depth), p(0, y + 0.8, depth)]]) {
        const n = normal(a, b, apex); if (n) M.metal.triangle(a, b, apex, n[1] < 0 ? n.map(x => -x) : n, [[0, 0], [1, 0], [0.5, 1]], [0.35, 0.42, 0.38], [0.02, 0.03, 0.025]);
      }
      if (seg.i % 2) waterTank(M, e, L / 2, depth / 2, y + 0.8, 0.9);
    }
  }

  function tierBox(M, F, fr, seg, tier, baseO, random, k, tiers) {
    const e = fr.edgeAt(baseO + tier.inset), L = e.length, depthBack = 45 - 2 - (baseO + tier.inset);
    const top = tier.y1 + fr.base, bottom = tier.y0 + fr.base;
    upper(M, e, seg, bottom, top - (seg.district === 0 ? 0 : 1.05), random);
    if (seg.district !== 0) front(seg.district === 1 ? M.stone : M.brick, e, 0, L, top - 1.05, top, 0, styleColor(seg));
    roof(M, e, seg, top, depthBack, random, k === tiers.length - 1);
    // roof cap between this tier's front and back.
    const p = e.point, cap = seg.district === 0 ? [0.3, 0.32, 0.34] : mul(styleColor(seg), 0.6);
    M.conc.quad(p(0, top, 0), p(L, top, 0), p(L, top, depthBack), p(0, top, depthBack), [0, 1, 0], L, depthBack, cap);
    front(M.conc, edge(e.point(L, 0, depthBack).filter((_, j) => j !== 1), e.point(0, 0, depthBack).filter((_, j) => j !== 1)), 0, L, bottom, top, 0, mul(styleColor(seg), 0.55));
    // exposed tier ends where the neighbouring segment is lower
    const t = [-e.n[1], 0, e.n[0]];
    for (const [end, u, n] of [[seg.prevTier, 0, [-t[0], 0, -t[2]]], [seg.nextTier, L, t]]) {
      const neighbour = end?.[k];
      if (neighbour && Math.abs(neighbour.y1 - tier.y1) < 0.01) continue;
      const y0 = neighbour ? neighbour.y1 + fr.base : bottom;
      const se = { n: [n[0], n[2]], length: depthBack, point: (w, y, ins) => p(u - ins * 0, y, w) };
      quad(seg.district === 0 ? M.glass : seg.district === 1 ? M.stone : M.brick, p(u, y0, 0), p(u, y0, depthBack), p(u, top, depthBack), p(u, top, 0), seg.district === 0 ? [0.7, 0.8, 0.9] : styleColor(seg), seg.district === 0 ? [-1, 0.35, 0] : undefined, n);
      void se;
    }
    // far LOD
    front(F.far, e, 0, L, bottom, top, 0, seg.district === 0 ? [0.55, 0.65, 0.75] : styleColor(seg));
    F.far.quad(p(0, top, 0), p(L, top, 0), p(L, top, depthBack), p(0, top, depthBack), [0, 1, 0], L, depthBack, cap, [-3, 0, 0]);
  }

  function build(seg) {
    const fr = frame(seg), chunk = chunkFor((seg.s + seg.next) / 2), M = chunk.near, F = chunk.far;
    for (const B of [...Object.values(M), ...Object.values(F)]) B.place(fr.building, chunk.origin);
    const random = hash(seg.i, seg.side, seg.variant), base = fr.base;
    const eG = fr.edgeAt(21), upO = 21 + seg.setback, eU = fr.edgeAt(upO), H = base + seg.height;
    const residential = seg.district === 4 && seg.variant % 5 < 3 && seg.height > 8;
    if (residential) brownstoneGround(M, eG, seg, base, random, fr);
    else groundFloor(M, eG, seg, base, random, fr);
    front(F.far, eG, 0, eG.length, base - 0.4, base + 4.3, 0, [0.9, 0.75, 0.55], [0.35, 0.25, 0.14]);
    if (seg.height < 8) { parapet({ wall: M.stone }, eG, base + 4.3, 0.7, [0.55, 0.52, 0.48]); stats.segments++; return; }
    const masonryTop = seg.district === 0 ? H : H - 1.05;
    upper(M, eU, seg, base + 4.3, masonryTop, random);
    if (seg.district !== 0) front(seg.district === 1 ? M.stone : seg.district === 2 ? M.stone : M.brick, eU, 0, eU.length, H - 1.05, H, 0, styleColor(seg));
    const tiers = seg.tiers;
    roof(M, eU, seg, H, 45 - upO - 1, random, tiers.length > 0);
    front(F.far, eU, 0, eU.length, base + 4.3, H, 0, seg.district === 0 ? [0.55, 0.65, 0.75] : styleColor(seg));
    // setback ledge in front of the tiers is the old roof plane; tiers sit on top.
    let o = upO;
    tiers.forEach((tier, k) => tierBox(M, F, fr, seg, tier, upO, random, k, tiers));
    void o;
    stats.segments++;
  }

  return {
    stats,
    segment(seg) { segments.push(seg); },
    finish() {
      for (const seg of segments) seg.tiers = tiersFor(seg);
      const bySide = new Map();
      for (const seg of segments) bySide.set(`${seg.side}:${seg.i}`, seg);
      for (const seg of segments) {
        seg.prevTier = bySide.get(`${seg.side}:${seg.i - 1}`)?.tiers;
        seg.nextTier = bySide.get(`${seg.side}:${seg.i + 1}`)?.tiers;
      }
      for (const seg of segments) build(seg);
      for (const chunk of chunks.values()) {
        const lod = new T.LOD(); lod.name = `ny-detail-${chunk.bin}`; lod.position.copy(chunk.origin);
        [chunk.near, chunk.far].forEach((builders, level) => {
          const group = new T.Group();
          for (const [key, builder] of Object.entries(builders)) { const mesh = builder.finish(mats[key], `ny-detail-${chunk.bin}-${level}-${key}`); if (mesh) group.add(mesh); }
          lod.addLevel(group, level ? FAR : 0, 0.08);
        });
        api.scene.add(lod); stats.chunks++;
      }
      api.scene.userData.newyorkDetail = stats;
      return stats;
    },
  };
}
