import { Batch, anchor } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildLandmarks(api, state) {
  const { THREE } = api, batch = new Batch(api), mats = state.mats;
  const material = (options) => api.fogMaterial(new THREE.MeshStandardMaterial(options));
  const stone = material({ color: 0xffffff, roughness: 0.85, emissive: 0x191612, emissiveIntensity: 0.4 });
  const glass = material({ color: 0x87b4c5, metalness: 0.45, roughness: 0.22, emissive: 0x507d95, emissiveIntensity: 0.3 });
  const colors = { cream: 0xd9ceae, white: 0xece3cf, red: 0x963e2c, grey: 0x8d897c, green: 0x5e9a7f, bronze: 0x4e6258, pink: 0xa56b59, yellow: 0xe0c17c };
  const geo = {
    box: new THREE.BoxGeometry(1, 1, 1), column: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, true),
    cone: new THREE.ConeGeometry(1, 1, 12), sphere: new THREE.SphereGeometry(1, 12, 8),
    dome: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    ring: new THREE.TorusGeometry(1, 0.035, 4, 32).rotateX(Math.PI / 2),
    pediment: new THREE.CylinderGeometry(1, 1, 1, 3).rotateY(Math.PI / 2).rotateZ(Math.PI / 2),
  };
  const points = [[0.38, 0], [0.66, 0.1], [0.98, 0.3], [1, 0.45], [0.86, 0.62], [0.54, 0.79], [0.2, 0.94], [0, 1]];
  geo.onion = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const placed = [];
  function at(s, d, y = 0.8) {
    const a = anchor(api, s), p = api.track.sample(s, d);
    return { ...a, x: p.x, z: p.z, y };
  }
  function world(a, x, y, z) {
    return new THREE.Vector3(a.x + Math.cos(a.rot) * x + Math.sin(a.rot) * z, a.y + y, a.z - Math.sin(a.rot) * x + Math.cos(a.rot) * z);
  }
  function part(a, shape, mat, x, y, z, w, h, d, color, tilt = 0) {
    const m = mat === 'stone' ? stone : mat === 'glass' ? glass : mats[mat];
    batch.push(`${shape}-${mat}`, () => geo[shape], () => m, {
      x: a.x, z: a.z, rot: a.rot, position: [x, a.y + y, z], scale: [w, h, d], tilt,
      ...(color === undefined ? {} : { color: new THREE.Color(colors[color] ?? color) }),
    });
  }
  const box = (a, x, y, z, w, h, d, color = 'cream', mat = 'stone') => part(a, 'box', mat, x, y, z, w, h, d, color);
  function column(a, x, y, z, r, h, color = 'white') {
    part(a, 'column', 'stone', x, y + h / 2, z, r * 2, h, r * 2, color);
    box(a, x, y + 0.3, z, r * 2.7, 0.6, r * 2.7, color);
    box(a, x, y + h - 0.3, z, r * 2.8, 0.6, r * 2.8, color);
  }
  function cross(a, x, y, z, size = 2) {
    box(a, x, y, z, 0.18, size * 2, 0.18, undefined, 'gold');
    box(a, x, y + size * 0.3, z, 0.18, 0.18, size * 1.3, undefined, 'gold');
  }
  function figure(a, x, y, z, size = 1, mat = 'stone') {
    part(a, 'sphere', mat, x, y + size * 1.6, z, size * 0.28, size * 0.33, size * 0.28, 'bronze');
    part(a, 'cone', mat, x, y + size * 0.5, z, size * 0.5, size * 1.5, size * 0.5, 'bronze');
    box(a, x, y + size * 1.1, z, size * 0.3, size * 0.2, size * 2.1, 'bronze', mat);
  }
  function register(name, a, height) {
    const target = world(a, 0, height, 0);
    api.registerLandmark(name, target); placed.push({ name, s: a.s, point: target });
  }
  function label(a, text, side, x, y, z, w, h, background = '#263f34', ink = '#e7d7ad') {
    const key = `label-${text}-${side}`;
    const texture = api.makeCanvasTexture(1024, 128, c => {
      c.fillStyle = background; c.fillRect(0, 0, 1024, 128);
      c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(6, 6, 1012, 116);
      c.fillStyle = ink; c.font = 'bold 72px DejaVu Sans, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 512, 68, 970);
    });
    batch.push(key, () => new THREE.PlaneGeometry(1, 1).rotateY(side * Math.PI / 2),
      () => api.fogMaterial(new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })),
      { x: a.x, z: a.z, rot: a.rot, position: [x, a.y + y, z], scale: [w, h, w] });
  }
  function windows(a, side, depth, width, floors, step = 5, start = 5, floorHeight = 5) {
    for (let z = -width / 2 + 2.8; z < width / 2; z += step) for (let f = 0; f < floors; f++) {
      box(a, side * (depth / 2 + 0.12), start + f * floorHeight, z, 0.25, 3.4, 2.1, 'white');
      box(a, side * (depth / 2 + 0.28), start + f * floorHeight, z, 0.08, 2.9, 1.6, 0x304553);
    }
  }
  function portico(a, side, depth, width, y, height, count, color = 'white') {
    for (let i = 0; i < count; i++) column(a, side * depth, y, (i / (count - 1) - 0.5) * width, 1.05, height, color);
    box(a, side * depth, y + height + 0.8, 0, 9, 1.6, width + 5, color);
    part(a, 'pediment', 'stone', side * depth, y + height + 3.1, 0, 4, 3.8, (width + 7) * 0.58, color);
  }
  function dome(a, x, y, z, radius, height, mat = 'gold') {
    part(a, 'dome', mat, x, y, z, radius, height, radius);
    part(a, 'column', mat, x, y - 0.5, z, radius * 2.05, 1, radius * 2.05);
  }

  // Singer House: the corner tower steps out of the street wall.
  {
    const a = at(390, 30);
    box(a, 0, -0.35, 0, 22.8, 1.3, 40, 'grey');
    box(a, 0, 13, 0, 22, 26, 39, 'grey'); box(a, 0, 2.7, 0, 22.6, 5.4, 39.5, 0x656765);
    windows(a, 1, 22, 38, 6, 4.8, 6.5, 3.6);
    for (const z of [-16, -8, 0, 8, 16]) {
      box(a, 11.4, 3, z, 0.25, 4.4, 5.8, 0x66818a);
      part(a, 'dome', 'stone', 11.5, 5, z, 0.25, 1.5, 3.1, 'cream');
      column(a, 11.6, 5.5, z - 3.4, 0.28, 20, 'grey');
    }
    for (const y of [6, 11, 16, 21, 26]) box(a, 11.6, y, 0, 0.7, 0.5, 40, 'cream');
    box(a, 0, 27, 0, 23, 2, 40, 'bronze');
    part(a, 'column', 'stone', 5, 28, -12, 10, 7, 10, 'grey');
    dome(a, 5, 30, -12, 5.5, 4, 'roof');
    figure(a, 5, 33.2, -12, 1.2);
    part(a, 'sphere', 'glass', 5, 38, -12, 3.1, 3.1, 3.1);
    const ribs = Array.from({ length: 8 }, (_, i) => new THREE.TorusGeometry(3.17, 0.07, 4, 32).rotateY(i * Math.PI / 8));
    geo.globeRibs = mergeGeometries(ribs); ribs.forEach(g => g.dispose());
    part(a, 'globeRibs', 'glass', 5, 38, -12, 1, 1, 1);
    label(a, 'ДОМ КНИГИ', 1, 11.9, 5.8, 0, 27, 1.25);
    label(a, 'ЗИНГЕР', 1, 10.1, 29, -12, 8, 1.4);
    register('Singer House / Дом Книги', a, 38);
  }

  // Four concentric colonnade rows open toward Nevsky.
  {
    const a = at(350, -92);
    const bodyPoint = world(a, 45, 0, 0), body = { ...a, x: bodyPoint.x, z: bodyPoint.z };
    box(a, 45, -0.3, 0, 68, 1.4, 63, 'grey');
    box(a, -13, -0.3, 0, 43, 1.4, 35, 'grey');
    box(a, -40, 0.1, 0, 14, 2, 43, 'grey');
    box(a, 45, 14, 0, 67, 28, 62, 0x9a9381);
    box(a, -13, 10, 0, 42, 20, 34, 0x9a9381);
    for (const side of [-1, 1]) windows(body, side, 67, 60, 3, 7, 7);
    for (let row = 0; row < 4; row++) {
      const n = row < 2 ? 24 : 23, radius = 46 + row * 4;
      for (let i = 0; i < n; i++) {
        const angle = -Math.PI / 2 + i / (n - 1) * Math.PI;
        const x = Math.cos(angle) * radius - 65, z = Math.sin(angle) * radius;
        column(a, x, 1, z, 0.75, 14, 0xaaa18b);
        box(a, x, 0.1, z, 8.8, 2, 8.8, 0xaaa18b);
        box(a, x, 15.8, z, 5.8, 1.3, 5.8, 0xb3ab98);
      }
    }
    portico(a, -1, 40, 34, 1, 19, 6, 0xaaa18b);
    part(a, 'column', 'stone', 45, 38, 0, 29, 20, 29, 0xa39b87);
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8; column(a, 45 + Math.cos(t) * 15, 29, Math.sin(t) * 15, 0.65, 17); }
    dome(a, 45, 47, 0, 17, 18, 'roof');
    part(a, 'column', 'gold', 45, 66, 0, 3, 3, 3); cross(a, 45, 69, 0, 1.5);
    register('Kazan Cathedral', body, 62);
  }

  // The church closes the canal perspective rather than occupying a roadside lot.
  {
    const canal = state.griboyedov, end = world({ ...canal, y: 0.8 }, 0, 0, canal.length + 24);
    const a = { ...canal, x: end.x, z: end.z, y: 0.8 };
    box(a, 0, -0.3, 0, 65, 2.2, 64, 'grey');
    box(a, 0, 16, 0, 43, 32, 42, 'red');
    for (const x of [-22, 22]) for (const z of [-18, -6, 6, 18]) column(a, x, 1, z, 0.75, 32);
    for (const y of [3, 12, 22, 31]) box(a, 0, y, 0, 45, 0.8, 44, 'white');
    windows(a, 1, 43, 40, 3, 7, 6); windows(a, -1, 43, 40, 3, 7, 6);
    windows({ ...a, rot: a.rot + Math.PI / 2 }, 1, 42, 43, 3, 7, 6);
    const palettes = [['#e4e9d6', '#22629b'], ['#dab444', '#286e44'], ['#d6c64f', '#36764c'], ['#e1d9c8', '#9a3d32']];
    palettes.forEach(([bg, stripe], i) => {
      const texture = api.makeCanvasTexture(512, 256, c => {
        c.fillStyle = bg; c.fillRect(0, 0, 512, 256); c.strokeStyle = stripe; c.lineWidth = 25;
        for (let x = -512; x < 1024; x += 64) { c.beginPath(); c.moveTo(x, 256); c.lineTo(x + 200, 0); c.stroke(); }
      });
      mats[`onion${i}`] = material({ map: texture, roughness: 0.45, metalness: 0.25 });
      const x = i < 2 ? -14 : 14, z = i % 2 ? -14 : 14;
      part(a, 'column', 'stone', x, 35, z, 10, 14, 10, 'red');
      part(a, 'onion', `onion${i}`, x, 41, z, 7, 14, 7); cross(a, x, 57, z, 1.8);
    });
    part(a, 'column', 'stone', 0, 42, 0, 17, 26, 17, 'red');
    part(a, 'cone', 'roof', 0, 62, 0, 12, 28, 12);
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; column(a, Math.cos(t) * 8.8, 34, Math.sin(t) * 8.8, 0.55, 17); }
    part(a, 'onion', 'gold', 0, 74, 0, 3.5, 5, 3.5); cross(a, 0, 81, 0, 1.7);
    register('Savior on Spilled Blood', a, 74);
  }

  // Palace Square: a low, very long palace and a freestanding granite column.
  {
    const a = at(1055, 172, 1.2);
    box(a, 0, -0.6, 0, 51, 1.6, 208, 'grey');
    box(a, 0, 11.5, 0, 42, 23, 204, 'green');
    for (const z of [-86, 0, 86]) box(a, 4, 12, z, 49, 24, 26, 'green');
    windows(a, 1, 42, 202, 3, 5, 4.5);
    for (let z = -98; z <= 98; z += 5.5) {
      for (const y of [2, 12.5]) column(a, 22.3, y, z, 0.42, 9, 'white');
      box(a, 22.3, 21.4, z, 1.4, 0.6, 1.4, undefined, 'gold');
      figure(a, 21, 25.2, z, 0.8);
    }
    for (const y of [1, 12, 23.5, 25]) box(a, 0, y, 0, 50, 0.8, 207, 'white');
    part(a, 'pediment', 'stone', 25, 26.3, 0, 4, 4, 21, 'white');
    register('Winter Palace / Hermitage', a, 24);
    const c = at(1055, 78, 1.2);
    box(c, 0, -0.6, 0, 11, 1.6, 11, 'grey');
    box(c, 0, 3, 0, 10, 6, 10, 'grey'); box(c, 0, 6.5, 0, 7, 1, 7, 'pink');
    column(c, 0, 7, 0, 1.75, 34, 'pink');
    part(c, 'sphere', 'gold', 0, 43, 0, 1.5, 1.5, 1.5); figure(c, 0, 44, 0, 1.5); cross(c, 0, 46.2, 1.4, 1);
    register('Alexander Column', c, 46);
    const arch = at(1080, -40, api.track.sample(1080).y); arch.rot -= Math.PI / 2;
    box(arch, 0, -arch.y / 2, 0, 16, arch.y + 0.3, 34, 'grey');
    for (const z of [-12, 12]) box(arch, 0, 9, z, 16, 18, 8, 'yellow');
    box(arch, 0, 20, 0, 17, 6, 33, 'yellow');
    for (const z of [-8, 8]) column(arch, -8.7, 0, z, 0.6, 16);
    for (let i = 0; i < 12; i++) {
      const t = i / 11 * Math.PI;
      box(arch, -8.8, 11 + Math.sin(t) * 6.5, Math.cos(t) * 7, 0.5, 1.6, 1.7, 'white');
    }
    box(arch, 0, 24, 0, 8, 1, 32, 'white');
    for (const z of [-7, -4, -1, 2, 5, 8]) { box(arch, -1, 26, z, 3.4, 1.3, 0.8, 'bronze'); figure(arch, -1.5, 26.5, z, 0.7); }
    figure(arch, 2, 27, 0, 1.8); register('General Staff Arch', arch, 26);
  }

  {
    const bank = at(1500, -300, 2), ahead = world(bank, 0, 0, 550);
    const a = { ...bank, x: ahead.x, z: ahead.z };
    box(a, 0, -0.5, 0, 125, 3, 210, 'grey');
    for (const x of [-52, 52]) box(a, x, 4, 0, 8, 8, 210, 'red');
    for (const z of [-100, 100]) box(a, 0, 4, z, 110, 8, 8, 'red');
    box(a, 0, 15, 0, 24, 30, 64, 'yellow');
    windows(a, -1, 24, 60, 3, 7);
    box(a, -5, 37, -18, 16, 18, 16, 'white');
    part(a, 'column', 'gold', -5, 51, -18, 11, 12, 11);
    part(a, 'cone', 'gold', -5, 86, -18, 3.5, 61, 3.5);
    figure(a, -5, 117, -18, 1.2, 'gold'); cross(a, -5, 120, -18, 1.5);
    register('Peter and Paul Cathedral', a, 120);
  }
  {
    const a = at(1850, 177, 2);
    box(a, 0, -0.5, 0, 130, 3, 160, 'grey');
    for (const z of [-49, 49]) {
      box(a, 0, 2, z, 12, 4, 12, 'grey');
      column(a, 0, 4, z, 2.2, 24, 'red');
      for (const y of [9, 16, 23]) for (const x of [-1, 1]) {
        box(a, x * 4, y, z, 6, 1.3, 2.2, 'bronze');
        part(a, 'cone', 'stone', x * 6, y + 0.7, z, 1.5, 2, 1.5, 'bronze');
      }
      part(a, 'cone', 'gold', 0, 29, z, 3.4, 2, 3.4);
      part(a, 'sphere', 'lampGlow', 0, 31, z, 1.1, 1.8, 1.1);
    }
    register('Rostral Columns', a, 30);
    const exchange = { ...a, ...{ x: world(a, -43, 0, 0).x, z: world(a, -43, 0, 0).z } };
    box(exchange, 0, 11, 0, 40, 22, 62, 'white');
    portico(exchange, 1, 25, 53, 3, 17, 10);
    box(exchange, 0, 24, 0, 49, 2, 65, 'white');
    register('Strelka Exchange', exchange, 25);
    const bridge = at(1700, 400, 3);
    for (const direction of [-1, 1]) {
      const leaf = { ...bridge, rot: bridge.rot + Math.PI / 2 };
      geo[`leaf${direction}`] = new THREE.BoxGeometry(28, 3, 100).rotateX(direction * 0.43);
      geo[`girder${direction}`] = new THREE.BoxGeometry(0.8, 4, 100).rotateX(direction * 0.43);
      part(leaf, `leaf${direction}`, 'stone', 0, 23, direction * 53, 1, 1, 1, 'bronze');
      for (const x of [-14, 14]) {
        part(leaf, `girder${direction}`, 'stone', x, 25, direction * 53, 1, 1, 1, 'bronze');
        for (let n = 0; n < 9; n++) {
          const z = direction * (8 + n * 10), y = 3 + (98 - Math.abs(z)) * 0.43;
          part(leaf, 'sphere', 'lampGlow', x, y, z, 0.45, 0.45, 0.45);
        }
      }
      box(leaf, 0, 0, direction * 103, 34, 6, 12, 'grey');
    }
    register('Raised Neva Bridge', bridge, 42);
  }

  {
    const a = at(3150, 110, 1);
    box(a, 0, 0.4, 0, 110, 3, 110, 'grey');
    box(a, 0, 20, 0, 67, 40, 67, 0xb1a38b);
    box(a, 0, 42, 0, 70, 4, 70, 'white');
    for (const side of [-1, 1]) {
      portico(a, side, 43, 43, 2, 23, 8, 'pink');
      const b = { ...a, rot: a.rot + Math.PI / 2 };
      portico(b, side, 43, 43, 2, 23, 8, 'pink');
    }
    for (const x of [-26, 26]) for (const z of [-26, 26]) {
      box(a, x, 48, z, 10, 12, 10, 'white'); dome(a, x, 54, z, 6.5, 8); cross(a, x, 64, z, 1.5);
    }
    part(a, 'column', 'stone', 0, 57, 0, 37, 27, 37, 0xb9aa8b);
    for (let i = 0; i < 24; i++) { const t = i * Math.PI / 12; column(a, Math.cos(t) * 20, 45, Math.sin(t) * 20, 0.8, 21, 'pink'); }
    dome(a, 0, 70, 0, 22, 24);
    part(a, 'column', 'gold', 0, 95, 0, 4, 5, 4); cross(a, 0, 100, 0, 1.7);
    register("St Isaac's Cathedral", a, 92);
  }

  // Continue the straight's world-space axis beyond the bend.
  {
    const straight = anchor(api, 550), p = world(straight, 0, 0, 580);
    const a = { ...straight, x: p.x, z: p.z, y: 1 };
    box(a, 0, -0.5, 0, 36, 1.4, 111, 'grey');
    box(a, 0, 10, 0, 35, 20, 110, 'yellow');
    box(a, 0, 25, 0, 20, 14, 20, 'white');
    for (const x of [-10.5, 10.5]) for (const z of [-7, -3, 3, 7]) column(a, x, 20, z, 0.45, 12);
    part(a, 'dome', 'gold', 0, 33, 0, 10, 7, 10);
    part(a, 'cone', 'gold', 0, 54, 0, 2.8, 30, 2.8);
    box(a, 0, 71, 0, 0.15, 5, 0.15, undefined, 'gold');
    box(a, 0, 72, 0, 0.7, 0.6, 3.2, undefined, 'gold');
    part(a, 'pediment', 'gold', 0, 73, 0, 0.15, 1.5, 1.6);
    register('Admiralty', a, 72);
  }

  {
    const a = at(4450, 26, api.track.sample(4450).y);
    box(a, 0, 3, 0, 18, 6, 26, 'cream'); box(a, 0, 6.5, 0, 21, 1, 30, 'white');
    windows(a, 1, 18, 26, 1, 4.8, 3);
    label(a, 'СПОРТИВНАЯ', 1, 9.5, 5.9, 0, 23, 1.1, '#174d7d', '#ffffff');
    box(a, 12, 5, -9, 0.25, 10, 0.25, 'bronze');
    label(a, 'М', 1, 12.1, 10, -9, 3.3, 3.3, '#eee5cd', '#d33027');
    register('Sportivnaya Metro', a, 10);
    const stadiumBank = at(4450, 300, 2), stadiumPoint = world(stadiumBank, 0, 0, 150);
    const stadium = { ...stadiumBank, x: stadiumPoint.x, z: stadiumPoint.z };
    part(stadium, 'column', 'stone', 0, -1, 0, 174, 2, 174, 'grey');
    part(stadium, 'column', 'stone', 0, 8, 0, 145, 20, 145, 0x2f6b98);
    part(stadium, 'column', 'stone', 0, 40, 0, 150, 50, 150, 0x2f6b98);
    dome(stadium, 0, 65, 0, 103, 20, 'trim');
    part(stadium, 'ring', 'stone', 0, 67, 0, 104, 100, 104, 0xabb7bf);
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; column(stadium, Math.cos(t) * 77, 0, Math.sin(t) * 77, 0.8, 110, 'white'); }
    register('Gazprom Arena', stadium, 80);
    const brewery = at(4750, -27, api.track.sample(4750).y);
    box(brewery, 0, 5, 0, 13, 10, 65, 'red');
    label(brewery, 'БАЛТИКА  •  САНКТ-ПЕТЕРБУРГ', -1, -6.8, 6.5, 0, 51, 3, '#19395e');
    for (const z of [-24, 24]) { part(brewery, 'column', 'stone', 4, 10, z, 4, 20, 4, 'grey'); part(brewery, 'dome', 'stone', 4, 20, z, 2, 1.5, 2, 'grey'); }
    register('Baltika Brewery', brewery, 12);
  }
  state.landmarks = placed;
  state.landmarkMeshes = batch.flush('stpetersburg-landmark');
}
