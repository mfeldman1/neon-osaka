// Ibiza landmarks, each framed from the street it belongs to:
// Marina Botafoch quay + superyachts with Dalt Vila across the harbour, the Dalt Vila walls/cathedral
// rising over the old-town street, Sant Antoni sunset terraces on the sea, and the club strip frontages.
import { mulberry } from './kit.js';
import { RESERVED, EXCLUDE, COLORS as C } from './street.js';
import { boardIndex, boardUV, clubUV } from './textures.js';

export function daltVilaSite(api) {
  const p = api.track.sample(1235, 19 + 96);
  return { x: p.x, z: p.z, R: 95, H: 58 };
}

function frame(api, s0, s1, side, F) {
  const P0 = api.track.sample(s0, side * F), P1 = api.track.sample(s1, side * F);
  let ax = P1.x - P0.x, az = P1.z - P0.z; const W = Math.hypot(ax, az); ax /= W; az /= W;
  const nx = side * az, nz = -side * ax;
  return { mx: (P0.x + P1.x) / 2, mz: (P0.z + P1.z) / 2, ax, az, nx, nz, yaw: Math.atan2(-nz, nx), W, fl: Math.min(P0.y, P1.y) + 0.16 };
}

function waterMaterial(api, glowDir) {
  const { THREE } = api;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: api.time, uDeep: { value: new THREE.Color(0.012, 0.03, 0.05) }, uSky: { value: new THREE.Color(0.2, 0.16, 0.2) },
      uGlow: { value: new THREE.Color(1.0, 0.45, 0.2) }, uGlowDir: { value: new THREE.Vector2(glowDir.x, glowDir.z).normalize() }, uLights: { value: new THREE.Color(1.0, 0.72, 0.42) } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uDeep, uSky, uGlow, uLights; uniform vec2 uGlowDir; varying vec3 vW;
      float ibzH(vec2 p){ vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){
        vec3 V = vW - cameraPosition; float dist = length(V); V /= max(dist, 1e-3);
        float w = sin(vW.x*0.31+uTime*0.7)*0.5 + sin(vW.z*0.23-uTime*0.55)*0.5 + sin((vW.x-vW.z)*1.7+uTime*1.9)*0.22;
        float fres = pow(1.0 - clamp(-V.y, 0.0, 1.0), 4.0);
        vec3 col = uDeep*(0.85+0.12*w) + uSky*fres*0.55;
        vec2 hd = normalize(V.xz + 1e-5);
        float al = max(dot(hd, uGlowDir), 0.0);
        col += uGlow * pow(al, 10.0) * fres * (0.75 + 0.35*w) * 0.9;
        vec2 cell = floor(vW.xz*vec2(0.5, 1.6)) + floor(uTime*1.5 + vW.x*0.01);
        float sp = step(0.992, ibzH(cell)) * smoothstep(600.0, 60.0, dist);
        col += uLights * sp * 0.55 * fres;
        gl_FragColor = vec4(col, 1.0);
      }`,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  return api.fogMaterial(mat);
}

function ribbonWater(api, mat, s0, s1, side, d0, d1, step = 12) {
  const { THREE, track } = api, pos = [], idx = [];
  let n = 0;
  for (let s = s0; s <= s1 + 1e-3; s += step) {
    const a = track.sample(s, side * d0), b = track.sample(s, side * d1);
    pos.push(a.x, 0.05, a.z, b.x, 0.05, b.z);
    if (n) { const o = (n - 1) * 2; if (side > 0) idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); else idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.name = 'ibiza-water'; api.scene.add(m); return m;
}

export function buildLandmarks(api, kit, T, S) {
  const { THREE, track, HALF_W } = api, rnd = mulberry(5150);
  const R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const res = kind => RESERVED.find(r => r[3] === kind);
  const centre = track.pos.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / track.pos.length);
  const west = track.sample(3360, 1).sub(track.sample(3360, 0)).setY(0).normalize();

  // ---------------- environment: replace the generic skyline rings and grid ground
  api.scene.children.forEach(m => {
    const p = m.geometry?.parameters;
    if (m.isMesh && m.geometry.type === 'CylinderGeometry' && p.radiusTop >= 2000 && p.openEnded) m.visible = false;
    if (m.isMesh && m.geometry.type === 'PlaneGeometry' && p.width >= 8000) {
      m.material = api.fogMaterial(new THREE.ShaderMaterial({
        uniforms: {},
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
        fragmentShader: `varying vec3 vW;
          float ibzH(vec2 p){ vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
          float ibzN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(ibzH(i), ibzH(i+vec2(1,0)), f.x), mix(ibzH(i+vec2(0,1)), ibzH(i+vec2(1,1)), f.x), f.y); }
          void main(){ float n = ibzN(vW.xz*0.05)*0.6 + ibzN(vW.xz*0.4)*0.4; vec3 col = mix(vec3(0.026,0.023,0.021), vec3(0.042,0.036,0.03), n); gl_FragColor = vec4(col, 1.0); }`,
      }));
    }
  });
  {
    const cv = document.createElement('canvas'); cv.width = 4096; cv.height = 256; const c = cv.getContext('2d');
    const layer = (base, amp, col, seed, lights) => {
      const r = mulberry(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, 256);
      for (let x = 0; x <= 4096; x += 16) { const y = 256 - base - amp * (0.5 + 0.5 * Math.sin(x * 0.0021 + seed) * Math.sin(x * 0.0057 + seed * 2)) - r() * 4; c.lineTo(x, y); }
      c.lineTo(4096, 256); c.fill();
      for (let i = 0; i < lights; i++) { const x = r() * 4096, y = 256 - base * 0.5 - r() * base * 0.6; c.fillStyle = `rgba(255,${190 + r() * 40 | 0},120,${0.5 + r() * 0.5})`; c.fillRect(x, y, 2, 2); }
    };
    layer(70, 110, '#0a0d12', 3, 80); layer(36, 60, '#0e1116', 9, 220);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const g = new THREE.CylinderGeometry(2300, 2300, 260, 96, 1, true); g.translate(0, 125, 0);
    const ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, color: new THREE.Color(0.9, 0.85, 0.9) }));
    ring.position.set(centre.x, -5, centre.z); ring.renderOrder = -9; ring.name = 'ibiza-hills-ring'; api.scene.add(ring);
    // western afterglow over the sea (Sant Antoni sunset side)
    const gc = document.createElement('canvas'); gc.width = 512; gc.height = 256; const x = gc.getContext('2d');
    const gr = x.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,150,70,0.95)'); gr.addColorStop(0.18, 'rgba(240,95,60,0.6)'); gr.addColorStop(0.5, 'rgba(150,50,90,0.22)'); gr.addColorStop(1, 'rgba(40,20,60,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    const mask = x.createLinearGradient(0, 0, 512, 0); mask.addColorStop(0, 'rgba(0,0,0,1)'); mask.addColorStop(0.5, 'rgba(0,0,0,0)'); mask.addColorStop(1, 'rgba(0,0,0,1)');
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = mask; x.fillRect(0, 0, 512, 256);
    const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(5200, 900), new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const gp = track.sample(3360).addScaledVector(west, 3300); glow.position.set(gp.x, 380, gp.z); glow.lookAt(track.sample(3360).setY(380));
    glow.renderOrder = -9.5; glow.name = 'ibiza-sunset-glow'; api.scene.add(glow);
  }

  // ---------------- Marina Botafoch quay + superyachts, Dalt Vila across the harbour
  const [q0, q1, , , qF] = res('quay');
  const water = waterMaterial(api, west);
  ribbonWater(api, water, q0 - 20, q1 + 10, -1, qF + 0.6, 215);
  for (let s = q0; s < q1; s += 8) {
    kit.at(s); const f = frame(api, s, Math.min(s + 8, q1), -1, qF + 0.6);
    kit.box('solid', f.mx - f.nx * 0.3, f.fl - 0.25, f.mz - f.nz * 0.3, f.yaw, 0.6, 0.35, f.W + 0.05, [0.7, 0.66, 0.6]);
    kit.box('facade', f.mx - f.nx * 0.3, -0.6, f.mz - f.nz * 0.3, f.yaw, 0.62, f.fl - 0.25 + 0.6, f.W + 0.05, [0.7, 0.65, 0.58], { px: 'stone', nx: 'stone' }, [3.4, 3.2], null, false);
  }
  for (let s = q0 + 6; s < q1; s += 6) {
    kit.at(s); const b = track.sample(s, -(qF - 0.1));
    kit.geo('solid', T.cyl, b.x, b.y + 0.16, b.z, 0, 0.18, 0.55, 0.18, [0.12, 0.12, 0.13]);
    if (Math.round(s / 6) % 4 === 0) { // marina lamp
      const l = track.sample(s, -(qF - 1.6)); kit.geo('solid', T.cyl, l.x, l.y, l.z, 0, 0.09, 5.2, 0.09, [0.85, 0.85, 0.85]);
      kit.geo('glow', T.sph, l.x, l.y + 5.3, l.z, 0, 0.3, 0.3, 0.3, C.lamp); kit.flat('pool', l.x, l.y + 0.2, l.z, 0, 7, 7, [0.45, 0.32, 0.18]);
    }
    if (Math.round(s / 6) % 4 === 2) { const p = track.sample(s, -(HALF_W + 5.5)); kit.geo('solid', T.box, p.x, p.y + 0.16, p.z, track.headingAt(s), 1.4, 0.6, 1.4, [0.75, 0.72, 0.68]); S.palm(p.x, p.y + 0.76, p.z, R(7, 9)); }
  }
  for (let k = 0; k < 60; k++) { const s = R(q0, q1); S.peds.push({ s, d: -R(HALF_W + 3, qF - 1.2), v: R(0.8, 1.4) * (rnd() < 0.5 ? -1 : 1), c: pick(C.cloth), h: R(1.6, 1.9) }); }
  // kiosks & ticket booth along the quay so it reads as a waterfront street, not an empty edge
  for (const [s, bname] of [[330, 'BALEÀRIA'], [520, 'COCTELERIA'], [700, 'MARINA BOTAFOCH'], [880, 'CHIRINGUITO']]) {
    kit.at(s); const f = frame(api, s - 6, s + 6, -1, HALF_W + 9);
    kit.box('facade', f.mx - f.nx * 2, f.fl, f.mz - f.nz * 2, f.yaw, 4, 3.6, f.W, [1, 1, 0.98], { px: 'g_bar', nx: 'w_plain', pz: 'w_plain', nz: 'w_plain', py: 'roof' }, [4, 3.6]);
    kit.panel('signs', f.mx + f.nx * 0.05, f.fl + 3.2, f.mz + f.nz * 0.05, f.nx, f.nz, 3.2, 0.8, boardUV(boardIndex(bname)), [0.92, 0.9, 0.86]);
    kit.flat('pool', f.mx + f.nx * 2, f.fl + 0.03, f.mz + f.nz * 2, f.yaw, 5, 9, [0.5, 0.34, 0.18]);
  }
  // yachts
  let s = q0 + 8, yachts = 0;
  while (s < q1 - 30) {
    const big = rnd() < 0.55, len = big ? R(42, 78) : R(22, 34), beam = big ? len * 0.17 : len * 0.24;
    if (big) {
      const s1 = s + len; if (s1 > q1 - 4) break;
      const f = frame(api, s, s1, -1, qF + 0.6 + 1.2); kit.at((s + s1) / 2);
      yacht(f.mx - f.nx * beam / 2, f.mz - f.nz * beam / 2, f.yaw, len, beam, true);
      s = s1 + R(6, 16);
    } else {
      const f = frame(api, s, s + beam, -1, qF + 0.6 + 1.2); kit.at(s);
      yacht(f.mx - f.nx * len / 2, f.mz - f.nz * len / 2, f.yaw - Math.PI / 2, len, beam, false);
      s += beam + R(3, 7);
      if (rnd() < 0.3) { const m = frame(api, s, s + 5, -1, qF + 2); kit.at(s); const L2 = R(14, 20); sailboat(m.mx - m.nx * L2 / 2, m.mz - m.nz * L2 / 2, m.yaw - Math.PI / 2, L2); s += 6; }
    }
    yachts++;
  }
  function yacht(x, z, yaw, len, beam, big) {
    const hullH = big ? 4.6 : 3.2, lx = Math.cos(yaw), lz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const decks = big ? 2 + (len > 60 ? 1 : 0) : 1;
    const hullLen = len - beam * 0.9 * 1.5;
    const hx = x - fx * (len - hullLen) / 2, hz = z - fz * (len - hullLen) / 2;
    kit.box('facade', hx, -1.2, hz, yaw, beam, hullH, hullLen, [1, 1, 1], { px: 'hull', nx: 'hull', nz: 'hull', py: 'deck' }, [4, hullH]);
    kit.geo('solid', T.prism3, hx + fx * hullLen / 2 + fx * beam * 0.45, -1.2, hz + fz * hullLen / 2 + fz * beam * 0.45, yaw, beam / 1.732, hullH, beam * 0.9, [0.93, 0.93, 0.92]);
    kit.geo('glow', T.box, hx, -1.2 + hullH, hz, yaw, beam + 0.05, 0.06, hullLen, [1.1, 1.0, 0.85]);
    let y = -1.2 + hullH;
    for (let k = 0; k < decks; k++) {
      const dl = hullLen * (0.72 - k * 0.14), db = beam * (0.86 - k * 0.1), dh = k === decks - 1 ? 2.4 : 2.7;
      const ox = hx - fx * hullLen * (0.06 + k * 0.05), oz = hz - fz * hullLen * (0.06 + k * 0.05);
      kit.box('facade', ox, y, oz, yaw, db, dh, dl, [1, 1, 1], { px: 'ydeck', nx: 'ydeck', pz: 'ydeck', nz: 'ydeck', py: 'roof' }, [3.4, dh], null, false);
      y += dh;
    }
    kit.geo('solid', T.box, hx, y, hz, yaw, beam * 0.3, 2.2, 0.4, [0.9, 0.9, 0.9]);
    kit.geo('glow', T.sph, hx, y + 2.3, hz, 0, 0.18, 0.18, 0.18, [1.25, 1.2, 1.1]);
    kit.flat('pool', hx, 0.1, hz, yaw, beam + 9, hullLen + 6, big ? [0.05, 0.22, 0.38] : [0.03, 0.1, 0.16]);
    if (big && rnd() < 0.7) for (let k = 0; k < 3; k++) S.seated(hx - fx * hullLen * 0.42 + lx * (k - 1) * 1.2, hz - fz * hullLen * 0.42 + lz * (k - 1) * 1.2, -1.2 + hullH - 0.2, yaw);
  }
  function sailboat(x, z, yaw, len) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), beam = len * 0.3;
    kit.box('facade', x - fx * len * 0.1, -0.9, z - fz * len * 0.1, yaw, beam, 2, len * 0.8, [1, 1, 1], { px: 'hull', nx: 'hull', nz: 'hull', py: 'deck' }, [4, 2]);
    kit.geo('solid', T.prism3, x + fx * len * 0.3 + fx * beam * 0.4, -0.9, z + fz * len * 0.3 + fz * beam * 0.4, yaw, beam / 1.732, 2, beam * 0.8, [0.93, 0.93, 0.92]);
    kit.geo('solid', T.cyl, x, 1.1, z, 0, 0.1, len * 1.25, 0.1, [0.75, 0.75, 0.76]);
    kit.geo('glow', T.sph, x, 1.1 + len * 1.25, z, 0, 0.15, 0.15, 0.15, [1.25, 0.25, 0.15]);
  }
  // far shore of the harbour: La Marina waterfront at the foot of Dalt Vila
  for (let s2 = q0 + 30; s2 < q1 + 60; s2 += 15) {
    kit.at(s2); const f = frame(api, s2, s2 + 14, -1, 220);
    if (kit.trackDist(f.mx, f.mz) < 150) continue;
    const h = R(8, 19), nx = -f.nx, nz = -f.nz, yaw = Math.atan2(-nz, nx);
    kit.box('facade', f.mx - nx * 6, 0, f.mz - nz * 6, yaw, 12, h, f.W, pick([[1, 0.97, 0.9], [1, 1, 0.97], [0.96, 0.88, 0.75]]), { px: pick(['w_shut_lit', 'w_bal_lit', 'm_glass_lit', 'w_ochre_lit', 'w_tiny']), py: 'roof' });
    kit.flat('pool', f.mx + nx * 3, 0.12, f.mz + nz * 3, yaw, 8, f.W, [0.35, 0.22, 0.1]);
  }

  // ---------------- Dalt Vila: walls, bastions, houses up the hill, cathedral & castle (floodlit)
  const dv = daltVilaSite(api);
  {
    kit.at(1235);
    const hill = new THREE.CylinderGeometry(26, dv.R - 1, dv.H, 28, 5); hill.translate(0, dv.H / 2, 0);
    const hp = hill.attributes.position, hr = mulberry(77);
    for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y > 1 && y < dv.H - 1) { const k = 1 + (hr() - 0.5) * 0.12; hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k); hp.setY(i, y + (hr() - 0.5) * 3); } }
    hill.computeVertexNormals();
    kit.geo('solid', hill, dv.x, 0, dv.z, 0, 1, 1, 1, [0.2, 0.17, 0.12], 0, null, [0.24, 0.22, 0.16]);
    const toRoad = Math.atan2(track.sample(1235).x - dv.x, track.sample(1235).z - dv.z);
    const ringPts = [], NSEG = 26;
    for (let k = 0; k < NSEG; k++) {
      const a = toRoad + k / NSEG * Math.PI * 2, rel = ((k + NSEG / 2) % NSEG) - NSEG / 2;
      const bastion = Math.abs(rel) > 3 && k % 5 === 2;
      ringPts.push([dv.x + Math.sin(a) * (dv.R + (bastion ? 12 : 0)), dv.z + Math.cos(a) * (dv.R + (bastion ? 12 : 0))]);
    }
    for (let k = 0; k < NSEG; k++) {
      const [x0, z0] = ringPts[k], [x1, z1] = ringPts[(k + 1) % NSEG];
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0);
      let nx = mx - dv.x, nz = mz - dv.z; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
      const yaw = Math.atan2(-nz, nx), hgt = 26 + (k % 3) * 2;
      kit.box('flood', mx - nx * 2.5, 0, mz - nz * 2.5, yaw, 5, hgt, len + 0.6, [1.25, 1.1, 0.95], { px: 'stone', nx: 'stone', py: 'stone' }, [3.4, 3.2], [0.42, 0.36, 0.3], false);
      for (let m = 0; m < Math.floor(len / 3); m++) { const t = (m + 0.5) / Math.floor(len / 3) - 0.5; kit.box('flood', mx + (x1 - x0) * t, hgt, mz + (z1 - z0) * t, yaw, 4.6, 1.1, 1.4, [0.5, 0.44, 0.36], { px: 'stone', nx: 'stone', pz: 'stone', nz: 'stone', py: 'stone' }, [3.4, 3.2], null, false); }
      kit.panel('pool', mx + nx * 0.3, 6, mz + nz * 0.3, nx, nz, len * 1.1, 14, [0, 0, 1, 1], [0.55, 0.36, 0.18]);
    }
    EXCLUDE.push({ x: dv.x, z: dv.z, r: dv.R + 4 });
    // Portal de ses Taules at street level facing the road
    const g = track.sample(1235, 19 + 1.2), gyaw = toRoad, gnx = Math.sin(toRoad), gnz = Math.cos(toRoad);
    const gateYaw = Math.atan2(-gnz, gnx);
    kit.box('flood', g.x - gnx * 0.4, g.y + 0.16, g.z - gnz * 0.4, gateYaw, 1.2, 9, 9, [1.3, 1.15, 1.0], { px: 'stone_gate', pz: 'stone', nz: 'stone', py: 'stone' }, [9, 9], [0.8, 0.7, 0.6], false);
    void gyaw;
    kit.geo('glow', T.box, g.x + gnx * 0.4, g.y + 7.2, g.z + gnz * 0.4, gateYaw, 0.3, 0.5, 0.3, C.lamp);
    // houses climbing inside the walls
    for (let k = 0; k < 150; k++) {
      const a = rnd() * Math.PI * 2, r = R(30, dv.R - 12);
      const hy = dv.H * (1 - (r - 26) / (dv.R - 27)) - 1.5;
      const x = dv.x + Math.sin(a) * r, z = dv.z + Math.cos(a) * r, yaw = Math.atan2(-Math.cos(a), Math.sin(a));
      const h = R(6, 11);
      kit.box('facade', x, Math.max(0, hy - 3), z, yaw, R(7, 11), h + 3, R(6, 10), pick([[1, 1, 0.98], [1, 0.97, 0.92], [0.98, 0.93, 0.84]]), { px: pick(['w_shut_lit', 'w_tiny', 'w_shut_closed', 'w_arch_lit', 'w_tiny_dark']), pz: 'w_tiny', nz: 'w_plain', nx: 'w_plain', py: 'roof' });
    }
    // cathedral of Santa Maria + castle on the summit
    const ca = toRoad + Math.PI * 0.85, cx = dv.x + Math.sin(ca) * 8, cz = dv.z + Math.cos(ca) * 8, top = dv.H - 1, cyaw = toRoad + 0.4;
    const warm = [1.2, 1.05, 0.88], dim = [0.55, 0.47, 0.38];
    kit.box('flood', cx, top, cz, cyaw, 14, 17, 34, warm, { px: 'stone', nx: 'stone', pz: 'stone', nz: 'stone' }, [3.4, 3.2], dim, false);
    kit.geo('flood', T.prism3, cx, top + 17, cz, cyaw + Math.PI / 2, 8.2, 5, 18, [0.8, 0.7, 0.58], 0, 'stone');
    const tx = cx + Math.cos(cyaw) * 0 + Math.sin(cyaw) * 19, tz = cz + Math.cos(cyaw) * 19;
    kit.box('flood', tx, top, tz, cyaw, 9, 31, 9, warm, { px: 'stone', nx: 'stone', pz: 'stone', nz: 'stone', py: 'stone' }, [3.4, 3.2], [0.6, 0.52, 0.42], false);
    kit.geo('flood', T.pyr, tx, top + 31, tz, cyaw + Math.PI / 4, 6.3, 5, 6.3, [0.62, 0.54, 0.44], 0, 'stone');
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.geo('glow', T.box, tx + ox * 3.6, top + 24, tz + oz * 3.6, cyaw, 0.5, 2.4, 0.5, [0.25, 0.18, 0.1]);
    const kx = dv.x - Math.sin(ca) * 14, kz = dv.z - Math.cos(ca) * 14;
    kit.box('flood', kx, top - 4, kz, cyaw + 0.3, 22, 18, 20, warm, { px: 'stone', nx: 'stone', pz: 'stone', nz: 'stone', py: 'stone' }, [3.4, 3.2], dim, false);
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box('flood', kx + ox * 10, top + 14, kz + oz * 9, cyaw + 0.3, 4, 3, 4, warm, { px: 'stone', nx: 'stone', pz: 'stone', nz: 'stone', py: 'stone' }, [3.4, 3.2], dim, false);
    api.registerLandmark('Dalt Vila cathedral', new THREE.Vector3(tx, top + 30, tz));
  }

  // ---------------- Sant Antoni: sea terraces facing the sunset
  const [t0, t1, tside, , tF] = res('terraces');
  ribbonWater(api, water, t0 - 40, t1 + 30, tside, tF + 21, 2600, 20);
  for (let s2 = t0; s2 < t1; s2 += 6) {
    kit.at(s2); const f = frame(api, s2, Math.min(s2 + 6, t1), tside, tF + 0.6);
    const depth = 20.6;
    kit.box('facade', f.mx - f.nx * depth / 2, 0, f.mz - f.nz * depth / 2, f.yaw, depth, f.fl, f.W + 0.1, [0.95, 0.9, 0.85], { py: 'deck', nx: 'stone' }, [2.2, 2.2], null, false);
    const rx = f.mx - f.nx * (depth + 1), rz = f.mz - f.nz * (depth + 1);
    kit.geo('solid', T.ico, rx, -0.6, rz, rnd() * 6, R(2, 3.5), R(1.2, 2.2) + f.fl * 0.5, R(2, 3.5), [0.28, 0.25, 0.21]);
    kit.geo('glow', T.box, f.mx - f.nx * (depth - 0.4), f.fl + 1.0, f.mz - f.nz * (depth - 0.4), f.yaw, 0.05, 0.05, f.W, [0.9, 0.7, 0.45]);
  }
  const names = ['CAFÉ DEL MAR', 'CAFÉ MAMBO', 'SAVANNAH', 'CHIRINGUITO', 'COCTELERIA', 'SAN MIGUEL'];
  let cafes = 0;
  for (let s2 = t0 + 4; s2 < t1 - 12;) {
    const W = R(14, 24), s3 = Math.min(s2 + W, t1 - 2);
    const f = frame(api, s2, s3, tside, tF + 1.5); kit.at((s2 + s3) / 2);
    const D = 8, h = 4.2, cx = f.mx - f.nx * D / 2, cz = f.mz - f.nz * D / 2;
    const name = names[cafes % names.length];
    kit.box('facade', cx, f.fl, cz, f.yaw, D, h, f.W, [1, 0.98, 0.95], { px: pick(['g_bar', 'g_cafe', 'g_arch']), nx: 'g_cafe', pz: 'w_plain', nz: 'w_plain', py: 'deck' }, [4, h]);
    kit.box('solid', cx, f.fl + h, cz, f.yaw, D + 0.3, 0.9, f.W + 0.3, [0.94, 0.93, 0.9], { px: true, nx: true, pz: true, nz: true });
    kit.panel('signs', f.mx + f.nx * 0.06, f.fl + 3.7, f.mz + f.nz * 0.06, f.nx, f.nz, 4.4, 1.1, boardUV(boardIndex(name)), [0.92, 0.9, 0.86]);
    kit.panel('signs', cx - f.nx * (D / 2 + 0.06), f.fl + 3.7, cz - f.nz * (D / 2 + 0.06), -f.nx, -f.nz, 5.2, 1.3, boardUV(boardIndex(name)), [0.92, 0.9, 0.86]);
    kit.flat('pool', f.mx + f.nx * 2.5, f.fl + 0.03, f.mz + f.nz * 2.5, f.yaw, 4.5, f.W, [0.55, 0.32, 0.16]);
    // sea-side terrace: tables, parasols, loungers and people looking at the sunset
    const tx = f.mx - f.nx * (D + 5), tz = f.mz - f.nz * (D + 5);
    S.terrace(tx, tz, f.fl, f.yaw, f.W, -f.nx, -f.nz, { id: 'santantoni' });
    for (let k = 0; k < Math.floor(f.W / 2.4); k++) {
      const al = (k - Math.floor(f.W / 2.4) / 2) * 2.4, lx = f.mx - f.nx * (D + 9.5) + f.ax * al, lz = f.mz - f.nz * (D + 9.5) + f.az * al;
      kit.geo('solid', T.box, lx, f.fl, lz, f.yaw, 1.9, 0.38, 0.75, [0.88, 0.86, 0.8]);
      if (rnd() < 0.6) S.seated(lx + f.ax * 0.3, lz + f.az * 0.3, f.fl - 0.05, f.yaw + Math.PI);
    }
    for (let b = 0; b <= 20; b++) { const t = b / 20, sx = f.mx - f.nx * (D + 1) + f.ax * (t - 0.5) * f.W, sz = f.mz - f.nz * (D + 1) + f.az * (t - 0.5) * f.W; kit.geo('glow', T.oct, sx, f.fl + 3.4 - Math.sin(t * Math.PI * 2 % Math.PI) * 0.4, sz, 0, 0.08, 0.1, 0.08, C.bulb); }
    if (cafes === 0) api.registerLandmark('Café del Mar sunset terraces', new THREE.Vector3(cx, f.fl + 4, cz));
    cafes++; s2 = s3 + R(4, 10);
  }
  for (let k = 0; k < 90; k++) S.peds.push({ s: R(t0, t1), d: tside * R(HALF_W + 3, tF), v: R(0.7, 1.3) * (rnd() < 0.5 ? -1 : 1), c: pick(C.cloth), h: R(1.6, 1.9) });
  { // Sa Conillera island silhouette offshore
    const p = track.sample(3300).addScaledVector(west, 1900); kit.at(3300);
    kit.geo('solid', T.ico1, p.x, -10, p.z, 0.7, 520, 85, 210, [0.03, 0.035, 0.04]);
    const p2 = track.sample(3100).addScaledVector(west, 1500).addScaledVector(new THREE.Vector3(-west.z, 0, west.x), -500);
    kit.geo('solid', T.ico1, p2.x, -8, p2.z, 0.2, 260, 48, 140, [0.035, 0.04, 0.045]);
    kit.geo('glow', T.sph, p.x + 30, 82, p.z, 0, 1.5, 1.5, 1.5, [1.3, 1.2, 1.0]); // lighthouse
  }

  // ---------------- club strip frontages
  const club = (kind) => { const r = res(kind); return frame(api, r[0], r[1], r[2], r[4]); };
  const logo = (f, name, off, y, size, dir = 1) => kit.panel('signs', f.mx + f.nx * (off + 0.05) * dir, y, f.mz + f.nz * (off + 0.05) * dir, f.nx * dir, f.nz * dir, size, size, clubUV(name), [0.95, 0.95, 0.95]);
  const totem = (key, name, H = 11, size = 7) => { // logo pylon at the forecourt edge, turned toward oncoming traffic
    const r = res(key), s2 = r[0] + 3, side = r[2], hd = track.headingAt(s2), fx = Math.sin(hd), fz = Math.cos(hd);
    const p = track.sample(s2, side * (HALF_W + 4.5)), rt = track.right[track.idx(Math.floor(s2 / track.seg))];
    let nx = -fx * 0.8 - rt.x * side * 0.6, nz = -fz * 0.8 - rt.z * side * 0.6; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
    kit.at(s2); const yaw = Math.atan2(-nz, nx);
    kit.geo('solid', T.box, p.x, p.y + 0.16, p.z, yaw, 0.8, H - size / 2, 0.8, [0.18, 0.18, 0.19]);
    kit.box('solid', p.x - nx * 0.3, p.y + H - size / 2 - 0.4, p.z - nz * 0.3, yaw, 0.5, size + 0.8, size + 0.8, [0.12, 0.12, 0.13]);
    kit.panel('signs', p.x - nx * 0.02, p.y + H, p.z - nz * 0.02, nx, nz, size, size, clubUV(name), [0.95, 0.95, 0.95]);
    kit.panel('signs', p.x - nx * 0.58, p.y + H, p.z - nz * 0.58, -nx, -nz, size, size, clubUV(name), [0.95, 0.95, 0.95]);
    kit.flat('pool', p.x, p.y + 0.2, p.z, yaw, 6, 6, [0.3, 0.25, 0.25]);
  };
  totem('amnesia', 'AMNESIA'); totem('pacha', 'PACHA'); totem('hi', 'HI'); totem('ushuaia', 'USHUAIA');
  const forecourt = (f, key, kind) => {
    const r = res(key);
    for (let s2 = r[0] + 4; s2 < r[1] - 4; s2 += 3.2) {
      kit.at(s2); const p = track.sample(s2, r[2] * (r[4] - 4.5)), h = track.headingAt(s2);
      if (rnd() < 0.7) (kind === 'jeep' && rnd() < 0.5 ? S.V.jeep : S.V.car)(p.x, p.y + 0.16, p.z, h + r[2] * Math.PI / 2, pick(kind === 'jeep' ? C.jeep : C.car), rnd() < 0.35);
    }
    for (let s2 = r[0] + 8; s2 < r[1]; s2 += 14) { const p = track.sample(s2, r[2] * (HALF_W + 2.6)); kit.at(s2); S.palm(p.x, p.y + 0.16, p.z); }
    for (let k = 0; k < 24; k++) S.peds.push({ s: R(r[0], r[1]), d: r[2] * R(HALF_W + 3, HALF_W + 6), v: R(0.6, 1.2) * (rnd() < 0.5 ? -1 : 1), c: pick(C.cloth), h: R(1.6, 1.9) });
    EXCLUDE.push({ x: f.mx - f.nx * 20, z: f.mz - f.nz * 20, r: f.W / 2 });
  };
  { // Amnesia, San Rafael
    const f = club('amnesia'); kit.at(res('amnesia')[0] + 60);
    kit.box('facade', f.mx - f.nx * 22, f.fl, f.mz - f.nz * 22, f.yaw, 44, 15, f.W, [0.95, 0.95, 0.95], { px: 'club_dark', pz: 'club_dark', nz: 'club_dark', nx: 'club_dark', py: 'roof' }, [6, 3.75]);
    if (f.fl > 0.5) kit.box('facade', f.mx - f.nx * 22, 0, f.mz - f.nz * 22, f.yaw, 44, f.fl, f.W, [0.6, 0.6, 0.6], { px: 'stone' });
    kit.geo('gloss', T.pyr, f.mx - f.nx * 22, f.fl + 15, f.mz - f.nz * 22, f.yaw + Math.PI / 4, 18, 9, 18, [0.18, 0.12, 0.22]);
    kit.geo('glow', T.box, f.mx - f.nx * 22, f.fl + 15.1, f.mz - f.nz * 22, f.yaw, 25, 0.2, 25, [0.5, 0.15, 0.45]);
    logo(f, 'AMNESIA', 0, f.fl + 8.5, 12);
    kit.box('solid', f.mx + f.nx * 1.5, f.fl + 3.6, f.mz + f.nz * 1.5, f.yaw, 3, 0.3, 18, [0.1, 0.1, 0.1]);
    kit.geo('glow', T.box, f.mx + f.nx * 3, f.fl + 3.55, f.mz + f.nz * 3, f.yaw, 0.1, 0.1, 18, [1.6, 0.4, 1.0]);
    kit.flat('pool', f.mx + f.nx * 4, f.fl + 0.04, f.mz + f.nz * 4, f.yaw, 9, 30, [0.45, 0.12, 0.35]);
    forecourt(f, 'amnesia', 'car');
    api.registerLandmark('Amnesia', new THREE.Vector3(f.mx, f.fl + 9, f.mz));
  }
  { // Pacha: whitewashed Ibicenco club with the cherries
    const f = club('pacha'); kit.at(res('pacha')[0] + 50);
    kit.box('facade', f.mx - f.nx * 16, f.fl, f.mz - f.nz * 16, f.yaw, 32, 9, f.W, [1, 1, 0.97], { px: 'club_white', pz: 'club_white', nz: 'club_white', nx: 'w_plain', py: 'roof' }, [5, 4.5]);
    kit.box('facade', f.mx - f.nx * 14, f.fl + 9, f.mz - f.nz * 14, f.yaw, 16, 7, f.W * 0.35, [1, 1, 0.97], { px: 'club_white', pz: 'w_plain', nz: 'w_plain', nx: 'w_plain', py: 'roof' }, [5, 3.5]);
    if (f.fl > 0.5) kit.box('facade', f.mx - f.nx * 16, 0, f.mz - f.nz * 16, f.yaw, 32, f.fl, f.W, [0.8, 0.8, 0.8], { px: 'w_plain' });
    logo(f, 'PACHA', 6, f.fl + 12.3, 6.6);
    logo(f, 'PACHA', 0, f.fl + 4.6, 7);
    kit.geo('glow', T.box, f.mx + f.nx * 0.1, f.fl + 8.9, f.mz + f.nz * 0.1, f.yaw, 0.12, 0.14, f.W, [1.4, 0.15, 0.15]);
    kit.flat('pool', f.mx + f.nx * 4, f.fl + 0.04, f.mz + f.nz * 4, f.yaw, 9, 26, [0.5, 0.1, 0.1]);
    forecourt(f, 'pacha', 'jeep');
    api.registerLandmark('Pacha', new THREE.Vector3(f.mx, f.fl + 10, f.mz));
  }
  { // Hï Ibiza
    const f = club('hi'); kit.at(res('hi')[0] + 55);
    kit.box('facade', f.mx - f.nx * 20, 0, f.mz - f.nz * 20, f.yaw, 40, f.fl + 17, f.W, [0.9, 0.9, 0.9], { px: 'club_dark', pz: 'club_dark', nz: 'club_dark', nx: 'club_dark', py: 'roof' }, [6, 4]);
    logo(f, 'HI', 0, f.fl + 9.5, 13);
    for (const y of [2.2, 16.2]) kit.geo('glow', T.box, f.mx + f.nx * 0.1, f.fl + y, f.mz + f.nz * 0.1, f.yaw, 0.1, 0.12, f.W, [1.5, 1.5, 1.5]);
    kit.flat('pool', f.mx + f.nx * 4, f.fl + 0.04, f.mz + f.nz * 4, f.yaw, 8, 30, [0.32, 0.32, 0.36]);
    forecourt(f, 'hi', 'car');
    api.registerLandmark('Hi Ibiza', new THREE.Vector3(f.mx, f.fl + 9, f.mz));
  }
  { // Ushuaïa beach hotel + open-air stage rig
    const f = club('ushuaia'); kit.at(res('ushuaia')[0] + 85);
    const D = 18, floors = 7;
    kit.box('facade', f.mx - f.nx * D / 2, 0, f.mz - f.nz * D / 2, f.yaw, D, f.fl + 4, f.W, [1, 1, 1], { px: 'g_lobby', pz: 'w_plain', nz: 'w_plain', nx: 'w_plain' }, [4, 4]);
    kit.box('facade', f.mx - f.nx * D / 2, f.fl + 4, f.mz - f.nz * D / 2, f.yaw, D, floors * 3.2, f.W, [1, 1, 1], { px: 'h_hotel_lit', pz: 'h_hotel_lit', nz: 'h_hotel_lit', nx: 'h_hotel_dark', py: 'roof' });
    for (let k = 1; k <= floors; k++) kit.box('solid', f.mx + f.nx * 0.5, f.fl + 4 + k * 3.2 - 3.2, f.mz + f.nz * 0.5, f.yaw, 1.0, 0.2, f.W, [0.96, 0.96, 0.95]);
    const top = f.fl + 4 + floors * 3.2;
    logo(f, 'USHUAIA', 0.2, top - 4, 7.5);
    const sx = f.mx - f.nx * (D + 24), sz = f.mz - f.nz * (D + 24);
    for (const al of [-14, 14]) for (const bk of [-6, 6]) kit.geo('solid', T.box, sx + f.ax * al - f.nx * bk, 0, sz + f.az * al - f.nz * bk, f.yaw, 0.6, 24, 0.6, [0.2, 0.2, 0.22]);
    kit.box('solid', sx, 24, sz, f.yaw, 13, 0.8, 29, [0.2, 0.2, 0.22], { px: true, nx: true, pz: true, nz: true, py: true });
    const beam = [[1.6, 0.3, 1.2], [0.3, 0.9, 1.7], [1.7, 1.1, 0.3]];
    for (let k = 0; k < 10; k++) kit.geo('glow', T.box, sx + f.ax * (k - 4.5) * 2.8 + f.nx * 6.6, 23.6, sz + f.az * (k - 4.5) * 2.8 + f.nz * 6.6, f.yaw, 0.6, 0.5, 0.6, beam[k % 3]);
    forecourt(f, 'ushuaia', 'jeep');
    api.registerLandmark('Ushuaia', new THREE.Vector3(f.mx, top, f.mz));
  }
  // airport-road style billboards over the low club-strip frontage (local brands + club nights)
  [[3530, 1], [3745, -1], [3990, 1], [4045, -1], [3640, -1], [4480, 1]].forEach(([s2, side], i) => {
    kit.at(s2); const h = track.headingAt(s2), fwd = new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
    const p = track.sample(s2, side * 30), right = track.right[track.idx(Math.floor(s2 / track.seg))];
    const n = right.clone().multiplyScalar(-side * 0.85).addScaledVector(fwd, -0.53).normalize();
    const y = 23, yaw = Math.atan2(-n.z, n.x);
    for (const off of [-4.5, 4.5]) kit.geo('solid', T.box, p.x + n.z * off, 0, p.z - n.x * off, yaw, 0.5, y, 0.5, [0.22, 0.23, 0.24]);
    kit.box('solid', p.x - n.x * 0.35, y - 0.4, p.z - n.z * 0.35, yaw, 0.5, 8.8, 16.6, [0.2, 0.21, 0.22]);
    for (const off of [-5, 0, 5]) kit.geo('glow', T.box, p.x + n.x * 1.0 + n.z * off, y + 8.6, p.z + n.z * 1.0 - n.x * off, yaw, 0.6, 0.15, 0.7, [1.1, 0.85, 0.55]);
    api.adSigns.quad(new THREE.Vector3(p.x - n.x * 0.05, y + 4, p.z - n.z * 0.05).addScaledVector(n, 0.2), new THREE.Vector3(n.z, 0, -n.x), new THREE.Vector3(0, 1, 0), 16, 8, api.adUV('wide', api.adCell('wide', i * 2 + 1)));
  });

  // ---------------- Santa Gertrudis: pine-covered hills with dry-stone terraces behind the village
  for (let s2 = 2080; s2 < 2760; s2 += 70) for (const side of [-1, 1]) {
    const dd = R(105, 150), c = track.sample(s2, side * dd); if (kit.trackDist(c.x, c.z) < 80) continue;
    kit.at(s2); const rx = R(55, 80), ry = R(22, 42), rz = R(45, 70);
    kit.geo('solid', T.ico1, c.x, -2, c.z, rnd() * 6, rx, ry, rz, [0.07, 0.085, 0.05]);
    for (let k = 0; k < 28; k++) {
      const u = R(-0.85, 0.85), v = R(-0.85, 0.85); if (u * u + v * v > 0.7) continue;
      const px = c.x + u * rx * 0.9, pz = c.z + v * rz * 0.9, py = -2 + ry * Math.sqrt(Math.max(0, 1 - u * u - v * v)) * 0.92;
      if (kit.trackDist(px, pz) < 40) continue;
      S.pine(px, py - 1, pz, R(1.0, 1.6));
    }
    for (let k = 0; k < 3; k++) { const v = -0.6 + k * 0.35, px = c.x, pz = c.z + v * rz; kit.box('facade', px, -2 + ry * Math.sqrt(1 - v * v) * 0.6, pz, rnd() * 6, 1, 1.4, rx * 1.2, [0.8, 0.76, 0.7], { px: 'rubble', nx: 'rubble', py: 'rubble' }, [2, 1.4], null, false); }
  }
  for (let s2 = 2070; s2 < 2760; s2 += 9) for (const side of [-1, 1]) { // roadside pines between the houses' back yards
    if (rnd() < 0.5) continue; const p = track.sample(s2, side * R(46, 70)); if (kit.trackDist(p.x, p.z) < 42) continue; kit.at(s2); S.pine(p.x, 0, p.z, R(1.1, 1.7));
  }
  api.registerLandmark('Marina Botafoch superyachts', track.sample(600, -40).setY(6));
  return { yachts, waterMaterial: water, daltVila: dv, west, centre };
}
