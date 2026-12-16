import { Builder } from '../../buildings/geometry.js';
import { hash } from './geo.js';
import { FACADE, facadeUV, dormerUV, shopUV, SHOPS } from './textures.js';

const BAY = FACADE.bayW;
const FRONT = [0, 0, 1];
const SILL = 0.12;
const WINDOW_W = 1.28;
const SECTOR = 360;
const paint = (rgb, shade) => rgb.map(channel => channel * shade);
const mix = (a, b, t) => a + (b - a) * t;

// Like Osaka, merge the geometry by material within spatial sectors so a whole
// run of facades can be culled together. All scenery remains at its existing sites.
export class ParisDetail {
  constructor() {
    this.sectors = new Map();
    this.stats = { triangles: 0, droppedTriangles: 0 };
  }

  place(F) {
    const [x, , z] = F.o;
    const sx = Math.floor(x / SECTOR), sz = Math.floor(z / SECTOR);
    const key = sx + ',' + sz;
    let sector = this.sectors.get(key);
    if (!sector) {
      const builders = Object.fromEntries(['facade', 'shop', 'stone', 'zinc'].map(name => [name, new Builder(this.stats)]));
      sector = { origin: { x: sx * SECTOR, z: sz * SECTOR }, builders };
      this.sectors.set(key, sector);
    }
    const building = { x, z, rot: Math.atan2(F.z[0], F.z[2]) };
    for (const builder of Object.values(sector.builders)) builder.place(building, sector.origin);
    return sector.builders;
  }

  addTo(scene, materials) {
    for (const { origin, builders } of this.sectors.values()) {
      for (const [name, builder] of Object.entries(builders)) {
        const mesh = builder.finish(materials[name], 'paris-detail-' + name);
        if (!mesh) continue;
        mesh.position.set(origin.x, 0, origin.z);
        scene.add(mesh);
      }
    }
  }
}

function surface(builder, a, b, c, d, color, scale = 3.2) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const ex = d[0] - a[0], ey = d[1] - a[1], ez = d[2] - a[2];
  const nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
  const length = Math.hypot(nx, ny, nz);
  if (!length) return;
  builder.quad(a, b, c, d, [nx / length, ny / length, nz / length],
    Math.hypot(dx, dy, dz) / scale, Math.hypot(ex, ey, ez) / scale, color);
}

// Sample the same atlas coordinates on the face and at the back of the opening.
// The reveals are solid geometry and the wall has a cutout, so the glazing
// remains visibly inset at grazing angles.
function atlasFace(builder, left, right, bottom, top, uv) {
  const U = x => mix(uv[0], uv[2], (x - left) / (right - left));
  const V = y => mix(uv[1], uv[3], (y - bottom) / (top - bottom));
  return (x0, x1, y0, y1, z = 0) => {
    if (x1 <= x0 || y1 <= y0) return;
    builder.tile([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], FRONT, [U(x0), V(y0), U(x1), V(y1)]);
  };
}

function reveals(stone, x0, x1, y0, y1, depth, color, front = 0) {
  const a = [x0, y0, front], b = [x1, y0, front], c = [x1, y1, front], d = [x0, y1, front];
  const e = [x0, y0, front - depth], f = [x1, y0, front - depth];
  const g = [x1, y1, front - depth], h = [x0, y1, front - depth];
  surface(stone, a, b, f, e, paint(color, 0.84));
  surface(stone, b, c, g, f, paint(color, 0.59));
  surface(stone, c, d, h, g, paint(color, 0.41));
  surface(stone, d, a, e, h, paint(color, 0.65));
}

export function detailWalls(stone, hw, depth, corner, color) {
  const y0 = -0.3, y1 = FACADE.y1 + 0.52;
  for (const sign of [-1, 1]) {
    const points = [[sign * (hw - corner), 0], [sign * hw, -corner], [sign * hw, -depth]];
    if (sign < 0) points.reverse();
    for (let i = 0; i + 1 < points.length; i++) {
      const [[x0, z0], [x1, z1]] = points.slice(i, i + 2);
      surface(stone, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], paint(color, 0.95));
    }
  }
  // Only the lower rear needs stone. The upper rear uses Paris's simple atlas bay.
  surface(stone, [hw, y0, -depth], [-hw, y0, -depth], [-hw, FACADE.y0, -depth], [hw, FACADE.y0, -depth], color);
  surface(stone, [hw, FACADE.y1, -depth], [-hw, FACADE.y1, -depth], [-hw, y1, -depth], [hw, y1, -depth], color);
}

export function detailBay({ facade, stone }, x, cell, left, right, color) {
  const h = FACADE.y0, floors = FACADE.floors;
  const tile = atlasFace(facade, x - BAY / 2, x + BAY / 2, h, FACADE.y1, facadeUV(cell));
  const x0 = x - WINDOW_W / 2, x1 = x + WINDOW_W / 2;
  tile(left, x0, h, FACADE.y1);
  tile(x1, right, h, FACADE.y1);
  let course = h;
  for (let floor = 0; floor < floors.length - 1; floor++) {
    const sill = h + floors[floor] + SILL;
    const height = floor === 0 ? 2.65 : floor === 3 ? 2.2 : 2.35;
    const head = sill + height, depth = floor === 0 ? 0.46 : 0.38;
    tile(x0, x1, course, sill);
    tile(x0, x1, sill, head, -depth);
    reveals(stone, x0, x1, sill, head, depth, color);
    stone.box(x, sill - 0.04, 0.1, WINDOW_W + 0.32, 0.12, 0.32, color);
    stone.box(x, head + 0.07, 0.08, WINDOW_W + 0.28, 0.15, 0.26, color);
    stone.box(x, (sill + head) / 2, -depth + 0.04, 0.067, height, 0.08, paint(color, 1.14));
    course = head;
  }
  tile(x0, x1, course, FACADE.y1);
}

export function detailShop({ shop, stone }, x, cell, left, right, color) {
  const bottom = -0.3, top = FACADE.y0;
  const tile = atlasFace(shop, x - BAY, x + BAY, bottom, top, shopUV(cell));
  const { type } = SHOPS[cell];
  if (type === 'door') {
    // The arch, adjacent concierge lights and door surround share this atlas cell.
    tile(left, right, bottom, top);
    return;
  }
  // Match the shop atlas opening (0.35 m piers drawn on a square 4.6 m tile).
  const halfGlass = BAY * (1 - 0.7 / 4.6);
  const x0 = x - halfGlass, x1 = x + halfGlass;
  const shutter = type === 'shutter';
  const sill = shutter ? bottom : mix(bottom, top, 0.1 / 4.6);
  const head = top - (top - bottom) * (shutter ? 0.25 / 4.6 : 0.87 / 4.6 + 6 / 512);
  const depth = shutter ? 0.25 : 0.52;
  tile(left, x0, bottom, top);
  tile(x1, right, bottom, top);
  tile(x0, x1, head, top);
  tile(x0, x1, bottom, sill);
  tile(x0, x1, sill, head, -depth);
  reveals(stone, x0, x1, sill, head, depth, color);
  if (!shutter) {
    const frame = paint(color, 0.16);
    for (let i = -1; i <= 1; i++) {
      stone.box(x + i * halfGlass / 2, (sill + head) / 2, -depth + 0.08, 0.11, head - sill, 0.16, frame);
    }
    stone.box(x, head + 0.06, 0.09, halfGlass * 2 + 0.1, 0.14, 0.24, paint(color, 0.55));
  }
}

export function detailCornices(stone, hw, depth, color) {
  stone.box(0, FACADE.y1 + 0.2, -0.145, 2 * hw, 0.45, 0.26, paint(color, 0.89));
  for (const [y, height, projection] of [[4.44, 0.23, 0.28], [11.35, 0.15, 0.18], [17.66, 0.22, 0.3], [17.94, 0.23, 0.49]]) {
    stone.box(0, y, projection / 2 - 0.09, hw * 2 + 0.12, height, projection + 0.19, color);
    if (y < 17) continue;
    // Return the top cornice along the party walls.
    for (const sign of [-1, 1]) {
      stone.box(sign * hw, y, -depth / 2 - 0.12, 0.22 + projection, height, depth - 0.12, paint(color, 0.93));
    }
  }
  for (const sign of [-1, 1]) {
    const edge = sign * hw;
    for (const y of [0.35, 4.44, 8.21, 11.35, 14.48]) {
      stone.box(edge, y, -depth / 2 - 0.12, 0.21, 0.15, depth - 0.65, paint(color, 0.89));
    }
  }
}

function hip(w, d, y, side, front, rear) {
  return [[-w + side, y, -front], [w - side, y, -front],
    [w - side, y, -d + rear], [-w + side, y, -d + rear]];
}

function joinRings(builder, low, high, color) {
  for (let i = 0; i < low.length; i++) {
    const j = (i + 1) % low.length;
    surface(builder, low[i], low[j], high[j], high[i], color, 2.8);
  }
}

export function detailRoof({ zinc, stone, facade }, hw, depth, y0, y1, bays, seed, zincColor, stoneColor) {
  const shoulderY = y1 - (0.38 + hash(seed) * 0.42);
  const inset = 1.38 + hash(seed + 33) * 0.4;
  const crown = seed % 3 === 0 ? 3.55 : 2.15;
  const eaves = hip(hw, depth, y0, 0.12, 0.32, 0.04);
  const shoulder = hip(hw, depth, shoulderY, 0.92, inset, inset);
  const ridge = hip(hw, depth, y1, 1.82, crown, crown);
  // Close the recessed roof base behind the projecting limestone cornice.
  const parapet = hip(hw, depth, y0 - 0.18, 0.02, 0.0, 0.01);
  joinRings(stone, parapet, eaves, stoneColor);
  joinRings(zinc, eaves, shoulder, zincColor);
  joinRings(zinc, shoulder, ridge, paint(zincColor, 0.91));
  surface(zinc, ...ridge, paint(zincColor, 0.82), 2.8);

  const z = -0.45, sill = y0 + 0.94, head = sill + 1.88, half = 0.67;
  for (let bay = 0; bay < bays; bay++) {
    const x = (bay + 0.5) * BAY - hw;
    const cell = Math.floor(hash(seed * 5 + bay * 3) * 8);
    const left = x - half, right = x + half;
    // Open the face of the dormer between the two stone jambs.
    for (const sign of [-1, 1]) stone.box(x + sign * (half + 0.075), (sill + head) / 2,
      z - 0.68, 0.15, head - sill, 1.55, stoneColor);
    atlasFace(facade, left, right, sill, head, dormerUV(cell))(left, right, sill, head, z - 0.2);
    stone.box(x, sill - 0.045, z - 0.13, 1.63, 0.12, 0.45, stoneColor);
    const w = half + 0.18, peak = head + (seed % 3 === 0 ? 0.14 : 0.46);
    stone.box(x, head + 0.055, z - 0.16, 2 * w, 0.12, 0.44, stoneColor);
    const a = [x - w, head, z + 0.13], b = [x, peak, z + 0.13], c = [x + w, head, z + 0.13];
    zinc.triangle(a, c, b, FRONT, [[0, 0], [0.6, 0], [0.3, 0.4]], zincColor, [0, 0, 0]);
    surface(zinc, a, b, [x, peak, z - 1.85], [x - w, head, z - 1.85], zincColor);
    surface(zinc, b, c, [x + w, head, z - 1.85], [x, peak, z - 1.85], zincColor);
  }
  roofFixtures(zinc, y1, depth, seed, zincColor);
}

function roofFixtures(zinc, y, depth, seed, color) {
  const vx = (hash(seed + 190) - 0.5) * 5, vz = -depth * 0.56;
  const metal = paint(color, 0.72);
  zinc.box(vx, y + 0.29, vz, 1.22, 0.58, 0.82, metal);
  zinc.box(vx, y + 0.62, vz, 1.31, 0.10, 0.9, color);
  for (const h of [0.19, 0.3, 0.41]) zinc.box(vx, y + h, vz + 0.42, 0.86, 0.04, 0.05, color);
  if (seed % 3 === 0) {
    const ring = (level, radius) => Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4;
      return [vx + 2.1 + Math.cos(angle) * radius, level, vz - 0.8 - Math.sin(angle) * radius];
    });
    const rim = ring(y + 0.78, 0.45), lid = ring(y + 0.9, 0.33);
    joinRings(zinc, ring(y - 0.01, 0.45), rim, metal);
    joinRings(zinc, rim, lid, color);
    zinc.cap(lid.map(([x, , z]) => [x, z]), y + 0.9, color);
  }
  if (seed % 4 === 0) {
    zinc.box(vx - 1.5, y + 0.84, vz, 0.08, 1.68, 0.08, metal);
    zinc.box(vx - 1.5, y + 1.46, vz, 1.08, 0.067, 0.07, color);
    zinc.box(vx - 1.5, y + 1.63, vz, 0.75, 0.067, 0.07, color);
  }
  if (seed % 5 === 0) {
    const railZ = -depth + 4.2;
    for (const x of [-2.5, 0, 2.5]) zinc.box(x, y + 0.41, railZ, 0.08, 0.82, 0.08, metal);
    for (const height of [0.45, 0.83]) zinc.box(0, y + height, railZ, 5.05, 0.07, 0.07, color);
  }
}
