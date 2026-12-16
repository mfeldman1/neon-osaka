export function buildStreetLife(k) {
  const { rng, rand, track, reserved, anchor, box, cylinder, blob, materials: m, put, color } = k;
  function place(s, side, d, radius = 1) {
    if (reserved(s, side, 9)) return null;
    const b = anchor(s, side * d);
    b.baseY = Math.max(0, track.sample(s).y);
    return k.clearOfTrack(b.x, b.z, radius) ? b : null;
  }
  function ficus(b, size = 1) {
    put('ficus-trunks', cylinder, m.bark, b, [0, 2.2, 0], [0.42 * size, 4.4, 0.42 * size]);
    for (const [x, y, z, r] of [[0, 5.4, 0, 2.9], [1.4, 5.1, 0.7, 2.25], [-1.2, 5.2, -0.8, 2.2]]) {
      put('ficus-canopies', blob, m.leaf, b, [x * size, y * size, z * size], [r * size, 2.2 * size, r * size], { color: color(rng() < 0.5 ? 0x29452e : 0x344e32) });
    }
  }
  function bench(b, z = 0) {
    put('bench-seats', box, m.wood, b, [0, 0.65, z], [0.65, 0.14, 2.2]);
    put('bench-backs', box, m.wood, b, [0.3, 1, z], [0.13, 0.7, 2.2]);
    for (const a of [-0.8, 0.8]) put('bench-legs', box, m.metal, b, [0, 0.35, z + a], [0.5, 0.6, 0.12]);
  }
  for (let s = 8; s < track.length; s += 23) {
    for (const side of [-1, 1]) {
      const b = place(s, side, 20.8, 1.3);
      if (b) ficus(b, rand(0.9, 1.15));
      if (s >= 45 && s <= 705) {
        const second = place(s + 8, side, 27, 2);
        if (second) ficus(second, rand(0.9, 1.15));
      }
      if (Math.floor(s / 23) % 5 === 0) {
        const seat = place(s + 7, side, 19.8, 0.5);
        if (seat) bench(seat);
      }
    }
  }
  const frond = new k.THREE.BufferGeometry();
  frond.setAttribute('position', new k.THREE.Float32BufferAttribute([0, 0, 0, -0.35, -0.35, 1.7, 0.35, -0.35, 1.7, -0.35, -0.35, 1.7, 0, -1.9, 4, 0.35, -0.35, 1.7], 3));
  frond.computeVertexNormals();
  const palmLeaf = k.fogMaterial(new k.THREE.MeshStandardMaterial({ color: 0x516344, side: k.THREE.DoubleSide, roughness: 0.95 }));
  for (let s = 90; s < track.length; s += 180) for (const side of [-1, 1]) {
    const b = place(s, side, 22, 1.5);
    if (!b) continue;
    put('palm-trunks', cylinder, m.bark, b, [0, 4.3, 0], [0.24, 8.6, 0.24]);
    for (let j = 0; j < 8; j++) put('palm-fronds', frond, palmLeaf, { ...b, rot: b.rot + j * Math.PI / 4 }, [0, 8.5, 0], [1, 1, 1]);
  }
  const wheel = new k.THREE.TorusGeometry(0.31, 0.045, 3, 8);
  wheel.rotateY(Math.PI / 2);
  for (let s = 120; s < track.length; s += 240) {
    const side = Math.floor(s / 240) % 2 ? 1 : -1;
    const b = place(s, side, 20, 0.7);
    if (!b) continue;
    put('bike-rack-base', box, m.metal, b, [0, 0.25, 0], [0.4, 0.2, 4.5]);
    for (let j = 0; j < 4; j++) {
      const z = j * 1.1 - 1.6;
      put('bike-docks', box, m.green, b, [0, 0.65, z], [0.3, 1, 0.24]);
      for (const x of [-0.55, 0.55]) put('bike-wheels', wheel, m.dark, b, [x, 0.55, z + 0.23], [1, 1, 1]);
      put('bike-frames', box, m.green, b, [0, 0.85, z + 0.23], [0.9, 0.1, 0.08], { tilt: 0.4 });
      put('bike-saddles', box, m.dark, b, [-0.1, 1.12, z + 0.23], [0.28, 0.08, 0.18]);
    }
  }
  for (const [s, side] of [[140, 1], [295, -1], [465, 1], [635, -1]]) {
    const b = place(s, side, 25, 3);
    if (!b) continue;
    put('kiosk-bodies', box, m.wood, b, [0, 1.6, 0], [3.2, 3, 4.5]);
    put('kiosk-fronts', box, m.warm, b, [side * 1.63, 1.7, 0], [0.08, 1.1, 3.7]);
    put('kiosk-counter', box, m.white, b, [side * 1.9, 1.1, 0], [0.75, 0.17, 4.2]);
    put('kiosk-roofs', box, m.awning, b, [0, 3.25, 0], [5.3, 0.23, 5.4]);
    for (let j = 0; j < 9; j++) put('cafe-string-bulbs', blob, m.bulb, b, [side * 2.4, 2.9 - Math.sin(j / 8 * Math.PI) * 0.3, j * 0.55 - 2.2], [0.085, 0.085, 0.085]);
    put('cafe-string-wire', box, m.dark, b, [side * 2.4, 2.9, 0], [0.025, 0.025, 4.5]);
    for (const z of [-4.2, 4.2]) {
      put('cafe-tabletops', cylinder, m.white, b, [0, 0.95, z], [0.65, 0.1, 0.65]);
      put('cafe-table-legs', cylinder, m.metal, b, [0, 0.5, z], [0.09, 0.9, 0.09]);
      for (const x of [-0.95, 0.95]) {
        put('cafe-chair-seats', box, m.awning, b, [x, 0.55, z], [0.5, 0.12, 0.55]);
        put('cafe-chair-backs', box, m.awning, b, [x, 0.85, z + 0.25], [0.5, 0.6, 0.1]);
        put('cafe-chair-legs', box, m.metal, b, [x, 0.28, z], [0.12, 0.5, 0.4]);
      }
    }
  }
}
