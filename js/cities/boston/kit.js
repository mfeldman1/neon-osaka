// Boston city kit: deterministic rng, merged-geometry builder, chunked LOD, track helpers.
export function makeRng(seed) {
  let a = seed >>> 0;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  return r;
}

export const WHITE = [1, 1, 1];

// Merged geometry accumulator. Quads are given as 4 corner [x,y,z] arrays in CCW order seen from the front:
// p0 bottom-left, p1 bottom-right, p2 top-right, p3 top-left. uv = [u0,v0,u1,v1].
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.wash = []; this.idx = []; this.n = 0; }
  get empty() { return this.n === 0; }
  vert(p, n, u, v, c, w) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.uv.push(u, v);
    this.col.push(c[0], c[1], c[2]); this.wash.push(w); return this.n++;
  }
  quad(p0, p1, p2, p3, uv, col = WHITE, wash = 0, wTop = null) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    const bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz); if (!(l > 1e-9)) return; const n = [nx / l, ny / l, nz / l];
    const [u0, v0, u1, v1] = uv; const wt = wTop === null ? wash : wTop;
    const o = this.vert(p0, n, u0, v0, col, wash); this.vert(p1, n, u1, v0, col, wash);
    this.vert(p2, n, u1, v1, col, wt); this.vert(p3, n, u0, v1, col, wt);
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  tri(p0, p1, p2, uv0, uv1, uv2, col = WHITE, wash = 0) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz); if (!(l > 1e-9)) return; const n = [nx / l, ny / l, nz / l];
    const o = this.vert(p0, n, uv0[0], uv0[1], col, wash); this.vert(p1, n, uv1[0], uv1[1], col, wash); this.vert(p2, n, uv2[0], uv2[1], col, wash);
    this.idx.push(o, o + 1, o + 2);
  }
  // Oriented box. c = bottom centre [x,y,z]; n = front normal [nx,nz] (unit, horizontal).
  // faces: { front, back, left, right, top } -> uv rect, or false to skip. col per box or per face via faceCol.
  box(c, n, w, h, d, faces, col = WHITE, wash = 0, faceCol = null) {
    const tx = n[1], tz = -n[0]; // viewer-right when looking at the front face  (t = up x n)
    const hw = w / 2, hd = d / 2, y0 = c[1], y1 = c[1] + h;
    const P = (a, b, y) => [c[0] + tx * a + n[0] * b, y, c[2] + tz * a + n[1] * b];
    const fc = k => (faceCol && faceCol[k]) || col;
    const def = faces.all;
    const F = k => (faces[k] === undefined ? def : faces[k]);
    let f;
    if ((f = F('front'))) this.quad(P(-hw, hd, y0), P(hw, hd, y0), P(hw, hd, y1), P(-hw, hd, y1), f, fc('front'), wash, 0);
    if ((f = F('back'))) this.quad(P(hw, -hd, y0), P(-hw, -hd, y0), P(-hw, -hd, y1), P(hw, -hd, y1), f, fc('back'), wash * 0.5, 0);
    if ((f = F('right'))) this.quad(P(hw, hd, y0), P(hw, -hd, y0), P(hw, -hd, y1), P(hw, hd, y1), f, fc('right'), wash, 0);
    if ((f = F('left'))) this.quad(P(-hw, -hd, y0), P(-hw, hd, y0), P(-hw, hd, y1), P(-hw, -hd, y1), f, fc('left'), wash, 0);
    if ((f = F('top'))) this.quad(P(-hw, hd, y1), P(hw, hd, y1), P(hw, -hd, y1), P(-hw, -hd, y1), f, fc('top'), 0, 0);
    if ((f = F('bottom'))) this.quad(P(-hw, -hd, y0), P(hw, -hd, y0), P(hw, hd, y0), P(-hw, hd, y0), f, fc('bottom'), 0, 0);
  }
  // vertical rectangle facing n, bottom-centre c
  panel(c, n, w, h, uv, col = WHITE, wash = 0, washTop = 0) {
    const tx = n[1], tz = -n[0], hw = w / 2;
    this.quad([c[0] - tx * hw, c[1], c[2] - tz * hw], [c[0] + tx * hw, c[1], c[2] + tz * hw],
      [c[0] + tx * hw, c[1] + h, c[2] + tz * hw], [c[0] - tx * hw, c[1] + h, c[2] - tz * hw], uv, col, wash, washTop);
  }
  // cylinder / cone frustum along y (seg sides), uv mapped around
  cyl(c, r0, r1, h, seg, uv, col = WHITE, cap = null, wash = 0) {
    const [u0, v0, u1, v1] = uv;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p = (a, r, y) => [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
      const ua = u0 + (u1 - u0) * i / seg, ub = u0 + (u1 - u0) * (i + 1) / seg;
      this.quad(p(a1, r0, 0), p(a0, r0, 0), p(a0, r1, h), p(a1, r1, h), [ub, v0, ua, v1], col, wash, 0);
      if (cap && r1 > 0.001) this.tri([c[0], c[1] + h, c[2]], p(a1, r1, h), p(a0, r1, h), [cap[0], cap[1]], [cap[0], cap[1]], [cap[0], cap[1]], col);
    }
  }
  // dome (hemisphere-ish) on top of c, radius r, height scale k
  dome(c, r, k, seg, rings, uv, col = WHITE, wash = 0) {
    const [u0, v0, u1, v1] = uv;
    for (let j = 0; j < rings; j++) {
      const b0 = j / rings * Math.PI / 2, b1 = (j + 1) / rings * Math.PI / 2;
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
        const p = (a, b) => [c[0] + Math.cos(a) * Math.cos(b) * r, c[1] + Math.sin(b) * r * k, c[2] + Math.sin(a) * Math.cos(b) * r];
        const ua = u0 + (u1 - u0) * i / seg, ub = u0 + (u1 - u0) * (i + 1) / seg;
        const va = v0 + (v1 - v0) * j / rings, vb = v0 + (v1 - v0) * (j + 1) / rings;
        if (j === rings - 1) this.tri(p(a1, b0), p(a0, b0), p(a0, b1), [ub, va], [ua, va], [ua, vb], col, wash);
        else this.quad(p(a1, b0), p(a0, b0), p(a0, b1), p(a1, b1), [ub, va, ua, vb], col, wash, wash);
      }
    }
  }
  toGeometry(THREE) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aWash', new THREE.Float32BufferAttribute(this.wash, 1));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

// Standard-material patch: aWash = warm street-light wash added to emissive (sodium/LED glow on facades).
export function washMaterial(THREE, api, params, washColor = [1.0, 0.62, 0.34]) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, ...params });
  const wc = washColor.map(v => v.toFixed(3)).join(',');
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aWash; varying float vWash;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWash = aWash;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWash;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(${wc}) * vWash;`);
  };
  m.customProgramCacheKey = () => `boston-wash-${wc}`;
  return api.fogMaterial(m);
}

// Spatial index over track samples for nearest-road queries.
export class TrackIndex {
  constructor(track, cell = 24) {
    this.cell = cell; this.map = new Map(); this.track = track;
    track.pos.forEach((p, i) => {
      const k = this.key(Math.floor(p.x / cell), Math.floor(p.z / cell));
      if (!this.map.has(k)) this.map.set(k, []);
      this.map.get(k).push(i);
    });
  }
  key(i, j) { return i * 73856093 ^ j * 19349663; }
  // distance from (x,z) to the road centreline (min over samples within maxR), Infinity if none
  nearest(x, z, maxR = 120) {
    const c = this.cell, r = Math.ceil(maxR / c), ci = Math.floor(x / c), cj = Math.floor(z / c);
    let best = Infinity, bi = -1;
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
      const l = this.map.get(this.key(i, j)); if (!l) continue;
      for (const k of l) { const p = this.track.pos[k]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = k; } }
    }
    this.lastIndex = bi;
    return Math.sqrt(best);
  }
}

// Point light accumulator for baking lamp pools into vertex attributes.
export class LightField {
  constructor(cell = 16) { this.cell = cell; this.map = new Map(); }
  add(x, y, z, intensity = 1, radius = 9) {
    const k = `${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`;
    if (!this.map.has(k)) this.map.set(k, []);
    this.map.get(k).push([x, y, z, intensity, radius]);
  }
  at(x, y, z) {
    const ci = Math.floor(x / this.cell), cj = Math.floor(z / this.cell); let s = 0;
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const l = this.map.get(`${i},${j}`); if (!l) continue;
      for (const [lx, ly, lz, I, R] of l) {
        const d2 = (lx - x) ** 2 + (lz - z) ** 2 + ((ly - y) * 0.6) ** 2;
        s += I * Math.exp(-d2 / (R * R));
      }
    }
    return s;
  }
}

// Chunked containers keyed by track position. Each chunk holds Geo per layer.
// Layers: 'far' (always, frustum culled), 'near' (hidden beyond nearDist), 'mid' (hidden beyond midDist).
export class Chunks {
  constructor(track, size = 150, makeGeo = () => new Geo()) { this.track = track; this.size = size; this.makeGeo = makeGeo; this.chunks = new Map(); this.meshes = []; }
  get(s, layer, mat) {
    const L = this.track.length; s = ((s % L) + L) % L;
    const k = `${Math.floor(s / this.size)}|${layer}|${mat}`;
    let c = this.chunks.get(k);
    if (!c) { c = { layer, mat, geo: this.makeGeo(layer) }; this.chunks.set(k, c); }
    return c.geo;
  }
  build(THREE, scene, materials, ranges) {
    for (const [k, c] of this.chunks) {
      if (c.geo.empty) continue;
      const mesh = new THREE.Mesh(c.geo.toGeometry(THREE), materials[c.mat]);
      mesh.name = `boston-${k}`; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      const bs = mesh.geometry.boundingSphere;
      this.meshes.push({ mesh, center: bs.center.clone(), radius: bs.radius, min: 0, max: ranges[c.layer] ?? Infinity });
      scene.add(mesh);
    }
    return this.meshes;
  }
}

// Distance-based visibility for registered meshes, run once per render of the scene.
export function installLod(scene, entries) {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, sc, camera, ...rest) {
    if (prev) prev.call(this, renderer, sc, camera, ...rest);
    const p = camera.matrixWorld.elements; const cx = p[12], cy = p[13], cz = p[14];
    for (const e of entries) {
      const dx = e.center.x - cx, dy = e.center.y - cy, dz = e.center.z - cz;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) - e.radius;
      e.mesh.visible = (!e.min || d >= e.min) && d < e.max;
    }
  };
}

// Frame helpers on the track. right = track.right (driver's right). side +1 = right/outside, -1 = left/inside.
export function frame(track, s, d, out = {}) {
  const L = track.length; s = ((s % L) + L) % L;
  const p = track.sample(s, d); const h = track.headingAt(s);
  out.s = s; out.x = p.x; out.y = p.y; out.z = p.z; out.h = h;
  out.f = [Math.sin(h), Math.cos(h)]; out.r = [-Math.cos(h), Math.sin(h)];
  return out;
}
export const wrapS = (track, s) => ((s % track.length) + track.length) % track.length;
