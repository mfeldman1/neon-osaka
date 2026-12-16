// Montréal near-road facades: Plateau triplexes, Old Montréal greystones, downtown glass.
// Built on the shared Builder (geometry.js) without modifying it; distant parcels keep the flat textured walls via LOD.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, edge } from '../geometry.js';

const GROUND = 3.9, CHUNK = 120, LOD_DISTANCE = 250;
const DARK = [0.035, 0.04, 0.045], IRON = [0.075, 0.08, 0.085], NONE = [0, 0, 0];
const PALETTE = ['#804738', '#a65d41', '#8a8f8c', '#b8b2a1', '#777d83', '#514843', '#a49e8b', '#60727a'];
const TRIM = [[0.07, 0.16, 0.11], [0.035, 0.035, 0.04], [0.22, 0.06, 0.06], [0.62, 0.58, 0.47], [0.3, 0.31, 0.3]];
const FRAMES = [[0.75, 0.73, 0.66], [0.75, 0.73, 0.66], [0.07, 0.16, 0.11], [0.22, 0.06, 0.06], [0.035, 0.035, 0.04]];
const LIGHTS = [[0.5, 0.33, 0.15], [0.58, 0.42, 0.22], [0.22, 0.3, 0.37], [0.42, 0.3, 0.17], [0.62, 0.5, 0.32]];
const linear = hex => new THREE.Color(hex).toArray();
const scale = (c, k) => c.map(v => v * k);

function seeded(n) {
  let seed = n >>> 0;
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function textures(api) {
  const brick = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#a9a39a'; c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 24; row++) for (let col = -1; col < 9; col++) {
      const v = (row * 31 + col * 57 + 11) % 23, x = col * 64 + (row % 2) * 32, y = row * 512 / 24;
      c.fillStyle = `rgb(${214 + v},${204 + v * 0.6},${196 + v * 0.4})`; c.fillRect(x + 2, y + 2, 60, 512 / 24 - 3);
    }
  });
  const stone = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#9a9c9c'; c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 4; row++) for (let col = -1; col < 3; col++) {
      const v = (row * 17 + col * 29 + 5) % 19, x = col * 256 + (row % 2) * 128, y = row * 128;
      c.fillStyle = `rgb(${212 + v},${214 + v},${212 + v})`; c.fillRect(x + 3, y + 3, 250, 122);
    }
    for (let i = 0; i < 2600; i++) { const g = 180 + (i * 37) % 60; c.fillStyle = `rgba(${g},${g},${g},0.35)`; c.fillRect((i * 193) % 512, (i * 271) % 512, 2, 2); }
  });
  const shop = api.makeCanvasTexture(1024, 256, c => {
    for (let k = 0; k < 4; k++) {
      c.save(); c.translate(k * 256, 0);
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, ['#fff1c8', '#ffd9a0', '#ffe8b8', '#d89a5c'][k]); g.addColorStop(1, ['#a8875a', '#7c5130', '#a8784a', '#4a2c1c'][k]);
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 4; j++) { c.fillStyle = '#fffbe8'; c.fillRect(20 + j * 60, 6, 36, 6); }
      if (k === 0 || k === 2) for (let shelf = 0; shelf < 4; shelf++) {
        c.fillStyle = '#5a4634'; c.fillRect(10, 60 + shelf * 44, 236, 6);
        for (let j = 0; j < 14; j++) { c.fillStyle = k === 2 ? ['#d9a45b', '#b8783d', '#ecc98b'][(j + shelf) % 3] : ['#d23b2f', '#f2c23a', '#3a7dbd', '#4f9a4b', '#f4f0e6'][(j * 3 + shelf) % 5]; c.fillRect(14 + j * 17, 34 + shelf * 44, 12, 26); }
      } else {
        c.fillStyle = k === 1 ? '#2c1d14' : '#1d120c'; c.fillRect(0, 150, 256, 106);
        c.fillStyle = '#6b4a30'; c.fillRect(0, 146, 256, 8);
        c.fillStyle = '#20302c'; c.fillRect(70, 40, 116, 60); c.fillStyle = '#f4ead0'; for (let j = 0; j < 4; j++) c.fillRect(80, 50 + j * 12, 60 + (j * 23) % 36, 4);
        if (k === 3) for (let j = 0; j < 16; j++) { c.fillStyle = ['#3d6b3a', '#8a3a28', '#c9a14a'][j % 3]; c.fillRect(8 + j * 15, 112, 8, 30); }
        c.fillStyle = 'rgba(20,12,8,0.85)'; for (const x of [40, 150, 205]) { c.beginPath(); c.arc(x, 128, 13, 0, Math.PI * 2); c.fill(); c.fillRect(x - 15, 140, 30, 50); }
      }
      c.restore();
    }
  });
  for (const t of [brick, stone]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); }
  return { brick, stone, shop };
}

function emissive(material, key, strength = 1, ambient = 0.28) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 windowLight; varying vec3 vMtlLight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMtlLight=windowLight;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMtlLight;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vMtlLight*${strength.toFixed(2)}+diffuseColor.rgb*${ambient.toFixed(2)};`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

function materialsFor(api) {
  const t = textures(api), fog = m => api.fogMaterial(m);
  return {
    brick: fog(emissive(new THREE.MeshStandardMaterial({ map: t.brick, vertexColors: true, roughness: 0.93 }), 'montreal-facade-brick')),
    stone: fog(emissive(new THREE.MeshStandardMaterial({ map: t.stone, vertexColors: true, roughness: 0.9 }), 'montreal-facade-stone')),
    plain: fog(emissive(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.2 }), 'montreal-facade-plain')),
    glass: fog(emissive(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.75, envMapIntensity: 0.9 }), 'montreal-facade-glass', 1, 0.1)),
    shop: fog(new THREE.MeshBasicMaterial({ map: t.shop, vertexColors: true })),
  };
}

// --- primitive helpers in edge space: u along the wall, y up, i inset (negative = toward the street)
function frameNormal(e, f) {
  const t0 = -e.n[1], t1 = e.n[0];
  if (Array.isArray(f)) return f;
  return { f: [e.n[0], 0, e.n[1]], b: [-e.n[0], 0, -e.n[1]], l: [-t0, 0, -t1], r: [t0, 0, t1], t: [0, 1, 0], d: [0, -1, 0] }[f];
}
function q(B, e, P, f, color, light = NONE) {
  if (!P.every(v => v.every(Number.isFinite))) return;
  const start = B.uv.length;
  B.quad(...P.map(([u, y, i]) => e.point(u, y, i)), frameNormal(e, f), 1, 1, color, light);
  if (B.uv.length === start) return;
  const uv = P.flatMap(([u, y, i]) => f === 'l' || f === 'r' ? [i, y] : f === 't' || f === 'd' ? [u, i] : [u, y + (Array.isArray(f) ? i : 0)]);
  B.uv.data.set(uv, start);
}
function box(B, e, u0, u1, y0, y1, i0, i1, color, faces = 'flrtd', light = NONE) {
  if (!(u1 - u0 >= 0.002 && y1 - y0 >= 0.002 && i1 - i0 >= 0.002)) return;
  if (faces.includes('f')) q(B, e, [[u0, y0, i0], [u1, y0, i0], [u1, y1, i0], [u0, y1, i0]], 'f', color, light);
  if (faces.includes('b')) q(B, e, [[u0, y0, i1], [u1, y0, i1], [u1, y1, i1], [u0, y1, i1]], 'b', color, light);
  if (faces.includes('l')) q(B, e, [[u0, y0, i0], [u0, y0, i1], [u0, y1, i1], [u0, y1, i0]], 'l', scale(color, 0.8), light);
  if (faces.includes('r')) q(B, e, [[u1, y0, i0], [u1, y0, i1], [u1, y1, i1], [u1, y1, i0]], 'r', scale(color, 0.8), light);
  if (faces.includes('t')) q(B, e, [[u0, y1, i0], [u1, y1, i0], [u1, y1, i1], [u0, y1, i1]], 't', scale(color, 1.08), light);
  if (faces.includes('d')) q(B, e, [[u0, y0, i0], [u1, y0, i0], [u1, y0, i1], [u0, y0, i1]], 'd', scale(color, 0.55), light);
}
function wall(B, e, u0, u1, y0, y1, holes, color) {
  const ys = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let k = 0; k < ys.length - 1; k++) {
    const a = ys[k], b = ys[k + 1];
    const cut = holes.filter(h => h.y0 <= a && h.y1 >= b).sort((m, n) => m.u0 - n.u0);
    let u = u0;
    for (const h of cut) { if (h.u0 > u) q(B, e, [[u, a, 0], [h.u0, a, 0], [h.u0, b, 0], [u, b, 0]], 'f', color); u = Math.max(u, h.u1); }
    if (u < u1) q(B, e, [[u, a, 0], [u1, a, 0], [u1, b, 0], [u, b, 0]], 'f', color);
  }
}
function reveals(B, e, h, depth, color) {
  q(B, e, [[h.u0, h.y0, 0], [h.u0, h.y0, depth], [h.u0, h.y1, depth], [h.u0, h.y1, 0]], 'r', color);
  q(B, e, [[h.u1, h.y0, 0], [h.u1, h.y0, depth], [h.u1, h.y1, depth], [h.u1, h.y1, 0]], 'l', color);
  q(B, e, [[h.u0, h.y1, 0], [h.u1, h.y1, 0], [h.u1, h.y1, depth], [h.u0, h.y1, depth]], 'd', color);
  q(B, e, [[h.u0, h.y0, 0], [h.u1, h.y0, 0], [h.u1, h.y0, depth], [h.u0, h.y0, depth]], 't', color);
}
function prism(B, cx, y0, y1, cz, r, color, sides = 8) {
  for (let k = 0; k < sides; k++) {
    const a = k / sides * Math.PI * 2, b = (k + 1) / sides * Math.PI * 2, m = (a + b) / 2;
    const p = t => [cx + Math.cos(t) * r, cz + Math.sin(t) * r];
    const [ax, az] = p(a), [bx, bz] = p(b);
    B.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [Math.cos(m), 0, Math.sin(m)], 1, 1, scale(color, 0.75 + 0.25 * Math.cos(m)));
    B.triangle([cx, y1, cz], [ax, y1, az], [bx, y1, bz], [0, 1, 0], [[0, 0], [1, 0], [1, 1]], color, NONE);
  }
}

// --- facade pieces
function windowUnit(F, e, h, o) {
  const depth = o.depth ?? 0.24;
  reveals(o.wallB, e, h, depth, scale(o.wallColor, 0.42));
  const light = o.lit ? o.light : NONE;
  q(F.glass, e, [[h.u0, h.y0, depth], [h.u1, h.y0, depth], [h.u1, h.y1, depth], [h.u0, h.y1, depth]], 'f', o.lit ? [0.2, 0.18, 0.15] : [0.05, 0.06, 0.07], light);
  if (o.lit && o.blind) q(F.plain, e, [[h.u0, h.y1 - o.blind, depth - 0.02], [h.u1, h.y1 - o.blind, depth - 0.02], [h.u1, h.y1, depth - 0.02], [h.u0, h.y1, depth - 0.02]], 'f', [0.3, 0.26, 0.2], scale(o.light, 0.6));
  const fr = o.frame, w = 0.055, fi = depth - 0.07;
  box(F.plain, e, h.u0, h.u1, h.y1 - w, h.y1, fi, depth, fr, 'fd');
  box(F.plain, e, h.u0, h.u0 + w, h.y0, h.y1, fi, depth, fr, 'fr');
  box(F.plain, e, h.u1 - w, h.u1, h.y0, h.y1, fi, depth, fr, 'fl');
  if (h.u1 - h.u0 > 0.95) box(F.plain, e, (h.u0 + h.u1) / 2 - w / 2, (h.u0 + h.u1) / 2 + w / 2, h.y0, h.y1, fi, depth, fr, 'flr');
  const transom = h.y1 - (h.y1 - h.y0) * 0.28;
  box(F.plain, e, h.u0, h.u1, transom - w / 2, transom + w / 2, fi, depth, fr, 'ftd');
  if (o.sill) box(o.sill.B, e, h.u0 - 0.08, h.u1 + 0.08, h.y0 - 0.11, h.y0, -0.1, 0.02, o.sill.color, 'flrtd');
  if (o.lintel) box(o.lintel.B, e, h.u0 - 0.1, h.u1 + 0.1, h.y1, h.y1 + o.lintel.h, -o.lintel.p, 0.02, o.lintel.color, 'flrtd');
  if (o.keystone) box(o.lintel.B, e, (h.u0 + h.u1) / 2 - 0.13, (h.u0 + h.u1) / 2 + 0.13, h.y1 - 0.05, h.y1 + o.lintel.h + 0.12, -o.lintel.p - 0.06, 0.02, scale(o.lintel.color, 1.05), 'flrtd');
}

function shopfront(F, e, h, variant, o) {
  const depth = 1.45, inner = scale([0.16, 0.12, 0.09], 1);
  reveals(F.plain, e, h, depth, inner);
  q(F.plain, e, [[h.u0, h.y1 - 0.01, 0.12], [h.u1, h.y1 - 0.01, 0.12], [h.u1, h.y1 - 0.01, depth], [h.u0, h.y1 - 0.01, depth]], 'd', [0.5, 0.42, 0.3], [0.35, 0.27, 0.16]);
  const tiles = Math.max(1, Math.round((h.u1 - h.u0) / 2.6)), tw = (h.u1 - h.u0) / tiles;
  for (let k = 0; k < tiles; k++) {
    const a = h.u0 + k * tw, b = a + tw, cell = (variant + k) % 4;
    F.shop.tile(e.point(a, h.y0, depth), e.point(b, h.y0, depth), e.point(b, h.y1, depth), e.point(a, h.y1, depth), frameNormal(e, 'f'), [cell / 4 + 0.003, 0.003, (cell + 1) / 4 - 0.003, 0.997]);
  }
  const fr = o.frame, w = 0.07;
  for (let k = 0; k <= tiles * 2; k++) {
    const u = Math.min(h.u1 - w, Math.max(h.u0, h.u0 + k * tw / 2 - w / 2));
    box(F.plain, e, u, u + w, h.y0, h.y1, 0.1, 0.18, fr, 'flr');
  }
  box(F.plain, e, h.u0, h.u1, h.y1 - 0.55, h.y1 - 0.48, 0.1, 0.18, fr, 'ftd');
  box(F.plain, e, h.u0, h.u1, h.y0, h.y0 + 0.08, 0.1, 0.18, fr, 'ft');
  if (o.door) { // recessed glazed door in the last bay
    const a = h.u1 - tw / 2 + 0.12, b = h.u1 - 0.12;
    box(F.plain, e, a, b, h.y0, h.y1 - 0.58, 0.55, 0.62, [0.12, 0.08, 0.06], 'f');
    q(F.glass, e, [[a + 0.12, h.y0 + 0.9, 0.54], [b - 0.12, h.y0 + 0.9, 0.54], [b - 0.12, h.y1 - 0.75, 0.54], [a + 0.12, h.y1 - 0.75, 0.54]], 'f', [0.2, 0.18, 0.15], [0.45, 0.33, 0.18]);
  }
}

function balcony(F, e, u0, u1, y, depth, railColor, posts) {
  box(F.plain, e, u0, u1, y - 0.14, y, -depth, -0.01, [0.32, 0.31, 0.29], 'flrtd');
  box(F.plain, e, u0, u1, y + 0.95, y + 1.0, -depth, -depth + 0.05, railColor, 'ftd');
  box(F.plain, e, u0, u1, y + 0.08, y + 0.12, -depth, -depth + 0.04, railColor, 'ft');
  for (const u of [u0, u1 - 0.05]) box(F.plain, e, u, u + 0.05, y + 0.95, y + 1.0, -depth, -0.02, railColor, 'flrt');
  for (let u = u0 + 0.14; u < u1 - 0.08; u += 0.14) q(F.plain, e, [[u, y + 0.12, -depth + 0.02], [u + 0.022, y + 0.12, -depth + 0.02], [u + 0.022, y + 0.95, -depth + 0.02], [u, y + 0.95, -depth + 0.02]], 'f', railColor);
  for (const side of [u0, u1]) for (let i = -depth + 0.16; i < -0.08; i += 0.16) q(F.plain, e, [[side, y + 0.12, i], [side, y + 0.12, i + 0.022], [side, y + 0.95, i + 0.022], [side, y + 0.95, i]], side === u0 ? 'l' : 'r', railColor);
  if (posts) for (const u of [u0 + 0.05, u1 - 0.15]) box(F.plain, e, u, u + 0.1, posts, y - 0.14, -depth + 0.05, -depth + 0.15, railColor, 'flr');
}

function staircase(F, e, uTop, dir, y0, y1, color) {
  const steps = Math.round((y1 - y0) / 0.24), rise = (y1 - y0) / steps, run = 0.25, i0 = -1.2, i1 = -0.2;
  const uAt = k => uTop - dir * (steps - k) * run;
  for (let k = 1; k <= steps; k++) {
    const a = Math.min(uAt(k - 1), uAt(k)), b = Math.max(uAt(k - 1), uAt(k)), y = y0 + k * rise;
    box(F.plain, e, a, b, y - 0.04, y, i0, i1, color, 'ftd');
    if (k % 2 === 0) q(F.plain, e, [[(a + b) / 2, y, i0 + 0.03], [(a + b) / 2 + 0.025, y, i0 + 0.03], [(a + b) / 2 + 0.025, y + 0.92, i0 + 0.03], [(a + b) / 2, y + 0.92, i0 + 0.03]], 'f', color);
  }
  const uBottom = uAt(0), slope = (top, bottom, i, f) => q(F.plain, e, [[uBottom, y0 + bottom, i], [uTop, y1 + bottom, i], [uTop, y1 + top, i], [uBottom, y0 + top, i]], f, color);
  slope(0.12, -0.2, i0, 'f');
  slope(1.0, 0.94, i0 + 0.02, 'f');
  const nrm = (() => { const len = Math.hypot(rise, run); return [0, run / len, 0]; })();
  q(F.plain, e, [[uBottom, y0 + 1.0, i0 - 0.02], [uTop, y1 + 1.0, i0 - 0.02], [uTop, y1 + 1.0, i0 + 0.04], [uBottom, y0 + 1.0, i0 + 0.04]], nrm[1] ? [0, 1, 0] : 't', color);
  box(F.plain, e, Math.min(uBottom, uBottom - dir * 0.08), Math.max(uBottom, uBottom - dir * 0.08), y0, y0 + 1.05, i0 - 0.02, i0 + 0.06, color, 'flr');
}

function cornice(F, e, u0, u1, y, o) {
  const { B, color, depth = 0.55, brackets = true, dentils = false } = o;
  box(B, e, u0, u1, y - 0.55, y - 0.25, -0.12, 0, scale(color, 0.95), 'ftd');
  box(B, e, u0, u1, y - 0.25, y, -depth, 0, color, 'flrtd');
  if (brackets) for (let u = u0 + 0.35; u < u1 - 0.2; u += 0.95) box(B, e, u, u + 0.14, y - 0.75, y - 0.25, -depth + 0.08, 0, scale(color, 0.9), 'flrd');
  if (dentils) for (let u = u0 + 0.12; u < u1 - 0.1; u += 0.3) box(B, e, u, u + 0.14, y - 0.4, y - 0.25, -0.26, -0.12, scale(color, 0.9), 'fld');
}

function rooftop(F, B, x0, x1, z0, z1, y, random, kind) {
  const w = x1 - x0, d = z1 - z0; if (w < 3 || d < 3) return;
  const at = (fx, fz) => [x0 + w * fx, z0 + d * fz];
  const [hx, hz] = at(0.2 + random() * 0.2, 0.55); B.plain.box(hx, y + 1.1, hz, 1.6, 2.2, 1.8, [0.45, 0.44, 0.4]);
  const units = 1 + Math.floor(random() * (kind === 'downtown' ? 4 : 2));
  for (let k = 0; k < units; k++) {
    const [ax, az] = at(0.55 + k * 0.1, 0.3 + (k % 2) * 0.3);
    B.plain.box(ax, y + 0.5, az, 1.2, 1.0, 0.9, [0.62, 0.64, 0.62]);
    B.plain.box(ax, y + 1.02, az, 0.7, 0.04, 0.7, [0.1, 0.1, 0.11]);
  }
  if (kind !== 'plateau' || random() < 0.35) {
    const [tx, tz] = at(0.75, 0.75);
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) B.plain.box(tx + dx, y + 0.9, tz + dz, 0.12, 1.8, 0.12, IRON);
    prism(B.plain, tx, y + 1.8, y + 4.2, tz, 1.15, kind === 'greystone' ? [0.32, 0.22, 0.14] : [0.55, 0.56, 0.54]);
  }
  if (kind !== 'downtown') { const [cx, cz] = at(0.08, 0.2); (kind === 'plateau' ? B.brick : B.stone).box(cx, y + 0.9, cz, 0.7, 1.8, 0.6, kind === 'plateau' ? linear('#7a4434') : [0.6, 0.6, 0.58]); }
  const [mx, mz] = at(0.9, 0.3), mh = kind === 'downtown' ? 9 : 4 + random() * 3;
  B.plain.box(mx, y + mh / 2, mz, 0.09, mh, 0.09, IRON);
  for (let k = 1; k < 4; k++) B.plain.box(mx, y + mh * (0.55 + k * 0.12), mz, 1.1 - k * 0.2, 0.04, 0.04, IRON);
}

function upperFloors(F, e, L, rows, o, random) {
  for (const [y, fh, k] of rows) {
    const bays = Math.max(2, Math.round(L / o.bay)), bw = L / bays, holes = [];
    for (let j = 0; j < bays; j++) {
      const c = (j + 0.5) * bw, ww = Math.min(bw * 0.58, o.width);
      const door = o.doors?.(k, j);
      holes.push({ u0: c - ww / 2, u1: c + ww / 2, y0: door ? y + 0.08 : y + o.sill, y1: Math.min(y + fh - 0.3, y + o.sill + o.height), door });
    }
    wall(o.wallB, e, 0, L, y, y + fh, holes, o.wallColor);
    for (const h of holes) {
      const lit = random() < 0.48;
      windowUnit(F, e, h, { ...o, lit, light: LIGHTS[Math.floor(random() * LIGHTS.length)], blind: lit && random() < 0.4 ? (h.y1 - h.y0) * (0.2 + random() * 0.4) : 0, sill: h.door ? null : o.sillSpec });
    }
    if (o.band) box(o.band.B, e, 0, L, y - 0.06, y + 0.1, -o.band.p, 0, o.band.color, 'ftd');
  }
}

export function createMontrealFacades(api) {
  const { THREE: T, track, scene } = api;
  const mats = materialsFor(api), stats = { buildings: 0, triangles: 0, droppedTriangles: 0, chunks: 0 };
  const chunks = new Map(), up = new T.Vector3(0, 1, 0);
  function chunkFor(s) {
    const bin = Math.floor(s / CHUNK);
    let chunk = chunks.get(bin);
    if (!chunk) {
      const origin = track.sample((bin + 0.5) * CHUNK).clone(); origin.y = 0;
      chunk = { bin, origin, far: [], B: { brick: new Builder(stats), stone: new Builder(stats), plain: new Builder(stats), glass: new Builder(stats), shop: new Builder(stats) } };
      chunks.set(bin, chunk);
    }
    return chunk;
  }
  function add(p) {
    const { a, b, c, d, side, s0, s1, height, floors, skin, serial } = p;
    const mid = (s0 + s1) / 2, chunk = chunkFor(mid), B = chunk.B;
    const random = seeded(serial * 7919 + (side > 0 ? 104729 : 0) + Math.round(mid * 13));
    const center = a.clone().add(b).multiplyScalar(0.5), n = track.sample(mid).sub(center).setY(0).normalize();
    const rot = Math.atan2(n.x, n.z), lx = new T.Vector3(Math.cos(rot), 0, -Math.sin(rot));
    const startIsA = lx.dot(b.clone().sub(a)) > 0, O = startIsA ? a : b;
    const local = v => { const dv = v.clone().sub(O); return [dv.dot(lx), dv.dot(n)]; };
    const L = local(startIsA ? b : a)[0], K0 = local(startIsA ? d : c), K1 = local(startIsA ? c : d);
    const cham0 = startIsA ? p.chamferS0 : p.chamferS1, cham1 = startIsA ? p.chamferS1 : p.chamferS0;
    for (const builder of Object.values(B)) builder.place({ x: O.x, z: O.z, rot }, chunk.origin);
    const y0 = Math.min(a.y, b.y), top = y0 + height;
    const style = mid > 2750 || mid < 500 ? 'greystone' : mid > 800 && mid < 1450 ? 'downtown' : 'plateau';
    const stoneSkin = [2, 3, 6].includes(skin) || style === 'greystone';
    const wallB = style === 'downtown' ? B.plain : stoneSkin ? B.stone : B.brick;
    const wallColor = style === 'downtown' ? scale(linear(PALETTE[skin]), 0.9) : scale(linear(PALETTE[skin]), stoneSkin ? 1.2 : 1.3);
    const trim = TRIM[Math.floor(random() * TRIM.length)], frame = FRAMES[Math.floor(random() * FRAMES.length)];
    const stoneTrim = { B: B.stone, color: [0.68, 0.67, 0.63] };
    const clear = (u, i, r) => { const [x, z] = [u, -i]; const w = O.clone().addScaledVector(lx, x).addScaledVector(n, z); return api.clearOfTrack(w.x, w.z, r); };
    // footprint edges (outward normals): front plus optional chamfered returns
    const cut = 1.7, toward = (k, len) => { const l = Math.hypot(k[0], k[1]); return [k[0] / l * len, k[1] / l * len]; };
    let f0 = [0, 0], f1 = [L, 0];
    const extra = [];
    if (cham0 && L > 8) { const q0 = toward(K0, cut); f0 = [cut, 0]; extra.push(edge([cut, 0], q0), edge(q0, K0)); }
    if (cham1 && L > 8) { const k = [K1[0] - L, K1[1]], q1 = toward(k, cut); f1 = [L - cut, 0]; extra.push(edge([L, 0].map((v, j) => v + q1[j]), [L - cut, 0]), edge(K1, [L + q1[0], q1[1]])); }
    const front = edge(f1, f0), FL = front.length;
    const fh = (height - GROUND) / Math.max(1, floors - 1);
    const rows = []; for (let k = 1; k < floors; k++) rows.push([y0 + GROUND + (k - 1) * fh, fh, k]);
    stats.buildings++;

    // ground floor
    const gl = { u0: 0.45, u1: FL - 0.45, y0: y0 + 0.45, y1: y0 + 2.7 };
    const stairs = style === 'plateau' && skin < 2 && serial % 3 === 0 && FL > 8;
    if (stairs) {
      const doorA = { u0: FL * 0.62, u1: FL * 0.62 + 1.1, y0: y0 + 0.05, y1: y0 + 2.5 }, win = { u0: 0.6, u1: 2.1, y0: y0 + 0.9, y1: y0 + 2.5 };
      wall(wallB, front, 0, FL, y0 - 0.3, y0 + GROUND, [doorA, win], wallColor);
      windowUnit(B, front, win, { wallB, wallColor, frame, lit: random() < 0.6, light: LIGHTS[0], sillSpec: null, sill: stoneTrim });
      windowUnit(B, front, doorA, { wallB, wallColor, frame: trim, lit: true, light: [0.3, 0.2, 0.1], depth: 0.3 });
    } else {
      wall(wallB, front, 0, FL, y0 - 0.3, y0 + GROUND, [gl], wallColor);
      shopfront(B, front, gl, serial, { frame: style === 'downtown' ? [0.18, 0.2, 0.22] : trim, door: true });
      box(style === 'downtown' ? B.plain : B.stone, front, 0, FL, y0 - 0.3, y0 + 0.45, -0.06, 0, style === 'downtown' ? [0.2, 0.21, 0.22] : [0.5, 0.5, 0.48], 'ft');
    }
    box(B.plain, front, 0, FL, y0 + GROUND - 0.08, y0 + GROUND + 0.12, -0.22, 0, style === 'downtown' ? [0.16, 0.17, 0.18] : trim, 'flrtd');

    if (style === 'plateau') {
      const balconies = stairs || random() < 0.4, bu0 = stairs ? FL * 0.5 : FL * 0.15, bu1 = FL * 0.92;
      upperFloors(B, front, FL, rows, { wallB, wallColor, frame, bay: 3.1, width: 1.3, sill: 0.8, height: Math.min(1.9, fh - 1.1),
        sillSpec: stoneTrim, lintel: { B: stoneSkin ? B.stone : B.brick, color: stoneSkin ? [0.7, 0.7, 0.67] : scale(wallColor, 0.85), h: 0.16, p: 0.03 },
        doors: balconies ? (k, j) => { const bays = Math.max(2, Math.round(FL / 3.1)), c = (j + 0.5) * FL / bays; return c > bu0 && c < bu1 && j % 2 === (stairs ? 1 : 0); } : null }, random);
      if (balconies) for (const [y, , k] of rows) if (clear((bu0 + bu1) / 2, -1.3, (bu1 - bu0) / 2)) balcony(B, front, bu0, bu1, y + 0.02, 1.25, IRON, stairs && k === 1 ? y0 : 0);
      if (stairs && clear(bu0 - 2, -1, 2.5)) staircase(B, front, bu0, 1, y0, y0 + GROUND + 0.02, IRON);
      wall(wallB, front, 0, FL, top - 0.05, top + 0.55, [], wallColor);
      cornice(B, front, -0.05, FL + 0.05, top + 0.6, { B: B.plain, color: trim, depth: 0.5, brackets: true });
    } else if (style === 'greystone') {
      const mansard = floors >= 4 && random() < 0.55, walled = mansard ? rows.slice(0, -1) : rows;
      upperFloors(B, front, FL, walled, { wallB, wallColor, frame: FRAMES[0], bay: 2.9, width: 1.2, sill: 0.75, height: Math.min(2.05, fh - 1.0), depth: 0.32,
        sillSpec: stoneTrim, lintel: { B: B.stone, color: [0.74, 0.74, 0.71], h: 0.28, p: 0.08 }, keystone: true, band: { B: B.stone, p: 0.12, color: [0.7, 0.7, 0.67] } }, random);
      const bays = Math.max(2, Math.round(FL / 2.9));
      for (let j = 0; j <= bays; j++) { const u = j * FL / bays; box(B.stone, front, Math.max(0, u - 0.2), Math.min(FL, u + 0.2), y0 + GROUND + 0.12, (mansard ? top - fh : top) - 0.6, -0.12, 0, scale(wallColor, 1.05), 'flr'); }
      const piers = Math.max(1, Math.round(FL / 3)); for (let j = 0; j <= piers; j++) { const u = j * FL / piers; box(B.stone, front, Math.max(0, u - 0.25), Math.min(FL, u + 0.25), y0, y0 + GROUND - 0.1, -0.1, 0, scale(wallColor, 0.95), 'flrt'); }
      const ct = mansard ? top - fh : top;
      if (mansard) {
        const ym = ct + 0.05, dy = top - ym, di = 1.6, len = Math.hypot(dy, di), nn = [front.n[0] * dy / len, di / len, front.n[1] * dy / len];
        q(B.plain, front, [[0, ym, 0.1], [FL, ym, 0.1], [FL, top, di], [0, top, di]], nn, [0.17, 0.3, 0.26]);
        for (let j = 0; j < bays; j++) {
          const c0 = (j + 0.5) * FL / bays, h = { u0: c0 - 0.55, u1: c0 + 0.55, y0: ym + 0.55, y1: top - 0.45 };
          const i0 = 0.35;
          q(B.plain, front, [[c0 - 0.75, ym + 0.35, i0], [c0 + 0.75, ym + 0.35, i0], [c0 + 0.75, top - 0.25, i0], [c0 - 0.75, top - 0.25, i0]], 'f', [0.6, 0.6, 0.57]);
          windowUnit(B, front, { ...h }, { wallB: B.plain, wallColor: [0.6, 0.6, 0.57], frame: FRAMES[0], lit: random() < 0.5, light: LIGHTS[1], depth: 0.12 });
          for (const [u, f] of [[c0 - 0.75, 'l'], [c0 + 0.75, 'r']]) q(B.plain, front, [[u, ym + 0.35, i0], [u, top - 0.25, i0], [u, top - 0.25, di], [u, ym + 0.35, di]], f, [0.15, 0.27, 0.23]);
          const ridge = top + 0.35;
          for (const sgn of [-1, 1]) {
            const ux = c0 + sgn * 0.85, ny = 0.85, nx = ridge - (top - 0.3), l = Math.hypot(nx, ny);
            const t0 = -front.n[1], t1 = front.n[0];
            B.plain.quad(front.point(c0, ridge, i0 - 0.12), front.point(ux, top - 0.3, i0 - 0.12), front.point(ux, top - 0.3, di), front.point(c0, ridge, di), [t0 * sgn * nx / l, ny / l, t1 * sgn * nx / l], 1, 1, [0.17, 0.3, 0.26]);
          }
          B.plain.triangle(front.point(c0 - 0.75, top - 0.25, i0), front.point(c0 + 0.75, top - 0.25, i0), front.point(c0, ridge - 0.08, i0), [front.n[0], 0, front.n[1]], [[0, 0], [1, 0], [0.5, 1]], [0.6, 0.6, 0.57], NONE);
        }
      } else {
        for (let u = 0.3; u < FL - 0.2; u += 0.5) box(B.stone, front, u, u + 0.16, top + 0.1, top + 0.85, -0.25, -0.09, [0.7, 0.7, 0.67], 'flr');
        box(B.stone, front, 0, FL, top + 0.85, top + 1.0, -0.3, 0, [0.72, 0.72, 0.69], 'flrtd');
      }
      cornice(B, front, -0.05, FL + 0.05, ct + 0.1, { B: B.stone, color: [0.74, 0.74, 0.71], depth: 0.65, brackets: !mansard, dentils: true });
    } else {
      const curtain = skin !== 4, setback = floors >= 5, glassRows = setback ? rows.slice(0, -1) : rows;
      const cw = 1.5, cols = Math.max(2, Math.round(FL / cw)), cwid = FL / cols, roomLight = () => random() < 0.5 ? LIGHTS[2 + Math.floor(random() * 3)] : NONE;
      for (const [y, fhh] of glassRows) {
        for (let j = 0; j < cols; j++) {
          const u0 = j * cwid, u1 = u0 + cwid, l = roomLight();
          if (curtain) q(B.glass, front, [[u0, y + 0.35, 0], [u1, y + 0.35, 0], [u1, y + fhh - 0.25, 0], [u0, y + fhh - 0.25, 0]], 'f', l === NONE ? [0.06, 0.08, 0.1] : [0.12, 0.13, 0.14], l);
          else if (j % 2 === 0) { const h = { u0: u0 + 0.25, u1: u0 + 2 * cwid - 0.25, y0: y + 0.35, y1: y + fhh - 0.25 }; if (h.u1 <= FL) { wall(B.plain, front, u0, Math.min(FL, u0 + 2 * cwid), y, y + fhh, [h], wallColor); windowUnit(B, front, h, { wallB: B.plain, wallColor, frame: [0.1, 0.1, 0.11], lit: l !== NONE, light: l, depth: 0.45 }); } else wall(B.plain, front, u0, FL, y, y + fhh, [], wallColor); }
        }
        box(B.plain, front, 0, FL, y - 0.25, y + 0.35, curtain ? -0.14 : -0.3, 0, curtain ? [0.12, 0.14, 0.16] : scale(wallColor, 1.1), 'ftd');
      }
      const glassTop = glassRows.length ? glassRows.at(-1)[0] + glassRows.at(-1)[1] : y0 + GROUND;
      for (let j = 0; j <= cols; j++) { const u = Math.min(FL - 0.08, j * cwid); box(B.plain, front, u, u + 0.08, y0 + GROUND + 0.12, glassTop - 0.25, curtain ? -0.18 : -0.32, 0, curtain ? [0.2, 0.22, 0.24] : scale(wallColor, 1.15), 'flr'); }
      if (setback) {
        const [y, fhh] = rows.at(-1), si = 2.0;
        box(B.plain, front, 0, FL, y - 0.25, y + 0.05, -0.14, si, [0.3, 0.31, 0.32], 'ft');
        for (let j = 0; j < cols; j++) { const u0 = j * cwid, l = roomLight(); q(B.glass, front, [[u0, y + 0.05, si], [u0 + cwid, y + 0.05, si], [u0 + cwid, y + fhh, si], [u0, y + fhh, si]], 'f', [0.08, 0.1, 0.12], l); box(B.plain, front, u0, u0 + 0.06, y + 0.05, y + fhh, si - 0.08, si, [0.2, 0.22, 0.24], 'f'); }
        box(B.plain, front, 0, FL, y + 1.0, y + 1.06, -0.1, -0.04, [0.6, 0.62, 0.62], 'ftd');
        q(B.glass, front, [[0, y + 0.05, -0.06], [FL, y + 0.05, -0.06], [FL, y + 1.0, -0.06], [0, y + 1.0, -0.06]], 'f', [0.2, 0.24, 0.26], NONE);
        box(B.plain, front, 0, FL, top - 0.05, top + 0.25, -0.2, si, [0.25, 0.26, 0.27], 'ftd');
      } else box(B.plain, front, 0, FL, top - 0.05, top + 0.7, -0.15, 0.1, [0.2, 0.21, 0.22], 'flrt');
    }
    // chamfer returns and side facades at block ends
    for (const e of extra) {
      const len = e.length, holes = [];
      for (const [y, fhh] of rows) for (let u = 0.9; u + 1.1 < len - 0.4; u += 2.8) holes.push({ u0: u, u1: u + 1.1, y0: y + 0.8, y1: y + Math.min(2.6, fhh - 0.35) });
      if (len > 2.4) holes.push({ u0: len / 2 - 0.6, u1: len / 2 + 0.6, y0: y0 + 0.05, y1: y0 + 2.6 });
      wall(wallB, e, 0, len, y0 - 0.3, top, holes, wallColor);
      for (const h of holes) windowUnit(B, e, h, { wallB, wallColor, frame, lit: random() < 0.5, light: LIGHTS[1], sill: h.y0 > y0 + 1 ? stoneTrim : null });
    }
    // roof
    const zBack = Math.max(K0[1], K1[1]);
    rooftop(B, B, 1.2, L - 1.2, zBack + 1.5, -2.2, top + (style === 'greystone' ? 0.0 : 0), random, style);
    chunk.far.push(...p.far);
  }
  function finish() {
    for (const chunk of chunks.values()) {
      const lod = new T.LOD(); lod.position.copy(chunk.origin); lod.name = `montreal-facades-${chunk.bin}`;
      const near = new T.Group(), far = new T.Group();
      for (const [key, builder] of Object.entries(chunk.B)) { const mesh = builder.finish(mats[key], `montreal-facade-${key}-${chunk.bin}`); if (mesh) near.add(mesh); }
      if (chunk.far.length) {
        for (const g of chunk.far) g.translate(-chunk.origin.x, 0, -chunk.origin.z);
        const mesh = new T.Mesh(mergeGeometries(chunk.far), p.wallsMaterial); mesh.name = `montreal-facade-flat-${chunk.bin}`; far.add(mesh);
        for (const g of chunk.far) g.dispose();
      }
      lod.addLevel(near, 0); lod.addLevel(far, LOD_DISTANCE); scene.add(lod); stats.chunks++;
    }
    scene.userData.montrealFacadeStats = stats;
    return stats;
  }
  const p = { wallsMaterial: null };
  return { add, finish, setFlatMaterial(m) { p.wallsMaterial = m; }, stats };
}
