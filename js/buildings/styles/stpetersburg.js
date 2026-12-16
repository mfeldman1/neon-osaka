// ST PETERSBURG — high-detail near-road facades for the Imperial row houses.
// Baroque / Neoclassical palace fronts in pastel stucco: white pilasters and
// columns, regular window rhythm, uniform cornice line, pitched sheet-metal
// roofs with snow railings and chimneys. Reuses the shared Builder geometry and
// surface materials from js/buildings/ without modifying them.
import * as THREE from 'three';
import { Builder, edge, panel } from '../geometry.js';
import { materials } from '../materials.js';

const M = { stucco: 0, tile: 1, metal: 2, stone: 3, glass: 4, distant: 5, shop: 6 };
const CHUNK = 160, FAR = 240;
const lin = hex => new THREE.Color(hex).toArray();
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const NONE = [0, 0, 0];
const WHITE = mul(lin(0xe9e4d8), 1.12), SHADE = [0.16, 0.15, 0.14];
const IRON = [0.045, 0.05, 0.055], GLASS = [0.55, 0.6, 0.66];
const ROOFS = [mul(lin(0x56635a), 1.25), mul(lin(0x4d5a55), 1.25), mul(lin(0x5e675e), 1.2), mul(lin(0x7a3f30), 1.1)];

function random(seed) {
  let s = (Math.imul(seed + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Box attached to an edge: front at inset i0 (negative = proud of the wall), back at i1.
function slab(B, e, u0, u1, y0, y1, i0, i1, color, o = {}, light = NONE) {
  if (u1 - u0 <= 0.005 || y1 - y0 <= 0.005 || i1 - i0 <= 0.005) return;
  const n = [e.n[0], 0, e.n[1]], t = [-e.n[1], 0, e.n[0]], P = (u, y, i) => e.point(u, y, i);
  if (o.front !== false) panel(B, e, u0, u1, y0, y1, i0, color, light);
  if (o.top !== false) B.quad(P(u0, y1, i0), P(u1, y1, i0), P(u1, y1, i1), P(u0, y1, i1), [0, 1, 0], u1 - u0, i1 - i0, color, light);
  if (o.bottom !== false) B.quad(P(u0, y0, i1), P(u1, y0, i1), P(u1, y0, i0), P(u0, y0, i0), [0, -1, 0], u1 - u0, i1 - i0, mul(color, 0.55), light);
  if (o.ends !== false) {
    B.quad(P(u0, y0, i1), P(u0, y0, i0), P(u0, y1, i0), P(u0, y1, i1), [-t[0], 0, -t[2]], i1 - i0, y1 - y0, mul(color, 0.78), light);
    B.quad(P(u1, y0, i0), P(u1, y0, i1), P(u1, y1, i1), P(u1, y1, i0), t, i1 - i0, y1 - y0, mul(color, 0.78), light);
  }
  return n;
}

// Inner faces of a rectangular opening recessed `depth` behind inset `o`.
function reveals(B, e, u0, u1, y0, y1, o, depth, color, light = NONE) {
  const t = [-e.n[1], 0, e.n[0]], P = (u, y, i) => e.point(u, y, i), a = o, b = o + depth;
  B.quad(P(u0, y0, a), P(u0, y0, b), P(u0, y1, b), P(u0, y1, a), t, depth, y1 - y0, mul(color, 0.62), light);
  B.quad(P(u1, y0, b), P(u1, y0, a), P(u1, y1, a), P(u1, y1, b), [-t[0], 0, -t[2]], depth, y1 - y0, mul(color, 0.62), light);
  B.quad(P(u0, y1, a), P(u1, y1, a), P(u1, y1, b), P(u0, y1, b), [0, -1, 0], u1 - u0, depth, mul(color, 0.4), light);
  B.quad(P(u0, y0, b), P(u1, y0, b), P(u1, y0, a), P(u0, y0, a), [0, 1, 0], u1 - u0, depth, mul(color, 0.85), light);
}

// Wall band between y0 and y1 with rectangular holes [{u0,u1}].
function band(B, e, holes, y0, y1, o, color, rustic = 0) {
  if (y1 - y0 <= 0.005) return;
  let u = 0;
  const piece = (a, b) => {
    if (b - a <= 0.005) return;
    if (!rustic) { panel(B, e, a, b, y0, y1, o, color); return; }
    const P = (uu, y, i) => e.point(uu, y, i);
    for (let y = y0; y < y1 - 0.01; y += rustic) {
      const top = Math.min(y1, y + rustic), joint = Math.min(top, y + 0.07);
      panel(B, e, a, b, y, joint, o + 0.05, mul(color, 0.55));
      if (top - joint > 0.01) {
        panel(B, e, a, b, joint, top, o, color);
        B.quad(P(a, joint, o + 0.05), P(b, joint, o + 0.05), P(b, joint, o), P(a, joint, o), [0, -1, 0], b - a, 0.05, mul(color, 0.4));
        if (y > y0 + 0.01) B.quad(P(a, y, o), P(b, y, o), P(b, y, o + 0.05), P(a, y, o + 0.05), [0, 1, 0], b - a, 0.05, mul(color, 0.7));
      }
    }
  };
  for (const h of holes) { piece(u, h.u0); u = h.u1; }
  piece(u, e.length);
}

function windowLight(r, frac) {
  if (r() >= frac) return [0.012, 0.016, 0.022];
  const p = 0.22 + r() * 0.3;
  return r() < 0.8 ? [p, p * 0.74, p * 0.46] : [p * 0.7, p * 0.78, p * 0.9];
}

function sash(builders, e, u0, u1, sill, head, o, depth, wall, r, frac, frame = WHITE) {
  const W = builders[M.stucco], uc = (u0 + u1) / 2, d = o + depth;
  reveals(W, e, u0, u1, sill, head, o, depth, wall);
  panel(builders[M.glass], e, u0, u1, sill, head, d, GLASS, windowLight(r, frac));
  slab(W, e, uc - 0.035, uc + 0.035, sill, head, d - 0.07, d, frame, { top: false, bottom: false });
  const tr = head - Math.min(0.6, (head - sill) * 0.3);
  slab(W, e, u0, u1, tr - 0.035, tr + 0.035, d - 0.07, d, frame, { ends: false });
}

function triangle(B, a, b, c, normal, color) { B.triangle(a, b, c, normal, [[0, 0], [1, 0], [0.5, 1]], color, NONE); }

// Triangular pediment proud of edge `e`, base from u0..u1 at y, apex rise h.
function pediment(B, e, u0, u1, y, h, i0, i1, color) {
  const um = (u0 + u1) / 2, P = (u, yy, i) => e.point(u, yy, i), half = (u1 - u0) / 2, L = Math.hypot(half, h);
  const t = [-e.n[1], e.n[0]], n = [e.n[0], 0, e.n[1]];
  triangle(B, P(u0, y, i0), P(u1, y, i0), P(um, y + h, i0), n, color);
  const left = [-t[0] * h / L, half / L, -t[1] * h / L], right = [t[0] * h / L, half / L, t[1] * h / L];
  B.quad(P(u0, y, i0), P(um, y + h, i0), P(um, y + h, i1), P(u0, y, i1), left, L, i1 - i0, color);
  B.quad(P(um, y + h, i0), P(u1, y, i0), P(u1, y, i1), P(um, y + h, i1), right, L, i1 - i0, color);
}

function faceted(B, a, b, c, d, center, color) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ad = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [ab[1] * ad[2] - ab[2] * ad[1], ab[2] * ad[0] - ab[0] * ad[2], ab[0] * ad[1] - ab[1] * ad[0]];
  const l = Math.hypot(...n); if (l < 1e-6) return;
  n = n.map(v => v / l);
  const m = [(a[0] + c[0]) / 2 - center[0], (a[1] + c[1]) / 2 - center[1], (a[2] + c[2]) / 2 - center[2]];
  if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(v => -v);
  if (d === c) B.triangle(a, b, c, n, [[0, 0], [1, 0], [0.5, 1]], color, NONE);
  else B.quad(a, b, c, d, n, Math.hypot(...ab), Math.hypot(...ad), color);
}

// Half-octagon engaged column on the main front (building frame: X along front, -Z outward).
function column(B, x, y0, y1, r, color) {
  for (let k = 0; k < 4; k++) {
    const t0 = -Math.PI / 2 + k * Math.PI / 4, t1 = t0 + Math.PI / 4, tm = (t0 + t1) / 2;
    const p = t => [x + r * Math.sin(t), 0, -r * Math.cos(t)];
    const a = p(t0), b = p(t1);
    B.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], y1, b[2]], [a[0], y1, a[2]], [Math.sin(tm), 0, -Math.cos(tm)], r * 0.77, y1 - y0, color);
  }
}

function dome(B, cx, cz, y, r, color, roof, gold) {
  const ring = (rad, yy, k) => { const t = k / 8 * Math.PI * 2; return [cx + rad * Math.cos(t), yy, cz + rad * Math.sin(t)]; };
  const center = [cx, y + 1.5, cz];
  for (let k = 0; k < 8; k++) {
    faceted(B, ring(r, y, k), ring(r, y, k + 1), ring(r, y + 2.4, k + 1), ring(r, y + 2.4, k), center, color);
    faceted(B, ring(r * 1.08, y + 2.4, k), ring(r * 1.08, y + 2.4, k + 1), ring(r * 0.72, y + 3.6, k + 1), ring(r * 0.72, y + 3.6, k), [cx, y + 2, cz], roof);
    faceted(B, ring(r * 0.72, y + 3.6, k), ring(r * 0.72, y + 3.6, k + 1), [cx, y + 4.5, cz], [cx, y + 4.5, cz], [cx, y + 3, cz], roof);
  }
  B.box(cx, y + 5.4, cz, 0.12, 1.8, 0.12, gold);
  B.box(cx, y + 4.7, cz, 0.36, 0.36, 0.36, gold);
}

export function createStPetersburgDetail(api, extra) {
  const { track } = api;
  const low = new URLSearchParams(location.search).has('lowres') || new URLSearchParams(location.search).get('q') === 'low';
  const mats = materials(m => api.fogMaterial(m), low);
  mats.push(extra.shop);
  const stats = { buildings: 0, chunks: 0, triangles: 0, droppedTriangles: 0 };
  const chunks = new Map();

  function chunkFor(s) {
    const bin = Math.floor(s / CHUNK);
    let chunk = chunks.get(bin);
    if (!chunk) {
      const origin = track.sample((bin + 0.5) * CHUNK).clone(); origin.y = 0;
      chunk = { bin, origin, near: mats.map(() => new Builder(stats)), far: mats.map(() => new Builder(stats)) };
      chunks.set(bin, chunk);
    }
    return chunk;
  }

  // a: track anchor; the front wall stands `dist` metres to `side`, `width` along the track.
  function facade(a, side, width, dist, info) {
    const { id, floors, height, depth: D, base, color, petro, soviet, palace } = info;
    const nevsky = a.s < 900 && !palace, r = random(id * 7919 + 17);
    const chunk = chunkFor(a.s), T = base + height;
    const fx = a.x + Math.cos(a.rot) * (-side * dist), fz = a.z - Math.sin(a.rot) * (-side * dist);
    const frame = { x: fx, z: fz, rot: a.rot - side * Math.PI / 2 };
    for (const B of [...chunk.near, ...chunk.far]) B.place(frame, chunk.origin);
    stats.buildings++;
    const W = width, B = chunk.near, F = chunk.far;
    const tint = mul(lin(color), 1.12), stone = soviet ? mul(lin(0x8f8778), 1.2) : petro ? mul(lin(0x6f6a62), 1.15) : mul(lin(0xa49d90), 1.12);
    const roofTint = ROOFS[(id * 5 + 1) % (r() < 0.15 ? 4 : 3)];
    // chamfer the corners at the ends of a block
    const cham = flag => flag && W >= 12 && !palace ? 1.5 : 0;
    const lo = side > 0 ? cham(info.lo) : cham(info.hi), hi = side > 0 ? cham(info.hi) : cham(info.lo);
    const poly = [[-W / 2 + lo, 0], [W / 2 - hi, 0]];
    if (hi) poly.push([W / 2, hi]);
    poly.push([W / 2, D], [-W / 2, D]);
    if (lo) poly.push([-W / 2, lo]);
    const edges = poly.map((p, i) => edge(p, poly[(i + 1) % poly.length]));
    const main = edges[0], fronts = edges.filter(e => e.n[1] < -0.3);

    // layout of the window rhythm (matches the original sign/kiosk rhythm)
    let cols = Math.max(3, Math.round(W / 3.4)), spacing = W / cols;
    if (spacing < 2.5) { cols = Math.max(1, Math.floor(W / 2.5)); spacing = W / cols; }
    const ww = Math.min(1.45, spacing - 1.25), skip = new Set(), bays = [];
    for (let c = 0; c < cols; c++) {
      const X = -W / 2 + spacing * (c + 0.5), u = X - poly[0][0];
      if (u - spacing / 2 + 0.15 < 0 || u + spacing / 2 - 0.15 > main.length) { skip.add(side > 0 ? c : cols - 1 - c); continue; }
      bays.push({ c, u });
    }
    const mid = bays.length ? bays[Math.floor(bays.length / 2)].c : -1;
    const erker = b => petro && b.c % 3 === 1 && floors >= 4;
    const yb = f => base + 3.1 + f * 3.15 - 1.575, topWall = base + 3.1 + (floors - 1) * 3.15 + 1.575;

    // ground storey: rusticated plinth, glazed shopfronts with depth, doors
    for (const e of fronts) {
      const isMain = e === main, holes = [], list = isMain ? bays : e.length > 1.9 ? [{ c: -1, u: e.length / 2, corner: true }] : [];
      const G = petro ? B[M.tile] : B[M.stone], gt = petro ? mul(lin(0x7d8a7a), 1.15) : stone;
      for (const bay of list) {
        const half = bay.corner ? e.length / 2 - 0.3 : (spacing - 0.9) / 2, u0 = bay.u - half, u1 = bay.u + half;
        const door = !bay.corner && bay.c % 3 === 0, sill = base + (door ? 0.12 : 0.5), head = base + 2.8;
        holes.push({ u0, u1, sill, head, door });
        reveals(G, e, u0, u1, sill, head, 0, door ? 0.6 : 0.9, gt, door ? NONE : [0.05, 0.035, 0.02]);
        if (door) {
          panel(B[M.stone], e, u0, u1, sill, head - 0.75, 0.6, [0.13, 0.075, 0.045]);
          slab(B[M.stone], e, (u0 + u1) / 2 - 0.04, (u0 + u1) / 2 + 0.04, sill, head - 0.75, 0.52, 0.6, [0.08, 0.05, 0.03], { top: false, bottom: false });
          panel(B[M.glass], e, u0, u1, head - 0.75, head, 0.6, GLASS, [0.34, 0.25, 0.14]);
          slab(B[M.metal], e, u0, u1, head - 0.78, head - 0.72, 0.5, 0.6, IRON, { ends: false });
        } else {
          B[M.shop].tile(e.point(u0, sill, 0.9), e.point(u1, sill, 0.9), e.point(u1, head, 0.9), e.point(u0, head, 0.9), [e.n[0], 0, e.n[1]], [0, 0, Math.max(0.5, (u1 - u0) / 3), 1]);
          for (const u of [u0 + 0.05, (u0 + u1) / 2, u1 - 0.05]) slab(B[M.metal], e, u - 0.045, u + 0.045, sill, head, 0.78, 0.86, IRON, { top: false, bottom: false });
          slab(B[M.metal], e, u0, u1, head - 0.62, head - 0.55, 0.78, 0.86, IRON, { ends: false });
          slab(B[M.metal], e, u0, u1, sill, sill + 0.08, 0.75, 0.86, IRON, { ends: false, bottom: false });
        }
      }
      const sorted = holes.sort((p, q) => p.u0 - q.u0);
      band(G, e, [], base, base + 0.12, 0, gt);
      band(G, e, sorted.filter(h => !h.door), base + 0.12, base + 0.5, 0, gt);
      band(G, e, sorted, base + 0.5, base + 2.8, 0, gt, soviet || palace || nevsky ? 0.5 : 0);
      band(G, e, [], base + 2.8, base + 3.8, 0, gt);
      // plinth cap / first floor slab
      slab(B[M.stucco], e, 0, e.length, base + 3.8, base + 4.12, -0.28, 0, WHITE);
      if (!petro) slab(B[M.stone], e, 0, e.length, base, base + 0.45, -0.1, 0, mul(gt, 0.8), { ends: false, bottom: false });
    }

    // upper storeys
    const frac = soviet ? 0.45 : palace ? 0.35 : 0.5;
    for (const e of fronts) {
      const isMain = e === main;
      band(B[M.stucco], e, [], base + 4.12, yb(1), 0, tint);
      for (let f = 1; f < floors; f++) {
        const y0 = yb(f), y1 = f === floors - 1 ? topWall : yb(f + 1);
        const french = (soviet ? f >= 2 && f < floors - 1 : f === 2) && !petro;
        const sill = y0 + 0.62, head = y0 + 2.6, holes = [];
        const list = isMain ? bays : e.length > 1.9 ? [{ c: -1, u: e.length / 2, corner: true }] : [];
        for (const bay of list) {
          const u0 = bay.u - ww / 2, u1 = bay.u + ww / 2;
          const balcony = french && (soviet ? bay.c % 2 === 0 : bay.c === mid);
          const s0 = balcony ? y0 + 0.15 : sill;
          if (erker(bay) && isMain) {
            const half = (spacing - 0.5) / 2, e0 = bay.u - half, e1 = bay.u + half;
            holes.push({ u0: e0, u1: e1, full: true });
            slab(B[M.stucco], e, e0, e1, y0, y1, -0.85, 0, mul(tint, 0.94), { front: false, top: f === floors - 1, bottom: f === 1 });
            const et = mul(tint, 0.94);
            panel(B[M.stucco], e, e0, u0, sill, head, -0.85, et);
            panel(B[M.stucco], e, u1, e1, sill, head, -0.85, et);
            panel(B[M.stucco], e, e0, e1, y0, sill, -0.85, et);
            panel(B[M.stucco], e, e0, e1, head, y1, -0.85, et);
            sash(B, e, u0, u1, sill, head, -0.85, 0.22, tint, r, frac);
            slab(B[M.stucco], e, e0 - 0.08, e1 + 0.08, y0 - 0.1, y0 + 0.08, -0.95, -0.85, WHITE, { ends: true });
            continue;
          }
          holes.push({ u0, u1, sill: s0 });
          sash(B, e, u0, u1, s0, head, 0, 0.32, tint, r, frac);
          // architraves and sill
          const ft = soviet ? mul(tint, 1.08) : WHITE;
          slab(B[M.stucco], e, u0 - 0.15, u0, s0, head, -0.07, 0, ft, { top: false, bottom: false });
          slab(B[M.stucco], e, u1, u1 + 0.15, s0, head, -0.07, 0, ft, { top: false, bottom: false });
          slab(B[M.stucco], e, u0 - 0.15, u1 + 0.15, head, head + 0.16, -0.07, 0, ft);
          if (!balcony) slab(B[M.stucco], e, u0 - 0.2, u1 + 0.2, sill - 0.12, sill, -0.17, 0, ft);
          if (f === 1 && !soviet && !petro && !bay.corner) {
            slab(B[M.stucco], e, u0 - 0.28, u1 + 0.28, head + 0.2, head + 0.32, -0.26, 0, WHITE);
            if ((nevsky || palace || id % 2 === 0) && bay.c % 2 === 0) pediment(B[M.stucco], e, u0 - 0.28, u1 + 0.28, head + 0.32, 0.38, -0.22, 0, WHITE);
          }
          if (balcony) {
            const b0 = u0 - 0.6, b1 = u1 + 0.6, yy = y0 + 0.15;
            slab(B[M.stone], e, b0, b1, yy - 0.16, yy, -0.95, 0, soviet ? mul(tint, 0.9) : WHITE);
            for (const u of [b0 + 0.2, b1 - 0.2]) slab(B[M.stucco], e, u - 0.1, u + 0.1, yy - 0.55, yy - 0.16, -0.7, 0, WHITE, { top: false });
            const M2 = B[M.metal];
            slab(M2, e, b0, b1, yy + 0.98, yy + 1.04, -0.93, -0.87, IRON);
            slab(M2, e, b0, b1, yy + 0.12, yy + 0.16, -0.93, -0.88, IRON, { top: false });
            for (let u = b0 + 0.04; u < b1; u += 0.22) slab(M2, e, u, u + 0.03, yy, yy + 0.98, -0.92, -0.89, IRON, { top: false, bottom: false });
            for (const u of [b0 + 0.02, b1 - 0.05]) slab(M2, e, u, u + 0.03, yy + 0.98, yy + 1.04, -0.87, 0, IRON);
          }
        }
        const sorted = holes.sort((p, q) => p.u0 - q.u0), erkers = sorted.filter(h => h.full);
        const lowSill = Math.min(sill, ...sorted.filter(h => !h.full).map(h => h.sill));
        band(B[M.stucco], e, erkers, y0, lowSill, 0, mul(tint, 0.92));
        band(B[M.stucco], e, sorted.filter(h => h.full || h.sill < sill), lowSill, sill, 0, mul(tint, 0.92));
        band(B[M.stucco], e, sorted, sill, head, 0, tint);
        band(B[M.stucco], e, erkers, head, y1, 0, tint);
        // string course at each floor line
        if (f > 1) slab(B[M.stucco], e, 0, e.length, y0 - 0.09, y0 + 0.09, -0.12, 0, soviet ? mul(tint, 1.05) : WHITE, { ends: e !== main });
      }
      if (isMain && (nevsky || palace || (!soviet && !petro && id % 3 === 0))) {
        // pilasters (Nevsky) or giant-order half columns (palace) on every other pier
        const y0 = base + 4.12, y1 = topWall;
        for (let k = palace ? 0 : 1; k <= cols; k += palace ? 1 : 2) {
          const X = -W / 2 + spacing * k, u = X - poly[0][0];
          if (u < 0.4 || u > main.length - 0.4) continue;
          if (palace) {
            column(B[M.stucco], X, y0 + 0.5, y1 - 0.55, 0.36, WHITE);
            slab(B[M.stucco], e, u - 0.48, u + 0.48, y0, y0 + 0.5, -0.5, 0, WHITE, { bottom: false });
            slab(B[M.stucco], e, u - 0.55, u + 0.55, y1 - 0.55, y1, -0.56, 0, WHITE);
          } else {
            slab(B[M.stucco], e, u - 0.27, u + 0.27, y0 + 0.35, y1 - 0.4, -0.2, 0, WHITE, { top: false, bottom: false });
            slab(B[M.stucco], e, u - 0.4, u + 0.4, y1 - 0.4, y1, -0.3, 0, WHITE, { bottom: true });
            slab(B[M.stucco], e, u - 0.36, u + 0.36, y0, y0 + 0.35, -0.27, 0, WHITE, { bottom: false });
          }
        }
      }
      // entablature: frieze, stepped cornice, dentils
      band(B[M.stucco], e, [], topWall, T - 0.95, 0, tint);
      const cornice = soviet ? 1.1 : 0.85, ends = { ends: true };
      slab(B[M.stucco], e, 0, e.length, T - 0.95, T - 0.6, -0.22, 0, WHITE, ends);
      slab(B[M.stucco], e, 0, e.length, T - 0.6, T - 0.32, -0.45, 0, WHITE, ends);
      slab(B[M.stucco], e, 0, e.length, T - 0.32, T, -cornice, 0, WHITE, ends);
      if (nevsky || palace || soviet) for (let u = 0.2; u < e.length - 0.3; u += 0.5) slab(B[M.stucco], e, u, u + 0.2, T - 0.6, T - 0.4, -0.62, -0.45, WHITE, { top: false });
    }

    if (base > 0.05) for (const e of fronts) panel(B[M.stone], e, 0, e.length, 0, base, 0, mul(stone, 0.7));
    // side and back walls
    for (const e of edges) if (!fronts.includes(e)) panel(B[M.stucco], e, 0, e.length, base, T, 0, mul(tint, 0.86));

    // roof
    const flat = soviet || lo || hi || (petro && id % 5 === 0) || palace;
    const rise = Math.min(3.6, D * 0.22), M2 = B[M.metal];
    if (flat) {
      B[M.metal].cap(poly, T - 0.01, mul(roofTint, 0.9));
      for (const e of edges) slab(fronts.includes(e) ? B[M.stucco] : B[M.stucco], e, 0, e.length, T, T + (palace ? 0.25 : 0.85), 0, 0.3, fronts.includes(e) ? WHITE : mul(tint, 0.8), { bottom: false, ends: false });
      if (palace) {
        for (let u = 0.3; u < main.length - 0.3; u += 0.42) slab(B[M.stucco], main, u, u + 0.16, T + 0.25, T + 1.05, 0.05, 0.25, WHITE, { top: false, bottom: false });
        slab(B[M.stucco], main, 0, main.length, T + 1.05, T + 1.25, 0, 0.3, WHITE);
        for (let k = 0; k <= cols; k += 2) {
          const u = -W / 2 + spacing * k - poly[0][0];
          slab(B[M.stucco], main, u - 0.3, u + 0.3, T + 0.25, T + 1.35, -0.05, 0.4, WHITE);
          slab(B[M.stone], main, u - 0.15, u + 0.15, T + 1.35, T + 2.9, 0.05, 0.3, mul(WHITE, 0.92), { bottom: false });
        }
        const pu = main.length / 2, pw = Math.min(main.length * 0.4, spacing * 3.2);
        pediment(B[M.stucco], main, pu - pw / 2, pu + pw / 2, T, 2.6, -0.5, 0.4, WHITE);
      }
      if (lo || hi) {
        const ch = hi ? [W / 2 - hi * 0.5 - 1.8, 1.8 + hi * 0.5] : [-W / 2 + lo * 0.5 + 1.8, 1.8 + lo * 0.5];
        if (id % 2 === 0 && !soviet) dome(M2, ch[0], ch[1], T + 0.85, 1.6, tint, roofTint, mul(lin(0xcfa445), 1.3));
      }
    } else {
      const zr = (0.3 + D) / 2;
      const prof = id % 5 === 2 ? [[0.3, T], [1.4, T + 2.4], [zr, T + 3.1], [D - 1.4, T + 2.4], [D, T]] : [[0.3, T], [zr, T + rise], [D, T]];
      B[M.metal].quad([-W / 2, T, 0], [W / 2, T, 0], [W / 2, T, 0.3], [-W / 2, T, 0.3], [0, 1, 0], W, 0.3, mul(roofTint, 0.8));
      for (let i = 0; i < prof.length - 1; i++) {
        const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], L = Math.hypot(z1 - z0, y1 - y0);
        B[M.metal].quad([-W / 2, y0, z0], [W / 2, y0, z0], [W / 2, y1, z1], [-W / 2, y1, z1], [0, (z1 - z0) / L, -(y1 - y0) / L], W, L, roofTint);
      }
      for (const sx of [-1, 1]) for (let i = 1; i < prof.length - 1; i++) {
        const p = q => [sx * W / 2, q[1], q[0]];
        triangle(B[M.stucco], p(prof[0]), p(prof[i]), p(prof[i + 1]), [sx, 0, 0], mul(tint, 0.82));
      }
      // dormers on the front slope
      const g = (prof[1][1] - prof[0][1]) / (prof[1][0] - prof[0][0]);
      if (id % 2 === 0 || prof.length > 3) for (let k = 1; k < cols; k += 2) {
        const X = -W / 2 + spacing * (k + 0.5);
        if (Math.abs(X) > W / 2 - 1.3) continue;
        const zf = 0.9, ys = T + (zf - 0.3) * g, h = 1.45, zt = zf + h / g;
        if (zt > prof[1][0] + 0.01) continue;
        const C = [X, ys + h / 2, zf + 0.4];
        faceted(B[M.stucco], [X - 0.7, ys, zf], [X + 0.7, ys, zf], [X + 0.7, ys + h, zf], [X - 0.7, ys + h, zf], C, WHITE);
        for (const sx of [-0.7, 0.7]) faceted(B[M.stucco], [X + sx, ys, zf], [X + sx, ys + h, zf], [X + sx, ys + h, zt], [X + sx, ys + h, zt], C, mul(tint, 0.8));
        faceted(B[M.metal], [X - 0.82, ys + h, zf - 0.1], [X, ys + h + 0.5, zf - 0.1], [X, ys + h + 0.5, zt], [X - 0.82, ys + h, zt], C, roofTint);
        faceted(B[M.metal], [X, ys + h + 0.5, zf - 0.1], [X + 0.82, ys + h, zf - 0.1], [X + 0.82, ys + h, zt], [X, ys + h + 0.5, zt], C, roofTint);
        faceted(B[M.stucco], [X - 0.82, ys + h, zf - 0.1], [X + 0.82, ys + h, zf - 0.1], [X, ys + h + 0.5, zf - 0.1], [X, ys + h + 0.5, zf - 0.1], [X, ys, zf + 1], WHITE);
        B[M.glass].quad([X - 0.42, ys + 0.2, zf + 0.12], [X + 0.42, ys + 0.2, zf + 0.12], [X + 0.42, ys + 1.15, zf + 0.12], [X - 0.42, ys + 1.15, zf + 0.12], [0, 0, -1], 0.84, 0.95, GLASS, windowLight(r, 0.3));
      }
      // snow-guard railing along the eave
      const yr = T + (0.55 - 0.3) * g;
      M2.box(0, yr + 0.55, 0.55, W - 0.4, 0.04, 0.04, IRON);
      M2.box(0, yr + 0.2, 0.55, W - 0.4, 0.04, 0.04, IRON);
      for (let x = -W / 2 + 0.4; x <= W / 2 - 0.4; x += 1.6) M2.box(x, yr + 0.29, 0.55, 0.05, 0.58, 0.05, IRON);
    }
    // chimneys, vents, antennas, AC units, tanks
    const ridge = flat ? T : T + (id % 5 === 2 ? 3.1 : rise), zc = flat ? D * 0.6 : (0.3 + D) / 2;
    const chimneys = flat ? 1 + id % 2 : 2 + id % 2;
    for (let k = 0; k < chimneys; k++) {
      const x = -W / 2 + (k + 0.5) * W / chimneys + (r() - 0.5) * 2, h = 1.4 + r() * 0.8;
      const ct = r() < 0.5 ? mul(lin(0x8a4b3a), 1.2) : mul(tint, 0.85);
      B[M.stone].box(x, (T + ridge + h) / 2, zc + 0.8, 0.9, ridge + h - T, 1.3, ct);
      B[M.stone].box(x, ridge + h + 0.06, zc + 0.8, 1.1, 0.12, 1.5, mul(ct, 0.7));
      M2.box(x, ridge + h + 0.3, zc + 0.8, 0.5, 0.25, 0.7, mul(roofTint, 0.8));
    }
    if (id % 3 !== 1) {
      const x = (r() - 0.5) * (W - 4), hh = 3 + r() * 3, y = ridge + 0.2;
      M2.box(x, y + hh / 2, zc + 2.4, 0.06, hh, 0.06, [0.4, 0.42, 0.43]);
      for (let j = 0; j < 3; j++) M2.box(x, y + hh - 0.25 - j * 0.45, zc + 2.4, 1.6 - j * 0.35, 0.035, 0.035, [0.4, 0.42, 0.43]);
    }
    if (flat) {
      for (let k = 0; k < 1 + id % 3; k++) {
        const x = (r() - 0.5) * (W - 3), z = D * (0.4 + r() * 0.4);
        M2.box(x, T + 0.45, z, 1.0, 0.8, 0.7, [0.62, 0.64, 0.63]);
        M2.box(x, T + 0.86, z, 0.6, 0.02, 0.6, [0.2, 0.21, 0.22]);
      }
      if (soviet && id % 2 === 0) {
        const x = (r() - 0.5) * (W - 6);
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) M2.box(x + dx, T + 1, D * 0.6 + dz, 0.12, 2, 0.12, IRON);
        M2.box(x, T + 3.1, D * 0.6, 2.8, 2.2, 2.8, [0.5, 0.52, 0.5]);
        slab(M2, edge([x - 1.6, D * 0.6 - 1.6], [x + 1.6, D * 0.6 - 1.6]), 0, 3.2, T + 4.2, T + 4.26, -0.02, 0.02, IRON);
      }
    } else if (id % 4 === 1) {
      const x = (r() - 0.5) * (W - 3);
      M2.box(x, T + rise * 0.3 + 0.4, D * 0.8, 1.0, 0.8, 0.7, [0.62, 0.64, 0.63]);
    }

    // far LOD: flattened facade + roof
    for (const e of edges) panel(F[M.distant], e, 0, e.length, base, T, 0, fronts.includes(e) ? tint : mul(tint, 0.86));
    F[M.metal].cap(poly, T, mul(roofTint, 0.9));
    if (!flat) {
      const zr = (0.3 + D) / 2;
      for (const [z0, z1] of [[0, zr], [zr, D]]) {
        const y0 = z0 === 0 ? T : T + rise, y1 = z0 === 0 ? T + rise : T, L = Math.hypot(z1 - z0, y1 - y0);
        F[M.metal].quad([-W / 2, y0, z0], [W / 2, y0, z0], [W / 2, y1, z1], [-W / 2, y1, z1], [0, (z1 - z0) / L, -(y1 - y0) / L], W, L, roofTint);
      }
      for (const sx of [-1, 1]) triangle(F[M.stucco], [sx * W / 2, T, 0], [sx * W / 2, T + rise, zr], [sx * W / 2, T, D], [sx, 0, 0], mul(tint, 0.82));
    }
    return { skip };
  }

  function finish() {
    for (const chunk of chunks.values()) {
      const lod = new THREE.LOD(); lod.name = `stpetersburg-detail-${chunk.bin}`; lod.position.copy(chunk.origin);
      for (const [level, builders] of [[0, chunk.near], [1, chunk.far]]) {
        const group = new THREE.Group();
        builders.forEach((builder, i) => { const mesh = builder.finish(mats[i], `stpetersburg-detail-${chunk.bin}-${level}-${i}`); if (mesh) group.add(mesh); });
        lod.addLevel(group, level ? FAR : 0, 0.08);
      }
      api.scene.add(lod); stats.chunks++;
    }
    return stats;
  }
  return { facade, finish, stats };
}
