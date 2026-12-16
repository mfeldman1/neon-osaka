import { theme as base } from './boston.js';
import musicModule from '../music/barcelona.js';
import { horzUV } from '../signs.js';
import { eixampleBuildings } from '../buildings/styles/barcelona.js';

export { musicModule };
export const theme = {
  ...base, id: 'barcelona', label: 'BARCELONA', kanji: 'バルセロナ',
  subtitle: 'EIXAMPLE · LA RAMBLA · LA MAR', music: 'barcelona', landmarks: 'barcelona', landmarkConfig: {},
  fog: { color: 0x29323e, density: 0.00065 },
  light: { ...base.light, hemiI: 0.9, moonI: 1.1, exposure: 1.12 },
  buildings: { ...base.buildings, style: 'eixample' },
  signs: { style: 'backlit', density: 0.17, words: ['FARMÀCIA', 'FORN DE PA', 'BODEGA', 'TAPES', 'XOCOLATERIA', 'LLIBRERIA', 'BARCELONA', 'MERCAT', 'CAFÈ', 'PASSEIG DE GRÀCIA', 'LA RAMBLA', 'BARCELONETA'] },
  ads: { region: 'barcelona', density: 0, intensity: 0.65, featuredStart: false },
  ui: { accent: '#e6b56b', secondary: '#8db7bc', highlight: '#f2dfaf', deep: '#182b36' },
};
const brands = ['Estrella Damm', 'Moritz', 'Freixenet', 'Codorníu', 'MANGO', 'Desigual', 'Chupa Chups', 'Cola Cao', 'Cacaolat', 'FC BARCELONA', 'SEAT', 'El Corte Inglés'];
export const ads = brands.map((brand, i) => ({ brand, product: ['MEDITERRÀNIAMENT', 'FET A BARCELONA', 'DES DE SEMPRE'][i % 3], line: 'Barcelona · La nostra ciutat', url: 'Barcelona', kind: i === 10 ? 'car' : 'package', bg: ['#a52622', '#ecd9a4', '#182c38', '#e5d7be'][i % 4], accent: '#d2aa53', ink: i % 4 === 1 || i % 4 === 3 ? '#24282a' : '#fff1d0' }));

const state = new WeakMap();
function kit(api) {
  if (state.has(api.scene)) return state.get(api.scene);
  const T = api.THREE, batches = new Map(), detailMeshes = [], signMeshes = [], eye = new T.Vector3();
  const previousRender = api.scene.onBeforeRender;
  api.scene.onBeforeRender = function (renderer, scene, camera, ...rest) {
    previousRender.call(this, renderer, scene, camera, ...rest);
    camera.getWorldPosition(eye);
    const mirror = camera.parent !== null;
    for (const mesh of signMeshes) mesh.visible = !mirror;
    for (const mesh of detailMeshes) {
      const sphere = mesh.boundingSphere;
      const distance = mirror ? (mesh.userData.viewDistance > 1000 ? 650 : 35) : mesh.userData.viewDistance;
      const limit = distance + sphere.radius;
      mesh.visible = eye.distanceToSquared(sphere.center) < limit * limit;
    }
  };
  const footprint = new T.Shape();
  [[-.5, -.36], [-.33, -.5], [.33, -.5], [.5, -.36], [.5, .36], [.33, .5], [-.33, .5], [-.5, .36]].forEach(([x, y], i) => i ? footprint.lineTo(x, y) : footprint.moveTo(x, y));
  footprint.closePath();
  const block = new T.ExtrudeGeometry(footprint, { depth: 1, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, .5, 0);
  const mask = new T.Shape();
  mask.moveTo(-1.2, .55); mask.bezierCurveTo(-.8, .8, -.7, .5, 0, .4); mask.bezierCurveTo(.7, .5, .8, .8, 1.2, .55);
  mask.quadraticCurveTo(1.4, -.1, .7, -.4); mask.quadraticCurveTo(0, -.8, -.7, -.4); mask.quadraticCurveTo(-1.4, -.1, -1.2, .55);
  for (const x of [-.55, .55]) { const hole = new T.Path(); hole.absellipse(x, .02, .34, .24, 0, Math.PI * 2, true); mask.holes.push(hole); }
  const leaves = [];
  const triangle = (...points) => points.forEach(p => leaves.push(...p));
  for (let j = 1; j < 12; j++) {
    const t = j / 12, z = t * 5.8, y = Math.sin(t * Math.PI) * 1.5 - t * 1.4, width = Math.sin(t * Math.PI) * 1.05;
    triangle([-.035, y, z], [.035, y, z], [0, y + .1, z + .55]);
    for (const side of [-1, 1]) triangle([0, y, z], [side * width, y - .28, z + .5], [0, y - .08, z + .3]);
  }
  const frond = new T.BufferGeometry(); frond.setAttribute('position', new T.Float32BufferAttribute(leaves, 3)); frond.computeVertexNormals();
  const waveVertices = [], waveIndices = [];
  for (let i = 0; i <= 36; i++) { const z = i - 18, x = Math.sin(z * .37) * 1.15; waveVertices.push(x, -.5, z, x, .5, z); if (i) { const n = i * 2; waveIndices.push(n - 2, n, n - 1, n, n + 1, n - 1); } }
  const wave = new T.BufferGeometry(); wave.setAttribute('position', new T.Float32BufferAttribute(waveVertices, 3)); wave.setIndex(waveIndices); wave.computeVertexNormals();
  const iron = api.makeCanvasTexture(128, 64, c => {
    c.clearRect(0, 0, 128, 64); c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.strokeRect(1, 2, 126, 60);
    for (let x = 8; x < 128; x += 16) { c.beginPath(); c.moveTo(x, 2); c.lineTo(x, 64); c.stroke(); c.beginPath(); c.ellipse(x + 8, 31, 7, 14, 0, 0, Math.PI * 2); c.stroke(); }
  });
  const arch = new T.Shape(); arch.moveTo(-1, -1.5); arch.lineTo(1, -1.5); arch.lineTo(1, .4); arch.quadraticCurveTo(1, 1.6, 0, 1.6); arch.quadraticCurveTo(-1, 1.6, -1, .4); arch.closePath();
  const geometries = { block, frond, wave, waveFront: wave.clone().rotateY(Math.PI / 2), archFront: new T.ShapeGeometry(arch, 8), arch: new T.ShapeGeometry(arch, 8).rotateY(Math.PI / 2), mask: new T.ShapeGeometry(mask, 8).rotateY(Math.PI / 2), ironFront: new T.PlaneGeometry(1, 1), iron: new T.PlaneGeometry(1, 1).rotateY(Math.PI / 2), box: new T.BoxGeometry(1, 1, 1), ball: new T.SphereGeometry(1, 8, 6), pole: new T.CylinderGeometry(1, 1, 1, 6), cone: new T.ConeGeometry(1, 1, 8) };
  function put(shape, color, s, offset, x, y, z, sx, sy, sz, tilt = 0, yaw = 0) {
    const p = api.track.sample(s, -offset), rot = api.track.headingAt(s) + yaw;
    const far = shape === 'block' || sx > 12 || sy > 15 || sz > 12 || Math.abs(z) > 100;
    const glow = ['#e6c58b', '#f1dbac'].includes(color);
    const key = shape + far + glow + Math.floor(s / 120);
    if (!batches.has(key)) batches.set(key, { shape, far, glow, entries: [] });
    batches.get(key).entries.push({ x: p.x, z: p.z, rot, position: [x, p.y + y, z], scale: [sx, sy, sz], tilt, color: new T.Color(color) });
  }
  function flush() {
    for (const [key, b] of batches) {
      const mat = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.08, side: T.DoubleSide, map: { iron, ironFront: iron }[b.shape] || null, alphaTest: b.shape.startsWith('iron') ? .5 : 0, emissive: b.glow ? '#bc9a63' : 0, emissiveIntensity: 0.45 }));
      const mesh = api.addOrientedInstances(geometries[b.shape], mat, b.entries, 'Barcelona ' + key);
      mesh.frustumCulled = true;
      mesh.computeBoundingSphere();
      mesh.userData.viewDistance = b.far ? 1400 : 220;
      detailMeshes.push(mesh);
    }
    batches.clear();
  }
  function sign(text, s, offset, y, w, h, bg = '#243e38', ink = '#f7e8c8', front = false, z = 0) {
    const brand = brands.indexOf(text);
    if (brand >= 0) { bg = ads[brand].bg; ink = ads[brand].ink; }
    const tex = api.makeCanvasTexture(512, 128, c => { c.fillStyle = bg; c.fillRect(0, 0, 512, 128); c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(8, 8, 496, 112); c.fillStyle = ink; c.font = 'bold 42px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 66, 475); });
    const mat = api.fogMaterial(new T.MeshBasicMaterial({ map: tex }));
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat), p = api.track.sample(s, -offset);
    const heading = api.track.headingAt(s);
    mesh.position.copy(p); mesh.position.y += y; mesh.position.x += Math.sin(heading) * z; mesh.position.z += Math.cos(heading) * z;
    mesh.rotation.y = heading + (front ? Math.PI : offset > 0 ? -Math.PI / 2 : Math.PI / 2);
    api.scene.add(mesh); signMeshes.push(mesh);
  }
  function mark(name, s, d, y, z = 0) { const p = api.track.sample(s, -d), h = api.track.headingAt(s); p.y += y; p.x += Math.sin(h) * z; p.z += Math.cos(h) * z; api.registerLandmark(name, p); }
  function palm(s, offset) {
    put('pole', '#897552', s, offset, 0, 6.3, 0, .22, 12.6, .22);
    for (let a = 0; a < 9; a++) put('frond', a % 2 ? '#6c8050' : '#4c6a42', s, offset, 0, 12.6, 0, 1, 1, 1, 0, a * Math.PI * 2 / 9);
    put('ball', '#778052', s, offset, 0, 12.6, 0, .5, .7, .5);
  }
  const result = { T, put, flush, sign, mark, palm }; state.set(api.scene, result); return result;
}

export function buildBuildings(api) {
  for (const object of api.scene.children) {
    if (object.geometry?.type === 'CylinderGeometry' && object.geometry.parameters.radiusTop > 2000) object.visible = false;
  }
  const k = kit(api), { put, sign } = k;
  const facades = eixampleBuildings(api);
  const sites = [];
  for (let s = 0; s < 400; s += 24) sites.push(s);
  for (let block = 400; block < api.track.length; block += 113) {
    for (const slot of [12, 36, 60, 84]) if (block + slot < api.track.length) sites.push(block + slot);
    for (const side of [-1, 1]) {
      const s = block + 104;
      if (s > 2450 && s < 3100 && side === -1) continue;
      put('box', '#42494b', s, side * 50, 0, -.04, 0, 69, .08, 15);
      put('box', '#b9ae97', s, side * 53, 0, .08, -9, 75, .18, 3);
      put('box', '#b9ae97', s, side * 53, 0, .08, 9, 75, .18, 3);
    }
  }
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    for (const side of [-1, 1]) {
      if (s > 201 && s < 237 && side === 1) continue;
      if (s > 255 && s < 310 && side === -1) continue;
      if (s >= 1850 && s <= 1918 && side === 1) continue;
      const waterfront = s > 2450 && s < 3100;
      if (waterfront && side === -1) continue;
      const rambla = s > 1700 && s < 2350;
      const h = waterfront ? 15 : rambla ? 18 + (i % 3) * 2 : 23 + (i % 4) * 2.1, off = side * 32;
      const p = api.track.sample(s, -off);
      if (!api.clearOfTrack(p.x, p.z, 5)) continue;
      const stone = (rambla ? ['#d5b487', '#d9c7a1', '#bd9570', '#e2cba2'] : ['#e1cfaa', '#d4b780', '#cbb99d', '#e7dcc1', '#cfae83', '#d7c6a7'])[i % (rambla ? 4 : 6)];
      const corner = s >= 400 && (i - 17) % 4 !== 1 && (i - 17) % 4 !== 2;
      facades.add({ x: p.x, y: p.y, z: p.z, rot: api.track.headingAt(s), h, s, side, stone, corner, i });
      api.addBuilding({ x: p.x, z: p.z, w: 17, d: 21, h, rot: api.track.headingAt(s) });
      const shop = api.track.sample(s + 6, -side * 22.9), heading = api.track.headingAt(s);
      shop.y += 3.9;
      api.signs.quad(shop, new api.THREE.Vector3(Math.sin(heading) * side, 0, Math.cos(heading) * side), new api.THREE.Vector3(0, 1, 0), 5, 0.85, horzUV(i % 9));
      if (i % 4 === 0) sign(brands[(i / 4) % brands.length | 0], s, side * 22.5, 4.5, 9, 1.5);
    }
  }
  facades.finish();
}

export function buildLandmarks(api) {
  const { put, sign, mark, T } = kit(api);
  // Passeig de Gràcia: the two Gaudí houses face directly onto the racing street.
  const s = 220;
  put('box', '#81b6b2', s, 32, 0, 14, 0, 18, 28, 29);
  const mosaic = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#67aaa0'; c.fillRect(0, 0, 512, 512);
    const colors = ['#a9c9aa', '#398e9b', '#ddbd6d', '#677fae', '#b6d6bb', '#76bda3', '#b896ab'];
    for (let y = 0; y < 512; y += 8) for (let x = 0; x < 512; x += 7) {
      c.fillStyle = colors[(x * 3 + y * 7 + Math.floor(Math.sin(x * 0.06 + y * 0.03) * 5) + 50) % colors.length];
      c.fillRect(x + (y % 16 ? 2 : 0), y, 6, 7);
    }
  });
  const mosaicWall = new api.THREE.Mesh(new api.THREE.PlaneGeometry(29, 28), api.fogMaterial(new api.THREE.MeshStandardMaterial({ map: mosaic, roughness: 0.7 })));
  mosaicWall.position.copy(api.track.sample(s, -22.85)); mosaicWall.position.y += 14;
  mosaicWall.rotation.y = api.track.headingAt(s) - Math.PI / 2; api.scene.add(mosaicWall);
  for (let y = 13; y < 27; y += 4) for (let z = -10; z <= 10; z += 5) {
    put('ball', '#e9dabb', s, 32, -9.2, y, z, .3, 1.7, 1.5);
    put('ball', '#31575a', s, 32, -9.55, y, z, .15, 1.4, 1.15);
    put('mask', '#f0e3c9', s, 32, -10.5, y - .7, z, 1, 1, 1);
  }
  for (const y of [3.5, 8]) for (let z = -10; z <= 10; z += 5) {
    put('ball', '#eee0bd', s, 32, -9.4, y, z, .5, 2.6, 2.4);
    put('ball', '#456c6b', s, 32, -9.95, y, z, .15, 2.1, 1.8);
    put('pole', '#efe2c5', s, 32, -10.1, y, z + 2.3, .17, 4.2, .17);
    for (const dy of [-2, 2]) put('ball', '#efe2c5', s, 32, -10.1, y + dy, z + 2.3, .34, .4, .34);
  }
  for (let z = -14, row = 0; z <= 14; z += 1.5, row++) for (let x = -8, col = 0; x <= 8; x += 2.5, col++) {
    const roof = 28 + Math.sin((z + 14) / 28 * Math.PI) * 6 + Math.sin((x + 8) / 16 * Math.PI) * 1.8;
    put('ball', ['#518e84', '#5f91ab', '#be8d9d', '#7ca99a'][(row + col) % 4], s, 32, x, roof, z, 1.5, .75, 1.1);
  }
  put('pole', '#eadaba', s, 32, -4, 34, -12, 1, 9, 1);
  put('box', '#f0e0bf', s, 32, -4, 38, -12, .7, .7, 4);
  put('box', '#f0e0bf', s, 32, -4, 38, -12, 4, .7, .7);
  sign('CASA BATLLÓ', s, 20.8, 3.4, 13, 1.5); mark('Casa Batlló · Passeig de Gràcia', s, 32, 19);
  const m = 290;
  const mila = (shape, color, x, y, z, sx, sy, sz) => put(shape, color, m, -30, x, y, z, sx, sy, sz, 0, Math.PI);
  mila('block', '#d7c8a9', 1, 13, 0, 19, 26, 36);
  for (let y = 3; y < 28; y += 4) {
    mila('wave', '#eadcbf', -10, y, 0, 1, 1.3, 1);
    mila('waveFront', '#eadcbf', 1, y, 18.1, .5, 1.3, 1);
    for (const x of [-6, -2, 2, 6]) {
      const z = 18.3 - Math.sin((x - 1) * .74) * 1.15;
      mila('ball', '#3a4038', x, y + 1.9, z, 1.05, 1.4, .15);
      mila('ironFront', '#323b32', x, y + 1, z + .5, 2.8, .95, 1);
    }
    for (let z = -15; z <= 15; z += 5) {
      const wave = Math.sin(z * .37) * 1.15;
      mila('ball', '#3a4038', -10.25 + wave, y + 1.9, z, .15, 1.45, 1.15);
      mila('iron', '#323b32', -10.7 + wave, y + 1, z, 1, .95, 2.9);
    }
  }
  for (let z = -12; z <= 12; z += 4) {
    const y = 29 + (z % 3) * .4;
    mila('pole', '#c9b696', -4, y, z, .9, 6, .9);
    mila('cone', '#ded0af', -4, y + 3.6, z, 1.7, 3.1, 1.7);
    for (const dz of [-.5, .5]) mila('ball', '#3c4035', -5.1, y + 2.7, z + dz, .12, .3, .25);
  }
  put('box', '#42494b', 261, -47, 0, -.04, 0, 62, .08, 14);
  sign('LA PEDRERA · CASA MILÀ', m, -18.8, 3.2, 23, 1.5); mark('Casa Milà · La Pedrera', m, -30, 20);
  sign('LA PEDRERA', m, -30, 3.5, 14, 1.5, '#bfae8b', '#3c4439', true, -18.5);
  // Sagrada Família: clustered tapering bell towers and the central cross.
  const f = 700;
  const basilica = (shape, color, x, y, z, sx, sy, sz) => put(shape, color, f, 0, x, y, z + 450, sx, sy, sz);
  basilica('box', '#bba78a', 0, 18, 0, 58, 36, 74);
  for (const x of [-22, -9, 9, 22]) for (const z of [-27, 27]) {
    const h = Math.abs(x) < 10 ? 105 : 90;
    for (let j = 0; j < 6; j++) { const y = 32 + j * (h - 30) / 6; basilica('cone', '#c4ad87', x, y + 9, z, 5.8 - j * 0.65, 24, 5.8 - j * 0.65); for (let a = -1; a <= 1; a += 2) basilica('box', '#4c4a3e', x - 4 + j * 0.4, y + 8, z + a * 1.4, 0.25, 7, 0.65); }
    basilica('ball', '#d8b960', x, h + 10, z, 2.3, 4.5, 2.3);
  }
  basilica('cone', '#d1bc98', 0, 96, 0, 15, 118, 15);
  basilica('pole', '#e0d5ad', 0, 161, 0, 1.2, 17, 1.2); basilica('box', '#e0d5ad', 0, 165, 0, 1.3, 1.4, 11);
  for (const z of [-43, 45]) { basilica('box', '#a58e55', 30, 62, z, 1.2, 124, 1.2); basilica('box', '#ba9e58', 12, 120, z, 65, 0.8, 0.8); basilica('box', '#766b4c', -15, 111, z, 0.2, 19, 0.2); }
  sign('SAGRADA FAMÍLIA', f, 24, 5, 20, 2); mark('Sagrada Família', f, 0, 85, 450);
  const r = 1884;
  const liceu = (shape, color, x, y, z, sx, sy, sz) => put(shape, color, r, 31.5, x, y, z, sx, sy, sz);
  liceu('box', '#bfae91', 0, 13, 0, 24, 26, 49);
  for (let z = -20; z <= 20; z += 5) { liceu('box', '#d7c8aa', -13, 13, z, 1.3, 23, .9); for (let y = 5; y <= 20; y += 7) liceu('arch', '#3c4641', -12.3, y, z + 2, 1, 1.4, 1.4); }
  liceu('box', '#d6c5a4', -13, 25, 0, 1.3, 2, 51);
  for (const x of [-8, -4, 0, 4, 8]) {
    liceu('box', '#d7c8aa', x - 1.7, 13, -24.8, .6, 23, .5);
    for (const y of [5, 12, 19]) liceu('archFront', '#3c4641', x, y, -24.6, 1.15, 1.4, 1);
  }
  for (const z of [-17, 17]) {
    liceu('pole', '#c3b08a', -15, 17, z, .07, 8, .07);
    liceu('box', '#9f302e', -15, 15, z, .12, 5, 2.8);
    for (let dz = -1; dz <= 1; dz += .8) liceu('box', '#d5b052', -15.1, 15, z + dz, .04, 5, .3);
  }
  sign('GRAN TEATRE DEL LICEU', r, 17.5, 10, 33, 2); mark('Gran Teatre del Liceu · La Rambla', r, 31.5, 16);
  sign('GRAN TEATRE DEL LICEU', r, 31.5, 10, 21, 2, '#6a5542', '#f4e5bd', true, -25.2);
  const w = 2730;
  const sail = new T.Shape();
  sail.moveTo(-28, 0); sail.lineTo(-28, 20); sail.bezierCurveTo(-28, 53, -10, 98, 14, 103); sail.quadraticCurveTo(24, 106, 24, 97); sail.lineTo(24, 0); sail.closePath();
  const sailGeo = new T.ExtrudeGeometry(sail, { depth: 12, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -6).rotateY(Math.PI / 2);
  const pos = sailGeo.attributes.position, uv = sailGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getZ(i) + 24) / 52, pos.getY(i) / 106);
  const glass = api.makeCanvasTexture(512, 1024, c => {
    const gradient = c.createLinearGradient(0, 0, 512, 0); gradient.addColorStop(0, '#2e556f'); gradient.addColorStop(.45, '#8db8bf'); gradient.addColorStop(1, '#345c79'); c.fillStyle = gradient; c.fillRect(0, 0, 512, 1024);
    c.strokeStyle = '#a6bdbe'; c.lineWidth = 1;
    for (let x = 0; x < 512; x += 19) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1024); c.stroke(); }
    for (let y = 0; y < 1024; y += 28) { c.fillStyle = '#719699'; c.fillRect(0, y, 512, 2); for (let x = 0; x < 512; x += 19) if ((x * 3 + y * 7) % 11 < 2) { c.fillStyle = '#c6bd8c'; c.fillRect(x + 2, y + 4, 14, 20); } }
  });
  const hotel = new T.Mesh(sailGeo, api.fogMaterial(new T.MeshStandardMaterial({ map: glass, roughness: .28, metalness: .3, emissive: '#376078', emissiveIntensity: .12 })));
  hotel.position.copy(api.track.sample(w, 92)); hotel.rotation.y = api.track.headingAt(w); api.scene.add(hotel);
  sign('W', w, -85, 87, 7, 7, '#416879'); mark('W Barcelona · Barceloneta', w, -92, 48);
  for (let z = -90; z <= 90; z += 15) { put('pole', '#c0c2b8', w, -57, 0, 14, z, 0.13, 27, 0.13); put('box', '#d8d5bd', w, -57, 0, 1, z, 4, 1.6, 10); }
  const g = 3180;
  const towerGeo = new T.CylinderGeometry(1, 1, 1, 24, 48, true), towerPos = towerGeo.attributes.position;
  for (let i = 0; i < towerPos.count; i++) { const t = towerPos.getY(i) + .5, radius = 15 * Math.sqrt(1 - Math.pow(t, 4)); towerPos.setXYZ(i, towerPos.getX(i) * radius, t * 144, towerPos.getZ(i) * radius); }
  towerGeo.computeVertexNormals();
  const leds = api.makeCanvasTexture(512, 1024, c => {
    c.fillStyle = '#374b67'; c.fillRect(0, 0, 512, 1024);
    const colors = ['#ca7467', '#9d526d', '#d0956d', '#6b9cbe', '#a7a3cc', '#547da6'];
    for (let y = 0; y < 1024; y += 12) for (let x = 0; x < 512; x += 10) { c.fillStyle = colors[(Math.floor(y / 150) + Math.floor(x / 10) % 3) % 6]; c.fillRect(x + 2, y + 2, 4, 5); }
  });
  const tower = new T.Mesh(towerGeo, api.fogMaterial(new T.MeshStandardMaterial({ map: leds, emissiveMap: leds, emissive: '#ffffff', emissiveIntensity: .55, roughness: .5 })));
  tower.position.copy(api.track.sample(g, 110)); tower.position.x += Math.sin(api.track.headingAt(g)) * 220; tower.position.z += Math.cos(api.track.headingAt(g)) * 220; api.scene.add(tower);
  mark('Torre Glòries', g, -110, 100, 220);
  const hill = (shape, color, x, y, z, sx, sy, sz) => put(shape, color, 3300, 0, x, y, z + 550, sx, sy, sz);
  hill('ball', '#536048', 0, 35, 0, 160, 90, 115);
  hill('box', '#d1b88f', 0, 140, 0, 90, 23, 34);
  hill('box', '#e6c58b', -45.3, 142, 0, .2, 14, 35);
  hill('ball', '#cab699', 0, 163, 0, 14, 17, 14);
  hill('pole', '#e1cfaa', 0, 180, 0, 1.1, 10, 1.1);
  for (const z of [-35, 35]) for (const x of [-26, 26]) { hill('pole', '#d8c29b', x, 162, z, 3.5, 36, 3.5); hill('cone', '#bba98b', x, 183, z, 5, 10, 5); }
  for (let z = -30; z <= 30; z += 10) hill('arch', '#e6c58b', -45.3, 140, z, 1, 3, 2);
  for (let x = -35; x <= 35; x += 10) { hill('archFront', '#e6c58b', x, 140, -17.1, 2, 3, 1); hill('pole', '#ead9b6', x + 4, 140, -18, .6, 17, .6); }
  mark('Montjuïc · Palau Nacional', 3300, 0, 155, 550);
}

export function buildExtras(api) {
  const { put, sign, flush, T, palm } = kit(api);
  const tile = api.makeCanvasTexture(128, 128, c => {
    c.fillStyle = '#8b8b7f'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#666d65'; c.lineWidth = 2;
    for (let x = -24; x < 160; x += 48) for (let y = -32; y < 165; y += 55) { c.beginPath(); for (let j = 0; j < 7; j++) { const a = j * Math.PI / 3; c.lineTo(x + Math.cos(a) * 31, y + (x % 96 ? 27 : 0) + Math.sin(a) * 31); } c.stroke(); c.beginPath(); c.arc(x, y + (x % 96 ? 27 : 0), 10, 0, Math.PI * 2); c.stroke(); }
  });
  tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(3, 6);
  const paving = [], pavingGeo = new T.BoxGeometry(5, 0.18, 19);
  for (let s = 0, i = 0; s < api.track.length; s += 20, i++) for (const side of [-1, 1]) {
    const off = side * 18.7, p = api.track.sample(s, -off);
    if (!api.clearOfTrack(p.x, p.z, 0.3)) continue;
    paving.push({ x: p.x, z: p.z, rot: api.track.headingAt(s), position: [0, p.y - 0.03, 0] });
    put('pole', '#3f4540', s, off, 0, 4.8, 0, 0.12, 9.6, 0.12);
    put('box', '#3f4540', s, off, -side * 0.8, 9.2, 0, 1.8, 0.18, 0.18);
    put('ball', '#f1dbac', s, off, -side * 1.5, 8.9, 0, 0.4, 0.45, 0.4);
    const rambla = s > 1650 && s < 2200, sea = s > 2450 && s < 3100;
    if (i % 2 === 0 || rambla || sea) {
      if (sea) palm(s, off + side * 1.2);
      else {
        put('pole', '#746953', s, off, side * 1.2, 3.5, 5, .27, 7, .27);
        put('ball', '#62724f', s, off, side * 1.2, 9, 5, 3.4, 2.4, 3.8);
      }
    }
    if (i % 3 === 0) {
      put('box', '#775c3d', s, off, 0, 0.65, -5, 1.1, 0.18, 3); put('box', '#775c3d', s, off, side * 0.45, 1.1, -5, 0.15, 0.8, 3);
      for (const z of [-6, -4]) put('box', '#353a35', s, off, 0, 0.3, z, 0.8, 0.6, 0.12);
      put('pole', '#384a43', s, off, -0.4, 0.9, 3, 0.22, 1.3, 0.22); put('ball', '#af9174', s, off, -0.4, 1.7, 3, 0.22, 0.24, 0.22);
    }
    if (i % 13 === 2) { sign('M', s, off, 3.7, 1.5, 1.5, '#b32328', '#fff2df'); put('pole', '#4a4c45', s, off, 0, 1.7, 0, 0.08, 3.4, 0.08); }
    if (i % 7 === 0) {
      const taxi = side * 21.5;
      put('box', '#252a28', s, taxi, 0, 0.75, 0, 1.9, 1, 4.5); put('box', '#d8ab36', s, taxi, 0, 0.9, 0, 2, 0.55, 2.3); put('box', '#283c43', s, taxi, 0, 1.5, 0, 1.65, 0.7, 2.2); put('box', '#e6c58b', s, taxi, 0, 1.98, 0, 0.7, 0.18, 0.5);
      for (const x of [-1, 1]) for (const z of [-1.4, 1.4]) put('ball', '#252622', s, taxi, x, 0.45, z, 0.22, 0.4, 0.4);
    }
    if (i % 17 === 5) {
      sign('Bicing', s, off, 2.2, 4.5, 1, '#b72b32');
      for (let z = -4; z <= 4; z += 2) { put('box', '#ba3f37', s, off, 0.5, 0.75, z, 0.15, 0.35, 1.3); for (const zz of [-0.6, 0.6]) put('ball', '#353e3a', s, off, 0.5, 0.4, z + zz, 0.1, 0.38, 0.38); put('pole', '#afb2a5', s, off, 0.5, 1.1, z + 0.5, 0.04, 0.8, 0.04); }
    }
    if (rambla && i % 3 === 0) { put('box', '#526757', s, side * 21, 0, 1.2, 0, 3, 2.4, 5); put('box', '#d3c8a4', s, side * 21, -side, 2.6, 0, 5, 0.3, 6); for (let z = -2; z <= 2; z++) put('ball', z % 2 ? '#b87363' : '#c3ac5a', s, side * 21, -side * 1.8, 1.7, z, 0.5, 0.45, 0.5); }
  }
  api.addOrientedInstances(pavingGeo, api.fogMaterial(new T.MeshStandardMaterial({ map: tile, roughness: 1 })), paving, 'Gaudí hexagonal panot sidewalks');
  const promenade = [];
  for (let s = 1700; s < 2290; s += 14) {
    const p = api.track.sample(s, 0); promenade.push({ x: p.x, z: p.z, rot: api.track.headingAt(s), position: [0, p.y + .16, 0] });
    for (const side of [-1, 1]) {
      put('pole', '#8c8068', s, side * 2.2, 0, 6, 0, .24, 12, .24);
      put('ball', '#677550', s, side * 2.2, 0, 14, 0, 2.7, 2.2, 3.3);
      put('ball', '#73825a', s, side * 2.2, side * .6, 15, 1, 2.1, 1.8, 2.5);
    }
    const i = Math.round((s - 1700) / 14);
    if (i % 4 === 0) {
      put('box', '#496754', s, 0, 0, 1.4, 0, 2, 2.4, 3.8);
      put('box', '#ded4b1', s, 0, 0, 2.8, 0, 3.8, .3, 4.8);
      for (let z = -1.5; z <= 1.5; z += .6) put('ball', i % 8 ? '#b97789' : '#cfad50', s, 1.3, 0, 1.7, z, .4, .35, .35);
    }
    for (const off of [-.8, .8]) {
      put('pole', i % 2 ? '#4e5d6a' : '#9b7462', s + 5, off, 0, .95, 0, .18, 1.1, .18);
      put('ball', '#bda080', s + 5, off, 0, 1.65, 0, .2, .22, .2);
      for (const z of [-.13, .13]) put('pole', '#3c4141', s + 5, off, 0, .35, z, .065, .7, .065);
    }
  }
  api.addOrientedInstances(new T.BoxGeometry(6.2, .24, 13.9), api.fogMaterial(new T.MeshStandardMaterial({ map: tile, roughness: 1 })), promenade, 'La Rambla central pedestrian promenade');
  const miro = api.makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#e0cc9d'; c.fillRect(0, 0, 256, 256);
    for (const [color, x, y, radius] of [['#ae3832', 87, 80, 60], ['#dabd3e', 152, 135, 70], ['#457e9b', 87, 186, 49]]) { c.fillStyle = color; c.beginPath(); c.arc(x, y, radius, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = '#28393e'; c.lineWidth = 12; c.beginPath(); c.moveTo(20, 130); c.bezierCurveTo(100, 28, 92, 235, 236, 60); c.stroke();
    c.lineWidth = 1; c.strokeStyle = '#776f5a'; for (let n = 0; n < 256; n += 16) { c.beginPath(); c.moveTo(n, 0); c.lineTo(n, 256); c.moveTo(0, n); c.lineTo(256, n); c.stroke(); }
  });
  const circle = new T.Mesh(new T.CircleGeometry(2.8, 40), api.fogMaterial(new T.MeshStandardMaterial({ map: miro, roughness: 1 })));
  circle.rotation.x = -Math.PI / 2; circle.position.copy(api.track.sample(1896, 0)); circle.position.y += .3; api.scene.add(circle);
  const waves = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#244f60'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 7) { c.strokeStyle = y % 3 ? '#396777' : '#6d8277'; c.lineWidth = .6; c.beginPath(); for (let x = 0; x <= 512; x += 4) c.lineTo(x, y + Math.sin(x * .13 + y) * 1.3); c.stroke(); }
  });
  waves.wrapS = waves.wrapT = T.RepeatWrapping; waves.repeat.set(14, 10);
  const waterPositions = [], waterUV = [], waterIndices = [];
  for (let s = 2420, i = 0; s <= 3140; s += 30, i++) {
    for (const off of [29, 390]) { const p = api.track.sample(s, off); waterPositions.push(p.x, .08, p.z); waterUV.push(off / 390, (s - 2420) / 720); }
    if (i) { const n = i * 2; waterIndices.push(n - 2, n - 1, n, n - 1, n + 1, n); }
  }
  const waterGeo = new T.BufferGeometry(); waterGeo.setAttribute('position', new T.Float32BufferAttribute(waterPositions, 3)); waterGeo.setAttribute('uv', new T.Float32BufferAttribute(waterUV, 2)); waterGeo.setIndex(waterIndices); waterGeo.computeVertexNormals();
  api.scene.add(new T.Mesh(waterGeo, api.fogMaterial(new T.MeshStandardMaterial({ map: waves, roughness: .22, metalness: .42, side: T.DoubleSide }))));
  for (let s = 2460, i = 0; s < 3090; s += 60, i++) {
    put('box', '#b29d78', s, -25, 0, .05, 0, 9, .2, 57);
    if (i % 2 === 0) {
      put('box', '#a78b61', s, -25, 0, 1.4, 0, 5, 2.7, 9);
      put('box', '#e0c9a3', s, -25, 0, 3, 0, 7, .35, 11);
      sign('XIRINGUITO · TAPES', s, -21, 2.2, 8, 1, '#677253');
    }
    put('box', '#8b8b7b', s, -56, 0, -.2, 0, 47, .6, 3);
    for (const z of [-12, 12]) {
      put('ball', '#d5d5c8', s, -63, 0, .7, z, 2.2, .8, 6.3);
      put('box', '#7a9398', s, -63, 0, 1.5, z, 2.3, 1.3, 3.2);
      put('pole', '#e0d8bf', s, -63, 0, 9, z, .09, 17, .09);
      put('box', '#e6c58b', s, -61, 0, .2, z, .45, .05, 7);
      put('ball', '#f1dbac', s, -63, 0, 17.7, z, .2, .2, .2);
    }
  }
  for (const [s, text] of [[70, 'PASSEIG DE GRÀCIA'], [740, 'EIXAMPLE · SAGRADA FAMÍLIA'], [1430, 'DRETA DE L’EIXAMPLE'], [1720, 'LA RAMBLA'], [2490, 'BARCELONETA · PORT VELL'], [3250, 'POBLENOU · GLÒRIES'], [4070, 'SANT ANTONI · MONTJUÏC']]) sign(text, s, -22, 5.5, 18, 1.5, '#283e4b');
  const traffic = [], carGeo = new T.BoxGeometry(1, 1, 1);
  const black = api.fogMaterial(new T.MeshStandardMaterial({ color: '#242a29', roughness: 0.6 }));
  const yellow = api.fogMaterial(new T.MeshStandardMaterial({ color: '#d4ad35', roughness: 0.65 }));
  const glass = api.fogMaterial(new T.MeshStandardMaterial({ color: '#49616b', roughness: 0.2 }));
  for (let i = 0; i < 4; i++) {
    const group = new T.Group();
    for (const [mat, y, sx, sy, sz] of [[black, 0.65, 1.9, 0.8, 4.3], [yellow, 0.9, 1.95, 0.5, 2.4], [glass, 1.45, 1.65, 0.7, 2.1], [yellow, 1.9, 0.7, 0.15, 0.5]]) { const part = new T.Mesh(carGeo, mat); part.position.y = y; part.scale.set(sx, sy, sz); group.add(part); }
    group.name = 'SEAT Barcelona taxi'; api.scene.add(group); traffic.push({ group, s: i * 1206 + 365, direction: i % 2 ? 1 : -1 });
  }
  flush();
  return { update(dt) { for (const car of traffic) { car.s += dt * 5.5 * car.direction; car.group.position.copy(api.track.sample(car.s, car.direction * 9.3)); car.group.rotation.y = api.track.headingAt(car.s) + (car.direction < 0 ? Math.PI : 0); } } };
}
