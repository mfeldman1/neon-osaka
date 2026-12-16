export function buildCoast(k) {
  const { THREE, track, box, cylinder, blob, put, materials: m, anchor } = k;
  const positions = [], colors = [];
  function tile(s, end, inner, outer, y, shade, verge = false) {
    const ps = [[s, inner], [end, inner], [end, outer], [s, outer]].map(([t, d]) => {
      const p = track.sample(t, d); p.y = y; return p;
    });
    const center = ps.reduce((p, q) => p.add(q), new THREE.Vector3()).multiplyScalar(0.25);
    const radius = Math.max(...ps.map(p => Math.hypot(p.x - center.x, p.z - center.z)));
    if (verge) {
      if ([...ps, center].some(p => Math.abs(track.project(p).d) < 14.1)) return;
    } else if (!k.clearOfTrack(center.x, center.z, radius)) return;
    const c = new THREE.Color(shade);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const p = ps[i]; positions.push(p.x, p.y, p.z); colors.push(c.r, c.g, c.b);
    }
  }
  for (let s = 3050; s < 4350; s += 8) {
    const end = Math.min(s + 8, 4350), port = s >= 3900;
    tile(s, end, 14.3, 21.1, 0.26, port ? 0xb9ac8e : 0xd0c7ad, true);
    tile(s, end, 21, 38, 0.24, Math.floor(s / 8) % 2 ? 0xc7be9f : 0xd0c7ad);
    for (let d = 38; d < (s >= 4140 ? 46 : port ? 144 : 128); d += 10) tile(s, end, d, d + 10, port ? 0.08 : -0.06, port ? 0xa79b7e : 0xc7af7d);
    if (!port) tile(s, end, 126, 130, -0.02, 0xd9e0d5);
  }
  const paving = new THREE.BufferGeometry();
  paving.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  paving.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); paving.computeVertexNormals();
  const pavingMaterial = k.fogMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.98 }));
  const promenade = new THREE.Mesh(paving, pavingMaterial); promenade.name = 'telaviv-beach-and-port-ground'; k.scene.add(promenade);
  makeSea(k);
  openHorizon(k);
  const frond = new THREE.BufferGeometry();
  frond.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.45, 0.1, 2, 0.45, 0.1, 2, -0.45, 0.1, 2, 0, -1.8, 4.8, 0.45, 0.1, 2], 3)); frond.computeVertexNormals();
  const leaf = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0x5b7249, side: THREE.DoubleSide, roughness: 0.95 }));
  const blue = k.fogMaterial(new THREE.MeshStandardMaterial({ color: 0x376a8d, roughness: 0.8 }));
  for (let s = 3065; s < 3860; s += 24) {
    for (const d of [24, 35]) {
      const b = anchor(s, d);
      if (!k.clearOfTrack(b.x, b.z, 5)) continue;
      put('coast-palm-trunks', cylinder, m.bark, b, [0, 5, 0], [0.27, 10, 0.27]);
      for (let j = 0; j < 9; j++) put('coast-date-fronds', frond, leaf, { ...b, rot: b.rot + j * Math.PI * 2 / 9 }, [0, 9.9, 0], [1, 1, 1]);
    }
    const b = anchor(s + 9, 29);
    if (!k.clearOfTrack(b.x, b.z, 4.2)) continue;
    put('white-prom-lamps', cylinder, m.white, b, [0, 3.1, 0], [0.1, 6.2, 0.1]);
    put('curved-lamp-neck', box, m.white, b, [0.25, 6.7, 0], [0.19, 1.25, 0.19], { tilt: -0.4 });
    put('curved-lamp-head', box, m.white, b, [0.9, 7.2, 0], [0.2, 1.2, 0.2], { tilt: -1.1 });
    put('promenade-warm-bulbs', blob, m.bulb, b, [1.5, 7.25, 0], [0.3, 0.14, 0.25]);
    put('promenade-bench-seats', box, m.wood, b, [-3.5, 0.7, 0], [0.7, 0.16, 2.1]);
    put('promenade-bench-backs', box, m.wood, b, [-3.85, 1, 0], [0.14, 0.65, 2.1]);
    for (const z of [-0.8, 0.8]) put('promenade-bench-legs', box, m.metal, b, [-3.5, 0.4, z], [0.55, 0.6, 0.15]);
  }
  for (let s = 3054; s < 4345; s += 9) {
    const b = anchor(s, s >= 4140 ? 46 : s < 3900 ? 39 : 144);
    if (k.clearOfTrack(b.x, b.z, 5)) put('limestone-sea-wall', box, m.white, b, [0, 0.6, 0], [0.6, 1.2, 9.2]);
  }
  for (const s of [3315, 3710]) {
    const b = anchor(s, 65);
    if (!k.clearOfTrack(b.x, b.z, 6)) continue;
    for (const x of [-2.2, 2.2]) for (const z of [-2.5, 2.5]) put('lifeguard-stilts', box, m.white, b, [x, 1.65, z], [0.28, 3.3, 0.28]);
    put('lifeguard-deck', box, m.white, b, [0, 3.3, 0], [6, 0.25, 6.5]);
    put('lifeguard-hut', box, m.white, b, [0, 4.6, 0], [4.5, 2.6, 5]);
    put('lifeguard-blue-band', box, blue, b, [0, 3.7, 0], [4.6, 0.45, 5.1]);
    put('lifeguard-window', box, m.glass, b, [2.28, 4.9, 0], [0.09, 1.1, 3.7]);
    put('lifeguard-roof', box, blue, b, [0, 6, 0], [6.2, 0.25, 6.4]);
    put('lifeguard-flagpole', cylinder, m.metal, b, [0, 7.5, 0], [0.06, 3, 0.06]);
    put('lifeguard-red-flag', box, m.red, b, [0.7, 8.4, 0], [1.3, 0.8, 0.04]);
    for (let j = 0; j < 7; j++) put('lifeguard-steps', box, m.white, b, [3.2 + j * 0.35, 3.2 - j * 0.4, 0], [0.45, 0.18, 1.2]);
    k.registerLandmark(`Beach Lifeguard ${s}`, new THREE.Vector3(b.x, 4.5, b.z));
  }
  const pier = anchor(4260, 46);
  if (k.clearOfTrack(pier.x, pier.z, 26)) {
    put('jaffa-port-pier', box, m.wood, pier, [0, 0.65, 0], [10, 0.55, 48]);
    for (const z of [-21, -10, 0, 10, 21]) for (const x of [-4, 4]) put('port-pier-piles', cylinder, m.wood, pier, [x, -0.5, z], [0.32, 2.5, 0.32]);
    k.registerLandmark('Jaffa Port', new THREE.Vector3(pier.x, 2, pier.z));
  }
  const hull = new THREE.SphereGeometry(1, 8, 4);
  for (const [s, d] of [[4280, 56], [4310, 56], [4340, 56], [3480, 300]]) {
    const b = anchor(s, d);
    if (!k.clearOfTrack(b.x, b.z, 8)) continue;
    put('fishing-boat-hulls', hull, blue, b, [0, 0.3, 0], [2.5, 1.1, 7.5]);
    put('boat-decks', box, m.white, b, [0, 0.95, 0], [4.2, 0.22, 12]);
    put('boat-cabins', box, m.white, b, [0, 2.1, -0.8], [3, 2.5, 4.2]);
    put('boat-cabin-glow', box, m.warm, b, [0, 2.5, 1.34], [2.4, 0.9, 0.07]);
    for (const side of [-1, 1]) put('boat-side-windows', box, blue, b, [side * 1.53, 2.5, -0.8], [0.07, 0.9, 3.4]);
    put('boat-masts', cylinder, m.white, b, [0, 4.5, 2.2], [0.1, 7, 0.1]);
    put('boat-mast-crossbars', box, m.white, b, [0, 6.8, 2.2], [4, 0.13, 0.13]);
    put('boat-navigation-lights', blob, m.bulb, b, [0, 8.1, 2.2], [0.18, 0.18, 0.18]);
  }
  for (let s = 4160; s < 4340; s += 18) {
    const b = anchor(s, 37);
    if (!k.clearOfTrack(b.x, b.z, 6)) continue;
    put('port-bollards', cylinder, m.metal, b, [-5, 0.65, 0], [0.3, 1.2, 0.3]);
    put('port-crates', box, m.wood, b, [0, 0.7, 0], [2.4, 1.4, 2]);
    put('port-crates', box, m.wood, b, [0, 2, 0.3], [1.5, 1.2, 1.5]);
    put('fishing-nets', blob, leaf, b, [2.5, 0.5, 0], [1.8, 0.6, 2.2]);
    for (const z of [-0.8, 0, 0.8]) put('crate-slats', box, m.dark, b, [1.22, 0.7, z], [0.05, 1.4, 0.06]);
  }
  for (let s = 3930; s < 4340; s += 24) {
    const b = anchor(s, 31);
    if (!k.clearOfTrack(b.x, b.z, 3)) continue;
    put('jaffa-lantern-posts', cylinder, m.metal, b, [0, 2.3, 0], [0.09, 4.6, 0.09]);
    put('jaffa-lanterns', box, m.bulb, b, [0, 4.7, 0], [0.4, 0.65, 0.4]);
    put('jaffa-lantern-caps', box, m.dark, b, [0, 5.1, 0], [0.65, 0.15, 0.65]);
  }
  const beach = track.sample(3450, 55); beach.y = 3;
  k.registerLandmark('Mediterranean Promenade', beach);
}

function makeSea(k) {
  const { THREE, track } = k, chunks = new Map();
  let checked = 0, accepted = 0;
  function cell(x, z, size) {
    const cx = x + size / 2, cz = z + size / 2;
    const radius = size / Math.sqrt(2);
    const p = track.project(new THREE.Vector3(cx, 0, cz));
    checked++;
    const shore = p.s >= 4140 ? 46 : p.s >= 3900 ? 142 : 122;
    if (p.s < 3030 || p.s > 4370 || p.d < shore + radius || !k.clearOfTrack(cx, cz, radius)) return;
    accepted++;
    const key = `${Math.floor(cx / 1024)},${Math.floor(cz / 1024)}`;
    if (!chunks.has(key)) chunks.set(key, []);
    const positions = chunks.get(key);
    for (const [a, b] of [[x, z], [x, z + size], [x + size, z + size], [x, z], [x + size, z + size], [x + size, z]]) positions.push(a, -0.18, b);
  }
  for (let x = -5200; x < 0; x += 64) for (let z = -3900; z < 1600; z += 64) {
    const p = track.project(new THREE.Vector3(x + 32, 0, z + 32));
    if (p.d < 450 && p.d > 60 && p.s > 2950 && p.s < 4450) {
      for (let a = 0; a < 64; a += 16) for (let b = 0; b < 64; b += 16) cell(x + a, z + b, 16);
    } else cell(x, z, 64);
  }
  const material = k.fogMaterial(new THREE.ShaderMaterial({
    uniforms: { uTime: k.time }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vWater; void main(){vWater=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWater,1.0);}`,
    fragmentShader: `uniform float uTime; varying vec3 vWater;
      void main(){
        vec2 p=vWater.xz;
        float waves=sin(p.x*.14+p.y*.23+uTime*.8)*sin(p.x*.11-p.y*.12-uTime*.5);
        float ripple=sin(p.x*.75+p.y*.31+uTime*1.1)*.5+.5;
        vec3 v=normalize(cameraPosition-vWater);
        float sheen=pow(max(0.0,dot(normalize(vec3(waves*.10,1.0,ripple*.08)),normalize(v+normalize(vec3(-.3,.5,-.8))))),80.0);
        float shimmer=pow(ripple,12.0)*(.5+.5*sin(p.y*.04+p.x*.015));
        vec3 c=vec3(.008,.035,.062)+waves*.005+vec3(.15,.17,.18)*sheen+vec3(.035,.028,.016)*shimmer;
        gl_FragColor=vec4(c,1.0);
      }`,
  }));
  const sea = new THREE.Group(); sea.name = 'telaviv-mediterranean';
  for (const [key, positions] of chunks) {
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material); mesh.name = `telaviv-water-${key}`; sea.add(mesh);
  }
  sea.userData.footprintChecks = { checked, accepted, method: 'Each water cell is inside a clearOfTrack-tested circumcircle.' };
  k.scene.add(sea);
}

function openHorizon(k) {
  for (const mesh of k.scene.children) {
    const g = mesh.geometry;
    if (g?.type !== 'CylinderGeometry' || g.parameters.radiusTop < 2000 || !g.index) continue;
    const indices = [], p = g.attributes.position, index = g.index;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3 + mesh.position.x;
      if (x > -850 && x < 0) indices.push(a, b, c);
    }
    g.setIndex(indices); g.clearGroups();
  }
}
