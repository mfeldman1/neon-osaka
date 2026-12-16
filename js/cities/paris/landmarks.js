// Paris landmarks: Eiffel Tower (golden lattice + hourly-style sparkle), Arc de
// Triomphe on Place de l'Étoile (the circuit sweeps around it), the Seine with
// stone-arch bridges carrying the circuit.
import { Batch, frame } from './geo.js';
import { latticeTexture, cobbleTexture, waterTexture, glowTexture } from './textures.js';
import { parisLayout } from './layout.js';
import { createParisMaterials, createBatches } from './buildings.js';

function canvasTex(api, w, h, draw, repeat = false) {
  const t = api.makeCanvasTexture(w, h, draw);
  if (repeat) t.wrapS = t.wrapT = api.THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- Eiffel Tower
function buildEiffel(api, L, out) {
  const T = api.THREE, E = L.eiffel, scene = api.scene;
  const lat = latticeTexture(T);
  const mat = api.fogMaterial(new T.MeshBasicMaterial({ map: lat, color: new T.Color(1.25, 0.74, 0.32), transparent: true, depthWrite: false, side: T.DoubleSide }));
  const solid = api.fogMaterial(new T.MeshBasicMaterial({ color: new T.Color(1.0, 0.6, 0.26), vertexColors: true }));
  const B = new Batch(T), S = new Batch(T);
  const yaw = Math.atan2(-240 - E.x, 0 - E.z) + Math.PI / 4; // a face toward the start straight
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const W = (x, y, z) => [E.x + x * cs + z * sn, y, E.z - x * sn + z * cs];
  const hw = y => 5 + 57.5 * Math.exp(-y / 70);
  const lt = y => 0.4 * hw(y);
  const face = (pa, pb, pc, pd, v0, v1) => B.quad4(pa, pb, pc, pd, [0, v0, 1, v1]);
  // four legs up to the 2nd floor
  const ys = []; for (let y = 0; y <= 116; y += 7.25) ys.push(y);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < ys.length - 1; i++) {
      const y0 = ys[i], y1 = ys[i + 1], o0 = hw(y0), o1 = hw(y1), i0 = o0 - lt(y0), i1 = o1 - lt(y1);
      const c0 = [[sx * i0, sz * i0], [sx * o0, sz * i0], [sx * o0, sz * o0], [sx * i0, sz * o0]];
      const c1 = [[sx * i1, sz * i1], [sx * o1, sz * i1], [sx * o1, sz * o1], [sx * i1, sz * o1]];
      for (let k = 0; k < 4; k++) { const a = c0[k], b = c0[(k + 1) % 4], c = c1[(k + 1) % 4], d = c1[k]; face(W(a[0], y0, a[1]), W(b[0], y0, b[1]), W(c[0], y1, c[1]), W(d[0], y1, d[1]), y0 / 9, y1 / 9); }
    }
  }
  // decorative arches between the legs (first level)
  for (let f = 0; f < 4; f++) {
    const ang = f * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    const R = hw(18) - lt(18), N = 16;
    for (let k = 0; k < N; k++) {
      const t0 = -1 + 2 * k / N, t1 = -1 + 2 * (k + 1) / N;
      const yA = 12 + 27 * Math.sqrt(Math.max(0, 1 - t0 * t0)), yB = 12 + 27 * Math.sqrt(Math.max(0, 1 - t1 * t1));
      const zA = hw(yA) - lt(yA) * 0.5, zB = hw(yB) - lt(yB) * 0.5;
      const P = (t, y, z) => { const x = t * R; return W(x * ca - z * sa, y, x * sa + z * ca); };
      face(P(t0, yA, zA), P(t1, yB, zB), P(t1, yB + 4, zB), P(t0, yA + 4, zA), 0, 0.5);
    }
  }
  // shaft above the 2nd floor
  const shaft = []; for (let y = 116; y <= 276; y += 10) shaft.push(y);
  for (let i = 0; i < shaft.length - 1; i++) {
    const y0 = shaft[i], y1 = shaft[i + 1], a = hw(y0) * 0.95, b = hw(y1) * 0.95;
    const c0 = [[-a, -a], [a, -a], [a, a], [-a, a]], c1 = [[-b, -b], [b, -b], [b, b], [-b, b]];
    for (let k = 0; k < 4; k++) face(W(c0[k][0], y0, c0[k][1]), W(c0[(k + 1) % 4][0], y0, c0[(k + 1) % 4][1]), W(c1[(k + 1) % 4][0], y1, c1[(k + 1) % 4][1]), W(c1[k][0], y1, c1[k][1]), y0 / 12, y1 / 12);
  }
  // platforms: lattice skirts + glowing decks
  const plat = (y, h, half) => {
    const c = [[-half, -half], [half, -half], [half, half], [-half, half]];
    for (let k = 0; k < 4; k++) face(W(c[k][0], y, c[k][1]), W(c[(k + 1) % 4][0], y, c[(k + 1) % 4][1]), W(c[(k + 1) % 4][0], y + h, c[(k + 1) % 4][1]), W(c[k][0], y + h, c[k][1]), 0, 1);
    S.quad4(W(-half, y + 0.4, half), W(half, y + 0.4, half), W(half, y + 0.4, -half), W(-half, y + 0.4, -half), [0, 0, 1, 1], [0.55, 0.36, 0.18]);
  };
  plat(57, 7, hw(60) + 2.5); plat(115, 4.5, hw(116) + 2); plat(196, 2.5, hw(196) + 1);
  // summit cabin + antenna
  const F = frame(W(0, 0, 0), sn, cs);
  S.box(F, 0, 281, 0, 9, 9, 9, [1.0, 0.85, 0.55], 1);
  S.box(F, 0, 288, 0, 5, 5, 5, [0.9, 0.7, 0.45], 1);
  S.box(F, 0, 310, 0, 1.4, 40, 1.4, [0.85, 0.55, 0.3], 1);
  const tower = new T.Group(); tower.name = 'paris-eiffel';
  const lattice = B.mesh(mat, 'paris-eiffel-lattice'); lattice.renderOrder = 2;
  tower.add(lattice, S.mesh(solid, 'paris-eiffel-solid'));
  // sparkle points distributed over the iron surface
  const N = 1600, pos = new Float32Array(N * 3), ph = new Float32Array(N);
  let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < N; i++) {
    const y = Math.pow(r(), 1.25) * 300, h = y < 276 ? hw(y) : 3, side = Math.floor(r() * 4), t = r() * 2 - 1;
    const x = side < 2 ? (side ? h : -h) : t * h, z = side < 2 ? t * h : (side === 2 ? h : -h);
    const p = W(y > 276 ? x * 0.2 : x, y, y > 276 ? z * 0.2 : z); pos.set(p, i * 3); ph[i] = r();
  }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('aPhase', new T.BufferAttribute(ph, 1));
  const sparkUniforms = { uTime: { value: 0 }, uOn: { value: 0 } };
  const spark = new T.Points(pg, new T.ShaderMaterial({
    uniforms: sparkUniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float uTime, uOn; attribute float aPhase; varying float vA;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
        float f = fract(aPhase*17.0 + uTime*(2.2+aPhase*2.5)); float flash = smoothstep(0.0,0.08,f)*(1.0-smoothstep(0.08,0.3,f));
        vA = flash*uOn; gl_PointSize = clamp(1100.0/max(-mv.z,1.0), 2.0, 9.0)*(0.6+flash); }`,
    fragmentShader: `varying float vA; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d); float a=(1.0-smoothstep(0.1,0.5,r))+0.6*(1.0-smoothstep(0.0,0.06,min(abs(d.x),abs(d.y)))) * (1.0-smoothstep(0.2,0.5,r)); gl_FragColor=vec4(vec3(1.0,0.97,0.9)*a*vA*1.6, 1.0); if(vA<0.01) discard; }`,
  }));
  spark.frustumCulled = false; spark.name = 'paris-eiffel-sparkle';
  tower.add(spark);
  // rotating summit beacon
  const beamGeo = new T.CylinderGeometry(14, 0.6, 700, 12, 1, true); beamGeo.translate(0, 350, 0); beamGeo.rotateZ(-Math.PI / 2);
  const bc = []; const bp = beamGeo.attributes.position; for (let i = 0; i < bp.count; i++) { const k = 1 - bp.getX(i) / 700; bc.push(0.28 * k, 0.24 * k, 0.17 * k); }
  beamGeo.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
  const beamMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const beacon = new T.Group(); beacon.position.set(...W(0, 292, 0));
  const beamA = new T.Mesh(beamGeo, beamMat); const beamB = new T.Mesh(beamGeo, beamMat); beamB.rotation.y = Math.PI;
  beacon.add(beamA, beamB); beamA.rotation.z = beamB.rotation.z = -0.03; tower.add(beacon);
  scene.add(tower);
  // Champ de Mars lawn + reflection on the river
  const lawn = new T.Mesh(new T.PlaneGeometry(150, 420), api.fogMaterial(new T.MeshStandardMaterial({ color: 0x18261a, roughness: 1 })));
  lawn.rotation.x = -Math.PI / 2; lawn.rotation.z = yaw - Math.PI / 4; lawn.position.set(...W(0, 0.05, 0)); lawn.position.x += Math.sin(yaw - Math.PI / 4) * -230; lawn.position.z += Math.cos(yaw - Math.PI / 4) * -230;
  scene.add(lawn);
  api.registerLandmark('eiffel', new T.Vector3(E.x, 150, E.z));
  out.eiffel = { spark: sparkUniforms, beacon, mat };
}

// ------------------------------------------------------------- Arc de Triomphe
function arcTextures(api) {
  return canvasTex(api, 1024, 512, (ctx) => {
    ctx.fillStyle = '#cdbd9b'; ctx.fillRect(0, 0, 1024, 512);
    let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    // left: sculpted group panel (figures in high relief)
    for (let i = 0; i < 40; i++) {
      const x = 40 + r() * 420, y = 60 + r() * 380, h = 60 + r() * 120;
      const g = ctx.createLinearGradient(x - 20, 0, x + 30, 0); g.addColorStop(0, '#f1e4c6'); g.addColorStop(1, '#8a7656');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 14 + r() * 16, h / 2, (r() - 0.5) * 0.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + (r() - 0.5) * 10, y - h / 2 - 10, 11, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#7a6a50'; ctx.lineWidth = 10; ctx.strokeRect(20, 20, 472, 472);
    // right: attic frieze with shields + inscription band
    ctx.fillStyle = '#d8c8a6'; ctx.fillRect(512, 0, 512, 512);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = '#a89676'; ctx.beginPath(); const x = 560 + k * 80; ctx.moveTo(x - 26, 120); ctx.lineTo(x + 26, 120); ctx.lineTo(x + 26, 170); ctx.lineTo(x, 200); ctx.lineTo(x - 26, 170); ctx.fill(); ctx.fillStyle = '#efe2c4'; ctx.fillRect(x - 18, 128, 36, 6); }
    ctx.fillStyle = '#9b8a6c'; ctx.fillRect(512, 250, 512, 6); ctx.fillRect(512, 400, 512, 6);
    ctx.fillStyle = '#6f5f45'; ctx.font = 'bold 34px serif'; ctx.textAlign = 'center'; ctx.fillText('AUSTERLITZ  ·  IÉNA  ·  WAGRAM', 768, 340);
    for (let x = 512; x < 1024; x += 32) { ctx.fillStyle = 'rgba(80,60,40,0.35)'; ctx.fillRect(x, 440, 18, 60); }
  });
}

function buildArc(api, L, M, Bt, out) {
  const T = api.THREE, A = L.arc, base = A.plinth;
  const dirx = -280 - A.x, dirz = 20 - A.z, dl = Math.hypot(dirx, dirz);
  const F = frame([A.x, base, A.z], dirx / dl, dirz / dl);
  const B = new Batch(T), R = new Batch(T);
  const st = [1, 0.97, 0.9], W = 45, Dp = 22;
  const box = (x, y, z, sx, sy, sz, c = st) => B.box(F, x, y, z, sx, sy, sz, c, 4);
  // plinth steps
  box(0, 0.4, 0, W + 4, 0.8, Dp + 4, [0.8, 0.77, 0.72]);
  // piers
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 14.9, 0.8 + 14.2, sz * 7.6, 15.2, 28.4, 6.8);
  for (const sx of [-1, 1]) {
    box(sx * 14.9, (18.7 + 29.2) / 2 + 0.8, 0, 15.2, 10.5, 8.4);
    for (let k = 0; k < 8; k++) { const z0 = -4.2 + k * 1.05, zc = z0 + 0.525, yA = 14.5 + Math.sqrt(Math.max(0, 4.2 * 4.2 - zc * zc)); box(sx * 14.9, 0.8 + (yA + 18.7) / 2, zc, 15.2, 18.7 - yA, 1.06); }
  }
  for (let k = 0; k < 14; k++) { const x0 = -7.3 + k * 14.6 / 14, xc = x0 + 14.6 / 28, yA = 21.9 + Math.sqrt(Math.max(0, 7.3 * 7.3 - xc * xc)); box(xc, 0.8 + (yA + 29.2) / 2, 0, 14.6 / 14 + 0.02, 29.2 - yA, Dp); }
  // imposts, entablature, cornice, attic, top
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 14.9, 22.4, sz * 7.6, 15.8, 0.8, 7.4, [1.05, 1.0, 0.92]);
  box(0, 0.8 + 31.1, 0, W + 0.6, 3.8, Dp + 0.6);
  box(0, 0.8 + 33.6, 0, W + 2.0, 1.2, Dp + 2.0, [1.06, 1.0, 0.92]);
  box(0, 0.8 + 41.4, 0, W - 0.2, 14.4, Dp - 0.2);
  box(0, 0.8 + 48.9, 0, W + 1.0, 1.0, Dp + 1.0, [1.06, 1.0, 0.92]);
  box(0, 0.8 + 49.6, 0, W - 1, 0.5, Dp - 1);
  // sculpture groups on the four pier faces of the main facades + attic friezes
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const zf = sz * 11.02, x0 = sx * 14.9 - sz * 5.5, ux = 11 * sz;
    R.quad(F.at(x0, 5.5, zf), F.v(ux, 0, 0), [0, 13, 0], [0, 0, 0.5, 1]);
  }
  for (const sz of [-1, 1]) R.quad(F.at(-sz * (W / 2 - 0.2), 36.0, sz * (Dp / 2 - 0.08)), F.v(sz * (W - 0.4), 0, 0), [0, 10, 0], [0.5, 0, 1, 1]);
  for (const sx of [-1, 1]) R.quad(F.at(sx * (W / 2 - 0.08), 36.0, sx * (Dp / 2 - 0.2)), F.v(0, 0, -sx * (Dp - 0.4)), [0, 10, 0], [0.5, 0, 1, 1]);
  const arcMat = api.fogMaterial(new T.MeshStandardMaterial({ map: M.stone.map, vertexColors: true, roughness: 0.9, emissive: 0xd9a868, emissiveMap: M.stone.map, emissiveIntensity: 0.42 }));
  const relMat = api.fogMaterial(new T.MeshStandardMaterial({ map: arcTextures(api), roughness: 0.9, emissive: 0xd9a868, emissiveIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }));
  relMat.emissiveMap = relMat.map;
  const g = new T.Group(); g.name = 'paris-arc-de-triomphe';
  g.add(B.mesh(arcMat, 'paris-arc'), R.mesh(relMat, 'paris-arc-reliefs'));
  // giant tricolore hanging in the main arch
  const fl = new Batch(T);
  [[0.0, 0.14, 0.58], [0.95, 0.95, 0.95], [0.85, 0.08, 0.15]].forEach((c, i) => fl.quad(F.at(-4.5 + i * 3, 9, 0), F.v(3, 0, 0), [0, 19, 0], [0, 0, 1, 1], c));
  g.add(fl.mesh(api.fogMaterial(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8, emissive: 0x222222 })), 'paris-arc-flag'));
  // Place de l'Étoile: cobbled plaza on its plinth
  const pr = Math.max(30, A.r - 17);
  const cob = cobbleTexture(T); cob.repeat.set(pr / 3, pr / 3);
  const plaza = new T.Mesh(new T.CircleGeometry(pr, 48), api.fogMaterial(new T.MeshStandardMaterial({ map: cob, roughness: 0.75, color: 0x9a9088 })));
  plaza.rotation.x = -Math.PI / 2; plaza.position.set(A.x, base + 0.03, A.z); g.add(plaza);
  if (base > 0.4) {
    const wall = new T.Mesh(new T.CylinderGeometry(pr, pr + 0.6, base + 0.2, 48, 1, true), arcMat); wall.position.set(A.x, base / 2, A.z); g.add(wall);
  }
  api.scene.add(g);
  // lamp posts + flame around the plaza
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, x = A.x + Math.cos(a) * (pr - 2), z = A.z + Math.sin(a) * (pr - 2);
    const Fl = frame([x, base, z], Math.cos(a), Math.sin(a));
    Bt.ironSolid.box(Fl, 0, 2.2, 0, 0.18, 4.4, 0.18, [0.5, 0.6, 0.55], 1);
    out.lanterns.push([x, base + 4.6, z]);
  }
  api.registerLandmark('arc-de-triomphe', new T.Vector3(A.x, base + 25, A.z));
}

// ------------------------------------------------------------- Seine + bridges
function buildSeine(api, L, M, Bt, out) {
  const T = api.THREE, pts = [], step = 20;
  for (let i = 0; i < L.river.length - 1; i++) {
    const [ax, az] = L.river[i], [bx, bz] = L.river[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / step);
    for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  pts.push(L.river[L.river.length - 1]);
  // smooth
  for (let it = 0; it < 3; it++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [(pts[i - 1][0] + 2 * pts[i][0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * pts[i][1] + pts[i + 1][1]) / 4];
  const W = new Batch(T), H = L.riverHalf;
  let along = 0;
  const nrm = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], np = nrm(i), nq = nrm(i + 1), seg = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const lp = [p[0] - np[0] * H, 0.1, p[1] - np[1] * H], rp = [p[0] + np[0] * H, 0.1, p[1] + np[1] * H];
    const lq = [q[0] - nq[0] * H, 0.1, q[1] - nq[1] * H], rq = [q[0] + nq[0] * H, 0.1, q[1] + nq[1] * H];
    // water (normal up): left->right across, then forward
    W.quad4(rp, lp, lq, rq, [along / 60, 0, (along + seg) / 60, 1]);
    // quay walls (stone parapets) on both banks + paved quays
    for (const sd of [-1, 1]) {
      const o = 0.6, a0 = [p[0] + sd * np[0] * (H + o), 0, p[1] + sd * np[1] * (H + o)], b0 = [q[0] + sd * nq[0] * (H + o), 0, q[1] + sd * nq[1] * (H + o)];
      const a1 = [a0[0], 1.2, a0[2]], b1 = [b0[0], 1.2, b0[2]];
      const ai = [p[0] + sd * np[0] * H, 0.1, p[1] + sd * np[1] * H], bi = [q[0] + sd * nq[0] * H, 0.1, q[1] + sd * nq[1] * H];
      const u0 = along / 4, u1 = (along + seg) / 4;
      if (sd > 0) { Bt.stone.quad4(ai, bi, [bi[0], 1.2, bi[2]], [ai[0], 1.2, ai[2]], [u0, 0, u1, 0.3], [0.8, 0.76, 0.68]); Bt.stone.quad4([ai[0], 1.2, ai[2]], [bi[0], 1.2, bi[2]], b1, a1, [u0, 0, u1, 0.15], [0.9, 0.86, 0.78]); }
      else { Bt.stone.quad4(bi, ai, [ai[0], 1.2, ai[2]], [bi[0], 1.2, bi[2]], [u0, 0, u1, 0.3], [0.8, 0.76, 0.68]); Bt.stone.quad4([bi[0], 1.2, bi[2]], [ai[0], 1.2, ai[2]], a1, b1, [u0, 0, u1, 0.15], [0.9, 0.86, 0.78]); }
      const c0 = [p[0] + sd * np[0] * (H + 14), 0.04, p[1] + sd * np[1] * (H + 14)], c1 = [q[0] + sd * nq[0] * (H + 14), 0.04, q[1] + sd * nq[1] * (H + 14)];
      if (sd > 0) Bt.pave.quad4([a0[0], 0.04, a0[2]], [b0[0], 0.04, b0[2]], c1, c0, [0, u0, 3, u1], [0.7, 0.68, 0.64]);
      else Bt.pave.quad4([b0[0], 0.04, b0[2]], [a0[0], 0.04, a0[2]], c0, c1, [0, u0, 3, u1], [0.7, 0.68, 0.64]);
      if (i % 2 === 0) { const tx = p[0] + sd * np[0] * (H + 8), tz = p[1] + sd * np[1] * (H + 8); if (api.clearOfTrack(tx, tz, 2)) Bt.trees.push([tx, tz, 1.1]); }
      if (i % 3 === 0) { const lx = p[0] + sd * np[0] * (H + 1.2), lz = p[1] + sd * np[1] * (H + 1.2); if (api.clearOfTrack(lx, lz, 1)) { const Fl = frame([lx, 0, lz], 1, 0); Bt.ironSolid.box(Fl, 0, 2.0, 0, 0.16, 4.0, 0.16, [0.5, 0.6, 0.55], 1); out.lanterns.push([lx, 4.2, lz]); } }
    }
    along += seg;
  }
  const wt = waterTexture(T); wt.wrapS = wt.wrapT = T.RepeatWrapping;
  const wmat = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x5f7488, map: wt, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.7, roughness: 0.18, metalness: 0.6, envMapIntensity: 1.4 }));
  const water = W.mesh(wmat, 'paris-seine'); api.scene.add(water);
  out.water = wt;
  // péniches / bateaux-mouches moored along the quays
  for (let k = 0; k < 7; k++) {
    const i = 6 + Math.floor((pts.length - 12) * k / 7), p = pts[i], np = nrm(i), sd = k % 2 ? 1 : -1;
    const x = p[0] + sd * np[0] * (H - 7), z = p[1] + sd * np[1] * (H - 7);
    if (!api.clearOfTrack(x, z, 22)) continue;
    const Fb = frame([x, 0, z], np[0], np[1]);
    const long = k % 3 === 0 ? 34 : 26;
    Bt.ironSolid.box(Fb, 0, 0.9, 0, long, 1.6, 5.5, k % 3 === 0 ? [0.95, 0.95, 0.98] : [0.35, 0.12, 0.1], 2);
    Bt.ironSolid.box(Fb, -2, 2.6, 0, long * 0.6, 1.8, 4.6, [0.3, 0.32, 0.3], 2);
    Bt.facade.quad(Fb.at(-2 - long * 0.3, 1.9, 2.32), Fb.v(long * 0.6, 0, 0), [0, 1.3, 0], [0.06, 0.62, 0.12, 0.66], [1, 1, 1]);
    out.glowPools.push({ F: Fb, x: -2, z: 4.6, w: long * 0.7, d: 5, c: [1.0, 0.66, 0.32], a: 0.4, y: 0.16 });
  }
  // stone-arch bridges carrying the circuit over the river
  const tr = api.track, HW = api.HALF_W;
  for (const c of L.crossings) {
    const half = c.half + 8, s0 = c.s - half, s1 = c.s + half, len = s1 - s0;
    const nArch = Math.max(3, Math.round(len / 30)), pier = 4.5, span = (len - pier * (nArch + 1)) / nArch;
    const deck = s => tr.sample(s, 0).y;
    const intrados = s => {
      const u = s - s0; const k = Math.floor((u - pier) / (span + pier));
      const a0 = pier + k * (span + pier), t = (u - a0) / span;
      const dy = deck(s);
      if (k < 0 || k >= nArch || t < 0 || t > 1) return dy - 1.2;
      const rise = Math.min(span * 0.32, dy - 2.6), spring = Math.max(0.1, dy - 1.6 - rise - Math.max(0, dy - 12) * 0.0);
      const springY = Math.min(spring, dy - 1.4 - rise);
      return Math.min(dy - 1.2, Math.max(0.1, springY) + rise * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)));
    };
    const ds = 1.5, wd = HW + 1.9;
    for (let s = s0; s < s1 - 0.01; s += ds) {
      const sb = Math.min(s1, s + ds);
      for (const sd of [-1, 1]) {
        const a = tr.sample(s, sd * wd), b = tr.sample(sb, sd * wd), ya = deck(s), yb = deck(sb), ia = intrados(s), ib = intrados(sb);
        const pA = [a.x, ia, a.z], pB = [b.x, ib, b.z], tA = [a.x, ya + 1.0, a.z], tB = [b.x, yb + 1.0, b.z];
        const col = [[0.95, 0.9, 0.8], [1.0, 0.95, 0.86]];
        if (sd > 0) Bt.stone.quad4(pA, pB, tB, tA, [s / 4, ia / 4, sb / 4, (ya + 1) / 4], [0.95, 0.9, 0.8]);
        else Bt.stone.quad4(pB, pA, tA, tB, [sb / 4, ib / 4, s / 4, (yb + 1) / 4], [0.95, 0.9, 0.8]);
        void col;
        // parapet coping + balusters
        const ca = tr.sample(s, sd * (wd - 0.45)), cb = tr.sample(sb, sd * (wd - 0.45));
        if (sd > 0) Bt.stone.quad4([ca.x, ya + 1.05, ca.z], [a.x, ya + 1.05, a.z], [b.x, yb + 1.05, b.z], [cb.x, yb + 1.05, cb.z], [0, 0, 0.2, 0.4], [1, 0.96, 0.88]);
        else Bt.stone.quad4([a.x, ya + 1.05, a.z], [ca.x, ya + 1.05, ca.z], [cb.x, yb + 1.05, cb.z], [b.x, yb + 1.05, b.z], [0, 0, 0.2, 0.4], [1, 0.96, 0.88]);
      }
      // soffit (underside of the vault) across the deck
      const l0 = tr.sample(s, -wd), r0 = tr.sample(s, wd), l1 = tr.sample(sb, -wd), r1 = tr.sample(sb, wd), ia = intrados(s), ib = intrados(sb);
      Bt.stone.quad4([l0.x, ia, l0.z], [l1.x, ib, l1.z], [r1.x, ib, r1.z], [r0.x, ia, r0.z], [0, s / 4, 7, sb / 4], [0.6, 0.56, 0.5]);
    }
    // piers with cutwaters, and lanterns on the parapet
    for (let k = 0; k <= nArch; k++) {
      const sp = s0 + pier / 2 + k * (span + pier), p = tr.sample(sp, 0), h = tr.headingAt(sp), y = Math.max(1, intrados(sp + pier / 2 + 0.5));
      const Fp = frame([p.x, 0, p.z], Math.sin(h), Math.cos(h));
      Bt.stone.box(Fp, 0, y / 2, 0, 2 * wd + 3, y, pier + 0.6, [0.85, 0.8, 0.72], 4);
      for (const sd of [-1, 1]) {
        const Fc = frame([p.x + sd * Math.cos(h) * (wd + 1.5) * -1, 0, p.z + sd * Math.sin(h) * (wd + 1.5)], Math.sin(h + Math.PI / 4), Math.cos(h + Math.PI / 4));
        void Fc;
        const lp = tr.sample(sp, sd * (wd - 0.3)), ly = deck(sp);
        const Fl = frame([lp.x, ly + 1.0, lp.z], Math.sin(h), Math.cos(h));
        Bt.ironSolid.box(Fl, 0, 2.2, 0, 0.3, 4.4, 0.3, [0.55, 0.6, 0.5], 1);
        Bt.ironSolid.box(Fl, 0, 0.3, 0, 0.8, 0.6, 0.8, [0.55, 0.6, 0.5], 1);
        out.lanterns.push([lp.x, ly + 1.0 + 4.6, lp.z]);
      }
    }
    api.registerLandmark(c.y > 15 ? 'pont-de-passy' : 'pont-de-la-seine', new T.Vector3(tr.sample(c.s, 0).x, c.y, tr.sample(c.s, 0).z));
  }
}

export function buildParisLandmarks(api) {
  const L = parisLayout(api), M = createParisMaterials(api), B = createBatches(api);
  const out = api.__parisOut || (api.__parisOut = { lanterns: [], glowPools: [] });
  buildEiffel(api, L, out);
  buildArc(api, L, M, B, out);
  buildSeine(api, L, M, B, out);
  void glowTexture;
  return out;
}
