export function buildPaving(k) {
  const { THREE, track, reserved } = k;
  for (const mesh of k.scene.children) {
    if (mesh.geometry?.type === 'PlaneGeometry' && mesh.geometry.parameters.width === 9000) mesh.position.y = -0.75;
  }
  const positions = [], colors = [];
  function quad(a, b, c, d, shade) {
    const color = new THREE.Color(shade);
    for (const p of [a, b, c, a, c, d]) {
      positions.push(p.x, p.y, p.z); colors.push(color.r, color.g, color.b);
    }
  }
  const point = (s, d, y) => { const p = track.sample(s, d); p.y = Math.max(0, p.y) + y; return p; };
  function strip(s, end, side, inner, outer, y, shade) {
    const a = point(s, side * inner, y), b = point(end, side * inner, y);
    const c = point(end, side * outer, y), d = point(s, side * outer, y);
    if (inner >= 20.65 && [a, b, c, d, point((s + end) / 2, side * (inner + outer) / 2, y)].some(p => !k.clearOfTrack(p.x, p.z, 0))) return;
    quad(a, b, c, d, shade);
  }
  for (let s = 0; s < track.length; s += 8) {
    const end = Math.min(s + 8, track.length), boulevard = s >= 45 && s <= 705;
    for (const side of [-1, 1]) {
      if (reserved(s, side, 8) || reserved(end, side, 8)) continue;
      strip(s, end, side, 14.2, 14.65, 0.27, 0xd3cec0);
      quad(point(s, side * 14.2, 0.03), point(end, side * 14.2, 0.03), point(end, side * 14.2, 0.27), point(s, side * 14.2, 0.27), 0xa8a79d);
      strip(s, end, side, 14.65, 20.65, 0.22, Math.floor(s / 8) % 2 ? 0xadafa4 : 0xb7b8ad);
      strip(s, s + 0.08, side, 14.65, 20.65, 0.225, 0x898e86);
      if (s % 16 === 0 && !reserved(s + 16, side, 8)) {
        for (let d = 20.65; d < 100; d += 16) strip(s, Math.min(s + 16, track.length), side, d, Math.min(d + 16, 100), 0.025, 0x383e3d);
      }
      if (boulevard) {
        strip(s, end, side, 21, 25.5, 0.08, 0x666e4e);
        strip(s, end, side, 25.5, 28.5, 0.18, 0xb5b2a0);
      } else if (s % 96 < 16) strip(s, end, side, 21, 24, 0.055, 0x9a9070);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const material = k.fogMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98, side: THREE.DoubleSide }));
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'telaviv-merged-paving';
  k.scene.add(mesh);
}
