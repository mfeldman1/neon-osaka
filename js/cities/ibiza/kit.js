// Ibiza geometry kit: per-chunk merged geometry for every static street element.
// Everything static is merged into a handful of materials per 250 m chunk of track,
// so the whole city costs a few draw calls per visible chunk.

export function mulberry(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const WRAP_VERTEX_PARS = 'attribute vec4 aCell;\nvarying vec4 vCell;';
const WRAP_FRAG_PARS = 'varying vec4 vCell;';
const WRAP_MAP = `
#ifdef USE_MAP
  vec2 ibzT = vMapUv * vCell.zw;
  vec2 ibzUv = vCell.xy + fract(vMapUv) * vCell.zw;
  vec4 sampledDiffuseColor = textureGrad(map, ibzUv, dFdx(ibzT), dFdy(ibzT));
  diffuseColor *= sampledDiffuseColor;
#endif`;
const WRAP_EMISSIVE = `
#ifdef USE_EMISSIVEMAP
  totalEmissiveRadiance *= textureGrad(emissiveMap, ibzUv, dFdx(ibzT), dFdy(ibzT)).rgb;
#endif`;

function atlasWrap(material, key, extraEmissive = '') {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${WRAP_VERTEX_PARS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WRAP_FRAG_PARS}`)
      .replace('#include <map_fragment>', WRAP_MAP)
      .replace('#include <emissivemap_fragment>', WRAP_EMISSIVE + extraEmissive);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

export function createKit(api, tex) {
  const { THREE, track } = api;
  const L = track.length, CH = 250, NCH = Math.ceil(L / CH);

  // spatial hash of the track centreline for fine clearance checks
  const GC = 32, grid = new Map();
  track.pos.forEach((p, i) => {
    const k = Math.floor(p.x / GC) + ',' + Math.floor(p.z / GC);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  });
  function trackDist(x, z) {
    const cx = Math.floor(x / GC), cz = Math.floor(z / GC); let best = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = grid.get((cx + a) + ',' + (cz + b)); if (!list) continue;
      for (const i of list) { const p = track.pos[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) best = d; }
    }
    return Math.min(Math.sqrt(best), GC);
  }

  const M = {};
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  M.facade = atlasWrap(std({ map: tex.facade.map, emissiveMap: tex.facade.emissive, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.93, metalness: 0 }), 'ibz-facade');
  M.flood = atlasWrap(std({ map: tex.facade.map, emissiveMap: tex.facade.map, emissive: 0xffd2a0, emissiveIntensity: 0.62, roughness: 0.95, metalness: 0 }), 'ibz-flood', '\ntotalEmissiveRadiance *= vColor.rgb;');
  M.solid = std({ roughness: 0.82, metalness: 0.04 });
  M.gloss = std({ roughness: 0.32, metalness: 0.35 });
  M.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  M.signs = new THREE.MeshBasicMaterial({ map: tex.signs, vertexColors: true });
  for (const k of Object.keys(M)) api.fogMaterial(M[k]);
  M.pool = new THREE.MeshBasicMaterial({ map: tex.pool, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ORDER = ['facade', 'flood', 'solid', 'gloss', 'glow', 'signs', 'pool'];
  for (const [alias, source] of Object.entries({ lodfacade: 'facade', lodsolid: 'solid', dfacade: 'facade', dsolid: 'solid', dgloss: 'gloss', dglow: 'glow' })) {
    M[alias] = M[source]; ORDER.push(alias);
  }

  const buckets = new Map();
  let cur = 0;
  function bucket(mat) {
    const key = mat + ':' + cur;
    let b = buckets.get(key);
    if (!b) { b = { mat, chunk: cur, p: [], n: [], uv: [], c: [], cell: [], idx: [], v: 0 }; buckets.set(key, b); }
    return b;
  }
  const NOCELL = [0, 0, 1, 1];
  const tmpColor = new THREE.Color();
  function col3(c) {
    if (Array.isArray(c)) return c;
    if (c && c.isColor) return [c.r, c.g, c.b];
    tmpColor.set(c ?? 0xffffff); return [tmpColor.r, tmpColor.g, tmpColor.b];
  }
  function cellOf(name) {
    if (!name || name === true) return NOCELL;
    const c = tex.facade.cells[name]; if (!c) throw new Error('ibiza: unknown facade cell ' + name);
    return c;
  }

  // raw quad: corners a,b,c,d counter-clockwise seen from the front
  function quad(mat, a, b, c, d, nrm, uvs, color, cell = NOCELL, colTop = null) {
    const B = bucket(mat), o = B.v, cl = col3(color), ct = colTop ? col3(colTop) : cl;
    const untexturedDetail = mat === 'dsolid' || mat === 'dgloss' || mat === 'dglow';
    const pts = [a, b, c, d];
    for (let i = 0; i < 4; i++) {
      const p = pts[i]; B.p.push(p[0], p[1], p[2]); B.n.push(nrm[0], nrm[1], nrm[2]);
      if (!untexturedDetail) B.uv.push(uvs[i * 2], uvs[i * 2 + 1]);
      const cc = i >= 2 ? ct : cl; B.c.push(cc[0], cc[1], cc[2]);
      if (!untexturedDetail) B.cell.push(cell[0], cell[1], cell[2], cell[3]);
    }
    B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); B.v += 4;
  }

  // oriented box. (x,y,z) = bottom centre, yaw: local +X = (cos,0,-sin), +Z = (sin,0,cos)
  // faces: {px,nx,pz,nz,py,ny}: cell name (atlas mats), true (plain), or falsy (skip)
  // tile: [bay width, floor height] for atlas faces; snap = round tile counts to whole bays/floors
  function box(mat, x, y, z, yaw, sx, sy, sz, color, faces = ALL, tile = [3.4, 3.2], colTop = null, snap = true) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const X = [cs, 0, -sn], Z = [sn, 0, cs], Y = [0, 1, 0];
    const hx = sx / 2, hz = sz / 2;
    const c = [x, y + sy / 2, z], hy = sy / 2;
    const P = (u, v, w) => [c[0] + X[0] * u + Z[0] * w, c[1] + v, c[2] + X[2] * u + Z[2] * w];
    const tu = (len) => snap ? Math.max(1, Math.round(len / tile[0])) : len / tile[0];
    const tv = (len) => snap ? Math.max(1, Math.round(len / tile[1])) : len / tile[1];
    const side = (key, n, along, alongLen, off) => {
      const f = faces[key]; if (!f) return;
      const U = tu(alongLen), V = tv(sy);
      // corners: bottom-left, bottom-right, top-right, top-left as seen from outside
      const a = [c[0] + n[0] * off - along[0] * alongLen / 2, c[1] - hy, c[2] + n[2] * off - along[2] * alongLen / 2];
      const b = [a[0] + along[0] * alongLen, a[1], a[2] + along[2] * alongLen];
      const cc = [b[0], b[1] + sy, b[2]], d = [a[0], a[1] + sy, a[2]];
      quad(mat, a, b, cc, d, n, [0, 0, U, 0, U, V, 0, V], color, cellOf(f), colTop);
    };
    const neg = v => [-v[0], -v[1], -v[2]];
    // viewer right for a face with normal n is cross(up, n)
    side('px', X, neg(Z), sz, hx);
    side('nx', neg(X), Z, sz, hx);
    side('pz', Z, X, sx, hz);
    side('nz', neg(Z), neg(X), sx, hz);
    if (faces.py) {
      const t = c[1] + hy, U = sx / 4, V = sz / 4;
      quad(mat, P(-hx, hy, hz).map((v, i) => i === 1 ? t : v), P(hx, hy, hz).map((v, i) => i === 1 ? t : v),
        P(hx, hy, -hz).map((v, i) => i === 1 ? t : v), P(-hx, hy, -hz).map((v, i) => i === 1 ? t : v),
        Y, [0, 0, U, 0, U, V, 0, V], colTop || color, cellOf(faces.py));
    }
    if (faces.ny) {
      const t = c[1] - hy;
      quad(mat, P(-hx, 0, -hz).map((v, i) => i === 1 ? t : v), P(hx, 0, -hz).map((v, i) => i === 1 ? t : v),
        P(hx, 0, hz).map((v, i) => i === 1 ? t : v), P(-hx, 0, hz).map((v, i) => i === 1 ? t : v),
        [0, -1, 0], [0, 0, 1, 0, 1, 1, 0, 1], color, cellOf(faces.ny));
    }
  }
  const ALL = { px: true, nx: true, pz: true, nz: true, py: true };

  // arbitrary template geometry (indexed or not), transformed
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), vp = new THREE.Vector3(), vs = new THREE.Vector3();
  const nm = new THREE.Matrix3(), tv3 = new THREE.Vector3();
  function geo(mat, g, x, y, z, yaw, sx, sy, sz, color, tilt = 0, cell = null, colTop = null) {
    e.set(tilt, yaw, 0, 'YXZ'); q.setFromEuler(e); vp.set(x, y, z); vs.set(sx, sy, sz);
    m4.compose(vp, q, vs); nm.getNormalMatrix(m4);
    const B = bucket(mat), o = B.v;
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const cl = col3(color), ct = colTop ? col3(colTop) : null, cc = cell ? cellOf(cell) : NOCELL;
    let ymin = 0, ymax = 1;
    if (ct) { g.computeBoundingBox(); ymin = g.boundingBox.min.y; ymax = g.boundingBox.max.y; }
    for (let i = 0; i < pos.count; i++) {
      tv3.fromBufferAttribute(pos, i).applyMatrix4(m4); B.p.push(tv3.x, tv3.y, tv3.z);
      tv3.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); B.n.push(tv3.x, tv3.y, tv3.z);
      B.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      if (ct) { const k = (pos.getY(i) - ymin) / Math.max(1e-6, ymax - ymin); B.c.push(cl[0] + (ct[0] - cl[0]) * k, cl[1] + (ct[1] - cl[1]) * k, cl[2] + (ct[2] - cl[2]) * k); }
      else B.c.push(cl[0], cl[1], cl[2]);
      B.cell.push(cc[0], cc[1], cc[2], cc[3]);
    }
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) B.idx.push(o + ix[i]); }
    else for (let i = 0; i < pos.count; i++) B.idx.push(o + i);
    B.v += pos.count;
  }

  // vertical quad facing normal n (horizontal), centre c, width w, height h, uv rect [u0,v0,u1,v1]
  function panel(mat, cx, cy, cz, nx, nz, w, h, uvr = [0, 0, 1, 1], color = 0xffffff, cell = null) {
    const rx = nz, rz = -nx; // cross(up, n)
    const hw = w / 2, hh = h / 2;
    quad(mat, [cx - rx * hw, cy - hh, cz - rz * hw], [cx + rx * hw, cy - hh, cz + rz * hw], [cx + rx * hw, cy + hh, cz + rz * hw], [cx - rx * hw, cy + hh, cz - rz * hw],
      [nx, 0, nz], [uvr[0], uvr[1], uvr[2], uvr[1], uvr[2], uvr[3], uvr[0], uvr[3]], color, cell ? cellOf(cell) : NOCELL);
  }
  // horizontal quad (decal / ground), centre, yaw, size
  function flat(mat, cx, cy, cz, yaw, w, d, color = 0xffffff, cell = null, tile = 0) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const X = [cs, -sn], Z = [sn, cs], hw = w / 2, hd = d / 2;
    const P = (u, v) => [cx + X[0] * u + Z[0] * v, cy, cz + X[1] * u + Z[1] * v];
    const U = tile ? w / tile : 1, V = tile ? d / tile : 1;
    quad(mat, P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd), [0, 1, 0], [0, 0, U, 0, U, V, 0, V], color, cell ? cellOf(cell) : NOCELL);
  }

  function finish(chunk = null) {
    const meshes = [];
    for (const [key, B] of buckets) {
      if (chunk !== null && B.chunk !== chunk) continue;
      if (!B.v) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      if (B.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
      if (['facade', 'flood', 'lodfacade', 'dfacade'].includes(B.mat)) g.setAttribute('aCell', new THREE.Float32BufferAttribute(B.cell, 4));
      g.setIndex(B.v > 65535 ? new THREE.Uint32BufferAttribute(B.idx, 1) : new THREE.Uint16BufferAttribute(B.idx, 1));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, M[B.mat]);
      mesh.name = `ibiza-${B.mat}-${B.chunk}`;
      mesh.matrixAutoUpdate = false;
      mesh.renderOrder = B.mat === 'pool' ? 2 : 0;
      api.scene.add(mesh); meshes.push(mesh);
      buckets.delete(key);
    }
    return meshes;
  }

  return {
    THREE, track, L, CH, NCH, M, ORDER, trackDist,
    at(s) { cur = Math.floor((((s % L) + L) % L) / CH); return this; },
    chunk(k) { cur = k; return this; },
    quad, box, geo, panel, flat, finish, ALL,
  };
}
