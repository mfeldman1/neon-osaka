import { makeKit } from './kit.js';
import { buildCoast } from './sea.js';

export function buildLandmarks(api) {
  api.track.uniforms.uBoostColor.value.set(api.theme.ui.accent);
  for (const pad of api.track.uniforms.uPads.value.slice(api.track.pads.length)) pad.y = 10000;
  const k = makeKit(api);
  buildAzrieli(k);
  buildJaffa(k);
  buildCoast(k);
  k.flush();
}

function buildAzrieli(k) {
  const { THREE, box, blob, put, materials: m } = k;
  let center = null;
  for (const s of [750, 850, 950]) {
    const p = k.track.sample(s, -190);
    if (k.clearOfTrack(p.x, p.z, 134)) { center = { x: p.x, z: p.z, rot: 0 }; break; }
  }
  if (!center) return;
  const texture = k.makeCanvasTexture(256, 512, ctx => {
    ctx.fillStyle = '#789cad'; ctx.fillRect(0, 0, 256, 512);
    for (let y = 0; y < 512; y += 32) for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = y % 96 === 0 || k.rng() < 0.3 ? '#eed3a0' : '#90b4c7'; ctx.fillRect(x + 3, y + 3, 26, 23);
      ctx.fillStyle = '#91a3a6'; ctx.fillRect(x, y, 1, 32); ctx.fillRect(x, y + 29, 32, 3);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(3, 3);
  const glass = k.fogMaterial(new THREE.MeshStandardMaterial({ map: texture, color: 0xd4e9f5, emissiveMap: texture, emissive: 0xc9deed, emissiveIntensity: 0.42, metalness: 0.15, roughness: 0.45 }));
  const round = new THREE.CylinderGeometry(1, 1, 1, 24);
  const triangle = new THREE.CylinderGeometry(1, 1, 1, 3);
  put('azrieli-podium', box, m.white, center, [0, 5.5, 0], [176, 11, 200]);
  for (const side of [-1, 1]) {
    put('mall-lit-front', box, m.warm, center, [0, 5.2, side * 100.1], [170, 6.5, 0.15]);
    put('mall-lit-sides', box, m.warm, center, [side * 88.1, 5.2, 0], [0.15, 6.5, 194]);
    for (let p = -82; p <= 82; p += 6) {
      put('mall-columns', box, m.white, center, [p, 5, side * 100.3], [0.6, 9, 0.6]);
    }
    for (let p = -92; p <= 92; p += 6) put('mall-columns', box, m.white, center, [side * 88.3, 5, p], [0.6, 9, 0.6]);
  }
  for (const spec of [
    { name: 'Azrieli Round Tower', geo: round, x: -25, z: -72, h: 215, size: [25, 25] },
    { name: 'Azrieli Triangular Tower', geo: triangle, x: -55, z: 0, h: 185.9, size: [29, 29] },
    { name: 'Azrieli Square Tower', geo: box, x: -25, z: 72, h: 169.4, size: [45, 45] },
  ]) {
    const [w, d] = spec.size;
    put(`azrieli-${spec.name}`, spec.geo, glass, center, [spec.x, (spec.h + 11) / 2, spec.z], [w, spec.h - 11, d]);
    for (let y = 13; y < spec.h; y += 3.5) put(`azrieli-bands-${spec.name}`, spec.geo, m.white, center, [spec.x, y, spec.z], [w * 1.025, 0.5, d * 1.025]);
    put(`azrieli-flat-roof-${spec.name}`, spec.geo, m.white, center, [spec.x, spec.h + 0.2, spec.z], [w * 1.02, 0.4, d * 1.02]);
    put('azrieli-red-beacons', blob, m.red, center, [spec.x, spec.h + 1, spec.z], [0.55, 0.55, 0.55]);
    k.registerLandmark(spec.name, new THREE.Vector3(center.x + spec.x, spec.h * 0.65, center.z + spec.z));
  }
  k.registerLandmark('Azrieli Center', new THREE.Vector3(center.x, 110, center.z));
}

function archGeometry(THREE) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.5, 0); shape.lineTo(0.5, 0); shape.lineTo(0.5, 0.65);
  shape.absarc(0, 0.65, 0.5, 0, Math.PI, false); shape.lineTo(-0.5, 0);
  return new THREE.ShapeGeometry(shape, 6);
}

function buildJaffa(k) {
  const { THREE, box, cylinder, put: rawPut, materials: m, anchor, rand } = k;
  function put(name, geo, material, b, position, scale, extra) {
    const factor = b === tower || name === 'clock-arched-windows' ? 1.15 : 1;
    rawPut(name, geo, material, b, position.map(v => v * factor), scale.map(v => v * factor), extra);
  }
  const stone = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0xc3aa7a, roughness: 0.98 }));
  const trim = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0xe5cf9d, roughness: 0.93 }));
  const arch = archGeometry(THREE);
  const dome = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const archLit = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0xffd69a, emissive: 0xf6ad55, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  const archDark = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0x3c3528, side: THREE.DoubleSide }));
  const tower = anchor(4065, 48);
  if (k.clearOfTrack(tower.x, tower.z, 11)) {
    put('jaffa-clock-plinth', box, trim, tower, [0, 0.6, 0], [13, 1.2, 13]);
    for (const [y, h, w] of [[5, 9, 7], [12.6, 6.2, 6.1], [19, 6.6, 5.5], [23.4, 2.2, 4.5]]) {
      put('jaffa-clock-tiers', box, stone, tower, [0, y, 0], [w, h, w]);
      put('jaffa-clock-cornices', box, trim, tower, [0, y + h / 2, 0], [w + 0.65, 0.42, w + 0.65]);
    }
    put('jaffa-clock-crown', cylinder, trim, tower, [0, 25.3, 0], [2.6, 1.8, 2.6]);
    put('jaffa-flagpole', cylinder, m.metal, tower, [0, 28, 0], [0.08, 4, 0.08]);
    put('jaffa-flag', box, m.white, tower, [0.8, 29, 0], [1.6, 0.85, 0.04]);
    const texture = k.makeCanvasTexture(256, 256, ctx => {
      ctx.clearRect(0, 0, 256, 256); ctx.fillStyle = '#e9dbaf';
      ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
      ctx.translate(128, 128); ctx.strokeStyle = '#53462e'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, 0, 119, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#302c22'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 25px sans-serif';
      for (let n = 1; n <= 12; n++) {
        const a = n * Math.PI / 6; ctx.fillText(String(n), Math.sin(a) * 92, -Math.cos(a) * 92);
      }
      ctx.strokeStyle = '#302c22'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-42, -30); ctx.moveTo(0, 0); ctx.lineTo(34, -67); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    });
    const clockMaterial = k.fogMaterial(new THREE.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: 0xffda96, emissiveIntensity: 0.35, roughness: 0.8, transparent: true, alphaTest: 0.1 }));
    const face = new THREE.PlaneGeometry(3.8525, 3.8525);
    for (let side = 0; side < 4; side++) {
      const angle = tower.rot + side * Math.PI / 2;
      const dx = Math.sin(angle), dz = Math.cos(angle);
      const mesh = new THREE.Mesh(face, clockMaterial); mesh.position.set(tower.x + dx * 3.2315, 22.77, tower.z + dz * 3.2315); mesh.rotation.y = angle;
      mesh.name = 'telaviv-jaffa-clock-face'; k.scene.add(mesh);
      for (const [y, width, height, offset] of [[2, 1.7, 3.2, 3.54], [10.2, 1.2, 2.4, 3.08], [22.8, 0.9, 1.3, 2.29]]) {
        put('clock-arched-windows', arch, archDark, { ...tower, rot: angle }, [0, y, offset], [width, height, 1]);
      }
    }
    k.registerLandmark('Jaffa Clock Tower', new THREE.Vector3(tower.x, 22.77, tower.z));
  }
  for (let s = 4086; s < 4140; s += 24) for (const d of [34, 60, 86]) {
    const b = anchor(s, d), w = rand(12, 17), depth = rand(10, 14), h = rand(7, 10.5);
    const r = Math.hypot(w, depth) / 2 + 1;
    if (!k.clearOfTrack(b.x, b.z, r) || Math.hypot(b.x - tower.x, b.z - tower.z) < r + 11) continue;
    put('jaffa-stone-houses', box, stone, b, [0, h / 2, 0], [depth, h, w]);
    put('jaffa-house-cornices', box, trim, b, [0, h + 0.15, 0], [depth + 0.4, 0.3, w + 0.4]);
    for (let y = 2; y < h - 1; y += 3.4) for (let side = 0; side < 4; side++) {
      const across = side % 2 ? w : depth, offset = (side % 2 ? depth : w) / 2;
      for (let x = -across * 0.3; x <= across * 0.3; x += 4) {
        put('jaffa-arched-glow', arch, archLit, { ...b, rot: b.rot + side * Math.PI / 2 }, [x, y, offset + 0.07], [1.3, 1.75, 1]);
      }
    }
    for (let y = 2; y < h; y += 2) {
      for (const side of [-1, 1]) {
        put('jaffa-stone-courses', box, trim, b, [side * (depth / 2 + 0.025), y, 0], [0.05, 0.055, w]);
        put('jaffa-stone-courses', box, trim, b, [0, y, side * (w / 2 + 0.025)], [depth, 0.055, 0.05]);
      }
    }
    if (k.rng() < 0.55 || d === 34) {
      put('jaffa-domes', dome, trim, b, [0, h, 0], [w * 0.27, w * 0.24, w * 0.27]);
    }
  }
  const sabil = anchor(4030, 31);
  if (k.clearOfTrack(sabil.x, sabil.z, 5)) {
    put('sabil-limestone', box, stone, sabil, [0, 2.3, 0], [3, 4.6, 7]);
    put('sabil-cornice', box, trim, sabil, [0, 4.7, 0], [3.6, 0.35, 7.6]);
    for (const z of [-2, 0, 2]) {
      put('sabil-arches', arch, archDark, { ...sabil, rot: sabil.rot + Math.PI / 2 }, [-z, 1.3, 1.54], [1.3, 2.1, 1]);
      put('sabil-basins', box, trim, sabil, [2, 0.8, z], [1.3, 0.5, 1.6]);
    }
  }
  const plaza = anchor(4060, 50);
  if (k.clearOfTrack(plaza.x, plaza.z, Math.hypot(40, 28) / 2)) put('jaffa-clock-plaza', box, trim, plaza, [0, 0.12, 0], [40, 0.24, 28]);
  const lighthouse = anchor(4300, 62);
  if (k.clearOfTrack(lighthouse.x, lighthouse.z, 6)) {
    put('jaffa-lighthouse', cylinder, m.white, lighthouse, [0, 7.5, 0], [2.5, 15, 2.5]);
    for (const y of [5, 10]) put('lighthouse-red-bands', cylinder, m.red, lighthouse, [0, y, 0], [2.55, 1.5, 2.55]);
    put('lighthouse-lantern', cylinder, m.warm, lighthouse, [0, 15.4, 0], [1.9, 2.2, 1.9]);
    put('lighthouse-roof', cylinder, trim, lighthouse, [0, 16.7, 0], [2.7, 0.35, 2.7]);
    k.registerLandmark('Jaffa Port Lighthouse', new THREE.Vector3(lighthouse.x, 12, lighthouse.z));
  }
}
