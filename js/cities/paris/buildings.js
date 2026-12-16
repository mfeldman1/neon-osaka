// Haussmann boulevard blocks: cream limestone, six storeys, continuous wrought-iron
// balconies on the 2nd and 5th floors, grey zinc mansard roofs with dormers and
// chimney stacks, shopfronts / cafés / portes-cochères on the ground floor.
import { Batch, frame, hash } from './geo.js';
import { FACADE, facadeTextures, facadeUV, dormerUV, shopTextures, shopUV, SHOPS, stoneTexture, zincTexture, railingTexture, awningTexture, awningUV, FABRIC_UV, AWNINGS, signTexture, SIGN_UV, paveTexture } from './textures.js';
import { parisLayout } from './layout.js';
import { ParisDetail, detailWalls, detailBay, detailShop, detailCornices, detailRoof } from './detail.js';

export const FRONT = 9.0;        // facade offset from the kerb line (HALF_W + FRONT)
const DEPTH = 17, BAY = FACADE.bayW;
const SHOP_WEIGHTS = [0.17, 0.1, 0.05, 0.12, 0.2, 0.16, 0.08, 0.12];
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

function pickShop(r) { let a = r, i = 0; for (; i < SHOP_WEIGHTS.length - 1; i++) { a -= SHOP_WEIGHTS[i]; if (a < 0) break; } return i; }

export function createParisMaterials(api) {
  const T = api.THREE;
  if (api.__parisMats) return api.__parisMats;
  const fac = facadeTextures(T), shop = shopTextures(T);
  const stone = stoneTexture(T), zinc = zincTexture(T), rail = railingTexture(T);
  const M = {
    facade: new T.MeshStandardMaterial({ map: fac.map, emissiveMap: fac.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.86, vertexColors: true }),
    shop: new T.MeshStandardMaterial({ map: shop.map, emissiveMap: shop.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.7, vertexColors: true }),
    stone: new T.MeshStandardMaterial({ map: stone, roughness: 0.9, vertexColors: true, emissive: 0x2a2116, emissiveIntensity: 1 }),
    zinc: new T.MeshStandardMaterial({ map: zinc, roughness: 0.42, metalness: 0.55, vertexColors: true, envMapIntensity: 1.2 }),
    iron: new T.MeshStandardMaterial({ map: rail, color: 0x1b1d1c, roughness: 0.5, metalness: 0.6, alphaTest: 0.45, side: T.DoubleSide, transparent: false }),
    ironSolid: new T.MeshStandardMaterial({ color: 0x213027, roughness: 0.45, metalness: 0.65, vertexColors: true }),
    awning: new T.MeshStandardMaterial({ map: awningTexture(T), roughness: 0.85, vertexColors: true, emissive: 0x1a0d06, side: T.DoubleSide }),
    signs: new T.MeshBasicMaterial({ map: signTexture(T), vertexColors: true }),
    pave: new T.MeshStandardMaterial({ map: paveTexture(T), roughness: 0.78, vertexColors: true }),
  };
  for (const k in M) api.fogMaterial(M[k]);
  api.__parisMats = M;
  return M;
}

export function createBatches(api) {
  if (api.__parisBatches) return api.__parisBatches;
  const T = api.THREE, B = {};
  for (const k of ['facade', 'shop', 'stone', 'zinc', 'iron', 'ironSolid', 'awning', 'signs', 'pave']) B[k] = new Batch(T);
  B.terrace = []; B.glow = []; B.trees = []; B.chimneyPots = [];
  api.__parisBatches = B;
  return B;
}

function haussmann(api, B, F, bays, rand, opts, detail) {
  const w = bays * BAY, hw = w / 2, D = opts.depth || DEPTH;
  const tint = 0.9 + rand() * 0.14, warm = rand() * 0.06;
  const cTop = [0.74 * tint, 0.74 * tint, 0.80 * tint], cBot = [1.08 * tint + warm, 0.99 * tint + warm * 0.5, 0.86 * tint];
  const stoneC = [0.92 * tint + warm, 0.86 * tint, 0.74 * tint];
  const zincC = [0.80 + rand() * 0.12, 0.84 + rand() * 0.1, 0.9 + rand() * 0.08];
  const y0 = FACADE.y0, y1 = FACADE.y1, X = F.x, Y = F.y;
  const m = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
  const corner = 0.31 + hash(opts.seed) * 0.12;
  // The detailed body leaves the front open for the window and shop apertures.
  if (detail) detailWalls(detail.stone, hw, D, corner, stoneC);
  else B.stone.box(F, 0, (y1 - 0.6) / 2, -D / 2 - 0.08, w, y1 + 0.6, D, stoneC, 3.2);
  // rear courtyard facade (seen from the elevated sections and through gaps)
  for (let b = 0; b < bays; b++) B.facade.quad(F.at(hw - b * BAY, y0, -D - 0.12), m(X, -BAY), m(Y, y1 - y0), facadeUV(Math.floor(hash(opts.seed * 5 + b) * 8)), [[cBot[0] * 0.8, cBot[1] * 0.8, cBot[2] * 0.8], cTop]);
  // upper facade bays
  const bigAd = opts.bigAd;
  for (let b = 0; !bigAd && b < bays; b++) {
    const cell = Math.floor(hash(opts.seed * 13 + b * 7) * 8);
    const left = -hw + b * BAY;
    if (detail) detailBay(detail, left + BAY / 2, cell,
      left + (b === 0 ? corner : 0), left + BAY - (b === bays - 1 ? corner : 0), stoneC);
    else B.facade.quad(F.at(left, y0, 0), m(X, BAY), m(Y, y1 - y0), facadeUV(cell), [cBot, cTop]);
  }
  if (bigAd) {
    // renovation tarp ("bâche") on scaffolding: a giant ad on the upper floors
    B.stone.quad(F.at(-hw, y0, 0), m(X, w), m(Y, y1 - y0), [0, 0, w / 3.2, (y1 - y0) / 3.2], [0.35, 0.35, 0.36]);
    const c = F.at(0, (y0 + y1) / 2, 0.55);
    api.adSigns.quad(new api.THREE.Vector3(...c), new api.THREE.Vector3(...X), new api.THREE.Vector3(0, 1, 0), Math.min(w - 0.6, (y1 - y0 - 0.6) * 2), Math.min(w - 0.6, (y1 - y0 - 0.6) * 2) / 2, api.adUV('wide', api.adCell('wide', opts.adIndex)));
    for (let x = -hw; x <= hw + 0.01; x += 2.4) B.ironSolid.box(F, x, (y0 + y1) / 2, 0.45, 0.08, y1 - y0, 0.08, [0.5, 0.5, 0.5], 1);
    for (let y = y0; y <= y1; y += 2.0) B.ironSolid.box(F, 0, y, 0.48, w, 0.07, 0.07, [0.5, 0.5, 0.5], 1);
  }
  // ground floor shops (one per two bays)
  const shops = [];
  for (let b = 0; b < bays; b += 2) {
    const k = opts.backRow ? (rand() < 0.5 ? 4 : 3) : pickShop(rand());
    const left = -hw + b * BAY;
    shops.push({ k, x: left + BAY });
    if (detail) detailShop(detail, left + BAY, k,
      left + (b === 0 ? corner : 0), left + 2 * BAY - (b === bays - 2 ? corner : 0), stoneC);
    else B.shop.quad(F.at(left, -0.3, 0.02), m(X, BAY * 2), m(Y, y0 + 0.3), shopUV(k), [1, 1, 1]);
  }
  // mouldings: ground-floor cornice, string courses, main cornice
  if (detail) detailCornices(detail.stone, hw, D, stoneC);
  else {
    B.stone.box(F, 0, y0 - 0.15, 0.25, w, 0.35, 0.5, stoneC, 3.2);
    B.stone.box(F, 0, y0 + 3.6 + 3.2 - 0.05, 0.08, w, 0.18, 0.16, stoneC, 3.2);
    B.stone.box(F, 0, y1 + 0.25, 0.3, w + 0.2, 0.55, 0.8, stoneC, 3.2);
  }
  // continuous balconies (2nd and 5th floors) with wrought-iron railings + consoles
  for (const [yb, dep] of [[y0 + 0.05, 0.95], [y0 + FACADE.floors[3] + 0.05, 0.7]]) {
    if (bigAd && yb > y0 + 1) continue;
    if (detail) {
      detail.stone.box(0, yb + 0.1, dep / 2 - 0.04, w, 0.21, dep + 0.08, stoneC);
      detail.stone.box(0, yb + 0.02, dep - 0.02, w + 0.1, 0.08, 0.15, stoneC);
      const railColor = [0.10, 0.11, 0.105];
      detail.stone.box(0, yb + 1.18, dep - 0.04, w, 0.06, 0.09, railColor);
      // Short stone consoles give the slab a silhouette from the cockpit.
      for (let b = 0; b <= bays; b++) {
        const x = Math.max(-hw + 0.48, Math.min(hw - 0.48, -hw + b * BAY));
        detail.stone.box(x, yb - 0.12, dep * 0.25, 0.27, 0.35, dep * 0.6, stoneC);
        detail.stone.box(x, yb - 0.32, dep * 0.12, 0.19, 0.12, dep * 0.38, stoneC);
      }
    } else B.stone.box(F, 0, yb + 0.1, dep / 2, w, 0.2, dep, stoneC, 3.2);
    B.iron.quad(F.at(-hw, yb + 0.2, dep - 0.04), m(X, w), m(Y, 1.0), [0, 0, w, 1]);
    B.iron.quad(F.at(-hw + 0.02, yb + 0.2, 0), F.v(0, 0, dep - 0.04), m(Y, 1.0), [0, 0, dep, 1]);
    B.iron.quad(F.at(hw - 0.02, yb + 0.2, dep - 0.04), F.v(0, 0, -(dep - 0.04)), m(Y, 1.0), [0, 0, dep, 1]);
  }
  // mansard roof: steep zinc slope, flat top, back slope
  const ry0 = y1 + 0.52, ry1 = ry0 + (detail ? 3.45 + hash(opts.seed + 41) * 1.08 : 4.0), inset = 1.7;
  if (detail) detailRoof(detail, hw, D, ry0, ry1, bays, opts.seed, zincC, stoneC);
  else {
    B.zinc.quad(F.at(-hw, ry0, -0.2), m(X, w), F.v(0, 4.0, -inset), [0, 0, w / 4, 1.1], zincC);
    B.zinc.quad(F.at(-hw, ry1, -0.2 - inset), m(X, w), F.v(0, 0, -(D - 2 * inset - 0.2)), [0, 0, w / 4, D / 4], [zincC[0] * 0.8, zincC[1] * 0.8, zincC[2] * 0.8]);
    B.zinc.quad(F.at(hw, ry0, -D), m(X, -w), F.v(0, 4.0, inset), [0, 0, w / 4, 1.1], zincC);
  }
  // party walls + chimney stacks
  for (const sx of [-1, 1]) {
    if (!detail) B.stone.box(F, sx * (hw - 0.25), ry0 + 1.7, -D / 2, 0.5, 3.6, D - 0.3, stoneC, 3.2);
    if (rand() < 0.8) {
      const nStack = 1 + Math.floor(rand() * 2);
      for (let k = 0; k < nStack; k++) {
        const z = nStack === 1 ? -D / 2 : -D * (0.3 + 0.4 * k);
        const x = sx * (hw - (detail ? 2.28 : 0.4));
        const brick = [stoneC[0] * 0.85, stoneC[1] * 0.78, stoneC[2] * 0.7];
        if (detail) {
          detail.stone.box(x, ry1 + 0.81, z, 0.8, 1.82, 2.52, brick);
          detail.stone.box(x, ry1 + 1.85, z, 0.98, 0.3, 2.67, brick);
        } else B.stone.box(F, x, ry1 + 0.9, z, 0.8, 1.8, 2.6, brick, 1.6);
        for (let p = 0; p < 4; p++) B.chimneyPots.push(F.at(x, ry1 + 2.0, z - 0.9 + p * 0.6));
      }
    }
  }
  // dormers on the mansard (one per bay, sometimes skipping)
  for (let b = 0; !detail && b < bays; b += 2) {
    const xc = -hw + (b + 0.5) * BAY, cell = Math.floor(hash(opts.seed * 5 + b * 3) * 8);
    const dz = -0.2 - inset * 0.25, dyb = ry0 + 0.9, dh = 2.1, dw = 1.35;
    B.zinc.box(F, xc, dyb + dh / 2, dz - 0.7, dw + 0.3, dh, 1.4, zincC, 2);
    B.facade.quad(F.at(xc - dw / 2, dyb, dz + 0.01), m(X, dw), m(Y, dh - 0.2), dormerUV(cell), [0.95, 0.95, 0.95]);
    // little pediment roof
    B.zinc.quad(F.at(xc - dw / 2 - 0.25, dyb + dh, dz + 0.05), F.v(dw / 2 + 0.25, 0.55, 0), F.v(0, 0, -1.5), [0, 0, 0.4, 0.4], zincC);
    B.zinc.quad(F.at(xc, dyb + dh + 0.55, dz + 0.05), F.v(dw / 2 + 0.25, -0.55, 0), F.v(0, 0, -1.5), [0, 0, 0.4, 0.4], zincC);
  }
  if (opts.backRow) return;
  // café awnings + terraces, projecting signs
  shops.forEach((sh, i) => {
    const info = SHOPS[sh.k];
    const isCafe = info.type === 'cafe';
    if (isCafe || (info.type === 'bakery' && rand() < 0.6) || (info.type === 'boutique' && rand() < 0.3)) {
      const aw = isCafe ? AWNINGS[(opts.seed + i) % AWNINGS.length] : { bg: info.type === 'bakery' ? '#1d4a35' : '#222222' };
      const ai = isCafe ? AWNINGS.indexOf(aw) : -1;
      const col = hex(aw.bg), x0 = sh.x - BAY + 0.15, aw_w = BAY * 2 - 0.3, out = isCafe ? 3.2 : 1.6, top = y0 - 0.4, drop = isCafe ? 1.15 : 0.7;
      B.awning.quad(F.at(x0, top - drop, out), m(X, aw_w), F.v(0, drop, -out), FABRIC_UV, col);
      B.awning.quad(F.at(x0, top - drop - 0.42, out), m(X, aw_w), m(Y, 0.42), ai >= 0 ? awningUV(ai) : FABRIC_UV, ai >= 0 ? [1, 1, 1] : col);
      B.awning.quad(F.at(x0 + aw_w, top - drop - 0.42, out), F.v(0, 0, -out), F.v(0, drop + 0.42, 0), FABRIC_UV, col);
      B.awning.quad(F.at(x0, top - drop - 0.42, 0), F.v(0, 0, out), F.v(0, drop + 0.42, 0), FABRIC_UV, col);
      detail.stone.box(x0 + aw_w / 2, top - drop + 0.015, out - 0.065, aw_w, 0.09, 0.13, [0.18, 0.15, 0.12]);
      if (isCafe) {
        B.terrace.push({ F, x0, w: aw_w, out });
        B.glow.push({ F, x: sh.x, z: out * 0.7, w: aw_w + 1.5, d: out + 2.4, c: [1.0, 0.62, 0.3], a: 0.55 });
      } else B.glow.push({ F, x: sh.x, z: 1.4, w: aw_w, d: 2.8, c: [1.0, 0.7, 0.4], a: 0.3 });
    } else if (info.type !== 'door' && info.type !== 'shutter') {
      B.glow.push({ F, x: sh.x, z: 1.4, w: BAY * 2 - 0.5, d: 2.8, c: info.type === 'pharma' ? [0.5, 1.0, 0.65] : [1.0, 0.72, 0.42], a: 0.28 });
    }
    const sign = info.type === 'pharma' ? 'cross' : info.type === 'tabac' ? 'tabac' : (info.type === 'cafe' && rand() < 0.3) ? 'resto' : null;
    if (sign) {
      const sw = sign === 'resto' ? 2.2 : 1.1, sh2 = sign === 'resto' ? 0.55 : 1.1, xs = sh.x + BAY - 0.3, yb = y0 + 0.5;
      const uv = SIGN_UV[sign], n = F.z;
      // two back-to-back quads perpendicular to the facade, each readable from its side
      B.signs.quad(F.at(xs, yb, 0.25), [n[0] * sw, 0, n[2] * sw], [0, sh2, 0], uv, [1, 1, 1]);
      B.signs.quad(F.at(xs, yb, 0.25 + sw), [-n[0] * sw, 0, -n[2] * sw], [0, sh2, 0], uv, [1, 1, 1]);
      B.ironSolid.box(F, xs, yb + sh2 + 0.05, 0.1 + sw / 2, 0.06, 0.06, sw + 0.3, [0.4, 0.4, 0.4], 1);
      B.glow.push({ F, x: xs, z: 0.25 + sw / 2, w: 2.5, d: 2.5, c: sign === 'cross' ? [0.3, 1.0, 0.5] : [1.0, 0.35, 0.25], a: 0.35 });
    }
  });
  if (rand() < 0.22) {
    const xs = -hw + 0.6, n = F.z, uv = SIGN_UV.hotel;
    B.signs.quad(F.at(xs, y0 + 3.2, 0.2), [n[0] * 2.6, 0, n[2] * 2.6], [0, 0.65, 0], uv, [1, 1, 1]);
    B.signs.quad(F.at(xs, y0 + 3.2, 2.8), [-n[0] * 2.6, 0, -n[2] * 2.6], [0, 0.65, 0], uv, [1, 1, 1]);
  }
}

// far city block: four limestone facades around a courtyard, zinc mansard on top
function cityBlock(B, F, w, d, rand) {
  const y0 = FACADE.y0, y1 = FACADE.y1, tint = 0.85 + rand() * 0.15;
  const cBot = [1.0 * tint, 0.92 * tint, 0.8 * tint], cTop = [0.7 * tint, 0.7 * tint, 0.76 * tint];
  B.stone.box(F, 0, y1 / 2, -d / 2, w, y1, d, [0.85 * tint, 0.79 * tint, 0.68 * tint], 3.2);
  const sides = [[[-w / 2, 0], [1, 0], w], [[w / 2, -d], [-1, 0], w], [[w / 2, 0], [0, -1], d], [[-w / 2, -d], [0, 1], d]];
  for (const [[ox, oz], [dx, dz], len] of sides) {
    const n = Math.max(1, Math.round(len / BAY)), bw = len / n, nx = -dz, nz = dx; // outward normal
    for (let b = 0; b < n; b++) {
      const o = F.at(ox + dx * b * bw + nx * 0.06, y0, oz + dz * b * bw + nz * 0.06);
      B.facade.quad(o, F.v(dx * bw, 0, dz * bw), [0, y1 - y0, 0], facadeUV(Math.floor(rand() * 8)), [cBot, cTop]);
    }
  }
  const zc = [0.82, 0.86, 0.92], r = 2.4, top = y1 + 4.2;
  const P = (x, y, z) => F.at(x, y, z);
  B.zinc.quad4(P(-w / 2, y1, 0), P(w / 2, y1, 0), P(w / 2 - r, top, -r), P(-w / 2 + r, top, -r), [0, 0, w / 3, 1.5], zc);
  B.zinc.quad4(P(w / 2, y1, -d), P(-w / 2, y1, -d), P(-w / 2 + r, top, -d + r), P(w / 2 - r, top, -d + r), [0, 0, w / 3, 1.5], zc);
  B.zinc.quad4(P(w / 2, y1, 0), P(w / 2, y1, -d), P(w / 2 - r, top, -d + r), P(w / 2 - r, top, -r), [0, 0, d / 3, 1.5], zc);
  B.zinc.quad4(P(-w / 2, y1, -d), P(-w / 2, y1, 0), P(-w / 2 + r, top, -r), P(-w / 2 + r, top, -d + r), [0, 0, d / 3, 1.5], zc);
  B.zinc.quad4(P(-w / 2 + r, top, -r), P(w / 2 - r, top, -r), P(w / 2 - r, top, -d + r), P(-w / 2 + r, top, -d + r), [0, 0, 1, 1], [0.6, 0.62, 0.66]);
}

export function buildParisBuildings(api) {
  const T = api.THREE, L = parisLayout(api), track = api.track, M = createParisMaterials(api), B = createBatches(api);
  const nearRoad = new ParisDetail();
  const rand = api.rng, HW = api.HALF_W;
  let seed = 1, adIndex = 0, placed = 0;
  const rows = [{ off: HW + FRONT, back: false }, { off: HW + FRONT + DEPTH + 10, back: true }];
  for (const side of [1, -1]) for (const row of rows) {
    let s = 0;
    while (s < track.length) {
      const bays = row.back ? 6 + 2 * Math.floor(rand() * 2) : [4, 6, 6, 8, 8][Math.floor(rand() * 5)];
      const w = bays * BAY;
      const k = track.curvAt ? track.curvAt(s) : 0, d = side * row.off;
      const stretch = Math.max(0.35, 1 + k * d);
      const sc = s + (w / 2) / stretch;
      const p = track.sample(sc, d), c = track.sample(sc, 0);
      let nx = c.x - p.x, nz = c.z - p.z; const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const bx = p.x - nx * DEPTH / 2, bz = p.z - nz * DEPTH / 2, rad = Math.hypot(w, DEPTH) / 2;
      s += (w + 0.15 + (rand() < 0.08 ? 10 : 0)) / stretch;
      if (!api.clearOfTrack(bx, bz, rad - 6) || !L.free(bx, bz, rad)) continue;
      if (!row.back && !api.clearOfTrack(p.x, p.z, FRONT - 6)) continue;
      const F = frame([p.x, 0, p.z], nx, nz);
      const bigAd = !row.back && bays === 8 && rand() < 0.07;
      haussmann(api, B, F, bays, rand, { seed: seed++, backRow: row.back, bigAd, adIndex: bigAd ? adIndex++ : 0 },
        row.back ? null : nearRoad.place(F));
      api.addBuilding({ x: bx, z: bz, w, d: DEPTH, h: 23, rot: Math.atan2(nx, nz) });
      placed++;
    }
  }
  // the rest of the city: Haussmann blocks filling the land between boulevards
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of L.pts) { minX = Math.min(minX, p[1]); maxX = Math.max(maxX, p[1]); minZ = Math.min(minZ, p[3]); maxZ = Math.max(maxZ, p[3]); }
  const PITCH = 50;
  for (let x = minX - 350; x < maxX + 350; x += PITCH) for (let z = minZ - 350; z < maxZ + 350; z += PITCH) {
    const bw = 30 + rand() * 10, bd = 30 + rand() * 10, cx = x + (rand() - 0.5) * 6, cz = z + (rand() - 0.5) * 6, rad = Math.hypot(bw, bd) / 2;
    if (rand() < 0.1 || L.minDist(cx, cz) < HW + FRONT + DEPTH * 2 + 16 + rad || !L.free(cx, cz, rad)) continue;
    cityBlock(B, frame([cx, 0, cz + bd / 2], 0, 1), bw, bd, rand);
    api.addBuilding({ x: cx, z: cz, w: bw, d: bd, h: 23, rot: 0 });
    placed++;
  }
  // sidewalks (limestone paving) along both kerbs
  const step = 6;
  for (const side of [1, -1]) for (let s = 0; s < track.length; s += step) {
    const a0 = track.sample(s, side * (HW + 0.6)), a1 = track.sample(s, side * (HW + FRONT + 0.5));
    const b0 = track.sample(s + step, side * (HW + 0.6)), b1 = track.sample(s + step, side * (HW + FRONT + 0.5));
    const mid = track.sample(s + step / 2, side * (HW + 5));
    if (L.riverDist(mid.x, mid.z) < L.riverHalf + 6 || Math.hypot(mid.x - L.arc.x, mid.z - L.arc.z) < L.arc.r - 10) continue;
    const y = Math.min(0.06, a0.y + 0.16), yb = Math.min(0.06, b0.y + 0.16);
    const A = side > 0 ? [a0, a1, b1, b0] : [a0, b0, b1, a1];
    const ys = side > 0 ? [y, y, yb, yb] : [y, yb, yb, y];
    const o = [A[0].x, ys[0], A[0].z];
    // emit as quad via two edges (planar enough)
    const ux = [A[1].x - A[0].x, ys[1] - ys[0], A[1].z - A[0].z], uy = [A[3].x - A[0].x, ys[3] - ys[0], A[3].z - A[0].z];
    const u0 = s / 3;
    B.pave.quad(o, ux, uy, side > 0 ? [0, u0, FRONT / 3, u0 + step / 3] : [u0, 0, u0 + step / 3, FRONT / 3], [0.85, 0.82, 0.78]);
  }
  api.__parisPlaced = placed;
  nearRoad.addTo(api.scene, M);
  return { M, B };
}
