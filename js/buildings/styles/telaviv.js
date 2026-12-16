import { Builder, edge, panel } from '../geometry.js';
import { PanelBuilder } from '../instances.js';
import { Color } from 'three';

const rgb = hex => new Color(hex).toArray();
const WHITE = rgb(0xeee9dc), DARK = rgb(0x283333);
const METAL = rgb(0x6b776e), GLASS = rgb(0x8c9b9c);
const WARM = rgb(0xd8bd8e), GLOW = rgb(0xffcf8b).map(v => v * 0.48);
const BLACK = [0, 0, 0];

class CapBuilder extends Builder {
  cap(poly, y, color, bottom = false) {
    const start = this.position.length / 3, normal = [0, bottom ? -1 : 1, 0];
    const a = [poly[0][0], y, poly[0][1]], b = [0, y, 0], c = [0, y, 0];
    for (const p of poly) {
      b[0] = p[0]; b[2] = p[1];
      this.vertex(b, normal, p[0], p[1], color, BLACK);
    }
    for (let i = 1; i < poly.length - 1; i++) {
      b[0] = poly[i][0]; b[2] = poly[i][1];
      c[0] = poly[i + 1][0]; c[2] = poly[i + 1][1];
      const sign = this.area(a, b, c, normal);
      if (sign) this.indices.three(start, start + (sign > 0 ? i : i + 1), start + (sign > 0 ? i + 1 : i));
    }
  }
}

class FacadeBuilder extends PanelBuilder {
  merged() {
    if (!this.fallback) {
      this.fallback = new CapBuilder(this.stats);
      this.fallback.place(this.b, this.origin);
    }
    return this.fallback;
  }
  cap(poly, y, color, bottom) { this.merged().cap(poly, y, color, bottom); }
}

function rounded(w, d, r = 0.8, x = 0, z = 0, segments = 8) {
  const p = [];
  r = Math.min(r, w / 4, d / 4);
  for (let c = 0; c < 4; c++) {
    const a = -Math.PI / 2 + c * Math.PI / 2;
    const cx = x + (c === 0 || c === 1 ? 1 : -1) * (w / 2 - r);
    const cz = z + (c < 2 ? (c === 0 ? -1 : 1) : (c === 2 ? 1 : -1)) * (d / 2 - r);
    for (let j = 0; j <= segments; j++) p.push([cx + Math.cos(a + j * Math.PI / (2 * segments)) * r, cz + Math.sin(a + j * Math.PI / (2 * segments)) * r]);
  }
  return p;
}

function sides(builder, poly, y0, y1, color) {
  for (let i = 0; i < poly.length; i++) {
    const e = edge(poly[i], poly[(i + 1) % poly.length]);
    panel(builder, e, 0, e.length, y0, y1, 0, color);
  }
}

function solid(builder, poly, y0, y1, color) {
  sides(builder, poly, y0, y1, color);
  builder.cap(poly, y1, color);
  builder.cap(poly, y0, color.map(v => v * 0.65), true);
}

function rim(builder, poly, inner, y0, y1, color) {
  sides(builder, poly, y0, y1, color);
  sides(builder, [...inner].reverse(), y0, y1, color);
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    builder.quad([poly[i][0], y1, poly[i][1]], [poly[j][0], y1, poly[j][1]],
      [inner[j][0], y1, inner[j][1]], [inner[i][0], y1, inner[i][1]], [0, 1, 0], 1, 1, color);
  }
}

function edgeBox(builder, e, u0, u1, y0, y1, inset, depth, color) {
  if (Math.abs(e.n[0]) > 0.999999 || Math.abs(e.n[1]) > 0.999999) {
    const center = e.point((u0 + u1) / 2, (y0 + y1) / 2, inset + depth / 2);
    const w = Math.abs(e.n[0]) * depth + Math.abs(e.n[1]) * (u1 - u0);
    const d = Math.abs(e.n[1]) * depth + Math.abs(e.n[0]) * (u1 - u0);
    builder.box(center[0], center[1], center[2], w, y1 - y0, d, color);
    return;
  }
  panel(builder, e, u0, u1, y0, y1, inset, color);
  panel(builder, e, u0, u1, y0, y1, inset + depth, color);
  const t = [-e.n[1], 0, e.n[0]];
  for (const [a, b, n] of [
    [[u0, y0], [u1, y0], [0, 1, 0]], [[u1, y1], [u0, y1], [0, -1, 0]],
    [[u0, y1], [u0, y0], t], [[u1, y0], [u1, y1], t.map(v => -v)],
  ]) builder.quad(e.point(...a, inset), e.point(...b, inset), e.point(...b, inset + depth), e.point(...a, inset + depth), n, 1, depth, color);
}

function reveal(builder, e, u0, u1, y0, y1, inset, random) {
  const count = Math.ceil((u1 - u0) / 1.25), bay = (u1 - u0) / count;
  for (let i = 0; i < count; i++) {
    const a = u0 + i * bay, b = a + bay, lit = random() < 0.55;
    panel(builder, e, a, b, y0, y1, inset, lit ? WARM : GLASS.map(v => v * 0.55), lit ? GLOW : [0, 0, 0]);
    edgeBox(builder, e, a, a + 0.065, y0, y1, inset - 0.12, 0.13, METAL);
    edgeBox(builder, e, a, b, y0 + (y1 - y0) * 0.64, y0 + (y1 - y0) * 0.64 + 0.055, inset - 0.1, 0.12, METAL);
  }
  for (const [a, b, lo, hi] of [[u0, u1, y0 - 0.10, y0], [u0, u1, y1, y1 + 0.12],
    [u0 - 0.12, u0, y0, y1], [u1, u1 + 0.12, y0, y1]]) edgeBox(builder, e, a, b, lo, hi, -0.06, inset + 0.05, DARK);
  edgeBox(builder, e, u0 - 0.16, u1 + 0.16, y0 - 0.16, y0 - 0.10, -0.2, 0.3, WHITE);
}

function tube(builder, a, b, radius, color, segments = 12, caps = true) {
  if (builder.tubes) {
    const world = p => [builder.b.x - builder.origin.x + builder.c * p[0] + builder.s * p[2], p[1],
      builder.b.z - builder.origin.z - builder.s * p[0] + builder.c * p[2]];
    builder.tubes[caps ? 1 : 0].push({ a: world(a), b: world(b), radius, color });
    return;
  }
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], length = Math.hypot(dx, dy, dz);
  const axis = [dx / length, dy / length, dz / length];
  const v = Math.abs(axis[1]) < 0.9 ? [-axis[2], 0, axis[0]] : [axis[1], -axis[0], 0];
  const vl = Math.hypot(...v); for (let i = 0; i < 3; i++) v[i] /= vl;
  const w = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
  const point = (p, t) => p.map((x, i) => x + radius * (v[i] * Math.cos(t) + w[i] * Math.sin(t)));
  for (let j = 0; j < segments; j++) {
    const t = j * Math.PI * 2 / segments, next = (j + 1) * Math.PI * 2 / segments;
    const normal = v.map((x, i) => x * Math.cos((t + next) / 2) + w[i] * Math.sin((t + next) / 2));
    builder.quad(point(a, t), point(a, next), point(b, next), point(b, t), normal, length, radius, color);
    if (caps) {
      builder.triangle(a, point(a, next), point(a, t), axis.map(x => -x), [[0, 0], [1, 0], [1, 1]], color, [0, 0, 0]);
      builder.triangle(b, point(b, t), point(b, next), axis, [[0, 0], [1, 0], [1, 1]], color, [0, 0, 0]);
    }
  }
}

function railing(builder, poly, y, height, color) {
  for (let i = 0; i < poly.length; i++) {
    const e = edge(poly[i], poly[(i + 1) % poly.length]), n = Math.max(1, Math.ceil(e.length / 0.5));
    for (let j = 0; j < n; j++) tube(builder, e.point(j * e.length / n, y), e.point(j * e.length / n, y + height), 0.025, color, 4, false);
    tube(builder, e.point(0, y + height), e.point(e.length, y + height), 0.045, color, 4, false);
    tube(builder, e.point(0, y + height * 0.45), e.point(e.length, y + height * 0.45), 0.025, color, 4, false);
  }
}

function arch(builder, x, z, y, side, width, tint) {
  const r = width / 2, spring = y + 1.3, bottom = y;
  const shutter = tint.map((v, i) => v * 0.75 + WHITE[i] * 0.25);
  const outline = [[-r, bottom], [r, bottom], [r, spring]];
  for (let i = 1; i <= 8; i++) outline.push([Math.cos(i * Math.PI / 8) * r, spring + Math.sin(i * Math.PI / 8) * r]);
  const outer = outline.map(([u, v]) => [x, v, z + u]);
  const back = outline.map(([u, v]) => [x - side * 0.5, v, z + u]);
  for (let i = 1; i < back.length - 1; i++) builder.triangle(back[0], back[i], back[i + 1], [side, 0, 0], [[0, 0], [1, 0], [1, 1]], WARM, GLOW);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length, dy = outer[j][1] - outer[i][1], dz = outer[j][2] - outer[i][2];
    const len = Math.hypot(dy, dz);
    builder.quad(outer[i], outer[j], back[j], back[i], [0, -dz / len, dy / len], len, 0.5, DARK);
  }
  // Stone voussoirs surround an actual opening, not a glowing decal on a wall.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8;
    const p = (angle, radius) => [x + side * 0.035, spring + Math.sin(angle) * radius, z + Math.cos(angle) * radius];
    builder.quad(p(a, r), p(b, r), p(b, r + 0.22), p(a, r + 0.22), [side, 0, 0], 0.3, 0.22, WHITE);
  }
  for (const sign of [-1, 1]) {
    for (let course = 0; course < 10; course++) {
      builder.box(x + side * 0.04, y + 0.065 + course * 0.13, z + sign * (r + 0.1), 0.3, 0.12, 0.19, tint);
    }
    builder.box(x + side * 0.08, y + 0.7, z + sign * (r + 0.32), 0.16, 1.4, 0.38, shutter);
    for (let i = 0; i < 9; i++) builder.box(x + side * 0.18, y + 0.12 + i * 0.14, z + sign * (r + 0.32), 0.12, 0.055, 0.36, shutter);
  }
}

export function telavivBuildings(api) {
  const started = performance.now();
  const { THREE } = api;
  const stats = { buildings: 0, chunks: 0, triangles: 0, droppedTriangles: 0 };
  const chunks = new Map();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: 0xffffff, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 windowLight; varying vec3 vTelavivGlow;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTelavivGlow = windowLight;');
    shader.fragmentShader = 'varying vec3 vTelavivGlow;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vTelavivGlow;');
  };
  material.customProgramCacheKey = () => 'telaviv-white-city-v1';
  api.fogMaterial(material);
  const tubes = [4, 16].map((segments, i) => {
    const geometry = new THREE.CylinderGeometry(1, 1, 1, segments, 1, i === 0);
    geometry.setAttribute('windowLight', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
    return geometry;
  });

  function build(builder, b, cheap) {
    const { depth, width, h, deck, side, jaffa } = b;
    const tint = b.tint.toArray();
    let seed = (Math.round(b.s * 7919) ^ (side * 1234567)) >>> 0;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const pilotis = !jaffa && random() < 0.24;
    const radius = jaffa ? 0.3 : 1.6;
    const poly = rounded(depth, width, radius, 0, 0, cheap ? 2 : 8);
    const front = side * depth / 2;
    if (cheap) {
      solid(builder, poly, 2.9, h, tint);
      for (let y = Math.ceil(deck / 3.15 + 1) * 3.15; y < h - 1; y += 3.15) {
        builder.box(front + side * 0.02, y + 1.35, 0, 0.06, 1.2, width - 2, GLASS);
        builder.box(front + side * 0.25, y, 0, 0.6, 0.18, width, WHITE);
      }
      builder.box(0, deck + 1.45, 0, depth - 1, 2.9, width - 1, DARK);
      return;
    }
    if (deck > 0.05) solid(builder, poly, 0, deck, tint);
    const lobby = rounded(depth - 2, width - 0.8, 0.6, -side * 0.6);
    solid(builder, lobby, deck, deck + 2.9, DARK);
    for (let z = -width / 2 + 1; z < width / 2 - 0.4; z += 3.5) {
      if (pilotis) {
        tube(builder, [front - side * 0.65, deck, z], [front - side * 0.65, deck + 3, z], 0.3, WHITE, 16);
        solid(builder, rounded(0.8, 0.8, 0.2, front - side * 0.65, z), deck, deck + 0.16, WHITE);
      }
      else {
        builder.box(front - side * 1.2, deck + 1.4, z, 0.08, 2.35, 2.85, WARM, GLOW);
        builder.box(front - side * 0.12, deck + 1.45, z - 1.5, 0.42, 2.9, 0.22, tint);
        builder.box(front - side * 0.65, deck + 2.65, z, 1.4, 0.16, 3, DARK);
        builder.box(front - side * 0.65, deck + 0.12, z, 1.4, 0.12, 3, WHITE);
        for (const dz of [-1.3, -0.35, 0.4, 1.3]) builder.box(front - side * 1.1, deck + 1.4, z + dz, 0.16, 2.35, 0.065, METAL);
        builder.box(front - side * 1.05, deck + 1.8, z, 0.15, 0.065, 2.85, METAL);
        builder.box(front - side * 1, deck + 1.1, z + 0.25, 0.1, 0.26, 0.045, WHITE);
      }
    }
    solid(builder, poly, deck + 2.9, deck + 3.12, WHITE);
    const firstFloor = Math.max(1, Math.ceil(deck / 3.15) + 1);
    sides(builder, poly, deck + 3.12, firstFloor * 3.15, tint);
    for (let floor = firstFloor; floor < b.floors; floor++) {
      const y = floor * 3.15;
      for (let i = 0; i < poly.length; i++) {
        const e = edge(poly[i], poly[(i + 1) % poly.length]);
        if (e.length < 2) { panel(builder, e, 0, e.length, y, y + 3.15, 0, tint); continue; }
        const frontEdge = e.n[0] * side > 0.95;
        if (jaffa && frontEdge) {
          const count = Math.max(1, Math.floor(e.length / 3.5)), bay = e.length / count;
          panel(builder, e, 0, e.length, y, y + 0.45, 0, tint);
          for (let n = 0; n < count; n++) {
            const u = (n + 0.5) * bay, center = e.point(u, 0), r = 0.65;
            panel(builder, e, n * bay, u - r, y + 0.45, y + 2.7, 0, tint);
            panel(builder, e, u + r, (n + 1) * bay, y + 0.45, y + 2.7, 0, tint);
            arch(builder, front, center[2], y + 0.45, side, r * 2, tint);
            for (let a = 0; a < 8; a++) {
              const z0 = -r + a * r / 4, z1 = z0 + r / 4;
              const top0 = y + 1.75 + Math.sqrt(Math.max(0, r * r - z0 * z0));
              const top1 = y + 1.75 + Math.sqrt(Math.max(0, r * r - z1 * z1));
              builder.quad([front, top0, center[2] + z0], [front, top1, center[2] + z1],
                [front, y + 2.7, center[2] + z1], [front, y + 2.7, center[2] + z0], [side, 0, 0], 0.2, 0.5, tint);
            }
          }
          panel(builder, e, 0, e.length, y + 2.7, y + 3.15, 0, tint);
        } else {
          panel(builder, e, 0, e.length, y, y + 0.75, 0, tint);
          panel(builder, e, 0, e.length, y + 2.15, y + 3.15, 0, tint);
          panel(builder, e, 0, 0.35, y + 0.75, y + 2.15, 0, tint);
          panel(builder, e, e.length - 0.35, e.length, y + 0.75, y + 2.15, 0, tint);
          reveal(builder, e, 0.35, e.length - 0.35, y + 0.75, y + 2.15, 0.48, random);
        }
      }
      solid(builder, rounded(depth + 0.45, width + 0.45, radius), y, y + 0.22, WHITE);
      if (jaffa) {
        for (let course = 0; course < 8; course++) {
          const stoneY = y + 0.1 + course * 0.38;
          for (let z = -width / 2 + 0.5; z < width / 2 - 0.5; z += 0.85) {
            // Projecting rusticated courses stay below windows or in stone piers.
            const lower = course < 1 || course > 6;
            if (lower) builder.box(front + side * 0.045, stoneY, z, 0.13, 0.055, 0.81, tint);
          }
        }
        for (let z = -width / 2 + 0.5; z < width / 2; z += 0.85) {
          builder.box(front + side * 0.1, y + 0.28, z, 0.23, 0.12, 0.8, WHITE);
        }
      }
      if (!jaffa) {
        const balcony = rounded(3.8, width + 0.1, 1.7, front + side * 0.2);
        const inner = rounded(3.36, width - 0.34, 1.48, front + side * 0.2);
        solid(builder, balcony, y - 0.28, y, WHITE);
        if ((floor + Math.floor(b.s / 18)) % 3 === 0) railing(builder, inner, y + 0.03, 0.95, METAL);
        else {
          rim(builder, balcony, inner, y, y + 0.62, WHITE);
          rim(builder, rounded(3.92, width + 0.22, 1.76, front + side * 0.2),
            rounded(3.22, width - 0.48, 1.41, front + side * 0.2), y + 0.62, y + 0.72, WHITE);
        }
      }
    }
    const stairZ = -width * 0.35, stairX = front + side * 0.1;
    builder.box(stairX, (h + deck + 3) / 2, stairZ, 0.22, h - deck - 3, 1.1, DARK);
    builder.box(stairX + side * 0.13, (h + deck + 3) / 2, stairZ, 0.06, h - deck - 3.4, 0.62, WARM, GLOW);
    for (let y = deck + 3.2; y < h - 0.2; y += 0.65) builder.box(stairX + side * 0.2, y, stairZ, 0.12, 0.06, 0.8, METAL);
    for (const dz of [-0.65, 0.65]) builder.box(stairX + side * 0.23, (h + deck + 3) / 2, stairZ + dz, 0.7, h - deck - 2.8, 0.12, WHITE);
    solid(builder, rounded(depth + 0.35, width + 0.35, 1.15), h, h + 0.22, WHITE);
    rim(builder, poly, rounded(depth - 0.32, width - 0.32, 0.89), h + 0.22, h + 0.85, tint);
    rim(builder, rounded(depth + 0.2, width + 0.2, radius + 0.1), rounded(depth - 0.48, width - 0.48, radius - 0.24), h + 0.85, h + 0.99, WHITE);
    const roomW = depth * (0.4 + random() * 0.15), roomD = width * 0.42;
    solid(builder, rounded(roomW, roomD, 0.65, -side * depth * 0.15), h + 0.22, h + 2.2, tint);
    builder.box(-side * depth * 0.15, h + 2.27, 0, roomW + 0.25, 0.14, roomD + 0.25, WHITE);
    if (jaffa) {
      for (let z = -width / 2 + 0.7; z < width / 2 - 0.5; z += 0.6) {
        const x = front - side * 0.25;
        tube(builder, [x, h + 0.98, z], [x, h + 1.65, z], 0.075, WHITE, 12);
        for (const y of [h + 1.04, h + 1.53]) tube(builder, [x, y, z - 0.08], [x, y, z + 0.08], 0.11, WHITE, 12);
      }
      builder.box(front - side * 0.25, h + 1.72, 0, 0.32, 0.14, width - 0.8, WHITE);
    }
    for (let j = 0; j < 3; j++) {
      const z = width * 0.28 * (j - 1), x = side * depth * 0.22;
      tube(builder, [x, h + 1.05, z - 0.9], [x, h + 1.05, z + 0.9], 0.44, WHITE, 20);
      for (const dz of [-0.65, 0.65]) {
        tube(builder, [x - 0.3, h + 0.25, z + dz], [x - 0.3, h + 1.1, z + dz], 0.04, METAL);
        tube(builder, [x + 0.3, h + 0.25, z + dz], [x + 0.3, h + 1.1, z + dz], 0.04, METAL);
      }
      const points = [[x - side * 0.8, h + 1.2, z - 0.8], [x - side * 2.3, h + 0.4, z - 0.8],
        [x - side * 2.3, h + 0.4, z + 0.8], [x - side * 0.8, h + 1.2, z + 0.8]];
      const norm = [side * -0.8 / 1.7, 1.5 / 1.7, 0];
      builder.quad(...points, norm, 1.7, 1.6, GLASS);
      for (let i = 0; i < 4; i++) tube(builder, points[i], points[(i + 1) % 4], 0.04, WHITE, 8);
      for (const dz of [-0.8, 0.8]) tube(builder, [x - side * 0.8, h + 0.22, z + dz], [x - side * 0.8, h + 1.2, z + dz], 0.04, METAL);
    }
    builder.box(-side * 2, h + 0.55, width * 0.32, 1.1, 0.65, 0.85, METAL);
    for (let i = 0; i < 5; i++) builder.box(-side * 2.56, h + 0.35 + i * 0.09, width * 0.32, 0.03, 0.035, 0.68, DARK);
    builder.box(0, h + 2.8, width * 0.26, 0.045, 3.1, 0.045, METAL);
    builder.box(0, h + 4, width * 0.26, 1.2, 0.04, 0.045, METAL);
    railing(builder, rounded(depth - 0.9, width - 0.9, radius), h + 0.9, 0.8, METAL);
    for (let z = -width / 2 + 1; z < width / 2; z += 2) builder.box(-side * depth * 0.4, h + 1.1, z, 0.04, 0.9, 0.04, METAL);
    builder.box(-side * depth * 0.4, h + 1.55, 0, 0.05, 0.05, width - 1, METAL);
    if (b.awning && !pilotis) {
      const x = front + side * 0.8, c = Math.cos(b.rot), s = Math.sin(b.rot);
      if (api.clearOfTrack(b.x + c * x, b.z - s * x, 1.2)) {
        builder.box(x, deck + 2.65, 0, 1.9, 0.15, width * 0.75, [0.18, 0.28, 0.22]);
        builder.box(x + side * 0.9, deck + 2.5, 0, 0.1, 0.3, width * 0.75, WHITE);
      }
    }
  }

  return {
    add(b) {
      const bin = Math.floor(b.s / 300);
      if (!chunks.has(bin)) {
        const origin = api.track.sample((bin + 0.5) * 300).clone(); origin.y = 0;
        const builders = [new FacadeBuilder(stats), new CapBuilder(stats)];
        for (const builder of builders) builder.tubes = [[], []];
        chunks.set(bin, { origin, builders });
      }
      const chunk = chunks.get(bin);
      chunk.builders.forEach((builder, level) => { builder.place(b, chunk.origin); build(builder, b, level === 1); });
      stats.buildings++;
    },
    flush() {
      for (const [bin, chunk] of chunks) {
        const lod = new THREE.LOD(); lod.name = `telaviv-detail-${bin}`; lod.position.copy(chunk.origin);
        chunk.builders.forEach((builder, level) => {
          const mesh = builder.finish(material, `telaviv-detail-${bin}-${level}`);
          const group = new THREE.Group(); group.add(mesh);
          builder.tubes.forEach((entries, kind) => {
            if (!entries.length) return;
            const instances = new THREE.InstancedMesh(tubes[kind], material, entries.length);
            instances.name = `telaviv-detail-${bin}-${level}-tubes-${kind}`;
            const a = new THREE.Vector3(), b = a.clone(), direction = a.clone(), up = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion(), scale = new THREE.Vector3(), matrix = new THREE.Matrix4(), color = new THREE.Color();
            entries.forEach((entry, i) => {
              a.fromArray(entry.a); b.fromArray(entry.b); direction.subVectors(b, a);
              scale.set(entry.radius, direction.length(), entry.radius);
              quaternion.setFromUnitVectors(up, direction.normalize()); a.add(b).multiplyScalar(0.5);
              matrix.compose(a, quaternion, scale); instances.setMatrixAt(i, matrix);
              color.fromArray(entry.color); instances.setColorAt(i, color);
            });
            instances.computeBoundingSphere(); instances.frustumCulled = true;
            group.add(instances); stats.triangles += tubes[kind].index.count / 3 * entries.length;
            entries.length = 0;
          });
          lod.addLevel(group, level ? 260 : 0, 0.08);
        });
        api.scene.add(lod); stats.chunks++;
      }
      api.scene.userData.telavivDetailStats = stats;
      stats.buildMs = performance.now() - started;
    },
  };
}
