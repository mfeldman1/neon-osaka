import { theme as boston } from './boston.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import musicModule from '../music/montreal.js';
import { buildStreetCity, updateStreetCity } from './montreal/streets.js';

export { musicModule };

export const theme = {
  ...boston,
  id: 'montreal', label: 'MONTRÉAL', kanji: 'モントリオール',
  subtitle: 'PLATEAU · VIEUX-MONTRÉAL NIGHT RUN',
  sky: { ...boston.sky, hor: [0.105, 0.135, 0.18], mid: [0.04, 0.065, 0.105], zen: [0.012, 0.023, 0.045] },
  bloom: { strength: 0.16, radius: 0.12, threshold: 1.45 },
  buildings: { ...boston.buildings, neon: 0 },
  lamps: { head: [1, 0.72, 0.4], pool: [0.85, 0.55, 0.28] },
  signs: { words: ['DÉPANNEUR', 'BAGELS', 'SMOKED MEAT', 'CHARCUTERIE HÉBRAÏQUE', 'BOULANGERIE', 'BRASSERIE', 'CAFÉ', 'ÉPICERIE', 'PHARMACIE', 'RUE SAINT-DENIS', 'BOUL. SAINT-LAURENT', 'AV. DU MONT-ROYAL', 'VIEUX-PORT', 'MÉTRO', 'POUTINE', 'BIÈRES ET VINS'], style: 'backlit', density: 0.3 },
  ads: { region: 'montreal', density: 0.45, intensity: 0.7, featuredStart: true },
  landmarks: 'montreal',
  landmarkConfig: {
    basilica: { s: 3100, side: 1, offset: 95, radius: 65, view: 2900, face: 3050 },
    stadium: { s: 1200, side: 1, offset: 250, radius: 180, view: 850 },
    cross: { s: 2350, side: 1, offset: 300, radius: 170, view: 1650 },
    bridge: { s: 4450, side: 1, offset: 210, radius: 175, view: 4200 },
  },
  music: 'montreal', plate: 'ma',
  ui: { accent: '#ce995d', secondary: '#a5b6c8', highlight: '#efcf92', deep: '#192630' },
};

export const ads = [
  { brand: 'Tim Hortons', product: 'TOUJOURS FRAIS', line: 'Un café. Un bon départ.', kind: 'coffee', bg: '#c8102e', accent: '#e1bd8d', ink: '#fff5e5' },
  { brand: 'MOLSON EXPORT', product: 'DEPUIS 1903', line: 'Une histoire de caractère.', kind: 'beer', bg: '#942637', accent: '#d9b86a', ink: '#fff3d4' },
  { brand: 'Desjardins', product: 'TOUJOURS LÀ', line: 'Pour vos projets, petits et grands.', kind: 'package', bg: '#00874e', accent: '#b4d19b', ink: '#ffffff' },
  { brand: 'COUCHE-TARD', product: 'OUVERT TARD', line: 'La pause sur votre chemin.', kind: 'package', bg: '#d22e24', accent: '#ff9f37', ink: '#ffffff' },
  { brand: 'BOMBARDIER', product: 'VOIR PLUS LOIN', line: 'Le savoir-faire prend son envol.', kind: 'car', bg: '#173548', accent: '#a5c2cc', ink: '#ffffff' },
  { brand: 'ROOTS', product: 'LE GRAND AIR', line: 'Le confort, naturellement.', kind: 'shoe', bg: '#274d36', accent: '#c7b48e', ink: '#f6efdf' },
  { brand: 'Hydro-Québec', product: 'NOTRE ÉNERGIE', line: 'Une énergie qui nous rassemble.', kind: 'package', bg: '#154d83', accent: '#f3a62c', ink: '#ffffff' },
  { brand: 'LASSONDE', product: 'OASIS', line: 'Du soleil dans chaque verre.', kind: 'package', bg: '#eeab32', accent: '#47854b', ink: '#183d32' },
  { brand: 'CIRQUE DU SOLEIL', product: 'RÊVEZ PLUS GRAND', line: 'La magie commence ici.', kind: 'package', bg: '#182b57', accent: '#e6b84f', ink: '#fff4ce' },
  { brand: 'VIDÉOTRON', product: 'ON SE CONNECTE', line: 'Tout près, même de loin.', kind: 'package', bg: '#f4c52d', accent: '#ffffff', ink: '#222222' },
  { brand: 'ST-VIATEUR BAGEL', product: 'MONTRÉAL · 1957', line: 'Au four à bois, jour et nuit.', kind: 'coffee', bg: '#e9d7ac', accent: '#a23c2d', ink: '#362b22' },
  { brand: 'SAQ', product: 'DÉCOUVRIR ENSEMBLE', line: 'Des vins, des histoires.', kind: 'beer', bg: '#70263f', accent: '#d1aa7d', ink: '#fff5e8' },
];

export function buildBuildings(api) { buildStreetCity(api); }

export function buildLandmarks(api) {
  const { THREE, track } = api;
  const up = new THREE.Vector3(0, 1, 0);
  const limestone = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#65717b'; c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 8; col++) {
      const v = (row * 13 + col * 7 + 32) % 17;
      c.fillStyle = `rgb(${153 + v},${165 + v},${173 + v})`;
      c.fillRect(col * 72 + row % 2 * 36 + 1, row * 32 + 1, 70, 30);
    }
  });
  const uplight = api.makeCanvasTexture(128, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#283340'); g.addColorStop(0.65, '#2a3541'); g.addColorStop(1, '#a17a42');
    c.fillStyle = g; c.fillRect(0, 0, 128, 256);
  });
  const stainedGlass = api.makeCanvasTexture(128, 256, c => {
    c.fillStyle = '#123bcc'; c.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 20) for (let x = 0; x < 128; x += 16) {
      c.fillStyle = (x + y) % 3 ? '#135ad9' : '#12339e'; c.fillRect(x + 1, y + 1, 14, 18);
    }
    c.fillStyle = '#111b4b'; c.fillRect(40, 0, 3, 256); c.fillRect(84, 0, 3, 256);
  });
  const materials = {
    stone: { map: limestone, color: 0xe4efff, roughness: 0.94, emissiveMap: uplight, emissive: 0xffffff, emissiveIntensity: 0.65 },
    trim: { color: 0xbfc9d0, roughness: 0.9, emissive: 0x384451, emissiveIntensity: 0.25 },
    blue: { map: stainedGlass, emissiveMap: stainedGlass, color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 6, side: THREE.DoubleSide },
    dark: { color: 0x202b31, roughness: 0.85 },
    concrete: { color: 0xc6ccd0, emissive: 0x61768a, emissiveIntensity: 0.25, roughness: 0.85 },
    steel: { color: 0x49685d, metalness: 0.5, roughness: 0.65, emissive: 0x254136, emissiveIntensity: 0.3 },
    white: { color: 0xffeed6, emissive: 0xffeed6, emissiveIntensity: 2 },
    amber: { color: 0xffd497, emissive: 0xffbd66, emissiveIntensity: 6 },
    crossLight: { color: 0xffffff, emissive: 0xfff8e8, emissiveIntensity: 14 },
    led: { color: 0x79cbde, emissive: 0x5baed8, emissiveIntensity: 7 },
    cool: { color: 0xafc9dd, emissive: 0x93bbdc, emissiveIntensity: 1.1 },
    violet: { color: 0xb5a4c7, emissive: 0x8e6eb5, emissiveIntensity: 1.2 },
    wood: { color: 0x15251e, roughness: 1 },
    hill: { color: 0x23372d, roughness: 1, flatShading: true },
    bronze: { color: 0x465649, metalness: 0.65, roughness: 0.65 },
  };
  const buckets = {};
  for (const [name, options] of Object.entries(materials)) buckets[name] = { material: api.fogMaterial(new THREE.MeshStandardMaterial(options)), parts: [] };
  let root, crossFrame = false;
  function geometry(kind, g, position = [0, 0, 0], scale = [1, 1, 1], quaternion = new THREE.Quaternion()) {
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...position), quaternion, new THREE.Vector3(...scale)));
    if (crossFrame) { g.scale(2, 2, 2); g.translate(0, -95, 0); if (kind === 'white') kind = 'crossLight'; }
    g.applyMatrix4(root.matrix);
    buckets[kind].parts.push(g);
  }
  function box(kind, x, y, z, w, h, d) { geometry(kind, new THREE.BoxGeometry(w, h, d), [x, y, z]); }
  function beam(kind, a, b, width = 0.4, depth = width) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    geometry(kind, new THREE.BoxGeometry(width, delta.length(), depth), start.add(end).multiplyScalar(0.5).toArray(), [1, 1, 1], new THREE.Quaternion().setFromUnitVectors(up, delta.normalize()));
  }
  function arch(kind, x, bottom, z, w, h) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w / 2, h * 0.6);
    shape.quadraticCurveTo(w / 2, h * 0.8, 0, h);
    shape.quadraticCurveTo(-w / 2, h * 0.8, -w / 2, h * 0.6); shape.closePath();
    geometry(kind, new THREE.ShapeGeometry(shape, 6), [x, bottom, z]);
  }
  function begin(key, title, targetY) {
    const config = theme.landmarkConfig[key], p = track.sample(config.s, config.side * config.offset);
    if (!api.clearOfTrack(p.x, p.z, config.radius)) throw new Error(`Montréal landmark footprint obstructs track: ${key}`);
    const view = track.sample(config.face ?? config.view);
    root = new THREE.Group(); root.name = `montreal-landmark-${key}`;
    root.position.set(p.x, key === 'basilica' ? p.y : 0, p.z);
    root.rotation.y = Math.atan2(view.x - p.x, view.z - p.z);
    if (key === 'bridge') root.scale.setScalar(1.2);
    root.updateMatrix();
    root.userData = { ...config, clearOfTrack: true };
    api.scene.add(root);
    api.registerLandmark(title, new THREE.Vector3(p.x, targetY + root.position.y, p.z));
  }

  begin('basilica', 'Basilique Notre-Dame', 35);
  box('trim', 0, 0.15, 13, 84, 0.3, 72);
  box('stone', 0, 19, -14, 42, 38, 56);
  box('stone', 0, 20, 13, 28, 40, 8);
  geometry('dark', new THREE.CylinderGeometry(1, 1, 1, 4), [0, 40, -14], [27, 12, 36], new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 4));
  for (const x of [-19, 19]) {
    box('stone', x, 28, 12, 13, 56, 15);
    box('stone', x, 60, 12, 11, 8, 13);
    for (const y of [5, 28, 43, 56, 64]) box('trim', x, y, 12, 14, 0.7, 16);
    for (const dx of [-5.5, 5.5]) {
      box('trim', x + dx, 30, 20, 0.65, 60, 0.7);
      for (const z of [6, 18]) {
        box('trim', x + dx, 65, z, 1.6, 3, 1.6);
        geometry('stone', new THREE.ConeGeometry(1.5, 7, 4), [x + dx, 69, z]);
      }
    }
    geometry('stone', new THREE.ConeGeometry(7.8, 10, 4), [x, 69, 12], [1, 1, 1], new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 4));
    for (let dx = -6; dx <= 6; dx += 3) box('trim', x + dx, 64.8, 20, 1.4, 1.8, 1.3);
    for (const dx of [-2.7, 2.7]) {
      arch('dark', x + dx, 47, 19.6, 3.6, 7.5);
      arch('dark', x + dx, 57, 18.6, 3.4, 6);
      for (let y = 58; y < 62; y += 0.7) box('trim', x + dx, y, 18.8, 3.2, 0.16, 0.2);
    }
    arch('blue', x, 32, 19.65, 4, 8);
  }
  for (const x of [-10, 0, 10]) {
    arch('trim', x, 0.3, 17.1, 8.6, 12.5);
    arch('dark', x, 0.3, 17.2, 6.8, 11);
    arch('blue', x, 0.6, 17.3, 5.4, 9.8);
    box('dark', x, 1.1, 17.4, 5.4, 2.2, 0.15);
    box('trim', x, 5.1, 17.5, 0.16, 9, 0.18);
    arch('trim', x, 29, 17.1, 5.2, 8);
    arch('blue', x, 29.5, 17.2, 3.8, 6.5);
    arch('trim', x, 14.5, 17.6, 4.8, 6);
    arch('dark', x, 15, 17.7, 3.6, 5);
    box('trim', x, 15.3, 18, 2.6, 0.6, 1);
    geometry('trim', new THREE.ConeGeometry(0.75, 2.6, 6), [x, 16.8, 18]);
    geometry('trim', new THREE.SphereGeometry(0.5, 6, 4), [x, 18.5, 18]);
  }
  for (const y of [13.5, 27, 39]) box('trim', 0, y, 17.4, 29, 0.7, 0.8);
  for (let x = -13; x <= 13; x += 2.6) box('trim', x, 40, 17.5, 1.3, 1.8, 1);
  geometry('blue', new THREE.CircleGeometry(3.7, 24), [0, 24, 17.2]);
  geometry('trim', new THREE.TorusGeometry(3.9, 0.3, 4, 24), [0, 24, 17.4]);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    beam('trim', [0, 24, 17.5], [3.7 * Math.cos(a), 24 + 3.7 * Math.sin(a), 17.5], 0.12);
  }
  for (const x of [-29, 29]) for (const z of [26, 43]) {
    box('dark', x, 2.7, z, 0.22, 5.4, 0.22);
    box('trim', x, 0.6, z, 0.65, 1.2, 0.65);
    geometry('amber', new THREE.SphereGeometry(0.55, 8, 6), [x, 5.7, z]);
    box('dark', x, 6.4, z, 1.1, 0.2, 1.1);
    box('trim', x * 0.75, 0.7, z, 4, 0.35, 1.1);
    box('dark', x * 0.75, 1.15, z - 0.5, 4, 1, 0.15);
  }
  for (const x of [-35, 35]) {
    box('hill', x, 0.35, 36, 10, 0.2, 22);
    for (const z of [28, 36, 44]) geometry('wood', new THREE.ConeGeometry(2, 7, 5), [x, 4, z]);
  }
  for (let i = 0; i < 3; i++) box('trim', 0, 0.5 + i * 0.3, 46, 8 - i * 1.2, 0.3, 8 - i * 1.2);
  box('stone', 0, 3.1, 46, 3, 4.4, 3);
  box('trim', 0, 5.4, 46, 4.2, 0.45, 4.2);
  geometry('bronze', new THREE.CylinderGeometry(0.5, 0.85, 2.6, 6), [0, 7, 46]);
  geometry('bronze', new THREE.SphereGeometry(0.5, 6, 4), [0, 8.7, 46]);
  beam('bronze', [-0.25, 7.8, 46], [-1.4, 8.3, 46], 0.3);
  beam('bronze', [0.3, 7.8, 46], [1.1, 7.2, 46], 0.3);
  beam('bronze', [-1.4, 5.5, 46], [-1.4, 10, 46], 0.12);
  for (const x of [-24, -13, 13, 24]) box('amber', x, 0.5, 22, 0.7, 0.25, 0.7);
  beam('trim', [0, 39, 16], [0, 44, 16], 0.35); beam('trim', [-1.5, 42.3, 16], [1.5, 42.3, 16], 0.35);

  begin('stadium', 'Stade olympique · Tour de Montréal', 85);
  geometry('dark', new THREE.CylinderGeometry(68, 68, 2, 48), [0, 1, 0], [1, 1, 0.7]);
  const roofPositions = [], roofIndices = [];
  for (let ring = 0; ring < 4; ring++) for (let i = 0; i <= 64; i++) {
    const a = i / 64 * Math.PI * 2, radius = [64, 79, 96, 108][ring], y = [27, 32, 22, 7][ring];
    roofPositions.push(Math.cos(a) * radius, y, Math.sin(a) * radius * 0.72);
    if (ring < 3 && i < 64) { const n = ring * 65 + i; roofIndices.push(n, n + 1, n + 65, n + 1, n + 66, n + 65); }
  }
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(roofPositions, 3)); roof.setIndex(roofIndices); roof.computeVertexNormals();
  roof.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(roofPositions.length / 3 * 2), 2));
  geometry('concrete', roof);
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2;
    const points = [[64, 27], [79, 32], [96, 22], [108, 7]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r * 0.72]);
    for (let k = 0; k < 3; k++) beam('trim', points[k], points[k + 1], 0.9);
    box('concrete', Math.cos(a) * 102, 6, Math.sin(a) * 74, 2.3, 12, 2.3);
  }
  const spinePositions = [], spineIndices = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, x = -120 + 165 * Math.pow(t, 1.2), y = 165 * t, w = 16 - t * 10, d = 21 - t * 12;
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) spinePositions.push(x + dx * w / 2, y, -30 + dz * d / 2);
    if (i < 20) for (let j = 0; j < 4; j++) { const n = i * 4 + j, next = i * 4 + (j + 1) % 4; spineIndices.push(n, next, n + 4, next, next + 4, n + 4); }
  }
  spineIndices.push(80, 81, 82, 80, 82, 83);
  const spine = new THREE.BufferGeometry(); spine.setAttribute('position', new THREE.Float32BufferAttribute(spinePositions, 3)); spine.setIndex(spineIndices); spine.computeVertexNormals(); spine.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(spinePositions.length / 3 * 2), 2));
  geometry('concrete', spine);
  box('dark', 44, 161, -30, 10, 4, 10);
  box('cool', 44, 164, -24, 9, 0.5, 0.5);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    beam('cool', [44, 158, -30], [Math.cos(a) * 65, 28, Math.sin(a) * 47], 0.23);
  }

  begin('cross', 'Croix du mont Royal', 130);
  geometry('hill', new THREE.SphereGeometry(1, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0, 0], [160, 95, 140]);
  for (let i = 0; i < 130; i++) {
    const a = i * 2.39996, r = 0.2 + (i % 31) / 40, x = Math.cos(a) * r * 150, z = Math.sin(a) * r * 130;
    const y = 95 * Math.sqrt(Math.max(0, 1 - x * x / 25600 - z * z / 19600));
    geometry('wood', new THREE.ConeGeometry(3.5, 11, 5), [x, y + 4, z]);
  }
  crossFrame = true;
  for (const x of [-1, 1]) for (const z of [-0.65, 0.65]) beam('steel', [x, 95, z], [x, 126, z], 0.2);
  for (let y = 95; y < 125; y += 3) {
    for (const z of [-0.65, 0.65]) {
      beam('steel', [-1, y, z], [1, y + 3, z], 0.13);
      beam('steel', [1, y, z], [-1, y + 3, z], 0.13);
    }
    beam('steel', [-1, y, -0.65], [1, y, -0.65], 0.2);
  }
  const haloTexture = api.makeCanvasTexture(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,246,225,0.25)'); g.addColorStop(0.3, 'rgba(255,246,225,0.07)'); g.addColorStop(1, 'rgba(255,246,225,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.set(0, 138, 0).applyMatrix4(root.matrix); halo.scale.set(65, 65, 1); halo.name = 'montreal-cross-halo'; api.scene.add(halo);
  for (const y of [116.5, 119]) for (const z of [-0.65, 0.65]) beam('steel', [-9, y, z], [9, y, z], 0.23);
  for (let x = -9; x < 9; x += 2) for (const z of [-0.65, 0.65]) beam('steel', [x, 116.5, z], [x + 2, 119, z], 0.13);
  for (const z of [-0.8, 0.8]) {
    beam('white', [-1, 95, z], [-1, 126, z], 0.16);
    beam('white', [1, 95, z], [1, 126, z], 0.16);
    beam('white', [-9, 116.5, z], [9, 116.5, z], 0.16);
    beam('white', [-9, 119, z], [9, 119, z], 0.16);
    for (const x of [-9, 9]) beam('white', [x, 116.5, z], [x, 119, z], 0.16);
  }

  crossFrame = false;
  begin('bridge', 'Pont Jacques-Cartier', 65);
  box('dark', 0, 37, 0, 260, 2, 23);
  function chordY(x) { return 46 + Math.max(0, 1 - Math.abs(Math.abs(x) - 65) / 65) * 50; }
  for (const z of [-11, 11]) {
    for (let x = -130; x < 130; x += 26) {
      const next = x + 26, y = chordY(x), ny = chordY(next);
      beam('steel', [x, 39, z], [next, 39, z], 0.85);
      beam('steel', [x, y, z], [next, ny, z], 0.85);
      beam('steel', [x, 39, z], [x, y, z], 0.65);
      beam('steel', [x, 39, z], [next, ny, z], 0.55);
      beam('steel', [x, y, z], [next, 39, z], 0.55);
      beam('led', [x, y + 0.6, z], [next, ny + 0.6, z], 0.65);
      beam('led', [x, 39, z + 0.5], [x, y, z + 0.5], 0.4);
      beam('led', [x, 39, z + 0.5], [next, ny, z + 0.5], 0.2);
      if (z === -11) beam('steel', [x, y, -11], [x, y, 11], 0.55);
      beam('dark', [x, 39, z * 0.72], [x, 45, z * 0.72], 0.2);
      box('amber', x, 45, z * 0.72, 1.5, 0.3, 0.5);
    }
    for (const x of [-78, 78]) {
      box('concrete', x, 18, z, 6, 36, 6);
      beam('violet', [x - 2, 2, z + 3.1], [x - 2, 34, z + 3.1], 0.3);
    }
  }
  for (const [name, { material, parts }] of Object.entries(buckets)) {
    if (!parts.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.name = `montreal-landmarks-${name}`; api.scene.add(mesh);
    for (const part of parts) part.dispose();
  }
}

export function buildExtras(api) {
  const leds = api.scene.getObjectByName('montreal-landmarks-led');
  return {
    update(dt, t) {
      updateStreetCity(api, t);
      if (!leds) return;
      leds.material.emissive.setHSL(0.52 + Math.sin(t * 0.06) * 0.2, 0.7, 0.55);
      leds.material.color.copy(leds.material.emissive);
    },
  };
}
