// Deterministic Paris layout derived from the circuit: where the Arc de Triomphe,
// the Eiffel Tower and the Seine go. Shared by all Paris hooks.
import { distToPolyline } from './geo.js';

let cached = null;

export function parisLayout(api) {
  if (cached && cached.track === api.track) return cached;
  const T = api.track, L = T.length, pts = [];
  for (let s = 0; s < L; s += 5) { const p = T.sample(s, 0); pts.push([s, p.x, p.y, p.z]); }
  const minDist = (x, z) => { let m = Infinity; for (const p of pts) m = Math.min(m, Math.hypot(p[1] - x, p[3] - z)); return m; };

  // Arc de Triomphe: centre of the tight left-hand sweep before the finish straight (Place de l'Étoile).
  let cx = 0, cz = 0, n = 0;
  for (const p of pts) if (p[0] > L * 0.894 && p[0] < L * 0.947) { cx += p[1]; cz += p[3]; n++; }
  cx /= n; cz /= n;
  let arc = { x: cx, z: cz, r: minDist(cx, cz) };
  for (let x = cx - 80; x <= cx + 80; x += 4) for (let z = cz - 80; z <= cz + 80; z += 4) {
    const r = minDist(x, z); if (r > arc.r && Math.hypot(x - cx, z - cz) < 90 && r < 140) arc = { x, z, r };
  }
  let ys = 0, yn = 0; for (const p of pts) if (Math.hypot(p[1] - arc.x, p[3] - arc.z) < arc.r + 30) { ys += p[2]; yn++; }
  arc.plinth = Math.max(0, (yn ? ys / yn : 0) - 1.5);
  // Seine: enters from the east, passes the Champ de Mars, leaves under the elevated back straight.
  const river = [[2400, -520], [1500, -430], [1000, -395], [700, -410], [520, -440], [330, -500], [200, -585], [140, -720], [110, -1000], [60, -1500], [-60, -2400]];
  const riverHalf = 42;
  // bridge crossings (where the circuit passes over the river)
  const crossings = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let j = 0; j < river.length - 1; j++) {
      const [x1, z1] = [a[1], a[3]], [x2, z2] = [b[1], b[3]], [x3, z3] = river[j], [x4, z4] = river[j + 1];
      const den = (x1 - x2) * (z3 - z4) - (z1 - z2) * (x3 - x4); if (Math.abs(den) < 1e-9) continue;
      const t = ((x1 - x3) * (z3 - z4) - (z1 - z3) * (x3 - x4)) / den, u = -((x1 - x2) * (z1 - z3) - (z1 - z2) * (x1 - x3)) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        const dir = [x4 - x3, z4 - z3], dl = Math.hypot(...dir), hd = T.headingAt(a[0]);
        const sinA = Math.abs(Math.sin(hd) * dir[1] / dl - Math.cos(hd) * dir[0] / dl);
        crossings.push({ s: a[0] + 5 * t, y: a[2], half: riverHalf / Math.max(0.35, sinA) });
      }
    }
  }
  // Eiffel Tower: point inside the loop seen head-on from the most racing-line
  // samples (found offline by scanning the circuit: start straight + the 3500-3600 m straight).
  const eiffel = { x: -75, z: -225 };
  // vista corridors: keep a clear line of sight from racing-line samples that look straight at a landmark
  const views = [];
  const addViews = (Lm, dmin, dmax) => {
    for (let i = 0; i < pts.length; i += 2) {
      const p = pts[i]; if (p[2] > 3) continue;
      const dx = Lm.x - p[1], dz = Lm.z - p[3], dist = Math.hypot(dx, dz);
      if (dist < dmin || dist > dmax) continue;
      let a = Math.atan2(dx, dz) - T.headingAt(p[0]); a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < 0.35) views.push([p[1], p[3], Lm.x, Lm.z, dist]);
    }
  };
  addViews(eiffel, 220, 650); addViews(arc, 140, 420);
  const inVista = (x, z) => {
    for (const [px, pz, lx, lz, len] of views) {
      const ux = (lx - px) / len, uz = (lz - pz) / len, t = (x - px) * ux + (z - pz) * uz;
      if (t < 30 || t > len) continue;
      if (Math.abs((x - px) * uz - (z - pz) * ux) < 6 + 0.06 * t) return true;
    }
    return false;
  };
  cached = {
    track: T, pts, minDist, arc, eiffel, river, riverHalf, crossings, views, inVista,
    riverDist: (x, z) => distToPolyline(x, z, river),
    // free for buildings / street furniture?
    free(x, z, r) {
      if (distToPolyline(x, z, river) < riverHalf + 10 + r) return false;
      if (Math.hypot(x - arc.x, z - arc.z) < arc.r + 2) return false;   // Place de l'Étoile stays open
      if (Math.hypot(x - eiffel.x, z - eiffel.z) < 140 + r) return false;
      if (inVista(x, z)) return false;
      return true;
    },
  };
  return cached;
}
