import { makeKit } from './kit.js';
import { buildPaving } from './paving.js';
import { buildStreetLife } from './street.js';
import { buildLocalAds } from './ads.js';
import { buildNeighbourhood } from './neighbourhood.js';
import { telavivBuildings } from '../../buildings/styles/telaviv.js';

export function buildBuildings(api) {
  const k = makeKit(api);
  const { THREE, track, HALF_W, rng, rand, box, face, cylinder, materials: m, color, reserved, anchor } = k;
  const detailed = telavivBuildings(api);
  let roadFront = false;
  const put = (...args) => { if (!roadFront) k.put(...args); };
  const blocks = [];
  const shopSites = [];
  function clear(b) {
    const axes = [b.rot, b.rot + Math.PI / 2];
    for (const other of blocks) {
      if (Math.hypot(b.x - other.x, b.z - other.z) > b.radius + other.radius + 1) continue;
      const separated = [...axes, other.rot, other.rot + Math.PI / 2].some(a => {
        const project = v => Math.abs(Math.cos(v.rot - a)) * v.w / 2 + Math.abs(Math.sin(v.rot - a)) * v.d / 2;
        return Math.abs((b.x - other.x) * Math.cos(a) - (b.z - other.z) * Math.sin(a)) > project(b) + project(other) + 1.3;
      });
      if (!separated) return false;
    }
    return true;
  }
  function rounded(path, inset = 0) {
    const a = 1 - inset, r = 0.65 - inset;
    path.moveTo(-a + r, -a); path.lineTo(a - r, -a);
    path.quadraticCurveTo(a, -a, a, -a + r); path.lineTo(a, a - r);
    path.quadraticCurveTo(a, a, a - r, a); path.lineTo(-a + r, a);
    path.quadraticCurveTo(-a, a, -a, a - r); path.lineTo(-a, -a + r);
    path.quadraticCurveTo(-a, -a, -a + r, -a);
    return path;
  }
  const slab = new THREE.ExtrudeGeometry(rounded(new THREE.Shape()), { depth: 1, bevelEnabled: false, curveSegments: 2 });
  slab.rotateX(-Math.PI / 2);
  const rim = rounded(new THREE.Shape()); rim.holes.push(rounded(new THREE.Path(), 0.12));
  const parapet = new THREE.ExtrudeGeometry(rim, { depth: 1, bevelEnabled: false, curveSegments: 2 });
  parapet.rotateX(-Math.PI / 2);
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.5, -0.7); archShape.lineTo(0.5, -0.7); archShape.lineTo(0.5, 0.2);
  archShape.absarc(0, 0.2, 0.5, 0, Math.PI, false); archShape.closePath();
  const archWindow = new THREE.ShapeGeometry(archShape, 5); archWindow.rotateY(Math.PI / 2);
  const palette = [0xf3efe2, 0xe3d9bd, 0xeeeae1, 0xd9cda8, 0xbfc4bd, 0xefe4c2];
  for (let row = 0; row < 3; row++) {
    for (let s = row * 7; s < track.length; s += row === 0 ? 18 : rand(17, 21)) {
      for (const side of [-1, 1]) {
        roadFront = row === 0;
        if (reserved(s, side, row === 0 ? 0 : 22) || (row > 0 && Math.floor(s / 180) % 3 === 1 && s % 180 < 8)) continue;
        const deck = Math.max(0, track.sample(s).y);
        const depth = row === 0 ? 10 : rand(10, 14);
        const setback = s >= 25 && s <= 725 ? 14 : 9;
        const offset = HALF_W + setback + 2 + depth / 2 + row * 23;
        const a = track.sample(s - 9, side * offset), c = track.sample(s + 9, side * offset);
        const width = row === 0 ? Math.max(8, Math.min(21, Math.hypot(a.x - c.x, a.z - c.z) - 3.5)) : rand(12, 16);
        const jaffa = row === 0 && s > 3830 && s < 4180;
        const floors = row === 0 ? Math.ceil(deck / 3.15) + (jaffa ? 3 : Math.floor(rand(5, 8))) : Math.floor(rand(3, 8));
        const h = floors * 3.15;
        const b = { ...anchor(s, side * offset), w: depth + 4, d: width + 0.6, h, shopY: deck };
        b.radius = Math.hypot(b.w, b.d) / 2;
        if (!clear(b) || !api.clearOfTrack(b.x, b.z, Math.min(depth, width) * 0.4)) continue;
        const corners = [-1, 1].flatMap(a => [-1, 1].map(c => new THREE.Vector3(a * b.w / 2, 0, c * b.d / 2)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rot).add(new THREE.Vector3(b.x, 0, b.z))));
        if (corners.some(p => !api.clearOfTrack(p.x, p.z, 0))) continue;
        blocks.push(b); api.addBuilding({ ...b, h: h + 2.5 });
        const tint = color(jaffa ? 0xc4ae85 : palette[Math.floor(rng() * palette.length)]), front = side * (depth / 2 + 0.04);
        put('plaster-bodies', box, m.plaster, b, [0, (h + 2.9) / 2, 0], [depth, h - 2.9, width], { color: tint });
        put('recessed-shops', box, m.dark, b, [-side * 0.8, 1.45, 0], [depth - 1.6, 2.9, width]);
        put('roof-caps', box, m.white, b, [0, h + 0.23, 0], [depth + 0.35, 0.46, width + 0.4]);
        if (row > 0) {
          for (let y = 4.2; y < h; y += 3.15) {
            put('rear-row-ribbons', face, m.warm, b, [front, y, 0], [0.08, 1.15, width * 0.85], { color: color(rng() < 0.5 ? 0x5e665f : 0xc6b58e) });
            put('rear-side-ribbons', box, m.glass, b, [0, y, width / 2 + 0.05], [depth * 0.75, 1.15, 0.08]);
          }
          continue;
        }
        const pilotis = false, curved = rng() < 0.65;
        for (let z = -width / 2 + 1; z < width / 2; z += 3.5) {
          if (pilotis) put('round-pilotis', cylinder, m.white, b, [front, 1.45, z], [0.23, 2.9, 0.23]);
          else {
            put('shop-windows', face, m.warm, b, [front + side * 0.06, deck + 1.4, z], [0.1, 2.35, 2.9]);
            put('shop-piers', box, m.white, b, [front + side * 0.12, deck + 1.45, z - 1.5], [0.22, 2.9, 0.2]);
          }
        }
        const awning = !pilotis && rng() < 0.5;
        shopSites.push({ ...b, s, side, depth, width, pilotis, awning });
        if (awning) put('shop-awnings', box, m.awning, b, [front + side * 0.8, deck + 2.65, 0], [1.9, 0.2, width * 0.75], { tilt: side * 0.14 });
        for (let floor = Math.max(1, Math.ceil(deck / 3.15) + 1); floor < floors; floor++) {
          const y = floor * 3.15;
          if (jaffa) {
            for (let z = -width / 2 + 2; z < width / 2 - 1; z += 3.5) put('jaffa-street-arches', archWindow, m.warm, b, [front + side * 0.12, y + 1.3, z], [1, 1.3, 1.3]);
            put('jaffa-street-courses', box, m.white, b, [front, y, 0], [0.15, 0.14, width]);
            continue;
          }
          for (let col = 0; col < 3; col++) {
            const lit = rng() < 0.55;
            put(lit ? 'warm-ribbons' : 'dark-ribbons', face, lit ? m.warm : m.glass, b, [front, y + 1.4, (col - 1) * width * 0.29], [0.1, 1.3, width * 0.28]);
            if (rng() < 0.24) put('roller-shutters', box, m.metal, b, [front + side * 0.09, y + 1.7, (col - 1) * width * 0.29], [0.12, 0.9, width * 0.28], { color: color(rng() < 0.5 ? 0xc3cbc1 : 0x8ca99b) });
          }
          if (curved) {
            put('rounded-shadow-lines', box, m.dark, b, [front + side * 0.1, y - 0.15, 0], [4.5, 0.14, width]);
            put('rounded-balcony-slabs', slab, m.white, b, [front + side * 0.1, y, 0], [2.5, 0.17, width / 2 + 0.5]);
            put('rounded-solid-parapets', parapet, m.white, b, [front + side * 0.1, y + 0.17, 0], [2.5, 0.65, width / 2 + 0.5]);
          } else {
            put('square-slabs', box, m.white, b, [front + side * 0.65, y, 0], [2.7, 0.2, width + 0.3]);
            put('square-parapets', box, m.white, b, [front + side * 1.95, y + 0.48, 0], [0.18, 0.8, width + 0.3]);
          }
        }
        const z = -width * 0.35;
        put('stairwell-frame', box, m.white, b, [front + side * 0.1, h / 2, z], [0.3, h - 0.4, 1.2]);
        put('thermometer', face, m.warm, b, [front + side * 0.3, h / 2, z], [0.08, h - 1.5, 0.58]);
        put('roof-panels', box, m.glass, b, [0, h + 0.9, 0], [2.5, 0.12, 2], { tilt: 0.4 });
        put('roof-tanks', cylinder, m.white, b, [1.4, h + 1.35, 0], [0.48, 1.9, 0.48], { tilt: Math.PI / 2 });
        put('roof-ac', box, m.metal, b, [-2, h + 0.6, 2], [1.2, 0.7, 0.8]);
        detailed.add({ ...b, s, side, depth, width, floors, deck, jaffa, tint, curved, awning });
      }
    }
  }
  detailed.flush();
  warmSkyline(k);
  buildPaving(k);
  buildStreetLife(k);
  buildNeighbourhood(k, shopSites);
  buildLocalAds(api, shopSites);
  k.flush();
}

function warmSkyline(k) {
  const { materials: m, put, box, blob, anchor, rng } = k;
  for (const mesh of k.scene.children) {
    if (mesh.geometry?.type !== 'CylinderGeometry' || mesh.geometry.parameters.radiusTop < 2000 || !mesh.material.map) continue;
    const old = mesh.material.map, image = old.image;
    const texture = k.makeCanvasTexture(image.width, image.height, ctx => {
      ctx.drawImage(image, 0, 0);
      const p = ctx.getImageData(0, 0, image.width, image.height);
      for (let i = 0; i < p.data.length; i += 4) {
        const v = p.data[i] * 0.3 + p.data[i + 1] * 0.59 + p.data[i + 2] * 0.11;
        p.data[i] = v; p.data[i + 1] = v * 0.85; p.data[i + 2] = v * 0.65;
      }
      ctx.putImageData(p, 0, 0);
    });
    texture.wrapS = old.wrapS; texture.wrapT = old.wrapT; texture.repeat.copy(old.repeat);
    mesh.material.map = texture; mesh.material.color.set(0xc9bca7); old.dispose();
  }
  for (const [s, side, h] of [[350, 1, 92], [700, -1, 125], [1300, 1, 86], [2100, -1, 110], [2750, 1, 130], [4600, -1, 95]]) {
    if (s === 700 && side < 0) continue;
    const b = anchor(s, side * 180);
    if (!k.clearOfTrack(b.x, b.z, 22)) continue;
    k.addBuilding({ ...b, w: 22, d: 26, h });
    put('tower-bodies', box, m.glass, b, [0, h / 2, 0], [22, h, 26]);
    for (let y = 5; y < h; y += 4.5) for (const sign of [-1, 1]) {
      put('tower-floor-lines', box, m.metal, b, [0, y, sign * 13.05], [22, 0.17, 0.1]);
      for (let x = -8; x <= 8; x += 4) if (rng() < 0.4) put('tower-lit-grid', box, m.warm, b, [x, y + 1.6, sign * 13.15], [2.3, 1.8, 0.1]);
    }
    put('aircraft-beacons', blob, m.red, b, [0, h + 0.5, 0], [0.38, 0.38, 0.38]);
  }
}
