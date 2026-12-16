// Street-edge Boston: shared context, sidewalk/plinth bands, rowhouse lots, street furniture.
import { makeRng, Geo, washMaterial, LightField, Chunks, installLod, frame } from './kit.js';
import { buildFacadeAtlas, buildMiscAtlas, FACADES, SHOP_INDEX, hex } from './atlas.js';
import { STREETS, RESERVED, CROSS_STREETS, BLADES } from './layout.js';
import { BostonGeo, detailedLot } from '../../buildings/styles/boston.js';

export const K = { ASPHALT: 0, GRANITE: 1, BRICK: 2, GRASS: 3, GRAVEL: 4, COBBLE: 5, CONCRETE: 6, PLAZA: 7 };

const GROUND_VS = `attribute float aKind; attribute float aLight; varying float vKind; varying float vLight; varying vec2 vUv; varying vec3 vW; varying float vNy;
void main(){ vKind=aKind; vLight=aLight; vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; vNy=normal.y; gl_Position=projectionMatrix*viewMatrix*w; }`;
const GROUND_FS = `uniform vec3 uLamp; uniform float uAmb; varying float vKind; varying float vLight; varying vec2 vUv; varying vec3 vW; varying float vNy;
float bH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 p=vUv; float k=floor(vKind+0.5); vec3 col;
  if(k<0.5){ col=vec3(0.05,0.05,0.055)*(0.75+0.5*bH(floor(p*7.0))); }
  else if(k<1.5){ vec2 b=vec2(p.x*0.7,p.y); col=vec3(0.40,0.40,0.39)*(0.82+0.3*bH(floor(b))); col*=0.85+0.15*step(0.04,fract(b.x)); }
  else if(k<2.5){ vec2 b=p*vec2(4.6,9.2); b.x+=step(1.0,mod(floor(b.y),2.0))*0.5; vec2 f=fract(b); vec2 id=floor(b);
    float m=step(0.07,f.x)*step(0.12,f.y); vec3 br=vec3(0.40,0.15,0.10)*(0.7+0.55*bH(id)); col=mix(vec3(0.17,0.15,0.14),br,m); }
  else if(k<3.5){ col=vec3(0.05,0.085,0.04)*(0.65+0.7*bH(floor(p*4.0))); }
  else if(k<4.5){ col=vec3(0.25,0.21,0.17)*(0.8+0.4*bH(floor(p*9.0))); }
  else if(k<5.5){ vec2 b=p*3.2; b.x+=step(1.0,mod(floor(b.y),2.0))*0.5; vec2 f=fract(b); float m=step(0.1,f.x)*step(0.1,f.y); col=mix(vec3(0.08),vec3(0.30,0.29,0.28)*(0.75+0.5*bH(floor(b))),m); }
  else if(k<6.5){ col=vec3(0.24,0.23,0.22)*(0.8+0.3*bH(floor(p*vec2(0.5,1.0)))); col*=0.8+0.2*step(0.05,fract(p.y*0.5)); }
  else { vec2 b=p*0.8; vec2 f=fract(b); float m=step(0.03,f.x)*step(0.03,f.y); col=mix(vec3(0.12),vec3(0.34,0.33,0.31)*(0.85+0.25*bH(floor(b))),m); }
  float side = vNy>0.5 ? 1.0 : 0.6;
  vec3 c = col*(uAmb*side + uLamp*vLight);
  gl_FragColor=vec4(c,1.0);
}`;

export function createContext(api) {
  const { THREE, track } = api;
  const R = makeRng(0xB05701);
  const ctx = { api, THREE, track, R, L: track.length, HALF_W: api.HALF_W };
  ctx.fac = buildFacadeAtlas(makeRng(77));
  ctx.misc = buildMiscAtlas(makeRng(91));
  const facT = ctx.fac.textures(THREE), miscT = ctx.misc.textures(THREE);
  ctx.mats = {
    fac: washMaterial(THREE, api, { map: facT.map, emissiveMap: facT.emissive, emissive: 0xffffff, emissiveIntensity: 1.15, roughness: 0.9 }),
    misc: washMaterial(THREE, api, { map: miscT.map, emissiveMap: miscT.emissive, emissive: 0xffffff, emissiveIntensity: 1.2, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }),
    glow: api.fogMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true })),
    ground: api.fogMaterial(new THREE.ShaderMaterial({ uniforms: { uLamp: { value: new THREE.Color(1.0, 0.66, 0.36) }, uAmb: { value: 0.5 } }, vertexShader: GROUND_VS, fragmentShader: GROUND_FS })),
  };
  const params = new URLSearchParams(location.search);
  ctx.detail = !params.has('lowres') && params.get('q') !== 'low';
  ctx.chunks = new Chunks(track, 150, layer => layer === 'detail' ? new BostonGeo() : new Geo());
  ctx.lights = new LightField(16);
  ctx.lod = [];
  ctx.updaters = [];
  ctx.fuv = (id, ...a) => ctx.fac.uv(id, ...a);
  ctx.muv = (id, ...a) => ctx.misc.uv(id, ...a);
  ctx.SOLID = ctx.muv('solid'); ctx.GLOW = ctx.muv('glowsolid');
  // distance-based clearance through the plug-in API (corner tests with offset radius)
  ctx.clear = (x, z, minD) => api.clearOfTrack(x, z, minD - api.HALF_W - 5);
  ctx.wrap = s => ((s % ctx.L) + ctx.L) % ctx.L;
  ctx.inRange = (s, a, b) => { s = ctx.wrap(s); a = ctx.wrap(a); b = ctx.wrap(b); return a <= b ? s >= a && s < b : s >= a || s < b; };
  ctx.reserved = (s, side, pad = 0) => RESERVED.some(([a, b, sd]) => sd === side && ctx.inRange(s, a - pad, b + pad));
  ctx.crossAt = s => CROSS_STREETS.find(([cs]) => Math.abs(ctx.wrap(s - cs + ctx.L / 2) - ctx.L / 2) < 7);
  computeLimits(ctx);
  // core lamp posts: d=HALF_W+1.6 every 25 m alternating sides (k even -> left)
  for (let k = 0; k * 25 < ctx.L; k++) { const side = k % 2 === 0 ? -1 : 1; const p = track.sample(k * 25, side * (api.HALF_W + 1.6)); ctx.lights.add(p.x, p.y + 8, p.z, 1.0, 15); }
  ctx.coreLampNear = (s, side, r = 2.6) => { const k = Math.round(s / 25); return [k - 1, k, k + 1].some(j => ((j % 2 === 0) ? -1 : 1) === side && Math.abs(j * 25 - s) < r); };
  return ctx;
}

// Lateral room per sample/side: half-way to any other leg of the track, and short of the curve centre on inside bends.
function computeLimits(ctx) {
  const { track } = ctx; const N = track.N, P = track.pos;
  const step = 2, n = Math.ceil(ctx.L / step);
  ctx.lim = [new Float32Array(n).fill(400), new Float32Array(n).fill(400)];
  const coarse = []; for (let i = 0; i < N; i += 4) coarse.push(i);
  const seg = ctx.L / N;
  for (let k = 0; k < n; k++) {
    const s = k * step; const i = Math.floor(s / seg) % N;
    const p = P[i], r = track.right[i]; const fx = -r.z, fz = r.x; // forward = up x right... (right = (-fz, fx))
    const ia = P[(i + N - 3) % N], ib = P[(i + 3) % N];
    const tx = ib.x - ia.x, tz = ib.z - ia.z, tl = Math.hypot(tx, tz) || 1;
    for (const j of coarse) {
      const ds = Math.abs(((j - i) * seg + ctx.L * 1.5) % ctx.L - ctx.L / 2); if (ds < 70) continue;
      const q = P[j]; const dx = q.x - p.x, dz = q.z - p.z;
      const along = (dx * tx + dz * tz) / tl; if (Math.abs(along) > 26) continue;
      const lat = dx * r.x + dz * r.z; const side = lat > 0 ? 0 : 1;
      const v = Math.abs(lat) / 2 - 1.5; if (v < ctx.lim[side][k]) ctx.lim[side][k] = v;
    }
    // curvature
    const ja = P[(i + N - 6) % N], jb = P[(i + 6) % N];
    const t0x = p.x - ja.x, t0z = p.z - ja.z, t1x = jb.x - p.x, t1z = jb.z - p.z;
    const l0 = Math.hypot(t0x, t0z) || 1, l1 = Math.hypot(t1x, t1z) || 1;
    const cross = (t0x * t1z - t0z * t1x) / (l0 * l1); const ang = Math.asin(Math.max(-1, Math.min(1, cross)));
    if (Math.abs(ang) > 1e-4) {
      const Rc = (l0 + l1) / 2 / Math.abs(ang);
      const turnRight = (t1x - t0x / l0 * l1) * r.x + (t1z - t0z / l0 * l1) * r.z > 0;
      const side = turnRight ? 0 : 1; const v = Rc * 0.82; if (v < ctx.lim[side][k]) ctx.lim[side][k] = v;
    }
  }
  // smooth (min filter) so neighbours agree
  for (const a of ctx.lim) { const b = Float32Array.from(a); for (let k = 0; k < n; k++) { let m = b[k]; for (let o = -4; o <= 4; o++) m = Math.min(m, b[(k + o + n) % n]); a[k] = m; } }
  ctx.limit = (s, side) => ctx.lim[side > 0 ? 0 : 1][Math.floor(ctx.wrap(s) / step) % n];
}

// ------- ground bands -------
// Emit a strip from s0..s1 on one side between lateral distances (d0,d1) at road height + dy, clipped by the room limit.
export function band(ctx, s0, s1, side, d0, d1, kind, { dy = 0.15, step = 4, layer = 'mid', skirt = false, curbFace = false, yAbs = null } = {}) {
  const { track } = ctx; if (s1 < s0) s1 += ctx.L;
  const geo = new GroundGeo();
  for (let s = s0; s < s1 - 0.01; s += step) {
    const sb = Math.min(s + step, s1);
    const la = Math.min(d1, ctx.limit(s, side)), lb = Math.min(d1, ctx.limit(sb, side));
    if (la <= d0 + 0.05 || lb <= d0 + 0.05) continue;
    const a0 = track.sample(ctx.wrap(s), side * d0), a1 = track.sample(ctx.wrap(s), side * la);
    const b0 = track.sample(ctx.wrap(sb), side * d0), b1 = track.sample(ctx.wrap(sb), side * lb);
    const ya = yAbs ?? a0.y + dy, yb = yAbs ?? b0.y + dy;
    const g = ctx.chunks.get(s, layer, 'ground');
    const q = [[a0.x, ya, a0.z], [b0.x, yb, b0.z], [b1.x, yb, b1.z], [a1.x, ya, a1.z]];
    if (side < 0) q.reverse();
    groundQuad(ctx, g, q, kind, s, d0, sb, la);
    if (curbFace && dy > 0.05) { // vertical lip facing road
      const f = [[a0.x, ya - dy - 0.05, a0.z], [b0.x, yb - dy - 0.05, b0.z], [b0.x, yb, b0.z], [a0.x, ya, a0.z]];
      if (side > 0) f.reverse();
      groundQuad(ctx, g, f, K.GRANITE, s, 0, sb, 0.3, 0.8);
    }
    if (skirt && Math.min(ya, yb) > 0.4) {
      const f = [[a1.x, -0.1, a1.z], [b1.x, -0.1, b1.z], [b1.x, yb, b1.z], [a1.x, ya, a1.z]];
      if (side < 0) f.reverse();
      groundQuad(ctx, g, f, K.CONCRETE, s, 0, sb, ya, 0.6);
    }
  }
}
class GroundGeo {}
function groundQuad(ctx, g, q, kind, sA, dA, sB, dB, lightK = 1) {
  // uv in metres (along, across) so patterns stay square
  if (!g.kind) { g.kind = []; g.light = []; }
  const uv = [[sA, dA], [sB, dA], [sB, dB], [sA, dB]];
  const base = g.n;
  for (let i = 0; i < 4; i++) {
    const p = q[i]; const l = ctx.lights.at(p[0], p[1], p[2]) * lightK;
    g.vert(p, [0, 1, 0], uv[i][0], uv[i][1], [1, 1, 1], 0); g.kind.push(kind); g.light.push(Math.min(l, 2.5));
  }
  // normal from winding
  const [p0, p1, , p3] = q; const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const ln = Math.hypot(nx, ny, nz) || 1;
  for (let i = 0; i < 4; i++) { g.nor[(base + i) * 3] = nx / ln; g.nor[(base + i) * 3 + 1] = ny / ln; g.nor[(base + i) * 3 + 2] = nz / ln; }
  g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

// ------- placement helpers -------
// Oriented lot frame: centre on the track at s, lateral distance dc, facing the road.
export function lotFrame(ctx, s, side, dc) {
  const F = frame(ctx.track, s, side * dc);
  F.n = [-side * F.r[0], -side * F.r[1]]; // toward road
  F.t = [F.n[1], -F.n[0]];
  return F;
}
const add2 = (c, a, k) => [c[0] + a[0] * k, c[1], c[2] + a[1] * k];
function footprintClear(ctx, F, w, d, minD) {
  const c = [F.x, 0, F.z];
  for (const [a, b] of [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [0, 0.5], [0, 0]]) {
    const p = add2(add2(c, F.t, a * w), F.n, b * d);
    if (!ctx.clear(p[0], p[2], minD)) return false;
  }
  return true;
}
export { footprintClear };

const colOf = (h, k = 1) => hex(h, k);

// facade panels: split into <=4 bays x <=8 floors chunks
function facadeFront(ctx, g, c, n, w, floors, floorH, id, bays, wash, f0 = 0) {
  const t = [n[1], -n[0]]; const bw = w / bays;
  for (let b0 = 0; b0 < bays; b0 += 4) {
    const nb = Math.min(4, bays - b0); const cx = add2(c, t, -w / 2 + (b0 + nb / 2) * bw);
    for (let fl = f0; fl < floors; fl += 8) {
      const nf = Math.min(8, floors - fl);
      const startF = fl === 0 ? 0 : 1; // reuse upper floors for stacked blocks
      const uv = ctx.fuv(id, 0, startF / 8, nb / 4, (startF + nf - (fl === 0 ? 0 : 0)) / 8);
      g.panel([cx[0], c[1] + fl * floorH, cx[2]], n, nb * bw, nf * floorH, uv, [1, 1, 1], wash * (fl === 0 ? 1 : 0.4), wash * 0.12);
    }
  }
}

// ------- one rowhouse / mixed-use lot -------
function buildLot(ctx, s, side, spec, lw, df, dp, layer) {
  const { R } = ctx;
  const F = lotFrame(ctx, s, side, df + dp / 2);
  const yG = ctx.track.sample(s, 0).y + 0.15;
  const facade = R.pick(spec.facades);
  const st = FACADES.find(f => f.id === facade);
  const floors = R.int(spec.floors[0], spec.floors[1]);
  const fh = spec.floorH;
  const isShop = spec.shops && R() < spec.shops;
  const shopH = 4.0;
  const H = (isShop ? shopH + (floors - 1) * fh : floors * fh);
  const front = add2([F.x, yG, F.z], F.n, dp / 2);
  const wash = Math.min(ctx.lights.at(front[0], yG + 3, front[2]) * 0.22, 0.6) + (isShop ? 0.08 : 0.02);
  const g = ctx.chunks.get(s, layer, 'fac');
  const base = [F.x, yG - 0.25, F.z];
  const sideTile = st.wallType === 'stone' ? (st.wall < '#8' ? 'brownstone' : 'limestone') : (st.wall > '#b' ? 'lightbrickp' : 'brick');
  g.box(base, F.n, lw, H + 0.25, dp, { front: false, back: ctx.fuv('tar'), left: ctx.fuv(sideTile), right: ctx.fuv(sideTile), top: ctx.fuv('tar') }, [0.85, 0.85, 0.85], wash * 0.3);
  const bays = Math.max(2, Math.round(lw / 2.3));
  const frontC = add2([F.x, yG, F.z], F.n, dp / 2 + 0.01);
  let shopName = null, hasBow = false, roofTile = null;
  if (isShop) {
    const name = R.pick(spec.shopList);
    shopName = name;
    g.panel(frontC, F.n, lw, shopH, ctx.fuv(SHOP_INDEX[name] || 'shop0'), [1, 1, 1], 0.05, 0);
    facadeFrontUpper(ctx, g, [frontC[0], yG + shopH, frontC[2]], F.n, lw, floors - 1, fh, facade, bays, wash);
    ctx.lights.add(frontC[0] + F.n[0] * 2, yG + 2, frontC[2] + F.n[1] * 2, 0.6, 6);
    if (spec.awnings && R() < spec.awnings) awning(ctx, s, frontC, F.n, lw, yG + 3.1, R.int(0, 7));
  } else {
    facadeFront(ctx, g, frontC, F.n, lw, floors, fh, facade, bays, wash);
  }
  // bowfront bay
  if (!isShop && spec.bow && R() < spec.bow && lw > 5.5 && !st.glass) { hasBow = true; bowfront(ctx, g, frontC, F, lw, floors, fh, facade, bays, wash, yG); }
  // cornice
  const trim = colOf(st.trim || '#c8c0b0', 0.9);
  g.box(add2([frontC[0], yG + H - 0.55, frontC[2]], F.n, 0.15), F.n, lw + 0.3, 0.55, 0.7, { all: ctx.fuv('white'), back: false }, trim, wash * 0.25);
  // mansard roof
  if (spec.mansard && R() < spec.mansard) {
    const mid = R() < 0.8 ? 'mansard_slate' : 'mansard_copper';
    roofTile = mid;
    const t = F.t, y0 = yG + H, y1 = y0 + 3.0;
    const a = add2(add2(frontC, t, -lw / 2), F.n, -0.25), b = add2(add2(frontC, t, lw / 2), F.n, -0.25);
    const a2 = add2(a, F.n, -1.4), b2 = add2(b, F.n, -1.4);
    g.quad([a[0], y0, a[2]], [b[0], y0, b[2]], [b2[0], y1, b2[2]], [a2[0], y1, a2[2]], ctx.fuv(mid, 0, 0, Math.min(1, bays / 4), 1 / 8), [1, 1, 1], wash * 0.2, 0);
    const back = add2([F.x, 0, F.z], F.n, -dp / 2 + 0.2);
    const c1 = add2(back, t, lw / 2), c0 = add2(back, t, -lw / 2);
    g.quad([a2[0], y1, a2[2]], [b2[0], y1, b2[2]], [c1[0], y1, c1[2]], [c0[0], y1, c0[2]], ctx.fuv('tar'), [0.7, 0.7, 0.7]);
    for (const [p, q, sg] of [[a, a2, -1], [b, b2, 1]]) { // side cheeks
      const pb = add2([p[0], 0, p[2]], F.n, -(dp - 0.6));
      const tri = sg < 0 ? [[pb[0], y0, pb[2]], [p[0], y0, p[2]], [q[0], y1, q[2]]] : [[p[0], y0, p[2]], [pb[0], y0, pb[2]], [q[0], y1, q[2]]];
      g.tri(tri[0], tri[1], tri[2], [0.0, 0], [0.01, 0], [0.01, 0.01], [0.25, 0.25, 0.27]);
      const qb = add2([q[0], 0, q[2]], F.n, -(dp - 2.0));
      if (sg < 0) g.quad([pb[0], y0, pb[2]], [q[0], y1, q[2]], [qb[0], y1, qb[2]], [pb[0], y0, pb[2]], ctx.fuv('slate'), [0.6, 0.6, 0.6]);
    }
  }
  // chimneys
  if (R() < 0.5) { const c = add2(add2([F.x, yG + H, F.z], F.t, R.range(-lw / 3, lw / 3)), F.n, -dp / 4); g.box(c, F.n, 0.9, R.range(1.2, 2.2) + (spec.mansard ? 3 : 0), 0.7, { all: ctx.fuv('brick'), bottom: false }, [0.8, 0.8, 0.8]); }
  // stoop + railings + door lamp
  if (!isShop && spec.stoop && R() < spec.stoop) stoop(ctx, s, frontC, F, lw, bays, yG, st, spec);
  return { F, H, yG, isShop, shopName, hasBow, roofTile, st, floors, fh, bays, wash, frontC };
}
function facadeFrontUpper(ctx, g, c, n, w, floors, fh, id, bays, wash) {
  if (floors <= 0) return;
  const t = [n[1], -n[0]]; const bw = w / bays;
  for (let b0 = 0; b0 < bays; b0 += 4) {
    const nb = Math.min(4, bays - b0); const cx = add2(c, t, -w / 2 + (b0 + nb / 2) * bw);
    for (let fl = 0; fl < floors; fl += 7) {
      const nf = Math.min(7, floors - fl);
      g.panel([cx[0], c[1] + fl * fh, cx[2]], n, nb * bw, nf * fh, ctx.fuv(id, 0, 1 / 8, nb / 4, (1 + nf) / 8), [1, 1, 1], wash * 0.5, wash * 0.1);
    }
  }
}
function bowfront(ctx, g, frontC, F, lw, floors, fh, id, bays, wash, yG) {
  const t = F.t, n = F.n; const bwid = lw * 0.55, off = lw * 0.2, dep = 1.1, cut = 0.32;
  const c = add2(frontC, t, off);
  const y0 = yG + (ctx.R() < 0.5 ? 0 : fh), y1 = yG + floors * fh - 0.4;
  const L = add2(c, t, -bwid / 2), Rr = add2(c, t, bwid / 2);
  const L2 = add2(add2(c, t, -bwid / 2 + bwid * cut), n, dep), R2 = add2(add2(c, t, bwid / 2 - bwid * cut), n, dep);
  const fy0 = (y0 - yG) / fh / 8, fy1 = Math.min(1, (y1 - yG) / fh / 8);
  const u = (a, b) => ctx.fuv(id, a, fy0, b, fy1);
  const q = (A, B, uv) => g.quad([A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], y1, B[2]], [A[0], y1, A[2]], uv, [0.95, 0.95, 0.95], wash * 0.5, wash * 0.1);
  q(L, L2, u(0.30, 0.45)); q(L2, R2, u(0.45, 0.85)); q(R2, Rr, u(0.85, 1.0));
  g.quad([L2[0], y1, L2[2]], [R2[0], y1, R2[2]], [Rr[0], y1, Rr[2]], [L[0], y1, L[2]], ctx.fuv('tar'), [0.5, 0.5, 0.5]);
}
function awning(ctx, s, frontC, n, lw, y, k) {
  const g = ctx.chunks.get(s, 'near', 'misc'); const t = [n[1], -n[0]];
  const a = add2(frontC, t, -lw / 2 + 0.3), b = add2(frontC, t, lw / 2 - 0.3);
  const a2 = add2(a, n, 1.6), b2 = add2(b, n, 1.6);
  g.quad([a2[0], y - 0.7, a2[2]], [b2[0], y - 0.7, b2[2]], [b[0], y + 0.5, b[2]], [a[0], y + 0.5, a[2]], ctx.muv('awn' + k), [1, 1, 1], 0.35, 0.2);
}
function stoop(ctx, s, frontC, F, lw, bays, yG, st, spec) {
  const g = ctx.chunks.get(s, 'near', 'fac'), m = ctx.chunks.get(s, 'near', 'misc');
  const bw = lw / bays; const door = add2(frontC, F.t, -lw / 2 + bw / 2);
  const tile = st.wallType === 'stone' ? 'brownstone' : 'granite';
  for (let k = 0; k < 3; k++) g.box(add2([door[0], yG, door[2]], F.n, 0.6 + k * 0.6 - 0.3 + 0.3), F.n, 1.9, 1.1 - k * 0.35, 0.7, { all: ctx.fuv(tile), bottom: false, back: false }, [0.9, 0.9, 0.9], 0.15);
  const rl = ctx.muv('railing', 0, 0, 0.3, 1);
  for (const sg of [-1, 1]) { const a = add2(add2(door, F.t, sg * 0.95), F.n, 0), b = add2(a, F.n, 2.0); m.quad([b[0], yG + 0.3, b[2]], [a[0], yG + 1.1, a[2]], [a[0], yG + 2.1, a[2]], [b[0], yG + 1.2, b[2]], rl); }
  if (spec.railing) { // front garden railing
    const a = add2(add2(frontC, F.t, -lw / 2 + bw + 0.1), F.n, 2.2), b = add2(add2(frontC, F.t, lw / 2 - 0.05), F.n, 2.2);
    m.quad([a[0], yG, a[2]], [b[0], yG, b[2]], [b[0], yG + 1.0, b[2]], [a[0], yG + 1.0, a[2]], ctx.muv('railing'));
    const h = ctx.chunks.get(s, 'near', 'misc'); const c = add2(add2(frontC, F.t, bw * 0.6), F.n, 1.1);
    h.box([c[0], yG, c[2]], F.n, lw - bw - 0.6, 0.6, 1.6, { top: ctx.muv('hedge'), front: ctx.muv('hedge'), back: false, bottom: false, left: false, right: false }, [0.8, 0.8, 0.8]);
  }
  // door lantern
  const lp = add2(add2(door, F.n, 0.25), F.t, 1.15);
  ctx.chunks.get(s, 'near', 'glow').box([lp[0], yG + 2.7, lp[2]], F.n, 0.22, 0.34, 0.22, { all: ctx.GLOW, bottom: false }, [2.2, 1.5, 0.8]);
  ctx.lights.add(lp[0], yG + 2.6, lp[2], 0.35, 4);
}

// ------- street furniture -------
export function gasLamp(ctx, s, x, y, z, led = false) {
  const g = ctx.chunks.get(s, 'near', 'misc'), gl = ctx.chunks.get(s, 'near', 'glow');
  const n = [1, 0];
  if (led) {
    g.box([x, y, z], n, 0.2, 7.5, 0.2, { all: ctx.SOLID, bottom: false }, [0.12, 0.12, 0.13]);
    gl.box([x, y + 7.3, z], n, 0.7, 0.18, 0.4, { all: ctx.GLOW, top: false }, [2.4, 2.1, 1.7]);
    ctx.lights.add(x, y + 7, z, 0.9, 11); return;
  }
  g.box([x, y, z], n, 0.34, 0.5, 0.34, { all: ctx.SOLID, bottom: false }, [0.05, 0.05, 0.05]);
  g.box([x, y, z], n, 0.12, 3.2, 0.12, { all: ctx.SOLID, bottom: false, top: false }, [0.05, 0.05, 0.05]);
  gl.box([x, y + 3.2, z], n, 0.36, 0.55, 0.36, { all: ctx.GLOW, bottom: false, top: false }, [2.6, 1.7, 0.85]);
  g.cyl([x, y + 3.75, z], 0.32, 0.02, 0.35, 4, ctx.SOLID, [0.05, 0.05, 0.05]);
  ctx.lights.add(x, y + 3.4, z, 0.75, 7);
}
function tree(ctx, s, x, y, z, k, sc = 1) {
  const g = ctx.chunks.get(s, 'near', 'misc'); const uv = ctx.muv('tree' + k);
  const w = 6.5 * sc, h = 9.5 * sc;
  for (const a of [0.3, 1.87]) { const n = [Math.cos(a), Math.sin(a)]; g.panel([x, y, z], n, w, h, uv, [0.85, 0.85, 0.85], 0.25, 0.05); }
}
export { tree };
function car(ctx, s, F, paint) {
  const g = ctx.chunks.get(s, 'near', 'misc'); const gl = ctx.chunks.get(s, 'near', 'glow');
  const fwd = [-F.t[0] * 0, 0]; const along = [F.f[0], F.f[1]];
  const c = [F.x, F.y + 0.02, F.z];
  const col = colOf(paint);
  // body (front normal = along road)
  g.box([c[0], c[1] + 0.28, c[2]], along, 1.8, 0.7, 4.5, { all: ctx.SOLID, bottom: false }, col, 0.2);
  g.box(add2([c[0], c[1] + 0.98, c[2]], along, -0.2), along, 1.6, 0.55, 2.4, { all: ctx.SOLID, bottom: false }, [0.06, 0.07, 0.08], 0.1);
  for (const sg of [-1, 1]) for (const a of [-1.45, 1.45]) { const w = add2(add2(c, F.t, sg * 0.86), along, a); g.box([w[0], c[1], w[2]], [F.t[0], F.t[1]], 0.62, 0.62, 0.3, { all: ctx.SOLID, top: false, bottom: false }, [0.03, 0.03, 0.03]); }
  const rear = add2(c, along, -2.26);
  for (const sg of [-0.7, 0.7]) { const p = add2(rear, F.t, sg); gl.panel([p[0], c[1] + 0.75, p[2]], [-along[0], -along[1]], 0.3, 0.12, ctx.GLOW, [0.5, 0.04, 0.03]); }
}
function ped(ctx, s, x, y, z, n, k) { ctx.chunks.get(s, 'near', 'misc').panel([x, y, z], n, 0.62, 1.78, ctx.muv('ped' + k), [0.9, 0.9, 0.9], 0.3, 0.1); }
export { ped };
function hydrant(ctx, s, x, y, z) { const g = ctx.chunks.get(s, 'near', 'misc'); g.cyl([x, y, z], 0.17, 0.17, 0.6, 6, ctx.SOLID, [0.6, 0.05, 0.04], [0, 0]); g.dome([x, y + 0.6, z], 0.17, 1, 6, 2, ctx.SOLID, [0.6, 0.05, 0.04]); g.box([x, y + 0.35, z], [1, 0], 0.5, 0.12, 0.12, { all: ctx.SOLID }, [0.6, 0.05, 0.04]); }
function newsbox(ctx, s, F, k) {
  const g = ctx.chunks.get(s, 'near', 'misc'); const c = [F.x, F.y + 0.15, F.z];
  const boxCols = [[0.11, 0.3, 0.63], [0.78, 0.06, 0.18], [0.16, 0.48, 0.23], [0.9, 0.89, 0.85]];
  g.box(c, F.n, 0.5, 1.05, 0.45, { all: ctx.SOLID, front: ctx.muv('newsbox' + k), bottom: false }, boxCols[k], 0.35);
}
export function tSign(ctx, s, x, y, z, n, station) {
  const g = ctx.chunks.get(s, 'near', 'misc');
  g.box([x, y, z], n, 0.14, 3.4, 0.14, { all: ctx.SOLID, bottom: false }, [0.08, 0.08, 0.08]);
  const t = [n[1], -n[0]];
  for (const sg of [1, -1]) { const nn = [n[0] * sg, n[1] * sg]; const p = add2([x, y, z], nn, 0.09); g.panel([p[0], y + 3.4, p[2]], nn, 1.0, 1.0, ctx.muv('tsign')); if (station != null) g.panel([p[0], y + 2.7, p[2]], nn, 2.2, 0.42, ctx.muv('station' + station)); }
  ctx.lights.add(x, y + 3.6, z, 0.3, 4);
}
function signal(ctx, s, F, side, bladeName) {
  const g = ctx.chunks.get(s, 'near', 'misc'), gl = ctx.chunks.get(s, 'near', 'glow');
  const c = [F.x, F.y + 0.15, F.z];
  g.box(c, F.n, 0.18, 4.6, 0.18, { all: ctx.SOLID, bottom: false }, [0.07, 0.09, 0.07]);
  const face = [-F.f[0], -F.f[1]]; // faces oncoming driver
  const head = add2(add2(c, face, 0.2), F.n, 0.0);
  g.panel([head[0], c[1] + 3.0, head[2]], face, 0.42, 1.05, ctx.muv('signal'));
  const green = (Math.floor(s / 10) % 3) !== 0;
  const lamp = add2(head, face, 0.03);
  gl.panel([lamp[0], c[1] + 3.0 + (green ? 0.15 : 0.82), lamp[2]], face, 0.26, 0.24, ctx.GLOW, green ? [0.2, 2.4, 1.1] : [2.6, 0.2, 0.1]);
  ctx.lights.add(lamp[0], c[1] + 3.3, lamp[2], 0.12, 5);
  const bi = Math.max(0, BLADES.indexOf(bladeName));
  for (const sg of [1, -1]) { const nn = [F.f[0] * sg, F.f[1] * sg]; const p = add2(c, nn, 0.1); g.panel([p[0], c[1] + 4.1, p[2]], nn, 1.6, 0.3, ctx.muv('blade' + bi)); }
  g.panel(add2([c[0], c[1] + 2.2, c[2]], face, 0.14), face, 0.3, 0.3, ctx.muv('walk'));
}

// ------- main street builder -------
export function buildStreets(ctx) {
  const { R, HALF_W } = ctx;
  for (const [a, b, side, spec] of STREETS) {
    const s1 = b < a ? b + ctx.L : b;
    const df = spec.front || (spec.parking ? 21 : 19.2);
    const curbIn = HALF_W + 0.95;
    // ground: parking lane / curb / sidewalk / building plot
    if (spec.parkway) {
      band(ctx, a, s1, side, curbIn, curbIn + 3.2, K.GRASS, { dy: 0.05 });
      band(ctx, a, s1, side, curbIn + 3.2, df - 3, K.GRASS, { dy: 0.1 });
      band(ctx, a, s1, side, df - 3, df + 0.5, K.BRICK, { dy: 0.15 });
    } else if (spec.mall) {
      band(ctx, a, s1, side, curbIn, 16.6, K.GRANITE, { dy: 0.15, curbFace: true });
      band(ctx, a, s1, side, 16.6, 20.5, K.GRASS, { dy: 0.15 });
      band(ctx, a, s1, side, 20.5, 23.5, K.GRAVEL, { dy: 0.15 });
      band(ctx, a, s1, side, 23.5, 27.5, K.GRASS, { dy: 0.15 });
      band(ctx, a, s1, side, 27.5, 28.0, K.GRANITE, { dy: 0.15, curbFace: true });
      band(ctx, a, s1, side, 28.0, 38.5, K.ASPHALT, { dy: 0.02 });
      band(ctx, a, s1, side, 38.5, df, K.BRICK, { dy: 0.15 });
    } else if (spec.parking) {
      band(ctx, a, s1, side, curbIn, 16.6, K.ASPHALT, { dy: 0.03 });
      band(ctx, a, s1, side, 16.6, 16.95, K.GRANITE, { dy: 0.15, curbFace: true });
      band(ctx, a, s1, side, 16.95, df + 0.5, K.BRICK, { dy: 0.15 });
    } else {
      band(ctx, a, s1, side, curbIn, curbIn + 0.4, K.GRANITE, { dy: 0.15 });
      band(ctx, a, s1, side, curbIn + 0.4, df + 0.5, K.BRICK, { dy: 0.15 });
    }
    band(ctx, a, s1, side, df + 0.5, 95, K.CONCRETE, { dy: 0.1, skirt: true, step: 8 });

    // lots
    let s = a, afterCross = false;
    const st = { built: 0, lim: 0, foot: 0, res: 0 }; (ctx.stats = ctx.stats || {})[a + (side > 0 ? 'R' : 'L')] = st;
    ctx.flanks = ctx.flanks || [];
    while (s < s1) {
      const cr = ctx.crossAt(s);
      if (cr) { s += 14; afterCross = true; continue; }
      if (ctx.reserved(s, side, 2)) { s += 4; st.res++; continue; }
      const lw = R.range(spec.lotW[0], spec.lotW[1]);
      const sc = s + lw / 2;
      if (ctx.crossAt(sc + lw / 2) || ctx.reserved(sc + lw / 2, side, 2)) { s += 3; continue; }
      const lim = ctx.limit(sc, side);
      let dp = R.range(spec.depth[0], spec.depth[1]);
      if (df + dp > lim) dp = lim - df;
      if (dp < 6) st.lim++;
      if (dp >= 6) {
        const F = lotFrame(ctx, ctx.wrap(sc), side, df + dp / 2);
        // curvature correction: on inside of bends shrink the lot width
        if (footprintClear(ctx, F, lw * 0.98, dp, df - 0.8)) {
          st.built++;
          const chunks = ctx.detail ? { get: (s, layer, mat) => ctx.chunks.get(s, `simple-${layer}`, mat) } : ctx.chunks;
          const lot = buildLot({ ...ctx, chunks }, ctx.wrap(sc), side, spec, lw, df, dp, 'mid');
          if (ctx.detail) detailedLot(ctx, ctx.wrap(sc), side, spec, lw, dp, lot);
          if (afterCross) ctx.flanks.push({ s: ctx.wrap(s), side, df, dp, H: lot.H, yG: lot.yG });
          afterCross = false;
          // second row / backfill
          const d2 = df + dp + R.range(3, 7), dp2 = R.range(12, 22);
          if (R() < 0.75 && d2 + dp2 < ctx.limit(sc, side)) backBlock(ctx, ctx.wrap(sc), side, d2, dp2, lw * R.range(1.0, 1.6), spec);
        } else st.foot++;
      }
      s += lw + (R() < 0.06 ? R.range(1, 3) : 0);
    }

    // furniture
    const yOf = ss => ctx.track.sample(ctx.wrap(ss), 0).y + 0.15;
    const sw0 = spec.parkway ? df - 3 : spec.mall ? 38.5 : spec.parking ? 16.95 : curbIn + 0.4;
    for (let ss = a + 3; ss < s1 - 2; ss += 1) {
      const S = ctx.wrap(ss); if (ctx.reserved(S, side, 1)) continue;
      const y = yOf(ss); const cr = ctx.crossAt(S);
      const lim = ctx.limit(S, side); if (lim < sw0 + 2) continue;
      const k = Math.round(ss);
      if (spec.trees && k % spec.trees === 0 && !cr && !ctx.coreLampNear(S, side, 4)) { const F = frame(ctx.track, S, side * (sw0 + 0.9)); tree(ctx, S, F.x, y, F.z, R.int(0, 2), R.range(0.9, 1.2)); }
      if (spec.lamps !== 'none' && k % spec.lampEvery === 7 && !cr) { const F = frame(ctx.track, S, side * (sw0 + 0.55)); gasLamp(ctx, S, F.x, y, F.z, spec.lamps === 'led'); }
      if (spec.mall) {
        if (k % 9 === 0) { const F = frame(ctx.track, S, side * 18.5); tree(ctx, S, F.x, y, F.z, R.int(0, 2), 1.35); const F2 = frame(ctx.track, S + 4, side * 25.5); tree(ctx, S, F2.x, y, F2.z, R.int(0, 2), 1.3); }
        if (k % 26 === 13) { const F = frame(ctx.track, S, side * 20.9); gasLamp(ctx, S, F.x, y, F.z); const F2 = frame(ctx.track, S, side * 23.1); gasLamp(ctx, S, F2.x, y, F2.z); }
        if (k % 31 === 5) { const F = lotFrame(ctx, S, side, 23.6); ctx.chunks.get(S, 'near', 'misc').panel([F.x, y, F.z], [-F.n[0], -F.n[1]], 1.8, 0.9, ctx.muv('bench')); }
        if (R() < 0.03) { const F = lotFrame(ctx, S, side, R.range(21, 23)); ped(ctx, S, F.x, y, F.z, R() < 0.5 ? F.f : [-F.f[0], -F.f[1]], R.int(0, 7)); }
        if (k % 7 === 0 && R() < 0.7) { const F = lotFrame(ctx, S, side, 37.2); car(ctx, S, F, R.pick(['#1c1f24', '#8a8f96', '#2a3a5a', '#6a1418', '#e8e6e0', '#4a4a4f'])); }
      }
      if (spec.parking && !cr && k % 6 === 0 && R() < 0.72 && !ctx.coreLampNear(S, side, 3.2) && lim > 18) {
        const F = lotFrame(ctx, S, side, 15.55); car(ctx, S, F, R.pick(['#1c1f24', '#8a8f96', '#2a3a5a', '#6a1418', '#e8e6e0', '#2e3a2e', '#4a4a4f', '#5a5d62']));
      }
      if (spec.hydrant && k % spec.hydrant === 31) { const F = frame(ctx.track, S, side * (sw0 + 0.5)); hydrant(ctx, S, F.x, y, F.z); }
      if (spec.peds && R() < spec.peds) { const F = lotFrame(ctx, S, side, R.range(sw0 + 1.2, (spec.mall ? 42 : df) - 0.6)); ped(ctx, S, F.x, y, F.z, R() < 0.5 ? F.f : [-F.f[0], -F.f[1]], R.int(0, 7)); }
      if (spec.vendors && R() < spec.vendors) { const F = lotFrame(ctx, S, side, sw0 + 1.6); ctx.chunks.get(S, 'near', 'misc').panel([F.x, y, F.z], F.n, 2.6, 1.95, ctx.muv('vendor'), [1, 1, 1], 0.4, 0.2); ctx.lights.add(F.x, y + 1.5, F.z, 0.3, 4); }
      if (cr && Math.abs(ctx.wrap(S - cr[0] + ctx.L / 2) - ctx.L / 2 - 6.5) < 0.5) {
        const F = lotFrame(ctx, S, side, sw0 + 0.6); signal(ctx, S, F, side, cr[1]);
        if (spec.newsbox && R() < 0.8) for (let q = 0; q < R.int(1, 3); q++) { const N = lotFrame(ctx, S + 1.5 + q * 0.6, side, sw0 + 1.6); newsbox(ctx, S, N, R.int(0, 3)); }
      }
      if (cr && Math.abs(ctx.wrap(S - cr[0] + ctx.L / 2) - ctx.L / 2) < 0.5 && !spec.parkway) band(ctx, S - 7, S + 7, side, sw0, Math.min(lim, 90), K.ASPHALT, { dy: 0.05, step: 14 });
      if (spec.banners && k % 40 === 20 && spec.lamps !== 'none') { const F = lotFrame(ctx, S + 7, side, sw0 + 0.55); ctx.chunks.get(S, 'near', 'misc').panel([F.x, y + 2.3, F.z], F.f, 0.6, 1.2, ctx.muv('banner' + (R() < 0.5 ? 0 : 1))); }
    }
    for (const [ts, st] of spec.station || []) { const F = lotFrame(ctx, ts, side, sw0 + 1.0); tSign(ctx, ts, F.x, yOf(ts), F.z, F.f, st); }
  }
}

function backBlock(ctx, s, side, d2, dp2, w, spec) {
  const { R } = ctx; const F = lotFrame(ctx, s, side, d2 + dp2 / 2);
  if (!footprintClear(ctx, F, w, dp2, d2 - 1)) return;
  const yG = ctx.track.sample(s, 0).y + 0.1;
  const fl = R.int(spec.farFloors[0], spec.farFloors[1]);
  const glass = spec.glassFar && R() < spec.glassFar;
  const id = glass ? R.pick(['glass', 'glassblue']) : R.pick(spec.facades);
  const H = fl * 3.3; const g = ctx.chunks.get(s, 'mid', 'fac');
  g.box([F.x, yG - 0.3, F.z], F.n, w, H + 0.3, dp2, { front: false, back: false, left: ctx.fuv(glass ? id : 'brick', 0, 0, 1, Math.min(1, fl / 8)), right: ctx.fuv(glass ? id : 'brick', 0, 0, 1, Math.min(1, fl / 8)), top: ctx.fuv('tar') }, [0.75, 0.75, 0.75]);
  facadeFront(ctx, g, add2([F.x, yG, F.z], F.n, dp2 / 2 + 0.01), F.n, w, fl, 3.3, id, Math.max(2, Math.round(w / 2.6)), 0.02);
  if (R() < 0.4) g.box(add2([F.x, yG + H, F.z], F.n, -dp2 / 4), F.n, 2.2, 2.0, 2.2, { all: ctx.fuv('steel'), bottom: false }, [0.6, 0.6, 0.6]);
}

// distant fill on the outside so elevated stretches overlook a continuous city
export function buildFar(ctx, ranges) {
  const { R } = ctx;
  for (const [a, b, side, floors, ids, dMin = 70, dMax = 320] of ranges) {
    const s1 = b < a ? b + ctx.L : b;
    for (let s = a; s < s1; s += R.range(18, 34)) {
      const S = ctx.wrap(s); const lim = ctx.limit(S, side);
      const d = R.range(dMin, dMax); const w = R.range(16, 34), dp = R.range(16, 34);
      if (d + dp / 2 > lim) continue;
      const F = lotFrame(ctx, S, side, d);
      if (!footprintClear(ctx, F, w, dp, Math.max(30, dMin - 20))) continue;
      const fl = R.int(floors[0], floors[1]); const id = R.pick(ids); const H = fl * 3.3;
      const g = ctx.chunks.get(S, 'far', 'fac');
      const u = ctx.fuv(id, 0, 0, 1, Math.min(1, fl / 8));
      g.box([F.x, -0.3, F.z], F.n, w, H, dp, { all: u, bottom: false, top: ctx.fuv('tar') }, [0.8, 0.8, 0.8]);
    }
  }
}

export function finalize(ctx) {
  const { THREE, api } = ctx;
  const entries = ctx.chunks.build(THREE, api.scene, ctx.mats, { near: 380, mid: 1700, far: Infinity, detail: 330, 'simple-mid': 1700, 'simple-near': 380 });
  const pairs = new Map();
  for (const e of entries) {
    if (!/\|(detail|simple-)/.test(e.mesh.name)) continue;
    const bin = e.mesh.name.split('|')[0];
    if (!pairs.has(bin)) pairs.set(bin, []);
    pairs.get(bin).push(e);
    e.mesh.userData.bostonDetail = e.mesh.name.includes('|detail|');
  }
  for (const group of pairs.values()) {
    const bounds = new THREE.Box3();
    for (const e of group) bounds.union(e.mesh.geometry.boundingBox);
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    for (const e of group) {
      e.center.copy(sphere.center); e.radius = sphere.radius;
      if (!e.mesh.userData.bostonDetail) e.min = 330;
    }
  }
  for (const [k, c] of ctx.chunks.chunks) {
    if (c.mat !== 'ground' || c.geo.empty) continue;
    const mesh = api.scene.getObjectByName(`boston-${k}`);
    mesh.geometry.setAttribute('aKind', new THREE.Float32BufferAttribute(c.geo.kind, 1));
    mesh.geometry.setAttribute('aLight', new THREE.Float32BufferAttribute(c.geo.light, 1));
  }
  ctx.lod.push(...entries.filter(e => e.max !== Infinity));
  installLod(api.scene, ctx.lod);
}
