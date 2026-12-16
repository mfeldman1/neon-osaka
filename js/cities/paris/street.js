// Street life & final assembly: plane trees, café terraces, Morris columns,
// Guimard Métro entrances, JCDecaux-style ad panels, warm light pools; then the
// merged batches become meshes. Returns the per-frame updater.
import { Batch, frame } from './geo.js';
import { morrisTexture, glowTexture, SIGN_UV, parisSkylineTexture } from './textures.js';
import { parisLayout } from './layout.js';
import { createParisMaterials, createBatches, FRONT } from './buildings.js';

function mergeGeos(T, parts) {
  const P = [], N = [], I = []; let base = 0;
  for (const { geo, m } of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); I.push(base + i); }
    base += p.count;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return out;
}
const M4 = (T, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(sx, sy, sz));

export function buildParisStreet(api) {
  const T = api.THREE, L = parisLayout(api), M = createParisMaterials(api), B = createBatches(api), tr = api.track, HW = api.HALF_W;
  const out = api.__parisOut || (api.__parisOut = { lanterns: [], glowPools: [] });
  const rnd = api.rng, V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const groundOK = (s) => tr.sample(s, 0).y < 1.6;
  const spots = [];
  const spotFree = (x, z, r) => spots.every(p => Math.hypot(p[0] - x, p[1] - z) > r + p[2]);

  // --- Guimard Métro entrances
  const metro = [];
  for (const s of [120, 760, 3330, 3720, 4180]) for (const side of [s % 2 ? 1 : -1]) {
    const p = tr.sample(s, side * (HW + 5.6));
    if (!groundOK(s) || !L.free(p.x, p.z, 6)) continue;
    const h = tr.headingAt(s), fwd = [Math.sin(h), Math.cos(h)];
    const F = frame([p.x, 0.06, p.z], -fwd[0], -fwd[1]); // faces oncoming traffic
    // balustrade around the stair opening (2.6 wide x 6 long)
    const ow = 2.6, ol = 6;
    B.iron.quad(F.at(-ow / 2, 0, -ol), F.v(0, 0, ol), [0, 1.0, 0], [0, 0, ol, 1]);
    B.iron.quad(F.at(ow / 2, 0, 0), F.v(0, 0, -ol), [0, 1.0, 0], [0, 0, ol, 1]);
    B.iron.quad(F.at(ow / 2, 0, -ol), F.v(-ow, 0, 0), [0, 1.0, 0], [0, 0, ow, 1]);
    B.ironSolid.quad(F.at(-ow / 2, 0.02, 0), F.v(ow, 0, 0), F.v(0, 0, -ol), [0, 0, 1, 1], [0.02, 0.02, 0.02]);
    // the two organic cast-iron stalks curving into a frame with lamp globes
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const t = k / 8, y = t * 3.6, bend = Math.sin(t * Math.PI * 0.5) * 0.25;
        B.ironSolid.box(F, sx * (ow / 2 + 0.05 - bend), y + 0.25, 0.1, 0.16 - t * 0.05, 0.5, 0.16 - t * 0.05, [0.25, 0.45, 0.32], 1);
      }
      B.ironSolid.box(F, sx * (ow / 2 + 0.3), 3.9, 0.1, 0.6, 0.1, 0.1, [0.25, 0.45, 0.32], 1);
      out.lanterns.push(F.at(sx * (ow / 2 + 0.55), 3.95, 0.1).map((v, i) => i === 1 ? v : v), { metro: true });
    }
    B.ironSolid.box(F, 0, 3.75, 0.1, ow + 0.2, 0.12, 0.12, [0.25, 0.45, 0.32], 1);
    // METROPOLITAIN sign, readable from both sides
    B.signs.quad(F.at(-1.4, 3.08, 0.17), F.v(2.8, 0, 0), [0, 0.56, 0], SIGN_UV.metro, [1, 1, 1]);
    B.signs.quad(F.at(1.4, 3.08, 0.03), F.v(-2.8, 0, 0), [0, 0.56, 0], SIGN_UV.metro, [1, 1, 1]);
    out.glowPools.push({ F, x: 0, z: -1.5, w: 5, d: 6, c: [1.0, 0.55, 0.3], a: 0.35 });
    metro.push(s); spots.push([p.x, p.z, 7]);
    if (metro.length === 1) api.registerLandmark('metro', new T.Vector3(p.x, 2, p.z));
  }
  out.lanterns = out.lanterns.filter(l => Array.isArray(l));

  // --- Morris columns (geometry merged; poster drum shares one texture)
  const morrisPos = [];
  for (let s = 60; s < tr.length; s += 290) {
    const side = Math.floor(s / 290) % 2 ? 1 : -1, p = tr.sample(s, side * (HW + 4.6));
    if (!groundOK(s) || !L.free(p.x, p.z, 3) || !spotFree(p.x, p.z, 3)) continue;
    morrisPos.push([p.x, p.z, tr.headingAt(s)]); spots.push([p.x, p.z, 3]);
  }
  const drumGeo = new T.CylinderGeometry(0.78, 0.78, 2.6, 24, 1, true);
  const drums = morrisPos.map(([x, z, h]) => ({ position: [x, 1.95, z], rot: h }));
  if (drums.length) api.addOrientedInstances(drumGeo, api.fogMaterial(new T.MeshStandardMaterial({ map: morrisTexture(T), roughness: 0.6, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.0 })), drums, 'paris-morris-drum');
  for (const [x, z, h] of morrisPos) {
    const F = frame([x, 0.06, z], Math.sin(h), Math.cos(h));
    B.ironSolid.box(F, 0, 0.3, 0, 1.75, 0.6, 1.75, [0.2, 0.36, 0.26], 1);
    B.ironSolid.box(F, 0, 3.35, 0, 1.85, 0.25, 1.85, [0.2, 0.36, 0.26], 1);
    B.ironSolid.box(F, 0, 3.75, 0, 1.25, 0.6, 1.25, [0.2, 0.36, 0.26], 1);
    B.ironSolid.box(F, 0, 4.25, 0, 0.5, 0.5, 0.5, [0.2, 0.36, 0.26], 1);
    B.ironSolid.box(F, 0, 4.7, 0, 0.12, 0.5, 0.12, [0.6, 0.55, 0.35], 1);
    out.glowPools.push({ F, x: 0, z: 0, w: 4.5, d: 4.5, c: [1.0, 0.75, 0.45], a: 0.25 });
  }
  if (morrisPos.length) api.registerLandmark('morris-column', new T.Vector3(morrisPos[0][0], 2, morrisPos[0][1]));
  out.morrisMat = null;

  // --- street ad panels (mupi) facing oncoming traffic, readable both sides
  if (api.adSigns) {
    let k = 0;
    for (let s = 200; s < tr.length; s += 210) {
      const side = (Math.floor(s / 210) % 2) ? -1 : 1, p = tr.sample(s, side * (HW + 3.2));
      if (!groundOK(s) || !L.free(p.x, p.z, 2) || !spotFree(p.x, p.z, 2)) continue;
      const h = tr.headingAt(s), F = frame([p.x, 0.06, p.z], -Math.sin(h), -Math.cos(h));
      B.ironSolid.box(F, 0, 1.45, 0, 1.45, 2.3, 0.22, [0.18, 0.2, 0.2], 1);
      B.ironSolid.box(F, 0, 0.15, 0, 0.5, 0.3, 0.3, [0.18, 0.2, 0.2], 1);
      api.adSigns.quad(V(F.at(0, 1.55, 0.12)), V(F.x), new T.Vector3(0, 1, 0), 1.2, 1.76 * 1.1, api.adUV('tall', api.adCell('tall', k)));
      api.adSigns.quad(V(F.at(0, 1.55, -0.12)), V(F.x).negate(), new T.Vector3(0, 1, 0), 1.2, 1.76 * 1.1, api.adUV('tall', api.adCell('tall', k + 5)));
      spots.push([p.x, p.z, 2]); k++;
    }
  }

  // --- café terraces: bistro tables + rattan chairs under the awnings
  const tables = [], chairs = [];
  for (const [ti, t] of B.terrace.entries()) {
    if (ti % 3) continue;
    const F = t.F, nx = Math.max(2, Math.floor(t.w / 1.5));
    for (let r = 0; r < 2; r++) for (let i = 0; i < nx; i++) {
      const lx = t.x0 + 0.75 + i * (t.w - 1.5) / (nx - 1), lz = 0.9 + r * 1.35;
      const pp = F.at(lx, 0.06, lz), rot = Math.atan2(F.z[0], F.z[2]);
      tables.push({ position: pp, rot });
      for (const cs of [-1, 1]) { const c = F.at(lx + cs * 0.45, 0.06, lz + (rnd() - 0.5) * 0.1); chairs.push({ position: c, rot: rot + (cs > 0 ? -Math.PI / 2 : Math.PI / 2) + (rnd() - 0.5) * 0.4, color: new T.Color(0.55 + rnd() * 0.2, 0.38, 0.22) }); }
    }
  }
  const tableGeo = mergeGeos(T, [{ geo: new T.CylinderGeometry(0.32, 0.32, 0.04, 8), m: M4(T, 0, 0.74, 0) }, { geo: new T.CylinderGeometry(0.03, 0.12, 0.72, 4, 1, true), m: M4(T, 0, 0.37, 0) }]);
  const chairGeo = mergeGeos(T, [{ geo: new T.BoxGeometry(0.42, 0.05, 0.42), m: M4(T, 0, 0.45, 0) }, { geo: new T.BoxGeometry(0.42, 0.45, 0.05), m: M4(T, 0, 0.7, -0.2) }, { geo: new T.BoxGeometry(0.36, 0.45, 0.36), m: M4(T, 0, 0.22, 0, 1, 1, 0.12) }]);
  if (tables.length) api.addOrientedInstances(tableGeo, api.fogMaterial(new T.MeshStandardMaterial({ color: 0x9a9fa4, metalness: 0.7, roughness: 0.35, emissive: 0x3a2412 })), tables, 'paris-cafe-tables');
  if (chairs.length) api.addOrientedInstances(chairGeo, api.fogMaterial(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0x2a1408 })), chairs, 'paris-cafe-chairs');

  // --- plane trees along the boulevards (+ quay poplars queued by the Seine builder)
  for (const side of [1, -1]) for (let s = 8 + (side > 0 ? 0 : 6); s < tr.length; s += 13) {
    if (!groundOK(s)) continue;
    const p = tr.sample(s, side * (HW + 3.9));
    if (!L.free(p.x, p.z, 2) || !spotFree(p.x, p.z, 2.5) || !api.clearOfTrack(p.x, p.z, -1.5)) continue;
    B.trees.push([p.x, p.z, 0.85 + rnd() * 0.3]);
  }
  const trunkGeo = new T.CylinderGeometry(0.18, 0.26, 5.6, 6); trunkGeo.translate(0, 2.8, 0);
  const canopyGeo = mergeGeos(T, [
    { geo: new T.IcosahedronGeometry(2.6, 0), m: M4(T, 0, 7.2, 0, 1.15, 0.8, 1.1) },
    { geo: new T.IcosahedronGeometry(2.0, 0), m: M4(T, 1.4, 6.4, 0.6, 1, 0.8, 1) },
    { geo: new T.IcosahedronGeometry(2.1, 0), m: M4(T, -1.2, 6.6, -0.7, 1, 0.8, 1) },
    { geo: new T.IcosahedronGeometry(1.7, 0), m: M4(T, 0.2, 8.6, 0.3, 1, 0.8, 1) },
  ]);
  const trunks = B.trees.map(([x, z, sc]) => ({ position: [x, 0.05, z], rot: rnd() * 6.28, scale: [sc, sc, sc], color: new T.Color(0.75, 0.7, 0.6) }));
  const canopies = B.trees.map(([x, z, sc], i) => ({ position: [x, 0.05, z], rot: i * 2.39, scale: [sc, sc * (0.9 + rnd() * 0.2), sc], color: new T.Color(0.5 + rnd() * 0.25, 0.62 + rnd() * 0.2, 0.32 + rnd() * 0.1) }));
  if (trunks.length) {
    api.addOrientedInstances(trunkGeo, api.fogMaterial(new T.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.9 })), trunks, 'paris-tree-trunks');
    api.addOrientedInstances(canopyGeo, api.fogMaterial(new T.MeshStandardMaterial({ color: 0x5a7a3a, roughness: 0.95, emissive: 0x1a1c08, flatShading: true })), canopies, 'paris-tree-canopies');
  }

  // --- chimney pots
  if (B.chimneyPots.length) {
    const potGeo = new T.CylinderGeometry(0.13, 0.15, 0.7, 4, 1, true); potGeo.translate(0, 0.35, 0);
    api.addOrientedInstances(potGeo, api.fogMaterial(new T.MeshStandardMaterial({ color: 0xa65a3c, roughness: 0.9 })), B.chimneyPots.map(p => ({ position: p, rot: 0 })), 'paris-chimney-pots');
  }

  // --- lanterns (warm globes) on bridges, quays, Étoile and Métro stalks
  if (out.lanterns.length) {
    const lg = new T.SphereGeometry(0.32, 10, 8);
    api.addOrientedInstances(lg, new T.MeshBasicMaterial({ color: new T.Color(2.2, 1.45, 0.7) }), out.lanterns.map(p => ({ position: p, rot: 0 })), 'paris-lanterns');
    for (const p of out.lanterns) if (p[1] < 6.5) out.glowPools.push({ F: frame([p[0], 0, p[2]], 0, 1), x: 0, z: 0, w: 7, d: 7, c: [1.0, 0.7, 0.4], a: 0.22, y: p[1] - 4.3 + 0.12 });
  }

  // --- warm light pools on the pavement (additive, one draw call)
  const G = new Batch(T);
  for (const g of [...B.glow, ...out.glowPools]) {
    const F = g.F, y = g.y ?? 0.1;
    G.quad(F.at(g.x - g.w / 2, y, g.z + g.d / 2), F.v(g.w, 0, 0), F.v(0, 0, -g.d), [0, 0, 1, 1], g.c.map(v => v * g.a));
  }
  const glowMat = new T.MeshBasicMaterial({ map: glowTexture(T), vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const glowMesh = G.mesh(glowMat, 'paris-light-pools'); glowMesh.renderOrder = 3;

  // --- assemble merged batches
  const meshes = [];
  for (const k of ['facade', 'shop', 'stone', 'zinc', 'iron', 'ironSolid', 'awning', 'signs', 'pave']) if (B[k].count) meshes.push(B[k].mesh(M[k], 'paris-' + k));
  meshes.push(glowMesh);
  for (const m of meshes) api.scene.add(m);
  void FRONT;

  // --- re-skin the core's distant skyline rings (no theme hook for this; see report)
  api.scene.traverse(o => {
    const gp = o.geometry?.parameters;
    if (o.isMesh && o.geometry?.type === 'CylinderGeometry' && gp.openEnded && (gp.radiusTop === 2300 || gp.radiusTop === 3000) && o.material?.map) {
      const k = gp.radiusTop === 2300 ? 0 : 1;
      o.material.map.dispose(); o.material.map = parisSkylineTexture(T, k); o.material.map.repeat.set(1, 1);
      o.material.color.setRGB(k ? 0.75 : 1, k ? 0.75 : 1, k ? 0.82 : 1); o.material.needsUpdate = true;
    }
  });

  // --- per-frame: Eiffel sparkle (10 s at the start of every 45 s), beacon sweep, Seine shimmer
  const E = out.eiffel;
  return {
    update(dt, t) {
      if (E) {
        const cyc = t % 45; E.spark.uTime.value = t; E.spark.uOn.value = cyc < 10 ? Math.min(1, cyc * 2, (10 - cyc) * 2) : 0;
        E.beacon.rotation.y = t * 0.45;
      }
      if (out.water) { out.water.offset.x = (t * 0.004) % 1; out.water.offset.y = Math.sin(t * 0.3) * 0.02; }
    },
  };
}
