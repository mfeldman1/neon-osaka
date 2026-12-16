// Small merged-geometry builder used by the Paris plug-in: every quad/box is
// appended into one BufferGeometry so a whole material class is one draw call.
export class Batch {
  constructor(THREE) { this.THREE = THREE; this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  // o: corner [x,y,z]; ux, uy: edge vectors; uvr: [u0,v0,u1,v1]; col: [r,g,b] or [[bottom],[top]]
  quad(o, ux, uy, uvr = [0, 0, 1, 1], col = [1, 1, 1]) {
    const nx = ux[1] * uy[2] - ux[2] * uy[1], ny = ux[2] * uy[0] - ux[0] * uy[2], nz = ux[0] * uy[1] - ux[1] * uy[0];
    const nl = Math.hypot(nx, ny, nz) || 1, b = this.count;
    const cb = Array.isArray(col[0]) ? col[0] : col, ct = Array.isArray(col[0]) ? col[1] : col;
    const pts = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [a, v] of pts) {
      this.p.push(o[0] + ux[0] * a + uy[0] * v, o[1] + ux[1] * a + uy[1] * v, o[2] + ux[2] * a + uy[2] * v);
      this.n.push(nx / nl, ny / nl, nz / nl);
      this.uv.push(uvr[0] + (uvr[2] - uvr[0]) * a, uvr[1] + (uvr[3] - uvr[1]) * v);
      const cc = v ? ct : cb; this.c.push(cc[0], cc[1], cc[2]);
    }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Arbitrary planar-ish quad p0..p3 counter-clockwise when seen from the front.
  quad4(p0, p1, p2, p3, uvr = [0, 0, 1, 1], col = [1, 1, 1]) {
    const a = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], c = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]];
    let nx = a[1] * c[2] - a[2] * c[1], ny = a[2] * c[0] - a[0] * c[2], nz = a[0] * c[1] - a[1] * c[0];
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const b = this.count, uv = [[uvr[0], uvr[1]], [uvr[2], uvr[1]], [uvr[2], uvr[3]], [uvr[0], uvr[3]]];
    [p0, p1, p2, p3].forEach((p, k) => { this.p.push(p[0], p[1], p[2]); this.n.push(nx, ny, nz); this.uv.push(uv[k][0], uv[k][1]); this.c.push(col[0], col[1], col[2]); });
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // Oriented box in a frame F (origin + axes), local centre (lx,ly,lz) and size (sx,sy,sz).
  // uvScale: metres per texture unit (world-scaled UVs); uvr overrides all faces.
  box(F, lx, ly, lz, sx, sy, sz, col = [1, 1, 1], uvScale = 4, uvr = null, skipBottom = true) {
    const c = F.at(lx, ly, lz), X = F.x, Y = F.y, Z = F.z;
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const P = (a, b, d) => [c[0] + X[0] * a + Y[0] * b + Z[0] * d, c[1] + X[1] * a + Y[1] * b + Z[1] * d, c[2] + X[2] * a + Y[2] * b + Z[2] * d];
    const m = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
    const U = (w, h) => uvr || [0, 0, w / uvScale, h / uvScale];
    this.quad(P(-hx, -hy, hz), m(X, sx), m(Y, sy), U(sx, sy), col);          // +Z front
    this.quad(P(hx, -hy, -hz), m(X, -sx), m(Y, sy), U(sx, sy), col);         // -Z back
    this.quad(P(hx, -hy, hz), m(Z, -sz), m(Y, sy), U(sz, sy), col);          // +X
    this.quad(P(-hx, -hy, -hz), m(Z, sz), m(Y, sy), U(sz, sy), col);         // -X
    this.quad(P(-hx, hy, hz), m(X, sx), m(Z, -sz), U(sx, sz), col);          // top
    if (!skipBottom) this.quad(P(-hx, -hy, -hz), m(X, sx), m(Z, sz), U(sx, sz), col);
  }
  mesh(material, name) {
    const T = this.THREE, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.count > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material); mesh.name = name || 'paris-batch'; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    return mesh;
  }
}

// Local frame: x along the street, y up, z = facade normal (toward the viewer/road).
export function frame(origin, nx, nz) {
  const z = [nx, 0, nz], x = [nz, 0, -nx], y = [0, 1, 0];
  // x = up × n so text drawn left-to-right reads correctly when seen from +z.
  return {
    o: origin, x, y, z,
    at(a, b, c) { return [origin[0] + x[0] * a + z[0] * c, origin[1] + b, origin[2] + x[2] * a + z[2] * c]; },
    v(a, b, c) { return [x[0] * a + z[0] * c, b, x[2] * a + z[2] * c]; },
  };
}

export function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

export function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
