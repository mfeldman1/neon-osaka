export class StreetBatch {
  constructor(api, material) {
    this.api = api;
    this.material = material;
    this.chunks = new Map();
  }
  geometry(geometry, position, scale, yaw = 0, color = '#ffffff', cell = null) {
    const T = this.api.THREE;
    const key = `${Math.floor(position[0] / 300)}:${Math.floor(position[2] / 300)}`;
    if (!this.chunks.has(key)) this.chunks.set(key, { p: [], n: [], uv: [], colors: [] });
    const chunk = this.chunks.get(key);
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const m = new T.Matrix4().compose(new T.Vector3(...position), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw), new T.Vector3(...scale));
    g.applyMatrix4(m);
    const c = new T.Color(color), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      chunk.p.push(p.getX(i), p.getY(i), p.getZ(i));
      chunk.n.push(n.getX(i), n.getY(i), n.getZ(i));
      const u = uv ? uv.getX(i) : 0, v = uv ? uv.getY(i) : 0;
      chunk.uv.push(cell ? cell[0] + u * cell[2] : 0.94, cell ? cell[1] + v * cell[3] : 0.06);
      chunk.colors.push(c.r, c.g, c.b);
    }
    g.dispose();
  }
  box(p, size, yaw = 0, color = '#ffffff') {
    this.geometry(this.api.miamiBox, p, size, yaw, color);
  }
  face(p, size, yaw, cell, color = '#ffffff') {
    this.geometry(this.api.miamiQuad, p, [size[0], size[1], 1], yaw, color, cell);
  }
  finish(name) {
    if (!this.chunks.size) return null;
    const T = this.api.THREE, group = new T.Group(); group.name = name;
    for (const [cell, chunk] of this.chunks) {
      const g = new T.BufferGeometry();
      for (const [key, values, itemSize] of [['position', chunk.p, 3], ['normal', chunk.n, 3], ['uv', chunk.uv, 2], ['color', chunk.colors, 3]]) g.setAttribute(key, new T.Float32BufferAttribute(values, itemSize));
      g.computeBoundingBox(); g.computeBoundingSphere();
      const mesh = new T.Mesh(g, this.material); mesh.name = `${name}-${cell}`; mesh.frustumCulled = true; group.add(mesh);
    }
    this.api.scene.add(group);
    return group;
  }
}

export function atlasCell(index, part = 'facade') {
  const x = index % 4, y = Math.floor(index / 4);
  return [(x + (part === 'fin' ? 0.84 : 0.006)) / 4, (3 - y + 0.006) / 4,
    (part === 'fin' ? 0.154 : 0.824) / 4, 0.988 / 4];
}
