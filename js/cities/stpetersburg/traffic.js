import { Batch, anchor } from './kit.js';

export function buildTraffic(api, state) {
  const { THREE } = api, batch = new Batch(api), bindings = new Map(), vehicles = [], routes = [];
  const box = new THREE.BoxGeometry(1, 1, 1), matrix = new THREE.Matrix4(), yaw = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), tangent = new THREE.Vector3();
  const unitScale = new THREE.Vector3(1, 1, 1);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), direction = new THREE.Vector3(), scale = new THREE.Vector3();
  const counts = { trolleybuses: 0, cars: 0, boats: 0 };
  function local(frame, x, y, z) {
    return new THREE.Vector3(frame.x + Math.cos(frame.rot) * x + Math.sin(frame.rot) * z, y, frame.z - Math.sin(frame.rot) * x + Math.cos(frame.rot) * z);
  }
  function route(name, frame, rx, rz, height, clearance = 6) {
    const points = Array.from({ length: 48 }, (_, i) => {
      const t = i / 48 * Math.PI * 2;
      return local(frame, Math.cos(t) * rx, height, Math.sin(t) * rz);
    });
    const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
    if (!Array.from({ length: 180 }, (_, i) => curve.getPointAt(i / 180)).every(q => api.clearOfTrack(q.x, q.z, clearance))) return null;
    const path = { name, curve, length: curve.getLength(), points, clearance };
    routes.push(path); return path;
  }
  function add(key, mat, entry, binding) {
    batch.push(key, () => box, () => state.mats[mat], entry);
    if (!bindings.has(key)) bindings.set(key, []);
    bindings.get(key).push(binding);
  }
  function fixed(mat, centre, size, rotation = 0) {
    add(`fixed-${mat}`, mat, { x: centre.x, z: centre.z, position: [0, centre.y, 0], rot: rotation, scale: size }, null);
  }
  function component(vehicle, mat, position, size, color) {
    const transform = new THREE.Matrix4().compose(new THREE.Vector3(...position), new THREE.Quaternion(), new THREE.Vector3(...size));
    add(`moving-${mat}`, mat, { position: [0, -100, 0], scale: size, ...(color === undefined ? {} : { color: new THREE.Color(color) }) }, { vehicle, transform });
  }
  function spawn(path, kind, phase, speed, color) {
    if (!path) return;
    const vehicle = { path, kind, phase, speed, matrix: new THREE.Matrix4(), position: new THREE.Vector3(), heading: 0 };
    vehicles.push(vehicle); counts[kind === 'bus' ? 'trolleybuses' : kind === 'boat' ? 'boats' : 'cars']++;
    if (kind === 'boat') {
      component(vehicle, 'carBody', [0, 0.35, 0], [3.5, 0.8, 12], 0xe8ddd0);
      component(vehicle, 'carBody', [0, 1, -0.5], [2.9, 0.7, 10], 0x376079);
      component(vehicle, 'carGlass', [0, 1.75, -0.6], [2.6, 0.9, 6.5]);
      component(vehicle, 'trim', [0, 2.3, -0.6], [3.1, 0.15, 7.2]);
      component(vehicle, 'iron', [0, 2.8, -2], [0.12, 1.2, 0.12]);
    } else {
      const bus = kind === 'bus', length = bus ? 10.9 : phase < 0.5 ? 4.2 : 4.8;
      component(vehicle, 'carBody', [0, bus ? 0.8 : 0.55, 0], [bus ? 2.5 : 1.75, bus ? 1.2 : 0.75, length], color);
      component(vehicle, 'carGlass', [0, bus ? 2 : 1.15, -0.1], [bus ? 2.42 : 1.5, bus ? 1.15 : 0.65, bus ? 10.1 : 2.3]);
      component(vehicle, 'carBody', [0, bus ? 2.7 : 1.5, -0.1], [bus ? 2.5 : 1.58, 0.18, bus ? 10.8 : 2.5], bus ? 0xe8e2ce : color);
      if (bus) {
        component(vehicle, 'carBody', [0, 1.28, 0], [2.55, 0.18, 10.9], 0xeee8d7);
        for (let z = -4; z <= 4; z += 1.5) for (const x of [-1.24, 1.24]) component(vehicle, 'trim', [x, 2, z], [0.08, 1.25, 0.1]);
        for (const x of [-0.32, 0.32]) {
          add('poles-iron', 'iron', { position: [0, -100, 0], scale: [0.05, 1, 0.05] }, { vehicle, pole: x });
        }
      }
      for (const x of [-0.65, 0.65]) {
        component(vehicle, 'carLight', [x, bus ? 0.65 : 0.6, length / 2 + 0.03], [0.3, 0.22, 0.08]);
        component(vehicle, 'carTail', [x, bus ? 0.65 : 0.6, -length / 2 - 0.03], [0.3, 0.22, 0.08]);
      }
      for (const x of [bus ? -1.2 : -0.84, bus ? 1.2 : 0.84]) for (const z of [-length * 0.32, length * 0.32]) component(vehicle, 'iron', [x, 0.35, z], [0.22, 0.65, 0.65]);
    }
  }
  const street = anchor(api, 145), sideCentre = local(street, 94, street.y, 0);
  const side = { ...street, x: sideCentre.x, z: sideCentre.z, rot: street.rot + Math.PI / 2 };
  const trolley = route('Nevsky side street', side, 2.1, 38, street.y + 0.18);
  if (trolley) {
    fixed('pavement', local(side, 0, street.y + 0.06, 0), [8, 0.12, 105], side.rot);
    for (const offset of [-0.32, 0.32]) {
      for (let i = 0; i < 96; i++) {
        const u = i / 96, v = (i + 1) / 96;
        const q0 = trolley.curve.getPointAt(u), q1 = trolley.curve.getPointAt(v), d = q1.clone().sub(q0), normal = new THREE.Vector3(d.z, 0, -d.x).normalize();
        const mid = q0.clone().add(q1).multiplyScalar(0.5).addScaledVector(normal, offset); mid.y = street.y + 6.5;
        fixed('iron', mid, [0.035, 0.035, d.length() + 0.04], Math.atan2(d.x, d.z));
      }
    }
    for (const z of [-38, -10, 18, 38]) {
      fixed('iron', local(side, 4.2, street.y + 3.3, z), [0.12, 6.6, 0.12]);
      fixed('iron', local(side, 0, street.y + 6.5, z), [8.5, 0.08, 0.08], side.rot);
    }
    spawn(trolley, 'bus', 0.1, 3.4, 0x36739a); spawn(trolley, 'bus', 0.6, 3.4, 0x477e9c);
  }
  for (const [s, d] of [[1330, -294], [1950, 234], [3850, -43]]) {
    const frame = anchor(api, s), centre = api.track.sample(s, d);
    const path = route(`Embankment ${s}`, { ...frame, x: centre.x, z: centre.z }, 2, 28, s < 2100 ? 3.4 : 1.7, 4);
    spawn(path, 'car', 0.1, 4.2, 0xc5b18d); spawn(path, 'car', 0.6, 3.8, 0x697f7e);
  }
  for (const [s, d] of [[1510, 110], [1780, 105]]) {
    const frame = anchor(api, s), centre = api.track.sample(s, d);
    spawn(route(`Neva tour ${s}`, { ...frame, x: centre.x, z: centre.z }, 25, 62, 0.2, 4), 'boat', 0.2, 2.8);
  }
  if (state.griboyedov) {
    const f = state.griboyedov, centre = local(f, 0, 0, 125);
    spawn(route('Griboyedov boat', { ...f, x: centre.x, z: centre.z }, 2.8, 65, 0.2, 4), 'boat', 0.2, 1.8);
  }
  const meshes = batch.flush('stpetersburg-traffic');
  for (const mesh of meshes) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let ticks = 0, elapsed = 0;
  function update(dt = 0, time) {
    ticks++;
    elapsed = Number.isFinite(time) ? time : elapsed + (Number.isFinite(dt) ? Math.max(0, dt) : 0);
    for (const vehicle of vehicles) {
      const u = ((vehicle.phase + elapsed * vehicle.speed / vehicle.path.length) % 1 + 1) % 1;
      vehicle.u = u;
      vehicle.path.curve.getPointAt(u, p); vehicle.path.curve.getTangentAt(u, tangent);
      vehicle.position.copy(p); vehicle.heading = Math.atan2(tangent.x, tangent.z);
      if (vehicle.kind === 'boat') p.y += Math.sin(elapsed * 1.2 + vehicle.phase * 6) * 0.045;
      yaw.setFromAxisAngle(up, vehicle.heading); vehicle.matrix.compose(p, yaw, unitScale);
    }
    for (const mesh of meshes) {
      const list = bindings.get(mesh.name.slice('stpetersburg-traffic-'.length));
      if (!list?.some(item => item)) continue;
      list.forEach((item, i) => {
        if (!item) return;
        if (item.pole !== undefined) {
          const vehicle = item.vehicle;
          a.set(item.pole, 2.8, 0.6).applyMatrix4(vehicle.matrix);
          const u = (vehicle.u - 3.5 / vehicle.path.length + 1) % 1;
          vehicle.path.curve.getPointAt(u, b); vehicle.path.curve.getTangentAt(u, tangent);
          b.x += tangent.z * item.pole; b.z -= tangent.x * item.pole; b.y = street.y + 6.5;
          direction.subVectors(b, a); scale.set(0.055, direction.length(), 0.055);
          yaw.setFromUnitVectors(up, direction.normalize()); p.addVectors(a, b).multiplyScalar(0.5);
          matrix.compose(p, yaw, scale);
        } else matrix.multiplyMatrices(item.vehicle.matrix, item.transform);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  update(0, api.time.value); ticks = 0;
  return { get ticks() { return ticks; }, update, counts, routes: routes.map(r => ({ name: r.name, clearance: r.clearance, points: r.points.map(q => q.toArray()) })) };
}
