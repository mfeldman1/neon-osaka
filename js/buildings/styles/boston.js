import { Geo, makeRng } from '../../cities/boston/kit.js';
import { hex, SHOP_INDEX } from '../../cities/boston/atlas.js';

const WHITE = [1, 1, 1];
const IRON = [0.075, 0.085, 0.09];

function validTriangle(a, b, c) {
  const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
  const bx = c[0] - a[0], by = c[1] - a[1], bz = c[2] - a[2];
  const cx = c[0] - b[0], cy = c[1] - b[1], cz = c[2] - b[2];
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  const area4 = nx * nx + ny * ny + nz * nz;
  return Number.isFinite(area4) && area4 >= 4e-12 &&
    ax * ax + ay * ay + az * az >= 1e-8 && bx * bx + by * by + bz * bz >= 1e-8 && cx * cx + cy * cy + cz * cz >= 1e-8;
}

export class BostonGeo extends Geo {
  quad(a, b, c, d, ...args) {
    if (validTriangle(a, b, c) && validTriangle(a, c, d) && validTriangle(a, b, d)) super.quad(a, b, c, d, ...args);
  }
  tri(a, b, c, ...args) {
    if (validTriangle(a, b, c)) super.tri(a, b, c, ...args);
  }
  box(c, n, w, h, d, ...args) {
    if (Math.min(w, h, d) > 0.001) super.box(c, n, w, h, d, ...args);
  }
}

export function detailedLot(ctx, s, side, spec, w, depth, lot) {
  const { F, H, st, floors, fh, bays, wash, frontC, isShop, shopName, roofTile } = lot;
  const g = ctx.chunks.get(s, 'detail', 'fac');
  const random = makeRng(Math.round(s * 100) ^ (side * 31337));
  const world = (x, y, z) => [frontC[0] + F.t[0] * x + F.n[0] * z, lot.yG + y, frontC[2] + F.t[1] * x + F.n[1] * z];
  const uv = id => ctx.fuv(id);
  const white = uv('white'), iron = uv('blackiron');
  const trim = hex(st.trim || '#a9a9a2'), frame = hex(st.frame || '#202a31');
  const tile = st.wallType === 'stone' ? (st.wall < '#8' ? 'brownstone' : 'limestone') : st.wallType === 'clap' ? 'clapboard' : st.wall > '#b' ? 'lightbrickp' : 'brick';
  const source = tile === 'brownstone' ? '#6b4436' : tile === 'limestone' ? '#c9bea6' : tile === 'clapboard' ? '#e8e3d7' : tile === 'lightbrickp' ? '#c2a27a' : '#843d2c';
  const tint = hex(st.wall).map((v, i) => Math.min(1.5, v / hex(source)[i]));
  const box = (x, y, z, bw, bh, bd, texture = white, color = WHITE, light = wash * 0.35, normal = F.n) => {
    if (Math.min(bw, bh, bd) > 0.001) g.box(world(x, y, z), normal, bw, bh, bd,
      { all: texture, back: false, bottom: false, top: bh > 0.5 && bw < 0.2 ? false : texture }, color, light);
  };
  const quad = (a, b, c, d, texture, color = WHITE, light = wash * 0.4) => g.quad(world(...a), world(...b), world(...c), world(...d), texture, color, light, light * 0.4);
  const panel = (x0, x1, y0, y1, z, texture, color = WHITE, light = wash) => {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return;
    quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], texture, color, light);
  };
  const clear = (x, z, radius) => { const p = world(x, 0, z); return ctx.api.clearOfTrack(p[0], p[2], radius); };
  const safeFront = [-w / 2 - 0.3, 0, w / 2 + 0.3].every(x => [0, 1.2, 2.2].every(z => clear(x, z, 0.3)));
  const wallUV = uv(tile);
  const wall = (x0, x1, y0, y1, z = 0) => panel(x0, x1, y0, y1, z, wallUV, tint);

  function rail(x, y, z, width, height = 0.85) {
    box(x, y + height, z, width, 0.055, 0.06, iron, WHITE);
    box(x, y + 0.1, z, width, 0.045, 0.05, iron, WHITE);
    const n = Math.max(2, Math.ceil(width / 0.28));
    for (let i = 0; i <= n; i++) box(x - width / 2 + i * width / n, y, z, 0.045, height, 0.045, iron);
  }

  // Every window is an actual punched opening, closed by four shaded reveals.
  function opening(x, y, width, height, z, texture, six = false, shutters = false) {
    const a = x - width / 2, b = x + width / 2, top = y + height, inset = z - 0.24;
    const shade = trim.map(v => v * 0.42);
    quad([a, y, z], [a, y, inset], [a, top, inset], [a, top, z], white, shade);
    quad([b, y, inset], [b, y, z], [b, top, z], [b, top, inset], white, shade);
    quad([a, top, inset], [b, top, inset], [b, top, z], [a, top, z], white, shade);
    quad([a, y, z], [b, y, z], [b, y, inset], [a, y, inset], white, trim);
    panel(a, b, y, top, inset, texture, WHITE, wash * 0.25);
    for (const xx of [a, b]) box(xx, y, z - 0.12, 0.075, height, 0.16, white, frame);
    box(x, y + height / 2, z - 0.11, width, 0.07, 0.12, white, frame);
    if (six) {
      for (const xx of [x - width / 6, x + width / 6]) box(xx, y, z - 0.1, 0.035, height, 0.1, white, frame);
      for (const yy of [height / 4, height * 3 / 4]) box(x, y + yy, z - 0.1, width, 0.035, 0.1, white, frame);
    } else box(x, y, z - 0.1, 0.045, height, 0.12, white, frame);
    box(x, y - 0.12, z + 0.05, width + 0.3, 0.15, 0.38, white, trim);
    box(x, top, z + 0.025, width + 0.28, 0.21, 0.26, white, trim);
    if (shutters) for (const sg of [-1, 1]) {
      const sx = x + sg * (width / 2 + 0.24), color = hex(st.shutters || '#14201a');
      box(sx, y, z + 0.035, 0.37, height, 0.09, white, color);
      for (let yy = y + 0.16; yy < top - 0.1; yy += 0.25) box(sx, yy, z + 0.1, 0.3, 0.045, 0.05, white, color.map(v => v * 1.7));
    }
  }

  function windowUV(b, fl) {
    const cell = b % 4, row = Math.max(1, fl % 8), ww = st.wide ? 48 : st.panes >= 6 ? 24 : 26;
    return ctx.fuv(st.id, (cell * 64 + (64 - ww) / 2 + 2) / 256, (row * 64 + 14) / 512,
      (cell * 64 + (64 + ww) / 2 - 2) / 256, (row * 64 + 50) / 512);
  }

  function facadeSegment(x0, x1, z0, z1, firstBay, count) {
    const length = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / length, nz = (x1 - x0) / length;
    const at = (u, y, out = 0) => [x0 + (x1 - x0) * u / length + nx * out, y, z0 + (z1 - z0) * u / length + nz * out];
    const normal = [F.t[0] * nx + F.n[0] * nz, F.t[1] * nx + F.n[1] * nz];
    const p = (a, b, y0, y1, texture, color = tint) => quad(at(a, y0), at(b, y0), at(b, y1), at(a, y1), texture, color);
    const bar = (u, y, bw, bh, bd, color = trim, texture = white, out = 0.06) => {
      const q = at(u, y, out); box(...q, bw, bh, bd, texture, color, wash * 0.3, normal);
    };
    const bw = length / count;
    for (let fl = isShop ? 1 : 0; fl < floors; fl++) {
      const bottom = isShop ? 4 + (fl - 1) * fh : fl * fh, top = Math.min(H, bottom + fh);
      const y0 = bottom + 0.65, y1 = Math.min(top - 0.55, y0 + 2.05);
      for (let b = 0; b < count; b++) {
        const a = b * bw, end = a + bw, mid = a + bw / 2, width = Math.min(1.12, bw * 0.48), left = mid - width / 2, right = mid + width / 2;
        const door = fl === 0 && firstBay + b === 0 && st.stoop;
        if (door) {
          p(a, mid - 0.6, bottom, top, wallUV); p(mid + 0.6, end, bottom, top, wallUV);
          p(mid - 0.6, mid + 0.6, 2.75, top, wallUV);
          const d = at(mid, 0);
          opening(d[0], 0.2, 1.2, 2.45, d[2], ctx.fuv(st.id, 0.065, 0, 0.185, 0.105));
          box(d[0] - 0.68, 0, d[2] + 0.07, 0.16, 2.65, 0.28, white, trim);
          box(d[0] + 0.68, 0, d[2] + 0.07, 0.16, 2.65, 0.28, white, trim);
          bar(mid, 2.65, 1.65, 0.22, 0.4);
          // Fanlight voussoirs and radial glazing bars above Federal doors.
          for (let k = 0; k < 8; k++) {
            const a0 = k / 8 * Math.PI, a1 = (k + 1) / 8 * Math.PI;
            const q = (r, a) => at(mid + Math.cos(a) * r, 2.04 + Math.sin(a) * r, 0.07);
            quad(q(0.56, a0), q(0.74, a0), q(0.74, a1), q(0.56, a1), white, trim);
          }
          if (safeFront && spec.stoop) {
            for (let k = 0; k < 4; k++) box(d[0], 0, 0.3 + k * 0.4, 1.7, 0.9 - k * 0.2, 0.45, uv('granite'));
            for (const sg of [-1, 1]) rail(d[0] + sg * 0.82, 0.9, 0.45, 0.1, 0.85);
          }
          continue;
        }
        p(a, end, bottom, y0, wallUV); p(a, end, y1, top, wallUV);
        p(a, left, y0, y1, wallUV); p(right, end, y0, y1, wallUV);
        if (Math.abs(z1 - z0) < 0.001) opening(x0 + mid, y0, width, y1 - y0, z0, windowUV(firstBay + b, fl), st.panes >= 6, !!st.shutters);
        else {
          const inset = -0.22, shade = trim.map(v => v * 0.4);
          quad(at(left, y0), at(left, y0, inset), at(left, y1, inset), at(left, y1), white, shade);
          quad(at(right, y0, inset), at(right, y0), at(right, y1), at(right, y1, inset), white, shade);
          quad(at(left, y1, inset), at(right, y1, inset), at(right, y1), at(left, y1), white, shade);
          quad(at(left, y0, inset), at(right, y0, inset), at(right, y1, inset), at(left, y1, inset), windowUV(firstBay + b, fl), WHITE);
          bar(mid, y0 - 0.12, width + 0.2, 0.15, 0.35);
          bar(mid, y1, width + 0.2, 0.16, 0.26);
          bar(mid, y0, 0.045, y1 - y0, 0.08, frame, white, -0.12);
          bar(mid, (y0 + y1) / 2, width, 0.055, 0.08, frame, white, -0.12);
        }
      }
      bar(length / 2, top - 0.12, length + 0.05, 0.16, 0.3);
    }
    bar(length / 2, 0, length, 0.48, 0.28, trim, uv('granite'));
    bar(length / 2, H - 0.5, length + 0.16, 0.25, 0.5);
    bar(length / 2, H - 0.25, length + 0.28, 0.25, 0.75);
    for (let u = 0.3; u < length - 0.1; u += 0.65) bar(u, H - 0.75, 0.18, 0.3, 0.38);
  }

  const tower = s >= 4560 && s < 4780 && (st.id === 'office' || st.id === 'granite');
  // Side and rear masonry shell, leaving the street face open.
  const sideUV = ctx.fuv(st.id, 0, 0, 1, Math.min(1, floors / 8));
  g.box(world(0, -0.25, -depth / 2), F.n, w, (tower ? 4 : H) + 0.25, depth, { front: false, back: uv('tar'), left: sideUV, right: sideUV, top: uv('tar'), bottom: false }, WHITE, wash * 0.3);
  if (tower) {
    // Stone podium, then a chamfered, stepped curtain wall using the Boston glass atlas.
    const podium = 4;
    for (let tier = 0; tier < 3; tier++) {
      const inset = tier * 0.6, bottom = podium + (H - podium) * tier / 3, top = podium + (H - podium) * (tier + 1) / 3;
      const width = w - inset * 2, z = -inset;
      g.box(world(0, bottom, -depth / 2 - 0.325), F.n, width, top - bottom, depth - 2 * inset - 0.65,
        { all: ctx.fuv('glassblue'), front: false, top: uv('tar'), bottom: false }, WHITE, 0);
      panel(-width / 2 + 0.65, width / 2 - 0.65, bottom, top, z, ctx.fuv('glassblue'), WHITE, 0);
      for (const sg of [-1, 1]) {
        const x = sg * (width / 2 - 0.65), xx = sg * width / 2;
        const pts = sg > 0 ? [[x, bottom, z], [xx, bottom, z - 0.65], [xx, top, z - 0.65], [x, top, z]] : [[xx, bottom, z - 0.65], [x, bottom, z], [x, top, z], [xx, top, z - 0.65]];
        quad(...pts, ctx.fuv('glass'), WHITE, 0);
      }
      for (let x = -width / 2 + 0.8; x < width / 2 - 0.5; x += 1.35) box(x, bottom, z + 0.08, 0.07, top - bottom, 0.18, uv('steel'), [1.1, 1.2, 1.3]);
      for (let y = bottom; y < top; y += fh) {
        box(0, y, z + 0.04, width - 1.3, 0.48, 0.16, uv('steel'), [0.6, 0.7, 0.8]);
        box(0, y + 0.5, z + 0.12, width - 1.2, 0.08, 0.28, white, [0.45, 0.52, 0.57]);
      }
      box(0, top - 0.22, z - 0.15, width, 0.22, 1, uv('steel'));
    }
    box(0, H, -depth / 2, w * 0.65, 2, depth * 0.65, uv('steel'));
    box(0, H + 2, -depth / 2, w * 0.7, 0.2, depth * 0.7, uv('copper'));
  } else if (lot.hasBow && safeFront) {
    const left = -w / 2, bay0 = -w * 0.08, bay1 = w * 0.5 - 0.18;
    facadeSegment(left, bay0, 0, 0, 0, 1);
    const points = [[bay0, 0], [bay0 + (bay1 - bay0) * 0.25, 0.85], [bay0 + (bay1 - bay0) * 0.75, 0.85], [bay1, 0]];
    for (let i = 0; i < 3; i++) facadeSegment(points[i][0], points[i + 1][0], points[i][1], points[i + 1][1], i + 1, 1);
    wall(bay1, w / 2, 0, H);
    quad([bay0, H, 0], [bay0 + (bay1 - bay0) * 0.25, H, 0.85], [bay0 + (bay1 - bay0) * 0.75, H, 0.85], [bay1, H, 0], uv('tar'));
  } else facadeSegment(-w / 2, w / 2, 0, 0, 0, bays);

  if (isShop || tower) {
    const id = shopName ? SHOP_INDEX[shopName] || 'shop0' : 'office';
    panel(-w / 2, w / 2, 0, 4, -0.32, uv(id), WHITE, 0.03);
    for (let i = 0; i <= bays; i++) box(-w / 2 + i * w / bays, 0, -0.08, 0.14, 3.2, 0.48, white, trim);
    box(0, 0, -0.04, w, 0.45, 0.5, uv('granite'));
    box(0, 3.18, -0.04, w + 0.1, 0.82, 0.52, uv(id), WHITE, 0.02);
    panel(-w / 2 + 0.15, w / 2 - 0.15, 3.25, 3.9, 0.23, ctx.fuv(id, 0, 0.79, 1, 0.99), WHITE, 0.02);
    if (spec.awnings && safeFront) {
      quad([-w / 2 + 0.2, 2.9, 1.3], [w / 2 - 0.2, 2.9, 1.3], [w / 2 - 0.2, 3.3, 0.05], [-w / 2 + 0.2, 3.3, 0.05], uv('green'));
      box(0, 2.68, 1.28, w - 0.4, 0.22, 0.06, uv('green'));
    }
  }

  if (!tower && safeFront && !isShop && !lot.hasBow && random() < 0.5) {
    box(w * 0.18, fh - 0.1, 0.25, w * 0.5, 0.15, 0.8, uv('granite'));
    rail(w * 0.18, fh, 0.61, w * 0.5);
  }
  if (st.id.startsWith('rear') && safeFront) {
    for (let fl = 1; fl < floors; fl++) {
      const y = fl * fh;
      box(0, y, 0.55, w * 0.7, 0.12, 1.25, uv('steel'));
      rail(0, y + 0.12, 1.15, w * 0.7);
      for (const x of [-0.32, 0.32]) box(x, y, 0.8, 0.055, fh, 0.06, iron);
      for (let yy = y + 0.25; yy < y + fh; yy += 0.3) box(0, yy, 0.8, 0.65, 0.045, 0.06, iron);
    }
  }

  // Fully closed roof forms, rather than painted dormers on a flat triangle.
  let roofY = H;
  if (roofTile && !tower) {
    roofY += 3;
    const zf = -1.4, zb = -depth + 1.4, roof = uv(roofTile.includes('copper') ? 'copper' : 'slate');
    quad([-w / 2, H, 0], [w / 2, H, 0], [w / 2 - 0.5, roofY, zf], [-w / 2 + 0.5, roofY, zf], roof);
    quad([w / 2, H, -depth], [-w / 2, H, -depth], [-w / 2 + 0.5, roofY, zb], [w / 2 - 0.5, roofY, zb], roof);
    quad([-w / 2, H, -depth], [-w / 2, H, 0], [-w / 2 + 0.5, roofY, zf], [-w / 2 + 0.5, roofY, zb], roof);
    quad([w / 2, H, 0], [w / 2, H, -depth], [w / 2 - 0.5, roofY, zb], [w / 2 - 0.5, roofY, zf], roof);
    box(0, roofY - 0.1, -depth / 2, w - 1, 0.1, depth - 2.8, uv('tar'));
    for (let b = 0; b < bays; b++) {
      const x = -w / 2 + (b + 0.5) * w / bays;
      g.box(world(x, H + 0.35, -0.6), F.n, 1.05, 1.65, 1.15, { all: roof, front: false, bottom: false }, WHITE, wash * 0.25);
      opening(x, H + 0.55, 0.7, 1.1, -0.01, windowUV(b, 2));
      quad([x - 0.68, H + 2, 0.05], [x, H + 2.5, 0.05], [x, H + 2.5, -1.3], [x - 0.68, H + 2, -1.3], roof);
      quad([x, H + 2.5, 0.05], [x + 0.68, H + 2, 0.05], [x + 0.68, H + 2, -1.3], [x, H + 2.5, -1.3], roof);
    }
  } else if (st.id === 'clapboard' || st.id === 'cambridge') {
    roofY += 2.7;
    const hip = st.id === 'clapboard' ? 1.1 : 0;
    quad([-w / 2, H, 0], [w / 2, H, 0], [w / 2 - hip, roofY, -depth / 2], [-w / 2 + hip, roofY, -depth / 2], uv('slate'));
    quad([w / 2, H, -depth], [-w / 2, H, -depth], [-w / 2 + hip, roofY, -depth / 2], [w / 2 - hip, roofY, -depth / 2], uv('slate'));
    for (const sg of [-1, 1]) {
      const a = world(sg * w / 2, H, sg > 0 ? 0 : -depth), b = world(sg * w / 2, H, sg > 0 ? -depth : 0), c = world(sg * (w / 2 - hip), roofY, -depth / 2);
      g.tri(a, b, c, [white[0], white[1]], [white[2], white[1]], [white[0], white[3]], trim);
    }
  } else if (!tower) {
    box(0, H, -0.2, w + 0.2, 0.65, 0.38, wallUV, tint);
    box(0, H + 0.65, -0.2, w + 0.3, 0.12, 0.5, white, trim);
    for (const sg of [-1, 1]) box(sg * (w / 2 - 0.13), H, -depth / 2, 0.26, 0.65, depth, wallUV, tint);
    if (Math.round(s) % 3 === 0) rail(0, H + 0.1, -depth + 0.25, w - 0.6);
  }
  box(-w * 0.28, roofY, -depth * 0.7, 0.85, 1.8, 0.8, uv('brick'));
  box(-w * 0.28, roofY + 1.8, -depth * 0.7, 1.05, 0.16, 1, uv('granite'));
  box(w * 0.2, roofY, -depth * 0.55, 1.3, 0.8, 1.6, uv('steel'), [1.2, 1.2, 1.2]);
  for (let k = 0; k < 4; k++) box(w * 0.2, roofY + 0.15 + k * 0.14, -depth * 0.55 + 0.81, 1.1, 0.045, 0.035, iron);
  box(0, roofY, -depth * 0.28, 1.5, 0.35, 1.8, uv('steel'));
  box(0, roofY + 0.35, -depth * 0.28, 1.3, 0.08, 1.6, ctx.fuv('glassblue'));
  box(w * 0.32, roofY, -depth * 0.8, 0.055, 2.6, 0.055, uv('steel'));
  box(w * 0.32, roofY + 2, -depth * 0.8, 1.3, 0.045, 0.045, uv('steel'));
  if (random() < 0.16 && w > 7) {
    const c = world(0, roofY + 0.7, -depth * 0.7);
    for (const x of [-0.7, 0.7]) box(x, roofY, -depth * 0.7, 0.1, 0.8, 0.1, iron);
    g.cyl(c, 0.95, 0.95, 1.6, 10, uv('wood'), WHITE, [white[0], white[1]]);
    g.cyl(world(0, roofY + 2.3, -depth * 0.7), 1.05, 0.08, 0.65, 10, uv('copper'));
  }
}
