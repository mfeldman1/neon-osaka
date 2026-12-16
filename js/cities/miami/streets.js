import { StreetBatch, atlasCell } from './batch.js';
import { makeFacadeAtlas, PASTELS } from './atlas.js';
import { createMiamiDetail } from '../../buildings/styles/miami.js';

export const DISTRICTS = [
  { name: 'Ocean Drive', start: 0, end: 450 },
  { name: 'Collins Avenue', start: 450, end: 1236 },
  { name: 'MacArthur Causeway', start: 1236, end: 2100 },
  { name: 'Brickell', start: 2100, end: 2968 },
  { name: 'Wynwood', start: 2968, end: 3550 },
  { name: 'Little Havana', start: 3550, end: 4424 },
  { name: 'Venetian Islands', start: 4424, end: 4800 },
  { name: 'Ocean Drive', start: 4800, end: 4943 },
];

export function createStreets(api) {
  const T = api.THREE;
  api.miamiBox = new T.BoxGeometry(1, 1, 1);
  api.miamiQuad = new T.PlaneGeometry(1, 1);
  const map = makeFacadeAtlas(api), emissiveMap = makeFacadeAtlas(api, true);
  const solid = new StreetBatch(api, api.fogMaterial(new T.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.74, vertexColors: true, roughness: 0.84 })));
  const glow = new StreetBatch(api, api.fogMaterial(new T.MeshBasicMaterial({ vertexColors: true })));
  const detail = createMiamiDetail(api, solid.material);
  const groups = new Map();
  const wedge = new T.BoxGeometry(1, 1, 1);
  const wp = wedge.attributes.position;
  for (let i = 0; i < wp.count; i++) if (wp.getY(i) > 0 && wp.getZ(i) > 0) wp.setY(i, 0.05);
  wedge.computeVertexNormals();
  const geos = { box: api.miamiBox, quad: api.miamiQuad, wedge, trunk: new T.CylinderGeometry(0.16, 0.23, 1, 6), head: new T.OctahedronGeometry(1), leaf: palmLeaf(T), umbrella: new T.ConeGeometry(1, 0.3, 8, 1, true) };
  const materials = {
    stone: { color: 0xffffff, emissive: 0x111111, roughness: 0.86 },
    green: { color: 0x376345, roughness: 0.92, side: T.DoubleSide },
    dark: { color: 0x233238, roughness: 0.65 },
    glass: { color: 0x5a9fa7, metalness: 0.5, roughness: 0.24 },
    lamp: { color: 0xffdbac, emissive: 0xffc77a, emissiveIntensity: 0.8 },
  };
  function prop(geo, mat, p, scale, rot = 0, color = null, tilt = 0) {
    const key = `${geo}:${mat}:${Math.floor(p[0] / 300)}:${Math.floor(p[2] / 300)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ x: p[0], z: p[2], position: [0, p[1], 0], scale, rot, color: color ? new T.Color(color) : undefined, tilt });
  }
  function at(s, d, y = 0) { const p = api.track.sample(s, d); return [p.x, p.y + y, p.z]; }
  function palm(s, d, height = 9) {
    const p = at(s, d, height / 2); prop('trunk', 'stone', p, [1, height, 1], 0, '#897461', 0.045);
    const crown = at(s, d, height);
    for (let j = 0; j < 7; j++) prop('leaf', 'green', crown, [1, 1, 1], j * Math.PI * 2 / 7 + s * 0.02);
    prop('head', 'lamp', at(s, d, 0.16), [0.24, 0.12, 0.24]);
  }
  function car(s, d, index = 0) {
    const rot = api.track.headingAt(s), color = ['#f3b2c6', '#f3cf50', '#e1443f', '#83cbd5', '#ddd7bc'][index % 5], supercar = index % 3 !== 0;
    prop(supercar ? 'wedge' : 'box', 'stone', at(s, d, 0.58), [2.05, 0.7, 4.6], rot, color);
    prop('box', 'dark', at(s - 0.2, d, 0.97), [1.6, 0.32, 2.1], rot);
    if (supercar) prop('wedge', 'glass', at(s - 0.2, d, 1.15), [1.65, 0.47, 1.9], rot);
    prop('box', 'glass', at(s + 0.85, d, 1.16), [1.65, 0.45, 0.11], rot, null, -0.28);
    if (index % 3 === 1) prop('box', 'stone', at(s - 1.85, d, 1.04), [2.15, 0.08, 0.4], rot, color);
    prop('box', 'stone', at(s - 0.7, d, 1.12), [1.4, 0.24, 0.3], rot, '#cfb799');
    for (const end of [-1, 1]) for (const side of [-1, 1]) {
      prop('box', 'dark', at(s + end * 1.3, d + side * 0.94, 0.4), [0.23, 0.66, 0.75], rot);
      prop('quad', 'lamp', at(s + end * 2.25, d + side * 0.65, 0.7), [0.42, 0.14, 1], rot + (end < 0 ? Math.PI : 0), end < 0 ? '#bb5449' : '#fff4cd');
    }
  }
  function person(s, d, index) {
    const rot = s * 0.2;
    prop('box', 'stone', at(s, d, 1.03), [0.44, 0.64, 0.26], rot, ['#d6b9a1', '#8d9e9b', '#a57d76'][index % 3]);
    prop('head', 'stone', at(s, d, 1.53), [0.17, 0.21, 0.17], 0, '#b59174');
    for (const side of [-1, 1]) prop('box', 'dark', at(s + side * 0.12, d, 0.43), [0.14, 0.65, 0.17], rot);
  }
  function cafe(s, side, index) {
    const d = side * 24, rot = api.track.headingAt(s);
    prop('trunk', 'dark', at(s, d, 1.35), [0.3, 2.7, 0.3]);
    prop('umbrella', 'stone', at(s, d, 2.8), [2, 2, 2], rot, index % 2 ? '#cfada7' : '#d7d0ac');
    prop('box', 'stone', at(s, d, 0.85), [1.35, 0.12, 1.35], rot, '#c5b094');
    for (const t of [-1, 1]) {
      prop('box', 'dark', at(s + t * 1.2, d, 0.48), [0.55, 0.13, 0.55], rot);
      prop('box', 'dark', at(s + t * 1.4, d, 0.85), [0.13, 0.8, 0.55], rot);
    }
    person(s + 1.3, d + side * 1.5, index);
    for (let k = 0; k < 7; k++) {
      const y = 3.7 - Math.sin(k / 6 * Math.PI) * 0.5;
      glow.box(at(s - 5 + k * 1.6, d, y), [0.1, 0.13, 0.1], rot, '#f6d3a2');
      solid.box(at(s - 4.2 + k * 1.6, d, y + 0.12), [0.025, 0.025, 1.65], rot, '#384440');
    }
    const p = at(s - 3, side * 25.5, 0.85), yaw = rot + side * Math.PI / 2;
    solid.box(p, [0.9, 1.5, 0.16], yaw, '#bc9c6b');
    solid.face([p[0] + Math.sin(yaw) * 0.09, p[1], p[2] + Math.cos(yaw) * 0.09], [0.82, 1.35], yaw, atlasCell(14));
  }
  function streetDetails(start, end, side, ocean = false) {
    for (let s = start; s < end; s += 6) {
      const rot = api.track.headingAt(s);
      solid.box(at(s, side * 23.1, 0.12), [12.2, 0.22, 6.15], rot, '#b8ad9e');
      solid.box(at(s, side * 17.3, 0.24), [0.25, 0.35, 6.2], rot, '#e0d6bc');
      solid.box(at(s, side * 23.1, 0.245), [11.5, 0.015, 0.045], rot, '#938a7f');
    }
    for (let s = start + 8, j = 0; s < end; s += 24, j++) {
      const rot = api.track.headingAt(s);
      palm(s, side * 20.5, 8.5 + j % 3);
      prop('box', 'dark', at(s + 9, side * 19, 3), [0.14, 6, 0.14], rot);
      prop('head', 'lamp', at(s + 9, side * 19, 6.1), [0.27, 0.4, 0.27]);
      prop('box', 'dark', at(s + 4, side * 22, 0.42), [0.65, 0.85, 0.65], rot);
      prop('box', 'stone', at(s + 5, side * 27.5, 0.6), [0.55, 0.15, 2.1], rot, '#a19c88');
      person(s + 5, side * 23, j); person(s + 7, side * 25.7, j + 1);
      if (ocean) cafe(s + 12, side, j);
      car(s + 4, side * 15.2, j);
    }
  }
  function frontageArt(local, rot, w, d, h, cell, index, collins, neon) {
    const facade = atlasCell(collins ? 12 : cell), hotel = cell < 8 && !collins;
    solid.face(local(0, h/2, -d/2-0.035), [w, h], rot + Math.PI, facade);
    for (const end of [-1, 1]) solid.face(local(end*(w/2+0.035), h/2, 0), [d, h], rot + end*Math.PI/2, facade);
    const ground = hotel ? h*0.284 : collins ? 3.8 : h;
    const crown = hotel ? h*0.88 : h;
    const arcade = hotel ? h*0.20 : ground*0.70;
    const front = d/2 + (collins ? 0.04 : 0.025);
    const [u,v,du,dv] = collins ? atlasCell(8+index%4) : facade;
    const span = collins ? ground : h;
    solid.face(local(0, arcade/2, front-0.34), [w,arcade], rot, [u,v,du,dv*arcade/span]);
    solid.face(local(0, (arcade+ground)/2, front), [w,ground-arcade], rot, [u,v+dv*arcade/span,du,dv*(ground-arcade)/span]);
    if (hotel) {
      solid.face(local(0, (crown+h)/2, front), [w,h-crown], rot, [u,v+dv*crown/h,du,dv*(h-crown)/h]);
      solid.box(local(w*0.28, h*0.72, d/2+1), [0.5,h*0.75,2.2], rot, '#f0dbcd');
      for (const z of [d/2-0.05,d/2+2.1]) glow.box(local(w*0.28, h*0.72, z), [0.58,h*0.75,0.07], rot, neon);
      for (const dir of [-1,1]) solid.face(local(w*0.28+dir*0.26, h*0.72, d/2+1),
        [2,h*0.73], rot+dir*Math.PI/2, atlasCell(cell, 'fin'));
      glow.box(local(0, h-0.6, d/2+0.07), [w*0.92,0.045,0.045], rot, '#a9cec7');
    }
    return { ground, crown, arcade };
  }
  function frontage(start, end, side, options = {}) {
    const spacing = options.spacing || 18;
    for (let s = start + spacing / 2, j = 0; s < end; s += spacing, j++) {
      if (options.reserve && s >= options.reserve[0] && s < options.reserve[1]) continue;
      const ocean = options.ocean, cell = options.cell ?? (ocean && side > 0 ? 8 + j % 4 : j % 8);
      if (ocean && side > 0 && j % 4 === 0) continue;
      const floors = options.collins ? 6 + (j * 7 % 10) : 0;
      const height = options.collins ? floors * 3.05 + 3.8 : ocean && side > 0 ? 3.6 : 12 + j % 4 * 2.8;
      const depth = options.collins ? 18 : ocean && side > 0 ? 8 : 14, width = spacing + 1.3;
      let offset = 29 + depth / 2;
      let p = api.track.sample(s, side * offset);
      const radius = Math.hypot(width, depth) * 0.55;
      while (!api.clearOfTrack(p.x, p.z, radius) && offset < 65) { offset += 0.5; p = api.track.sample(s, side * offset); }
      if (!api.clearOfTrack(p.x, p.z, radius)) continue;
      const rot = api.track.headingAt(s) + side * Math.PI / 2;
      const neon = ['#f4a8ce', '#8fe2dc', '#cbb0f3'][j % 3];
      const local = (x, y, z) => [p.x + Math.cos(rot)*x + Math.sin(rot)*z, p.y+y, p.z - Math.sin(rot)*x + Math.cos(rot)*z];
      const art = frontageArt(local, rot, width, depth, height, cell, j, options.collins, neon);
      if (detail.deco({ x: p.x, y: p.y, z: p.z, rot, s, w: width, d: depth, h: height,
        index: j, cell, ...art, color: PASTELS[j % 8], collins: options.collins, neon: new T.Color(neon).toArray() })) {
        api.addBuilding({ x: p.x, z: p.z, w: width, d: depth, h: height, rot });
      }
    }
    streetDetails(start, end, side, options.ocean);
  }
  function water(start, end, side, near = 72, far = 500) {
    for (let s = start; s < end; s += 18) {
      const yaw = api.track.headingAt(s);
      const sand = at(s, side * 54); sand[1] = 0.14;
      solid.box(sand, [45, 0.16, 19], yaw, '#b7a88b');
      const p = at(s, side * ((near + far) / 2)); p[1] = 0.04;
      solid.box(p, [far - near, 0.25, 19], yaw, '#21434e');
      for (let k = 0; k < 4; k++) {
        const q = at(s + k * 3.3, side * (near + 12 + k * 26)); q[1] = 0.18;
        glow.box(q, [3 + k * 2, 0.012, 0.12], yaw + 0.15, k % 2 ? '#526f73' : '#798a84');
      }
      palm(s + 7, side * 43, 11);
    }
  }
  function lifeguard(s) {
    const rot = api.track.headingAt(s), d = 62;
    for (const a of [-1, 1]) for (const b of [-1, 1]) prop('box', 'stone', at(s + a * 1.4, d + b * 1.1, 1.35), [0.18, 2.7, 0.18], rot, '#c4bfa9');
    prop('box', 'stone', at(s, d, 2.6), [3.5, 0.28, 4.1], rot, '#d9b6a1');
    prop('box', 'stone', at(s, d, 3.5), [2.5, 1.7, 2.7], rot, '#91bfc0');
    prop('box', 'glass', at(s, d - 1.38, 3.8), [2, 0.7, 0.1], rot);
    glow.box(at(s, d - 1.44, 3.8), [1.75, 0.45, 0.035], rot, '#d9c99d');
    prop('box', 'stone', at(s, d, 4.5), [4, 0.2, 4.5], rot, '#dca39c');
    glow.box(at(s, d - 2.25, 4.45), [3.9, 0.08, 0.07], rot, '#e5baca');
    for (let j = 0; j < 6; j++) prop('box', 'stone', at(s - 3 + j * 0.3, d, 0.3 + j * 0.37), [0.4, 0.13, 1], rot, '#d6c9ad');
  }
  return { api, solid, glow, detail, prop, at, palm, car, person, cafe, frontage, water, lifeguard,
    finish() {
      solid.finish('miami-street-architecture'); glow.finish('miami-subtle-accent-and-water-glints');
      detail.finish();
      const cached = new Map();
      for (const [key, entries] of groups) {
        const [geo, mat] = key.split(':');
        if (!cached.has(mat)) cached.set(mat, api.fogMaterial(new T.MeshStandardMaterial(materials[mat])));
        const mesh = api.addOrientedInstances(geos[geo], cached.get(mat), entries, 'miami-' + key);
        mesh.computeBoundingBox(); mesh.computeBoundingSphere(); mesh.frustumCulled = true;
      }
    },
  };
}

function palmLeaf(T) {
  const g = new T.BufferGeometry();
  const p = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3, b = (i + 1) / 3;
    const point = (t, side) => [t * 4.6, Math.sin(t * Math.PI) * 0.7 - t * t * 1.65, side * Math.sin(t * Math.PI) * 0.52];
    p.push(...point(a, -1), ...point(b, -1), ...point(b, 1), ...point(a, -1), ...point(b, 1), ...point(a, 1));
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals(); return g;
}
