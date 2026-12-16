// Canvas-drawn texture atlases for Ibiza: facades (diffuse + emissive), shop/club signs, light pools.
import { mulberry } from './kit.js';

const S = 256, N = 8, PAD = 6, SIZE = S * N;
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', Times, serif";

export const FACADE_CELLS = [
  'w_shut_lit', 'w_shut_dark', 'w_shut_closed', 'w_plain', 'w_green_lit', 'w_green_dark', 'w_bal_lit', 'w_bal_dark',
  'm_glass_lit', 'm_glass_dark', 'h_hotel_lit', 'h_hotel_dark', 'stone', 'rubble', 'roof', 'pave',
  'g_shop', 'g_cafe', 'g_bar', 'g_boutique', 'g_door', 'g_arch', 'g_shutter', 'g_market',
  'club_dark', 'club_white', 'g_rest', 'g_super', 'cobble', 'deck', 'w_arch_lit', 'w_tiny',
  'hull', 'ydeck', 'w_ochre_lit', 'w_ochre_dark', 'lane', 'g_lobby', 'w_tiny_dark', 'stone_gate',
];

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function plaster(ctx, x, y, w, h, base, rnd, amt = 0.05) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 90; i++) {
    const v = rnd() < 0.5 ? 0 : 255; ctx.fillStyle = `rgba(${v},${v},${v},${rnd() * amt})`;
    ctx.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,60,50,0.10)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
function glass(ctx, e, x, y, w, h, lit, warm = [255, 196, 120], rnd) {
  if (lit) {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgb(${warm[0] * 0.7},${warm[1] * 0.62},${warm[2] * 0.5})`); g.addColorStop(1, `rgb(${warm})`);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const ge = e.createLinearGradient(0, y, 0, y + h); ge.addColorStop(0, `rgb(${warm[0] * 0.55 | 0},${warm[1] * 0.5 | 0},${warm[2] * 0.42 | 0})`); ge.addColorStop(1, `rgb(${warm[0] * 0.95 | 0},${warm[1] * 0.9 | 0},${warm[2] * 0.85 | 0})`);
    e.fillStyle = ge; e.fillRect(x, y, w, h);
    // curtains / interior shapes
    e.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillStyle = 'rgba(60,40,30,0.4)';
    const cw = w * (0.18 + rnd() * 0.12); e.fillRect(x, y, cw, h); e.fillRect(x + w - cw * 0.8, y, cw * 0.8, h);
    ctx.fillRect(x, y, cw, h);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#2a3440'); g.addColorStop(1, '#141a22');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(160,180,200,0.12)'; ctx.beginPath(); ctx.moveTo(x, y + h * 0.7); ctx.lineTo(x + w * 0.5, y); ctx.lineTo(x + w * 0.75, y); ctx.lineTo(x, y + h); ctx.fill();
  }
}
function shutterLeaf(ctx, x, y, w, h, color, slatGap = 7) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  ctx.lineWidth = 1.5;
  for (let yy = y + 8; yy < y + h - 6; yy += slatGap) { ctx.beginPath(); ctx.moveTo(x + 5, yy); ctx.lineTo(x + w - 5, yy); ctx.stroke(); }
}
function sill(ctx, x, y, w) { ctx.fillStyle = '#cfc8bb'; ctx.fillRect(x - 6, y, w + 12, 7); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 6, y + 7, w + 12, 3); }
function railing(ctx, x, y, w, h, color = '#2b2b2b') {
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 2; for (let xx = x + 8; xx < x + w; xx += 9) { ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + h); ctx.stroke(); }
}

const DRAW = {
  w_shut_lit: (c, e, r) => houseWindow(c, e, r, true, '#2f6da3', 'open'),
  w_shut_dark: (c, e, r) => houseWindow(c, e, r, false, '#2f6da3', 'open'),
  w_shut_closed: (c, e, r) => houseWindow(c, e, r, r() < 0.5, '#2c66a0', 'closed'),
  w_plain: (c, e, r) => { plaster(c, 0, 0, S, S, '#efebe3', r, 0.06); },
  w_green_lit: (c, e, r) => houseWindow(c, e, r, true, '#3d6b4a', 'open', true),
  w_green_dark: (c, e, r) => houseWindow(c, e, r, false, '#3d6b4a', 'closed', true),
  w_bal_lit: (c, e, r) => balconyDoor(c, e, r, true),
  w_bal_dark: (c, e, r) => balconyDoor(c, e, r, false),
  w_ochre_lit: (c, e, r) => balconyDoor(c, e, r, true, true),
  w_ochre_dark: (c, e, r) => balconyDoor(c, e, r, false, true),
  m_glass_lit: (c, e, r) => modernBay(c, e, r, true),
  m_glass_dark: (c, e, r) => modernBay(c, e, r, false),
  h_hotel_lit: (c, e, r) => hotelBay(c, e, r, true),
  h_hotel_dark: (c, e, r) => hotelBay(c, e, r, false),
  w_arch_lit: (c, e, r) => { plaster(c, 0, 0, S, S, '#efebe3', r); archWindow(c, e, r, 90, 70, 76, 120, true); },
  w_tiny: (c, e, r) => tinyWindows(c, e, r, true),
  w_tiny_dark: (c, e, r) => tinyWindows(c, e, r, false),
  stone: (c, e, r) => ashlar(c, r, false),
  stone_gate: (c, e, r) => ashlar(c, r, true),
  rubble: (c, e, r) => rubble(c, r),
  roof: (c, e, r) => { plaster(c, 0, 0, S, S, '#d9d4ca', r, 0.1); c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; for (let k = 0; k < S; k += 64) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k, S); c.stroke(); } },
  pave: (c, e, r) => {
    c.fillStyle = '#7b7671'; c.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) {
      const v = 150 + r() * 30 | 0; c.fillStyle = `rgb(${v},${v - 6},${v - 14})`; c.fillRect(x + 2, y + 2, 60, 28);
    }
  },
  cobble: (c, e, r) => {
    c.fillStyle = '#4c4640'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 520; i++) { const v = 105 + r() * 60 | 0; c.fillStyle = `rgb(${v},${v - 8},${v - 18})`; c.beginPath(); c.ellipse(r() * S, r() * S, 5 + r() * 5, 4 + r() * 4, r() * 3, 0, 7); c.fill(); }
  },
  deck: (c, e, r) => { for (let y = 0; y < S; y += 21) { const v = 0.85 + r() * 0.2; c.fillStyle = `rgb(${150 * v | 0},${108 * v | 0},${72 * v | 0})`; c.fillRect(0, y, S, 19); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, y + 19, S, 2); } },
  lane: (c, e, r) => { c.fillStyle = '#26272a'; c.fillRect(0, 0, S, S); for (let i = 0; i < 900; i++) { const v = 30 + r() * 30 | 0; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(r() * S, r() * S, 2, 2); } },
  g_shop: (c, e, r) => shopfront(c, e, r, 'shop'),
  g_cafe: (c, e, r) => shopfront(c, e, r, 'cafe'),
  g_bar: (c, e, r) => shopfront(c, e, r, 'bar'),
  g_boutique: (c, e, r) => shopfront(c, e, r, 'boutique'),
  g_market: (c, e, r) => shopfront(c, e, r, 'market'),
  g_rest: (c, e, r) => shopfront(c, e, r, 'rest'),
  g_super: (c, e, r) => shopfront(c, e, r, 'super'),
  g_lobby: (c, e, r) => shopfront(c, e, r, 'lobby'),
  g_door: (c, e, r) => {
    plaster(c, 0, 0, S, S, '#efebe3', r);
    c.fillStyle = '#2d5f93'; c.beginPath(); c.moveTo(70, S); c.lineTo(70, 92); c.quadraticCurveTo(110, 52, 150, 92); c.lineTo(150, S); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.strokeRect(80, 110, 26, 120); c.strokeRect(114, 110, 26, 120);
    archWindow(c, e, r, 186, 112, 40, 52, r() < 0.6);
    e.fillStyle = 'rgb(255,190,110)'; e.beginPath(); e.arc(56, 98, 7, 0, 7); e.fill(); c.fillStyle = '#ffe2b0'; c.beginPath(); c.arc(56, 98, 7, 0, 7); c.fill();
    const g = e.createRadialGradient(56, 98, 4, 56, 130, 110); g.addColorStop(0, 'rgba(120,80,40,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); e.fillStyle = g; e.fillRect(0, 0, S, S);
  },
  g_arch: (c, e, r) => {
    plaster(c, 0, 0, S, S, '#ece6da', r);
    c.fillStyle = '#3b2c20'; c.beginPath(); c.moveTo(28, S); c.lineTo(28, 110); c.arc(128, 110, 100, Math.PI, 0); c.lineTo(228, S); c.fill();
    e.save(); e.beginPath(); e.moveTo(40, S); e.lineTo(40, 112); e.arc(128, 112, 88, Math.PI, 0); e.lineTo(216, S); e.clip();
    const g = e.createLinearGradient(0, 40, 0, S); g.addColorStop(0, 'rgb(110,70,40)'); g.addColorStop(1, 'rgb(240,170,95)'); e.fillStyle = g; e.fillRect(0, 0, S, S);
    e.fillStyle = 'rgba(0,0,0,0.6)'; for (let k = 0; k < 4; k++) e.fillRect(52 + k * 44, 190 + r() * 20, 24, 70); e.restore();
  },
  g_shutter: (c, e, r) => {
    plaster(c, 0, 0, S, S, '#e9e4da', r);
    c.fillStyle = '#8d9196'; c.fillRect(18, 40, S - 36, S - 40);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; for (let y = 44; y < S; y += 7) { c.beginPath(); c.moveTo(18, y); c.lineTo(S - 18, y); c.stroke(); }
    c.fillStyle = 'rgba(60,90,160,0.45)'; c.font = `700 34px ${SANS}`; c.fillText('Eivissa', 40, 160);
  },
  club_dark: (c, e, r) => {
    c.fillStyle = '#17161a'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#222026'; for (let y = 0; y < S; y += 64) c.fillRect(0, y, S, 2);
    e.fillStyle = 'rgb(150,70,170)'; e.fillRect(0, 238, S, 5); c.fillStyle = '#b48cc0'; c.fillRect(0, 238, S, 5);
  },
  club_white: (c, e, r) => { plaster(c, 0, 0, S, S, '#f1ede6', r); c.fillStyle = '#2c2420'; c.fillRect(104, 90, 48, 60); e.fillStyle = 'rgb(110,60,40)'; e.fillRect(108, 94, 40, 52); },
  hull: (c, e, r) => {
    const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#f4f4f2'); g.addColorStop(1, '#c9ccd0'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    c.fillStyle = '#1c2633'; for (let x = 20; x < S; x += 64) { c.beginPath(); c.ellipse(x + 12, 96, 12, 8, 0, 0, 7); c.fill(); }
    e.fillStyle = 'rgb(210,200,170)'; for (let x = 20; x < S; x += 128) { e.beginPath(); e.ellipse(x + 12, 96, 9, 6, 0, 0, 7); e.fill(); }
    c.fillStyle = '#9aa2ab'; c.fillRect(0, 200, S, 6);
  },
  ydeck: (c, e, r) => {
    c.fillStyle = '#f2f2f0'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#121a24'; c.fillRect(0, 60, S, 120);
    const lit = r() < 0.7; e.fillStyle = 'rgb(255,226,180)';
    for (let x = 0; x < S; x += 64) if (lit || r() < 0.4) { e.fillRect(x + 4, 70, 56, 100); c.fillStyle = '#f6d9a8'; c.fillRect(x + 4, 70, 56, 100); }
    e.fillStyle = 'rgba(0,0,0,0.6)'; for (let x = 0; x < S; x += 64) e.fillRect(x, 60, 4, 120);
    c.fillStyle = '#d8dadc'; c.fillRect(0, 200, S, 10);
  },
};

function houseWindow(c, e, r, lit, shut, mode, ochre = false) {
  plaster(c, 0, 0, S, S, ochre ? '#ecdcc0' : '#efebe3', r);
  const w = 70, h = 106, x = (S - w) / 2, y = 64;
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x - 4, y - 4, w + 8, h + 6);
  glass(c, e, x, y, w, h, lit, [255, 198, 128], r);
  c.strokeStyle = '#e8e2d6'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * 0.42); c.lineTo(x + w, y + h * 0.42); c.stroke();
  if (mode === 'open') { shutterLeaf(c, x - 40, y - 2, 36, h + 4, shut); shutterLeaf(c, x + w + 4, y - 2, 36, h + 4, shut); }
  else {
    shutterLeaf(c, x, y, w / 2, h, shut); shutterLeaf(c, x + w / 2, y, w / 2, h, shut);
    if (lit) { e.fillStyle = 'rgb(120,80,40)'; for (let yy = y + 10; yy < y + h - 6; yy += 7) e.fillRect(x + 6, yy, w - 12, 1.5); }
  }
  sill(c, x, y + h, w);
  if (r() < 0.5) { // flower pots
    for (let k = 0; k < 3; k++) { c.fillStyle = '#a8553a'; c.fillRect(x + 4 + k * 22, y + h - 12, 14, 12); c.fillStyle = k % 2 ? '#d23c7c' : '#3f7a3a'; c.beginPath(); c.arc(x + 11 + k * 22, y + h - 16, 9, 0, 7); c.fill(); }
  }
}
function archWindow(c, e, r, cx, top, w, h, lit) {
  c.save(); c.beginPath(); c.moveTo(cx - w / 2, top + h); c.lineTo(cx - w / 2, top + w / 2); c.arc(cx, top + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, top + h); c.closePath(); c.clip();
  e.save(); e.beginPath(); e.moveTo(cx - w / 2, top + h); e.lineTo(cx - w / 2, top + w / 2); e.arc(cx, top + w / 2, w / 2, Math.PI, 0); e.lineTo(cx + w / 2, top + h); e.closePath(); e.clip();
  glass(c, e, cx - w / 2, top, w, h, lit, [255, 190, 120], r); c.restore(); e.restore();
  c.strokeStyle = '#3d3a36'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(cx - w / 2 + k * w / 4, top + 6); c.lineTo(cx - w / 2 + k * w / 4, top + h); c.stroke(); }
}
function tinyWindows(c, e, r, lit) {
  plaster(c, 0, 0, S, S, '#f0ece4', r, 0.07);
  for (const [x, y, w, h] of [[46, 92, 48, 48], [160, 70, 40, 72]]) {
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x - 3, y - 3, w + 6, h + 6);
    glass(c, e, x, y, w, h, lit && r() < 0.85, [255, 200, 130], r);
    if (r() < 0.6) shutterLeaf(c, x + w + 3, y, w * 0.5, h, r() < 0.7 ? '#2f6da3' : '#4a7d4f', 6);
  }
}
function balconyDoor(c, e, r, lit, ochre = false) {
  plaster(c, 0, 0, S, S, ochre ? '#e7d3b2' : '#efebe3', r);
  const w = 84, h = 168, x = (S - w) / 2, y = S - h - 18;
  c.fillStyle = ochre ? '#cdb48f' : '#dcd6ca'; c.fillRect(x - 12, y - 14, w + 24, 12);
  glass(c, e, x, y, w, h, lit, [255, 196, 130], r);
  shutterLeaf(c, x - 38, y, 34, h, ochre ? '#486f4e' : '#2f6da3', 8); shutterLeaf(c, x + w + 4, y, 34, h, ochre ? '#486f4e' : '#2f6da3', 8);
  railing(c, x - 10, S - 78, w + 20, 58);
}
function modernBay(c, e, r, lit) {
  plaster(c, 0, 0, S, S, '#f2f1ed', r, 0.04);
  const x = 22, y = 30, w = S - 44, h = S - 60;
  glass(c, e, x, y, w, h, lit, [255, 214, 165], r);
  c.strokeStyle = '#9ca3a8'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  c.fillStyle = 'rgba(170,200,210,0.32)'; c.fillRect(x - 10, S - 96, w + 20, 66); c.fillStyle = '#d8dadb'; c.fillRect(x - 10, S - 98, w + 20, 4);
  c.fillStyle = '#e8e8e4'; c.fillRect(0, S - 30, S, 30);
}
function hotelBay(c, e, r, lit) {
  plaster(c, 0, 0, S, S, '#f3efe6', r, 0.05);
  const x = 40, y = 44, w = S - 80, h = S - 90;
  glass(c, e, x, y, w, h, lit, [255, 205, 150], r);
  c.fillStyle = '#e6e1d6'; c.fillRect(0, S - 46, S, 16);
  railing(c, 10, S - 100, S - 20, 54, '#e4e4e4');
  if (lit && r() < 0.5) { e.fillStyle = 'rgb(255,170,90)'; e.fillRect(x + 6, y + 6, 10, 10); }
}
function ashlar(c, r, gate) {
  c.fillStyle = '#8d7454'; c.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -36 : 0; x < S; x += 72) {
    const v = 0.85 + r() * 0.3; c.fillStyle = `rgb(${196 * v | 0},${164 * v | 0},${118 * v | 0})`; c.fillRect(x + 2, y + 2, 68, 28);
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(x + 2, y + 24, 68, 6);
  }
  if (gate) {
    c.fillStyle = '#2a2219'; c.beginPath(); c.moveTo(70, S); c.lineTo(70, 120); c.arc(128, 120, 58, Math.PI, 0); c.lineTo(186, S); c.fill();
    c.strokeStyle = '#d9c39c'; c.lineWidth = 8; c.beginPath(); c.arc(128, 120, 64, Math.PI, 0); c.stroke();
  }
}
function rubble(c, r) {
  c.fillStyle = '#5d5144'; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, w = 14 + r() * 26, h = 10 + r() * 16, v = 0.75 + r() * 0.4;
    c.fillStyle = `rgb(${170 * v | 0},${152 * v | 0},${126 * v | 0})`;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + r() * 4); c.lineTo(x + w - r() * 5, y + h); c.lineTo(x + r() * 4, y + h - r() * 3); c.fill();
  }
}
function shopfront(c, e, r, kind) {
  plaster(c, 0, 0, S, S, kind === 'super' ? '#ebebe8' : '#efe9de', r);
  const x = 18, y = 46, w = S - 36, h = S - 50;
  const warm = { shop: [255, 222, 170], cafe: [255, 178, 96], bar: [240, 130, 70], boutique: [255, 240, 222], market: [255, 205, 140], rest: [255, 170, 90], super: [235, 245, 255], lobby: [255, 215, 160] }[kind];
  c.fillStyle = '#3a3633'; c.fillRect(x - 4, y - 4, w + 8, h + 4);
  glass(c, e, x, y, w, h, true, warm, () => 0.9);
  e.fillStyle = 'rgba(0,0,0,0.0)';
  const sil = (fx, fy, fw, fh, col) => { e.fillStyle = 'rgba(0,0,0,0.55)'; e.fillRect(fx, fy, fw, fh); c.fillStyle = col; c.fillRect(fx, fy, fw, fh); };
  if (kind === 'shop' || kind === 'super') { for (let k = 0; k < 4; k++) sil(x + 8 + k * 54, y + 60 + (k % 2) * 10, 40, 22, '#7a5a3a'); for (let k = 0; k < 5; k++) sil(x + 6 + k * 44, y + 120, 34, 70, k % 2 ? '#5b6e86' : '#8a5a5a'); }
  if (kind === 'cafe' || kind === 'rest') {
    for (let k = 0; k < 3; k++) { sil(x + 20 + k * 70, y + 140, 44, 8, '#3a2a1e'); sil(x + 38 + k * 70, y + 148, 8, 52, '#3a2a1e'); sil(x + 10 + k * 70, y + 112, 16, 40, '#2a221e'); sil(x + 62 + k * 70, y + 116, 14, 36, '#2a221e'); }
    for (let k = 0; k < 3; k++) { e.fillStyle = 'rgb(255,220,150)'; e.beginPath(); e.arc(x + 42 + k * 70, y + 34, 9, 0, 7); e.fill(); }
    sil(x, y + 166, w * 0.3, 40, '#4a3424');
  }
  if (kind === 'bar') { for (let row = 0; row < 3; row++) for (let k = 0; k < 14; k++) { const col = ['#3d6b3a', '#7a3a24', '#c8a050', '#2a4a7a'][(k + row) % 4]; sil(x + 10 + k * 15, y + 22 + row * 34, 8, 26, col); } sil(x, y + 140, w, 70, '#2a1a12'); }
  if (kind === 'boutique') { for (let k = 0; k < 3; k++) { sil(x + 36 + k * 68, y + 40, 26, 26, '#c8b8a8'); const dc = ['#e8e3da', '#c43c6c', '#3a5aa0'][k]; sil(x + 26 + k * 68, y + 66, 46, 92, dc); sil(x + 40 + k * 68, y + 158, 16, 46, '#c8b8a8'); } }
  if (kind === 'market') { for (let k = 0; k < 8; k++) { const dc = ['#e8492f', '#f3b23a', '#3aa0c8', '#d84a9a', '#ffffff', '#6ab04c'][k % 6]; sil(x + 4 + k * 28, y + 10, 22, 80 + (k % 3) * 20, dc); } for (let k = 0; k < 6; k++) sil(x + 8 + k * 36, y + 160, 30, 40, ['#c86a3a', '#e8c86a', '#8ac84a'][k % 3]); }
  if (kind === 'lobby') { sil(x + w / 2 - 50, y + 120, 100, 40, '#6a4a30'); e.fillStyle = 'rgb(255,230,190)'; e.fillRect(x + 20, y + 10, w - 40, 8); }
  c.strokeStyle = '#2e2a27'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + w * 0.62, y); c.lineTo(x + w * 0.62, y + h); c.stroke();
  e.fillStyle = 'rgba(0,0,0,1)'; e.fillRect(x + w * 0.62 - 3, y, 6, h);
}

export function makeFacadeAtlas(THREE) {
  const cd = canvas(SIZE, SIZE), ce = canvas(SIZE, SIZE);
  const c = cd.getContext('2d'), e = ce.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, SIZE, SIZE);
  const cells = {};
  FACADE_CELLS.forEach((name, i) => {
    const col = i % N, row = Math.floor(i / N), r = mulberry(1000 + i * 77);
    c.save(); e.save(); c.translate(col * S, row * S); e.translate(col * S, row * S);
    c.beginPath(); c.rect(0, 0, S, S); c.clip(); e.beginPath(); e.rect(0, 0, S, S); e.clip();
    DRAW[name](c, e, r);
    c.restore(); e.restore();
    cells[name] = [(col * S + PAD) / SIZE, 1 - ((row + 1) * S - PAD) / SIZE, (S - PAD * 2) / SIZE, (S - PAD * 2) / SIZE];
  });
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  return { map: mk(cd), emissive: mk(ce), cells };
}

// ---------------------------------------------------------------- signs
export const BOARDS = [
  ['FARMÀCIA', '', 'pharm'], ['FORN', 'PASTISSERIA', 'wood', '#6a3a22', '#f3e3c3'], ['GELATERIA', 'artesana', 'white', '#f6f0ea', '#c8456f'], ['ESTANC', 'TABACS', 'box', '#7a1e1e', '#f3c845'],
  ['SUPERMERCAT', 'obert 9-22h', 'box', '#1f5c9e', '#ffffff'], ['CAFETERIA', 'esmorzars', 'wood', '#2f5a45', '#f4ead3'], ['RESTAURANT', 'TAPES · VINS', 'brass', '#1e1b18', '#d9b46a'], ['ESTRELLA DAMM', 'BAR', 'damm', '#f5f0e4', '#b5121b'],
  ['SAN MIGUEL', 'CERVESERIA', 'box', '#f4efe2', '#a0151d'], ['MAHOU', 'CINCO ESTRELLAS', 'box', '#c8102e', '#ffffff'], ['DESIGUAL', 'IBIZA', 'desigual', '#ffffff', '#222222'], ['ADLIB', 'MODA IBIZA', 'white', '#fbf8f2', '#b08a4a'],
  ['HIERBAS IBICENCAS', 'MARÍ MAYANS', 'box', '#1e4a2e', '#e8d79a'], ['BALEÀRIA', 'FERRIES · BITLLETS', 'box', '#ffffff', '#003a70'], ['LLOGUER MOTOS', 'RENT A SCOOTER', 'box', '#f3c845', '#1b1b1b'], ['RENT A JEEP', 'SANT ANTONI', 'box', '#d9c8a0', '#3a2a18'],
  ['IMMOBILIÀRIA', 'SA MARINA', 'white', '#ffffff', '#20508a'], ['HOTEL MONTESOL', '', 'brass', '#1c2a24', '#e4c88a'], ['HOSTAL', 'LA MARINA', 'tile'], ['APARTAMENTS', 'ES PUJOL', 'tile'],
  ['CAN PEPE', 'cuina eivissenca', 'tile'], ['BAR ANITA', 'des de 1940', 'wood', '#24456e', '#f0e6cc'], ['CAFÉ DEL MAR', 'SUNSET', 'white', '#f4ede2', '#7a4a2a'], ['CAFÉ MAMBO', 'SANT ANTONI', 'box', '#141414', '#f5c400'],
  ['SAVANNAH', 'sunset bar', 'wood', '#5a4026', '#f3e1bd'], ['PIZZERIA', 'forn de llenya', 'white', '#fbf6ee', '#b22c2c'], ['ÒPTICA', '', 'white', '#ffffff', '#1d4f7c'], ['JOIERIA', 'plata · or', 'brass', '#111111', '#d4b26a'],
  ['LLIBRERIA', '', 'wood', '#3c2c4c', '#efe3c8'], ['PERRUQUERIA', '', 'white', '#ffffff', '#6a3a7a'], ['ARTESANIA', 'fet a Eivissa', 'wood', '#7a4a2a', '#f8ecd2'], ['MERCAT HIPPY', 'LAS DALIAS', 'hippy', '#ffffff', '#c0392b'],
  ['Pg. Vara de Rey', '', 'plaque'], ['C/ de la Verge', '', 'plaque'], ['Pg. Marítim', '', 'plaque'], ['C/ Major', 'Dalt Vila', 'plaque'],
  ['Av. Dr. Fleming', '', 'plaque'], ["Platja d'en Bossa", '', 'plaque'], ["Pl. de l'Església", 'Santa Gertrudis', 'plaque'], ['TAXI', '', 'box', '#ffffff', '#1a1a1a'],
  ['CHIRINGUITO', 'cócteles', 'wood', '#1c6a7a', '#fff2d6'], ['TAPAS', 'Y VINOS', 'brass', '#2a1410', '#e8c27a'], ["GALERIA D'ART", '', 'white', '#f8f6f2', '#222222'], ['SOUVENIRS', 'IBIZA', 'box', '#2a7ab0', '#ffffff'],
  ['MARINA BOTAFOCH', '', 'brass', '#0e1d2c', '#e0c890'], ['COCTELERIA', '', 'box', '#3a1438', '#f2c6e0'], ['PEIX FRESC', 'llotja', 'tile'], ['BODEGA', 'vins de la terra', 'wood', '#4a1e22', '#efd6b4'],
];
export const CLUBS = ['PACHA', 'AMNESIA', 'USHUAIA', 'HI'];
const B_W = 512, B_H = 128;

function fitText(ctx, text, weight, size, family, maxW) {
  let s = size; do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 10);
}
function drawBoard(c, [text, sub, style, bg = '#ffffff', ink = '#1b1b1b'], r) {
  const W = B_W, H = B_H; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (style === 'plaque' || style === 'tile') {
    c.fillStyle = '#f5f2ea'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#1f4f9a'; c.lineWidth = 8; c.strokeRect(8, 8, W - 16, H - 16);
    c.strokeStyle = 'rgba(31,79,154,0.25)'; c.lineWidth = 2; for (let x = 96; x < W; x += 96) { c.beginPath(); c.moveTo(x, 8); c.lineTo(x, H - 8); c.stroke(); }
    c.fillStyle = '#1f4f9a'; fitText(c, text, 'italic 700', sub ? 50 : 60, SERIF, W - 60); c.fillText(text, W / 2, sub ? 50 : H / 2 + 2);
    if (sub) { fitText(c, sub, 'italic 400', 28, SERIF, W - 80); c.fillText(sub, W / 2, 94); }
    return;
  }
  if (style === 'pharm') {
    c.fillStyle = '#0f5f3a'; c.fillRect(0, 0, W, H); c.fillStyle = '#3fe07a';
    c.fillRect(30, 44, 60, 40); c.fillRect(40 + 0, 34, 40, 60);
    c.fillStyle = '#ffffff'; fitText(c, text, '700', 64, SANS, 360); c.fillText(text, 290, H / 2 + 3); return;
  }
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (style === 'wood') { for (let y = 0; y < H; y += 6) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(0, y, W, 3); } c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); }
  if (style === 'brass') { c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(12, 12, W - 24, H - 24); }
  if (style === 'damm') { c.fillStyle = ink; star(c, 64, H / 2, 40, 17); c.fillStyle = ink; fitText(c, text, '800', 50, SANS, 360); c.fillText(text, 300, 52); c.font = `600 26px ${SANS}`; c.fillText('BARCELONA · 1876', 300, 96); return; }
  if (style === 'desigual') {
    const cols = ['#e2231a', '#f7a600', '#00a19a', '#6b3fa0', '#e6007e', '#0071bc', '#8cc63f', '#ff6c00'];
    c.font = `900 70px ${SANS}`; const total = c.measureText(text).width; let x = W / 2 - total / 2; c.textAlign = 'left';
    for (let k = 0; k < text.length; k++) { c.fillStyle = cols[k % cols.length]; c.save(); c.translate(x, 60); c.rotate((r() - 0.5) * 0.25); c.fillText(text[k], 0, 0); c.restore(); x += c.measureText(text[k]).width; }
    c.textAlign = 'center'; c.fillStyle = ink; c.font = `600 22px ${SANS}`; c.fillText('LA VIDA ES CHULA', W / 2, 108); return;
  }
  if (style === 'hippy') {
    const cols = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9', '#8e44ad'];
    c.font = `800 52px ${SERIF}`; const tw = c.measureText(text).width; let x = W / 2 - tw / 2; c.textAlign = 'left';
    for (let k = 0; k < text.length; k++) { c.fillStyle = cols[k % 6]; c.fillText(text[k], x, 52); x += c.measureText(text[k]).width; }
    c.textAlign = 'center'; c.fillStyle = '#5a3a1a'; c.font = `italic 600 28px ${SERIF}`; c.fillText(sub, W / 2, 100); return;
  }
  c.fillStyle = ink;
  const fam = style === 'brass' || style === 'white' && /CAFÉ|GALERIA|ADLIB|JOIERIA/.test(text) ? SERIF : SANS;
  fitText(c, text, style === 'brass' ? '600' : '800', sub ? 58 : 70, fam, W - 50); c.fillText(text, W / 2, sub ? 52 : H / 2 + 3);
  if (sub) { fitText(c, sub, '500', 26, fam, W - 80); c.globalAlpha = 0.85; c.fillText(sub, W / 2, 100); c.globalAlpha = 1; }
}
function star(c, x, y, R, r0) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r0 : R; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }

function drawClub(c, kind) {
  const W = 512, H = 512; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (kind === 'PACHA') {
    c.fillStyle = '#f7f4ee'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#3a6a2a'; c.lineWidth = 12; c.lineCap = 'round';
    c.beginPath(); c.moveTo(180, 300); c.quadraticCurveTo(220, 150, 270, 110); c.stroke();
    c.beginPath(); c.moveTo(320, 300); c.quadraticCurveTo(300, 170, 270, 110); c.stroke();
    c.fillStyle = '#4c8a2e'; c.beginPath(); c.ellipse(310, 110, 46, 18, -0.4, 0, 7); c.fill();
    c.fillStyle = '#d4141f'; c.beginPath(); c.arc(172, 320, 62, 0, 7); c.fill(); c.beginPath(); c.arc(328, 320, 62, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(150, 296, 14, 0, 7); c.fill(); c.beginPath(); c.arc(306, 296, 14, 0, 7); c.fill();
    c.fillStyle = '#1c1c1c'; c.font = `300 76px ${SANS}`; c.fillText('pacha', W / 2, 446);
  } else if (kind === 'AMNESIA') {
    c.fillStyle = '#0d0d10'; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 160, W, 360); g.addColorStop(0, '#ff3fa4'); g.addColorStop(1, '#ffb347');
    c.fillStyle = g; c.font = `900 96px ${SANS}`; c.fillText('AMNESIA', W / 2, 230, 470);
    c.fillStyle = '#f2f2f2'; c.font = `500 34px ${SANS}`; c.fillText('IBIZA · SAN RAFAEL', W / 2, 330);
  } else if (kind === 'USHUAIA') {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a5d70'); g.addColorStop(1, '#063848'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.font = `800 84px ${SANS}`; c.fillText('USHUAÏA', W / 2, 220, 480);
    c.font = `400 34px ${SANS}`; c.fillText('IBIZA BEACH HOTEL', W / 2, 310);
    c.fillStyle = '#f4c54a'; c.fillRect(W / 2 - 80, 370, 160, 6);
  } else {
    c.fillStyle = '#050505'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff'; c.font = `900 230px ${SANS}`; c.fillText('Hï', W / 2, 220);
    c.font = `600 48px ${SANS}`; c.fillText('IBIZA', W / 2, 400);
  }
}

export function makeSignAtlas(THREE) {
  const cv = canvas(2048, 2048), c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 2048);
  const r = mulberry(4242);
  BOARDS.forEach((b, i) => { c.save(); c.translate((i % 4) * B_W, Math.floor(i / 4) * B_H); c.beginPath(); c.rect(0, 0, B_W, B_H); c.clip(); drawBoard(c, b, r); c.restore(); });
  CLUBS.forEach((k, i) => { c.save(); c.translate(i * 512, 1536); c.beginPath(); c.rect(0, 0, 512, 512); c.clip(); drawClub(c, k); c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function boardUV(i) {
  const col = i % 4, row = Math.floor(i / 4), e = 1 / 2048;
  return [col * B_W / 2048 + e, 1 - (row + 1) * B_H / 2048 + e, (col + 1) * B_W / 2048 - e, 1 - row * B_H / 2048 - e];
}
export function clubUV(name) {
  const i = CLUBS.indexOf(name), e = 1 / 2048;
  return [i * 0.25 + e, e, (i + 1) * 0.25 - e, 0.25 - e];
}
export const boardIndex = name => BOARDS.findIndex(b => b[0] === name);

export function makePoolTexture(THREE) {
  const cv = canvas(128, 128), c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); return t;
}
