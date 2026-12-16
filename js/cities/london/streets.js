import { londonFrontages } from '../../buildings/styles/london.js';

const districts = new WeakMap();

function meshBatch(api, name, material) {
  const T = api.THREE, positions = [], uvs = [], colors = [];
  return {
    quad(points, uv = [0, 0, 1, 1], color = 0xffffff) {
      const c = new T.Color(color), corners = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        positions.push(...points[i].toArray()); uvs.push(...corners[i]); colors.push(c.r, c.g, c.b);
      }
    },
    flush() {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, api.fogMaterial(material)); mesh.name = name; api.scene.add(mesh);
    },
  };
}

function shopAtlas(api) {
  const shops = [
    ['PRET A MANGER', '#74212c', 'ORGANIC COFFEE · FRESHLY MADE'], ['Boots', '#173a71', 'PHARMACY · HEALTH & BEAUTY'],
    ['COSTA COFFEE', '#6e252b', 'HANDCRAFTED COFFEE'], ['TESCO EXPRESS', '#254c8a', 'OPEN LATE · EVERY DAY'],
    ['LADBROKES', '#a9242b', 'SPORTS · LIVE HERE'], ['LONDON NEWS', '#264740', 'OYSTER · PAPERS · MAGAZINES'],
    ['THE RED LION', '#153b30', 'FREE HOUSE · ALES & KITCHEN'], ['FISH & CHIPS', '#17384d', 'TRADITIONAL · FRESHLY COOKED'],
    ['SOHO KEBAB', '#8b302b', 'GRILL · TAKEAWAY · OPEN LATE'], ['BREAD & BUTTER', '#395948', 'BAKERY · SANDWICHES · COFFEE'],
    ['CHEMIST', '#285b43', 'PRESCRIPTIONS · PHARMACY'], ['OYSTER & NEWS', '#254c78', 'TRAVEL CARDS · CONFECTIONERY'],
    ['THE CROWN', '#312c26', 'LONDON ALES · EST. 1849'], ['M&S FOOD', '#263d34', 'THIS IS NOT JUST FOOD'],
    ['WESTMINSTER TEA', '#3d5749', 'TEA ROOM · CAKES · BREAKFAST'], ['Sainsbury’s Local', '#a94a1b', 'GOOD FOOD · OPEN LATE'],
  ];
  return api.makeCanvasTexture(2048, 2048, c => {
    shops.forEach(([name, color, line], i) => {
      const x = i % 4 * 512, y = Math.floor(i / 4) * 512;
      c.save(); c.translate(x, y);
      c.fillStyle = i % 3 ? '#bbaf98' : '#785346'; c.fillRect(0, 0, 512, 512);
      if (i % 3 === 0) {
        c.strokeStyle = '#463c36'; c.lineWidth = 1;
        for (let yy = 0; yy < 382; yy += 8) for (let xx = yy % 16 ? -16 : 0; xx < 512; xx += 32) c.strokeRect(xx, yy, 32, 8);
      }
      for (const yy of [35, 145, 255]) for (const xx of [42, 174, 306, 438]) {
        c.fillStyle = '#e1d6bc'; c.fillRect(xx - 24, yy - 4, 58, 91);
        c.fillStyle = (i + xx + yy) % 5 < 2 ? '#ddbe80' : '#24333c'; c.fillRect(xx - 18, yy + 2, 46, 76);
        c.fillStyle = '#b8ad99'; c.fillRect(xx + 3, yy + 2, 3, 76); c.fillRect(xx - 18, yy + 36, 46, 4);
        c.fillStyle = '#eee0c2'; c.fillRect(xx - 29, yy + 79, 68, 6);
      }
      for (const xx of [0, 505]) { c.fillStyle = '#d5c7ac'; c.fillRect(xx, 0, 7, 512); }
      for (const yy of [12, 132, 242, 357]) { c.fillStyle = '#d6c9af'; c.fillRect(0, yy, 512, 5); c.fillStyle = '#736e62'; c.fillRect(0, yy + 5, 512, 2); }
      c.fillStyle = color; c.fillRect(0, 374, 512, 138);
      c.fillStyle = '#d6b974'; c.fillRect(8, 379, 496, 2); c.fillRect(8, 415, 496, 2);
      c.fillStyle = '#fff2ce'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `bold ${name.length > 15 ? 25 : 31}px Georgia`; c.fillText(name, 256, 398, 480);
      for (const xx of [15, 180, 345]) {
        c.fillStyle = '#cfb983'; c.fillRect(xx, 426, 152, 66);
        const g = c.createLinearGradient(xx, 426, xx, 492); g.addColorStop(0, '#a79a70'); g.addColorStop(1, '#334343');
        c.fillStyle = g; c.fillRect(xx + 4, 430, 144, 59);
        c.fillStyle = '#e9ce8d'; c.fillRect(xx + 13, 434, 125, 2);
        c.fillStyle = '#efe0b5'; c.font = '12px sans-serif'; c.fillText(xx === 180 ? 'WELCOME' : 'OPEN', xx + 76, 469);
        c.fillStyle = '#c5b68b'; c.fillRect(xx + 73, 430, 3, 59);
      }
      c.fillStyle = '#d4bc89'; c.font = '11px sans-serif'; c.fillText(line, 256, 505, 470);
      c.restore();
    });
  });
}

export function buildStreets(api, k, reservations) {
  const T = api.THREE, length = api.track.length;
  const rivers = reservations.slice(0, 3).map(q => ({ side: q.side, from: q.s - 340, to: q.s + 150 }));
  const riverAt = (s, side) => rivers.some(q => q.side === side && s >= q.from && s < q.to);
  districts.set(api.scene, { riverAt });
  const map = shopAtlas(api); map.anisotropy = 4;
  const frontages = londonFrontages(api, map, reservations), plots = new Map();
  const styles = [0, 1, 3, 1, 2, 0, 1, 3, 1, 1];
  let plotIndex = 0;
  const surfaces = meshBatch(api, 'london-continuous-paving-and-local-lanes', new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }));
  const waterMap = api.makeCanvasTexture(512, 128, c => {
    c.fillStyle = '#142e3d'; c.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 5 === 0 ? '#a28d543d' : '#829eae26';
      c.fillRect((i * 73) % 512, (i * 43) % 128, 4 + i % 31, 0.6);
    }
  });
  const water = meshBatch(api, 'london-thames-ribbons', new T.MeshStandardMaterial({ map: waterMap, color: 0x7394aa, roughness: 0.3, metalness: 0.35, side: T.DoubleSide }));
  const point = (s, d, y = 0) => api.track.sample(s, d).add(new T.Vector3(0, y, 0));
  function strip(batch, a, b, d0, d1, y, color) {
    batch.quad([point(a, d0, y), point(b, d0, y), point(b, d1, y), point(a, d1, y)], undefined, color);
  }
  const count = Math.ceil(length / 9), step = length / count;
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const a = i * step, b = (i + 1) * step, s = (a + b) / 2, rot = api.track.headingAt(s);
    strip(surfaces, a, b, side * 13.6, side * 19.3, 0.02, 0x353b3e);
    strip(surfaces, a, b, side * 19.3, side * 23.5, 0.12, 0x8b8d86);
    strip(surfaces, a, b, side * 19.3, side * 19.6, 0.15, 0xc4c0ae);
    strip(surfaces, a, b, side * 14.1, side * 14.2, 0.045, 0xbda755);
    strip(surfaces, a, b, side * 14.45, side * 14.55, 0.045, 0xbda755);
    for (const at of [a, s]) strip(surfaces, at, at + 0.045, side * 19.6, side * 23.5, 0.135, 0x6b716e);
    if (riverAt(s, side)) {
      plots.delete(side);
      strip(water, a, b, side * 24, side * 121, 0.03);
      const p = point(s, side * 23.4, 0.7), pa = point(a, side * 23.4), pb = point(b, side * 23.4);
      k.part('stone', p.toArray(), [1, 1.4, pa.distanceTo(pb) + 0.2], rot);
      k.part('trim', point(s, side * 23.4, 1.45).toArray(), [1.25, 0.2, pa.distanceTo(pb) + 0.3], rot);
      k.part('rail', point(s, side * 23.4, 2.1).toArray(), [pa.distanceTo(pb) + 0.3, 1.2, 1], rot + side * Math.PI / 2, 0, 'plane');
      k.part('stone', point(a, side * 23.4, 1.5).toArray(), [0.7, 3, 0.7], rot);
      if (i % 3 === 0) for (let j = 0; j < 6; j++) {
        const p = point(s + Math.sin(j * 2) * 0.5, side * (29 + j * 9), 0.02);
        k.part('lit', p.toArray(), [0.12 + j * 0.06, 0.015, 1.8 - j * 0.18], rot);
      }
      continue;
    }
    const cell = Math.floor(i / 2 + (side > 0 ? 5 : 0)) % 16;
    let h = 15 + Math.floor(i / 4 + (side + 1) * 2) % 3 * 2;
    if (s > 640 && s < 830 && side === reservations[3].side) h = 9;
    let plot = plots.get(side);
    const bin = Math.floor(s / 200), low = h === 9;
    if (!plot || i >= plot.end || plot.bin !== bin || plot.low !== low) {
      const seed = i * 13 + (side > 0 ? 7 : 0), width = 1 + (Math.floor(i / 3) + (side > 0 ? 2 : 0)) % 4;
      plot = { start: i, end: i + width, bin, low, seed, style: styles[plotIndex++ % styles.length], h: low ? 9 : 14 + seed % 5 * 2 };
      plots.set(side, plot); frontages.plot(plot.style);
    }
    frontages.segment({ a, b, side, cell, h: plot.h, style: plot.style, seed: plot.seed,
      plotStart: i === plot.start, plotEnd: i === plot.end - 1 });
    const faceLength = point(a, side * 23.5).distanceTo(point(b, side * 23.5));
    const p = point(s, side * 31);
    api.addBuilding({ x: p.x, z: p.z, w: 15.5, d: faceLength, h, rot });
  }
  frontages.finish(); surfaces.flush(); water.flush();
}

export function buildStreetLife(api, k, labels) {
  const T = api.THREE, riverAt = districts.get(api.scene).riverAt;
  for (let s = 0; s < api.track.length; s += 24) for (const side of [-1, 1]) {
    const p = api.track.sample(s, side * 20), rot = api.track.headingAt(s);
    const at = (x, y, z) => new T.Vector3(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), rot).add(p);
    const part = (key, pos, size, shape = 'box') => k.part(key, at(...pos).toArray(), size, rot, 0, shape);
    part('iron', [0, 3.9, 0], [0.15, 7.8, 0.15]);
    part('gold', [0, 7.7, 0], [0.38, 0.15, 0.38]);
    part('lit', [0, 7.95, 0], [0.5, 0.65, 0.5]); part('iron', [0, 8.4, 0], [0.7, 0.2, 0.7]);
    part('iron', [0, 0.45, 3], [0.13, 0.9, 0.13]); part('white', [0, 0.65, 3], [0.15, 0.12, 0.15]);
    if (Math.round(s / 24) % 2 === 0) {
      part('iron', [-side, 0.6, 4], [0.65, 1.2, 0.65]); part('gold', [-side, 1.15, 4], [0.72, 0.12, 0.72]);
      part('bark', [-side * 1.2, 3, 8], [0.4, 6, 0.4]);
      part('leaves', [-side * 1.2, 7.4, 8], [5.2, 4.8, 5.2], 'sphere');
      part('leaves', [-side * 1.2 + 1, 8.5, 8], [4, 4, 4], 'sphere');
    }
    if (Math.round(s / 24) % 6 === 2) {
      part('red', [0, 1, -6], [0.7, 2, 0.7], 'cylinder'); part('iron', [0, 1.45, -6.35], [0.35, 0.12, 0.03]);
      part('iron', [-side, 1.6, -8], [0.14, 3.2, 0.14]);
      labels.add(at(-side, 3.2, -8), 2.3, 1.8, rot + side * Math.PI / 2, 0);
      labels.add(at(-side, 3.2, -8), 2.3, 1.8, rot - side * Math.PI / 2, 0);
      if (!riverAt(s, side)) {
        part('iron', [-side * 1.7, 0.2, -9], [2.6, 0.4, 3.5]);
        for (const z of [-10.5, -7.5]) part('iron', [-side * 2.9, 0.8, z], [0.08, 1.3, 0.08]);
        part('iron', [-side * 2.9, 1.4, -9], [0.08, 0.1, 3.5]);
      }
    }
    if (Math.round(s / 24) % 8 === 4) {
      for (const z of [-2.5, 2.5]) part('iron', [-side, 1.4, z], [0.12, 2.8, 0.12]);
      part('glass', [-side * 2.2, 1.5, 0], [0.08, 2.7, 5.3]); part('roof', [-side, 2.9, 0], [2.8, 0.2, 5.7]);
      part('red', [-side, 0.6, 0], [1, 0.15, 4.4]); part('red', [0, 3.5, 3], [0.45, 0.8, 0.13]);
    }
    if (Math.round(s / 24) % 12 === 5 && !riverAt(s, side)) {
      part('iron', [-side * 2.6, 4.7, 0], [1.8, 0.1, 0.1]);
      labels.add(at(-side * 2.1, 4.1, 0), 1.4, 1.3, rot, 1);
      labels.add(at(-side * 2.1, 4.1, 0), 1.4, 1.3, rot + Math.PI, 1);
    }
    if (side > 0 && Math.round(s / 24) % 4 === 1) {
      part(Math.round(s / 24) % 3 ? 'blue' : 'white', [1.4, 0.85, 10], [1.8, 1.4, 4.1]);
      part('glass', [1.4, 1.5, 10], [1.83, 0.55, 2.6]);
      part('roof', [1.4, 1.82, 10], [1.85, 0.12, 2.7]);
      for (const z of [8.7, 11.3]) part('iron', [1.4, 0.4, z], [2, 0.7, 0.7]);
    }
  }
  // Pedestrian crossings are confined to the separated local lanes.
  for (let s = 120; s < api.track.length; s += 310) for (const side of [-1, 1]) {
    const rot = api.track.headingAt(s);
    for (let z = -3; z <= 3; z++) {
      const p = api.track.sample(s + z, side * 16.7);
      k.part('white', [p.x, p.y + 0.06, p.z], [4.8, 0.025, 0.5], rot);
    }
    for (const d of [14, 19.4]) {
      const p = api.track.sample(s, side * d);
      k.part('iron', [p.x, p.y + 1.5, p.z], [0.12, 3, 0.12]);
      for (const y of [0.7, 1.5, 2.3]) k.part('white', [p.x, p.y + y, p.z], [0.14, 0.35, 0.14]);
      k.part('lit', [p.x, p.y + 3.1, p.z], [0.5, 0.5, 0.5], 0, 0, 'sphere');
    }
  }
  const moving = [];
  for (let i = 0; i < 12; i++) {
    const g = new T.Group(), bus = i % 4 === 0, box = new T.BoxGeometry(1, 1, 1);
    g.name = bus ? 'london-local-moving-bus' : 'london-local-moving-cab';
    const body = api.fogMaterial(new T.MeshStandardMaterial({ color: bus ? 0xa4222a : 0x192329, roughness: 0.65 }));
    const glass = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x697d81, emissive: 0x8b825b, emissiveIntensity: 0.35 }));
    const tyre = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x101519 }));
    const add = (mat, p, size) => { const m = new T.Mesh(box, mat); m.position.set(...p); m.scale.set(...size); g.add(m); };
    add(body, [0, bus ? 2.1 : 0.85, 0], [bus ? 2.4 : 1.85, bus ? 4.1 : 1.4, bus ? 8 : 4]);
    for (const y of bus ? [1.9, 3.3] : [1.4]) add(glass, [0, y, 0], [bus ? 2.43 : 1.87, bus ? 0.85 : 0.55, bus ? 6.8 : 2.7]);
    if (!bus) add(body, [0, 1.76, 0], [1.85, 0.16, 2.8]);
    for (const z of [-1, 1]) add(tyre, [0, 0.4, z * (bus ? 2.5 : 1.2)], [bus ? 2.6 : 2.05, 0.75, 0.75]);
    api.scene.add(g); moving.push({ g, bus, s: i * api.track.length / 12, side: i % 2 ? 1 : -1, speed: bus ? 5 : 7 });
  }
  const update = dt => {
    for (const car of moving) {
      const next = (car.s + dt * car.speed * car.side + api.track.length) % api.track.length;
      const p = api.track.sample(next, car.side * 16.8);
      const heading = api.track.headingAt(next) + (car.side < 0 ? Math.PI : 0);
      const safe = [-1, 1].every(x => [-1, 1].every(z => {
        const corner = new T.Vector3(x * (car.bus ? 1.3 : 1.03), 0, z * (car.bus ? 4 : 2)).applyAxisAngle(new T.Vector3(0, 1, 0), heading).add(p);
        return Math.abs(api.track.project(corner).d) > api.HALF_W + 0.5;
      }));
      car.s = next; car.g.position.copy(p); car.g.rotation.y = heading; car.g.visible = safe;
    }
  };
  update(0);
  return update;
}
