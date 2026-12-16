// Storrow Drive / Charles River: Esplanade, water with light reflections, docks, Hatch Shell, Cambridge bank, MIT, Longfellow.
import { band, K, gasLamp, tree, ped, lotFrame, footprintClear } from './streets.js';
import { frame } from './kit.js';

export const RIVER = { s0: 2300, s1: 3470 };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function riverBanks(ctx, s) {
  const S = ctx.wrap(s); if (S < RIVER.s0 || S > RIVER.s1) return null;
  const d0 = 26 + 40 * smooth(2600, 2635, S) * (1 - smooth(2715, 2750, S));
  const d1 = 470 - 365 * smooth(3230, 3420, S);
  return [d0, Math.min(d1, ctx.limit(S, 1))];
}
export const waterY = (ctx, s) => Math.max(0.08, ctx.track.sample(ctx.wrap(s), 0).y - 1.3);

const VS = `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `#define NL 32
uniform vec4 uL[NL]; uniform vec3 uC[NL]; uniform float uTime; uniform vec3 uSky; varying vec3 vW;
float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 V=vW-cameraPosition; float dist=max(length(V.xz),0.5); vec3 vd=normalize(V); vec2 fd=V.xz/dist;
  float rip=n2(vW.xz*vec2(0.22,0.6)+vec2(uTime*0.35,0.0))*0.6+n2(vW.xz*1.3-uTime*0.25)*0.4;
  float fres=pow(1.0-abs(vd.y),3.0);
  vec3 col=vec3(0.010,0.016,0.024)+uSky*fres*(0.55+0.5*rip);
  for(int i=0;i<NL;i++){
    vec3 L=uL[i].xyz-cameraPosition; float ld=length(L.xz);
    if(uL[i].w<=0.0||ld<2.0||dist>ld) continue;
    vec2 lD=L.xz/ld; if(dot(fd,lD)<0.0) continue;
    float c=fd.x*lD.y-fd.y*lD.x;
    float w=(uL[i].w*(0.5+1.2*rip))/ld+0.004;
    float a=exp(-(c*c)/(w*w));
    float r=dist/ld; float k=smoothstep(0.08,0.45,r)*(1.0-smoothstep(0.85,1.0,r));
    float fl=0.4+0.9*smoothstep(0.35,0.75,n2(vW.xz*vec2(0.8,2.2)+uTime*0.6));
    col+=uC[i]*a*k*fl;
  }
  gl_FragColor=vec4(col,1.0);
}`;

export function buildRiver(ctx) {
  const { THREE, api, track, R, HALF_W } = ctx;
  ctx.reflect = ctx.reflect || [];
  const curbIn = HALF_W + 0.95;
  // Esplanade: lawn, path, seawall
  for (let s = RIVER.s0; s < RIVER.s1; s += 4) {
    const b = riverBanks(ctx, s); if (!b) continue; const d0 = b[0];
    band(ctx, s, s + 4, 1, curbIn, curbIn + 0.4, K.GRANITE, { dy: 0.15, step: 4 });
    band(ctx, s, s + 4, 1, curbIn + 0.4, 17.5, K.GRASS, { dy: 0.12, step: 4 });
    band(ctx, s, s + 4, 1, 17.5, 20.0, K.GRAVEL, { dy: 0.13, step: 4 });
    band(ctx, s, s + 4, 1, 20.0, d0 - 0.6, K.GRASS, { dy: 0.12, step: 4 });
    band(ctx, s, s + 4, 1, d0 - 0.6, d0, K.GRANITE, { dy: 0.2, step: 4, skirt: true });
  }
  // water mesh
  const pos = [], idx = [];
  const step = 8;
  for (let s = RIVER.s0; s < RIVER.s1; s += step) {
    const sb = Math.min(s + step, RIVER.s1);
    const A = riverBanks(ctx, s), B = riverBanks(ctx, sb); if (!A || !B) continue;
    const ya = waterY(ctx, s), yb = waterY(ctx, sb);
    const a0 = track.sample(s, A[0] - 0.7), a1 = track.sample(s, A[1] + 4), b0 = track.sample(sb, B[0] - 0.7), b1 = track.sample(sb, B[1] + 4);
    const o = pos.length / 3;
    pos.push(a0.x, ya, a0.z, b0.x, yb, b0.z, b1.x, yb, b1.z, a1.x, ya, a1.z);
    idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(idx); geo.computeBoundingSphere();
  const uL = Array.from({ length: 32 }, () => new THREE.Vector4(0, 0, 0, 0));
  const uC = Array.from({ length: 32 }, () => new THREE.Color(0, 0, 0));
  const wm = new THREE.ShaderMaterial({ uniforms: { uL: { value: uL }, uC: { value: uC }, uTime: { value: 0 }, uSky: { value: new THREE.Color(0.10, 0.13, 0.19) } }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
  const water = new THREE.Mesh(geo, api.fogMaterial(wm));
  water.name = 'boston-charles'; water.matrixAutoUpdate = false; water.updateMatrix();
  api.scene.add(water);
  ctx.water = { uL, uC, mat: water.material };
  ctx.updaters.push((dt, t) => { const u = water.material.uniforms?.uTime; if (u) u.value = t; });

  const refl = (x, y, z, w, c) => ctx.reflect.push({ x, y, z, w, c });

  // Esplanade trees, lamps, benches, joggers
  for (let s = RIVER.s0 + 6; s < RIVER.s1 - 30; s += 1) {
    const b = riverBanks(ctx, s); const k = Math.round(s);
    if (ctx.inRange(s, 2622, 2735) || ctx.inRange(s, 3150, 3215)) continue;
    const y = track.sample(s, 0).y + 0.12;
    if (k % 11 === 0) { const F = frame(track, s, 22.5 + (k % 22 ? 0 : 1.5)); tree(ctx, s, F.x, y, F.z, R.int(0, 2), R.range(1.0, 1.3)); }
    if (k % 13 === 6) { const F = frame(track, s, 15.6); tree(ctx, s, F.x, y, F.z, R.int(0, 3), R.range(0.95, 1.2)); }
    if (k % 30 === 15) { const F = frame(track, s, 20.6); gasLamp(ctx, s, F.x, y, F.z); }
    if (k % 45 === 30) { const F = lotFrame(ctx, s, 1, 21.2); ctx.chunks.get(s, 'near', 'misc').panel([F.x, y, F.z], [-F.n[0], -F.n[1]], 1.8, 0.9, ctx.muv('bench')); }
    if (R() < 0.012) { const F = lotFrame(ctx, s, 1, R.range(18, 19.5)); ped(ctx, s, F.x, y, F.z, R() < 0.5 ? F.f : [-F.f[0], -F.f[1]], R.int(0, 7)); }
  }

  // Community Boating docks + sailboats
  for (let s = 2425; s < 2545; s += 30) {
    const b = riverBanks(ctx, s); const wy = waterY(ctx, s) + 0.45;
    const g = ctx.chunks.get(s, 'mid', 'fac');
    const q = (sa, sb, da, db) => { const p0 = track.sample(sa, da), p1 = track.sample(sb, da), p2 = track.sample(sb, db), p3 = track.sample(sa, db); g.quad([p0.x, wy, p0.z], [p3.x, wy, p3.z], [p2.x, wy, p2.z], [p1.x, wy, p1.z], ctx.fuv('wood'), [0.8, 0.8, 0.8], 0.15); };
    q(s, s + 3, b[0], b[0] + 34); q(s - 6, s + 9, b[0] + 34, b[0] + 37);
    for (let j = 0; j < 4; j++) for (const off of [-4.5, 7.5]) {
      if (R() < 0.25) continue;
      const F = lotFrame(ctx, s + off, 1, b[0] + 8 + j * 8); const gm = ctx.chunks.get(s, 'mid', 'misc');
      const c = [F.x, wy - 0.4, F.z];
      gm.box(c, F.n, 1.7, 0.7, 5.4, { all: ctx.SOLID, bottom: false }, [0.85, 0.85, 0.82], 0.25);
      gm.box([c[0], wy + 0.3, c[2]], F.n, 0.12, 8.5, 0.12, { all: ctx.SOLID, bottom: false }, [0.75, 0.75, 0.72]);
      gm.panel([c[0] + F.n[0] * 0.2, wy + 1.1, c[2] + F.n[1] * 0.2], [F.t[0], F.t[1]], 3.4, 7.2, ctx.muv('sail'), [0.9, 0.9, 0.88], 0.25);
    }
    const L = track.sample(s, b[0] + 36); ctx.chunks.get(s, 'mid', 'glow').box([L.x, wy, L.z], [1, 0], 0.2, 1.4, 0.2, { all: ctx.GLOW }, [2.4, 1.8, 1.0]);
    refl(L.x, wy + 1.4, L.z, 0.6, [0.9, 0.6, 0.3]);
  }

  // Hatch Shell
  {
    const s = 2678, b = riverBanks(ctx, s); const F = lotFrame(ctx, s, 1, b[0] - 14);
    const y = track.sample(s, 0).y + 0.15; const g = ctx.chunks.get(s, 'mid', 'lm'); const R0 = 15, H = 13.5;
    const C = [F.x, y, F.z]; const P = (a, bb) => [C[0] - F.n[0] * Math.cos(a) * Math.cos(bb) * R0 + F.t[0] * Math.sin(a) * Math.cos(bb) * R0, y + 1.2 + Math.sin(bb) * H, C[2] - F.n[1] * Math.cos(a) * Math.cos(bb) * R0 + F.t[1] * Math.sin(a) * Math.cos(bb) * R0];
    const SEG = 14, RG = 6;
    for (let i = 0; i < SEG; i++) for (let j = 0; j < RG; j++) {
      const a0 = -Math.PI / 2 + i / SEG * Math.PI, a1 = -Math.PI / 2 + (i + 1) / SEG * Math.PI, b0 = j / RG * Math.PI / 2, b1 = (j + 1) / RG * Math.PI / 2;
      const uv = ctx.luv('hatch', i / SEG, j / RG, (i + 1) / SEG, (j + 1) / RG);
      g.quad(P(a1, b0), P(a0, b0), P(a0, b1), P(a1, b1), uv, [1, 1, 1], 0.2);
    }
    ctx.chunks.get(s, 'mid', 'fac').box(add(C, F.n, -2), F.n, 26, 1.2, 14, { all: ctx.fuv('granite'), bottom: false }, [0.9, 0.9, 0.9], 0.3);
    api.registerLandmark('Hatch Shell', new THREE.Vector3(C[0], y + 8, C[2]));
    api.addBuilding({ x: C[0], z: C[2], w: 30, d: 16, h: 14 });
    ctx.lights.add(C[0], y + 6, C[2], 0.8, 18);
    refl(C[0], y + 6, C[2], 4, [0.9, 0.85, 0.75]);
  }

  // Cambridge bank + Memorial Drive skyline
  for (let s = RIVER.s0; s < RIVER.s1 - 20; s += 6) {
    const b = riverBanks(ctx, s), b2 = riverBanks(ctx, s + 6); if (!b || !b2 || b[1] < 100) continue;
    band(ctx, s, s + 6, 1, b[1], b[1] + 260, K.GRASS, { dy: -0.6, step: 6, layer: 'far' });
  }
  let k = 0;
  for (let s = RIVER.s0 + 10; s < 3400; s += R.range(24, 40)) {
    const b = riverBanks(ctx, s); if (!b || b[1] < 140) continue;
    const mit = ctx.inRange(s, 2640, 2860);
    const d = b[1] + (mit ? R.range(150, 200) : R.range(22, 40)), w = R.range(22, 42), dp = R.range(18, 30);
    const F = lotFrame(ctx, s, 1, d + dp / 2); if (!footprintClear(ctx, F, w, dp, 60)) continue;
    const y = track.sample(s, 0).y - 0.6; const fl = mit ? R.int(5, 9) : R.int(4, 13);
    const id = R.pick(mit ? ['mit', 'limestone', 'office'] : ['cambridge', 'redbrick2', 'office', 'glass', 'limestone', 'darkbrick']);
    const H = farBlock(ctx, s, F, w, dp, fl, id, y);
    if (k++ % 2 === 0) { const p = add([F.x, y + H * 0.55, F.z], F.n, dp / 2); refl(p[0], p[1], p[2], 3.5, [0.55, 0.42, 0.28]); }
    if (R() < 0.3 && fl > 9) { ctx.chunks.get(s, 'far', 'glow').box([F.x, y + H, F.z], F.n, 0.6, 0.6, 0.6, { all: ctx.GLOW }, [3, 0.1, 0.05]); }
    // second row (higher) for skyline depth
    if (R() < 0.6) { const F2 = lotFrame(ctx, s + R.range(-10, 10), 1, d + dp + R.range(25, 80)); if (footprintClear(ctx, F2, w, dp, 60)) farBlock(ctx, s, F2, w * 1.1, dp, R.int(6, 18), R.pick(['office', 'glass', 'glassblue', 'cambridge']), y); }
  }
  // MIT Great Dome (Building 10) + Killian Court wings
  {
    const s = 2750, b = riverBanks(ctx, s); const F = lotFrame(ctx, s, 1, b[1] + 70); const y = track.sample(s, 0).y - 0.6;
    const g = ctx.chunks.get(s, 'far', 'fac');
    farBlock(ctx, s, F, 52, 30, 6, 'mit', y, 0.35);
    for (const sg of [-1, 1]) { const Fw = { ...F, x: F.x + F.t[0] * sg * 62 + F.n[0] * 30, z: F.z + F.t[1] * sg * 62 + F.n[1] * 30 }; farBlock(ctx, s, rot(Fw, sg), 70, 20, 6, 'mit', y, 0.3); }
    const front = add([F.x, y, F.z], F.n, 17);
    for (let i = 0; i < 10; i++) { const c = add(front, F.t, -19 + i * 4.2); g.cyl(c, 1.0, 0.9, 19, 8, ctx.fuv('limestone'), [1, 1, 1], null, 0.6); }
    g.box(add([F.x, y + 19, F.z], F.n, 15), F.n, 46, 3.5, 5, { all: ctx.fuv('limestone'), bottom: false }, [1, 1, 1], 0.6);
    const top = [F.x, y + 20.4, F.z];
    g.cyl(top, 15.5, 15.5, 6, 20, ctx.fuv('limestone'), [1, 1, 1], null, 0.55);
    g.dome([top[0], top[1] + 6, top[2]], 15.5, 0.42, 20, 5, ctx.fuv('white'), [0.95, 0.95, 0.95], 0.65);
    g.cyl([top[0], top[1] + 12.5, top[2]], 1.4, 1.2, 1.6, 8, ctx.fuv('white'), [1, 1, 1], ctx.SOLID.slice(0, 2), 0.7);
    api.registerLandmark('MIT Great Dome', new THREE.Vector3(top[0], top[1] + 6, top[2]));
    api.addBuilding({ x: F.x, z: F.z, w: 52, d: 30, h: 33 });
    refl(top[0], top[1] + 5, top[2], 9, [0.65, 0.62, 0.55]);
  }
  // Longfellow Bridge
  {
    const s = 3185, b = riverBanks(ctx, s); const wy = waterY(ctx, s);
    const dA = 21, dB = b[1] + 20;
    archBridge(ctx, s, dA, dB, { deckY: wy + 10.5, width: 22, spans: 9, tex: 'granite', rise: 6.5, towers: true, refl });
    const m = track.sample(s, (dA + dB) / 2);
    api.registerLandmark('Longfellow Bridge', new THREE.Vector3(m.x, wy + 12, m.z));
  }
  // Weeks Footbridge (Harvard)
  {
    const s = 3420, b = riverBanks(ctx, s); const wy = waterY(ctx, s);
    archBridge(ctx, s, 22, b[1] + 14, { deckY: wy + 6.5, width: 6, spans: 3, tex: 'brick', rise: 4.5, towers: false, refl, hump: 1.8 });
    const m = track.sample(s, b[1] / 2);
    api.registerLandmark('Weeks Footbridge', new THREE.Vector3(m.x, wy + 6, m.z));
  }
  // upload reflections
  const list = ctx.reflect.slice(0, 32);
  list.forEach((r, i) => { uL[i].set(r.x, r.y, r.z, r.w); uC[i].setRGB(r.c[0], r.c[1], r.c[2]); });
}

const add = (c, a, k) => [c[0] + a[0] * k, c[1], c[2] + a[1] * k];
function rot(F, sg) { return { ...F, n: [F.t[0] * -sg, F.t[1] * -sg], t: [F.n[0] * sg, F.n[1] * sg] }; }

export function farBlock(ctx, s, F, w, dp, fl, id, y, wash = 0.03, layer = 'far') {
  const g = ctx.chunks.get(s, layer, 'fac'); const fh = 3.4, H = fl * fh;
  const sideUV = ctx.fuv(id, 0, 0, 1, Math.min(1, fl / 8));
  g.box([F.x, y - 0.4, F.z], F.n, w, H + 0.4, dp, { front: false, back: sideUV, left: sideUV, right: sideUV, top: ctx.fuv('tar') }, [0.78, 0.78, 0.78], wash * 0.5);
  const c = add([F.x, y, F.z], F.n, dp / 2 + 0.02); const t = F.t; const bays = Math.max(1, Math.round(w / 2.6)); const bw = w / bays;
  for (let b0 = 0; b0 < bays; b0 += 4) {
    const nb = Math.min(4, bays - b0); const cx = add(c, t, -w / 2 + (b0 + nb / 2) * bw);
    for (let f = 0; f < fl; f += 8) { const nf = Math.min(8, fl - f); g.panel([cx[0], y + f * fh, cx[2]], F.n, nb * bw, nf * fh, ctx.fuv(id, 0, f === 0 ? 0 : (8 - nf) / 8, nb / 4, f === 0 ? nf / 8 : 1), [1, 1, 1], wash, wash * 0.3); }
  }
  ctx.api.addBuilding({ x: F.x, z: F.z, w, d: dp, h: H });
  return H;
}

// Masonry arch bridge running laterally away from the road at track position s, from lateral dA to dB (driver-right).
export function archBridge(ctx, s, dA, dB, { deckY, width, spans, tex, rise, towers, refl, hump = 0 }) {
  const { track } = ctx; const g = ctx.chunks.get(s, 'far', 'fac'), gl = ctx.chunks.get(s, 'far', 'glow');
  const F = frame(track, s, 0); const f = F.f, r = F.r;
  const P = (d, along, y) => [F.x + r[0] * d + f[0] * along, y, F.z + r[1] * d + f[1] * along];
  const hw = width / 2, L = dB - dA, n = spans * 6;
  const deck = d => deckY + hump * Math.sin(Math.PI * (d - dA) / L);
  const wyOf = d => deckY - rise - 3.2;
  const archBot = d => { const u = (d - dA) / L * spans; const fr = u - Math.floor(u); return wyOf(d) + 0.2 + rise * Math.sqrt(Math.max(0, 1 - Math.pow(2 * fr - 1, 2))) * 0.95; };
  const uvT = ctx.fuv(tex);
  for (let i = 0; i < n; i++) {
    const d0 = dA + L * i / n, d1 = dA + L * (i + 1) / n;
    for (const sg of [-1, 1]) {
      const a0 = P(d0, sg * hw, archBot(d0)), a1 = P(d1, sg * hw, archBot(d1)), b1 = P(d1, sg * hw, deck(d1) + 1.1), b0 = P(d0, sg * hw, deck(d0) + 1.1);
      g.quad(a0, a1, b1, b0, uvT, [0.85, 0.85, 0.85], 0.25); g.quad(a1, a0, b0, b1, uvT, [0.85, 0.85, 0.85], 0.25);
    }
    const u0 = P(d0, -hw, archBot(d0)), u1 = P(d1, -hw, archBot(d1)), v1 = P(d1, hw, archBot(d1)), v0 = P(d0, hw, archBot(d0));
    g.quad(u0, v0, v1, u1, uvT, [0.5, 0.5, 0.5]); g.quad(u1, v1, v0, u0, uvT, [0.5, 0.5, 0.5]);
    const t0 = P(d0, -hw + 0.3, deck(d0)), t1 = P(d1, -hw + 0.3, deck(d1)), w1 = P(d1, hw - 0.3, deck(d1)), w0 = P(d0, hw - 0.3, deck(d0));
    g.quad(t0, t1, w1, w0, ctx.fuv('tar'), [0.6, 0.6, 0.6]); g.quad(w0, w1, t1, t0, ctx.fuv('tar'), [0.6, 0.6, 0.6]);
  }
  // piers
  for (let j = 0; j <= spans; j++) {
    const d = dA + L * j / spans; const c = P(d, 0, wyOf(d) - 0.5);
    g.box(c, r, width + 2.4, deck(d) + 1.1 - c[1], 3.4, { all: uvT, bottom: false }, [0.8, 0.8, 0.8], 0.2);
    if (j > 0 && j < spans) for (const sg of [-1, 1]) {
      const lp = P(d, sg * (hw - 0.4), deck(d) + 1.1);
      gl.box(lp, f, 0.35, 0.6, 0.35, { all: ctx.GLOW }, [2.6, 1.9, 1.0]);
      g.box(lp, f, 0.12, 4.0, 0.12, { all: ctx.SOLID, bottom: false }, [0.08, 0.08, 0.08]);
      gl.box([lp[0], lp[1] + 4.0, lp[2]], f, 0.45, 0.6, 0.45, { all: ctx.GLOW, bottom: false }, [2.8, 2.0, 1.1]);
      if (refl && j % 2 === 1) refl(lp[0], lp[1] + 4, lp[2], 1.2, [1.0, 0.7, 0.35]);
    }
  }
  if (towers) { // "salt and pepper shakers": paired granite towers at the central piers
    const mid = Math.floor(spans / 2);
    for (const j of [mid, mid + 1]) {
      const d = dA + L * j / spans;
      for (const sg of [-1, 1]) {
        const c = P(d, sg * (hw + 1.6), deck(d)); const cap = ctx.fuv('granite');
        g.cyl(c, 3.0, 2.7, 12, 8, cap, [0.88, 0.86, 0.82], null, 0.45);
        g.cyl([c[0], c[1] + 12, c[2]], 3.2, 3.2, 1.0, 8, cap, [0.9, 0.88, 0.84], null, 0.45);
        g.dome([c[0], c[1] + 13, c[2]], 2.9, 1.1, 8, 3, cap, [0.82, 0.8, 0.76], 0.4);
        g.cyl([c[0], c[1] + 16, c[2]], 0.5, 0.1, 1.4, 6, cap, [0.82, 0.8, 0.76], null, 0.4);
        if (refl) refl(c[0], c[1] + 8, c[2], 2.0, [0.65, 0.6, 0.5]);
      }
    }
  }
}
