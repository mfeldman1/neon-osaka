import * as THREE from 'three';
import { contactShadowTexture } from './fx.js';

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
const GLOW = glowTex();

const spow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const sstep = t => t * t * (3 - 2 * t);
// smooth piecewise interpolation over [[z, v], ...] sorted by descending z
function tbl(t, z) {
  if (z >= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (z >= t[i][0]) { const [z0, v0] = t[i - 1], [z1, v1] = t[i]; return v1 + (v0 - v1) * sstep((z - z1) / (z0 - z1)); }
  return t[t.length - 1][1];
}

// Body styles loosely modelled on Japanese performance cars: GT coupe, fastback, mid-engine wedge
const STYLES = [
  { top: [[2.25, 0.6], [2.15, 0.66], [1.9, 0.72], [1.2, 0.79], [0.78, 0.88], [0, 0.93], [-1.0, 0.95], [-1.9, 0.97], [-2.2, 0.96], [-2.25, 0.92]],
    cab: { z0: 0.78, rf: 0.02, rr: -0.72, z1: -1.48, roof: 1.3, wb: 0.84 }, flare: 0.07, wing: 'gt' },
  { top: [[2.25, 0.56], [2.12, 0.62], [1.8, 0.7], [0.9, 0.82], [0.58, 0.87], [0, 0.91], [-1.2, 0.95], [-2.0, 1.0], [-2.25, 0.93]],
    cab: { z0: 0.58, rf: -0.14, rr: -0.58, z1: -1.78, roof: 1.25, wb: 0.82 }, flare: 0.05, wing: 'duck' },
  { top: [[2.25, 0.52], [2.1, 0.58], [1.5, 0.67], [1.05, 0.76], [0, 0.9], [-1.4, 0.97], [-2.2, 0.99], [-2.25, 0.94]],
    cab: { z0: 1.05, rf: 0.28, rr: -0.32, z1: -1.32, roof: 1.18, wb: 0.8 }, flare: 0.06, wing: 'lip' },
];
const HALF_L = 2.25, AXLE = 1.35, WHEEL_R = 0.34, TRACK_X = 0.8, ARCH_R = 0.41;

function lowerSection(st, z) {
  let yb = tbl([[2.25, 0.25], [2.0, 0.2], [-2.0, 0.21], [-2.25, 0.3]], z);
  let yt = tbl(st.top, z);
  let w = 0.92;
  const tf = Math.min(Math.max((z - 1.55) / 0.7, 0), 1), tr = Math.min(Math.max((-z - 1.7) / 0.55, 0), 1);
  w *= (1 - 0.24 * Math.pow(tf, 2.2)) * (1 - 0.12 * tr * tr);
  for (const za of [AXLE, -AXLE]) {
    const dz = z - za;
    w += st.flare * Math.exp(-((dz / 0.55) ** 2));
    yt += 0.06 * Math.exp(-((dz / 0.5) ** 2));
    if (Math.abs(dz) < ARCH_R) yb = Math.max(yb, WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - dz * dz) * 0.98);
  }
  const e = Math.min(HALF_L - z, z + HALF_L), k = Math.min(e / 0.13, 1), rf = Math.sqrt(1 - (1 - k) ** 2);
  const yc = (yb + yt) / 2, h = (yt - yb) / 2 * (0.78 + 0.22 * rf);
  return { w: w * (0.84 + 0.16 * rf), yc, h, yt };
}

function loft(rings, capFront, capRear) {
  const pos = [], idx = []; const R = rings.length, M = rings[0].length;
  rings.forEach(r => r.forEach(p => pos.push(p.x, p.y, p.z)));
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < M - 1; i++) {
    const a = j * M + i, b = a + 1, c = a + M, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  const cap = (ring, front) => {
    const base = pos.length / 3; const cx = ring.reduce((s, p) => s + p.x, 0) / ring.length, cy = ring.reduce((s, p) => s + p.y, 0) / ring.length;
    pos.push(cx, cy, ring[0].z); ring.forEach(p => pos.push(p.x, p.y, p.z));
    for (let i = 0; i < ring.length - 1; i++) front ? idx.push(base, base + 1 + i, base + 2 + i) : idx.push(base, base + 2 + i, base + 1 + i);
  };
  if (capFront) cap(rings[0], true);
  if (capRear) cap(rings[R - 1], false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

function cabinPoint(st, z, th, out = 0) {
  const c = st.cab; const belt = lowerSection(st, z).yt - 0.035;
  const roof = tbl([[c.z0, belt], [c.rf, c.roof], [c.rr, c.roof - 0.015], [c.z1, belt]], z);
  const mid = (c.z0 + c.z1) / 2, hl = (c.z0 - c.z1) / 2;
  const wb = c.wb - 0.1 * ((z - mid) / hl) ** 2;
  const s = spow(Math.sin(th), 2 / 2.6), x = spow(Math.cos(th), 2 / 2.6) * (wb + (wb * 0.7 - wb) * s);
  const H = Math.max(roof - belt, 0.001);
  return new THREE.Vector3(x * (1 + out), belt + H * s + out * 0.6, z);
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function plateTex(seed, kind = 'naniwa') {
  return canvasTex(512, 256, (x, w, h) => {
    x.fillStyle = '#f4f4ee'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kind === 'ma') {
      x.strokeStyle = '#23476d'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16);
      x.fillStyle = '#b52432'; x.font = 'italic bold 43px Georgia, serif'; x.fillText('Massachusetts', w / 2, 46);
      const letters = ['4XK', '7AB', '2JD', '5LM'][seed % 4];
      const digits = String(100 + (seed * 7919) % 900);
      x.fillStyle = '#183c68'; x.font = 'bold 106px "Helvetica Neue", Arial, sans-serif'; x.fillText(`${letters} ${digits}`, w / 2, 140);
      x.fillStyle = '#27466a'; x.font = 'bold 24px Georgia, serif'; x.fillText('The Spirit of America', w / 2, 211);
      return;
    }
    x.strokeStyle = '#1b6b3a'; x.lineWidth = 10; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#1b6b3a';
    const prefix = { naniwa: 'なにわ 330', kyoto: '京都 300', shinagawa: '品川 330' }[kind] || 'なにわ 330';
    x.font = `bold 62px ${'"Noto Sans JP", "Hiragino Sans", sans-serif'}`; x.fillText(prefix, w / 2, 62);
    x.font = 'bold 54px sans-serif'; x.fillText(kind === 'kyoto' ? 'き' : kind === 'shinagawa' ? 'す' : 'さ', 64, 170);
    const n = String(1000 + (seed * 7919) % 9000); x.font = 'bold 120px "Helvetica Neue", Arial, sans-serif'; x.fillText(n.slice(0, 2) + '-' + n.slice(2), w / 2 + 34, 172);
  });
}
function decalTex(num, accentCss) {
  return canvasTex(1024, 256, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.96)'; x.beginPath(); x.arc(150, 128, 100, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#111'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 130px "Helvetica Neue", Arial, sans-serif'; x.fillText(String(num), 150, 136);
    x.fillStyle = 'rgba(15,15,18,0.92)'; x.font = 'italic 900 92px "Helvetica Neue", Arial, sans-serif'; x.textAlign = 'left'; x.fillText('YOKOHAMA', 290, 100);
    x.fillStyle = accentCss; x.fillRect(290, 160, 680, 16);
    x.fillStyle = 'rgba(15,15,18,0.85)'; x.font = 'bold 46px "Helvetica Neue", Arial, sans-serif'; x.fillText('ADVAN · ENEOS · DAIKIN', 292, 218);
  });
}
const GRILLE = canvasTex(256, 128, (x, w, h) => {
  x.fillStyle = '#050506'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2a2b30'; x.lineWidth = 3;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 18; c++) { const cx = c * 15 + (r % 2) * 7.5, cy = r * 13 + 6; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * 6.5, cy + Math.sin(a) * 6.5); } x.closePath(); x.stroke(); }
});

let carSeed = 0;
export function buildCar(bodyColor, accent, styleIdx, plateKind = 'naniwa') {
  const seed = ++carSeed; const st = STYLES[styleIdx ?? (new THREE.Color(bodyColor).getHex() % 3)];
  const car = new THREE.Group();
  const body = new THREE.Group(); car.add(body);
  const paint = new THREE.MeshPhysicalMaterial({ color: bodyColor, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, metalness: 0.3, roughness: 0.55 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.8, roughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x07090c, metalness: 0.1, roughness: 0.03, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.0 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc8c8cc, metalness: 1, roughness: 0.18 });
  const accentPaint = new THREE.MeshPhysicalMaterial({ color: accent.clone(), metalness: 0.4, roughness: 0.35, clearcoat: 1 });

  // lower body loft
  const M = 36, rings = [];
  for (let j = 0; j <= 120; j++) {
    const z = HALF_L - j * (2 * HALF_L / 120); const s = lowerSection(st, z); const ring = [];
    for (let i = 0; i <= M; i++) {
      const th = -Math.PI / 2 + i / M * Math.PI * 2; const sn = Math.sin(th);
      const n = sn > 0 ? 3.2 : 9;
      ring.push(new THREE.Vector3(s.w * spow(Math.cos(th), 2 / n), s.yc + s.h * spow(sn, 2 / n), z));
    }
    rings.push(ring);
  }
  const hull = new THREE.Mesh(loft(rings, true, true), paint); hull.castShadow = true; body.add(hull);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.5, 4.0), black); chassis.position.y = 0.42; body.add(chassis);

  // greenhouse: glass loft + painted roof panel + pillars
  const c = st.cab, cr = [], roofR = [];
  for (let j = 0; j <= 48; j++) {
    const z = c.z0 + (c.z1 - c.z0) * j / 48; const ring = [];
    for (let i = 0; i <= 24; i++) ring.push(cabinPoint(st, z, i / 24 * Math.PI));
    cr.push(ring);
    if (z <= c.rf + 0.03 && z >= c.rr - 0.03) { const rr = []; for (let i = 0; i <= 12; i++) rr.push(cabinPoint(st, z, 0.95 + i / 12 * (Math.PI - 1.9), 0.006)); roofR.push(rr); }
  }
  body.add(new THREE.Mesh(loft(cr, false, false), glass));
  if (roofR.length > 1) body.add(new THREE.Mesh(loft(roofR, false, false), paint));
  for (const th of [0.95, Math.PI - 0.95]) {
    const pts = []; for (let j = 0; j <= 30; j++) pts.push(cabinPoint(st, c.z0 - 0.02 + (c.z1 - c.z0 + 0.04) * j / 30, th, 0.012));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.034, 6), paint));
    const belt = []; for (let j = 0; j <= 20; j++) belt.push(cabinPoint(st, c.z0 + (c.z1 - c.z0) * j / 20, th < 1.5 ? 0.04 : Math.PI - 0.04, 0.01));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(belt), 30, 0.012, 5), trim));
    const bz = c.rr + (c.rf - c.rr) * 0.25 - 0.05, bp = []; for (let k = 0; k <= 6; k++) bp.push(cabinPoint(st, bz, (th < 1.5 ? 0.06 + k / 6 * 0.88 : Math.PI - 0.06 - k / 6 * 0.88), 0.012));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bp), 8, 0.03, 5), black));
  }
  // mirrors
  for (const sx of [-1, 1]) {
    const p = cabinPoint(st, c.z0 - 0.12, sx > 0 ? 0.05 : Math.PI - 0.05);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), black); arm.position.set(p.x + sx * 0.06, p.y + 0.03, p.z); body.add(arm);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), paint); m.scale.set(1.1, 0.65, 0.75); m.position.set(p.x + sx * 0.15, p.y + 0.06, p.z - 0.02); body.add(m);
  }

  // front: grille, splitter, headlights, plate
  const fz = HALF_L, fs = lowerSection(st, fz - 0.02);
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.2), new THREE.MeshStandardMaterial({ map: GRILLE, roughness: 0.6, metalness: 0.3 }));
  grille.position.set(0, fs.yc - 0.03, fz + 0.004); body.add(grille);
  for (const sx of [-1, 1]) { const duct = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.12), grille.material); duct.position.set(sx * 0.58, fs.yc - 0.06, fz - 0.05); duct.rotation.y = sx * 0.5; body.add(duct); }
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, 0.3), black); splitter.position.set(0, 0.19, fz - 0.1); body.add(splitter);
  const head = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.7, 3.1) });
  const drl = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.6) });
  const hz = fz - 0.13, hs = lowerSection(st, hz);
  for (const sx of [-1, 1]) {
    const hg = new THREE.Group(); hg.position.set(sx * hs.w * 0.66, hs.yc + hs.h * 0.72, hz); hg.rotation.set(-0.45, sx * 0.42, 0); body.add(hg);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.14), trim); hg.add(housing);
    for (const px of [-0.1, 0.08]) { const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 14), head); lens.rotation.x = Math.PI / 2; lens.position.set(px, 0, 0.072); hg.add(lens); }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.02), drl); strip.position.set(0, -0.042, 0.07); hg.add(strip);
  }
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex(seed, plateKind), roughness: 0.5, metalness: 0.1 });
  const fplate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), plateMat); fplate.position.set(0, 0.27, fz + 0.03); body.add(fplate);

  // rear: tail light bar, plate, diffuser, exhausts
  const rz = -HALF_L, rs = lowerSection(st, rz + 0.02);
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.12, 0.18) });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(rs.w * 1.75, 0.05, 0.03), tailMat); tail.position.set(0, rs.yc + rs.h * 0.6, rz - 0.005); body.add(tail);
  for (const sx of [-1, 1]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.03), tailMat); tl.position.set(sx * rs.w * 0.78, rs.yc + rs.h * 0.55, rz + 0.01); body.add(tl); }
  const rplate = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), plateMat); rplate.position.set(0, rs.yc - rs.h * 0.15, rz - 0.01); rplate.rotation.y = Math.PI; body.add(rplate);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.42), black); diff.position.set(0, 0.26, rz + 0.18); body.add(diff);
  for (let k = -2; k <= 2; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.4), trim); fin.position.set(k * 0.22, 0.24, rz + 0.12); body.add(fin); }
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.4, 3), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const fg = new THREE.ConeGeometry(0.07, 1.0, 12, 1, true); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, -0.5);
  const flames = [];
  const tipG = new THREE.CylinderGeometry(0.055, 0.055, 0.12, 16, 1, true); tipG.rotateX(Math.PI / 2);
  for (const sx of [-0.62, -0.48, 0.48, 0.62]) {
    const tip = new THREE.Mesh(tipG, new THREE.MeshStandardMaterial({ color: 0xb8b4ae, metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); tip.position.set(sx, 0.29, rz - 0.02); body.add(tip);
    const f = new THREE.Mesh(fg, flameMat); f.position.set(sx, 0.29, rz - 0.06); body.add(f); flames.push(f);
  }
  // rear aero
  if (st.wing === 'gt') {
    const wz = -1.95, y = tbl(st.top, wz) + 0.28;
    const wingG = new THREE.BoxGeometry(1.78, 0.035, 0.32); const wing = new THREE.Mesh(wingG, paint); wing.position.set(0, y, wz); wing.rotation.x = -0.1; body.add(wing);
    for (const sx of [-1, 1]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.4), black); ep.position.set(sx * 0.9, y - 0.03, wz); body.add(ep);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.12), black); post.position.set(sx * 0.55, y - 0.14, wz + 0.05); post.rotation.x = 0.2; body.add(post);
    }
  } else if (st.wing === 'lip') {
    const y = tbl(st.top, -2.18) + 0.03; const lip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.025, 0.16), black); lip.position.set(0, y, -2.15); lip.rotation.x = -0.2; body.add(lip);
  }
  // side skirts + decals
  const skirtZ = AXLE - ARCH_R - 0.05;
  for (const sx of [-1, 1]) {
    const sk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, skirtZ * 2), black); sk.position.set(sx * 0.9, 0.22, 0); body.add(sk);
  }
  const accentCss = '#' + accent.clone().multiplyScalar(0.9).getHexString();
  const decalMat = new THREE.MeshStandardMaterial({ map: decalTex(seed + 2, accentCss), transparent: true, roughness: 0.3, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  for (const sx of [-1, 1]) {
    const zc = 0.0, s = lowerSection(st, zc); const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), decalMat);
    d.position.set(sx * (s.w + 0.004), s.yc + 0.02, zc); d.rotation.y = sx * Math.PI / 2; body.add(d);
  }
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.3), accentPaint);
  { const z = 1.45; stripe.position.set(0, tbl(st.top, z) + 0.07, z); stripe.rotation.x = -Math.PI / 2 + 0.12; body.add(stripe); }

  // wheels: hollow tyre, multi-spoke rim, brake disc; calipers stay fixed to the car
  const wheels = [];
  const tireProfile = [[0.232, -0.122], [0.3, -0.13], [0.33, -0.118], [0.342, -0.07], [0.345, 0], [0.342, 0.07], [0.33, 0.118], [0.3, 0.13], [0.232, 0.122]].map(([r, y]) => new THREE.Vector2(r, y));
  const tireG = new THREE.LatheGeometry(tireProfile, 40); tireG.rotateZ(Math.PI / 2);
  const tire = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.85, side: THREE.DoubleSide });
  const barrelG = new THREE.CylinderGeometry(0.232, 0.232, 0.22, 32, 1, true); barrelG.rotateZ(Math.PI / 2);
  const lipG = new THREE.TorusGeometry(0.228, 0.012, 6, 40); lipG.rotateY(Math.PI / 2);
  const spokeG = new THREE.BoxGeometry(0.03, 0.43, 0.05);
  const discG = new THREE.CylinderGeometry(0.19, 0.19, 0.025, 32); discG.rotateZ(Math.PI / 2);
  const hubG = new THREE.CylinderGeometry(0.055, 0.06, 0.04, 12); hubG.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: [0x9a9ca2, 0x2a2b2f, 0xb89a5a][seed % 3], metalness: 0.95, roughness: 0.28 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x55555a, metalness: 0.9, roughness: 0.45 });
  const calMat = new THREE.MeshStandardMaterial({ color: [0xc8141e, 0xd8a514, 0x1a1a1e][seed % 3], metalness: 0.2, roughness: 0.4 });
  for (const [x, z] of [[-TRACK_X, AXLE], [TRACK_X, AXLE], [-TRACK_X, -AXLE], [TRACK_X, -AXLE]]) {
    const sx = Math.sign(x);
    const w = new THREE.Group(); w.position.set(x, WHEEL_R, z);
    w.add(new THREE.Mesh(tireG, tire));
    const barrel = new THREE.Mesh(barrelG, new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.5, side: THREE.DoubleSide })); w.add(barrel);
    const lip = new THREE.Mesh(lipG, rimMat); lip.position.x = sx * 0.1; w.add(lip);
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(spokeG, rimMat); sp.position.x = sx * 0.095; sp.rotation.x = k * Math.PI / 5; w.add(sp); }
    const hub = new THREE.Mesh(hubG, rimMat); hub.position.x = sx * 0.1; w.add(hub);
    const disc = new THREE.Mesh(discG, discMat); disc.position.x = sx * 0.035; w.add(disc);
    car.add(w); wheels.push(w);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.1), calMat); cal.position.set(x + sx * 0.06, WHEEL_R + 0.12, z - 0.09 * Math.sign(z)); cal.rotation.x = 0.6 * Math.sign(z); car.add(cal);
  }
  const csh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.4), new THREE.MeshBasicMaterial({ map: contactShadowTexture(), color: 0x000000, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  csh.rotation.x = -Math.PI / 2; csh.position.y = 0.03; csh.renderOrder = 1; csh.layers.set(1); car.add(csh);
  const glare = new THREE.SpriteMaterial({ map: GLOW, color: new THREE.Color(1.0, 1.05, 1.25), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  for (const sx of [-1, 1]) { const s = new THREE.Sprite(glare); s.scale.set(0.9, 0.45, 1); s.position.set(sx * hs.w * 0.66, hs.yc + hs.h * 0.72, fz + 0.05); body.add(s); }
  return { car, body, wheels, flames, paint };
}

export class Trail {
  constructor(scene, color, n = 44) {
    this.n = n; this.pts = [];
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.alpha = new Float32Array(n * 2);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const idx = []; for (let i = 0; i < n - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    this.geo.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: color } },
      vertexShader: `attribute float alpha; varying float vA; void main(){ vA=alpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 uColor; varying float vA; void main(){ gl_FragColor=vec4(uColor*vA*2.5, vA); }`,
    });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.layers.set(1); scene.add(this.mesh);
  }
  push(a, b, strength) {
    this.pts.unshift([a.clone(), b.clone(), strength]); if (this.pts.length > this.n) this.pts.pop();
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[Math.min(i, this.pts.length - 1)] || [a, b, 0];
      this.pos.set([p[0].x, p[0].y, p[0].z, p[1].x, p[1].y, p[1].z], i * 6);
      const f = (1 - i / this.n) * p[2]; this.alpha[i * 2] = f; this.alpha[i * 2 + 1] = f;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.alpha.needsUpdate = true;
  }
  clear() { this.pts.length = 0; }
}

export class Sparks {
  constructor(scene, max = 1400) {
    this.max = max; this.i = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 3); this.life = new Float32Array(max); this.l = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('life', new THREE.BufferAttribute(this.l, 1));
    this.g = g;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uPR: { value: Math.min(devicePixelRatio, 2) } },
      vertexShader: `attribute float life; varying vec3 vC; varying float vL; uniform float uPR; void main(){ vC=color; vL=life; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=max(0.0,life)*uPR*90.0/max(-mv.z,1.0); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; varying float vL; void main(){ float d=length(gl_PointCoord-0.5); float a=(1.0-smoothstep(0.0,0.5,d))*clamp(vL*2.0,0.0,1.0); gl_FragColor=vec4(vC*a*3.0,a); }`,
    });
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; scene.add(this.pts);
  }
  emit(pos, vel, color, life = 0.5, spread = 3) {
    const i = this.i; this.i = (this.i + 1) % this.max;
    this.p.set([pos.x, pos.y, pos.z], i * 3);
    this.v.set([vel.x + (Math.random() - 0.5) * spread, vel.y + Math.random() * spread, vel.z + (Math.random() - 0.5) * spread], i * 3);
    this.c.set([color.r, color.g, color.b], i * 3); this.life[i] = life * (0.6 + Math.random() * 0.6);
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.l[i] = 0; continue; }
      this.life[i] -= dt; this.l[i] = this.life[i];
      this.v[i * 3 + 1] -= 18 * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
    }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.life.needsUpdate = true; this.g.attributes.color.needsUpdate = true;
  }
}
