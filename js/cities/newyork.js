import { theme as boston } from './boston.js';
import musicModule from '../music/newyork.js';
import { buildFrontage } from './newyork/frontage.js';

export { musicModule };

export const theme = {
  ...boston,
  id: 'newyork', label: 'NEW YORK', kanji: 'ニューヨーク',
  subtitle: 'MIDNIGHT IN MANHATTAN · NEW YORK',
  fog: { color: 0x24303d, density: 0.00038 },
  light: { ...boston.light, hemiI: 0.86, moonI: 0.95, exposure: 1.05 },
  bloom: { strength: 0.19, radius: 0.12, threshold: 1.5 },
  buildings: { ...boston.buildings, neon: 0, style: 'midtown' },
  signs: { words: ['BROADWAY', '7 AVENUE', 'WEST 42 ST', 'DELI & GROCERY', 'PIZZA', 'SUBWAY', 'NEW YORK', '24 HOUR'], style: 'backlit', density: 0.12 },
  ads: { region: 'newyork', density: 0.24, intensity: 0.8, screenIntensity: 0.95, featuredStart: false },
  landmarks: 'newyork', landmarkConfig: {}, music: 'newyork', plate: 'ny',
  ui: { accent: '#d6a445', secondary: '#b2c2cc', highlight: '#f1dbad', deep: '#18232f' },
};

export const ads = [
  { brand: 'Coca-Cola', product: 'ICE COLD', line: 'Taste the feeling.', kind: 'bottle', bg: '#ad1823', accent: '#ffffff', ink: '#ffffff' },
  { brand: "M&M’s", product: 'CHOCOLATE CANDIES', line: 'A little colorful fun.', kind: 'snack', bg: '#e9bc22', accent: '#733625', ink: '#33231b' },
  { brand: "HERSHEY’S", product: 'MILK CHOCOLATE', line: 'The sweet side of the city.', kind: 'snack', bg: '#38221e', accent: '#d3c5b5', ink: '#fff3df' },
  { brand: 'NIKE', product: 'JUST DO IT.', line: 'Own the night.', kind: 'shoe', bg: '#202426', accent: '#faf5e8', ink: '#ffffff' },
  { brand: 'SAMSUNG', product: 'GALAXY', line: 'A brighter view.', kind: 'phone', bg: '#17334e', accent: '#82b7d7', ink: '#ffffff' },
  { brand: 'BROADWAY', product: 'MIDNIGHT RHAPSODY', line: 'A new musical · Tonight at 8', kind: 'package', bg: '#241f35', accent: '#edbf67', ink: '#fff0cc' },
  { brand: 'NYC DELI', product: 'OPEN 24 HOURS', line: 'Bagels · Coffee · Sandwiches', kind: 'coffee', bg: '#234c36', accent: '#e4c37a', ink: '#fff5df' },
  { brand: 'JOE’S PIZZA', product: 'NEW YORK SLICES', line: 'Hot from the oven.', kind: 'package', bg: '#8b2a24', accent: '#e8c991', ink: '#fff7e9' },
];

const sites = [
  { name: 'Empire State Building', view: 3600, ahead: 1250, lateral: 0, r: 55 },
  { name: 'Chrysler Building', view: 1000, ahead: 900, lateral: -100, r: 48 },
  { name: 'Flatiron Building', view: 2250, faceView: 2250, ahead: 260, lateral: 0, r: 45, block: 145 },
  { name: 'Brooklyn Bridge', view: 3000, ahead: 450, lateral: 120, angle: 0.7, r: 185 },
];

function viewStart(api, point, height) {
  const T = api.THREE, camera = new T.PerspectiveCamera(62, 1.6, 0.1, 4000);
  let best = { s: 0, score: Infinity };
  for (let s = 0; s < api.track.length; s += 25) {
    const p = api.track.sample(s, 4.5), h = api.track.headingAt(s);
    const f = new T.Vector3(Math.sin(h), 0, Math.cos(h));
    camera.position.copy(p).addScaledVector(f, -14); camera.position.y += 5.5;
    const look = p.clone().addScaledVector(f, 10); look.y += 1.1;
    camera.lookAt(look); camera.updateMatrixWorld();
    const base = point.clone().add(new T.Vector3(0, 5, 0)).project(camera);
    const top = point.clone().add(new T.Vector3(0, height, 0)).project(camera);
    if (base.z > 1 || top.z > 1 || base.z < -1) continue;
    const clipping = Math.max(0, Math.abs(top.x) - 0.75) + Math.max(0, top.y - 0.85) + Math.max(0, -base.y - 0.85);
    const score = clipping * 20 + Math.abs(top.x) * 0.5 + Math.abs(top.y - 0.3) + camera.position.distanceTo(point) / 5000;
    if (score < best.score) best = { s, score };
  }
  return best.s;
}

function sitePoint(api, site) {
  if (site.ahead) {
    const h = api.track.headingAt(site.view), T = api.THREE;
    for (let ahead = site.ahead; ahead < site.ahead + 600; ahead += 20) {
      const p = api.track.sample(site.view).addScaledVector(new T.Vector3(Math.sin(h), 0, Math.cos(h)), ahead)
        .addScaledVector(new T.Vector3(-Math.cos(h), 0, Math.sin(h)), site.lateral);
      p.y = 0;
      if (api.clearOfTrack(p.x, p.z, site.r)) return p;
    }
    throw new Error(`No clear footprint for ${site.name}`);
  }
  for (let off = site.off; off < site.off + 600; off += 12) {
    const p = api.track.sample(site.s, site.side * off);
    if (api.clearOfTrack(p.x, p.z, site.r)) return p;
  }
  throw new Error(`No clear footprint for ${site.name}`);
}

function kit(api, prefix) {
  const { THREE: T } = api, buckets = new Map();
  const box = new T.BoxGeometry(1, 1, 1);
  const materials = {
    stone: new T.MeshStandardMaterial({ color: 0xb6ab98, roughness: 0.86 }),
    trim: new T.MeshStandardMaterial({ color: 0xc7bdac, roughness: 0.65 }),
    iron: new T.MeshStandardMaterial({ color: 0x30363a, metalness: 0.65, roughness: 0.5 }),
    glass: new T.MeshStandardMaterial({ color: 0x23394a, metalness: 0.6, roughness: 0.3 }),
    warm: new T.MeshStandardMaterial({ color: 0xe6c995, emissive: 0xffcf89, emissiveIntensity: 0.65 }),
    white: new T.MeshStandardMaterial({ color: 0xc8d7dc, emissive: 0xb9d4e5, emissiveIntensity: 0.7 }),
    wood: new T.MeshStandardMaterial({ color: 0x665144, roughness: 0.96 }),
    yellow: new T.MeshStandardMaterial({ color: 0xe5a918, roughness: 0.4, metalness: 0.25 }),
    green: new T.MeshStandardMaterial({ color: 0x26915d, emissive: 0x29bd68, emissiveIntensity: 0.65 }),
  };
  Object.values(materials).forEach(m => api.fogMaterial(m));
  function add(kind, p, scale, rot = 0, geometry = box, color) {
    const key = `${kind}-${geometry.uuid}`;
    if (!buckets.has(key)) buckets.set(key, { kind, geometry, entries: [] });
    buckets.get(key).entries.push({ position: p, scale, rot, color });
  }
  function local(kind, root, p, scale, geometry = box, color) {
    const v = new T.Vector3(...p).applyAxisAngle(new T.Vector3(0, 1, 0), root.rot).add(root.p);
    add(kind, v.toArray(), scale, root.rot, geometry, color);
  }
  function flush() {
    for (const [key, b] of buckets) api.addOrientedInstances(b.geometry, materials[b.kind], b.entries.map(e => ({ ...e, x: e.position[0], z: e.position[2], position: [0, e.position[1], 0] })), `${prefix}-${key}`);
  }
  return { T, box, materials, add, local, flush };
}

function facadeTexture(api, brick) {
  const height = brick ? 192 : 1024;
  return api.makeCanvasTexture(256, height, ctx => {
    ctx.fillStyle = brick ? '#624338' : '#53616b'; ctx.fillRect(0, 0, 256, height);
    if (brick) {
      ctx.strokeStyle = '#887061'; ctx.lineWidth = 1;
      for (let y = 0; y < height; y += 8) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
        for (let x = (y % 16 ? 0 : 16); x < 256; x += 32) ctx.strokeRect(x, y, 32, 8);
      }
    }
    for (let y = 10; y < height; y += 32) for (let x = 8; x < 256; x += 32) {
      ctx.fillStyle = '#242c33'; ctx.fillRect(x - 2, y - 2, 20, 25);
      ctx.fillStyle = ((x * 7 + y * 3) % 11 < 6) ? '#d0b78b' : '#35404a';
      ctx.fillRect(x, y, 16, 21);
      ctx.fillStyle = '#55534e'; ctx.fillRect(x + 7, y, 2, 21); ctx.fillRect(x, y + 10, 16, 2);
    }
  });
}

export function buildBuildings(api) {
  const k = kit(api, 'ny-architecture'), { T } = k;
  let groundY = -0.02;
  for (let s = 0; s < api.track.length; s += 2) groundY = Math.min(groundY, api.track.sample(s).y - 0.15);
  api.scene.userData.newyorkGroundY = groundY;
  api.scene.traverse(object => {
    if (object.geometry?.type === 'PlaneGeometry' && object.geometry.parameters.width === 9000) object.position.y = groundY;
    if (object.geometry?.type !== 'CylinderGeometry' || object.geometry.parameters.radiusTop < 2000) return;
    const old = object.material.map;
    const map = api.makeCanvasTexture(2048, 512, ctx => {
      for (let x = 0; x < 2048; x += 48) {
        const h = 90 + api.rng() * 290;
        ctx.fillStyle = '#202933'; ctx.fillRect(x, 512 - h, 43, h);
        for (let y = 518 - h; y < 508; y += 11) for (let wx = x + 5; wx < x + 40; wx += 8) {
          if (api.rng() < 0.5) { ctx.fillStyle = api.rng() < 0.7 ? '#b4a182' : '#8299a5'; ctx.fillRect(wx, y, 3, 4); }
        }
      }
    });
    map.wrapS = T.RepeatWrapping; map.repeat.copy(old.repeat);
    object.material.map = map; object.material.color.set(0x84919c); object.material.needsUpdate = true; old.dispose();
  });
  for (const [name, brick] of [['brick', true], ['tower', false]]) {
    const map = facadeTexture(api, brick);
    k.materials[name] = api.fogMaterial(new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: brick ? 0.16 : 0.28, roughness: brick ? 0.9 : 0.5, metalness: brick ? 0 : 0.3 }));
  }
  const reserved = sites.map((s, i) => {
    const p = sitePoint(api, s);
    return { p, r: s.block || s.r, view: s.faceView ?? s.view ?? viewStart(api, p, [394, 318, 87, 87][i]) };
  });
  api.scene.userData.newyorkViews = Object.fromEntries(sites.map((s, i) => [s.name, reserved[i].view]));
  api.scene.userData.newyorkFraming = reserved.map((site, i) => ({ point: site.p, view: site.view, radius: sites[i].r }));
  const occupied = [...reserved];
  const tank = new T.CylinderGeometry(2.2, 2.2, 4.5, 12);
  const lid = new T.ConeGeometry(2.5, 1.1, 12);
  for (let s = 0; s < api.track.length; s += 30) for (const side of [-1, 1]) {
    for (const row of [1]) {
      const times = s > 80 && s < 380;
      const p = api.track.sample(s, side * (row ? 100 : 34));
      const w = row ? 32 : 18, d = row ? 30 : 23;
      const r = Math.hypot(w, d) / 2;
      if (!api.clearOfTrack(p.x, p.z, r) || occupied.some(b => Math.hypot(b.p.x - p.x, b.p.z - p.z) < b.r + r)) continue;
      if (!times && sites.some((site, index) => {
        const eye = api.track.sample(reserved[index].view);
        const target = reserved[index].p, dx = target.x - eye.x, dz = target.z - eye.z;
        const t = Math.max(0, Math.min(1, ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / (dx * dx + dz * dz)));
        return t > 0 && t < 1 && Math.hypot(p.x - eye.x - dx * t, p.z - eye.z - dz * t) < r + (index === 3 ? 140 : 70);
      })) continue;
      occupied.push({ p, r });
      const tower = row || times, h = tower ? 65 + api.rng() * (row ? 115 : 35) : 17 + Math.floor(api.rng() * 3) * 3.4;
      const root = { p: new T.Vector3(p.x, 0, p.z), rot: api.track.headingAt(s) };
      api.addBuilding({ x: p.x, z: p.z, w, d, h, rot: root.rot });
      k.local(tower ? 'tower' : 'brick', root, [0, h / 2, 0], [w, h, d]);
      k.local('trim', root, [0, h, 0], [w + 0.8, 0.7, d + 0.8]);
      k.local('stone', root, [0, 1.3, 0], [w + 0.4, 2.6, d + 0.4]);
      k.local('stone', root, [0, groundY / 2, 0], [w, -groundY, d]);
      if (!tower) {
        const face = side * (w / 2 + 0.8);
        for (let y = 5; y < h; y += 3.4) {
          k.local('iron', root, [face, y, 0], [1.6, 0.12, 7]);
          k.local('iron', root, [face + side * 0.7, y + 0.6, 0], [0.08, 1.2, 7]);
          for (let z = -3.4; z <= 3.4; z += 0.7) k.local('iron', root, [face + side * 0.7, y + 0.5, z], [0.07, 1, 0.07]);
          for (let t = 0; t < 11; t++) k.local('iron', root, [face, y - t * 0.3, -2.5 + t * 0.45], [1.1, 0.1, 0.5]);
        }
        if (Math.floor(s / 30) % 3 === 0) {
          k.local('wood', root, [0, h + 5.2, 0], [1, 1, 1], tank);
          k.local('iron', root, [0, h + 8, 0], [1, 1, 1], lid);
          for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) k.local('iron', root, [x, h + 1.6, z], [0.18, 3.2, 0.18]);
        }
      }
      if (times && !row) {
        for (let level = 0; level < 4; level++) {
          const center = new T.Vector3(side * (w / 2 + 0.3), 9 + level * 13, 0).applyAxisAngle(new T.Vector3(0, 1, 0), root.rot).add(root.p);
          const right = new T.Vector3(0, 0, -side).applyAxisAngle(new T.Vector3(0, 1, 0), root.rot);
          k.local('iron', root, [side * (w / 2 + 0.1), 9 + level * 13, 0], [0.35, 12, 21]);
          api.screenSigns.quad(center, right, new T.Vector3(0, 1, 0), 20, 11, api.adUV('wide', (Math.floor(s / 30) + level) % ads.length));
        }
      }
    }
  }
  k.flush();
  buildFrontage(api, kit(api, 'ny-frontage'));
}

export function buildLandmarks(api) {
  const k = kit(api, 'ny-landmarks'), { T } = k;
  k.materials.bridgeSteel = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x9e9687, emissive: 0x514737, emissiveIntensity: 0.3, metalness: 0.45, roughness: 0.6 }));
  k.materials.crown = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xafbdc9, emissive: 0x839aaa, emissiveIntensity: 0.3, metalness: 0.65, roughness: 0.45 }));
  const up = new T.Vector3(0, 1, 0);
  k.materials.limestone = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xe5d5b7, emissive: 0x756047, emissiveIntensity: 0.24, roughness: 0.88 }));
  k.materials.recess = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x30281f, roughness: 0.85 }));
  const cyl = new T.CylinderGeometry(1, 1, 1, 12);
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i], p = sitePoint(api, site);
    const eye = api.track.sample(site.faceView ?? site.view);
    const root = { p: new T.Vector3(p.x, 0, p.z), rot: i === 2 ? Math.atan2(eye.x - p.x, eye.z - p.z) + Math.PI + 0.04 : api.track.headingAt(site.view) + (site.angle || 0) };
    if (i < 2) {
      const levels = i === 0 ? [[0, 55, 68, 56], [55, 90, 53, 44], [145, 85, 38, 34], [230, 55, 28, 25], [285, 32, 20, 18]] : [[0, 45, 56, 50], [45, 125, 40, 36], [170, 55, 30, 28], [225, 20, 24, 22]];
      for (const [y, h, w, d] of levels) {
        k.local('stone', root, [0, y + h / 2, 0], [w, h, d]);
        k.local('trim', root, [0, y + h, 0], [w + 1, 1, d + 1]);
        for (let f = y + 4; f < y + h - 1; f += 4.3) for (let x = -w / 2 + 3; x < w / 2 - 1; x += 3.4) {
          for (const z of [-d / 2 - 0.08, d / 2 + 0.08]) k.local('warm', root, [x, f, z], [1.2, 2.3, 0.12]);
        }
        for (let f = y + 4; f < y + h - 1; f += 4.3) for (let z = -d / 2 + 3; z < d / 2 - 1; z += 3.4) {
          for (const x of [-w / 2 - 0.08, w / 2 + 0.08]) k.local('warm', root, [x, f, z], [0.12, 2.3, 1.2]);
        }
      }
      if (i === 0) {
        k.local('white', root, [0, 326, 0], [12, 18, 12]);
        k.local('white', root, [0, 350, 0], [2.8, 40, 2.8], cyl);
        k.local('white', root, [0, 380, 0], [0.8, 28, 0.8], cyl);
      } else {
        const tri = new T.Shape(); tri.moveTo(-1, 0); tri.lineTo(1, 0); tri.lineTo(0, 3); tri.closePath();
        const triangle = new T.ShapeGeometry(tri);
        for (let n = 0; n < 7; n++) {
          const w = 25 - n * 3, y = 245 + n * 6;
          const arch = new T.Shape(); arch.moveTo(-w / 2, 0); arch.lineTo(w / 2, 0); arch.lineTo(w / 2, 2); arch.quadraticCurveTo(0, 14, -w / 2, 2); arch.closePath();
          const shell = new T.ExtrudeGeometry(arch, { depth: w, bevelEnabled: false, curveSegments: 12 }); shell.translate(0, 0, -w / 2);
          k.local('crown', root, [0, y, 0], [1, 1, 1], shell);
          for (const face of [0, 2]) for (let x = -w * 0.28; x <= w * 0.28; x += Math.max(2, w * 0.28)) {
            const rr = { p: root.p, rot: root.rot + face * Math.PI / 2 };
            k.local('glass', rr, [x, y + 1, w / 2 + 0.15], [1.2, 1.2, 1], triangle);
          }
        }
        k.local('white', root, [0, 300, 0], [0.8, 37, 0.8], cyl);
      }
      api.registerLandmark(site.name, root.p.clone().add(new T.Vector3(0, 120, 0)));
    } else if (i === 2) {
      const shape = new T.Shape(); shape.moveTo(-14, -32); shape.lineTo(14, -32); shape.lineTo(1.6, 29); shape.quadraticCurveTo(0, 36, -1.6, 29); shape.closePath();
      const geo = new T.ExtrudeGeometry(shape, { depth: 87, bevelEnabled: false, curveSegments: 10 });
      geo.rotateX(-Math.PI / 2);
      k.local('limestone', root, [0, 0, 0], [1, 1, 1], geo);
      const cornice = geo.clone().scale(1.07, 1 / 87, 1.07);
      for (const y of [4, 75, 84.5, 86]) k.local('limestone', root, [0, y, 0], [1, 0.8, 1], cornice);
      for (let floor = 0; floor < 22; floor++) {
        const y = 0.5 + floor * 3.85;
        k.local('limestone', root, [0, y + 3.5, 0], [0.94, 0.12, 0.94], cornice);
        k.local('recess', root, [0, y + 1.6, -32.65], [1.1, 2.3, 0.2]);
        for (let x = -10; x <= 10; x += 3) k.local('recess', root, [x, y + 1.6, 32.1], [1.3, 2.3, 0.15]);
        for (let t = 0.08; t < 0.95; t += 0.09) {
          for (const side of [-1, 1]) {
            const x = side * (14 - 12.4 * t), z = 32 - 61 * t;
            const center = new T.Vector3(x + side * 0.1, y + 1.6, z - 0.02).applyAxisAngle(up, root.rot).add(root.p);
            k.add('recess', center.toArray(), [0.18, 2.3, 1.5], root.rot + side * Math.atan(12.4 / 61));
          }
        }
      }
      api.registerLandmark(site.name, root.p.clone().add(new T.Vector3(0, 43.5, 0)));
    } else {
      const river = new T.Mesh(new T.PlaneGeometry(300, 180), api.fogMaterial(new T.MeshStandardMaterial({ color: 0x172c35, metalness: 0.5, roughness: 0.25 })));
      river.rotation.set(-Math.PI / 2, 0, 0); river.rotateZ(root.rot); river.position.copy(root.p); river.position.y = api.scene.userData.newyorkGroundY + 0.01; api.scene.add(river);
      const shape = new T.Shape(); shape.moveTo(-17, 0); shape.lineTo(17, 0); shape.lineTo(17, 82); shape.lineTo(-17, 82); shape.closePath();
      for (const x of [-8, 8]) {
        const hole = new T.Path(); hole.moveTo(x - 5, 27); hole.lineTo(x - 5, 59); hole.quadraticCurveTo(x - 5, 68, x, 72); hole.quadraticCurveTo(x + 5, 68, x + 5, 59); hole.lineTo(x + 5, 27); hole.closePath(); shape.holes.push(hole);
      }
      const geo = new T.ExtrudeGeometry(shape, { depth: 9, bevelEnabled: false }); geo.translate(0, 0, -4.5);
      for (const z of [-105, 105]) {
        k.local('stone', root, [0, 0, z], [1, 1, 1], geo);
        k.local('trim', root, [0, 82, z], [36, 2, 11]);
        for (const x of [-15, 0, 15]) k.local('trim', root, [x, 85, z], [3, 5, 11]);
      }
      k.local('bridgeSteel', root, [0, 25, 0], [28, 2, 360]);
      for (const x of [-13, 13]) {
        k.local('bridgeSteel', root, [x, 28, 0], [0.4, 0.5, 360]);
        k.local('bridgeSteel', root, [x, 21.5, 0], [0.7, 0.8, 360]);
        for (let z = -180; z <= 180; z += 12) k.local('bridgeSteel', root, [x, 24, z], [0.4, 6, 0.4]);
        for (let z = -180; z <= 180; z += 24) k.local('warm', root, [x, 28.5, z], [0.55, 0.5, 0.55]);
      }
      const cableGeo = new T.CylinderGeometry(0.13, 0.13, 1, 5), entries = [];
      function cable(a, b) {
        a = new T.Vector3(...a).applyAxisAngle(up, root.rot).add(root.p); b = new T.Vector3(...b).applyAxisAngle(up, root.rot).add(root.p);
        const mesh = new T.Mesh(cableGeo, k.materials.iron); mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); mesh.scale.set(1, a.distanceTo(b), 1); mesh.updateMatrix(); entries.push(mesh.matrix.clone());
      }
      for (const x of [-13, 13]) {
        let last;
        for (let z = -180; z <= 180; z += 6) {
          const y = Math.abs(z) <= 105 ? 38 + 40 * (z / 105) ** 2 : 78 - (Math.abs(z) - 105) * 0.5;
          const point = [x, y, z]; if (last) cable(last, point); last = point;
          cable([x, 27, z], point);
          if (z % 18 === 0) cable([x, 78, z < 0 ? -105 : 105], [x, 27, z]);
        }
      }
      const mesh = new T.InstancedMesh(cableGeo, k.materials.bridgeSteel, entries.length); entries.forEach((m, n) => mesh.setMatrixAt(n, m)); api.scene.add(mesh);
      api.registerLandmark(site.name, root.p.clone().add(new T.Vector3(0, 50, 0)));
    }
  }
  k.flush();
}

export function buildExtras(api) {
  const k = kit(api, 'ny-street'), { T } = k;
  k.materials.pavement = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x52565b, roughness: 0.98 }));
  k.materials.orange = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xce682a, roughness: 0.85 }));
  const stack = new T.CylinderGeometry(0.42, 0.48, 0.55, 10);
  const sphere = new T.SphereGeometry(0.38, 10, 8), wheel = new T.CylinderGeometry(0.37, 0.37, 0.22, 10); wheel.rotateZ(Math.PI / 2);
  const vents = [];
  for (let s = 65; s < api.track.length; s += 150) {
    const side = Math.floor(s / 150) % 2 ? -1 : 1, p = api.track.sample(s, side * 19);
    const root = { p, rot: api.track.headingAt(s) };
    k.local('yellow', root, [0, 0.65, 0], [1.9, 0.65, 4.7]);
    k.local('glass', root, [0, 1.22, -0.2], [1.65, 0.65, 2.25]);
    k.local('yellow', root, [0, 1.6, -0.2], [1.75, 0.12, 2.4]);
    k.local('warm', root, [0, 1.85, -0.2], [0.8, 0.35, 0.3]);
    for (const x of [-0.94, 0.94]) for (const z of [-1.5, 1.5]) k.local('iron', root, [x, 0.38, z], [1, 1, 1], wheel);
    if (s % 300 < 150) {
      const q = api.track.sample(s + 26, side * 22), entrance = { p: q, rot: root.rot };
      k.local('iron', entrance, [0, 0.12, 0], [3, 0.2, 6]);
      for (const x of [-1.5, 1.5]) {
        k.local('iron', entrance, [x, 0.8, 0], [0.1, 1.5, 6]);
        for (const z of [-3, 3]) { k.local('iron', entrance, [x, 1.5, z], [0.13, 3, 0.13]); k.local('green', entrance, [x, 3, z], [1, 1, 1], sphere); }
      }
      const c = q.clone(); c.y += 2.5;
      const right = new T.Vector3(Math.sin(root.rot), 0, Math.cos(root.rot)).multiplyScalar(side);
      api.adSigns.quad(c, right, new T.Vector3(0, 1, 0), 3, 0.75, api.adUV('strip', 6));
    }
    const v = api.track.sample(s + 12, side * 16.7);
    k.add('iron', [v.x, v.y + 0.05, v.z], [0.7, 0.08, 1.4], root.rot);
    for (let stripe = 0; stripe < 5; stripe++) k.add(stripe % 2 ? 'trim' : 'orange', [v.x, v.y + 0.3 + stripe * 0.55, v.z], [1, 1, 1], root.rot, stack);
    vents.push({ p: v.clone().add(new T.Vector3(0, 2.8, 0)), rot: root.rot });
  }
  k.flush();
  const map = api.makeCanvasTexture(64, 64, ctx => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(200,205,210,.22)'); g.addColorStop(1, 'rgba(200,205,210,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  });
  const material = api.fogMaterial(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide, color: 0xaaaeb5 }));
  const steam = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, vents.length * 4); steam.frustumCulled = false; api.scene.add(steam);
  const o = new T.Object3D();
  return { update(dt, t) {
    vents.forEach(({ p: v, rot }, i) => { for (let n = 0; n < 4; n++) {
      const phase = (t * 0.18 + n / 4 + i * 0.17) % 1;
      o.position.set(v.x + phase * 1.4, v.y + 0.5 + phase * 5, v.z + Math.sin(t + i + n) * phase * 0.5);
      o.rotation.y = rot; o.scale.setScalar(0.7 + phase * 3); o.updateMatrix(); steam.setMatrixAt(i * 4 + n, o.matrix);
    } }); steam.instanceMatrix.needsUpdate = true;
  } };
}
