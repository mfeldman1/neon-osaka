export function buildNeighbourhood(k, shops) {
  const { track, anchor, put, box, cylinder, materials: m, color } = k;
  const counts = { cars: 0, buses: 0, scooters: 0, stops: 0, cafes: 0 };
  function site(s, side, d, radius) {
    const b = anchor(s, side * d);
    b.baseY = Math.max(0, track.sample(s).y) + 0.25;
    return k.clearOfTrack(b.x, b.z, radius) ? b : null;
  }
  function part(b, p, scale, material = m.plaster, tint = 0xeeeae0) {
    put(`neighbourhood-${material.id}`, box, material, b, p, scale, { color: color(tint) });
  }
  function car(b, side, bus = false) {
    const length = bus ? 10.5 : 4.1, height = bus ? 2.5 : 0.85;
    part(b, [0, height / 2 + 0.4, 0], [bus ? 2.5 : 1.8, height, length], m.plaster, bus ? 0x5d9368 : counts.cars % 3 ? 0xe4e7e3 : 0xa5aeb0);
    part(b, [0, bus ? 2.2 : 1.25, -0.15], [bus ? 2.53 : 1.55, bus ? 0.85 : 0.65, bus ? 8.8 : 2.35], m.glass, 0x617b80);
    part(b, [0, bus ? 2.9 : 1.61, -0.15], [bus ? 2.6 : 1.65, 0.13, bus ? 10.6 : 2.5]);
    for (const x of [-1, 1]) for (const z of [-length * 0.32, length * 0.32]) {
      part(b, [x * (bus ? 1.23 : 0.88), 0.42, z], [0.18, bus ? 0.8 : 0.58, bus ? 0.8 : 0.58], m.dark, 0x22292a);
    }
    for (const z of [-1, 1]) {
      part(b, [0, 0.63, z * (length / 2 + 0.025)], [0.55, 0.16, 0.045], m.plaster, 0xf5c32e);
      for (const x of [-0.62, 0.62]) part(b, [x, 0.83, z * (length / 2 + 0.04)], [0.28, 0.16, 0.055], z * side > 0 ? m.bulb : m.red);
    }
    if (bus) {
      for (let z = -3.5; z < 4; z += 1.35) part(b, [side * 1.29, 2.1, z], [0.06, 1, 0.08]);
      part(b, [side * 1.3, 1.3, 3.4], [0.07, 1.8, 1.15], m.dark, 0x293e3b);
      counts.buses++;
    } else counts.cars++;
  }
  for (let s = 12; s < track.length; s += 36) for (const side of [-1, 1]) {
    const b = site(s, side, 21.5, 2.8);
    if (!b) continue;
    if (Math.floor(s / 36) % 7 !== 0) car(b, side);
    const f = site(s + 8, side, 19.2, 0.6);
    if (!f) continue;
    part(f, [0, 0.7, 0], [0.65, 1.2, 0.65], m.metal, 0x4d6860);
    part(f, [0, 1.33, 0], [0.72, 0.12, 0.72], m.dark, 0x263c36);
    part(f, [0, 2.9, 2.6], [0.11, 5.8, 0.11], m.metal);
    part(f, [side * 0.65, 5.8, 2.6], [1.4, 0.12, 0.2]);
    part(f, [side * 1.2, 5.68, 2.6], [0.6, 0.1, 0.3], m.bulb);
    part(f, [0, 0.65, 5.3], [0.65, 0.14, 2.1], m.wood);
    part(f, [side * 0.3, 1, 5.3], [0.1, 0.65, 2.1], m.wood);
    for (const z of [4.5, 6.1]) part(f, [0, 0.3, z], [0.5, 0.5, 0.13], m.metal);
    if (Math.floor(s / 36) % 2 === 0) {
      for (const z of [10, 11.3]) {
        part(f, [0, 0.25, z], [0.2, 0.12, 1.05], m.green);
        part(f, [0, 0.85, z + 0.43], [0.08, 1.15, 0.08], m.metal);
        part(f, [0, 1.4, z + 0.43], [0.65, 0.08, 0.09], m.dark);
        for (const wheel of [-0.43, 0.43]) part(f, [0, 0.16, z + wheel], [0.1, 0.28, 0.28], m.dark);
        counts.scooters++;
      }
    }
  }
  for (let s = 105; s < track.length; s += 216) {
    for (const side of [-1, 1]) {
      const b = site(s, side, 21.7, 1);
      if (!b) continue;
      part(b, [0, 1.5, 0], [0.12, 2.9, 5.5], m.glass);
      for (const z of [-2.8, 2.8]) part(b, [-side, 1.5, z], [0.1, 3, 0.1], m.metal);
      part(b, [-side * 0.7, 3.05, 0], [2.9, 0.18, 6.1], m.awning);
      part(b, [-side * 0.6, 0.7, 0], [0.6, 0.15, 4.2], m.wood);
      part(b, [side * 0.2, 2.4, -2], [0.15, 0.75, 0.6], m.plaster, 0xe6a337);
      const bus = site(s - 5, side, 20.3, 1.3);
      if (bus) {
        const corners = [-1.3, 1.3].flatMap(x => [-5.4, 5.4].map(z => new k.THREE.Vector3(x, 0, z).applyAxisAngle(new k.THREE.Vector3(0, 1, 0), bus.rot).add(new k.THREE.Vector3(bus.x, 0, bus.z))));
        if (corners.every(p => k.clearOfTrack(p.x, p.z, 0))) car(bus, side, true);
      }
      counts.stops++;
    }
  }
  shops.filter((b, i) => i % 4 === 0).forEach(b => {
    const p = site(b.s, b.side, b.s < 725 && b.s > 25 ? 25 : 22, 1.5);
    if (!p) return;
    for (const z of [-2.2, 2.2]) {
      put('neighbourhood-tables', cylinder, m.white, p, [0, 0.85, z], [0.55, 0.1, 0.55]);
      part(p, [0, 0.4, z], [0.12, 0.8, 0.12], m.metal);
      for (const x of [-0.8, 0.8]) {
        part(p, [x, 0.48, z], [0.45, 0.1, 0.5], m.wood);
        part(p, [x, 0.76, z + 0.22], [0.45, 0.55, 0.08], m.wood);
      }
    }
    counts.cafes++;
  });
  for (let s = 3080; s < 4350; s += 72) {
    const b = site(s, 1, 29, 4);
    if (!b) continue;
    part(b, [0, 1.4, 0], [3.2, 2.8, 4.4], m.wood);
    part(b, [1.64, 1.55, 0], [0.08, 1.1, 3.5], m.warm);
    part(b, [0, 2.95, 0], [4.8, 0.2, 5.5], m.awning);
    shops.push({ ...b, baseY: 0, shopY: b.baseY, s, side: 1, depth: 3.2, width: 4.4, h: 3, pilotis: false, awning: true });
    for (const z of [-4.3, 4.3]) {
      put('promenade-cafe-tables', cylinder, m.white, b, [1, 0.9, z], [0.7, 0.12, 0.7]);
      part(b, [1, 0.45, z], [0.12, 0.9, 0.12], m.metal);
      for (const x of [0, 2]) part(b, [x, 0.5, z], [0.55, 0.15, 0.55], m.wood);
    }
    counts.cafes++;
  }
  k.scene.userData.telavivStreetLife = counts;
}
