import { Builder, edge, panel, polygon } from '../geometry.js';
import { materials } from '../materials.js';

const STONE = [0.96, 0.86, 0.67], SHADOW = [0.29, 0.24, 0.18];
const IRON = [0.12, 0.16, 0.13], WOOD = [0.27, 0.20, 0.13];
const GLASS = [0.44, 0.52, 0.50], SHOP = [0.86, 0.77, 0.61];
const TILE = [0.49, 0.23, 0.14], AC = [0.52, 0.55, 0.53];
const DARK = [0.08, 0.11, 0.12], WARM = [0.72, 0.44, 0.19];
const BAND = 112, DETAIL_RANGE = 168;
const tint = (color, power) => color.map(c => c * power);

function ornamentMaterial(api) {
  const tex = api.makeCanvasTexture(1024, 512, c => {
    for (let cell = 0; cell < 8; cell++) {
      c.save();
      c.translate((cell % 4) * 256, (cell >> 2) * 256);
      if (cell === 0 || cell === 1) {
        c.strokeStyle = cell === 0 ? '#353d37' : '#474c43';
        c.lineWidth = 10;
        c.strokeRect(10, 13, 236, 230);
        for (let x = 10; x < 246; x += 59) {
          c.beginPath();
          c.moveTo(x, 242);
          c.bezierCurveTo(x + 62, 194, x + 50, 145, x + 29, 132);
          c.bezierCurveTo(x + 6, 110, x + 10, 62, x + 59, 16);
          c.moveTo(x, 16);
          c.bezierCurveTo(x + 50, 62, x + 54, 110, x + 29, 132);
          c.bezierCurveTo(x + 8, 145, x - 4, 194, x + 59, 242);
          c.stroke();
        }
      } else if (cell === 2 || cell === 3) {
        c.fillStyle = cell === 2 ? '#58664c' : '#84684e';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = cell === 2 ? '#30392d' : '#4c3a2d';
        for (let y = 14; y < 246; y += 10) c.fillRect(16, y, 224, 3);
        c.strokeStyle = cell === 2 ? '#758367' : '#a58261';
        c.lineWidth = 10;
        c.strokeRect(8, 8, 240, 240);
        c.fillRect(203, 124, 18, 5);
      } else if (cell === 4 || cell === 5) {
        c.fillStyle = cell === 4 ? '#637553' : '#a75c43';
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = cell === 4 ? '#aeb28b' : '#d0a07d';
        for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 13, 256);
      } else if (cell === 6) {
        c.strokeStyle = '#d2b995';
        c.lineWidth = 8;
        for (let r = 28; r <= 108; r += 20) {
          c.beginPath();
          c.ellipse(128, 140, r, r * 0.73, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.lineWidth = 11;
        for (let n = 0; n < 12; n++) {
          const a = n * Math.PI / 6;
          c.beginPath();
          c.ellipse(128 + Math.cos(a) * 69, 140 + Math.sin(a) * 47, 31, 12, a, 0, Math.PI * 2);
          c.stroke();
        }
      }
      c.restore();
    }
  });
  return api.fogMaterial(new api.THREE.MeshStandardMaterial({
    map: tex, alphaTest: 0.4, roughness: 0.81, emissive: 0x292419, emissiveIntensity: 0.32,
  }));
}

function decor(builder, tile, a, b, c, d, normal) {
  const x = tile % 4, y = 1 - (tile >> 2), pad = 2 / 256;
  // The atlas faces all use the same lower-left to upper-right UV convention.
  builder.tile(a, b, c, d, normal, [(x + pad) / 4, (y + pad) / 2, (x + 1 - pad) / 4, (y + 1 - pad) / 2]);
}

function detailPanel(builder, tile, e, l, r, y, top, inset) {
  decor(builder, tile, e.point(l, y, inset), e.point(r, y, inset), e.point(r, top, inset), e.point(l, top, inset), [e.n[0], 0, e.n[1]]);
}

function shell(builder, poly, bottom, top, color) {
  for (let k = 0; k < poly.length; k++) {
    const e = edge(poly[k], poly[(k + 1) % poly.length]);
    panel(builder, e, 0, e.length, bottom, top, 0, color);
  }
  builder.cap(poly, top, tint(color, 0.77));
}

function ledge(builder, e, l, r, y, height, depth, color) {
  const v = -depth, top = y + height, width = r - l;
  panel(builder, e, l, r, y, top, v, color);
  builder.quad(e.point(l, top), e.point(r, top), e.point(r, top, v), e.point(l, top, v), [0, 1, 0], width, -v, color);
  builder.quad(e.point(l, y), e.point(r, y), e.point(r, y, v), e.point(l, y, v), [0, -1, 0], width, -v, SHADOW);
  for (const [u, sign] of [[l, -1], [r, 1]]) {
    builder.quad(e.point(u, y), e.point(u, y, v), e.point(u, top, v), e.point(u, top),
      [-e.n[1] * sign, 0, e.n[0] * sign], -v, height, tint(color, 0.8));
  }
}

function belt(builder, poly, y, height, depth, color) {
  const edges = poly.map((p, k) => edge(p, poly[(k + 1) % poly.length]));
  const rim = poly.map(([x, z], k) => {
    const [nx, nz] = edges[k].n, [px, pz] = edges[(k + edges.length - 1) % edges.length].n;
    const miter = depth / (1 + nx * px + nz * pz);
    return [x + (nx + px) * miter, z + (nz + pz) * miter];
  });
  for (let k = 0; k < edges.length; k++) {
    const next = (k + 1) % edges.length, outer = edge(rim[k], rim[next]), inner = edges[k];
    panel(builder, outer, 0, outer.length, y, y + height, 0, color);
    for (const [h, n, tone] of [[y, -1, SHADOW], [y + height, 1, color]]) {
      builder.quad(inner.point(0, h), inner.point(inner.length, h), outer.point(outer.length, h), outer.point(0, h),
        [0, n, 0], outer.length, depth, tone);
    }
  }
}

function reveal(builder, e, x0, y0, x1, y1, depth, start = 0) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  const n = [e.n[1] * dy / len, dx / len, -e.n[0] * dy / len];
  builder.quad(e.point(x0, y0, start), e.point(x1, y1, start), e.point(x1, y1, depth), e.point(x0, y0, depth), n, len, depth - start, SHADOW);
}

function opening(wall, e, a, b, bottom, top, l, r, sill, lintel, depth) {
  panel(wall, e, a, b, bottom, sill, 0, wall.tint);
  panel(wall, e, a, b, lintel, top, 0, wall.tint);
  panel(wall, e, a, l, sill, lintel, 0, wall.tint);
  panel(wall, e, r, b, sill, lintel, 0, wall.tint);
  reveal(wall, e, l, sill, r, sill, depth);
  reveal(wall, e, r, sill, r, lintel, depth);
  reveal(wall, e, r, lintel, l, lintel, depth);
  reveal(wall, e, l, lintel, l, sill, depth);
}

function rail(wall, ornament, e, l, r, y, depth, style) {
  detailPanel(ornament, style, e, l, r, y + 0.04, y + 0.99, -depth);
  decor(ornament, style, e.point(l, y + 0.04, -depth), e.point(r, y + 0.04, -depth),
    e.point(r, y + 0.99, -depth), e.point(l, y + 0.99, -depth), [-e.n[0], 0, -e.n[1]]);
  panel(wall, e, l, r, y + 0.98, y + 1.04, -depth - 0.022, IRON);
  for (const [u, sign] of [[l, -1], [r, 1]]) {
    decor(ornament, 0, e.point(u, y + 0.04), e.point(u, y + 0.04, -depth),
      e.point(u, y + 0.99, -depth), e.point(u, y + 0.99), [-e.n[1] * sign, 0, e.n[0] * sign]);
  }
}

function windowBay([wall, glass, ornament], e, a, b, low, high, style, lit, balcony, gallery) {
  const mid = (a + b) / 2, w = b - a;
  const half = Math.min(gallery ? 1.18 : 0.85, w * 0.27), l = mid - half, r = mid + half;
  const sill = low + 0.34, lintel = high - 0.60, depth = gallery ? 0.17 : 0.42;
  const light = lit ? tint(WARM, 0.77) : [0, 0, 0];
  opening(wall, e, a, b, low, high, l, r, sill, lintel, depth);
  if (!gallery) panel(glass, e, l, r, sill, lintel, depth, GLASS, light);

  const face = gallery ? -0.71 : depth - 0.065;
  for (const x of [l, mid, r]) {
    panel(wall, e, x - 0.035, x + 0.035, sill, lintel, face, WOOD);
  }
  panel(wall, e, l, r, lintel - 0.49, lintel - 0.43, face, WOOD);
  panel(wall, e, l, r, sill + 0.09, sill + 0.14, face, WOOD);
  ledge(wall, e, l - 0.17, r + 0.17, lintel, 0.16, 0.19, STONE);

  if (gallery) {
    // A glazed timber oriel with angled returns, rather than a glass decal.
    panel(glass, e, l, r, sill, lintel, -0.69, SHOP, light);
    for (const [u, flip] of [[l, -1], [r, 1]]) {
      const end = u + flip * 0.24;
      const length = Math.hypot(0.69, 0.24);
      const n = [(e.n[0] * 0.24 - e.n[1] * flip * 0.69) / length, 0, (e.n[1] * 0.24 + e.n[0] * flip * 0.69) / length];
      glass.quad(e.point(u, sill, -0.69), e.point(end, sill), e.point(end, lintel),
        e.point(u, lintel, -0.69), n, 0.73, lintel - sill, SHOP, light);
      panel(wall, e, end - 0.05, end + 0.05, sill, lintel, -0.015, WOOD);
    }
    ledge(wall, e, l - 0.25, r + 0.25, lintel, 0.25, 0.86, STONE);
    ledge(wall, e, l - 0.25, r + 0.25, sill - 0.23, 0.24, 0.86, STONE);
  } else {
    const leaf = Math.min(0.54, (w - 2 * half) * 0.35);
    const left = lit ? l - leaf - 0.08 : l + 0.04;
    const right = lit ? r + 0.08 : r - leaf - 0.04;
    const setback = lit ? -0.052 : 0.17;
    for (const x of [left, right]) detailPanel(ornament, 2 + (style === 2 ? 1 : 0), e, x, x + leaf, sill + 0.06, lintel - 0.08, setback);
    if (balcony) {
      const depth = style === 1 ? 1.16 : 0.91;
      ledge(wall, e, l - 0.37, r + 0.37, sill - 0.20, 0.19, depth, STONE);
      rail(wall, ornament, e, l - 0.29, r + 0.29, sill, depth - 0.09, style % 2);
    } else {
      ledge(wall, e, l - 0.18, r + 0.18, sill - 0.13, 0.13, 0.23, STONE);
    }
  }
}

function shopBay([wall, glass, ornament], e, a, b, y, top, style, canAwning) {
  const mid = (a + b) / 2, radius = Math.min(1.93, (b - a) / 2 - 0.31);
  const l = mid - radius, r = mid + radius, spring = y + 2.47, foot = y + 0.17;
  const depth = 0.63, rise = top - spring - 0.60, n = [e.n[0], 0, e.n[1]];
  const at = (i, extra = 0) => {
    const t = Math.PI * (1 - i / 8);
    return [mid + (radius + extra) * Math.cos(t), spring + (rise + extra) * Math.sin(t)];
  };
  panel(wall, e, a, b, y, foot, 0, wall.tint);
  panel(wall, e, a, l, foot, top, 0, wall.tint);
  panel(wall, e, r, b, foot, top, 0, wall.tint);
  reveal(wall, e, l, foot, r, foot, depth);
  reveal(wall, e, r, foot, r, spring, depth);
  reveal(wall, e, l, spring, l, foot, depth);
  panel(glass, e, l, r, foot, spring, depth, SHOP, WARM);
  for (let i = 0; i < 8; i++) {
    const [u, v] = at(i), [x, Y] = at(i + 1), [u1, v1] = at(i, 0.16), [x1, Y1] = at(i + 1, 0.16);
    wall.quad(e.point(u, v), e.point(x, Y), e.point(x, top), e.point(u, top), n, x - u, top - spring, wall.tint);
    wall.quad(e.point(u1, v1, -0.145), e.point(x1, Y1, -0.145), e.point(x, Y, -0.15), e.point(u, v, -0.15),
      n, x1 - u1, 0.16, tint(STONE, i % 2 ? 0.9 : 1.04));
    reveal(wall, e, x, Y, u, v, depth, -0.15);
    glass.triangle(e.point(mid, spring, depth), e.point(u, v, depth), e.point(x, Y, depth), n,
      [[radius, 0], [u - l, v - spring], [x - l, Y - spring]], SHOP, tint(WARM, 0.71));
  }
  for (const x of [l, r]) panel(wall, e, x - 0.15, x + 0.15, foot, spring, -0.15, STONE);
  for (const x of [mid - radius * 0.55, mid, mid + radius * 0.55]) panel(wall, e, x - 0.045, x + 0.045, foot, spring, depth - 0.08, WOOD);
  panel(wall, e, l, r, spring - 0.09, spring + 0.022, depth - 0.08, WOOD);
  panel(wall, e, l, r, foot, foot + 0.61, depth - 0.04, IRON);
  if (!canAwning(e.point(mid, y + 3.18, -0.83), Math.hypot(radius, 0.83))) return;
  const tile = style === 2 ? 5 : 4, outset = -1.64;
  const a0 = e.point(l, y + 3.43, -0.01), b0 = e.point(r, y + 3.43, -0.01);
  const a1 = e.point(l, y + 3.12, outset), b1 = e.point(r, y + 3.12, outset);
  const slope = (3.43 - 3.12) / 1.63, norm = Math.hypot(1, slope);
  decor(ornament, tile, a0, b0, b1, a1, [e.n[0] * slope / norm, 1 / norm, e.n[1] * slope / norm]);
  decor(ornament, tile, a0, b0, b1, a1, [-e.n[0] * slope / norm, -1 / norm, -e.n[1] * slope / norm]);
  detailPanel(ornament, tile, e, l, r, y + 2.9, y + 3.12, outset);
}

function upperRoof(builder, poly, roof, top, roofType, color) {
  if (roofType !== 1) {
    shell(builder, roof, top, top + 0.34, tint(color, 0.83));
    return;
  }
  for (let k = 0; k < poly.length; k++) {
    const next = (k + 1) % poly.length, e = edge(poly[k], poly[next]), up = top + 1.68;
    const run = (poly[k][0] - roof[k][0]) * e.n[0] + (poly[k][1] - roof[k][1]) * e.n[1];
    const norm = Math.hypot(1.68, run);
    builder.quad(e.point(0, top), e.point(e.length, top), [roof[next][0], up, roof[next][1]], [roof[k][0], up, roof[k][1]],
      [e.n[0] * 1.68 / norm, run / norm, e.n[1] * 1.68 / norm], e.length, norm, TILE);
  }
  builder.cap(roof, top + 1.68, tint(TILE, 0.73));
}

function equipment(wall, ornament, b, top, roofType, canProject) {
  const y = top + (roofType === 1 ? 1.68 : 0.34);
  wall.box(1.5, y + 0.83, -1.2, 4.2, 1.66, 4.4, wall.tint);
  wall.box(1.5, y + 1.71, -1.2, 4.46, 0.18, 4.64, STONE);
  for (const z of [-2.6, -0.93, 0.74]) {
    wall.box(-2.2, y + 0.39, z, 0.85, 0.78, 1.28, AC);
    const vent = edge([-2.65, z + 0.51], [-2.65, z - 0.51]);
    for (const h of [0.31, 0.46, 0.61]) panel(wall, vent, 0, vent.length, y + h, y + h + 0.067, 0, DARK);
  }
  const tank = Array.from({ length: 10 }, (_, i) => {
    const t = i * Math.PI / 5;
    return [1.8 + Math.cos(t) * 0.93, 3.1 + Math.sin(t) * 0.93];
  });
  shell(wall, tank, y + 0.38, y + 2.07, b.i % 2 ? TILE : AC);
  wall.box(1.8, y + 0.19, 3.1, 1.23, 0.38, 1.35, IRON);
  wall.box(1.2, y + 2.95, -2.4, 0.10, 2.42, 0.10, AC);
  wall.box(1.2, y + 3.86, -2.4, 1.83, 0.07, 0.09, AC);
  wall.box(1.2, y + 3.57, -2.4, 1.36, 0.07, 0.09, AC);
  const x = -b.side * 3.8, e = b.side > 0 ? edge([x, 5], [x, -5]) : edge([x, -5], [x, 5]);
  if (canProject(e.point(5, y, -0.05), 5)) {
    for (let i = 0; i < 4; i++) detailPanel(ornament, 0, e, i * 2.5, (i + 1) * 2.5, y, y + 0.96, -0.05);
    for (let i = 0; i <= 4; i++) wall.box(...e.point(i * 2.5, y + 0.49), 0.09, 0.98, 0.09, IRON);
  }
}

function building(builders, far, b, canProject) {
  const [wall, , ornament] = builders;
  const style = (b.i + (b.side < 0 ? 2 : 0)) % 4, roofType = (b.i + (b.side > 0 ? 1 : 0)) % 3;
  const cut = b.corner ? 3.15 : 0;
  const poly = polygon(17, 23.5, cut), y = b.y, top = y + b.h, base = y + 4.65;
  const inset = roofType === 2 ? 1.18 : 0;
  const shoulder = inset ? top - 3.42 : top;
  const upper = inset ? polygon(17 - 2 * inset, 23.5 - 2 * inset, cut) : poly;
  const roof = polygon(roofType === 1 ? 12.4 : 17 - 2 * (inset + 0.22), roofType === 1 ? 18.9 : 23.5 - 2 * (inset + 0.22), cut);
  shell(far, poly, y, shoulder, wall.tint);
  if (inset) shell(far, upper, shoulder, top, tint(wall.tint, 0.95));
  upperRoof(far, upper, roof, top, roofType, wall.tint);
  if (inset) wall.cap(poly, shoulder, tint(wall.tint, 0.77));
  wall.cap(upper, top, tint(wall.tint, 0.79));

  for (const [footprint, start, end] of [[poly, base, shoulder], ...(inset ? [[upper, shoulder, top]] : [])]) {
    const rows = Math.max(1, Math.round((end - start) / 3.38)), floorH = (end - start) / rows;
    for (let k = 0; k < footprint.length; k++) {
      const e = edge(footprint[k], footprint[(k + 1) % footprint.length]), facing = -b.side * e.n[0];
      const street = facing > 0.60;
      const side = Math.abs(facing) < 0.1;
      const bays = Math.max(1, Math.round(e.length / (street ? 4.2 : 4.7))), span = e.length / bays;
      const safeBays = street && Array.from({ length: bays }, (_, i) =>
        canProject(e.point((i + 0.5) * span, start, -0.54), Math.hypot(1.55, 0.62)));
      if (!street && !side) panel(wall, e, 0, e.length, start, end, 0, tint(wall.tint, 0.87));
      for (let row = 0; row < rows; row++) {
        const low = start + row * floorH, high = low + floorH;
        if (street) {
          for (let col = 0; col < bays; col++) {
            const mid = (col + 0.5) * span;
            const light = ((b.i * 19 + row * 7 + col * 3 + k) % 11) < 5;
            const safe = safeBays[col];
            const gallery = safe && style === 1 && row < 2 && col === (bays >> 1) && footprint === poly && facing > 0.95;
            const balcony = safe && (row === 0 || style === 1 || (row + col) % 3 !== 1);
            windowBay(builders, e, col * span, (col + 1) * span, low, high, style, light, balcony, gallery);
            const w = Math.min(0.74, span * 0.22);
            panel(far, e, mid - w, mid + w, low + 0.36, high - 0.55, -0.027, DARK, light ? tint(WARM, 0.38) : undefined);
            if (row === 0 && style !== 0) detailPanel(ornament, 6, e, mid - 0.51, mid + 0.51, high - 0.44, high - 0.14, -0.027);
          }
        } else if (side) {
          const nearest = -b.side * (e.point(0, 0)[0] - e.point(e.length, 0)[0]) > 0 ? 0 : bays - 1;
          for (let col = 0; col < bays; col++) {
            const mid = (col + 0.5) * span;
            const l = mid - 0.72, r = mid + 0.72, bottom = low + 0.58, top = high - 0.67;
            if (col === nearest) {
              opening(wall, e, col * span, (col + 1) * span, low, high, l, r, bottom, top, 0.25);
              panel(wall, e, l, r, bottom, top, 0.25, DARK);
            } else {
              panel(wall, e, col * span, (col + 1) * span, low, high, 0, wall.tint);
              panel(wall, e, l, r, bottom, top, -0.025, DARK);
            }
          }
        }
        if (street || side) ledge(wall, e, 0, e.length, high - 0.103, 0.11, 0.08, STONE);
      }
      panel(far, e, 0, e.length, end - 0.43, end - 0.06, -0.06, STONE);
    }
    const rim = footprint === upper ? 0.40 : 0.32;
    belt(wall, footprint, end - 0.40, 0.24, rim, STONE);
    belt(wall, footprint, end - 0.16, 0.16, rim * 0.71, tint(STONE, 0.91));
  }
  for (let k = 0; k < poly.length; k++) {
    const e = edge(poly[k], poly[(k + 1) % poly.length]), facing = -b.side * e.n[0];
    const bays = Math.max(1, Math.round(e.length / 7.3)), span = e.length / bays;
    if (facing > 0.60) {
      for (let col = 0; col < bays; col++) {
        shopBay(builders, e, col * span, (col + 1) * span, y, base, style, canProject);
        panel(far, e, col * span + span * 0.22, (col + 1) * span - span * 0.22, y + 0.18, y + 3.56, -0.025, SHOP, tint(WARM, 0.46));
      }
    } else {
      panel(wall, e, 0, e.length, y, base, 0, tint(wall.tint, 0.82));
    }
  }
  belt(wall, poly, base - 0.18, 0.18, 0.22, STONE);
  belt(wall, poly, y + 0.06, 0.11, 0.12, tint(wall.tint, 0.83));
  upperRoof(wall, upper, roof, top, roofType, wall.tint);
  equipment(wall, ornament, b, top, roofType, canProject);
}

export function eixampleBuildings(api) {
  const T = api.THREE, chunks = new Map();
  const shared = materials(api.fogMaterial, true);
  const mats = [shared[0], shared[4], ornamentMaterial(api)];
  const stats = { triangles: 0, droppedTriangles: 0 };
  return {
    add(b) {
      const id = Math.floor(b.s / BAND);
      if (!chunks.has(id)) {
        const origin = api.track.sample((id + 0.5) * BAND);
        origin.y = 0;
        chunks.set(id, { origin, near: mats.map(() => new Builder(stats)), far: new Builder(stats) });
      }
      const { origin, near, far } = chunks.get(id);
      for (const builder of [...near, far]) builder.place(b, origin);
      near[0].tint = new T.Color(b.stone).multiplyScalar(1.16).toArray();
      const c = Math.cos(b.rot), s = Math.sin(b.rot);
      building(near, far, b, ([x, , z], r) => api.clearOfTrack(b.x + c * x + s * z, b.z - s * x + c * z, r));
    },
    finish() {
      for (const [id, { origin, near, far }] of chunks) {
        const lod = new T.LOD(), detail = new T.Group();
        lod.name = 'Barcelona Eixample ' + id;
        lod.position.copy(origin);
        near.forEach((builder, i) => {
          const mesh = builder.finish(mats[i], `barcelona-facade-${id}-detail-${i}`);
          if (mesh) detail.add(mesh);
        });
        lod.addLevel(detail, 0);
        lod.addLevel(far.finish(mats[0], `barcelona-facade-${id}-simple`), DETAIL_RANGE, 0.09);
        api.scene.add(lod);
      }
    },
  };
}
