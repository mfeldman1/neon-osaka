import { createNewYorkDetail } from '../../buildings/styles/newyork.js';

export function districtAt(s, length) {
  if (s < 600 || s > length - 180) return 0;
  if (s < 1550 || s >= 3450 && s < 4250) return 1;
  if (s < 2450) return 2;
  if (s >= 2850 && s < 3450) return 4;
  return 3;
}

export function buildFrontage(api, k) {
  const { T } = k, length = api.track.length;
  const palette = [
    ['#756d60', '#948577', '#6c7377', '#b1a18a'],
    ['#b5ab97', '#c4b69b', '#8a9294', '#a79882'],
    ['#c3bda8', '#8e9995', '#a7a79b', '#956657'],
    ['#75483a', '#935c48', '#684d42', '#a87857'],
    ['#8c7965', '#995b45', '#a9a18d', '#686e6c'],
  ];
  const shops = ['DELI & GROCERY', 'PIZZA', 'BODEGA', 'PHARMACY', 'DINER', 'BAGELS', 'LAUNDROMAT', 'WINE & SPIRITS', 'BANK', 'COFFEE'];
  const awnings = [0x315143, 0x713c35, 0x3d4b61, 0x9c8659, 0x53504a];
  const awningColors = awnings.map(color => new T.Color(color));
  const atlas = api.makeCanvasTexture(2560, 2560, ctx => {
    for (let cell = 0; cell < 50; cell++) {
      const x = 0, district = Math.floor(cell / 10), variant = cell % 10;
      ctx.save(); ctx.translate(variant * 256, district * 512); ctx.scale(0.5, 0.5);
      ctx.fillStyle = palette[district][variant % 4]; ctx.fillRect(x, 0, 512, 1024);
      if (district >= 3 || district === 2 && variant % 4 === 3) {
        ctx.strokeStyle = 'rgba(40,26,20,.3)'; ctx.lineWidth = 2;
        for (let y = 0; y < 830; y += 13) for (let col = 0; col < 17; col++) ctx.strokeRect(col * 32 - (y % 26 ? 16 : 0), y, 32, 13);
      }
      for (let y = 30; y < 820; y += 96) {
        ctx.fillStyle = '#5c554a'; ctx.fillRect(x, y - 8, 512, 8);
        for (let col = 0; col < 6; col++) {
          const left = x + 18 + col * 83, width = district === 2 ? 62 : 52 + variant % 3 * 3;
          ctx.fillStyle = '#d4c8ae'; ctx.fillRect(left - 6, y - 5, width + 12, 82);
          ctx.fillStyle = '#222c30'; ctx.fillRect(left, y, width, 72);
          ctx.fillStyle = (col * 7 + Math.floor(y / 96) * 3 + cell) % 5 < 3 ? '#bca879' : '#394746';
          ctx.fillRect(left + 5, y + 5, width - 10, 62);
          ctx.fillStyle = '#393d38'; ctx.fillRect(left + width / 2 - 2, y, 4, 72); ctx.fillRect(left, y + 35, width, 3);
        }
      }
      ctx.fillStyle = '#282923'; ctx.fillRect(x, 828, 512, 196);
      ctx.fillStyle = '#' + awnings[variant % awnings.length].toString(16).padStart(6, '0'); ctx.fillRect(x + 8, 835, 496, 60);
      ctx.fillStyle = '#f7d896'; ctx.font = 'bold 35px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(shops[variant], x + 256, 877);
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = '#d5ad66'; ctx.fillRect(x + 14 + c * 125, 905, 110, 106);
        ctx.fillStyle = '#8a7046'; ctx.fillRect(x + 18 + c * 125, 944, 102, 5);
      }
      ctx.fillStyle = '#dfd3bb'; ctx.fillRect(x, 10, 512, 11);
      ctx.restore();
    }
  });
  const material = api.fogMaterial(new T.MeshStandardMaterial({ map: atlas, emissiveMap: atlas, emissive: 0xbba178, emissiveIntensity: 0.21, roughness: 0.86, side: T.DoubleSide }));
  const positions = [], uvs = [], pavement = [], pavementUV = [];
  function quad(points, tex, out = positions, uv = uvs, reverse = false) {
    const order = reverse ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const i of order) { out.push(...points[i].toArray()); uv.push(...tex[i]); }
  }
  const top = (p, h) => p.clone().add(new T.Vector3(0, h, 0));
  const count = Math.ceil(length / 8), step = length / count;
  const detail = createNewYorkDetail(api);
  k.materials.awning = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }));
  k.materials.hydrant = api.fogMaterial(new T.MeshStandardMaterial({ color: 0xad3926, roughness: 0.7 }));
  const cylinder = new T.CylinderGeometry(0.22, 0.24, 1, 8);
  const tank = new T.CylinderGeometry(2, 2, 4.5, 10), cap = new T.ConeGeometry(2.3, 1, 10);
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const s = i * step, next = (i + 1) * step, middle = (s + next) / 2;
    const district = districtAt(middle, length), block = Math.floor(i / 2);
    const variant = (block * 7 + (side > 0 ? 3 : 0) + district * 2) % 10;
    let height = [54, 30, 23, 21, 18][district] + (variant % 5) * [5, 3, 1.8, 2, 2][district] + Math.floor(variant / 5);
    if (district === 1 && s >= 3450) height = 24 + variant % 5 * 2;
    const center = api.track.sample(middle, side * 21);
    for (const frame of api.scene.userData.newyorkFraming) {
      const eye = api.track.sample(frame.view), dx = frame.point.x - eye.x, dz = frame.point.z - eye.z;
      const t = ((center.x - eye.x) * dx + (center.z - eye.z) * dz) / (dx * dx + dz * dz);
      if (t > 0 && t < 1 && Math.hypot(center.x - eye.x - t * dx, center.z - eye.z - t * dz) < 18 + t * frame.radius) height = 4.3;
    }
    const a = api.track.sample(s, side * 21), b = api.track.sample(next, side * 21);
    const c = api.track.sample(next, side * 45), d = api.track.sample(s, side * 45);
    const setback = height < 8 ? 0 : variant % 3 * 0.65;
    const insetA = api.track.sample(s, side * (21 + setback)), insetB = api.track.sample(next, side * (21 + setback));
    const A = top(insetA, height), B = top(insetB, height), C = top(c, height), D = top(d, height);
    const floorA = top(a, 4.3), floorB = top(b, 4.3), innerA = top(insetA, 4.3), innerB = top(insetB, 4.3), floorC = top(c, 4.3), floorD = top(d, 4.3);
    const u0 = (variant + 0.004) / 10, u1 = (variant + 0.996) / 10, v0 = 1 - (district + 1) / 5, v = value => v0 + value / 5;
    const part = i % 2 / 2, left = u0 + (u1 - u0) * (side > 0 ? 1 - part : part), right = u0 + (u1 - u0) * (side > 0 ? 0.5 - part : part + 0.5);
    const screens = district === 0 && height > 50 && i % 3 === 0;
    detail.segment({ s, next, side, district, variant, block, i, height, setback, screens, color: palette[district][variant % 4], awning: awningColors[variant % awningColors.length].toArray() });
    const plain = [[u0, v(0.99)], [u0 + 0.002, v(0.99)], [u0 + 0.002, v(0.98)], [u0, v(0.98)]];
    quad([A, B, C, D], plain);
    const windows = [[u0, v(0.22)], [u1, v(0.22)], [u1, v(1)], [u0, v(1)]];
    const storefront = [[u0, v(0)], [u1, v(0)], [u1, v(0.19)], [u0, v(0.19)]];
    for (const face of [[innerB, floorC, C, B], [floorD, innerA, A, D], [c, d, D, C]]) quad(face, windows);
    for (const face of [[b, c, floorC, floorB], [d, a, floorA, floorD]]) quad(face, storefront);
    const pa = api.track.sample(s, side * 14.4), pb = api.track.sample(next, side * 14.4);
    quad([top(pa, -0.06), top(pb, -0.06), top(b, -0.06), top(a, -0.06)], [[0, 0], [1, 0], [1, 1], [0, 1]], pavement, pavementUV);
    const root = { p: api.track.sample(middle, side * 21), rot: api.track.headingAt(middle) };
    if (district === 0 && height > 50 && i % 3 === 0) for (let level = 0; level < 4; level++) {
      const center = new T.Vector3(side * 0.6, 12 + level * 12, 0).applyAxisAngle(new T.Vector3(0, 1, 0), root.rot).add(root.p);
      const rightVector = new T.Vector3(0, 0, -side).applyAxisAngle(new T.Vector3(0, 1, 0), root.rot);
      api.screenSigns.quad(center, rightVector, new T.Vector3(0, 1, 0), 21, 10, api.adUV('wide', (i + level) % 8));
    }
    if (i % 5 === 0) {
      const prop = { p: api.track.sample(middle, side * 17.4), rot: root.rot };
      k.local('iron', prop, [0, 4.5, 0], [0.12, 9, 0.12]);
      k.local('iron', prop, [side * 1.4, 8.9, 0], [2.8, 0.13, 0.13]);
      k.local('warm', prop, [side * 2.6, 8.75, 0], [0.8, 0.12, 0.35]);
      k.local('hydrant', prop, [0.4, 0.6, 3], [1, 1.2, 1], cylinder);
      k.local('hydrant', prop, [0.4, 0.8, 3], [0.9, 0.2, 0.35]);
      if (i % 20 === 0) {
        k.local('iron', prop, [side * 2.4, 6.7, 0], [0.6, 1.7, 0.5]);
        for (const [y, kind] of [[6.2, 'green'], [6.7, 'yellow'], [7.2, 'hydrant']]) k.local(kind, prop, [side * 2.4, y, -0.28], [0.28, 0.28, 0.08]);
      }
      if (i % 15 === 0) {
        k.local('iron', prop, [0, 1.2, -5], [1.8, 2.4, 3.6]);
        k.local('awning', prop, [0, 2.5, -5], [2.4, 0.25, 4], undefined, awningColors[variant % awningColors.length]);
        for (const z of [-6, -5, -4]) k.local('warm', prop, [side * 0.93, 1.4, z], [0.05, 1.1, 0.65]);
      }
    }
  }
  function mesh(pos, uv, mat, name) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.computeVertexNormals();
    const object = new T.Mesh(geometry, mat); object.name = name; api.scene.add(object);
  }
  detail.finish();
  mesh(positions, uvs, material, 'ny-continuous-streetwalls');
  mesh(pavement, pavementUV, api.fogMaterial(new T.MeshStandardMaterial({ color: 0x69655d, roughness: 0.96, side: T.DoubleSide })), 'ny-continuous-sidewalks');
  k.flush();
  api.scene.userData.newyorkDistricts = { length, frontageSegments: count * 2, frontageOffset: 21, sidewalkInner: 14.4, facadeVariants: palette.length * shops.length, shopNames: shops };
}
