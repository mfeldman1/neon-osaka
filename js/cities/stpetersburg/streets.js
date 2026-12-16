import { Batch, anchor, lateral, makeTextures, makeMaterials, makeGeometries, waterMaterial } from './kit.js';
import { horzUV } from '../../signs.js';
import { createStPetersburgDetail } from '../../buildings/styles/stpetersburg.js';

export function buildStreets(api) {
  const { THREE, track, HALF_W } = api;
  for (const mesh of [...api.scene.children]) {
    if (mesh.geometry?.type === 'CylinderGeometry' && mesh.geometry.parameters.radiusTop >= 2300) api.scene.remove(mesh);
  }
  const tex = makeTextures(api), mats = makeMaterials(api, tex), geos = makeGeometries(THREE);
  const batch = new Batch(api), up = new THREE.Vector3(0, 1, 0);
  mats.water = waterMaterial(api);
  const detail = api.theme.buildings?.detail === 'high' && !new URLSearchParams(location.search).has('nodetail')
    ? createStPetersburgDetail(api, { shop: mats.shopGlass }) : null;
  mats.square = api.fogMaterial(new THREE.MeshStandardMaterial({ map: tex.pavement, color: 0xe0d6bc, roughness: 0.95, emissive: 0x554c3d, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
  tex.railing = api.makeCanvasTexture(512, 128, c => {
    c.clearRect(0, 0, 512, 128); c.strokeStyle = '#202429'; c.lineWidth = 5;
    for (const y of [14, 103]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); }
    for (let x = 16; x < 512; x += 32) {
      c.beginPath(); c.moveTo(x, 8); c.lineTo(x, 120); c.stroke();
      c.beginPath(); c.ellipse(x + 16, 57, 13, 36, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#9c895d'; c.beginPath(); c.arc(x, 8, 3, 0, Math.PI * 2); c.fill();
    }
  });
  mats.railing = api.fogMaterial(new THREE.MeshStandardMaterial({ map: tex.railing, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }));
  tex.windowStrip = api.makeCanvasTexture(1024, 128, c => {
    c.clearRect(0, 0, 1024, 128);
    for (let i = 0; i < 8; i++) {
      const x = i * 128 + 29;
      c.fillStyle = i % 4 === 0 ? '#cdb38b' : '#344250'; c.fillRect(x, 6, 70, 116);
      c.strokeStyle = '#e9e4d8'; c.lineWidth = 5; c.strokeRect(x, 6, 70, 116);
      c.lineWidth = 3; c.beginPath(); c.moveTo(x + 35, 6); c.lineTo(x + 35, 122); c.moveTo(x, 65); c.lineTo(x + 70, 65); c.stroke();
    }
  });
  tex.windowStrip.wrapS = THREE.RepeatWrapping;
  mats.windowStrip = api.fogMaterial(new THREE.MeshBasicMaterial({ map: tex.windowStrip, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
  for (const key of ['trim', 'iron', 'gold', 'lampGlow', 'kiosk', 'pavement', 'litGlass', 'darkGlass', 'shopGlass', 'metro']) mats[key].side = THREE.DoubleSide;
  function cards(planes) {
    const g = new THREE.BufferGeometry(), vertices = [];
    for (const p of planes) {
      const v = p.attributes.position;
      for (const i of [0, 2, 1, 2, 3, 1]) vertices.push(v.getX(i), v.getY(i), v.getZ(i));
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(planes.flatMap(() => [0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 1, 1]), 2));
    g.computeVertexNormals(); return g;
  }
  const xy = new THREE.PlaneGeometry(1, 1), yz = xy.clone().rotateY(Math.PI / 2), xz = xy.clone().rotateX(-Math.PI / 2);
  geos.beamX = cards([xy, xz]); geos.beamY = cards([xy, yz]); geos.beamZ = cards([yz, xz]);
  geos.ledge = yz.clone();
  geos.paving = xz.clone().translate(0, 0.5, 0);
  geos.openBox = geos.box.clone();
  geos.openBox.setIndex(Array.from(geos.box.index.array).filter((_, i) => i < 18 || i >= 24));
  geos.lanternCap = new THREE.ConeGeometry(0.5, 1, 3, 1, true);
  geos.pediment = new THREE.BufferGeometry();
  geos.pediment.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0, 1, 0], 3));
  geos.pediment.computeVertexNormals();
  const waterGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const colors = [0xd9ba7c, 0x9db7a0, 0xd6a6a0, 0xa9bacb, 0xddd0ab, 0xc6b5a7];
  const modern = [0x9d998c, 0xa28d7d, 0xb48a76, 0x9fae9f];
  const fronts = [], canals = [{ s: 522.5, width: 25 }, { s: 4000, width: 22 }, { s: 4200, width: 22 }];
  let serial = 0;
  function put(a, mat, x, y, z, w, h, d, geo = 'box', color, tilt = 0) {
    if (geo === 'box' && mat === 'granite') geo = 'openBox';
    if (geo === 'box' && mat === 'iron') geo = h >= w && h >= d ? 'beamY' : w >= d ? 'beamX' : 'beamZ';
    else if (geo === 'box' && mat === 'trim') geo = 'ledge';
    else if (geo === 'box' && mat === 'pavement') geo = 'paving';
    else if (geo === 'box' && (mat === 'lampGlow' || mat === 'gold')) geo = 'beamY';
    else if (geo === 'cone' && mat === 'iron') geo = 'lanternCap';
    batch.push(`${geo}-${mat}`, () => geo === 'water' ? waterGeo : geos[geo], () => mats[mat], {
      x: a.x, z: a.z, rot: a.rot, position: [x, y, z], scale: [w, h, d], tilt,
      ...(color === undefined ? {} : { color: new THREE.Color(color) }),
    });
  }
  function point(a, x, y, z = 0) {
    return new THREE.Vector3(a.x + Math.cos(a.rot) * x + Math.sin(a.rot) * z, y,
      a.z - Math.sin(a.rot) * x + Math.cos(a.rot) * z);
  }
  function sign(a, side, x, y, z, w, h, k, kind) {
    const right = new THREE.Vector3(-side * Math.sin(a.rot), 0, -side * Math.cos(a.rot));
    if (kind) api.adSigns?.quad(point(a, x, y, z), right, up, w, h, api.adUV(kind, api.adCell(kind, k)));
    else api.signs.quad(point(a, x, y, z), right, up, w, h, horzUV(k % 32));
  }
  function panel(a, mat, x, y, z, w, h) { put(a, mat, x, y, z, 1, h, w, 'planeX'); }
  function rail(a, x, y, len, z = 0) {
    put(a, 'granite', x, y + 0.12, z, 0.48, 0.24, len);
    for (const dy of [0.48, 1.15]) put(a, 'iron', x, y + dy, z, 0.07, 0.065, len);
    const count = Math.ceil(len / 8), width = len / count;
    for (let n = 0; n < count; n++) panel(a, 'railing', x, y + 0.7, z - len / 2 + (n + 0.5) * width, width, 1.1);
  }
  function tree(a, x, y, z = 0) {
    put(a, 'granite', x, y + 0.12, z, 1.3, 0.24, 1.3);
    put(a, 'trunk', x, y + 2.3, z, 0.23, 4.6, 0.23);
    put(a, 'canopy', x, y + 5.1, z, 5, 6.2, 1, 'plane');
    put({ ...a, rot: a.rot + Math.PI / 2, ...{ x: point(a, x, 0, z).x, z: point(a, x, 0, z).z } }, 'canopy', 0, y + 5.1, 0, 5, 6.2, 1, 'plane');
  }
  function lamp(a, side, bridge) {
    const x = lateral(side, bridge ? HALF_W + 1.7 : 15.6), y = a.y;
    put(a, 'iron', x, y + 0.24, 0, 0.65, 0.48, 0.65);
    put(a, 'iron', x, y + 3.25, 0, 0.15, 6.5, 0.15);
    put(a, 'gold', x, y + 5.8, 0, 0.25, 0.12, 0.25);
    put(a, 'iron', x, y + 6.1, 0, 0.12, 0.12, 2.2);
    for (const z of [-1, 0, 1]) {
      put(a, 'iron', x, y + 6.45, z, 0.42, 0.7, 0.42);
      put(a, 'lampGlow', x, y + 6.45, z, 0.3, 0.47, 0.3);
      put(a, 'iron', x, y + 6.9, z, 0.6, 0.22, 0.6, 'cone');
    }
  }
  function car(a, side, i) {
    const x = lateral(side, 17.2), y = a.y + 0.32, long = i % 3 === 0 ? 4.8 : 4.1;
    const color = [0xd9c8a5, 0x6d8181, 0x8e342e, 0x333a42, 0xadb4b2][i % 5];
    put(a, 'carBody', x, y + 0.45, 0, 1.7, 0.68, long, 'box', color);
    put(a, 'carGlass', x, y + 1.04, -0.15, 1.5, 0.63, 2.05);
    put(a, 'carBody', x, y + 1.4, -0.15, 1.58, 0.12, 2.1, 'box', color);
    for (const z of [-1.3, 1.3]) for (const dx of [-0.83, 0.83]) put(a, 'iron', x + dx, y + 0.12, z, 0.22, 0.58, 0.58);
    for (const dx of [-0.55, 0.55]) {
      put(a, 'carLight', x + dx, y + 0.49, long / 2 + 0.02, 0.4, 0.23, 0.045);
      put(a, 'carTail', x + dx, y + 0.49, -long / 2 - 0.02, 0.38, 0.2, 0.045);
    }
    for (const z of [-long / 2, long / 2]) put(a, 'trim', x, y + 0.19, z, 1.8, 0.12, 0.12);
  }
  function facade(a, side, width, dist = 19.3, remote = false, corner = {}) {
    const id = serial++, petro = a.s >= 2100 && a.s < 2900 && !remote, soviet = a.s >= 4300;
    const palace = a.s >= 900 && a.s < 1250 && side < 0;
    const floors = petro || soviet ? 6 + id % 2 : palace ? 6 : 4 + id % 3;
    const height = palace ? 25 : floors * 3.15 + 3.1, depth = 15 + id % 7;
    const base = remote ? 0.7 : a.y, x = lateral(side, dist + depth / 2), fx = lateral(side, dist - 0.07);
    const color = palace ? 0xdac17d : petro ? modern[id % modern.length] : soviet ? [0xb9ad93, 0xb9b6ab, 0xc4b394][id % 3] : colors[id % colors.length];
    const p = point(a, x, 0);
    api.addBuilding({ x: p.x, z: p.z, w: depth, d: width, h: base + height, rot: a.rot });
    fronts.push({ s: a.s, side, dist, width, height, roadY: base });
    const detailed = detail && !remote;
    if (base > 1) put(a, 'granite', x, base / 2, 0, depth + 0.1, base, width);
    const res = detailed ? detail.facade(a, side, width, dist, { id, floors, height, depth, base, color, petro, soviet, palace, ...corner }) : null;
    if (!detailed) {
    put(a, 'stucco', x, (base + height) / 2, 0, depth, base + height, width, 'box', color);
    put(a, 'stone', lateral(side, dist + 0.08), base + 1.9, 0, 0.25, 3.8, width);
    for (const dy of [0.35, 3.8, height - 0.55, height]) put(a, 'trim', lateral(side, dist - 0.25), base + dy, 0, 0.65, dy === height ? 0.45 : 0.2, width + 0.45);
    put(a, 'roof', x, base + height + 0.65, 0, depth + 0.8, 1.1, width + 0.5);
    if (soviet) put(a, 'trim', fx, base + height - 0.75, 0, 1.2, 0.8, width + 0.8);
    if (!remote && id % 2 === 0) {
      put(a, 'roof', lateral(side, dist + 1.7), base + height + 1.6, 0, 2.3, 2.1, 2.3);
      panel(a, 'darkGlass', lateral(side, dist + 0.5), base + height + 1.6, 0, 1.1, 1.3);
    }
    if (id % 2 === 0) put(a, 'stone', x, base + height + 1.9, width / 4, 0.8, 2.3, 1.15);
    }
    const cols = Math.max(3, Math.round(width / 3.4)), spacing = width / cols;
    const strip = `windows${cols}`;
    if (!geos[strip]) {
      geos[strip] = geos.planeX.clone();
      const uv = geos[strip].attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * cols / 8);
    }
    if (!detailed) for (let f = 1; f < floors; f++) put(a, 'windowStrip', fx + side * 0.06, base + 3.1 + f * 3.15, 0, 1, 2.55, width, strip);
    for (let c = 0; c < cols; c++) {
      const z = -width / 2 + spacing * (c + 0.5);
      if (!detailed) panel(a, c % 3 === 0 ? 'darkGlass' : 'shopGlass', fx + side * 0.035, base + 1.85, z, spacing - 0.45, 2.65);
      if (c % 2 === 0 && !remote && !res?.skip.has(c)) {
        panel(a, 'kiosk', lateral(side, dist - 0.18), base + 3.2, z, spacing - 0.2, 0.7);
        sign(a, side, lateral(side, dist - 0.29), base + 3.2, z, spacing - 0.4, 0.57, id + c);
      }
      if (!detailed) for (let f = 1; f < floors; f++) {
        const y = base + 3.1 + f * 3.15;
        const bay = petro && c % 3 === 1 ? 0.7 : 0;
        if (bay) put(a, 'stone', fx + side * 0.35, y, z, 0.7, 3.1, 2.5);
        if (bay) panel(a, (id + c + f) % 4 === 0 ? 'litGlass' : 'darkGlass', fx + side * (bay + 0.035), y, z, 1.85, 2.55);
        if (f === 1 && !remote) {
          put(a, 'trim', fx + side * (bay + 0.1), y + 1.42, z, 0.35, 0.18, 2.2);
          if (!petro && !soviet && c % 2 === 0) put(a, 'trim', fx + side * 0.1, y + 1.52, z, 1, 0.65, 2.2, 'pediment');
        }
      }
    }
    if (a.s < 900 && !remote && !detailed) {
      for (let z = -width / 2 + spacing; z < width / 2; z += spacing * 2) put(a, 'trim', fx + side * 0.16, base + height / 2 + 1.5, z, 0.35, height - 3.6, 0.45);
      for (let y = 0.6; y < 3.6; y += 0.6) put(a, 'trim', fx + side * 0.1, base + y, 0, 0.04, 0.035, width);
    }
    if (!detailed) for (const z of [-width / 2 + 0.35, width / 2 - 0.35]) put(a, 'trim', fx, base + height / 2 + 1.5, z, 0.32, height - 3, 0.45);
    if (id % 3 === 0 && !remote) {
      put(a, 'kiosk', fx + side * 0.6, base + 2.9, -width / 4, 1.5, 0.16, width * 0.38);
      put(a, 'trim', fx + side * 1.2, base + 2.65, -width / 4, 0.12, 0.45, width * 0.38);
    }
    if (petro && id % 5 === 0) {
      put(a, 'stucco', x, base + height + 2, width / 3, 4.5, 4.4, 4.5, 'cyl12', color);
      put(a, 'roof', x, base + height + 5, width / 3, 5.5, 3.5, 5.5, 'cone');
    }
    if (!remote && id % 9 === 0) {
      put(a, 'iron', fx + side * 0.2, base + height - 3, 0, 0.3, 3.1, 8.4);
      sign(a, side, fx + side * 0.4, base + height - 3, 0, 8, 2.7, id % 16, 'wide');
    }
    if (!remote && id % 4 === 0) sign(a, side, fx + side * 0.2, base + 4.3, 0, Math.min(9, width * 0.6), 0.65, soviet ? 9 : id % 16, 'strip');
    if (soviet && id % 3 === 0) sign(a, side, fx + side * 0.2, base + 10, width * 0.32, 1.5, 5.8, 9, 'tall');
  }

  // Pavements follow the road height independently of the building rhythm.
  for (let s = 0; s < track.length; s += 8) {
    const a = anchor(api, s + 4), bridge = s >= 1250 && s < 2100;
    for (const side of [-1, 1]) {
      const x = lateral(side, 16.5);
      if (!bridge) {
        if (side < 0 && s >= 1020 && s < 1120) {
          put(a, 'pavement', lateral(side, 37), a.y + 0.1, 0, 36, 0.24, 8.6);
          if (a.y > 1) put(a, 'granite', lateral(side, 37), a.y / 2, 0, 36, a.y, 8.6);
        }
        put(a, 'pavement', x, a.y + 0.13, 0, 5.8, 0.28, 8.6);
        put(a, 'granite', lateral(side, 13.8), a.y + 0.23, 0, 0.35, 0.46, 8.6);
        if (a.y > 1) put(a, 'granite', x, a.y / 2, 0, 5.8, a.y, 8.6);
      } else rail(a, lateral(side, 14.5), a.y, 8.5);
    }
  }

  // Split frontage at the civic spaces, canal crossings and ten-metre side streets.
  const cuts = [0, 200, 260, 320, 360, 370, 410, 430, 505, 540, 810, 900, 930, 1020, 1064, 1096, 1120, 1180, 1250, 2100, 2900, 3000, 3080, 3230, 3600, 3650, 3950, 3986, 4014, 4186, 4214, 4300, 4370, 4455, 4485, 4650, 4727, 4793, track.length];
  for (let s = 140; s < track.length; s += 150) cuts.push(s, s + 10);
  cuts.sort((a, b) => a - b);
  const unique = [...new Set(cuts)];
  function crossing(s) { return (s >= 505 && s < 540) || (s >= 3986 && s < 4014) || (s >= 4186 && s < 4214); }
  for (let j = 0; j < unique.length - 1; j++) {
    const lo = unique[j], hi = unique[j + 1], mid = (lo + hi) / 2;
    if (mid >= 1250 && mid < 2100 || crossing(mid)) continue;
    const alley = mid >= 140 && (mid - 140) % 150 < 10;
    for (const side of [-1, 1]) {
      if (side > 0 && ((mid >= 320 && mid < 410) || (mid >= 930 && mid < 1180) || (mid >= 3000 && mid < 3230))) continue;
      if (side < 0 && mid >= 200 && mid < 430) continue;
      if (side > 0 && mid >= 505 && mid < 810) continue;
      if (side < 0 && (mid >= 1064 && mid < 1096 || mid >= 4727 && mid < 4793)) continue;
      if (side > 0 && mid >= 4370 && mid < 4485) continue;
      if (side < 0 && mid >= 4650 && mid < 4793) continue;
      const plaza = side < 0 && mid >= 260 && mid < 360;
      const parallel = side < 0 && mid >= 3650 && mid < 3950;
      const dist = plaza ? 90 : parallel ? 46 : side < 0 && mid >= 1020 && mid < 1120 ? 55 : 19.3;
      if (alley) {
        if (side < 0 && mid >= 1020 && mid < 1120) continue;
        const a = anchor(api, mid), x = lateral(side, 39);
        put(a, 'pavement', x, a.y + 0.08, 0, 43, 0.18, hi - lo);
        for (const z of [-8, 8]) {
          const p = point(a, lateral(side, 37), 0, z);
          if (api.clearOfTrack(p.x, p.z, 3)) facade({ ...a, x: p.x, z: p.z, rot: a.rot + side * Math.PI / 2 }, z > 0 ? side : -side, 25, 4);
        }
        continue;
      }
      const count = Math.max(1, Math.round((hi - lo) / 24)), span = (hi - lo) / count;
      for (let n = 0; n < count; n++) {
        const s = lo + (n + 0.5) * span, a = anchor(api, s);
        const p0 = track.sample(s - span / 2, side * dist), p1 = track.sample(s + span / 2, side * dist);
        const width = Math.max(3, Math.hypot(p1.x - p0.x, p1.z - p0.z) + 0.65);
        const near = point(a, lateral(side, dist), 0), centre = point(a, lateral(side, dist + 9), 0);
        if (api.clearOfTrack(near.x, near.z, 0) && api.clearOfTrack(centre.x, centre.z, 3)) facade(a, side, width, dist, false, { lo: n === 0, hi: n === count - 1 });
        else { rail(a, lateral(side, 18.6), a.y, span); tree(a, lateral(side, 20.5), a.y); }
      }
    }
  }

  // The square surfaces remain unoccupied for the landmark module.
  for (const [s, side, width, length] of [[315, -1, 160, 230], [1055, 1, 180, 250], [3115, 1, 145, 230]]) {
    for (let ds = -length / 2; ds < length / 2; ds += 8) {
      const a = anchor(api, s + ds + 4);
      put(a, 'square', lateral(side, 19 + width / 2), a.y + 0.06, 0, width, 0.14, 8.4, 'paving');
      if (Math.floor(ds / 8) % 3 === 0) put(a, 'trim', lateral(side, 19 + width / 2), a.y + 0.15, 0, width, 0.03, 0.25, 'paving');
    }
  }

  // Neva: one connected ribbon of water, with distant embankment street walls.
  for (let s = 1250; s < 2100; s += 25) {
    const a = anchor(api, s + 12.5);
    put(a, 'water', 0, 0.15, 0, 1200, 1, 36, 'water');
    if ((s - 1250) % 75 === 0) {
      put(a, 'granite', 0, Math.max(0.5, a.y / 2 - 0.5), 0, 11, Math.max(1, a.y - 1), 5);
      put(a, 'stone', 0, a.y - 1.1, 0, 24, 1.5, 6);
    }
    for (const side of [-1, 1]) {
      const bank = side < 0 ? 285 : 225, x = lateral(side, bank);
      put(a, 'granite', x, 1.7, 0, 4, 3.1, 35);
      put(a, 'pavement', lateral(side, bank + 9), 3.15, 0, 18, 0.35, 35);
      rail(a, x, 3.1, 25.5);
      if (!(side < 0 && s > 1420 && s < 1590) && !(side > 0 && s > 1770 && s < 1930)) {
        const p0 = track.sample(s, side * (bank + 19)), p1 = track.sample(s + 25, side * (bank + 19));
        facade({ ...a, y: 3 }, side, Math.max(16, Math.hypot(p1.x - p0.x, p1.z - p0.z) + 1), bank + 19, true);
      }
    }
  }

  // Perpendicular canals: banks run away from the road, not below the ground plane.
  for (const canal of canals) {
    const a = anchor(api, canal.s);
    for (const side of [-1, 1]) put(a, 'water', lateral(side, canal.s === 522.5 && side > 0 ? 34 : 137), 0.15, 0, canal.s === 522.5 && side > 0 ? 40 : 246, 1, canal.width, 'water');
    for (const side of [-1, 1]) for (const bank of [-1, 1]) {
      const short = canal.s === 522.5 && side > 0;
      const p = point(a, lateral(side, short ? 34 : 145), 0, bank * (canal.width / 2 + 1));
      const b = { ...a, x: p.x, z: p.z, y: 1, rot: a.rot + Math.PI / 2 };
      put(b, 'granite', 0, 0.8, 0, 2, 1.6, short ? 40 : 250);
      rail(b, 0, 1.6, short ? 40 : 250);
      for (let k = 0; k < 5; k++) {
        if (short) continue;
        const q = point(a, lateral(side, 45 + k * 42), 0, bank * (canal.width / 2 + 15));
        if (api.clearOfTrack(q.x, q.z, 10)) facade({ ...a, x: q.x, z: q.z, y: 0.5, rot: a.rot + Math.PI / 2 }, bank, 40, 0, true);
      }
    }
    for (const side of [-1, 1]) {
      rail(a, lateral(side, 14.6), a.y, canal.width + 5);
      put(a, 'stone', lateral(side, 14.6), Math.max(0.5, a.y / 2), 0, 1, Math.max(1, a.y), canal.width + 6);
      if (canal.s > 3900) {
        const arch = new THREE.Shape(), half = canal.width / 2;
        arch.moveTo(-half, 0); arch.quadraticCurveTo(0, 1.8, half, 0);
        arch.lineTo(half, 0.16); arch.quadraticCurveTo(0, 2.1, -half, 0.16); arch.closePath();
        const key = `arch${canal.width}`;
        if (!geos[key]) geos[key] = new THREE.ShapeGeometry(arch, 12).rotateY(Math.PI / 2);
        put(a, 'iron', lateral(side, 14.6), a.y + 0.5, 0, 1, 1, 1, key);
      }
    }
  }
  const griboyedov = { ...anchor(api, 522.5), ...{ x: track.sample(522.5, 35).x, z: track.sample(522.5, 35).z }, y: 1.1 };
  griboyedov.rot -= Math.atan2(85, 245);
  const canalLength = Math.hypot(85, 245);
  put(griboyedov, 'water', 0, 0.15, canalLength / 2, 25, 1, canalLength, 'water');
  for (const x of [-14, 14]) {
    put(griboyedov, 'granite', x, 0.8, canalLength / 2, 2, 1.6, canalLength);
    rail(griboyedov, x, 1.6, canalLength, canalLength / 2);
    put(griboyedov, 'pavement', x * 1.25, 1.6, canalLength / 2, 5, 0.2, canalLength);
  }
  for (let z = 18; z < canalLength - 38; z += 32) {
    const p = point(griboyedov, 0, 0, z);
    facade({ ...griboyedov, ...{ x: p.x, z: p.z }, s: 600 }, 1, 32.6, 21, true);
  }
  for (let s = 3650; s < 3950; s += 10) {
    const a = anchor(api, s + 5);
    put(a, 'water', 30, 0.15, 0, 18, 1, 11, 'water');
    for (const x of [20, 40]) { put(a, 'granite', x, 0.8, 0, 1.2, 1.6, 11); rail(a, x, 1.5, 10.5); }
    put(a, 'pavement', 43, 1.4, 0, 6, 0.3, 11);
  }

  for (let s = 12; s < track.length; s += 30) {
    const a = anchor(api, s), bridge = s >= 1250 && s < 2100;
    for (const side of [-1, 1]) {
      lamp(a, side, bridge);
      if (bridge) continue;
      if (Math.floor(s / 30) % 4 === 0) tree(a, lateral(side, 17.4), a.y, 7);
      if (Math.floor(s / 30) % 3 === 0) {
        const x = lateral(side, 17.2);
        put(a, 'trunk', x, a.y + 0.55, -5, 0.65, 0.18, 2.2);
        put(a, 'trunk', x - side * 0.24, a.y + 0.92, -5, 0.15, 0.7, 2.2);
        for (const z of [-5.8, -4.2]) put(a, 'iron', x, a.y + 0.28, z, 0.55, 0.6, 0.15);
        put(a, 'iron', x, a.y + 0.45, -2.8, 0.5, 0.9, 0.5);
      }
      if (Math.floor(s / 30) % 4 === 2 && !crossing(s)) car({ ...a, ...{ x: track.sample(s + 8).x, z: track.sample(s + 8).z } }, side, Math.floor(s / 30));
    }
  }
  for (let s = 8; s < track.length; s += 15) {
    if (s >= 1250 && s < 2100) continue;
    const a = anchor(api, s);
    for (const side of [-1, 1]) for (let n = 0; n < 1 + (Math.floor(s / 15) % 3 === 0 ? 1 : 0); n++) {
      const x = lateral(side, 15.5 + n * 0.9);
      put(a, n ? 'personA' : 'personB', x, a.y + 1.05, n * 1.2, 0.85, 2.05, 1, 'plane');
      put(a, n ? 'personA' : 'personB', x, a.y + 1.05, n * 1.2, 1, 2.05, 0.85, 'planeX');
    }
  }
  // Nevsky trolleybus wiring: two paired contact wires, suspended at 6.5 m.
  for (let s = 0; s < 900; s += 15) {
    const a = anchor(api, s + 7.5);
    for (const x of [-6.3, -5.6, 5.6, 6.3]) put(a, 'iron', x, a.y + 6.5, 0, 0.025, 0.025, 15.2);
    if (s % 30 === 0) {
      put(a, 'iron', 0, a.y + 6.65, 0, 31, 0.035, 0.035);
      for (const x of [-15.4, 15.4]) put(a, 'iron', x, a.y + 3.5, 0, 0.13, 7, 0.13);
    }
  }
  for (const [i, s] of [180, 760, 2450, 3370, 4560].entries()) {
    const a = anchor(api, s), side = i % 2 ? -1 : 1, x = lateral(side, 17.1);
    put(a, 'iron', x, a.y + 2, 0, 0.15, 4, 0.15);
    panel(a, 'metro', x, a.y + 4.1, 0, 1.4, 1.4);
    put(a, 'kiosk', lateral(side, 23), a.y + 1.8, 7, 6, 3.6, 7);
    put(a, 'roof', lateral(side, 23), a.y + 3.8, 7, 7, 0.35, 8);
    sign(a, side, lateral(side, 19.8), a.y + 3.15, 7, 5.3, 0.65, i === 4 ? 0 : 19);
    if (i === 4) {
      sign(a, side, lateral(side, 19.7), a.y + 2.1, 7, 4.5, 1.1, 0, 'strip');
      sign(a, side, lateral(side, 19.7), a.y + 4.9, 7, 6, 1.7, 9, 'wide');
    }
  }
  for (const s of [110, 650, 2340, 3000, 3510, 3890, 4370, 4820]) {
    const a = anchor(api, s), side = 1, x = lateral(side, 16.5);
    put(a, 'iron', x, a.y + 2.65, 0, 3.3, 0.18, 6);
    for (const z of [-2.7, 2.7]) put(a, 'iron', lateral(side, 18), a.y + 1.3, z, 0.12, 2.6, 0.12);
    panel(a, 'carGlass', lateral(side, 18), a.y + 1.35, 0, 5.4, 2.4);
    sign(a, side, lateral(side, 14.75), a.y + 2.65, 0, 5.5, 0.45, s < 900 ? 31 : 15);
  }
  {
    const a = anchor(api, 4780), side = 1;
    put(a, 'stucco', lateral(side, 19.15), a.y + 2.4, 0, 0.25, 4.8, 31, 'box', 0x996e54);
    for (const z of [-14, -7, 0, 7, 14]) put(a, 'stone', lateral(side, 18.9), a.y + 2.4, z, 0.45, 4.8, 0.45);
    sign(a, side, lateral(side, 18.8), a.y + 2.8, 0, 12, 2.3, 0, 'wide');
  }
  const meshes = batch.flush();
  if (detail) detail.finish();
  return { mats, geos, tex, fronts, canals, griboyedov: { ...griboyedov, length: canalLength }, trolleybusWirePath: [[0, 900]], meshes };
}
