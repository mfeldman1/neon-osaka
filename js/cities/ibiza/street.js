// Continuous Ibiza street frontage: districts, sidewalks, buildings, shopfronts, furniture, parked vehicles.
import { mulberry } from './kit.js';
import { boardIndex, boardUV } from './textures.js';

export const DISTRICTS = [
  { id: 'vara', name: 'Passeig de Vara de Rey', from: -300, to: 240, F: 20, floors: [3, 5], W: [9, 15], D: [11, 16],
    upper: ['w_ochre_lit', 'w_ochre_dark', 'w_green_lit', 'w_green_dark', 'w_bal_lit'], ground: ['g_cafe', 'g_shop', 'g_boutique', 'g_rest', 'g_bar', 'g_lobby', 'g_cafe'],
    tints: [[1, 0.96, 0.88], [1, 0.92, 0.8], [1, 0.98, 0.94], [0.97, 0.9, 0.78], [1, 0.95, 0.86]], tree: 'palm', cornice: true, balcony: 0.7, kiosk: true,
    boards: ['CAFETERIA', 'HOTEL MONTESOL', 'ÒPTICA', 'JOIERIA', 'FARMÀCIA', 'ESTRELLA DAMM', 'DESIGUAL', 'ADLIB', 'LLIBRERIA', 'GELATERIA', 'TAPAS', 'IMMOBILIÀRIA', 'MAHOU', 'SAN MIGUEL', 'Pg. Vara de Rey'] },
  { id: 'marina', name: 'Marina Botafoch · Passeig Marítim', from: 240, to: 1000, F: 20, floors: [2, 4], W: [11, 18], D: [12, 16],
    upper: ['m_glass_lit', 'm_glass_dark', 'w_bal_lit', 'm_glass_lit', 'h_hotel_lit'], ground: ['g_boutique', 'g_rest', 'g_bar', 'g_shop', 'g_lobby', 'g_cafe'],
    tints: [[1, 1, 0.98], [0.97, 0.96, 0.93], [1, 0.97, 0.92]], tree: 'palm', cornice: true, balcony: 0.5,
    boards: ['MARINA BOTAFOCH', 'BALEÀRIA', 'DESIGUAL', 'ADLIB', 'COCTELERIA', 'RESTAURANT', 'IMMOBILIÀRIA', 'JOIERIA', "GALERIA D'ART", 'Pg. Marítim', 'SAN MIGUEL', 'ESTRELLA DAMM'] },
  { id: 'dalt', name: 'Dalt Vila · Portal de ses Taules', from: 1000, to: 1450, F: 17.5, floors: [2, 4], W: [6, 10], D: [9, 13],
    upper: ['w_shut_lit', 'w_shut_closed', 'w_tiny', 'w_arch_lit', 'w_shut_dark'], ground: ['g_door', 'g_arch', 'g_rest', 'g_market', 'g_bar', 'g_door'],
    tints: [[1, 1, 0.97], [0.98, 0.97, 0.94], [0.99, 0.95, 0.88]], tree: null, lanterns: true, bougain: 0.45, string: true, bollards: true,
    boards: ['CAN PEPE', 'ARTESANIA', "GALERIA D'ART", 'C/ Major', 'BODEGA', 'RESTAURANT', 'SOUVENIRS', 'HIERBAS IBICENCAS'] },
  { id: 'penya', name: 'Sa Penya · whitewashed hill town', from: 1450, to: 2060, F: 17.5, floors: [2, 3], W: [6, 10], D: [9, 12],
    upper: ['w_shut_lit', 'w_shut_dark', 'w_shut_closed', 'w_tiny', 'w_tiny_dark', 'w_arch_lit'], ground: ['g_door', 'g_cafe', 'g_market', 'g_shop', 'g_door', 'g_bar', 'g_arch'],
    tints: [[1, 1, 0.98], [0.99, 0.98, 0.95], [1, 0.97, 0.93]], tree: null, lanterns: true, bougain: 0.7, string: true, roofTerrace: 0.4, bollards: true, hillBack: true,
    boards: ['C/ de la Verge', 'BAR ANITA', 'HOSTAL', 'ARTESANIA', 'SOUVENIRS', 'CAN PEPE', 'PEIX FRESC', 'HIERBAS IBICENCAS', 'COCTELERIA', 'FORN'] },
  { id: 'village', name: 'Santa Gertrudis · pine hills', from: 2060, to: 2760, F: 18.5, floors: [1, 2], W: [7, 12], D: [9, 13],
    upper: ['w_tiny', 'w_shut_closed', 'w_shut_lit', 'w_tiny_dark', 'w_tiny'], ground: ['g_door', 'g_cafe', 'g_shop', 'g_market', 'g_rest', 'g_shutter', 'g_door'],
    tints: [[1, 0.99, 0.95], [0.97, 0.93, 0.86], [0.95, 0.9, 0.82]], tree: 'pine', stoneBase: true, jeeps: true, string: 0.6, bougain: 0.4, hills: true,
    boards: ["Pl. de l'Església", 'BAR ANITA', 'MERCAT HIPPY', 'RENT A JEEP', 'FORN', 'ESTANC', 'SUPERMERCAT', 'BODEGA', 'HIERBAS IBICENCAS', 'ARTESANIA', 'LLOGUER MOTOS'] },
  { id: 'santantoni', name: 'Sant Antoni · Sunset Strip', from: 2760, to: 3500, F: 20, floors: [3, 6], W: [10, 16], D: [12, 16],
    upper: ['h_hotel_lit', 'h_hotel_dark', 'm_glass_lit', 'w_bal_lit', 'h_hotel_lit'], ground: ['g_bar', 'g_cafe', 'g_rest', 'g_shop', 'g_super', 'g_bar'],
    tints: [[1, 0.99, 0.96], [1, 0.95, 0.88], [0.96, 0.95, 0.93]], tree: 'palm', string: true, balcony: 0.6,
    boards: ['CAFÉ MAMBO', 'SAVANNAH', 'CHIRINGUITO', 'SAN MIGUEL', 'ESTRELLA DAMM', 'LLOGUER MOTOS', 'SOUVENIRS', 'APARTAMENTS', 'PIZZERIA', 'Av. Dr. Fleming', 'MAHOU', 'COCTELERIA'] },
  { id: 'clubs', name: 'San Rafael · club strip', from: 3500, to: 4060, F: 23, floors: [2, 4], W: [12, 20], D: [13, 18],
    upper: ['m_glass_lit', 'h_hotel_lit', 'w_tiny', 'm_glass_dark', 'w_tiny_dark'], ground: ['g_shop', 'g_bar', 'g_super', 'g_rest', 'g_shutter', 'g_lobby'],
    tints: [[1, 1, 0.98], [0.96, 0.95, 0.92], [0.98, 0.94, 0.87]], tree: 'palm', cars: true, balcony: 0.3,
    boards: ['RENT A JEEP', 'LLOGUER MOTOS', 'SUPERMERCAT', 'ESTANC', 'TAXI', 'BODEGA', 'PIZZERIA', 'MAHOU', 'SAN MIGUEL'] },
  { id: 'bossa', name: "Platja d'en Bossa", from: 4060, to: 4640, F: 21, floors: [4, 7], W: [12, 18], D: [12, 16],
    upper: ['h_hotel_lit', 'h_hotel_dark', 'm_glass_lit', 'h_hotel_lit'], ground: ['g_bar', 'g_shop', 'g_rest', 'g_lobby', 'g_super', 'g_cafe'],
    tints: [[1, 1, 0.98], [0.97, 0.97, 0.95], [1, 0.96, 0.9]], tree: 'palm', cars: true, balcony: 0.8, string: 0.4,
    boards: ["Platja d'en Bossa", 'APARTAMENTS', 'SOUVENIRS', 'LLOGUER MOTOS', 'CHIRINGUITO', 'ESTRELLA DAMM', 'SUPERMERCAT', 'COCTELERIA', 'DESIGUAL', 'TAXI'] },
  { id: 'vara', from: 4640, to: 99999 },
];
// spans where a landmark replaces ordinary frontage: [from, to, side, kind, F]
export const RESERVED = [
  [262, 985, -1, 'quay', 24], [2900, 3480, 1, 'terraces', 21],
  [3580, 3700, 1, 'amnesia', 25], [3820, 3925, -1, 'pacha', 25], [4110, 4220, 1, 'hi', 24], [4250, 4420, -1, 'ushuaia', 26],
];

export const EXCLUDE = []; // {x, z, r} circles kept free of ordinary buildings (hills, landmarks)
const excluded = (x, z, pad = 0) => EXCLUDE.some(c => (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + pad) ** 2);

export function districtAt(s, L) {
  s = ((s % L) + L) % L; if (s > L - 300) s -= L;
  let d = DISTRICTS.find(x => s >= x.from && s < x.to) || DISTRICTS[0];
  if (!d.name) d = DISTRICTS[0];
  return d;
}
export function reservedAt(s, side) { return RESERVED.find(r => r[2] === side && s >= r[0] && s < r[1]); }

export function makeTemplates(THREE) {
  const t = {};
  t.box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  t.cyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, 0.5, 0);
  t.cyl8 = new THREE.CylinderGeometry(1, 1, 1, 7, 1).translate(0, 0.5, 0);
  t.taper = new THREE.CylinderGeometry(0.6, 1, 1, 6, 1).translate(0, 0.5, 0);
  t.cone = new THREE.ConeGeometry(1, 1, 8, 1).translate(0, 0.5, 0);
  t.ico = new THREE.IcosahedronGeometry(1, 0);
  t.ico1 = new THREE.IcosahedronGeometry(1, 1);
  t.oct = new THREE.OctahedronGeometry(1, 0);
  t.sph = new THREE.SphereGeometry(1, 5, 3);
  t.frond = new THREE.BoxGeometry(0.75, 0.05, 3.6).translate(0, 0, 1.8);
  t.wheel = new THREE.CylinderGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2);
  t.parasol = new THREE.ConeGeometry(1, 0.35, 8, 1, true);
  t.prism3 = new THREE.CylinderGeometry(1, 1, 1, 3, 1).translate(0, 0.5, 0);
  t.pyr = new THREE.ConeGeometry(1, 1, 4, 1).translate(0, 0.5, 0);
  return t;
}

const C = {
  iron: [0.08, 0.08, 0.085], wood: [0.36, 0.24, 0.15], leaf: [0.16, 0.26, 0.12], frond: [0.2, 0.3, 0.13], pine: [0.1, 0.19, 0.1], olive: [0.27, 0.32, 0.22],
  trunk: [0.32, 0.25, 0.18], palm: [0.42, 0.34, 0.25], bougain: [[0.78, 0.12, 0.42], [0.86, 0.2, 0.55], [0.66, 0.1, 0.38]], white: [0.92, 0.92, 0.9],
  awn: [[0.9, 0.88, 0.8], [0.12, 0.2, 0.36], [0.62, 0.26, 0.18], [0.2, 0.36, 0.26], [0.85, 0.84, 0.82], [0.5, 0.15, 0.15], [0.16, 0.38, 0.55]],
  car: [[0.85, 0.85, 0.84], [0.55, 0.57, 0.6], [0.12, 0.13, 0.15], [0.6, 0.12, 0.1], [0.14, 0.26, 0.48], [0.82, 0.8, 0.72], [0.3, 0.33, 0.3]],
  jeep: [[0.86, 0.85, 0.8], [0.25, 0.32, 0.22], [0.72, 0.62, 0.42], [0.1, 0.22, 0.38], [0.7, 0.2, 0.12]],
  scoot: [[0.9, 0.9, 0.88], [0.15, 0.15, 0.16], [0.62, 0.16, 0.12], [0.3, 0.55, 0.62], [0.75, 0.7, 0.55], [0.2, 0.3, 0.5]],
  cloth: [[0.85, 0.83, 0.78], [0.12, 0.12, 0.14], [0.6, 0.18, 0.2], [0.2, 0.3, 0.5], [0.78, 0.6, 0.4], [0.9, 0.9, 0.92], [0.35, 0.45, 0.3]],
  bulb: [1.25, 0.95, 0.55], lamp: [1.25, 0.92, 0.55],
};
export { C as COLORS };

export function vehicles(kit, T) {
  const loc = (x, z, yaw, lx, lz) => [x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz];
  function car(x, y, z, yaw, col, taxi = false) {
    kit.geo('gloss', T.box, x, y + 0.3, z, yaw, 1.76, 0.72, 4.15, col);
    const [cx, cz] = loc(x, z, yaw, 0, -0.25); kit.geo('gloss', T.box, cx, y + 1.0, cz, yaw, 1.58, 0.62, 2.2, [0.05, 0.07, 0.09]);
    for (const [lx, lz] of [[-0.82, 1.3], [0.82, 1.3], [-0.82, -1.3], [0.82, -1.3]]) { const [wx, wz] = loc(x, z, yaw, lx, lz); kit.geo('solid', T.wheel, wx, y + 0.32, wz, yaw, 0.22, 0.33, 0.33, [0.04, 0.04, 0.04]); }
    const [rx, rz] = loc(x, z, yaw, 0, -2.08); kit.geo('glow', T.box, rx, y + 0.72, rz, yaw, 1.5, 0.12, 0.04, [0.35, 0.03, 0.02]);
    if (taxi) { kit.geo('glow', T.box, cx, y + 1.62, cz, yaw, 0.7, 0.16, 0.25, [0.2, 1.4, 0.4]); }
  }
  function jeep(x, y, z, yaw, col) {
    kit.geo('gloss', T.box, x, y + 0.45, z, yaw, 1.8, 0.85, 3.9, col);
    const [hx, hz] = loc(x, z, yaw, 0, 1.25); kit.geo('gloss', T.box, hx, y + 1.3, hz, yaw, 1.7, 0.08, 0.6, [0.08, 0.1, 0.12]);
    const [bx, bz] = loc(x, z, yaw, 0, -0.4);
    for (const lx of [-0.8, 0.8]) { const [px, pz] = loc(bx, bz, yaw, lx, 0); kit.geo('solid', T.box, px, y + 1.3, pz, yaw, 0.08, 0.85, 0.08, C.iron); }
    kit.geo('solid', T.box, bx, y + 2.1, bz, yaw, 1.68, 0.08, 0.08, C.iron);
    for (const lz of [0.2, -0.9]) { const [sx, sz] = loc(x, z, yaw, 0, lz); kit.geo('solid', T.box, sx, y + 1.3, sz, yaw, 1.4, 0.55, 0.5, [0.2, 0.16, 0.12]); }
    for (const [lx, lz] of [[-0.86, 1.25], [0.86, 1.25], [-0.86, -1.25], [0.86, -1.25]]) { const [wx, wz] = loc(x, z, yaw, lx, lz); kit.geo('solid', T.wheel, wx, y + 0.4, wz, yaw, 0.3, 0.4, 0.4, [0.04, 0.04, 0.04]); }
    const [sx, sz] = loc(x, z, yaw, 0, -2.05); kit.geo('solid', T.wheel, sx, y + 0.95, sz, yaw + Math.PI / 2, 0.25, 0.38, 0.38, [0.05, 0.05, 0.05]);
  }
  function scooter(x, y, z, yaw, col) {
    for (const lz of [-0.55, 0.6]) { const [wx, wz] = loc(x, z, yaw, 0, lz); kit.geo('solid', T.wheel, wx, y + 0.22, wz, yaw, 0.1, 0.22, 0.22, [0.04, 0.04, 0.04]); }
    kit.geo('gloss', T.box, x, y + 0.3, z, yaw, 0.42, 0.42, 1.3, col);
    const [sx, sz] = loc(x, z, yaw, 0, -0.25); kit.geo('solid', T.box, sx, y + 0.72, sz, yaw, 0.34, 0.14, 0.7, [0.06, 0.05, 0.05]);
    const [fx, fz] = loc(x, z, yaw, 0, 0.55); kit.geo('gloss', T.box, fx, y + 0.35, fz, yaw, 0.4, 0.75, 0.16, col);
    kit.geo('solid', T.box, fx, y + 1.1, fz, yaw, 0.7, 0.05, 0.05, C.iron);
  }
  return { car, jeep, scooter, loc };
}

export function buildStreets(api, kit, T) {
  const { track, HALF_W } = api, L = track.length, rnd = mulberry(9917);
  const R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
  const V = vehicles(kit, T);
  const peds = [], lanes = [], sidePlaces = [];
  const sample = (s, d) => track.sample(s, d);
  const FAt = (s, side) => { const r = reservedAt(((s % L) + L) % L, side); return r ? r[4] : districtAt(s, L).F; };

  // ---------------- sidewalks (both sides, the whole lap)
  const STEP = 4;
  for (let s = 0; s < L; s += STEP) {
    kit.at(s);
    for (const side of [-1, 1]) {
      const s1 = Math.min(s + STEP, L);
      const F0 = FAt(s, side) + 0.6, F1 = F0;
      const a0 = sample(s, side * (HALF_W + 0.9)), a1 = sample(s1, side * (HALF_W + 0.9));
      const b0 = sample(s, side * F0), b1 = sample(s1, side * F1);
      const y0 = a0.y + 0.16, y1 = a1.y + 0.16;
      const P = (p, y) => [p.x, y, p.z];
      const reservedKind = reservedAt(s, side)?.[3];
      const cell = districtAt(s, L).id === 'dalt' || districtAt(s, L).id === 'penya' ? 'cobble' : reservedKind === 'quay' || reservedKind === 'terraces' ? 'deck' : 'pave';
      const U0 = 0, U1 = (F0 - HALF_W - 0.9) / 2.2, V0 = s / 2.2, V1 = s1 / 2.2;
      if (side > 0) kit.quad('facade', P(a0, y0), P(a1, y1), P(b1, y1), P(b0, y0), [0, 1, 0], [U0, V0, U0, V1, U1, V1, U1, V0], [0.95, 0.93, 0.9], kit_cell(cell));
      else kit.quad('facade', P(b0, y0), P(b1, y1), P(a1, y1), P(a0, y0), [0, 1, 0], [U1, V0, U1, V1, U0, V1, U0, V0], [0.95, 0.93, 0.9], kit_cell(cell));
      // curb face
      if (side > 0) kit.quad('solid', P(a1, y1 - 0.3), P(a0, y0 - 0.3), P(a0, y0), P(a1, y1), [-(a0.x - b0.x), 0, -(a0.z - b0.z)].map(v => v / Math.max(1e-3, F0 - HALF_W - 0.9)), [0, 0, 1, 0, 1, 1, 0, 1], [0.55, 0.53, 0.5]);
      // embankment skirt where the street is raised
      if (a0.y > 0.4) {
        const lo = -0.05, ow = Math.max(1e-3, Math.hypot(b0.x - a0.x, b0.z - a0.z)), on = [(b0.x - a0.x) / ow, 0, (b0.z - a0.z) / ow];
        if (side > 0) kit.quad('facade', P(b1, lo), P(b0, lo), P(b0, y0), P(b1, y1), on, [s1 / 3.4, 0, s / 3.4, 0, s / 3.4, y0 / 3.2, s1 / 3.4, y1 / 3.2], [0.85, 0.82, 0.78], kit_cell('stone'));
        else kit.quad('facade', P(b0, lo), P(b1, lo), P(b1, y1), P(b0, y0), on, [s / 3.4, 0, s1 / 3.4, 0, s1 / 3.4, y1 / 3.2, s / 3.4, y0 / 3.2], [0.85, 0.82, 0.78], kit_cell('stone'));
      }
    }
  }
  function kit_cell(name) { return api.__ibzCells[name]; }

  // ---------------- frontage
  const boardSlots = [];
  function building(s0, s1, side, d, opts = {}) {
    const F = opts.F || d.F;
    const P0 = sample(s0, side * F), P1 = sample(s1, side * F);
    let ax = P1.x - P0.x, az = P1.z - P0.z; const W = Math.hypot(ax, az); if (W < 3) return false;
    ax /= W; az /= W;
    const nx = -side * -az, nz = -side * ax; // toward the road
    const yaw = Math.atan2(-nz, nx);
    const mx = (P0.x + P1.x) / 2, mz = (P0.z + P1.z) / 2;
    let D = opts.D || R(d.D[0], d.D[1]);
    const ok = (dd) => {
      const pts = [[0.3, -W / 2 + 0.3], [0.3, W / 2 - 0.3], [dd, -W / 2], [dd, W / 2], [dd / 2, 0]];
      return pts.every(([back, al]) => { const x = mx - nx * back + ax * al, z = mz - nz * back + az * al; return kit.trackDist(x, z) > HALF_W + 3.2 && !excluded(x, z); });
    };
    if (!ok(D)) { D = 5; if (!ok(D)) return false; }
    const sm = (s0 + s1) / 2; kit.at(sm);
    const roadY = Math.min(P0.y, P1.y), fl = roadY + 0.16;
    const tint = opts.tint || pick(d.tints);
    const cx = mx - nx * D / 2, cz = mz - nz * D / 2;
    const floors = opts.floors ?? Math.round(R(d.floors[0], d.floors[1] + 0.49));
    const gCell = opts.ground || pick(d.ground);
    // substructure below street level
    if (fl > 0.6) kit.box('facade', cx, 0, cz, yaw, D, fl, W, tint.map(v => v * 0.85), { px: d.stoneBase || d.id === 'dalt' ? 'stone' : 'w_plain', pz: 'w_tiny_dark', nz: 'w_tiny_dark', nx: 'w_plain' });
    const GH = 4;
    const rec = 0.35;
    kit.box('lodfacade', cx - nx * rec / 2, fl, cz - nz * rec / 2, yaw, D - rec, GH, W, tint, { px: gCell, pz: 'w_plain', nz: 'w_plain', nx: 'w_plain', py: floors ? false : 'roof' }, [4, 4]);
    let top = fl + GH;
    let upper, upper2, upperSplit = floors;
    if (floors) {
      const up = opts.upper || pick(d.upper), up2 = pick(d.upper);
      const split = floors > 1 && rnd() < 0.6 ? Math.max(1, Math.floor(R(1, floors))) : floors;
      upper = up; upper2 = up2; upperSplit = split;
      kit.box('lodfacade', cx, top, cz, yaw, D, split * 3.2, W, tint, { px: up, pz: rnd() < 0.5 ? 'w_tiny' : 'w_plain', nz: rnd() < 0.5 ? 'w_tiny_dark' : 'w_plain', nx: 'w_tiny_dark', py: split === floors ? 'roof' : false });
      if (split < floors) kit.box('lodfacade', cx, top + split * 3.2, cz, yaw, D, (floors - split) * 3.2, W, tint, { px: up2, pz: 'w_plain', nz: 'w_tiny', nx: 'w_plain', py: 'roof' });
      top += floors * 3.2;
    }
    api.addBuilding({ x: cx, z: cz, w: W, d: D, h: top, rot: yaw });
    const fx = (off) => mx + nx * off, fz = (off) => mz + nz * off;
    const tc = tint.map(v => v * 0.92);
    // roof edge: cornice or parapet
    if (d.cornice) kit.box('lodsolid', fx(0.15), top - 0.45, fz(0.15), yaw, 0.6, 0.45, W + 0.3, tc);
    else kit.box('lodfacade', cx, top, cz, yaw, D, 0.7, W, tint, { px: 'w_plain', pz: 'w_plain', nz: 'w_plain', nx: 'w_plain' }, [3.4, 0.7]);
    // ground-floor business
    const shop = /cafe|rest|bar|shop|boutique|market|super|lobby/.test(gCell);
    if (shop) {
      const warm = gCell === 'g_super' ? [0.5, 0.55, 0.6] : gCell === 'g_bar' ? [0.6, 0.32, 0.16] : [0.6, 0.42, 0.24];
      kit.at(sm).flat('pool', fx(2.4), fl + 0.03, fz(2.4), yaw, 4.2, W * 0.95, warm);
      // sign board above the shopfront
      const names = d.boards; const bi = boardIndex(opts.board || pick(names));
      if (bi >= 0) { const bw = Math.min(W * 0.62, 3.6); kit.panel('signs', fx(0.06), fl + GH - 0.42, fz(0.06), nx, nz, bw, bw / 4, boardUV(bi), [0.92, 0.9, 0.86]); }
      if (rnd() < 0.55 && /cafe|rest|bar|boutique|shop/.test(gCell)) {
        const ac = pick(C.awn);
        kit.geo('solid', T.box, fx(0.9), fl + 3.05, fz(0.9), yaw + Math.PI / 2, W * 0.9, 0.06, 1.9, ac, 0.32);
      }
      if (/cafe|rest|bar/.test(gCell) && W > 6) terrace(fx(2.9), fz(2.9), fl, yaw, W, nx, nz, d);
      if (rnd() < 0.35) { // blade sign
        const bj = boardIndex(pick(names)); const ox = mx - ax * (W / 2 - 0.4) + nx * 0.8, oz = mz - az * (W / 2 - 0.4) + nz * 0.8;
        if (bj >= 0) { kit.panel('signs', ox, fl + 3.1, oz, ax, az, 1.6, 0.4, boardUV(bj), [0.9, 0.88, 0.84]); kit.panel('signs', ox, fl + 3.1, oz, -ax, -az, 1.6, 0.4, boardUV(bj), [0.9, 0.88, 0.84]); }
      }
    }
    // balconies
    if (d.balcony && floors > 1 && rnd() < d.balcony) {
      const rail = d.id === 'marina' || d.id === 'bossa' ? [0.5, 0.6, 0.65] : C.iron;
      for (let k = 1; k < floors; k++) {
        const y = fl + GH + k * 3.2 - 3.2 + 0.02;
        kit.box('lodsolid', fx(0.45), y, fz(0.45), yaw, 0.9, 0.16, W * 0.82, tc);
        kit.box('lodsolid', fx(0.88), y + 0.16, fz(0.88), yaw, 0.05, 1.0, W * 0.82, rail);
      }
    }
    api.__ibzDetailHouse({ s: sm, mx, mz, nx, nz, W, D, fl, GH, floors, tint, d, gCell, shop, top, upper, upper2, upperSplit, seed: Math.round(s0 * 1000) ^ Math.imul(side, 73471) });
    // wall lanterns
    if (d.lanterns) {
      const lx = mx + ax * (W / 2 - 0.8) + nx * 0.25, lz = mz + az * (W / 2 - 0.8) + nz * 0.25;
      kit.geo('solid', T.box, lx - nx * 0.15, fl + 3.25, lz - nz * 0.15, yaw, 0.4, 0.05, 0.05, C.iron);
      kit.geo('glow', T.box, lx, fl + 2.95, lz, yaw, 0.18, 0.3, 0.18, [1.2, 0.85, 0.5]);
      kit.panel('pool', lx + nx * 0.05, fl + 2.8, lz + nz * 0.05, nx, nz, 2.4, 2.4, [0.1, 0.1, 0.9, 0.9], [0.22, 0.15, 0.08]);
    }
    // bougainvillea climbing the corner / over the door
    if (d.bougain && rnd() < d.bougain) {
      const side2 = rnd() < 0.5 ? -1 : 1, bx = mx + ax * side2 * (W / 2 - 1.2) + nx * 0.3, bz = mz + az * side2 * (W / 2 - 1.2) + nz * 0.3;
      const hh = Math.min(top - fl - 0.5, 6.5);
      const nb = 6 + Math.floor(rnd() * 5);
      for (let k = 0; k < nb; k++) kit.geo('solid', T.ico, bx + ax * R(-1.2, 1.2), fl + 1.4 + k * hh / nb + R(0, 0.6), bz + az * R(-1.2, 1.2), rnd() * 6, 0.22, R(0.3, 0.5), R(0.35, 0.6), k % 3 === 2 ? C.leaf : pick(C.bougain));
      for (let k = 0; k < 4; k++) kit.geo('solid', T.ico, bx + nx * 0.1 + ax * (k - 1.5) * 0.6, fl + 3.9 + R(-0.2, 0.2), bz + nz * 0.1 + az * (k - 1.5) * 0.6, rnd() * 6, 0.25, R(0.3, 0.45), 0.4, pick(C.bougain));
      kit.geo('solid', T.cyl, bx, fl, bz, 0, 0.08, 2.0, 0.08, C.trunk);
    }
    // roof terrace with parasol and string lights
    if (d.roofTerrace && rnd() < d.roofTerrace) {
      const px = cx + nx * D * 0.15, pz = cz + nz * D * 0.15;
      kit.geo('solid', T.cyl, px, top, pz, 0, 0.04, 2.2, 0.04, C.white);
      kit.geo('solid', T.parasol, px, top + 2.2, pz, 0, 1.4, 1, 1.4, pick([[0.9, 0.88, 0.8], [0.85, 0.75, 0.55]]));
      for (let k = 0; k < 8; k++) kit.geo('glow', T.oct, fx(-0.4), top + 1.6 - Math.sin(k / 7 * Math.PI) * 0.25, fz(-0.4), 0, 0.07, 0.07, 0.07, C.bulb), mx + 0;
    } else if (rnd() < 0.35) {
      const px = cx - nx * D * 0.2 + ax * R(-W / 4, W / 4), pz = cz - nz * D * 0.2 + az * R(-W / 4, W / 4);
      if (rnd() < 0.5) kit.geo('solid', T.cyl8, px, top + 0.7, pz, 0, 0.6, 1.1, 0.6, [0.75, 0.75, 0.72]);
      else kit.geo('solid', T.box, px, top + 0.7, pz, yaw, 0.8, 0.6, 1.0, [0.6, 0.62, 0.62]);
    }
    // back row: taller / uphill houses give a skyline instead of void
    const back = D + 1.5, D2 = R(9, 14), H2 = (d.hillBack ? R(6, 16) : R(-2, 6)) + top - fl;
    const bcx = mx - nx * (back + D2 / 2), bcz = mz - nz * (back + D2 / 2);
    if (H2 > 3 && !excluded(bcx, bcz, D2 / 2 + 2) && kit.trackDist(bcx, bcz) > HALF_W + 10 + D2 / 2 && kit.trackDist(bcx - nx * D2 / 2, bcz - nz * D2 / 2) > HALF_W + 8) {
      kit.box('facade', bcx, 0, bcz, yaw, D2, fl + H2, W * R(0.8, 1.1), pick(d.tints), { px: pick(d.upper), pz: 'w_tiny_dark', nz: 'w_tiny', py: 'roof' });
    }
    // sidewalk furniture slot
    sidePlaces.push({ s: sm, side, W, d, shop, fl });
    return true;
  }

  function terrace(x, z, fl, yaw, W, nx, nz, d) {
    const n = Math.max(1, Math.floor(W / 3.2)), ax = -nz * 1, az = nx * 1;
    for (let k = 0; k < n; k++) {
      const al = (k - (n - 1) / 2) * 3.0, tx = x + ax * al, tz = z + az * al;
      kit.geo('solid', T.cyl8, tx, fl, tz, 0, 0.05, 0.74, 0.05, C.iron);
      kit.geo('solid', T.cyl8, tx, fl + 0.74, tz, 0, 0.42, 0.04, 0.42, [0.86, 0.84, 0.8]);
      kit.geo('glow', T.cyl8, tx, fl + 0.78, tz, 0, 0.04, 0.08, 0.04, [1.6, 0.9, 0.4]);
      for (const sgn of [-1, 1]) {
        kit.geo('solid', T.box, tx + ax * sgn * 0.7, fl, tz + az * sgn * 0.7, yaw, 0.42, 0.46, 0.42, C.wood);
        if (rnd() < 0.55) seated(tx + ax * sgn * 0.72, tz + az * sgn * 0.72, fl, yaw);
      }
      if (k % 2 === 0 && d.id !== 'dalt') { kit.geo('solid', T.cyl, tx, fl, tz, 0, 0.03, 2.3, 0.03, C.white); kit.geo('solid', T.parasol, tx, fl + 2.3, tz, 0, 1.5, 1, 1.5, pick([[0.88, 0.86, 0.78], [0.72, 0.62, 0.45], [0.2, 0.25, 0.32]])); }
    }
  }
  function seated(x, z, fl, yaw) {
    const c = pick(C.cloth);
    kit.geo('solid', T.box, x, fl + 0.46, z, yaw, 0.38, 0.62, 0.26, c);
    kit.geo('solid', T.sph, x, fl + 1.24, z, yaw, 0.12, 0.14, 0.12, [0.55, 0.4, 0.3]);
  }
  function filler(s0, s1, side, d) { // dry-stone or plaster garden wall with trees behind
    const F = d.F, P0 = sample(s0, side * F), P1 = sample(s1, side * F);
    let ax = P1.x - P0.x, az = P1.z - P0.z; const W = Math.hypot(ax, az); if (W < 1) return; ax /= W; az /= W;
    const nx = side * az, nz = -side * ax, yaw = Math.atan2(-nz, nx), fl = Math.min(P0.y, P1.y) + 0.16;
    const mx = (P0.x + P1.x) / 2, mz = (P0.z + P1.z) / 2;
    if (kit.trackDist(mx, mz) < HALF_W + 2.5 || excluded(mx, mz)) return;
    kit.at((s0 + s1) / 2).box('facade', mx - nx * 0.3, 0, mz - nz * 0.3, yaw, 0.6, fl + 1.6, W, [0.9, 0.86, 0.8], { px: 'rubble', pz: 'rubble', nz: 'rubble', py: 'rubble' }, [2, 1.6], null, false);
  }

  for (const side of [-1, 1]) {
    let s = 0;
    while (s < L - 2) {
      const res = reservedAt(s, side);
      if (res) { s = res[1]; continue; }
      const d = districtAt(s, L);
      const nextRes = RESERVED.filter(r => r[2] === side && r[0] > s).map(r => r[0]).concat([L]).reduce((a, b) => Math.min(a, b));
      if (rnd() < 0.1 && s > 30) { // side street
        const gw = R(7, 9); const s1 = Math.min(s + gw, nextRes);
        alley(s, s1, side, d); s = s1; continue;
      }
      const W = R(d.W[0], d.W[1]);
      let s1 = s, chord = 0; const F = d.F, P0 = sample(s, side * F);
      while (chord < W && s1 < nextRes) { s1 += 0.5; const p = sample(s1, side * F); chord = Math.hypot(p.x - P0.x, p.z - P0.z); }
      if (s1 - s < 2) { s = s1 + 0.5; continue; }
      if (!building(s, s1, side, d)) filler(s, s1, side, d);
      s = s1;
    }
  }

  function alley(s0, s1, side, d) {
    const F = d.F, P0 = sample(s0, side * F), P1 = sample(s1, side * F);
    let ax = P1.x - P0.x, az = P1.z - P0.z; const W = Math.hypot(ax, az); if (W < 2) return; ax /= W; az /= W;
    const nx = side * az, nz = -side * ax, yaw = Math.atan2(-nz, nx), fl = Math.min(P0.y, P1.y) + 0.16;
    const mx = (P0.x + P1.x) / 2, mz = (P0.z + P1.z) / 2, depth = 34;
    if (kit.trackDist(mx - nx * depth, mz - nz * depth) < HALF_W + depth - 4 || excluded(mx - nx * (depth + 8), mz - nz * (depth + 8), 6)) return filler(s0, s1, side, d);
    kit.at((s0 + s1) / 2);
    const cell = d.id === 'dalt' || d.id === 'penya' || d.id === 'village' ? 'cobble' : 'lane';
    kit.box('facade', mx - nx * depth / 2, 0, mz - nz * depth / 2, yaw, depth, fl, W + 0.2, [0.9, 0.9, 0.9], { py: cell, pz: 'stone', nz: 'stone' }, [3, 3], null, false);
    // closing building down the lane
    const ex = mx - nx * (depth + 5), ez = mz - nz * (depth + 5), h = R(7, 13);
    kit.box('facade', ex, 0, ez, yaw, 10, fl + h, W + 10, pick(d.tints), { px: pick(d.upper), py: 'roof' });
    kit.box('facade', ex + nx * 5, fl, ez + nz * 5, yaw, 0.4, 4, W + 10, pick(d.tints), { px: pick(d.ground) }, [4, 4]);
    // string lights across the lane, lamp glow
    for (let k = 1; k <= 3; k++) {
      const off = -k * depth / 4;
      for (let b = 0; b <= 5; b++) { const al = (b / 5 - 0.5) * W, sag = Math.sin(b / 5 * Math.PI) * 0.5; kit.geo('glow', T.oct, mx + nx * off + ax * al, fl + 5.2 - sag, mz + nz * off + az * al, 0, 0.08, 0.08, 0.08, C.bulb); }
    }
    kit.flat('pool', mx - nx * depth / 2, fl + 0.04, mz - nz * depth / 2, yaw, depth, W, [0.4, 0.28, 0.16]);
    if (rnd() < 0.6) V.scooter(mx - nx * 6 + ax * (W / 2 - 1), fl, mz - nz * 6 + az * (W / 2 - 1), yaw + 0.3, pick(C.scoot));
    lanes.push({ x0: mx - nx * (depth - 2), z0: mz - nz * (depth - 2), x1: mx - nx * 3, z1: mz - nz * 3, y: fl, yaw: Math.atan2(nx, nz), ax, az, W, kind: d.id === 'village' || d.id === 'clubs' ? 'jeep' : 'scooter' });
  }

  // ---------------- sidewalk furniture, trees, parked vehicles, pedestrians
  for (const p of sidePlaces) {
    const { s, side, W, d, fl } = p; kit.at(s);
    const h = track.headingAt(s), fx0 = Math.sin(h), fz0 = Math.cos(h);
    const dd = HALF_W + 2.7;
    const q = sample(s, side * dd);
    if (d.tree === 'palm' && rnd() < 0.85) palm(q.x, fl, q.z);
    else if (d.tree === 'pine' && rnd() < 0.45) pine(q.x, fl, q.z, R(0.8, 1.2));
    else if (d.tree === 'pine' && rnd() < 0.4) olive(q.x, fl, q.z);
    if (d.bollards) for (let k = -1; k <= 1; k++) { const b = sample(s + k * 2.5, side * (HALF_W + 1.4)); kit.geo('solid', T.cyl, b.x, b.y + 0.16, b.z, 0, 0.12, 0.8, 0.12, [0.2, 0.2, 0.2]); }
    const r = rnd();
    if (r < 0.18) { // scooter row
      const n = 2 + Math.floor(rnd() * 5);
      for (let k = 0; k < n; k++) { const b = sample(s - W / 3 + k * 0.9, side * (HALF_W + 2.2)); V.scooter(b.x, b.y + 0.16, b.z, h + side * 1.25, pick(C.scoot)); }
    } else if (r < 0.32 && (d.cars || d.jeeps)) {
      const b = sample(s, side * (HALF_W + 2.6));
      if (d.jeeps || rnd() < 0.3) V.jeep(b.x, b.y + 0.16, b.z, h + (rnd() < 0.5 ? 0 : Math.PI), pick(C.jeep));
      else V.car(b.x, b.y + 0.16, b.z, h, pick(C.car), rnd() < 0.3);
    } else if (r < 0.42) { // bench + bin
      const b = sample(s, side * (HALF_W + 3.2)); const yaw = h + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      kit.geo('solid', T.box, b.x, b.y + 0.55, b.z, h, 0.5, 0.08, 1.8, C.wood); kit.geo('solid', T.box, b.x, b.y + 0.16, b.z, h, 0.4, 0.4, 1.6, C.iron);
      const c = sample(s + 2.4, side * (HALF_W + 3.2)); kit.geo('solid', T.cyl8, c.x, c.y + 0.16, c.z, 0, 0.3, 0.9, 0.3, [0.2, 0.32, 0.25]);
      void yaw;
    } else if (r < 0.5) { // MUPI ad panel facing oncoming traffic
      const b = sample(s, side * (HALF_W + 3.0)); const yaw = h;
      kit.geo('solid', T.box, b.x, b.y + 0.16, b.z, yaw, 1.4, 2.4, 0.25, [0.16, 0.17, 0.18]);
      const nx = -fx0, nz = -fz0, rx = nz, rz = -nx;
      api.adSigns.quad(new kit.THREE.Vector3(b.x - fx0 * 0.14, b.y + 1.45, b.z - fz0 * 0.14), new kit.THREE.Vector3(rx, 0, rz), new kit.THREE.Vector3(0, 1, 0), 1.2, 1.8, api.adUV('tall', api.adCell('tall', Math.floor(rnd() * 12))));
    } else if (r < 0.55 && d.kiosk) {
      const b = sample(s, side * (HALF_W + 3.6)); kit.geo('solid', T.box, b.x, b.y + 0.16, b.z, h, 2.2, 2.6, 2.8, [0.2, 0.3, 0.25]);
      kit.geo('glow', T.box, b.x, b.y + 1.3, b.z, h, 2.25, 0.8, 2.6, [0.9, 0.7, 0.45]);
    }
    // pedestrians
    const np = rnd() < 0.7 ? 1 + Math.floor(rnd() * (d.id === 'santantoni' || d.id === 'vara' || d.id === 'marina' ? 4 : 2)) : 0;
    for (let k = 0; k < np; k++) peds.push({ s: s + R(-W / 2, W / 2), d: side * R(HALF_W + 3.4, d.F - 1.0), v: R(0.9, 1.5) * (rnd() < 0.5 ? -1 : 1), c: pick(C.cloth), h: R(1.6, 1.9) });
  }

  // string lights across the main street
  for (let s = 0; s < L; s += 17) {
    const d = districtAt(s, L); const sr = d.string === true ? 1 : d.string || 0;
    if (!sr || rnd() > sr) continue;
    if (excluded(sample(s, 30).x, sample(s, 30).z)) continue;
    kit.at(s);
    const Fl = FAt(s, -1), Fr = FAt(s, 1), y = sample(s).y + 6.4, n = 16;
    for (let b = 0; b <= n; b++) {
      const t = b / n, dd = -Fl + t * (Fl + Fr), p = sample(s, dd), sag = Math.sin(t * Math.PI) * 1.0;
      kit.geo('glow', T.oct, p.x, y - sag, p.z, 0, 0.09, 0.11, 0.09, b % 3 ? C.bulb : [1.25, 0.7, 0.45]);
    }
  }

  // pine trees and dry-stone walls on the hillsides behind the village + hill towns
  return { peds, lanes, palm, pine, olive, V, seated, terrace };

  function palm(x, y, z, hgt = R(7, 10)) {
    const lean = R(-0.12, 0.12), yaw = rnd() * 6.28;
    kit.geo('solid', T.taper, x, y, z, yaw, 0.2, hgt, 0.2, C.palm, lean, null, [0.5, 0.4, 0.3]);
    const tx = x + Math.sin(yaw) * Math.sin(lean) * hgt * 0, tz = z;
    for (let k = 0; k < 8; k++) kit.geo('solid', T.frond, tx, y + hgt * Math.cos(lean), tz + 0, yaw + k * 0.785 + R(-0.2, 0.2), 0.7, 1, R(0.8, 1.1), C.frond, k % 2 ? R(0.55, 0.85) : R(0.15, 0.4));
    kit.geo('solid', T.ico, tx, y + hgt - 0.3, tz, 0, 0.4, 0.4, 0.4, [0.36, 0.26, 0.12]);
  }
  function pine(x, y, z, sc = 1) {
    const lean = R(-0.18, 0.18), yaw = rnd() * 6.28, h = 6.5 * sc;
    kit.geo('solid', T.taper, x, y, z, yaw, 0.22 * sc, h, 0.22 * sc, C.trunk, lean);
    const ox = Math.sin(yaw) * Math.sin(-lean) * h * 0, oz = 0;
    kit.geo('solid', T.ico, x + ox, y + h, z + oz, yaw, 3.4 * sc, 1.3 * sc, 3.0 * sc, C.pine);
    kit.geo('solid', T.ico, x + ox + 1.2 * sc, y + h - 1.0 * sc, z + oz, yaw, 2.2 * sc, 1.0 * sc, 2.0 * sc, [0.12, 0.22, 0.11]);
  }
  function olive(x, y, z) {
    kit.geo('solid', T.taper, x, y, z, 0, 0.25, 2.2, 0.25, [0.3, 0.27, 0.22], R(-0.2, 0.2));
    kit.geo('solid', T.ico, x, y + 3.0, z, rnd() * 6, 2.0, 1.4, 1.8, C.olive);
  }
}
