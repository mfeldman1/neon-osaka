import { createIstanbulFacades, istanbulStyle } from '../../buildings/styles/istanbul.js';

const PAINT = ['#b99168', '#963e36', '#68928b', '#b78582', '#c8b99c', '#7e9cac', '#73815a', '#b17455', '#d2c6ae', '#979285', '#a99c87', '#c5ad91'];
const SHOPS = ['ÇAY BAHÇESİ', 'BÖREKÇİ', 'KARAKÖY LOKANTASI', 'BAKKAL', 'KUYUMCU', 'ECZANE', 'SİMİT FIRINI', 'KAHVEHANE', 'BALIKÇI', 'MANAV', 'KİTAPÇI', 'PASTANE'];

function batch(api) {
  const T = api.THREE, groups = new Map();
  const geometries = { box: new T.BoxGeometry(1, 1, 1), planeX: new T.PlaneGeometry(1, 1).rotateY(Math.PI / 2), planeY: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), planeZ: new T.PlaneGeometry(1, 1), post: new T.CylinderGeometry(1, 1, 1, 4), leaf: new T.IcosahedronGeometry(1, 0), ring: new T.TorusGeometry(1, 0.23, 3, 8) };
  const add = (shape, color, p, scale, rot = 0, lit = false, tilt = 0) => {
    if (shape === 'box') shape = scale[0] < 0.26 ? 'planeX' : scale[1] < 0.26 ? 'planeY' : scale[2] < 0.26 ? 'planeZ' : shape;
    const key = shape + lit;
    if (!groups.has(key)) groups.set(key, { shape, lit, entries: [] });
    groups.get(key).entries.push({ x: p[0], z: p[2], position: [0, p[1], 0], scale, rot, tilt, color: new T.Color(color) });
  };
  const flush = () => {
    const result = [];
    for (const { shape, lit, entries } of groups.values()) {
      const material = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.87, emissive: lit ? 0xd4aa6b : 0, emissiveIntensity: lit ? 0.22 : 0 }));
      result.push(api.addOrientedInstances(geometries[shape], material, entries, 'istanbul-street-' + shape + lit));
    }
    return result;
  };
  return { add, flush };
}

function surface(api, map = null) {
  const T = api.THREE, positions = [], uvs = [], colors = [];
  const area = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  };
  const quad = (a, b, c, d, color = '#ffffff', uv = [0, 0, 1, 1]) => {
    const col = new T.Color(color), [u0, v0, u1, v1] = uv;
    for (const tri of [[[a,u0,v0],[b,u1,v0],[c,u1,v1]], [[a,u0,v0],[c,u1,v1],[d,u0,v1]]]) {
      if (area(tri[0][0], tri[1][0], tri[2][0]) < 1e-6) continue;
      for (const [p, u, v] of tri) { positions.push(...p); uvs.push(u, v); colors.push(col.r, col.g, col.b); }
    }
  };
  const material = api.fogMaterial(new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.9, emissiveMap: map, emissive: map ? 0xffffff : 0, emissiveIntensity: map ? 0.24 : 0 }));
  const flush = name => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3)); g.computeVertexNormals();
    const mesh = new T.Mesh(g, material); mesh.name = name; api.scene.add(mesh);
  };
  return { quad, flush, material };
}

function facadeAtlas(api) {
  return api.makeCanvasTexture(2048, 2048, ctx => {
    for (let k = 0; k < 16; k++) {
      ctx.save(); ctx.translate(k % 4 * 512, Math.floor(k / 4) * 512);
      ctx.fillStyle = PAINT[k % PAINT.length]; ctx.fillRect(0, 0, 512, 512);
      const stone = k >= 8;
      ctx.strokeStyle = stone ? '#b9ac95' : '#605243'; ctx.lineWidth = 2;
      for (let y = 8; y < 387; y += stone ? 34 : 11) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
        if (stone) for (let x = (y % 3) * 45; x < 512; x += 104) ctx.strokeRect(x, y, 104, 34);
      }
      for (const x of [4, 496]) { ctx.fillStyle = '#dbcaab'; ctx.fillRect(x, 0, 12, 399); }
      for (const y of [4, 120, 247, 376]) {
        ctx.fillStyle = '#51443c'; ctx.fillRect(0, y + 7, 512, 5);
        ctx.fillStyle = '#d1bb96'; ctx.fillRect(0, y, 512, stone ? 10 : 5);
      }
      for (let floor = 0; floor < 3; floor++) for (let col = 0; col < 3; col++) {
        const x = 34 + col * 160, y = 28 + floor * 126;
        ctx.fillStyle = '#ddc39c'; ctx.fillRect(x - 7, y - 7, 124, 90);
        const glass = ctx.createLinearGradient(x, y, x, y + 77);
        const lit = (k + col + floor * 3) % 5 !== 0;
        glass.addColorStop(0, lit ? '#e8bd77' : '#28383d'); glass.addColorStop(1, lit ? '#8a6542' : '#34454c');
        ctx.fillStyle = glass; ctx.fillRect(x, y, 110, 77);
        ctx.fillStyle = '#483d35'; ctx.fillRect(x + 52, y, 6, 77); ctx.fillRect(x, y + 37, 110, 5);
        ctx.fillStyle = '#e3d3b2'; ctx.fillRect(x + 5, y + 2, 9, 73); ctx.fillRect(x + 95, y + 2, 9, 73);
        if (stone) {
          ctx.fillStyle = '#3a4242'; ctx.fillRect(x - 10, y + 66, 130, 5);
          for (let bx = x - 5; bx < x + 120; bx += 13) ctx.fillRect(bx, y + 68, 3, 25);
          ctx.fillStyle = '#d5c5a8'; ctx.fillRect(x - 10, y + 93, 130, 7);
        }
      }
      ctx.fillStyle = '#383a34'; ctx.fillRect(0, 389, 512, 123);
      for (const x of [12, 182, 350]) {
        const glow = ctx.createLinearGradient(x, 423, x, 510); glow.addColorStop(0, '#e5c68a'); glow.addColorStop(1, '#886c46');
        ctx.fillStyle = glow; ctx.fillRect(x, 421, 150, 86);
        ctx.fillStyle = '#393c35'; ctx.fillRect(x + 72, 421, 5, 86); ctx.fillRect(x, 480, 150, 5);
        ctx.fillStyle = '#b87d44';
        for (let sx = x + 8; sx < x + 145; sx += 23) { ctx.fillRect(sx, 467, 17, 12); ctx.fillRect(sx + 3, 489, 12, 9); }
      }
      ctx.fillStyle = ['#573c30', '#7d272b', '#284b42', '#243c4a'][k % 4]; ctx.fillRect(0, 383, 512, 43);
      ctx.strokeStyle = '#d9b57a'; ctx.lineWidth = 3; ctx.strokeRect(8, 387, 496, 35);
      ctx.fillStyle = '#fff0c7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 32px Arial, sans-serif';
      ctx.fillText(SHOPS[k % SHOPS.length], 256, 405, 480);
      ctx.restore();
    }
  });
}

const waterfront = (s, side) => side === 1 && s < 1350;
const tramStreet = (s, side) => side === -1 && s > 1410 && s < 1770;
const frontage = (s, side) => waterfront(s, side) ? 28 : tramStreet(s, side) ? 26 : 22.5;

export function buildFrontage(api) {
  const T = api.THREE, k = batch(api), atlas = facadeAtlas(api);
  const walls = surface(api, atlas), roofs = surface(api), paving = surface(api);
  const facades = createIstanbulFacades(api, walls.material);
  const n = Math.ceil(api.track.length / 7), step = api.track.length / n;
  const point = (s, d, y = 0) => { const p = api.track.sample(s, d); return [p.x, p.y + y, p.z]; };
  const up = (p, y) => [p[0], p[1] + y, p[2]];
  let buildings = 0, openings = 0;
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const a = i * step, b = (i + 1) * step, s = (a + b) / 2, edge = frontage(s, side);
    const inner = [point(a, side * 14.3, 0.12), point(b, side * 14.3, 0.12)];
    const outer = [point(a, side * edge, 0.12), point(b, side * edge, 0.12)];
    paving.quad(inner[0], inner[1], outer[1], outer[0], '#797366');
    for (let slab = a; slab < b; slab += 2) paving.quad(point(slab, side * 14.5, 0.135), point(slab + 0.035, side * 14.5, 0.135), point(slab + 0.035, side * edge, 0.135), point(slab, side * edge, 0.135), '#55594f');
    for (const d of [14.4, 17.7, edge - 0.3]) {
      const p = api.track.sample(s, side * d), q = api.track.sample(b, side * d), r = api.track.sample(a, side * d);
      k.add('box', d === 14.4 ? '#c7b899' : '#9b917c', [p.x, p.y + 0.16, p.z], [0.11, 0.2, q.distanceTo(r) + 0.12], api.track.headingAt(s));
    }
    paving.quad(inner[0], outer[0], up(outer[0], -0.13), up(inner[0], -0.13), '#b8aa91');
    if (waterfront(s, side)) continue;
    const alley = i % 79 === 55;
    if (alley) {
      openings++;
      paving.quad(outer[0], outer[1], point(b, side * 72, 0.15), point(a, side * 72, 0.15), '#444744');
    }
    for (let row = 0; row < 3; row++) {
      if (row && i % 2) continue;
      if (!row && alley) continue;
      const aa = row ? a - step * 0.5 : a, bb = row ? b + step * 0.5 : b;
      const near = edge + row * 18, far = near + (row ? 20 : 15);
      const lift = row * 4.5;
      const cell = (i * 7 + (side === 1 ? 5 : 0) + row * 3) % 16;
      const h = row ? 17 + row * 5 + (i % 4) * 2 : 11 + (i % 4) * 2 + (cell >= 8 ? 3 : 0);
      const f0 = point(aa, side * near, lift), f1 = point(bb, side * near, lift);
      const r0 = point(aa, side * far, lift), r1 = point(bb, side * far, lift);
      if (row && (!api.clearOfTrack(r0[0], r0[2], 0) || !api.clearOfTrack(r1[0], r1[2], 0))) continue;
      const uv = [(cell % 4 * 512 + 2) / 2048, 1 - (Math.floor(cell / 4) * 512 + 510) / 2048, (cell % 4 * 512 + 510) / 2048, 1 - (Math.floor(cell / 4) * 512 + 2) / 2048];
      const face = (l, r) => walls.quad(l, r, up(r, h), up(l, h), '#ffffff', uv);
      const detailed = !row && facades?.add({ s, i, side, cell, e0: f0, e1: f1, h, depth: far - near });
      if (!detailed) { if (side === -1) face(f0, f1); else face(f1, f0); }
      face(r0, f0); face(f1, r1); face(r1, r0);
      if (row) roofs.quad(up(f0, -lift - 2), up(f1, -lift - 2), f1, f0, '#837967');
      const ridge0 = f0.map((v, j) => (v + r0[j]) / 2), ridge1 = f1.map((v, j) => (v + r1[j]) / 2);
      const roof = detailed ? istanbulStyle(i, side, cell).roof : { type: 'gable', ridge: 2.1 }, rh = h + roof.ridge;
      if (roof.type === 'flat') roofs.quad(up(f0, h), up(f1, h), up(r1, h), up(r0, h), '#6d675d');
      else {
        const hip = roof.type === 'hip' ? Math.min(0.3, 2.2 / Math.max(1, Math.hypot(f1[0] - f0[0], f1[2] - f0[2]))) : 0;
        const q0 = ridge0.map((v, j) => v + (ridge1[j] - v) * hip), q1 = ridge1.map((v, j) => v + (ridge0[j] - v) * hip);
        roofs.quad(up(f0, h), up(f1, h), up(q1, rh), up(q0, rh), '#755144');
        roofs.quad(up(q0, rh), up(q1, rh), up(r1, h), up(r0, h), '#61473c');
        roofs.quad(up(f0, h), up(r0, h), up(q0, rh), up(q0, rh), '#755144');
        roofs.quad(up(f1, h), up(q1, rh), up(r1, h), up(r1, h), '#755144');
      }
      const p = api.track.sample(s, side * (near + far) / 2), width = api.track.sample(aa, side * near).distanceTo(api.track.sample(bb, side * near));
      api.addBuilding({ x: p.x, z: p.z, w: far - near, d: width, h: h + lift, rot: api.track.headingAt(s) }); buildings++;
      if (row || detailed) continue;
      const rot = api.track.headingAt(s), normal = new T.Vector3(side * Math.cos(rot), 0, -side * Math.sin(rot));
      const center = api.track.sample(s, side * near);
      const add = (color, y, offset, scale, lit = false) => k.add('box', color, [center.x + normal.x * offset, center.y + y, center.z + normal.z * offset], scale, rot, lit);
      add('#d5bc97', h - 0.2, 0.2, [0.75, 0.4, width + 0.4]);
      add('#403a33', h + 0.1, 0.3, [1, 0.2, width + 0.8]);
      for (const y of [3.35, 6.7, 10]) if (y < h - 1) add('#c8b28d', y, 0.1, [0.2, 0.14, width]);
      if (cell < 8) {
        add(PAINT[cell], 6.5, 0.55, [1.15, 3.1, width * 0.66]);
        add('#d1ad6e', 6.65, 1.15, [0.06, 2.1, width * 0.53], true);
        for (const dz of [-0.2, 0, 0.2]) {
          const q = api.track.sample(s + width * dz, side * (near - 1.22));
          k.add('box', '#4a4034', [q.x, q.y + 6.65, q.z], [0.08, 2.2, 0.09], rot);
        }
        add('#554438', 6.65, 1.22, [0.08, 0.08, width * 0.55]);
        add('#654b3a', 8.2, 0.65, [1.5, 0.22, width * 0.73]);
      } else {
        add('#c7b79a', 6.3, 0.5, [1.1, 0.18, width * 0.75]);
        add('#343c3c', 7, 1.05, [0.08, 0.08, width * 0.75]);
        for (const dz of [-0.28, -0.14, 0, 0.14, 0.28]) {
          const q = api.track.sample(s + width * dz, side * (near - 1.05));
          k.add('box', '#343c3c', [q.x, q.y + 6.7, q.z], [0.07, 0.8, 0.07], rot);
        }
      }
      const canopy = i % 3 === 0 ? '#8d3731' : '#34594f';
      for (let stripe = 0; stripe < 8; stripe++) {
        const q = api.track.sample(s + (stripe / 8 - 0.4375) * width * 0.9, side * (near - 0.85));
        k.add('box', stripe % 2 ? '#d5c39b' : canopy, [q.x, q.y + 2.65, q.z], [1.7, 0.1, width * 0.9 / 8 + 0.02], rot, false, side * 0.13);
      }
    }
  }
  facades?.finish();
  walls.flush('istanbul-continuous-shop-frontage'); roofs.flush('istanbul-hillside-roofs'); paving.flush('istanbul-sidewalks'); k.flush();
  api.scene.userData.istanbulFrontage = { spacing: step, buildings, openings, rows: 3 };
}

export function buildStreetLife(api) {
  const T = api.THREE, k = batch(api);
  const art = api.makeCanvasTexture(1024, 512, ctx => {
    const words = ['İETT · DURAK', 'BÜFE · GAZETE', 'TAKSİ', 'DOLMUŞ', 'İSTANBUL', 'SİMİT', 'ÇAY · KAHVE', 'KARAKÖY'];
    for (let i = 0; i < 8; i++) {
      const x = i % 2 * 512, y = Math.floor(i / 2) * 128;
      ctx.fillStyle = ['#e2bc38', '#224d48', '#e5b425', '#aabbab'][i % 4]; ctx.fillRect(x, y, 512, 128);
      ctx.fillStyle = i % 2 ? '#fff3ce' : '#202f36'; ctx.font = 'bold 49px Arial, sans-serif';ctx.textAlign = 'center';ctx.textBaseline = 'middle'; ctx.fillText(words[i], x + 256, y + 64, 490);
    }
  });
  const signs = surface(api, art);
  const at = (s, d, y = 0) => { const p = api.track.sample(s, d); return [p.x, p.y + y, p.z]; };
  const add = (shape, color, s, d, y, scale, lit = false, rot = 0) => k.add(shape, color, at(s, d, y), scale, api.track.headingAt(s) + rot, lit);
  const sign = (s, side, d, y, width, height, cell) => {
    const center = api.track.sample(s, side * d), rot = api.track.headingAt(s), right = new T.Vector3(-side * Math.sin(rot), 0, -side * Math.cos(rot)).multiplyScalar(width / 2);
    const a = [center.x - right.x, center.y + y - height / 2, center.z - right.z], b = [center.x + right.x, a[1], center.z + right.z];
    signs.quad(a, b, [b[0], b[1] + height, b[2]], [a[0], a[1] + height, a[2]], '#ffffff', [(cell % 2 * 512 + 2) / 1024, 1 - (Math.floor(cell / 2) * 128 + 126) / 512, (cell % 2 * 512 + 510) / 1024, 1 - (Math.floor(cell / 2) * 128 + 2) / 512]);
  };
  const vehicle = (s, side, van = false, color = '#d5aa28') => {
    const d = side * 16.1, h = van ? 1.5 : 0.9, length = van ? 5.6 : 4.3;
    add('box', color, s, d, 0.7, [1.85, 0.9, length]);
    add('box', '#263c43', s - 0.25, d, 1.5, [1.65, h, van ? 4.4 : 2.25]);
    add('box', color, s - 0.25, d, van ? 2.3 : 2, [1.8, 0.15, van ? 4.6 : 2.4]);
    for (const z of [-length * 0.32, length * 0.32]) for (const dx of [-0.88, 0.88]) {
      add('box', '#24282a', s + z, d + dx, 0.4, [0.24, 0.65, 0.68]);
      add('box', '#a7a394', s + z, d + dx * 1.05, 0.4, [0.05, 0.3, 0.34]);
    }
    for (const dx of [-0.57, 0.57]) {
      add('box', '#f1d49a', s + length * 0.5 + 0.03, d + dx, 0.8, [0.43, 0.2, 0.08], true);
      add('box', '#ac3d2e', s - length * 0.5 - 0.03, d + dx, 0.8, [0.43, 0.2, 0.08]);
    }
    if (van) {
      for (const z of [-1.3, 0, 1.3]) add('box', color, s + z, d, 1.5, [1.82, 1.4, 0.09]);
      sign(s, side, Math.abs(d) - 0.94, 1.7, 3.3, 0.35, 3);
    } else if (color === '#d5aa28') {
      add('box', '#f4d45d', s, d, 2.13, [0.65, 0.22, 0.45]);
      sign(s, side, Math.abs(d) - 0.94, 0.85, 1.25, 0.3, 2);
    }
  };
  for (let i = 0, s = 9; s < api.track.length; i++, s += 14) for (const side of [-1, 1]) {
    const edge = frontage(s, side), d = side * 18.5, water = waterfront(s, side), tram = tramStreet(s, side);
    add('post', '#424b48', s, side * 14.8, 0.65, [0.09, 1.25, 0.09]);
    add('post', '#c7b381', s, side * 14.8, 1.2, [0.105, 0.08, 0.105]);
    if (i % 3 === 0) {
      add('post', '#303e3e', s, side * 18.1, 3.4, [0.11, 6.5, 0.11]);
      add('box', '#303e3e', s, side * 17.7, 6.4, [0.95, 0.12, 0.13]);
      add('box', '#e8bf78', s, side * 17.3, 6.05, [0.5, 0.65, 0.5], true);
      add('box', '#303e3e', s, side * 17.3, 6.45, [0.75, 0.14, 0.75]);
    }
    if (i % 4 === 1 && !tram) vehicle(s, side, i % 12 === 1, ['#d5aa28', '#ddd6c5', '#768b8a', '#a24c3e'][Math.floor(i / 4) % 4]);
    if (i % 4 === 2) {
      add('box', '#333e39', s, d, 0.21, [1.8, 0.09, 1.8]);
      for (let z = -0.7; z <= 0.7; z += 0.35) add('box', '#9d9783', s + z, d, 0.27, [1.7, 0.035, 0.06]);
      add('post', '#6c5842', s, d, 2, [0.18, 3.6, 0.18]);
      add('leaf', '#3d5644', s, d, 4.5, [1.5, 2.1, 1.5]);
      add('post', '#4a5b4b', s + 2.7, d, 0.7, [0.37, 1.05, 0.37]);
    }
    if (i % 6 === 0 || water && i % 3 === 1) {
      for (const dy of [0.6, 1.15]) add('box', '#8b6c43', s + 3, d, dy, [0.65, 0.12, 2.1]);
      for (const z of [2.3, 3.7]) add('box', '#3b4540', s + z, d, 0.45, [0.65, 0.7, 0.1]);
    }
    if (water) {
      for (const delta of [-5, 0, 5]) {
        add('post', '#465855', s + delta, side * 27.6, 0.8, [0.07, 1.3, 0.07]);
        for (const y of [0.6, 1.3]) add('box', '#69776a', s + delta, side * 27.6, y, [0.07, 0.07, 5.1]);
      }
      if (i % 7 === 0) {
        add('box', '#5b5f5c', s, side * 26.6, 0.5, [0.5, 0.7, 0.45]);
        add('box', '#465664', s, side * 26.6, 1.15, [0.65, 0.65, 0.45]);
        add('leaf', '#b7997b', s, side * 26.6, 1.7, [0.23, 0.28, 0.23]);
        k.add('post', '#383d3c', at(s, side * 28.5, 2.2), [0.025, 4, 0.025], api.track.headingAt(s), false, side * 0.55);
        add('box', '#b6a992', s + 0.9, side * 26.6, 0.4, [0.4, 0.45, 0.4]);
      }
      continue;
    }
    if (i % 6 === 2) {
      for (const ds of [-1.1, 1.1]) {
        add('post', '#865b38', s + ds, side * (edge - 2), 0.8, [0.5, 0.1, 0.5]);
        add('post', '#343c35', s + ds, side * (edge - 2), 0.48, [0.07, 0.6, 0.07]);
        for (const dz of [-0.8, 0.8]) {
          add('box', '#65452e', s + ds + dz, side * (edge - 2), 0.5, [0.6, 0.12, 0.6]);
          add('box', '#65452e', s + ds + dz, side * (edge - 2.3), 0.86, [0.12, 0.65, 0.6]);
          for (const leg of [-0.2, 0.2]) add('box', '#3b3c33', s + ds + dz + leg, side * (edge - 2), 0.32, [0.07, 0.35, 0.45]);
        }
        add('post', '#bd8958', s + ds, side * (edge - 2), 0.97, [0.08, 0.25, 0.08]);
      }
    }
    if (i % 11 === 4) {
      for (let crate = 0; crate < 3; crate++) {
        add('box', '#927244', s + crate * 0.85, side * (edge - 0.9), 0.5, [0.75, 0.65, 0.85]);
        for (let f = 0; f < 3; f++) add('leaf', ['#b97b37', '#768449', '#aa4e31'][crate], s + crate * 0.85 + (f - 1) * 0.2, side * (edge - 0.9), 0.88, [0.18, 0.18, 0.28]);
      }
      add('box', '#8d3934', s + 2, side * (edge - 0.2), 1.9, [0.12, 2.7, 1.2]);
      for (const y of [1, 1.5, 2, 2.5]) add('box', '#d3ac6a', s + 2, side * (edge - 0.3), y, [0.13, 0.12, 1]);
    }
    if (i % 19 === 5) {
      add('box', '#7e292d', s, side * (edge - 1.6), 0.85, [1.4, 1.25, 2.1]);
      add('box', '#acb79d', s, side * (edge - 1.6), 1.75, [1.3, 0.6, 2]);
      add('box', '#8e3330', s, side * (edge - 1.6), 2.25, [1.8, 0.2, 2.6]);
      for (let ring = 0; ring < 4; ring++) add('ring', '#d09b4b', s + (ring - 1.5) * 0.4, side * (edge - 2.31), 1.8, [0.17, 0.17, 0.17]);
      sign(s, side, edge - 2.33, 1, 1.8, 0.45, 5);
    }
    if (i % 31 === 8) {
      add('box', '#2c534a', s, side * (edge - 1.2), 1.4, [1.8, 2.5, 3.7]);
      add('box', '#d4bc7d', s, side * (edge - 2.15), 1.65, [0.06, 1.1, 3.2], true);
      sign(s, side, edge - 2.2, 2.55, 3.6, 0.65, 1);
      add('box', '#684b33', s + 3, side * (edge - 1.2), 0.38, [0.7, 0.5, 1.2]);
      for (const ds of [-0.25, 0.25]) add('box', '#b8aa77', s + 3 + ds, side * (edge - 1.2), 0.72, [0.55, 0.2, 0.15]);
    }
    if (i % 37 === 13) {
      for (const ds of [-2.5, 2.5]) add('post', '#727e70', s + ds, side * 19.5, 1.7, [0.07, 3.1, 0.07]);
      add('box', '#686e62', s, side * 20, 3.3, [2.6, 0.2, 6.1]);
      add('box', '#9ba696', s, side * 21.1, 1.9, [0.08, 2.3, 5.5]);
      add('box', '#928057', s, side * 20.5, 0.7, [0.5, 0.18, 4]);
      sign(s, side, 18.8, 2.9, 4.7, 0.6, 0);
    }
  }
  const moving = [];
  for (let j = 0; j < 3; j++) {
    const group = new T.Group(); api.scene.add(group);
    const material = api.fogMaterial(new T.MeshStandardMaterial({ color: j % 2 ? 0xd1ba7d : 0xe6b32a, roughness: 0.7 }));
    for (const [w,h,d,x,y,z] of [[1.9,.8,4.5,0,.8,0],[1.6,.9,2.5,0,1.6,-.25]]) {
      const m = new T.Mesh(new T.BoxGeometry(w,h,d), material); m.position.set(x,y,z); group.add(m);
    }
    const glass = new T.Mesh(new T.BoxGeometry(1.65,.6,2.3), api.fogMaterial(new T.MeshStandardMaterial({ color: 0x293e47 })));
    glass.position.set(0,1.6,-.25); group.add(glass);
    for (const x of [-.93,.93]) for (const z of [-1.4,1.4]) {
      const wheel = new T.Mesh(new T.BoxGeometry(.2,.6,.7), api.fogMaterial(new T.MeshStandardMaterial({ color: 0x292d2e })));wheel.position.set(x,.4,z);group.add(wheel);
    }
    moving.push(group);
  }
  for (const [x,z,size] of [[250,150,1],[940,180,0.7],[650,110,0.55]]) {
    const y = 0.6;
    k.add('box', '#d8cdb0', [x,y,z], [9*size,2*size,28*size]);
    k.add('box', '#2f4e56', [x,y+2*size,z], [8*size,2*size,20*size]);
    k.add('box', '#d8cdb0', [x,y+3.3*size,z], [9*size,.4,24*size]);
    for (const dz of [-8,-4,0,4,8]) k.add('box', '#cba46a', [x+4.1*size,y+2*size,z+dz*size], [.1,1.2*size,2.3*size], 0, true);
    k.add('post', '#b79555', [x,y+5*size,z+4*size], [.3,4*size,.3]);
  }
  signs.flush('istanbul-street-lettering'); k.flush();
  return { update(dt, t) {
    moving.forEach((m,j) => { const z = -45 + ((t * (j + 7) + j * 170) % 580); m.position.set(546 + (j % 2 ? 5 : -5), 23.5, z); m.rotation.y = j % 2 ? Math.PI : 0; });
  } };
}
