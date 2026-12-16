// Boston landmarks: CITGO / Kenmore, Fenway Park, Back Bay towers, Harvard, State House, Faneuil Hall, downtown skyline, Zakim.
import { Atlas } from './atlas.js';
import { washMaterial, frame } from './kit.js';
import { band, K, lotFrame, footprintClear, gasLamp, tree, ped, tSign } from './streets.js';
import { farBlock } from './river.js';

const add = (c, a, k) => [c[0] + a[0] * k, c[1], c[2] + a[1] * k];
const W1 = [1, 1, 1];

function fit(g, text, font, maxW) { g.font = font; const w = g.measureText(text).width; if (w > maxW) { const m = font.match(/(\d+)px/); g.font = font.replace(/\d+px/, Math.floor(+m[1] * maxW / w) + 'px'); } }
function sign(A, id, x, y, w, h, bg, ink, text, font, { glow = 0.9, border = null, bulbs = false } = {}) {
  const g = A.g, e = A.e; A.add(id, x, y, w, h, 2);
  g.fillStyle = bg; g.fillRect(x, y, w, h); e.fillStyle = '#000'; e.fillRect(x, y, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = 6; g.strokeRect(x + 5, y + 5, w - 10, h - 10); }
  for (const c of [g, e]) { c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, text, font, w - 40); c.fillStyle = ink; c.globalAlpha = c === e ? glow : 1; c.fillText(text, x + w / 2, y + h / 2 + 3); c.globalAlpha = 1; }
  if (bulbs) for (let i = 14; i < w; i += 22) for (const yy of [y + 9, y + h - 9]) for (const c of [g, e]) { c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x + i, yy, 4, 0, 7); c.fill(); }
}

export function initLandmarkAtlas(ctx) {
  const { THREE, api, R } = ctx;
  const A = new Atlas(2048, 1280); const g = A.g, e = A.e;
  // CITGO sign: white field, red-orange trimark, blue CITGO; LED tube rows on emissive
  A.add('citgo', 0, 0, 512, 512, 3);
  for (const c of [g, e]) {
    c.fillStyle = '#26282b'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = c === g ? '#f4f4ef' : '#e8e8e2'; c.fillRect(14, 14, 484, 484);
    const tri = (ax, ay, bx, by, cx, cy) => { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(cx, cy); c.closePath(); c.fill(); };
    const gr = c.createLinearGradient(0, 52, 0, 318); gr.addColorStop(0, '#e1251b'); gr.addColorStop(0.55, '#f0561d'); gr.addColorStop(1, '#f68b1f');
    c.fillStyle = gr; tri(256, 46, 100, 318, 412, 318);
    c.fillStyle = c === g ? '#f4f4ef' : '#e8e8e2';
    tri(256, 150, 162, 318, 350, 318); // inner white cut
    const gr2 = c.createLinearGradient(0, 190, 0, 318); gr2.addColorStop(0, '#d8231c'); gr2.addColorStop(1, '#ee5a1f');
    c.fillStyle = gr2; tri(256, 206, 196, 318, 316, 318);
    c.fillStyle = '#1d3e96'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, 'CITGO', 'bold 150px Arial, Helvetica, sans-serif', 420); c.fillText('CITGO', 256, 410);
  }
  e.fillStyle = 'rgba(0,0,0,0.42)'; for (let y = 14; y < 498; y += 7) e.fillRect(14, y, 484, 2);
  // Green Monster exterior (Lansdowne side) A: FENWAY PARK lettering; B: gates
  const monster = (id, x, y, gates) => {
    A.add(id, x, y, 1024, 256, 2);
    g.fillStyle = '#1c3a29'; g.fillRect(x, y, 1024, 256);
    for (let i = 0; i < 1024; i += 32) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + i, y, 2, 256); }
    g.fillStyle = '#16301f'; g.fillRect(x, y + 196, 1024, 60); g.fillStyle = '#2b2b2b'; g.fillRect(x, y + 248, 1024, 8);
    e.fillStyle = '#000'; e.fillRect(x, y, 1024, 256);
    if (!gates) {
      for (const c of [g, e]) { c.fillStyle = c === g ? '#f2f0e6' : '#3a3a36'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, 'FENWAY PARK', 'bold 92px Georgia, serif', 760); c.fillText('FENWAY PARK', x + 512, y + 92); }
      g.fillStyle = '#bd3039'; g.fillRect(x + 360, y + 150, 304, 30); g.fillStyle = '#fff'; g.font = 'bold 22px Arial'; g.fillText('HOME OF THE BOSTON RED SOX', x + 512, y + 166);
    } else {
      for (let k = 0; k < 3; k++) { const gx = x + 90 + k * 320; g.fillStyle = '#20442f'; g.fillRect(gx, y + 120, 200, 128); for (let yy = y + 124; yy < y + 248; yy += 8) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(gx, yy, 200, 2); }
        g.fillStyle = '#f2f0e6'; g.font = 'bold 34px Georgia, serif'; g.textAlign = 'center'; g.fillText('GATE ' + 'CDE'[k], gx + 100, y + 96); e.fillStyle = 'rgba(255,230,190,0.35)'; e.fillRect(gx, y + 120, 200, 20); }
    }
  };
  monster('monsterA', 512, 0, false); monster('monsterB', 0, 896, true);
  // Monster inside: hand-operated scoreboard
  A.add('monsterIn', 512, 256, 1024, 256, 2);
  g.fillStyle = '#1f4a32'; g.fillRect(512, 256, 1024, 256); e.fillStyle = '#000'; e.fillRect(512, 256, 1024, 256);
  g.fillStyle = '#16351f'; g.fillRect(612, 296, 820, 170);
  g.font = 'bold 18px Arial'; g.fillStyle = '#f2f0e6'; g.textAlign = 'left'; g.fillText('AMERICAN LEAGUE', 630, 312);
  for (let r = 0; r < 2; r++) { g.font = 'bold 22px Arial'; g.fillText(r ? 'BOSTON' : 'NEW YORK', 630, 348 + r * 48);
    for (let i = 0; i < 10; i++) { const cx = 800 + i * 44; g.fillStyle = '#0d2014'; g.fillRect(cx, 328 + r * 48, 34, 36); g.fillStyle = '#f2f0e6'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.fillText(i < 7 ? String(R.int(0, 2)) : '', cx + 17, 354 + r * 48); g.textAlign = 'left'; } g.fillStyle = '#f2f0e6'; }
  g.font = 'bold 16px Arial'; ['BALL', 'STRIKE', 'OUT'].forEach((t, i) => { g.fillStyle = '#f2f0e6'; g.fillText(t, 1260, 336 + i * 34); e.fillStyle = i === 2 ? '#ff3020' : '#4aff6a'; e.beginPath(); e.arc(1350, 330 + i * 34, 8, 0, 7); e.fill(); g.fillStyle = e.fillStyle; g.beginPath(); g.arc(1350, 330 + i * 34, 8, 0, 7); g.fill(); });
  g.fillStyle = '#f2f0e6'; g.font = 'bold 20px Arial'; g.fillText('AT BAT 34', 1250, 448);
  e.fillStyle = 'rgba(120,140,120,0.25)'; e.fillRect(612, 296, 820, 170);
  // marquee + signs
  sign(A, 'marquee', 1536, 0, 512, 128, '#a5121c', '#fff7e6', 'FENWAY PARK', 'bold 70px Georgia, serif', { glow: 1, bulbs: true });
  sign(A, 'quincy', 1536, 128, 512, 128, '#2a2621', '#e9c77a', 'QUINCY MARKET', 'bold 64px Georgia, serif', { glow: 0.8 });
  sign(A, 'kiosk', 512, 512, 512, 128, '#173426', '#f4efe0', 'OUT OF TOWN NEWS', 'bold 58px Georgia, serif', { glow: 0.85 });
  sign(A, 'harvardT', 512, 640, 512, 128, '#1b1b1d', '#ffffff', 'HARVARD', 'bold 78px Arial, sans-serif', { glow: 0.9 });
  sign(A, 'faneuil', 1024, 512, 512, 128, '#2a2621', '#e9c77a', 'FANEUIL HALL', 'bold 66px Georgia, serif', { glow: 0.8 });
  sign(A, 'hotelc', 1024, 640, 512, 128, '#2d2a26', '#e9d6a6', 'HOTEL COMMONWEALTH', 'bold 52px Georgia, serif', { glow: 0.8 });
  sign(A, 'kenmore', 1536, 512, 512, 128, '#18181a', '#ffffff', 'KENMORE', 'bold 80px Arial, sans-serif', { glow: 0.9 });
  sign(A, 'widener', 0, 768, 1024, 128, '#cdc2aa', '#5a5346', 'HARRY ELKINS WIDENER MEMORIAL LIBRARY', 'bold 56px Georgia, serif', { glow: 0.0 });
  // field + stands
  A.add('field', 1536, 256, 256, 256, 2);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f6b2a' : '#3a7a32'; g.fillRect(1536 + i * 32, 256, 32, 256); e.fillStyle = i % 2 ? '#1e4a1c' : '#265a22'; e.fillRect(1536 + i * 32, 256, 32, 256); }
  A.add('stands', 1792, 256, 256, 256, 2);
  for (let yy = 256; yy < 512; yy += 8) for (let xx = 1792; xx < 2048; xx += 6) { g.fillStyle = R() < 0.55 ? ['#1d1d22', '#c22', '#eee', '#335', '#a83'][R.int(0, 4)] : '#1f4a32'; g.fillRect(xx, yy, 5, 6); }
  e.fillStyle = 'rgba(70,70,60,1)'; e.fillRect(1792, 256, 256, 256);
  // Hatch Shell interior: concentric lit arches
  A.add('hatch', 0, 512, 256, 256, 2);
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 512, 256, 256); e.fillStyle = '#6a665e'; e.fillRect(0, 512, 256, 256);
  for (let yy = 0; yy < 256; yy += 28) { g.fillStyle = '#b8b2a4'; g.fillRect(0, 512 + yy, 256, 5); e.fillStyle = '#f0e4c8'; e.fillRect(0, 512 + yy + 5, 256, 3); }
  // glass canopy
  A.add('canopy', 256, 512, 256, 256, 2);
  g.fillStyle = '#8fb2c4'; g.fillRect(256, 512, 256, 256); e.fillStyle = '#3c5662'; e.fillRect(256, 512, 256, 256);
  for (let i = 0; i < 256; i += 32) { g.fillStyle = '#2a3236'; g.fillRect(256 + i, 512, 4, 256); g.fillRect(256, 512 + i, 256, 4); }
  // clock face
  A.add('clock', 1536, 640, 256, 256, 3);
  for (const c of [g, e]) { c.fillStyle = '#1c1c1c'; c.fillRect(1536, 640, 256, 256); c.fillStyle = '#efe8d2'; c.beginPath(); c.arc(1664, 768, 110, 0, 7); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 9; c.beginPath(); c.moveTo(1664, 768); c.lineTo(1664, 690); c.moveTo(1664, 768); c.lineTo(1715, 790); c.stroke(); }
  const T = A.textures(THREE);
  ctx.mats.lm = washMaterial(THREE, api, { map: T.map, emissiveMap: T.emissive, emissive: 0xffffff, emissiveIntensity: 1.0, side: THREE.DoubleSide });
  ctx.mats.citgo = washMaterial(THREE, api, { map: T.map, emissiveMap: T.emissive, emissive: 0xffffff, emissiveIntensity: 2.6, roughness: 0.6 });
  ctx.luv = (id, ...a) => A.uv(id, ...a);
}

// local frame anchored on the track: a = along t (viewer-right facing the front), b = toward the road, y = height above road
function LF(ctx, s, side, d) { const F = lotFrame(ctx, s, side, d); F.yG = ctx.track.sample(ctx.wrap(s), 0).y + 0.15; F.s = ctx.wrap(s); return F; }
const at = (F, a, b, y = 0) => [F.x + F.t[0] * a + F.n[0] * b, F.yG + y, F.z + F.t[1] * a + F.n[1] * b];
function sub(F, a, b) { const p = at(F, a, b); return { ...F, x: p[0], z: p[2] }; }

// facade-panelled block (front + sides), returns height
function block(ctx, layer, F, w, dp, floors, id, { fh = 3.4, wash = 0.12, sides = id, y0 = 0, back = true } = {}) {
  const g = ctx.chunks.get(F.s, layer, 'fac'); const H = floors * fh;
  const c = [F.x, F.yG + y0 - 0.4, F.z];
  g.box(c, F.n, w, H + 0.4, dp, { front: false, left: false, right: false, back: back ? ctx.fuv(sides, 0, 0, 1, Math.min(1, floors / 8)) : false, top: ctx.fuv('tar') }, [0.8, 0.8, 0.8], wash * 0.4);
  const fp = (cc, n, ww, id2) => {
    const t = [n[1], -n[0]]; const bays = Math.max(1, Math.round(ww / 2.6)); const bw = ww / bays;
    for (let b0 = 0; b0 < bays; b0 += 4) { const nb = Math.min(4, bays - b0); const cx = add(cc, t, -ww / 2 + (b0 + nb / 2) * bw);
      for (let f = 0; f < floors; f += 8) { const nf = Math.min(8, floors - f); g.panel([cx[0], cc[1] + f * fh, cx[2]], n, nb * bw, nf * fh, ctx.fuv(id2, 0, f === 0 ? 0 : (8 - nf) / 8, nb / 4, f === 0 ? nf / 8 : 1), W1, wash, wash * 0.3); } }
  };
  const base = [F.x, F.yG + y0, F.z];
  fp(add(base, F.n, dp / 2 + 0.02), F.n, w, id);
  fp(add(base, F.t, w / 2 + 0.02), F.t, dp, sides);
  fp(add(base, F.t, -w / 2 - 0.02), [-F.t[0], -F.t[1]], dp, sides);
  ctx.api.addBuilding({ x: F.x, z: F.z, w, d: dp, h: H });
  return H;
}
// oriented prism between two points
function beam(g, p0, p1, w, uv, col, wash = 0) {
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2]; const L = Math.hypot(dx, dy, dz) || 1;
  const d = [dx / L, dy / L, dz / L]; let u = [d[2], 0, -d[0]]; let ul = Math.hypot(u[0], u[2]); if (ul < 1e-3) { u = [1, 0, 0]; ul = 1; } u = [u[0] / ul, 0, u[2] / ul];
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const h = w / 2; const C = (p, a, b) => [p[0] + (u[0] * a + v[0] * b) * h, p[1] + (u[1] * a + v[1] * b) * h, p[2] + (u[2] * a + v[2] * b) * h];
  const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (let i = 0; i < 4; i++) { const [a, b] = q[i], [a2, b2] = q[(i + 1) % 4]; g.quad(C(p0, a, b), C(p0, a2, b2), C(p1, a2, b2), C(p1, a, b), uv, col, wash, wash); }
}
const V3 = (THREE, p) => new THREE.Vector3(p[0], p[1], p[2]);

export function buildBostonLandmarks(ctx) {
  ctx.skipped = ctx.skipped || [];
  kenmore(ctx); fenway(ctx); backBayTowers(ctx); harvard(ctx); downtown(ctx); wallAds(ctx);
}

// ---------------- Kenmore Square ----------------
function kenmore(ctx) {
  const { THREE, api } = ctx;
  // 660 Beacon St + CITGO sign
  {
    const F = LF(ctx, 790, 1, 20 + 13);
    if (!footprintClear(ctx, F, 44, 26, ctx.HALF_W + 5)) ctx.skipped.push('660 Beacon');
    const H = block(ctx, 'mid', F, 44, 26, 6, 'lightbrick', { fh: 3.5, sides: 'lightbrick', wash: 0.2 });
    const g = ctx.chunks.get(F.s, 'far', 'fac'), gm = ctx.chunks.get(F.s, 'far', 'misc'), gc = ctx.chunks.get(F.s, 'far', 'citgo');
    g.box(at(F, 0, 13.1, H - 0.7), F.n, 44.6, 0.9, 0.9, { all: ctx.fuv('limestone'), back: false }, [0.9, 0.9, 0.9], 0.2);
    // sign faces oncoming traffic (−f), angled slightly toward the road
    let nx = -F.f[0] + F.n[0] * 0.28, nz = -F.f[1] + F.n[1] * 0.28; const nl = Math.hypot(nx, nz); const nS = [nx / nl, nz / nl], tS = [nS[1], -nS[0]];
    const yR = F.yG + H, yS = yR + 3.2, S = 18.3;
    const C = [F.x, yR, F.z];
    for (const sg of [1, -1]) {
      const n = [nS[0] * sg, nS[1] * sg];
      gc.panel(add(C, n, 0.75), n, S, S, ctx.luv('citgo'), W1, 0);
      gm.panel([C[0] + n[0] * 1.0, yR, C[2] + n[1] * 1.0], n, S + 0.6, 3.2, ctx.muv('lattice'), [0.55, 0.55, 0.55], 0.15);
    }
    gc.box([C[0], yS - 0.2, C[2]], nS, S + 0.4, S + 0.6, 1.4, { all: false, left: ctx.luv('citgo', 0, 0, 0.02, 0.02), right: ctx.luv('citgo', 0, 0, 0.02, 0.02), top: ctx.luv('citgo', 0, 0, 0.02, 0.02) }, [0.2, 0.2, 0.2]);
    for (const a of [-9, -3, 3, 9]) for (const b of [-1.2, 1.2]) { const p = [C[0] + tS[0] * a + nS[0] * b, yR, C[2] + tS[1] * a + nS[1] * b]; g.box(p, nS, 0.35, S + 4.0, 0.35, { all: ctx.fuv('steel'), bottom: false }, [0.5, 0.5, 0.5]); }
    for (const a of [-9.6, 9.6]) { const p = add(C, tS, a); gm.panel(p, tS, 2.8, S + 3.6, ctx.muv('lattice'), [0.5, 0.5, 0.5], 0.1); }
    api.registerLandmark('CITGO Sign', new THREE.Vector3(C[0], yS + S / 2, C[2]));
    ctx.lights.add(C[0], yS + 2, C[2], 0.6, 20);
  }
  // Hotel Commonwealth + Kenmore T busway canopy
  {
    const F = LF(ctx, 669, -1, 20 + 14);
    const H = block(ctx, 'mid', F, 58, 28, 7, 'hotelcomm', { fh: 3.4, sides: 'limestone', wash: 0.22 });
    const g = ctx.chunks.get(F.s, 'mid', 'fac');
    const front = at(F, 0, 14.05, 0);
    g.box([front[0], F.yG + H, front[2]], F.n, 58, 3.0, 1.6, { all: ctx.fuv('mansard_slate', 0, 0, 1, 1 / 8), bottom: false }, [0.9, 0.9, 0.9]);
    ctx.chunks.get(F.s, 'mid', 'lm').panel(add([front[0], F.yG + 4.6, front[2]], F.n, 0.06), F.n, 15, 1.9, ctx.luv('hotelc'), W1, 0.1);
    ctx.lights.add(front[0], F.yG + 4, front[2], 0.5, 10);
    api.registerLandmark('Hotel Commonwealth', V3(THREE, front));
    // canopy
    const C = LF(ctx, 625, -1, 25);
    const gm = ctx.chunks.get(C.s, 'near', 'misc'), gl = ctx.chunks.get(C.s, 'near', 'lm');
    for (const a of [-9, 0, 9]) for (const b of [-3, 3]) gm.box(at(C, a, b), C.n, 0.25, 4.2, 0.25, { all: ctx.SOLID, bottom: false }, [0.15, 0.16, 0.17]);
    const q = (a, b, y) => at(C, a, b, y);
    gl.quad(q(-10, 4, 4.6), q(10, 4, 4.6), q(10, -4, 4.1), q(-10, -4, 4.1), ctx.luv('canopy'), W1, 0.2);
    gl.panel(add(q(0, 4.05, 4.1), C.n, 0), C.n, 10, 1.2, ctx.luv('kenmore'), W1, 0);
    const P = at(C, -12, 5); tSign(ctx, C.s, P[0], C.yG, P[2], C.f, null);
    for (let i = 0; i < 10; i++) { const p = at(C, ctx.R.range(-8, 8), ctx.R.range(-3, 3)); ped(ctx, C.s, p[0], C.yG, p[2], ctx.R() < 0.5 ? C.f : C.n, ctx.R.int(0, 7)); }
    api.registerLandmark('Kenmore Station', V3(THREE, q(0, 0, 3)));
  }
}

// ---------------- Fenway Park ----------------
function fenway(ctx) {
  const { THREE, api, track } = ctx;
  const side = -1;
  const wp = (s, d, y) => { const p = track.sample(ctx.wrap(s), side * d); return [p.x, track.sample(ctx.wrap(s), 0).y + 0.15 + y, p.z]; };
  // Green Monster: 11.3 m wall along Lansdowne St
  const M0 = 300, M1 = 420, segL = 30;
  for (let s = M0; s < M1; s += segL) {
    const F = LF(ctx, s + segL / 2, side, 21);
    const g = ctx.chunks.get(F.s, 'mid', 'lm');
    const inner = s >= 330 && s < 390;
    g.box([F.x, F.yG - 0.3, F.z], F.n, segL + 0.02, 11.6, 2.0, { front: ctx.luv(((s - M0) / segL) % 2 ? 'monsterB' : 'monsterA'), back: inner ? ctx.luv('monsterIn') : ctx.luv('monsterIn', 0, 0, 0.08, 0.6), left: ctx.luv('monsterA', 0, 0, 0.02, 0.9), right: ctx.luv('monsterA', 0, 0, 0.02, 0.9), top: ctx.luv('monsterA', 0, 0.5, 0.02, 0.52) }, W1, 0.18);
    // Monster Seats on top
    const gm = ctx.chunks.get(F.s, 'mid', 'misc');
    const top = at(F, 0, -0.3, 11.3);
    ctx.chunks.get(F.s, 'mid', 'lm').box(top, F.n, segL, 1.4, 3.2, { all: ctx.luv('stands', 0, 0, 1, 0.1), bottom: false }, [0.8, 0.8, 0.8], 0.2);
    gm.panel(add(add(top, F.n, 1.65), F.n, 0), F.n, segL, 1.1, ctx.muv('railing'), [0.4, 0.5, 0.4]);
  }
  api.registerLandmark('Green Monster', V3(THREE, wp(360, 21, 6)));
  // brick ballpark facades with arched windows, red marquee on the Jersey St corner
  for (const [a, b] of [[232, 299], [421, 556]]) {
    for (let s = a; s < b - 1; s += 22) {
      const w = Math.min(22, b - s); const F = LF(ctx, s + w / 2, side, 19.6 + 8);
      block(ctx, 'mid', F, w + 0.05, 16, 4, 'fenway', { fh: 3.6, sides: 'brick', wash: 0.28, back: false });
    }
  }
  {
    const F = LF(ctx, 478, side, 19.5); const g = ctx.chunks.get(F.s, 'mid', 'lm');
    const c = at(F, 0, 0.9, 7.6);
    ctx.chunks.get(F.s, 'mid', 'fac').box([c[0], c[1] - 0.2, c[2]], F.n, 13, 3.4, 1.6, { all: ctx.fuv('redpaint'), back: false }, [0.8, 0.8, 0.8], 0.2);
    g.panel(add(c, F.n, 0.82), F.n, 12.4, 3.0, ctx.luv('marquee'), W1, 0);
    for (const sg of [-1, 1]) { const tn = [F.t[0] * sg, F.t[1] * sg]; g.panel(add(add(c, F.n, 0.05), tn, 6.52), tn, 1.5, 3.0, ctx.luv('marquee', 0.4, 0, 0.6, 1), W1, 0); }
    ctx.lights.add(c[0] + F.n[0] * 3, c[1], c[2] + F.n[1] * 3, 0.9, 12);
    api.registerLandmark('Fenway Park', V3(THREE, c));
  }
  // field, stands, roof boxes
  const gf = ctx.chunks.get(380, 'far', 'lm');
  const quad = (pa, pb, pc, pd, uv, col = W1, w = 0) => gf.quad(pa, pb, pc, pd, uv, col, w);
  quad(wp(300, 23, 0.4), wp(300, 150, 0.4), wp(470, 150, 0.4), wp(470, 23, 0.4), ctx.luv('field'), W1, 0);
  // stands: behind home (d 150..185) and first-base side (s 470..556)
  for (let s = 296; s < 556; s += 20) quad(wp(s, 150, 1.5), wp(s, 186, 19), wp(s + 20, 186, 19), wp(s + 20, 150, 1.5), ctx.luv('stands'));
  for (let d = 36; d < 150; d += 19) quad(wp(470, d, 1.5), wp(470, d + 19, 1.5), wp(506, d + 19, 19), wp(506, d, 19), ctx.luv('stands'));
  const gfac = ctx.chunks.get(380, 'far', 'fac');
  for (let s = 296; s < 556; s += 20) gfac.quad(wp(s, 186, -0.2), wp(s + 20, 186, -0.2), wp(s + 20, 186, 24), wp(s, 186, 24), ctx.fuv('fenway', 0, 0, 1, 0.7), [0.85, 0.85, 0.85], 0.2);
  for (let s = 296; s < 556; s += 20) gfac.quad(wp(s, 170, 24), wp(s + 20, 170, 24), wp(s + 20, 190, 24.5), wp(s, 190, 24.5), ctx.fuv('tar'), [0.6, 0.6, 0.6]);
  // steel light towers with lamp banks
  const gl = ctx.chunks.get(380, 'far', 'glow'), gm = ctx.chunks.get(380, 'far', 'misc');
  const field = wp(385, 85, 0);
  for (const [s, d, h] of [[306, 22.5, 42], [414, 22.5, 42], [300, 180, 50], [420, 184, 50], [520, 178, 48], [510, 40, 46]]) {
    const p = wp(s, d, 0); const top = [p[0], p[1] + h, p[2]];
    beam(gm, p, top, 1.0, ctx.SOLID, [0.32, 0.33, 0.34]);
    const nx = field[0] - p[0], nz = field[2] - p[2], nl = Math.hypot(nx, nz); const n = [nx / nl, nz / nl];
    gm.panel(p, [n[1], -n[0]], 2.4, h, ctx.muv('lattice'), [0.45, 0.45, 0.45]);
    ctx.chunks.get(380, 'far', 'fac').box(top, n, 9, 5.2, 0.7, { all: ctx.fuv('steel'), bottom: false }, [0.4, 0.4, 0.4]);
    for (let r = 0; r < 3; r++) gl.panel(add([top[0], top[1] + 0.5 + r * 1.6, top[2]], n, 0.38), n, 8.4, 1.1, ctx.GLOW, [3.4, 3.3, 3.0]);
    ctx.lights.add(top[0], top[1], top[2], 0.5, 60);
  }
}

// ---------------- Back Bay towers ----------------
function backBayTowers(ctx) {
  const { THREE, api } = ctx;
  const pru = LF(ctx, 1750, -1, 200), han = LF(ctx, 2120, -1, 150);
  if (footprintClear(ctx, pru, 50, 50, 60)) {
    const g = ctx.chunks.get(pru.s, 'far', 'fac');
    block(ctx, 'far', { ...pru }, 110, 80, 5, 'office', { fh: 4, wash: 0.05 });
    const T = { ...pru, yG: pru.yG + 20 };
    block(ctx, 'far', T, 50, 50, 52, 'prudential', { fh: 4.0, sides: 'prudential', wash: 0.02 });
    const top = [pru.x, pru.yG + 228, pru.z];
    ctx.chunks.get(pru.s, 'far', 'glow').box(top, pru.n, 50.4, 1.0, 50.4, { all: ctx.GLOW, bottom: false, top: false }, [1.6, 1.5, 1.3]);
    g.box(top, pru.n, 18, 8, 18, { all: ctx.fuv('steel'), bottom: false }, [0.5, 0.5, 0.5]);
    beam(g, [top[0], top[1] + 8, top[2]], [top[0], top[1] + 60, top[2]], 1.4, ctx.fuv('steel'), [0.6, 0.6, 0.6]);
    ctx.chunks.get(pru.s, 'far', 'glow').box([top[0], top[1] + 60, top[2]], pru.n, 1.4, 1.4, 1.4, { all: ctx.GLOW }, [4, 0.1, 0.05]);
    api.registerLandmark('Prudential Tower', new THREE.Vector3(top[0], top[1], top[2]));
  } else ctx.skipped.push('Prudential');
  if (footprintClear(ctx, han, 90, 32, 60)) {
    // rhomboid plan: rotate frame 30 degrees
    const a = 0.55, c = Math.cos(a), s = Math.sin(a);
    const n = [han.n[0] * c - han.n[1] * s, han.n[0] * s + han.n[1] * c];
    const H = { ...han, n, t: [n[1], -n[0]] };
    block(ctx, 'far', H, 90, 32, 60, 'glassblue', { fh: 4.0, sides: 'glassblue', wash: 0.0 });
    ctx.chunks.get(han.s, 'far', 'glow').box([han.x, han.yG + 240, han.z], n, 8, 1, 4, { all: ctx.GLOW }, [3.5, 0.1, 0.05]);
    api.registerLandmark('John Hancock Tower', new THREE.Vector3(han.x, han.yG + 200, han.z));
  } else ctx.skipped.push('Hancock');
  // Back Bay / Fenway skyline fill on the inside of the loop
  const R = ctx.R;
  for (let s = 1080; s < 2290; s += R.range(22, 40)) {
    const d = R.range(90, 260); const F = LF(ctx, s, -1, d); if (d > ctx.limit(s, -1) - 20) continue;
    const w = R.range(18, 36), dp = R.range(18, 36);
    if (!footprintClear(ctx, F, w, dp, 70)) continue;
    if (Math.hypot(F.x - pru.x, F.z - pru.z) < 75 || Math.hypot(F.x - han.x, F.z - han.z) < 70) continue;
    farBlock(ctx, F.s, F, w, dp, R.int(6, 18), R.pick(['office', 'redbrick2', 'limestone', 'glass', 'brownstone', 'darkbrick']), F.yG - 0.15);
  }
}

// ---------------- Harvard / Cambridge ----------------
function tower(ctx, layer, F, base, { brickH = 6, cupola = [0.95, 0.95, 0.95], spire = false, clock = true }) {
  const g = ctx.chunks.get(F.s, layer, 'fac'); const c = [base[0], base[1], base[2]];
  g.box(c, F.n, 8, brickH, 8, { all: ctx.fuv('brick'), bottom: false }, [0.95, 0.95, 0.95], 0.5);
  if (clock) for (const n of [F.n, [-F.n[0], -F.n[1]], F.t, [-F.t[0], -F.t[1]]]) ctx.chunks.get(F.s, layer, 'lm').panel(add([c[0], c[1] + brickH - 3.2, c[2]], n, 4.02), n, 2.6, 2.6, ctx.luv('clock'), W1, 0.3);
  let y = c[1] + brickH;
  g.box([c[0], y, c[2]], F.n, 7, 4.5, 7, { all: ctx.fuv('white'), bottom: false }, [1, 1, 1], 0.75); y += 4.5;
  g.box([c[0], y, c[2]], F.n, 7.6, 0.6, 7.6, { all: ctx.fuv('white'), bottom: false }, [1, 1, 1], 0.6); y += 0.6;
  g.cyl([c[0], y, c[2]], 2.9, 2.7, 4.2, 8, ctx.fuv('white'), [1, 1, 1], null, 0.75); y += 4.2;
  if (spire) { g.cyl([c[0], y, c[2]], 2.4, 0.05, 16, 8, ctx.fuv('white'), [1, 1, 1], null, 0.6); y += 16; }
  else { g.dome([c[0], y, c[2]], 2.9, 1.25, 10, 4, ctx.fuv('white'), cupola, 0.6); y += 3.6; g.cyl([c[0], y, c[2]], 0.3, 0.02, 2.2, 6, ctx.fuv('gold'), [1, 1, 1], null, 0.8); y += 2.2; }
  ctx.lights.add(c[0], c[1] + brickH, c[2], 0.4, 14);
  return y;
}
function harvard(ctx) {
  const { THREE, api, R } = ctx;
  // Dunster House: Georgian red brick with white clock tower, facing the river
  {
    const F = LF(ctx, 3540, 1, 24 + 12);
    const H = block(ctx, 'mid', F, 70, 24, 5, 'harvard', { fh: 3.4, sides: 'brick', wash: 0.3 });
    roof(ctx, 'mid', F, 70, 24, H, 5);
    const y = tower(ctx, 'far', F, at(F, 0, 4, H + 1.5), { brickH: 7, cupola: [0.8, 0.25, 0.22] });
    api.registerLandmark('Dunster House', new THREE.Vector3(F.x, y, F.z));
  }
  // Lowell House style tower (blue cupola) further along
  {
    const F = LF(ctx, 3675, 1, 70);
    if (footprintClear(ctx, F, 30, 30, 40)) { const H = block(ctx, 'far', F, 30, 24, 5, 'harvard2', { sides: 'brick', wash: 0.2 }); tower(ctx, 'far', F, at(F, 0, 0, H), { brickH: 9, cupola: [0.35, 0.55, 0.85] }); }
  }
  // Widener Library
  {
    const F = LF(ctx, 3580, -1, 30 + 24);
    const H = block(ctx, 'mid', F, 82, 48, 5, 'buffbrick', { fh: 4.2, sides: 'buffbrick', wash: 0.3 });
    const g = ctx.chunks.get(F.s, 'mid', 'fac');
    for (let k = 0; k < 4; k++) g.box(at(F, 0, 24 + 6.4 - k * 1.4, k * 0.8), F.n, 44 - k * 2, 0.8, 3 + k * 2.8 - k * 1.4 + 1.4 * k, { all: ctx.fuv('limestone'), bottom: false }, [0.95, 0.95, 0.92], 0.35);
    for (let i = 0; i < 12; i++) g.cyl(at(F, -16.5 + i * 3, 27.5, 3.2), 0.85, 0.75, 13.5, 10, ctx.fuv('limestone'), [1, 1, 0.97], null, 0.6);
    g.box(at(F, 0, 25.5, 16.7), F.n, 40, 3.4, 6.5, { all: ctx.fuv('limestone'), bottom: false }, [1, 1, 0.97], 0.6);
    ctx.chunks.get(F.s, 'mid', 'lm').panel(at(F, 0, 28.8, 17.4), F.n, 34, 1.4, ctx.luv('widener'), W1, 0.5);
    g.box(at(F, 0, 25.5, 20.1), F.n, 36, 2.2, 5, { all: ctx.fuv('limestone'), bottom: false }, [0.95, 0.95, 0.92], 0.5);
    ctx.lights.add(...at(F, 0, 30, 6), 1.0, 26);
    api.registerLandmark('Widener Library', V3(THREE, at(F, 0, 28, 10)));
  }
  // Memorial Church steeple in the Yard
  {
    const F = LF(ctx, 3800, -1, 75);
    if (footprintClear(ctx, F, 20, 40, 40)) { const H = block(ctx, 'far', F, 20, 40, 4, 'harvard2', { sides: 'brick', wash: 0.2 }); roof(ctx, 'far', F, 20, 40, H, 4); tower(ctx, 'far', F, at(F, 0, 16, H), { brickH: 5, spire: true, clock: false }); api.registerLandmark('Memorial Church', V3(THREE, at(F, 0, 16, 40))); }
  }
  // Harvard Square: brick plaza, Out of Town News kiosk, T headhouse
  {
    band(ctx, 3996, 4104, -1, ctx.HALF_W + 1.35, 50, K.BRICK, { dy: 0.17, step: 4 });
    const F = LF(ctx, 4040, -1, 29); const g = ctx.chunks.get(F.s, 'near', 'fac'), gl = ctx.chunks.get(F.s, 'near', 'lm');
    gl.box([F.x, F.yG, F.z], F.n, 10, 3.0, 4, { all: ctx.luv('canopy'), bottom: false, top: false }, [1.2, 1.1, 0.9], 0.3);
    for (const [n, w] of [[F.n, 10], [[-F.n[0], -F.n[1]], 10], [F.t, 4], [[-F.t[0], -F.t[1]], 4]]) gl.panel(add([F.x, F.yG + 3.0, F.z], n, (w === 10 ? 2 : 5) + 0.03), n, w, 0.9, ctx.luv('kiosk', w === 4 ? 0.25 : 0, 0, w === 4 ? 0.75 : 1, 1), W1, 0);
    g.box([F.x, F.yG + 3.9, F.z], F.n, 11, 0.35, 5, { all: ctx.fuv('copper'), bottom: false }, W1, 0.2);
    g.cyl([F.x, F.yG + 4.25, F.z], 6.2, 0.6, 1.3, 4, ctx.fuv('copper'), [0.9, 0.9, 0.9], null, 0.2);
    ctx.lights.add(F.x, F.yG + 2, F.z, 0.9, 10);
    api.registerLandmark('Out of Town News', V3(THREE, [F.x, F.yG + 3, F.z]));
    const T = LF(ctx, 4082, -1, 33);
    block(ctx, 'near', T, 14, 8, 1, 'harvard', { fh: 4.6, sides: 'brick', wash: 0.3 });
    gl.panel(at(T, 0, 4.05, 0), T.n, 8, 3.2, ctx.luv('canopy'), [1.2, 1.1, 0.95], 0.2);
    gl.panel(at(T, 0, 4.08, 3.4), T.n, 7, 1.1, ctx.luv('harvardT'), W1, 0);
    const p = at(T, -9, 3); tSign(ctx, T.s, p[0], T.yG, p[2], T.f, null);
    for (let i = 0; i < 26; i++) { const q = at(F, R.range(-30, 30), R.range(-14, 12)); ped(ctx, F.s, q[0], F.yG + 0.02, q[2], R() < 0.5 ? F.f : F.n, R.int(0, 7)); }
    for (let i = 0; i < 4; i++) { const q = at(F, -22 + i * 14, -10); gasLamp(ctx, F.s, q[0], F.yG, q[2]); }
  }
}
function roof(ctx, layer, F, w, dp, H, rise) {
  const g = ctx.chunks.get(F.s, layer, 'fac'); const uv = ctx.fuv('slate');
  const p = (a, b, y) => at(F, a, b, H + y);
  g.quad(p(-w / 2, dp / 2, 0), p(w / 2, dp / 2, 0), p(w / 2 - 1, 0, rise), p(-w / 2 + 1, 0, rise), uv, [0.8, 0.8, 0.8]);
  g.quad(p(w / 2, -dp / 2, 0), p(-w / 2, -dp / 2, 0), p(-w / 2 + 1, 0, rise), p(w / 2 - 1, 0, rise), uv, [0.8, 0.8, 0.8]);
  g.tri(p(-w / 2, -dp / 2, 0), p(-w / 2, dp / 2, 0), p(-w / 2 + 1, 0, rise), [uv[0], uv[1]], [uv[2], uv[1]], [uv[0], uv[3]], [0.8, 0.8, 0.8]);
  g.tri(p(w / 2, dp / 2, 0), p(w / 2, -dp / 2, 0), p(w / 2 - 1, 0, rise), [uv[0], uv[1]], [uv[2], uv[1]], [uv[0], uv[3]], [0.8, 0.8, 0.8]);
}

// ---------------- Beacon Hill / Downtown ----------------
function downtown(ctx) {
  const { THREE, api, R } = ctx;
  // ground for the State House frontage (no street row there)
  band(ctx, 4400, 4560, 1, ctx.HALF_W + 0.95, ctx.HALF_W + 1.35, K.GRANITE, { dy: 0.15 });
  band(ctx, 4400, 4560, 1, ctx.HALF_W + 1.35, 21, K.BRICK, { dy: 0.15 });
  band(ctx, 4400, 4560, 1, 21, 90, K.GRASS, { dy: 0.15, skirt: true, step: 6 });
  for (let s = 4404; s < 4556; s += 1) { const k = Math.round(s); const y = ctx.track.sample(s, 0).y + 0.15;
    if (k % 24 === 7) { const F = frame(ctx.track, s, 15.0); gasLamp(ctx, s, F.x, y, F.z); }
    if (k % 12 === 3) { const F = frame(ctx.track, s, 23.5); tree(ctx, s, F.x, y, F.z, R.int(0, 2), 1.25); } }
  // Massachusetts State House
  {
    const F = LF(ctx, 4462, 1, 34 + 18);
    const H = block(ctx, 'mid', F, 64, 36, 3, 'beaconhill', { fh: 5.6, sides: 'redbrick', wash: 0.4 });
    const g = ctx.chunks.get(F.s, 'far', 'fac');
    const W = ctx.fuv('white');
    g.box(at(F, 0, 18 + 3, 0), F.n, 32, 7.2, 6, { all: ctx.fuv('cream'), bottom: false }, W1, 0.7);
    for (let i = 0; i < 10; i++) g.cyl(at(F, -13.5 + i * 3, 23, 7.2), 0.62, 0.55, 9.4, 8, W, W1, null, 0.8);
    g.box(at(F, 0, 21, 16.6), F.n, 32, 2.0, 6.2, { all: W, bottom: false }, W1, 0.75);
    const pa = at(F, -16, 24.05, 18.6), pb = at(F, 16, 24.05, 18.6), pc = at(F, 0, 24.05, 24.5);
    g.tri(pa, pb, pc, [W[0], W[1]], [W[2], W[1]], [W[0], W[3]], W1, 0.8);
    g.quad(pb, at(F, 16, 18, 18.6), at(F, 0, 18, 24.5), pc, ctx.fuv('slate'), [0.7, 0.7, 0.7]);
    g.quad(at(F, -16, 18, 18.6), pa, pc, at(F, 0, 18, 24.5), ctx.fuv('slate'), [0.7, 0.7, 0.7]);
    const dc = at(F, 0, 2, H);
    g.cyl(dc, 10.5, 10.5, 3, 16, W, W1, null, 0.7);
    g.cyl([dc[0], dc[1] + 3, dc[2]], 9.2, 9.2, 4.2, 16, ctx.fuv('cream'), W1, null, 0.7);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.cyl([dc[0] + Math.cos(a) * 9.6, dc[1] + 3, dc[2] + Math.sin(a) * 9.6], 0.35, 0.35, 4.2, 6, W, W1, null, 0.8); }
    const yD = dc[1] + 7.2;
    g.dome([dc[0], yD, dc[2]], 9.4, 0.92, 22, 7, ctx.fuv('gold'), [1.15, 1.0, 0.75], 1.35);
    g.cyl([dc[0], yD + 8.5, dc[2]], 2.0, 2.0, 3.8, 8, W, W1, null, 0.9);
    g.dome([dc[0], yD + 12.3, dc[2]], 2.1, 1.1, 10, 3, ctx.fuv('gold'), [1.15, 1.0, 0.75], 1.3);
    g.cyl([dc[0], yD + 14.6, dc[2]], 0.5, 0.05, 2.6, 6, ctx.fuv('gold'), [1.2, 1.05, 0.8], null, 1.3);
    ctx.lights.add(dc[0], dc[1], dc[2], 1.0, 40);
    api.registerLandmark('Massachusetts State House', new THREE.Vector3(dc[0], yD + 6, dc[2]));
    const gm = ctx.chunks.get(F.s, 'near', 'misc');
    for (let k = -4; k < 4; k++) { const a = at(F, k * 8, 34.5), b = at(F, k * 8 + 8, 34.5); gm.quad([a[0], F.yG, a[2]], [b[0], F.yG, b[2]], [b[0], F.yG + 1.7, b[2]], [a[0], F.yG + 1.7, a[2]], ctx.muv('fence'), [0.6, 0.6, 0.6]); }
  }
  // Faneuil Hall + Quincy Market
  {
    const F = LF(ctx, 4686, 1, 26 + 12);
    const H = block(ctx, 'mid', F, 62, 24, 3, 'redbrick2', { fh: 4.4, sides: 'redbrick2', wash: 0.4 });
    roof(ctx, 'mid', F, 62, 24, H, 6);
    const g = ctx.chunks.get(F.s, 'mid', 'fac');
    const c = at(F, 0, 0, H + 5.2);
    g.box(c, F.n, 4, 3.4, 4, { all: ctx.fuv('white'), bottom: false }, W1, 0.8);
    g.cyl([c[0], c[1] + 3.4, c[2]], 1.6, 1.6, 3.2, 8, ctx.fuv('white'), W1, null, 0.8);
    g.dome([c[0], c[1] + 6.6, c[2]], 1.7, 1.2, 8, 3, ctx.fuv('gold'), [1.1, 1, 0.75], 1.0);
    ctx.chunks.get(F.s, 'mid', 'lm').panel(at(F, 0, 12.06, 9.5), F.n, 14, 1.8, ctx.luv('faneuil'), W1, 0.4);
    api.registerLandmark('Faneuil Hall', V3(THREE, c));
    const Q = LF(ctx, 4686, 1, 26 + 24 + 14 + 9);
    if (footprintClear(ctx, Q, 110, 18, 30)) {
      const Hq = block(ctx, 'far', Q, 110, 18, 3, 'granite', { fh: 4.0, sides: 'granite', wash: 0.35 });
      roof(ctx, 'far', Q, 110, 18, Hq, 4);
      const gq = ctx.chunks.get(Q.s, 'far', 'fac');
      const dc = at(Q, 0, 0, Hq + 3.2); gq.cyl(dc, 6.5, 6.5, 2.5, 12, ctx.fuv('granite'), W1, null, 0.4); gq.dome([dc[0], dc[1] + 2.5, dc[2]], 6.5, 0.8, 12, 4, ctx.fuv('copper'), W1, 0.3);
      ctx.chunks.get(Q.s, 'far', 'lm').panel(at(Q, 0, 9.06, 8.4), Q.n, 16, 2.0, ctx.luv('quincy'), W1, 0.4);
    }
  }
  // Downtown skyline (outside the loop, west of the Hill), Custom House tower, Zakim Bridge
  const g = ctx.chunks.get(4400, 'far', 'fac'), gl = ctx.chunks.get(4400, 'far', 'glow');
  const box = (x, z, w, d, h, id, rot) => {
    if (!ctx.clear(x, z, 80)) return false;
    const n = [Math.sin(rot), Math.cos(rot)]; const F = { x, z, n, t: [n[1], -n[0]], yG: 0, s: 4400, f: n };
    const fl = Math.round(h / 3.8);
    farBlock(ctx, 4400, F, w, d, fl, id, 0.0, 0.02);
    // all four faces with windows
    const bk = { ...F, n: [-n[0], -n[1]], t: [-n[1], n[0]] }; const c = add([x, 0, z], bk.n, d / 2 + 0.03);
    g.panel(c, bk.n, w, fl * 3.4, ctx.fuv(id, 0, 0, 1, Math.min(1, fl / 8)), W1, 0.02);
    if (R() < 0.5) gl.box([x, fl * 3.4, z], n, 0.8, 0.8, 0.8, { all: ctx.GLOW }, [3.2, 0.1, 0.05]);
    return true;
  };
  for (let i = 0; i < 70; i++) {
    const x = R.range(-1250, -820), z = R.range(-420, 320);
    if (Math.hypot(x + 1210, z - 240) < 300 || (z > 60 && x < -900)) continue;
    box(x, z, R.range(22, 40), R.range(22, 40), R.range(40, 190) * (Math.hypot(x + 1000, z + 60) < 160 ? 1.2 : 0.7), R.pick(['office', 'glass', 'glassblue', 'granite', 'limestone']), R.range(-0.3, 0.3));
  }
  // Custom House: granite tower, clock stage, pyramid top
  {
    const x = -840, z = -170; const n = [1, 0]; const F = { x, z, n, t: [0, -1], yG: 0, s: 4400 };
    farBlock(ctx, 4400, F, 40, 40, 5, 'granite', 0, 0.3);
    const gg = ctx.chunks.get(4400, 'far', 'fac');
    gg.box([x, 17, z], n, 16, 70, 16, { all: ctx.fuv('granite', 0, 0, 0.5, 1), bottom: false }, W1, 0.45);
    gg.box([x, 87, z], n, 17, 8, 17, { all: ctx.fuv('limestone'), bottom: false }, W1, 0.6);
    for (const nn of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.chunks.get(4400, 'far', 'lm').panel([x + nn[0] * 8.56, 88, z + nn[1] * 8.56], nn, 6.5, 6.5, ctx.luv('clock'), W1, 0.5);
    gg.cyl([x, 95, z], 12.2, 0.5, 14, 4, ctx.fuv('copper'), W1, null, 0.4);
    gl.box([x, 109, z], n, 0.8, 1, 0.8, { all: ctx.GLOW }, [3.2, 0.1, 0.05]);
    api.registerLandmark('Custom House Tower', new THREE.Vector3(x, 90, z));
  }
  // Zakim Bridge: inverted-Y towers, fan cables lit blue
  {
    const cx = -250, cz = 335, ang = 0.12; const ax = [Math.cos(ang), Math.sin(ang)], px = [-ax[1], ax[0]];
    const P = (u, v, y) => [cx + ax[0] * u + px[0] * v, y, cz + ax[1] * u + px[1] * v];
    const deckY = 22, half = 15;
    for (let u = -260; u < 260; u += 20) { const a = P(u, -half, deckY), b = P(u + 20, -half, deckY), c = P(u + 20, half, deckY), d = P(u, half, deckY); g.quad(a, b, c, d, ctx.fuv('concrete'), [0.6, 0.6, 0.6]); g.quad(P(u, -half, deckY - 2), P(u + 20, -half, deckY - 2), b, a, ctx.fuv('concrete'), [0.7, 0.7, 0.7], 0.2); g.quad(d, c, P(u + 20, half, deckY - 2), P(u, half, deckY - 2), ctx.fuv('concrete'), [0.7, 0.7, 0.7], 0.2); }
    const white = ctx.fuv('white');
    for (const u of [-130, 130]) {
      for (const v of [-half - 2, half + 2]) { beam(g, P(u, v * 1.15, 0), P(u, v, deckY), 3.2, white, [0.95, 0.97, 1.0], 0.9); beam(g, P(u, v, deckY), P(u, 0, 78), 2.6, white, [0.95, 0.97, 1.0], 0.9); }
      beam(g, P(u, 0, 78), P(u, 0, 105), 2.4, white, [0.95, 0.97, 1.0], 0.9);
      for (let k = 1; k <= 10; k++) for (const sgn of [-1, 1]) for (const v of [-half + 1, half - 1]) beam(gl, P(u, v * 0.2, 80 + k * 2.2), P(u + sgn * k * 11.5, v, deckY + 0.5), 0.28, ctx.GLOW, [0.35, 0.65, 2.6]);
      gl.box(P(u, 0, 105), [1, 0], 1, 1, 1, { all: ctx.GLOW }, [3.2, 0.1, 0.05]);
    }
    for (let u = -260; u < 260; u += 18) for (const v of [-half, half]) gl.box(P(u, v, deckY + 0.2), [1, 0], 0.4, 0.4, 0.4, { all: ctx.GLOW }, [0.6, 1.0, 3.0]);
    api.registerLandmark('Zakim Bridge', new THREE.Vector3(cx, 80, cz));
  }
}

// Painted wall ads on building flanks facing oncoming traffic, using the Boston ad cells.
function wallAds(ctx) {
  const { THREE, api } = ctx; let i = 0;
  const up = new THREE.Vector3(0, 1, 0);
  for (const L of ctx.flanks || []) {
    if (L.H < 11 || L.dp < 10) continue;
    if (i % 2 === 1) { i++; continue; }
    const w = Math.min(L.dp - 2, 11), h = w * 0.5;
    const F = frame(ctx.track, L.s - 0.06, L.side * (L.df + 1 + w / 2));
    const y = L.yG + Math.max(4.6, L.H - h - 1.6) + h / 2;
    const rv = new THREE.Vector3(F.r[0], 0, F.r[1]);
    api.adSigns.quad(new THREE.Vector3(F.x, y, F.z), rv, up, w, h, api.adUV('wide', api.adCell('wide', i++ >> 1)));
  }
}
