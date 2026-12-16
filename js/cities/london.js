import { theme as reference } from './boston.js';
import musicModule from '../music/london.js';
import { buildStreets, buildStreetLife } from './london/streets.js';

export { musicModule };

export const theme = {
  ...reference, id: 'london', label: 'LONDON', kanji: 'ロンドン',
  subtitle: 'WESTMINSTER NIGHT RUN · LONDON',
  sky: { ...reference.sky, hor: [0.13, 0.17, 0.22], mid: [0.045, 0.07, 0.11] },
  fog: { color: 0x263544, density: 0.00065 },
  // The machiya style also suppresses the core motorway gantries.
  buildings: { ...reference.buildings, style: 'machiya', neon: 0.015 },
  lamps: { head: [1, 0.85, 0.65], pool: [0.85, 0.68, 0.45] },
  signs: { words: ['PUB', 'THE RED LION', 'TUBE', 'UNDERGROUND', 'OYSTER', 'FISH & CHIPS', 'PICCADILLY', 'SOHO', 'WESTMINSTER', 'BOOKS', 'CHEMIST', 'BAKERY', 'TEA ROOM'], style: 'backlit', density: 0.3 },
  ads: { region: 'london', density: 0, intensity: 0.65 },
  landmarks: 'london', landmarkConfig: {}, music: 'london', plate: 'london',
  ui: { accent: '#b82c35', secondary: '#aebdca', highlight: '#c6a76a', deep: '#111e31' },
};

export const ads = [
  ['Cadbury', '#49216a', 'CHOCOLATE', 'package'], ['TESCO', '#174e8d', 'EVERY LITTLE HELPS', 'package'],
  ['Boots', '#163c79', 'HEALTH & BEAUTY', 'package'], ['HEINZ', '#a92228', 'BEANZ MEANZ HEINZ', 'package'],
  ['BARCLAYS', '#007ca9', 'LONDON AFTER HOURS', 'car'], ['GUINNESS', '#171817', 'DRAUGHT', 'beer'],
  ['M&S', '#244837', 'FOOD FOR THE JOURNEY', 'package'], ['JAGUAR', '#20332f', 'THE ART OF PERFORMANCE', 'car'],
  ['Walkers', '#b92b26', 'GREAT BRITISH CRISPS', 'package'], ['Ribena', '#572465', 'BLACKCURRANT', 'package'],
  ["Sainsbury’s", '#a54a19', 'GOOD FOOD', 'package'], ['Lucozade', '#b82f20', 'ENERGY', 'package'],
  ['PG tips', '#26713c', 'TIME FOR TEA', 'coffee'], ['ROLLS-ROYCE', '#243449', 'GOODWOOD', 'car'],
  ['BURBERRY', '#927d5c', 'LONDON', 'shoe'],
].map(([brand, bg, product, kind]) => ({ brand, bg, product, kind, accent: '#d5b777', ink: '#fff7df', line: 'London · Made for the everyday.', url: '' }));

const sites = [
  { name: 'Elizabeth Tower & Westminster', s: 420, radius: 125, offset: 145 },
  { name: 'Tower Bridge', s: 1450, radius: 115, offset: 150 },
  { name: 'London Eye', s: 2520, radius: 76, offset: 110 },
  { name: 'Piccadilly Circus', s: 780, radius: 40, offset: 60 },
];
const wheels = new WeakMap();

function kit(api, parent = api.scene) {
  const T = api.THREE, batches = new Map();
  const colors = { stone: 0xb8aa8c, trim: 0xd3cbb5, roof: 0x303943, iron: 0x151d24, red: 0x9e1823, glass: 0x273b48, lit: 0xe3bc76, blue: 0x427c9c, white: 0xcbd5dc, brick: 0x755044, water: 0x142d38, gold: 0xbda355, pavement: 0x777d80, tarmac: 0x282e32, grass: 0x303d2c, bark: 0x62594a, leaves: 0x3d503b };
  function material(key) {
    if (key === 'pavement') {
      const map = api.makeCanvasTexture(256, 256, c => {
        c.fillStyle = '#8a8d8c'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#5d6365'; c.lineWidth = 2;
        for (let y = 0; y < 256; y += 64) { c.strokeRect(0, y, 256, 64); for (let x = (y % 128 ? -32 : 0); x < 256; x += 64) c.strokeRect(x, y, 64, 64); }
      });
      map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(2, 4);
      return api.fogMaterial(new T.MeshStandardMaterial({ map, roughness: 0.95 }));
    }
    if (key === 'facade' || key === 'rail') {
      const map = api.makeCanvasTexture(512, 512, c => {
        c.clearRect(0, 0, 512, 512);
        if (key === 'rail') {
          c.fillStyle = '#171e24'; c.fillRect(0, 70, 512, 14); c.fillRect(0, 425, 512, 14);
          for (let x = 4; x < 512; x += 16) { c.fillRect(x, 55, 4, 450); c.beginPath(); c.moveTo(x - 4, 55); c.lineTo(x + 8, 55); c.lineTo(x + 2, 28); c.fill(); }
        } else {
          for (let y = 20; y < 490; y += 119) for (let x = 26; x < 500; x += 96) {
            c.fillStyle = '#c7c5b8'; c.fillRect(x, y, 46, 89); c.fillStyle = ((x * 13 + y * 7) % 11 < 4) ? '#dec18b' : '#293e4b'; c.fillRect(x + 5, y + 5, 36, 77);
            c.fillStyle = '#a9a99f'; c.fillRect(x + 22, y + 5, 3, 77); c.fillRect(x + 5, y + 41, 36, 4); c.fillStyle = '#e1d9c7'; c.fillRect(x - 3, y + 85, 52, 5);
          }
        }
      });
      return api.fogMaterial(new T.MeshStandardMaterial({ map, transparent: false, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.85, emissiveMap: key === 'facade' ? map : null, emissive: key === 'facade' ? 0x3f3524 : 0x000000, emissiveIntensity: 0.5 }));
    }
    return api.fogMaterial(new T.MeshStandardMaterial({ color: colors[key], roughness: key === 'water' ? 0.24 : 0.8, metalness: key === 'iron' ? 0.6 : 0.12, emissive: key === 'lit' ? 0xe3bc76 : key === 'white' ? 0x465d6b : 0x000000, emissiveIntensity: key === 'lit' ? 0.7 : 0.2 }));
  }
  function part(key, p, size, rot = 0, tilt = 0, shape = 'box') {
    const id = key + shape;
    if (!batches.has(id)) batches.set(id, { key, shape, entries: [] });
    batches.get(id).entries.push({ position: p, scale: size, rot, tilt });
  }
  function beam(key, a, b, width = 0.3) {
    const av = new T.Vector3(...a), bv = new T.Vector3(...b), mid = av.clone().add(bv).multiplyScalar(0.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), bv.sub(av).normalize());
    const id = key + 'beam';
    if (!batches.has(id)) batches.set(id, { key, shape: 'box', entries: [] });
    batches.get(id).entries.push({ position: mid.toArray(), scale: [width, new T.Vector3(...a).distanceTo(new T.Vector3(...b)), width], quaternion: q });
  }
  function flush() {
    for (const { key, shape, entries } of batches.values()) {
      const geo = shape === 'plane' ? new T.PlaneGeometry(1, 1) : shape === 'cylinder' ? new T.CylinderGeometry(0.5, 0.5, 1, 16) : shape === 'cone' ? new T.ConeGeometry(0.7, 1, 4) : shape === 'sphere' ? new T.SphereGeometry(0.5, 6, 4) : new T.BoxGeometry(1, 1, 1);
      const mesh = new T.InstancedMesh(geo, material(key), entries.length), o = new T.Object3D();
      mesh.name = `london-${parent.name || 'street'}-${key}-${shape}`;
      mesh.userData.londonBatch = key + shape;
      entries.forEach((e, i) => { o.position.fromArray(e.position); o.scale.fromArray(e.scale); o.rotation.set(0, e.rot || 0, e.tilt || 0); if (e.quaternion) o.quaternion.copy(e.quaternion); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
      parent.add(mesh);
    }
  }
  return { part, beam, flush };
}

function chooseSite(api, spec) {
  const candidates = [], approach = api.track.sample(spec.s - 270), heading = api.track.headingAt(spec.s - 270);
  for (const side of [-1, 1]) for (let d = spec.offset; d < spec.offset + 160; d += 12) {
    if (spec.name === 'London Eye' && side !== -1) continue;
    const p = api.track.sample(spec.s, side * d);
    if (!api.clearOfTrack(p.x, p.z, spec.radius)) continue;
    const dx = p.x - approach.x, dz = p.z - approach.z;
    const forward = dx * Math.sin(heading) + dz * Math.cos(heading);
    const angle = Math.abs(Math.atan2(dx * Math.cos(heading) - dz * Math.sin(heading), forward));
    candidates.push({ p, side, score: angle + d * 0.006 });
  }
  candidates.sort((a, b) => a.score - b.score);
  if (!candidates.length) throw new Error(`No clear London site: ${spec.name}`);
  return candidates[0];
}

function site(api, spec) {
  const { p, side } = chooseSite(api, spec);
  const g = new api.THREE.Group(); g.name = spec.name; g.position.copy(p); g.rotation.y = api.track.headingAt(spec.s);
  api.scene.add(g); api.registerLandmark(spec.name, p.clone().add(new api.THREE.Vector3(0, 28, 0)));
  g.userData = { s: spec.s, radius: spec.radius, side, clearOfTrack: true };
  return g;
}

export function buildBuildings(api) {
  const k = kit(api), T = api.THREE;
  const reservations = sites.map(q => ({ ...q, side: chooseSite(api, q).side }));
  const skyline = api.makeCanvasTexture(1024, 256, c => {
    c.clearRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 16) {
      const h = 28 + Math.sin(x * 1.7) ** 2 * 55 + (x % 176 === 0 ? 70 : 0);
      c.fillStyle = '#27333e'; c.fillRect(x, 256 - h, 16, h);
      c.fillStyle = '#a68d62';
      for (let y = 262 - h; y < 252; y += 8) for (let dx = 3; dx < 14; dx += 5) if ((x + y + dx) % 7 < 3) c.fillRect(x + dx, y, 1, 2);
    }
  });
  skyline.wrapS = T.RepeatWrapping; skyline.repeat.x = 4;
  for (const mesh of api.scene.children) if (mesh.geometry?.type === 'CylinderGeometry' && mesh.renderOrder < 0) {
    mesh.material = new T.MeshBasicMaterial({ map: skyline, transparent: true, side: T.BackSide, depthWrite: false, color: 0x89949d });
    mesh.scale.y = 0.6;
  }
  buildStreets(api, k, reservations);
  k.flush();
}

export function buildLandmarks(api) {
  const T = api.THREE;
  const groups = sites.map(s => site(api, s));
  {
    const g = groups[0], k = kit(api, g), b = k.part;
    b('stone', [0, 14, 0], [24, 28, 184]);
    for (const y of [1, 10, 23, 28]) b('trim', [0, y, 0], [26, 0.8, 186]);
    for (let z = -90; z <= 90; z += 4.5) {
      for (const x of [-12.3, 12.3]) {
        b('trim', [x, 17, z], [1, 34, 1]);
        b('roof', [x, 35, z], [2.3, 7, 2.3], 0, 0, 'cone');
        for (const y of [7, 17, 24]) { b('lit', [x * 1.01, y, z + 1.8], [0.3, 4.5, 1.3]); b('lit', [x * 1.01, y + 2.5, z + 1.8], [0.3, 1.5, 1.3], 0, 0, 'cone'); }
      }
    }
    function tower(z, h, clock) {
      b('stone', [0, h / 2, z], [15, h, 15]);
      for (const x of [-7, 7]) for (const dz of [-7, 7]) { b('trim', [x, h / 2 + 2, z + dz], [1.5, h + 4, 1.5]); b('roof', [x, h + 7, z + dz], [3, 12, 3], 0, 0, 'cone'); }
      for (let y = 6; y < h; y += 9) b('trim', [0, y, z], [16, 0.7, 16]);
      b(clock ? 'gold' : 'roof', [0, h + 9, z], [16, 19, 16], Math.PI / 4, 0, 'cone');
      b('gold', [0, h + 20, z], [0.6, 7, 0.6]);
      if (clock) {
        for (const x of [-7.6, 7.6]) for (const dz of [-3.5, 0, 3.5]) {
          b('trim', [x, 32, z + dz], [0.3, 58, 0.35]);
          b('trim', [dz, 32, z + x], [0.35, 58, 0.3]);
          for (const y of [12, 24, 36, 48, 57]) {
            b('glass', [x, y, z + dz + 1.2], [0.15, 5, 1.1]);
            b('glass', [dz + 1.2, y, z + x], [1.1, 5, 0.15]);
          }
        }
        const tex = api.makeCanvasTexture(512, 512, c => {
          c.fillStyle = '#fff1cd'; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
          c.strokeStyle = '#33332a'; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 235, 0, 7); c.stroke();
          c.font = 'bold 40px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#292e2a';
          const nums = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
          nums.forEach((n, i) => { const a = i * Math.PI / 6; c.fillText(n, Math.sin(a) * 183, -Math.cos(a) * 183); });
          c.lineCap = 'round'; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(-75, -110); c.moveTo(0, 0); c.lineTo(130, -75); c.stroke();
        });
        const mat = api.fogMaterial(new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.15 }));
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = new T.Mesh(new T.PlaneGeometry(11.8, 11.8), mat); m.position.set(Math.sin(a) * 7.55, h - 8, z + Math.cos(a) * 7.55); m.rotation.y = a; g.add(m); }
      }
    }
    tower(-83, 78, true); tower(83, 46, false);
    b('water', [-47, 0.18, 0], [62, 0.25, 190]);
    b('stone', [-15, 1.3, 0], [2, 2.6, 194]);
    b('pavement', [-19, 1.4, 0], [7, 0.3, 194]);
    for (let z = -90; z <= 90; z += 15) {
      b('iron', [-18, 5, z], [0.22, 7, 0.22]); b('gold', [-18, 8.5, z], [0.6, 0.3, 0.6]); b('lit', [-18, 8, z], [0.7, 0.9, 0.7]);
      for (let j = 0; j < 8; j++) b('lit', [-25 - j * 4, 0.33, z + Math.sin(j * 2 + z) * 0.7], [2.5 - j * 0.2, 0.025, 0.18 + j * 0.06]);
    }
    k.flush();
  }
  {
    const k = kit(api, groups[1]), b = k.part;
    b('water', [0, -0.3, 0], [100, 0.3, 196]);
    for (const z of [-48, 48]) {
      b('stone', [0, 22, z], [21, 44, 18]);
      b('stone', [0, 2, z], [29, 4, 26]);
      for (const y of [12, 32, 44]) b('trim', [0, y, z], [23, 1.3, 20]);
      for (const x of [-9, 9]) for (const dz of [-7, 7]) { b('trim', [x, 25, z + dz], [3.5, 50, 3.5]); b('roof', [x, 54, z + dz], [6, 13, 6], Math.PI / 4, 0, 'cone'); }
      for (const x of [-10.6, 10.6]) for (const y of [17, 25, 37]) for (const dz of [-4, 0, 4]) b('lit', [x, y, z + dz], [0.2, 3.6, 1.5]);
    }
    for (const x of [-8, 8]) {
      b('blue', [x, 39, 0], [2, 4, 96]); b('white', [x, 41.4, 0], [2.3, 0.5, 98]);
      for (let z = -44; z < 46; z += 8) { k.beam('white', [x, 37, z], [x, 41, z + 8], 0.25); k.beam('white', [x, 41, z], [x, 37, z + 8], 0.25); }
      for (let z = -92; z < 92; z += 4) {
        const y = zz => 8 + 26 * Math.pow(Math.sin((zz + 96) / 192 * Math.PI * 2), 2);
        k.beam('blue', [x, y(z), z], [x, y(z + 4), z + 4], 0.65);
        k.beam('white', [x, 7, z], [x, y(z), z], 0.17);
      }
    }
    b('roof', [0, 6, 0], [17, 2, 188]);
    b('blue', [0, 7.1, -22], [16, 0.5, 43]); b('blue', [0, 7.1, 22], [16, 0.5, 43]);
    k.flush();
  }
  {
    const g = groups[2], k = kit(api, g), wheel = new T.Group(); wheel.position.y = 68; g.add(wheel);
    const w = kit(api, wheel);
    for (let i = 0; i < 128; i++) { const a = i * Math.PI / 64, b = (i + 1) * Math.PI / 64; w.beam('white', [Math.cos(a) * 60, Math.sin(a) * 60, 0], [Math.cos(b) * 60, Math.sin(b) * 60, 0], 0.65); }
    for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, x = Math.cos(a) * 60, y = Math.sin(a) * 60; w.beam('white', [0, 0, -1], [x, y, 0], 0.13); w.part('glass', [x * 1.035, y * 1.035, 0], [4.3, 2.7, 3.2], 0, 0, 'sphere'); w.part('white', [x * 1.035, y * 1.035 - 1.3, 0], [3.2, 0.35, 2.5]); }
    w.part('white', [0, 0, 0], [5, 5, 5], 0, 0, 'sphere');
    for (const x of [-23, 23]) k.beam('white', [x, 0, -12], [0, 68, -2], 2);
    k.part('stone', [0, 0, 0], [55, 1, 30]); w.flush(); k.flush(); wheels.set(api.scene, wheel);
  }
  {
    const g = groups[3], k = kit(api, g);
    const drum = new T.Mesh(new T.CylinderGeometry(27, 27, 38, 40), api.fogMaterial(new T.MeshStandardMaterial({ color: 0xb8aa8c, roughness: 0.85 })));
    drum.position.y = 19; g.add(drum);
    for (const y of [2, 9, 36, 39]) {
      const cornice = new T.Mesh(new T.CylinderGeometry(28, 28, 0.6, 40), api.fogMaterial(new T.MeshStandardMaterial({ color: 0xd3cbb5 })));
      cornice.position.y = y; g.add(cornice);
    }
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; k.part('glass', [Math.sin(a) * 27.1, 5, Math.cos(a) * 27.1], [2.8, 4, 0.2], a); k.part('trim', [Math.sin(a) * 27.2, 5, Math.cos(a) * 27.2], [0.3, 8, 0.3], a); }
    const tex = api.makeCanvasTexture(2048, 1024, c => {
      const cells = [['#482064', 'Cadbury', 'a little kindness'], ['#006f9d', 'BARCLAYS', 'Welcome to London'], ['#153970', 'Boots', 'With you. For life.'], ['#b91424', 'TESCO', 'EVERY LITTLE HELPS'], ['#101a16', 'GUINNESS', 'Made of more'], ['#bf5418', 'Sainsbury’s', 'Good food. Great nights.']];
      cells.forEach(([bg, name, line], i) => { const x = (i % 3) * 683, y = Math.floor(i / 3) * 512; c.fillStyle = '#10151a'; c.fillRect(x, y, 683, 512); c.fillStyle = bg; c.fillRect(x + 8, y + 8, 667, 496); c.fillStyle = '#fff6e7'; c.textAlign = 'center'; c.font = 'bold 90px Georgia'; c.fillText(name, x + 341, y + 225, 620); c.font = '31px sans-serif'; c.fillText(line, x + 341, y + 325); c.fillStyle = '#ffffff18'; for (let yy = y + 10; yy < y + 500; yy += 7) c.fillRect(x + 8, yy, 667, 1); });
    });
    const geo = new T.CylinderGeometry(28, 28, 25, 48, 1, true, -Math.PI * 0.6, Math.PI * 1.2);
    const screen = new T.Mesh(geo, api.fogMaterial(new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.6 })));
    screen.name = 'london-piccadilly-led-wall'; screen.position.set(0, 22, 0); screen.rotation.y = groups[3].userData.side < 0 ? -Math.PI * 0.75 : Math.PI * 0.75; g.add(screen);
    k.part('stone', [0, 0.4, -31], [15, 0.8, 15], 0, 0, 'cylinder');
    k.part('stone', [0, 0.9, -31], [12.5, 0.4, 12.5], 0, 0, 'cylinder');
    k.part('water', [0, 1.12, -31], [11, 0.1, 11], 0, 0, 'cylinder');
    k.part('iron', [0, 4.5, -31], [2.4, 7, 2.4]); k.part('iron', [0, 9, -31], [0.9, 2.6, 0.8]);
    k.part('iron', [0, 11, -31], [1.2, 1.2, 1.2], 0, 0, 'sphere');
    k.part('iron', [0, 5, -31], [7, 1.2, 7], 0, 0, 'sphere');
    k.beam('iron', [0, 10, -31], [-3, 12, -31], 0.5); k.beam('iron', [0, 10, -31], [3, 12, -30], 0.5);
    k.beam('iron', [-1, 9, -31], [3, 10, -32], 0.22); k.flush();
  }
}

export function buildExtras(api) {
  const k = kit(api), T = api.THREE;
  const labels = streetLabels(api);
  const updateTraffic = buildStreetLife(api, k, labels);
  for (let s = 65; s < api.track.length; s += 70) {
    const p = api.track.sample(s, -22), rot = api.track.headingAt(s);
    const part = (key, x, y, z, w, h, d) => { const v = new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(p); k.part(key, v.toArray(), [w, h, d], rot); };
    part('red', 0, 1.4, 0, 1, 2.8, 1); part('red', 0, 2.85, 0, 1.2, 0.25, 1.2);
    const label = (x, y, z, w, h, angle, cell) => { const v = new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(p); labels.add(v, w, h, rot + angle, cell); };
    label(0, 2.65, -0.51, 0.9, 0.24, Math.PI, 2);
    label(0, 2.65, 0.51, 0.9, 0.24, 0, 2);
    for (const x of [-0.51, 0.51]) for (const z of [-0.3, 0, 0.3]) part('glass', x, 1.65, z, 0.02, 1.8, 0.22);
    part('red', 0, 0.8, 3, 0.6, 1.6, 0.6); part('iron', 0.31, 1.2, 3, 0.02, 0.1, 0.28);
    const bus = Math.floor(s / 105) % 3 === 0, z = 13;
    part(bus ? 'red' : 'iron', 1, bus ? 2.1 : 1, z, bus ? 2.5 : 1.9, bus ? 4.2 : 1.8, bus ? 9 : 4.5);
    for (const x of [-0.28, 2.28]) for (const y of bus ? [1.8, 3.3] : [1.5]) for (let dz = -3; dz <= 3; dz += 1.2) { if (!bus && Math.abs(dz) > 1.3) continue; part('glass', x, y, z + dz, 0.04, bus ? 0.9 : 0.5, 0.9); }
    for (const x of [-0.25, 2.25]) for (const dz of bus ? [-2.8, 2.8] : [-1.4, 1.4]) part('iron', x, 0.45, z + dz, 0.4, 0.9, 0.9);
    part('lit', 1, bus ? 3.6 : 0.7, z + (bus ? 4.51 : 2.26), 1.6, 0.25, 0.03);
    if (bus) {
      part('iron', -1, 2.2, -7, 0.16, 4.4, 0.16);
      label(-1, 4.2, -7, 3.1, 2.2, 0, 0); label(-1, 4.2, -7.02, 3.1, 2.2, Math.PI, 0);
      part('iron', 6, 4, -7, 2.8, 0.12, 0.12); part('iron', 7.2, 3.45, -7, 0.12, 1.2, 0.12);
      label(7.2, 3.3, -7, 2.2, 2.4, 0, 1); label(7.2, 3.3, -7.02, 2.2, 2.4, Math.PI, 1);
      part('iron', 7, 1.5, -6, 0.3, 3, 7); part('gold', 6.8, 2.8, -6, 0.1, 0.15, 7);
    }
  }
  k.flush(); labels.flush();
  const wheel = wheels.get(api.scene);
  consolidate(api, wheel);
  return { update(dt) { if (wheel) wheel.rotation.z += dt * 0.006; updateTraffic(dt); } };
}

function consolidate(api, wheel) {
  const T = api.THREE, batches = new Map();
  api.scene.updateMatrixWorld(true);
  api.scene.traverse(mesh => {
    if (!mesh.userData.londonBatch) return;
    for (let p = mesh.parent; p; p = p.parent) if (p === wheel) return;
    const id = mesh.userData.londonBatch;
    if (!batches.has(id)) batches.set(id, []);
    batches.get(id).push(mesh);
  });
  for (const [id, meshes] of batches) {
    if (meshes.length < 2) continue;
    const first = meshes[0], merged = new T.InstancedMesh(first.geometry, first.material, meshes.reduce((n, m) => n + m.count, 0));
    const matrix = new T.Matrix4(); let index = 0;
    for (const mesh of meshes) {
      for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, matrix); matrix.premultiply(mesh.matrixWorld); merged.setMatrixAt(index++, matrix); }
      mesh.parent.remove(mesh);
      if (mesh !== first) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
    merged.name = `london-merged-${id}`; api.scene.add(merged);
  }
}

function streetLabels(api) {
  const T = api.THREE, positions = [], uvs = [];
  const map = api.makeCanvasTexture(1024, 1024, c => {
    c.clearRect(0, 0, 1024, 1024); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.strokeStyle = '#c32230'; c.lineWidth = 50; c.beginPath(); c.arc(256, 256, 153, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#142d69'; c.fillRect(25, 202, 462, 108); c.fillStyle = '#fff'; c.font = 'bold 47px Arial'; c.fillText('UNDERGROUND', 256, 258);
    c.fillStyle = '#17362c'; c.fillRect(520, 8, 496, 496); c.strokeStyle = '#c3a660'; c.lineWidth = 12; c.strokeRect(534, 22, 468, 468);
    c.fillStyle = '#c3a660'; c.font = 'bold 52px Georgia'; c.fillText('THE RED LION', 768, 115); c.font = '160px Georgia'; c.fillText('♜', 768, 268); c.font = '35px Georgia'; c.fillText('ALES · KITCHEN', 768, 420);
    c.fillStyle = '#eee4cc'; c.fillRect(8, 540, 496, 430); c.fillStyle = '#272723'; c.font = 'bold 56px Georgia'; c.fillText('TELEPHONE', 256, 756, 470);
  });
  return {
    add(p, w, h, rot, cell) {
      const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], order = [0, 1, 2, 0, 2, 3];
      for (const i of order) {
        const [x, y] = corners[i]; const v = new T.Vector3(x * w, y * h, 0).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(p); positions.push(v.x, v.y, v.z);
        uvs.push((cell % 2 + x + 0.5) / 2, (1 - Math.floor(cell / 2) + y + 0.5) / 2);
      }
    },
    flush() {
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, api.fogMaterial(new T.MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.7, emissiveMap: map, emissive: 0x4b493a, emissiveIntensity: 0.25 })));
      mesh.name = 'london-street-label-atlas'; api.scene.add(mesh);
    },
  };
}
