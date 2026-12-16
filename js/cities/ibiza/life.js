// Moving street life: pedestrians on the sidewalks, scooters/Jeeps in the side streets, Baleària ferry and tenders in the harbour.
import { boardIndex, boardUV } from './textures.js';

function merge(THREE, parts) {
  const pos = [], nor = [];
  for (const [g0, m] of parts) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(m);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
const M = (THREE, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)), new THREE.Vector3(sx, sy, sz));

export function buildLife(api, S, LM) {
  const { THREE, track } = api;
  const box = new THREE.BoxGeometry(1, 1, 1), sph = new THREE.SphereGeometry(1, 6, 4), wheel = new THREE.CylinderGeometry(1, 1, 1, 8);
  const std = c => api.fogMaterial(new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const meshes = [];
  const mk = (geo, mat, n, name) => { const m = new THREE.InstancedMesh(geo, mat, n); m.name = name; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); api.scene.add(m); meshes.push(m); return m; };

  // pedestrians
  const pedGeo = merge(THREE, [[box, M(THREE, 0, 1.08, 0, 0.42, 0.62, 0.25)], [box, M(THREE, -0.1, 0.4, 0, 0.15, 0.8, 0.17)], [box, M(THREE, 0.1, 0.4, 0, 0.15, 0.8, 0.17)], [box, M(THREE, 0, 1.56, 0, 0.2, 0.25, 0.21)]]);
  const peds = S.peds.slice(0, 900);
  const MAXP = 320, pedMesh = mk(pedGeo, std(0xffffff), MAXP, 'ibiza-pedestrians');
  const col = new THREE.Color();
  peds.forEach((p, i) => { p.ph = i * 1.7; p.x = 0; p.z = 0; });
  for (let i = 0; i < MAXP; i++) pedMesh.setColorAt(i, col.setRGB(1, 1, 1));
  const cam = new THREE.Vector3();

  // side-street traffic
  const jeepGeo = merge(THREE, [[box, M(THREE, 0, 0.75, 0, 1.8, 0.85, 3.9)], [box, M(THREE, -0.8, 1.6, -0.4, 0.08, 0.85, 0.08)], [box, M(THREE, 0.8, 1.6, -0.4, 0.08, 0.85, 0.08)], [box, M(THREE, 0, 2.05, -0.4, 1.7, 0.08, 0.08)],
    ...[[-0.86, 1.25], [0.86, 1.25], [-0.86, -1.25], [0.86, -1.25]].map(([x, z]) => [wheel, M(THREE, x, 0.4, z, 0.4, 0.3, 0.4, 0, Math.PI / 2)]), [box, M(THREE, -0.35, 1.45, 0.2, 0.4, 0.7, 0.35)]]);
  const scootGeo = merge(THREE, [[box, M(THREE, 0, 0.5, 0, 0.42, 0.42, 1.3)], [wheel, M(THREE, 0, 0.22, -0.55, 0.22, 0.1, 0.22, 0, Math.PI / 2)], [wheel, M(THREE, 0, 0.22, 0.6, 0.22, 0.1, 0.22, 0, Math.PI / 2)], [box, M(THREE, 0, 0.7, 0.55, 0.4, 0.75, 0.16)], [box, M(THREE, 0, 1.15, -0.1, 0.4, 0.65, 0.3)], [sph, M(THREE, 0, 1.62, -0.05, 0.15, 0.17, 0.15)]]);
  const lightGeo = merge(THREE, [[box, M(THREE, -0.6, 0.85, 1.96, 0.25, 0.14, 0.04)], [box, M(THREE, 0.6, 0.85, 1.96, 0.25, 0.14, 0.04)]]);
  const lanes = S.lanes;
  const jeeps = lanes.filter(l => l.kind === 'jeep'), scoots = lanes.filter(l => l.kind !== 'jeep');
  const jeepMesh = jeeps.length ? mk(jeepGeo, api.fogMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.3 })), jeeps.length, 'ibiza-jeeps') : null;
  const scootMesh = scoots.length ? mk(scootGeo, api.fogMaterial(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.2 })), scoots.length, 'ibiza-scooters') : null;
  const lightMesh = lanes.length ? mk(lightGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.7) }), lanes.length, 'ibiza-headlights') : null;
  const vc = [[0.86, 0.85, 0.8], [0.25, 0.32, 0.22], [0.72, 0.62, 0.42], [0.1, 0.22, 0.38], [0.62, 0.16, 0.12], [0.9, 0.9, 0.88]];
  jeeps.forEach((l, i) => jeepMesh.setColorAt(i, col.setRGB(...vc[i % vc.length])));
  scoots.forEach((l, i) => scootMesh.setColorAt(i, col.setRGB(...vc[(i + 2) % vc.length])));
  lanes.forEach((l, i) => { l.t = (i * 0.37) % 1; l.dir = i % 2 ? 1 : -1; l.speed = 1 / (l.kind === 'jeep' ? 9 : 6); l.wait = 0; });

  // Baleària ferry crossing the harbour, plus tenders
  const ferry = new THREE.Group(); ferry.name = 'ibiza-balearia-ferry';
  const hullMat = std(0x18324f), white = std(0xe9ebea);
  const fh = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 110), hullMat); fh.position.y = 2; ferry.add(fh);
  const fs = new THREE.Mesh(new THREE.BoxGeometry(18, 11, 72), white); fs.position.set(0, 11.5, -8); ferry.add(fs);
  const fw = new THREE.Mesh(new THREE.BoxGeometry(18.3, 1.4, 70), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.1, 0.8) })); fw.position.set(0, 13, -8); ferry.add(fw);
  const fw2 = fw.clone(); fw2.position.y = 9.4; ferry.add(fw2);
  const fn = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 8), std(0x1d4f8a)); fn.position.set(0, 20.5, -30); ferry.add(fn);
  const signTex = S.signTexture;
  if (signTex) {
    const uv = boardUV(boardIndex('BALEÀRIA'));
    for (const side of [-1, 1]) {
      const g = new THREE.PlaneGeometry(36, 9); const a = g.attributes.uv;
      for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) ? uv[2] : uv[0], a.getY(i) ? uv[3] : uv[1]);
      const p = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: signTex, color: new THREE.Color(0.9, 0.9, 0.9) }));
      p.position.set(side * 10.3, 3, 8); p.rotation.y = side * Math.PI / 2; ferry.add(p);
    }
  }
  api.scene.add(ferry);
  const fc = track.sample(620, -120), hd = track.headingAt(620), fwd = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd)), lat = track.right[track.idx(Math.floor(620 / track.seg))].clone().negate();
  const tenderGeo = merge(THREE, [[box, M(THREE, 0, 0.4, 0, 2.4, 1.0, 7)], [box, M(THREE, 0, 1.2, -0.6, 1.8, 0.8, 2.2)]]);
  const tenders = mk(tenderGeo, std(0xf0f0ee), 4, 'ibiza-tenders');
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3(), m = new THREE.Matrix4();
  let ticks = 0;

  return {
    get ticks() { return ticks; },
    update(dt, t) {
      ticks++;
      dt = Math.min(dt, 0.1);
      const pl = window.__game?.player;
      if (pl?.pos) cam.copy(pl.pos); else if (pl) track.sample(pl.s || 0, 0, cam);
      let np = 0;
      for (let i = 0; i < peds.length && np < MAXP; i++) {
        const p = peds[i];
        p.s += p.v * dt;
        track.sample(p.s, p.d, v); p.x = v.x; p.z = v.z; p.y = v.y;
        if ((p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > 260 * 260) continue;
        v.set(p.x, p.y + 0.16 + Math.abs(Math.sin(t * 5.5 + p.ph)) * 0.04, p.z);
        e.set(0, track.headingAt(p.s) + (p.v < 0 ? Math.PI : 0), 0); q.setFromEuler(e); sc.setScalar(p.h / 1.72);
        m.compose(v, q, sc); pedMesh.setMatrixAt(np, m); pedMesh.setColorAt(np, col.setRGB(...p.c)); np++;
      }
      pedMesh.count = np;
      if (pedMesh.instanceColor) pedMesh.instanceColor.needsUpdate = true;
      pedMesh.instanceMatrix.needsUpdate = true;
      let ji = 0, si = 0;
      lanes.forEach((l, i) => {
        if (l.wait > 0) l.wait -= dt; else { l.t += l.dir * l.speed * dt; if (l.t > 1 || l.t < 0) { l.t = Math.min(1, Math.max(0, l.t)); l.dir *= -1; l.wait = 2 + (i % 3); } }
        const k = l.t, x = l.x0 + (l.x1 - l.x0) * k, z = l.z0 + (l.z1 - l.z0) * k, lane = (l.dir > 0 ? 1 : -1) * Math.min(1.2, l.W / 4);
        v.set(x + l.ax * lane, l.y, z + l.az * lane);
        e.set(0, l.yaw + (l.dir > 0 ? 0 : Math.PI), 0); q.setFromEuler(e); m.compose(v, q, one);
        if (l.kind === 'jeep') jeepMesh.setMatrixAt(ji++, m); else scootMesh.setMatrixAt(si++, m);
        lightMesh.setMatrixAt(i, m);
      });
      if (jeepMesh) jeepMesh.instanceMatrix.needsUpdate = true;
      if (scootMesh) scootMesh.instanceMatrix.needsUpdate = true;
      if (lightMesh) lightMesh.instanceMatrix.needsUpdate = true;
      const a = t * 0.018;
      ferry.position.copy(fc).addScaledVector(fwd, Math.cos(a) * 230).addScaledVector(lat, Math.sin(a) * 42); ferry.position.y = 0;
      const tx = -Math.sin(a) * 230 * fwd.x + Math.cos(a) * 42 * lat.x, tz = -Math.sin(a) * 230 * fwd.z + Math.cos(a) * 42 * lat.z;
      ferry.rotation.y = Math.atan2(tx, tz);
      for (let k = 0; k < 4; k++) {
        const b = t * (0.05 + k * 0.012) + k * 1.6, cx = Math.cos(b) * (60 + k * 25), cz = Math.sin(b) * (20 + k * 8);
        v.copy(fc).addScaledVector(fwd, cx - 120 + k * 80).addScaledVector(lat, cz + (k % 2 ? 30 : -25)); v.y = 0;
        e.set(0, Math.atan2(-Math.sin(b) * fwd.x + Math.cos(b) * lat.x * 0.3, -Math.sin(b) * fwd.z + Math.cos(b) * lat.z * 0.3), 0); q.setFromEuler(e);
        m.compose(v, q, one); tenders.setMatrixAt(k, m);
      }
      tenders.instanceMatrix.needsUpdate = true;
    },
  };
}
