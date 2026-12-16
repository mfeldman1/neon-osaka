import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMontrealFacades } from '../../buildings/styles/montreal.js';

const states = new WeakMap();

export function buildStreetCity(api) {
  const { THREE, track, scene } = api;
  const up = new THREE.Vector3(0, 1, 0), box = new THREE.BoxGeometry(1, 1, 1);
  const groups = {}, parts = {}, fronts = [], vehicles = [], checks = [];
  let seed = 0x4d544c;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  function batch(name, options, geometry = box) {
    groups[name] = { geometry, material: api.fogMaterial(new THREE.MeshStandardMaterial(options)), entries: [] };
  }
  batch('furniture', { color: 0xffffff, roughness: 0.85 });
  batch('foliage', { color: 0x34513b, roughness: 1 }, new THREE.ConeGeometry(1, 1, 5));
  batch('warm-lights', { color: 0xffe3ae, emissive: 0xffce85, emissiveIntensity: 2.5 });
  batch('tail-lights', { color: 0xdd3030, emissive: 0xff2020, emissiveIntensity: 2 });
  const shopNames = ['DÉPANNEUR', 'CAFÉ DU COIN', 'BOULANGERIE', 'ST-VIATEUR BAGEL', 'SMOKED MEAT', 'BRASSERIE', 'PHARMACIE', 'ÉPICERIE', 'LIBRAIRIE', 'BIÈRES ET VINS', 'POUTINE', 'CHARCUTERIE'];
  const streets = ['RUE SAINT-DENIS', 'BOUL. SAINT-LAURENT', 'AV. DU MONT-ROYAL', 'RUE SAINT-PAUL'];
  const atlas = api.makeCanvasTexture(2048, 2048, c => {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      const x = i % 4 * 512, y = Math.floor(i / 4) * 256;
      c.save(); c.translate(x, y);
      if (i < 12) {
        c.fillStyle = ['#244d40', '#742f31', '#243f58', '#c8b68e'][i % 4]; c.fillRect(0, 0, 512, 256);
        c.strokeStyle = '#dfd0a7'; c.lineWidth = 8; c.strokeRect(10, 16, 492, 224);
        c.fillStyle = i % 4 === 3 ? '#263d39' : '#fff0c9'; c.font = 'bold 40px Arial'; c.fillText(shopNames[i], 256, 105, 475);
        c.font = '24px Arial'; c.fillText(['MONTRÉAL · DEPUIS 1967', 'OUVERT TARD · BIENVENUE', 'FAIT ICI · TOUS LES JOURS'][i % 3], 256, 175, 470);
      } else if (i < 16) {
        c.fillStyle = '#174279'; c.fillRect(0, 0, 512, 256); c.strokeStyle = '#eee'; c.lineWidth = 8; c.strokeRect(8, 8, 496, 240);
        c.fillStyle = '#fff'; c.font = '23px Arial'; c.fillText('VILLE DE MONTRÉAL', 256, 52);
        c.font = 'bold 35px Arial'; c.fillText(streets[i - 12], 256, 125, 478);
        c.font = '20px Arial'; c.fillText(['SAINT-DENIS ST', 'SAINT-LAURENT BLVD', 'MONT-ROYAL AVE', 'SAINT-PAUL ST'][i - 12], 256, 193);
      } else if (i === 16) {
        c.beginPath(); for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; c.lineTo(256 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); }
        c.closePath(); c.fillStyle = '#b9282f'; c.fill(); c.strokeStyle = 'white'; c.lineWidth = 7; c.stroke();
        c.fillStyle = 'white'; c.font = 'bold 40px Arial'; c.fillText('ARRÊT', 256, 130);
      } else if (i < 22) {
        c.fillStyle = ['#276346', '#174c78', '#bf2531', '#bd2736', '#e9ece8'][i - 17]; c.fillRect(0, 0, 512, 256);
        c.fillStyle = i === 21 ? '#17588a' : '#fff'; c.font = 'bold 70px Arial';
        c.fillText(['BIXI', 'STM · BUS', 'POSTES CANADA', 'COUCHE-TARD', 'STM'][i - 17], 256, 112, 480);
        c.font = '25px Arial'; c.fillText(['MONTRÉAL À VÉLO', 'ARRÊT 55 · 24', 'POST / POSTES', 'LIVRAISON LOCALE', 'LE RÉSEAU DE MONTRÉAL'][i - 17], 256, 190, 480);
      } else if (i === 22) {
        c.fillStyle = '#e6d9b9'; c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#813f39'; for (let j = 0; j < 512; j += 64) c.fillRect(j, 0, 32, 256);
      } else {
        c.lineWidth = 13; c.strokeStyle = '#171f24';
        for (const x of [110, 400]) { c.beginPath(); c.arc(x, 168, 76, 0, Math.PI * 2); c.stroke(); }
        c.strokeStyle = '#d13939'; c.lineWidth = 17; c.beginPath();
        c.moveTo(110, 168); c.lineTo(205, 55); c.lineTo(284, 168); c.closePath(); c.lineTo(400, 168); c.lineTo(345, 35); c.lineTo(380, 30); c.moveTo(205, 55); c.lineTo(334, 55); c.stroke();
        c.strokeStyle = '#151b1e'; c.beginPath(); c.moveTo(175, 36); c.lineTo(232, 36); c.stroke();
      }
      c.restore();
    }
    c.save(); c.translate(0, 1536); c.strokeStyle = '#1b252a';
    c.lineWidth = 6; c.beginPath(); c.moveTo(40, 230); c.bezierCurveTo(400, 215, 480, 120, 430, 32); c.stroke();
    c.beginPath(); c.moveTo(35, 183); c.bezierCurveTo(350, 167, 417, 100, 390, 16); c.stroke();
    for (let i = 0; i < 17; i++) {
      const t = i / 16, x = 38 + Math.sin(t * Math.PI / 2) * 392, y = 230 - t * 198;
      c.lineWidth = 5; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x + 26, y - 47); c.stroke();
    }
    c.restore();
    c.save(); c.translate(512, 1536); c.fillStyle = '#1b252a'; c.fillRect(0, 15, 512, 10); c.fillRect(0, 230, 512, 8);
    for (let x = 0; x < 512; x += 22) c.fillRect(x, 20, 5, 214); c.restore();
    c.fillStyle = '#efcd52'; c.fillRect(1024, 1536, 512, 256);
    c.fillStyle = '#202924'; c.font = 'bold 100px Arial'; c.fillText('TAXI', 1280, 1664);
  });
  const paving = api.makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#535b5c'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = -32; x < 256; x += 64) {
      const v = (x * 13 + y * 7 + 4096) % 31;
      c.fillStyle = `rgb(${111 + v},${118 + v},${118 + v})`;
      c.fillRect(x + (y % 64 ? 32 : 0) + 2, y + 2, 60, 28);
    }
  });
  const riverTexture = api.makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#101e29'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 500; i++) {
      c.fillStyle = ['#192d39', '#223b46', '#152734', '#2e4248'][i % 4];
      c.fillRect((i * 137) % 512, (i * 73) % 512, 5 + i % 37, 1);
    }
  });
  const palettes = ['#804738', '#a65d41', '#8a8f8c', '#b8b2a1', '#777d83', '#514843', '#a49e8b', '#60727a'];
  function paintFacade(c, mask) {
    for (let skin = 0; skin < 8; skin++) {
      const ox = skin % 4 * 512, oy = Math.floor(skin / 4) * 768;
      c.save(); c.translate(ox, oy); c.fillStyle = mask ? '#000' : palettes[skin]; c.fillRect(0, 0, 512, 768);
      if (!mask) {
        c.strokeStyle = skin === 2 || skin === 3 ? '#69716e' : '#664d42'; c.lineWidth = 2;
        for (let y = 0; y < 768; y += 16) {
          c.beginPath(); c.moveTo(0, y); c.lineTo(512, y);
          for (let x = y % 32 ? 24 : 0; x < 512; x += 48) { c.moveTo(x, y); c.lineTo(x, y + 16); }
          c.stroke();
        }
      }
      for (let row = 0; row < 6; row++) {
        const y = row * 128;
        if (!mask) { c.fillStyle = '#b7b1a1'; c.fillRect(0, y + 119, 512, 9); }
        for (let col = 0; col < 3; col++) {
          const x = 38 + col * 165, value = (skin * 29 + row * 17 + col * 43) % 101;
          const lit = row === 5 ? value > 22 : value > 58;
          const light = ['#9b866a', '#b99b75', '#8fa9b5', '#b3a690', '#7f8e95'][value % 5];
          if (!mask) { c.fillStyle = '#b7b3a5'; c.fillRect(x - 6, y + 13, 112, 99); }
          c.fillStyle = lit ? light : mask ? '#000' : '#202b31'; c.fillRect(x, y + 18, 100, 88);
          if (value % 3 === 0) {
            c.fillStyle = mask ? '#171816' : '#5e6058'; c.fillRect(x, y + 18, 100, 22 + value % 39);
            if (!mask) { c.strokeStyle = '#414a48'; for (let b = 22; b < 22 + value % 39; b += 5) { c.beginPath(); c.moveTo(x, y + b); c.lineTo(x + 100, y + b); c.stroke(); } }
          } else if (value % 4 === 1) {
            c.fillStyle = mask ? '#1e2020' : '#6a6660'; c.fillRect(x, y + 18, 19, 88); c.fillRect(x + 81, y + 18, 19, 88);
          }
          c.fillStyle = mask ? '#000' : '#323c3e'; c.fillRect(x + 47, y + 18, 5, 88); c.fillRect(x, y + 56, 100, 5);
          if (skin === 2 || skin === 3) { c.beginPath(); c.arc(x + 50, y + 27, 48, Math.PI, 0); c.fill(); }
          if (row === 5 && col === 1) {
            c.fillStyle = mask ? '#000' : '#374548'; c.fillRect(x + 12, y + 14, 8, 105); c.fillRect(x + 80, y + 14, 8, 105); c.fillRect(x + 12, y + 113, 76, 7);
            c.fillStyle = mask ? '#000' : '#bfb497'; c.fillRect(x + 71, y + 70, 5, 20);
          }
        }
      }
      c.restore();
    }
  }
  const facade = api.makeCanvasTexture(2048, 1536, c => paintFacade(c, false));
  const glow = api.makeCanvasTexture(2048, 1536, c => paintFacade(c, true));
  const materials = {
    walls: api.fogMaterial(new THREE.MeshStandardMaterial({ map: facade, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.92 })),
    atlas: api.fogMaterial(new THREE.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: 0.24, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide })),
    ground: api.fogMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })),
    glass: api.fogMaterial(new THREE.MeshStandardMaterial({ color: 0x70999c, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.15, side: THREE.DoubleSide })),
    pavers: api.fogMaterial(new THREE.MeshStandardMaterial({ map: paving, roughness: 0.95 })),
    river: api.fogMaterial(new THREE.MeshBasicMaterial({ map: riverTexture, side: THREE.DoubleSide })),
  };
  for (const name of Object.keys(materials)) parts[name] = [];
  const facades = createMontrealFacades(api); facades.setFlatMaterial(materials.walls);
  function quad(kind, points, uv = [0, 0, 1, 1], color = 0xffffff, target = parts[kind]) {
    const g = new THREE.BufferGeometry(), tint = new THREE.Color(color);
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.toArray()), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]], 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 4 }, () => tint.toArray()).flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); target.push(g);
  }
  function point(s, offset, height = 0) { const p = track.sample(s, offset); p.y += height; return p; }
  function strip(s0, s1, side, near, far, y, color) {
    const p = [point(s0, side * near, y), point(s0, side * far, y), point(s1, side * far, y), point(s1, side * near, y)];
    if (side < 0) p.reverse(); quad('ground', p, undefined, color);
  }
  function put(kind, p, yaw, x, y, z, w, h, d, color = 0xffffff) {
    groups[kind].entries.push({ x: p.x, z: p.z, rot: yaw, position: [x, p.y + y, z], scale: [w, h, d], color: new THREE.Color(color) });
  }
  function sign(p, normal, width, height, cell) {
    const right = up.clone().cross(normal).normalize().multiplyScalar(width / 2), vertical = up.clone().multiplyScalar(height / 2);
    const uv = [cell % 4 / 4, 1 - (Math.floor(cell / 4) + 1) / 8, (cell % 4 + 1) / 4, 1 - Math.floor(cell / 4) / 8];
    quad('atlas', [p.clone().sub(right).sub(vertical), p.clone().add(right).sub(vertical), p.clone().add(right).add(vertical), p.clone().sub(right).add(vertical)], uv);
  }
  const crossings = Array.from({ length: 16 }, (_, i) => 140 + i * track.length / 16);
  const crossDistance = s => Math.min(...crossings.map(c => Math.abs(((s - c + track.length * 1.5) % track.length) - track.length / 2)));
  const sites = Object.values(api.theme.landmarkConfig).map(c => ({ ...c, p: track.sample(c.s, c.side * c.offset) }));
  const church = api.theme.landmarkConfig.basilica, plaza = track.sample(church.s, church.side * church.offset);
  const churchView = track.sample(church.face ?? church.view), plazaYaw = Math.atan2(churchView.x - plaza.x, churchView.z - plaza.z);
  function plazaPoint(x, y, z) { return new THREE.Vector3(x, y, z).applyAxisAngle(up, plazaYaw).add(plaza); }
  function inPlaza(p, padding = 0) {
    const q = p.clone().sub(plaza).applyAxisAngle(up, -plazaYaw);
    return Math.abs(q.x) < 58 + padding && q.z > -48 - padding && q.z < 110 + padding;
  }
  const onRiver = (s, side) => side === 1 && s > 3980 && s < 4780;
  function parcel(s0, s1, side, near, depth, row, serial) {
    const mid = (s0 + s1) / 2, p = point(mid, side * (near + depth / 2));
    let skin = serial % 3, floors = 2 + serial % 2;
    if (mid > 2750 || mid < 500) { skin = 2 + serial % 2; floors = 4 + serial % 3; }
    else if (mid > 800 && mid < 1450) { skin = serial % 3 ? 7 : 4; floors = 5 + serial % 3; }
    if (row) { floors += row; skin = (serial + row * 2) % 8; }
    if (!row && sites.some(site => Math.hypot(p.x - site.p.x, p.z - site.p.z) < site.radius + 14)) floors = 2;
    floors = Math.min(floors, 6);
    const height = floors * 3.4, a = point(s0, side * near), b = point(s1, side * near), c = point(s1, side * (near + depth)), d = point(s0, side * (near + depth));
    const corners = side > 0 ? [b, a, d, c] : [a, b, c, d];
    const uv = [skin % 4 / 4, 1 - (Math.floor(skin / 4) + 1) / 2, (skin % 4 + 1) / 4, 1 - (Math.floor(skin / 4) + 1) / 2 + floors / 12];
    const chamferS0 = !row && crossDistance(s0) < 5, chamferS1 = !row && crossDistance(s1) < 5, far = [];
    const tiny = a.distanceTo(b) < 3, flat = row || tiny ? [] : [0, ...(chamferS0 ? [side > 0 ? 1 : 3] : []), ...(chamferS1 ? [side > 0 ? 3 : 1] : [])];
    for (let j = 0; j < 4; j++) {
      const v = corners[j], w = corners[(j + 1) % 4];
      quad('walls', [v, w, w.clone().addScaledVector(up, height), v.clone().addScaledVector(up, height)], uv, undefined, flat.includes(j) ? far : parts.walls);
      quad('ground', [v.clone().setY(-0.3), w.clone().setY(-0.3), w, v], undefined, 0x535957);
    }
    const roof = [a, d, c, b].map(v => v.clone().addScaledVector(up, height));
    if (side < 0) roof.reverse();
    quad('ground', roof, undefined, 0x333c3d);
    const length = a.distanceTo(b), rot = track.headingAt(mid);
    const building = api.addBuilding({ x: p.x, z: p.z, w: depth, d: length, h: height + p.y, rot });
    building.front = !row;
    if (row) return;
    if (!tiny) facades.add({ a, b, c, d, side, s0, s1, height, floors, skin, serial, chamferS0, chamferS1, far });
    fronts.push({ s0, s1, side, a: a.toArray(), b: b.toArray(), height });
    const center = a.clone().add(b).multiplyScalar(0.5), normal = track.sample(mid).sub(center).setY(0).normalize();
    const right = up.clone().cross(normal).normalize(), frontage = Math.max(2, length - 0.25);
    const name = serial % shopNames.length;
    sign(center.clone().addScaledVector(up, 3.25).addScaledVector(normal, 0.12), normal, frontage * 0.9, 0.85, name);
    checks.push(normal.dot(track.sample(mid).sub(center).setY(0).normalize()));
    if (serial % 3 !== 0) {
      const front = center.clone().addScaledVector(normal, 1.3).addScaledVector(up, 2.65), back = center.clone().addScaledVector(up, 3.0);
      const half = right.clone().multiplyScalar(frontage / 2);
      quad('atlas', [front.clone().sub(half), front.clone().add(half), back.clone().add(half), back.clone().sub(half)], [0.5, 0.25, 0.75, 0.375]);
      sign(front.clone().addScaledVector(up, -0.14), normal, frontage, 0.3, 22);
    }
  }
  // Shared parcel boundaries follow each offset curve rather than independent boxes.
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const near = [26, 59, 91][row]; let s = 0, serial = 0;
    while (s < track.length - 0.01) {
      if (crossDistance(s + 0.1) < 3.5) { s += Math.min(0.5, track.length - s); continue; }
      const start = s, target = row ? 18 : 10 + random() * 4; let arc = 0, last = point(s, side * near);
      while (s < track.length && arc < target) {
        const next = Math.min(track.length, s + 0.5);
        if (crossDistance(next) < 3.5) break;
        const p = point(next, side * near); arc += p.distanceTo(last); last = p; s = next;
      }
      if (s - start < 0.2) { s += Math.min(0.5, track.length - s); continue; }
      let depth = row ? 16 : 12;
      const mid = (start + s) / 2, face = point(mid, side * near);
      for (const site of sites) if (side === site.side) depth = Math.min(depth, Math.max(1.5, Math.hypot(face.x - site.p.x, face.z - site.p.z) - site.radius - 1));
      const center = point(mid, side * (near + depth / 2));
      if (!onRiver(mid, side) && !inPlaza(center, 9) && (!row || (api.clearOfTrack(face.x, face.z, 7) && sites.every(site => Math.hypot(face.x - site.p.x, face.z - site.p.z) > site.radius + 17)))) parcel(start, s, side, near, depth, row, serial);
      serial++;
    }
  }
  for (let x = -58; x < 58; x += 2) for (let z = 18; z < 110; z += 2) {
    const p = plazaPoint(x + 1, 0, z + 1);
    if (!api.clearOfTrack(p.x, p.z, 1.5)) continue;
    quad('pavers', [plazaPoint(x, 0.36, z), plazaPoint(x, 0.36, z + 2), plazaPoint(x + 2, 0.36, z + 2), plazaPoint(x + 2, 0.36, z)]);
  }
  function stoneBlock(cx, cz, width, depth, height) {
    const corners = [[cx - width / 2, cz - depth / 2], [cx - width / 2, cz + depth / 2], [cx + width / 2, cz + depth / 2], [cx + width / 2, cz - depth / 2]].map(([x, z]) => plazaPoint(x, 0, z));
    const center = plazaPoint(cx, 0, cz);
    if (!api.clearOfTrack(center.x, center.z, Math.hypot(width, depth) / 2)) return;
    const skin = Math.abs(cz) % 2 ? 2 : 3, uv = [skin / 4, 0.5, (skin + 1) / 4, 0.5 + 5 / 12];
    for (let j = 0; j < 4; j++) {
      const a = corners[j], b = corners[(j + 1) % 4];
      quad('walls', [a, b, b.clone().addScaledVector(up, height), a.clone().addScaledVector(up, height)], uv);
    }
    quad('ground', corners.map(v => v.clone().addScaledVector(up, height)), undefined, 0x59605d);
    api.addBuilding({ x: center.x, z: center.z, w: width, d: depth, h: height + plaza.y, rot: plazaYaw });
  }
  for (const side of [-1, 1]) for (let z = -30; z <= 78; z += 18) stoneBlock(side * 66, z, 16, 18, 15 + (z + 30) % 3 * 2);
  for (let x = -48; x <= 48; x += 16) stoneBlock(x, -62, 16, 18, 17);
  for (const x of [-47, 47]) for (let z = 25; z < 85; z += 18) {
    const p = plazaPoint(x, 0.35, z);
    if (!api.clearOfTrack(p.x, p.z, 2)) continue;
    put('furniture', p, plazaYaw, 0, 2.6, 0, 0.18, 5.2, 0.18, 0x293b36);
    put('warm-lights', p, plazaYaw, 0, 5.3, 0, 0.5, 0.4, 0.5);
    put('furniture', p, plazaYaw, 2, 0.5, 0, 2.8, 0.25, 0.8, 0x75664d);
    put('foliage', p, plazaYaw, 0, 3.5, 5, 1.9, 6, 1.9);
  }
  for (let s = 3980; s < 4780; s += 5) {
    const end = Math.min(4780, s + 5);
    const a = point(s, 30, 0.3), b = point(end, 30, 0.3);
    quad('pavers', [point(s, 26, 0.17), a, b, point(end, 26, 0.17)]);
    quad('pavers', [a.clone().setY(-0.2), b.clone().setY(-0.2), b, a]);
    const p = point(s + 2.5, 29.8), yaw = track.headingAt(s + 2.5);
    put('furniture', p, yaw, 0, 0.8, 0, 0.09, 1.6, 0.09, 0x334743);
    for (const y of [0.5, 1.4]) put('furniture', p, yaw, 0, y, 0, 0.08, 0.08, a.distanceTo(b) + 0.1, 0x334743);
    for (let offset = 30; offset < 390; offset += 6) {
      const water = [track.sample(s, offset), track.sample(s, offset + 6), track.sample(end, offset + 6), track.sample(end, offset)].map(v => v.setY(0.06));
      const p = water.reduce((sum, v) => sum.add(v), new THREE.Vector3()).multiplyScalar(0.25);
      const radius = Math.max(...water.map(v => Math.hypot(v.x - p.x, v.z - p.z)));
      if (!api.clearOfTrack(p.x, p.z, radius)) continue;
      quad('river', water);
    }
  }
  for (let s = 0; s < track.length; s += 3) for (const side of [-1, 1]) {
    const end = Math.min(s + 3, track.length);
    strip(s, end, side, 14.1, 18.2, -0.02, 0x565f59);
    strip(s, end, side, 18.2, 23.4, 0.01, 0x343d40);
    strip(s, end, side, 23.4, 26.1, 0.16, 0x92948b);
    strip(s, end, side, 23.35, 23.58, 0.2, 0xbcbcaf);
    for (const [near, far] of onRiver(s, side) ? [] : [[38, 59], [75, 91], [107, 123]]) {
      const p = point(s + 1.5, side * ((near + far) / 2));
      if (!inPlaza(p) && api.clearOfTrack(p.x, p.z, (far - near) / 2)) strip(s, end, side, near, far, -0.03, crossDistance(s) < 4 ? 0x41484a : 0x555952);
    }
    if (crossDistance(s + 1.5) < 3.5) strip(s, end, side, 23.6, 38, 0.18, 0x454e50);
  }
  function facing(p, s) { return track.sample(s).sub(p).setY(0).normalize(); }
  function car(s, side, type = 'car') {
    const bus = type === 'bus', van = type === 'van', len = bus ? 10 : van ? 6 : 4.4, width = bus ? 2.4 : 1.9;
    const offset = bus ? 24 : 21.7, p = point(s, side * offset, 0.05), r = Math.hypot(width, len) / 2;
    if (!api.clearOfTrack(p.x, p.z, r)) return;
    vehicles.push({ x: p.x, z: p.z, radius: r });
    const rot = track.headingAt(s), color = bus || van ? 0xdee2d9 : s % 360 < 45 ? 0xe2b83f : [0x823c38, 0x435c6a, 0xb2b9b7, 0x343c3e][Math.floor(random() * 4)];
    put('furniture', p, rot, 0, bus ? 1.4 : van ? 1.2 : 0.65, 0, width, bus ? 2.6 : van ? 2.2 : 1.0, len, color);
    put('furniture', p, rot, 0, bus ? 2.0 : van ? 1.5 : 1.25, van ? 1.6 : 0, width + 0.02, bus ? 0.9 : 0.65, bus ? len - 1 : van ? 1.6 : 2.5, 0x24383f);
    for (const z of [-len * 0.32, len * 0.32]) put('furniture', p, rot, 0, 0.3, z, width + 0.16, 0.5, 0.65, 0x20292c);
    for (const x of [-width * 0.34, width * 0.34]) {
      put('warm-lights', p, rot, x, 0.65, len / 2 + 0.02, 0.35, 0.2, 0.06);
      put('tail-lights', p, rot, x, 0.65, -len / 2 - 0.02, 0.3, 0.18, 0.06);
    }
    if (bus || van) {
      const normal = facing(p, s), panel = p.clone().addScaledVector(normal, width / 2 + 0.03).addScaledVector(up, 1.1);
      sign(panel, normal, bus ? 6 : 3.2, bus ? 0.6 : 0.9, bus ? 21 : 20);
    } else if (color === 0xe2b83f) {
      put('warm-lights', p, rot, 0, 1.8, 0, 0.55, 0.25, 0.6);
      const normal = facing(p, s);
      sign(p.clone().addScaledVector(normal, 0.96).addScaledVector(up, 0.8), normal, 1.25, 0.35, 26);
    }
  }
  for (let s = 10; s < track.length; s += 26) for (const side of [-1, 1]) {
    if (crossDistance(s) < 11) continue;
    if (side > 0 && crossings.some((c, i) => i % 3 === 0 && Math.abs(s - (c - 30)) < 11)) continue;
    car(s, side);
  }
  for (let s = 24; s < track.length; s += 32) for (const side of [-1, 1]) {
    const p = point(s, side * 24.3), rot = track.headingAt(s), normal = facing(p, s);
    put('furniture', p, rot, 0, 3.4, 0, 0.18, 6.8, 0.18, 0x293d36);
    put('furniture', p, rot, side * 0.35, 6.75, 0, 1.0, 0.12, 0.7, 0x293d36);
    put('warm-lights', p, rot, side * 0.35, 6.6, 0, 0.7, 0.15, 0.5);
    if (crossDistance(s) < 12) continue;
    const tree = point(s + 8, side * 24.7);
    put('furniture', tree, rot, 0, 0.2, 0, 1.6, 0.15, 1.6, 0x333d37);
    put('furniture', tree, rot, 0, 1.4, 0, 0.22, 2.8, 0.22, 0x594c39);
    put('foliage', tree, rot, 0, 4.6, 0, 1.5, 5.8, 1.5);
    if (Math.floor(s / 32) % 3 === 0) {
      put('furniture', p, rot, 0, 0.65, 2, 0.65, 1.1, 0.7, 0x294d3e);
      put('furniture', p, rot, 0, 1.25, 2, 0.75, 0.15, 0.8, 0x172c26);
      put('furniture', p, rot, 0, 0.55, -2, 0.25, 1.1, 0.25, 0xa53b2f);
      put('furniture', p, rot, 0, 0.85, -2, 0.65, 0.2, 0.2, 0xb23b30);
    }
    if (Math.floor(s / 32) % 2 === 0) {
      put('furniture', p, rot, 0, 0.9, -4, 0.10, 1.8, 0.10, 0x38464a);
      put('furniture', p, rot, 0, 1.8, -4, 0.28, 0.45, 0.25, 0x273a3e);
    }
    if (Math.floor(s / 32) % 9 === 0) {
      put('furniture', p, rot, 0, 0.7, 4, 0.8, 1.4, 0.8, 0xb52d35);
      sign(p.clone().addScaledVector(up, 0.9).add(new THREE.Vector3(0, 0, 4).applyAxisAngle(up, rot)).addScaledVector(normal, 0.41), normal, 0.75, 0.6, 19);
    }
  }
  for (let i = 0; i < crossings.length; i++) for (const side of [-1, 1]) {
    const s = crossings[i], p = point(s - 5.5, side * 25), rot = track.headingAt(s), normal = facing(p, s);
    put('furniture', p, rot, 0, 1.8, 0, 0.1, 3.6, 0.1, 0x53615b);
    for (const n of [normal, normal.clone().negate()]) sign(p.clone().addScaledVector(up, 3.1).addScaledVector(n, 0.03), n, 2.1, 0.7, 12 + i % 4);
    sign(point(s + 4.5, side * 30, 2.1), normal, 1.45, 1.45, 16);
    const stop = point(s + 4.5, side * 30);
    put('furniture', stop, rot, 0, 1.1, 0, 0.09, 2.2, 0.09, 0x777e77);
    if (side < 0) continue;
    const dock = point(s + 18, side * 25), dockNormal = facing(dock, s), tangent = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot));
    for (let j = 0; j < 5; j++) {
      const bike = dock.clone().addScaledVector(tangent, j * 1.8);
      put('furniture', bike, rot, 0, 0.45, 0, 0.3, 0.9, 0.35, 0x6f7d78);
      sign(bike.clone().addScaledVector(up, 0.85).addScaledVector(dockNormal, 0.4), dockNormal, 1.65, 1.1, 23);
    }
    put('furniture', dock, rot, 0, 0.9, -2, 0.45, 1.8, 0.45, 0x2a463d);
    sign(dock.clone().addScaledVector(up, 1.5).addScaledVector(tangent, -2).addScaledVector(dockNormal, 0.24), dockNormal, 0.7, 0.65, 17);
    if (i % 3 === 0) {
      const shelter = point(s - 20, side * 25);
      put('furniture', shelter, rot, 0, 2.5, 0, 2.1, 0.2, 5.5, 0x294443);
      for (const z of [-2.5, 2.5]) put('furniture', shelter, rot, 0.7, 1.2, z, 0.12, 2.4, 0.12, 0x314a46);
      const glassA = point(s - 22.5, side * 25.85, 0.25), glassB = point(s - 17.5, side * 25.85, 0.25);
      quad('glass', [glassA, glassB, glassB.clone().addScaledVector(up, 2.0), glassA.clone().addScaledVector(up, 2.0)]);
      put('furniture', shelter, rot, 0.5, 0.7, 0, 0.65, 0.16, 4, 0x74644f);
      sign(shelter.clone().addScaledVector(up, 2.25).addScaledVector(normal, 0.3), normal, 4.5, 0.5, 18);
      car(s - 30, side, i % 2 ? 'van' : 'bus');
    }
  }
  facades.finish();
  for (const [name, list] of Object.entries(parts)) {
    const mesh = new THREE.Mesh(mergeGeometries(list), materials[name]); mesh.name = `montreal-streets-${name}`; scene.add(mesh);
    for (const g of list) g.dispose();
  }
  for (const [name, group] of Object.entries(groups)) api.addOrientedInstances(group.geometry, group.material, group.entries, `montreal-streets-${name}`);
  const paths = [];
  for (let start = 30; start < track.length; start += 230) for (const side of [-1, 1]) {
    const length = 95, radius = 2.5;
    let safe = true;
    for (let d = 0; d <= length; d += 2) {
      const p = point(start + d, side * 48);
      if (onRiver(start + d, side) || inPlaza(p, radius) || !api.clearOfTrack(p.x, p.z, radius)) { safe = false; break; }
    }
    if (safe) paths.push({ start, side, length, phase: random() * length, radius });
  }
  function vehicleTemplate(kind) {
    const components = kind === 'body' ? [[0, 0.7, 0, 1.9, 1.0, 4.4, 0x795e4a], [0, 1.3, 0, 1.75, 0.65, 2.5, 0x263c44], [0, 0.3, -1.4, 2.05, 0.5, 0.6, 0x222b2c], [0, 0.3, 1.4, 2.05, 0.5, 0.6, 0x222b2c]] : [-0.65, 0.65].map(x => [x, 0.7, kind === 'head' ? 2.23 : -2.23, 0.35, 0.2, 0.07, 0xffffff]);
    const geometries = components.map(([x, y, z, w, h, d, color]) => {
      const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(color);
      g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c.toArray()).flat(), 3)); return g;
    });
    const result = mergeGeometries(geometries); geometries.forEach(g => g.dispose()); return result;
  }
  const moving = ['body', 'head', 'tail'].map(kind => {
    const material = kind === 'body' ? api.fogMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })) : groups[kind === 'head' ? 'warm-lights' : 'tail-lights'].material;
    const mesh = new THREE.InstancedMesh(vehicleTemplate(kind), material, paths.length); mesh.name = `montreal-traffic-${kind}`; mesh.frustumCulled = false; scene.add(mesh); return mesh;
  });
  const matrix = new THREE.Matrix4(), rotation = new THREE.Quaternion(), scale = new THREE.Vector3(1, 1, 1);
  function update(t) {
    paths.forEach((path, i) => {
      const s = path.start + (t * 6 + path.phase) % path.length, p = point(s, path.side * 48, 0.1);
      rotation.setFromAxisAngle(up, track.headingAt(s)); matrix.compose(p, rotation, scale);
      moving.forEach(mesh => mesh.setMatrixAt(i, matrix));
    });
    moving.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
  }
  update(0); states.set(api, update);
  scene.userData.montrealStreetSurvey = { fronts, crossings, vehicles, paths, minSignFaceDot: Math.min(...checks) };
}

export function updateStreetCity(api, t) { states.get(api)?.(t); }
