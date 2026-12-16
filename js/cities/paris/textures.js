// Canvas-drawn textures for PARIS. All art is procedural (no fonts beyond the
// browser's generic serif/sans-serif families, no images).
import { hash } from './geo.js';

export const FACADE = { cells: 8, bayW: 3.2, y0: 4.6, y1: 17.6, floors: [0, 3.6, 6.8, 9.9, 13.0] };
const PXM = 1024 / 13.0; // pixels per metre on the facade atlas

function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c;
}

function limestone(ctx, x, y, w, h, r, base = [214, 198, 166]) {
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; ctx.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 90; i++) {
    const k = r() * 26 - 13; ctx.fillStyle = `rgba(${k > 0 ? 255 : 60},${k > 0 ? 240 : 50},${k > 0 ? 210 : 40},${Math.abs(k) / 160})`;
    ctx.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2);
  }
  // soot streaks
  for (let i = 0; i < w / 40; i++) { const sx = x + r() * w; const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(70,60,50,0.10)'); g.addColorStop(1, 'rgba(70,60,50,0)'); ctx.fillStyle = g; ctx.fillRect(sx, y, 2 + r() * 8, h); }
}

function ashlar(ctx, x, y, w, h, course, r) {
  ctx.strokeStyle = 'rgba(120,104,80,0.45)'; ctx.lineWidth = 1.2;
  let row = 0;
  for (let yy = y + h; yy > y; yy -= course, row++) {
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
    const blk = course * 2.6, off = (row % 2) * blk / 2;
    for (let xx = x - off; xx < x + w; xx += blk) { if (xx > x) { ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - course); ctx.stroke(); } }
  }
}

function moulding(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f1e3c4'); g.addColorStop(0.45, '#cdb894'); g.addColorStop(0.55, '#8e7b5f'); g.addColorStop(1, '#e2d1ad');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}

function glass(ctx, ex, x, y, w, h, lit, r, panes = 3) {
  if (lit) {
    const warm = r() < 0.75;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, warm ? '#ffd79a' : '#e6ecf2'); g.addColorStop(1, warm ? '#d98b45' : '#9fb3c8');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // curtains & interior silhouettes
    ctx.fillStyle = warm ? 'rgba(255,240,215,0.55)' : 'rgba(240,245,255,0.5)';
    ctx.fillRect(x, y, w * (0.16 + r() * 0.12), h); ctx.fillRect(x + w * (0.84 - r() * 0.12), y, w * 0.3, h);
    if (r() < 0.5) { ctx.fillStyle = 'rgba(90,50,25,0.35)'; ctx.fillRect(x + w * 0.3, y + h * (0.55 + r() * 0.2), w * 0.4, h * 0.45); }
    if (r() < 0.35) { ctx.fillStyle = 'rgba(255,230,170,0.9)'; ctx.beginPath(); ctx.arc(x + w * (0.3 + r() * 0.4), y + h * 0.16, w * 0.08, 0, 7); ctx.fill(); }
    const e = ctx === ex ? null : ex; if (e) { const ge = e.createLinearGradient(0, y, 0, y + h); ge.addColorStop(0, warm ? '#c79a5c' : '#9aa8b8'); ge.addColorStop(1, warm ? '#8a4f22' : '#55667a'); e.fillStyle = ge; e.fillRect(x, y, w, h); }
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#2b3442'); g.addColorStop(0.5, '#151b25'); g.addColorStop(1, '#222a36');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(150,170,200,0.10)'; ctx.fillRect(x + w * 0.1, y + h * 0.05, w * 0.25, h * 0.9);
    if (ex) { ex.fillStyle = '#04060a'; ex.fillRect(x, y, w, h); }
  }
  // french window leaves + glazing bars
  ctx.fillStyle = '#efe6d6';
  ctx.fillRect(x + w / 2 - 2, y, 4, h);
  for (let k = 1; k < panes; k++) ctx.fillRect(x, y + h * k / panes - 1.5, w, 3);
  ctx.strokeStyle = '#efe6d6'; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
}

function balconette(ctx, x, y, w, h) {
  ctx.strokeStyle = '#121212'; ctx.fillStyle = '#121212'; ctx.lineWidth = 3;
  ctx.fillRect(x - 4, y, w + 8, 5); ctx.fillRect(x - 4, y + h - 4, w + 8, 4);
  for (let xx = x; xx <= x + w; xx += 12) { ctx.fillRect(xx, y, 2, h); }
  ctx.lineWidth = 2;
  for (let xx = x + 12; xx < x + w; xx += 24) { ctx.beginPath(); ctx.arc(xx, y + h * 0.5, 6, 0, 7); ctx.stroke(); }
}

// Upper facade atlas: 8 bay variants, each 256 px wide covering 3.2 m x 13 m.
export function facadeTextures(THREE) {
  let emissive;
  const color = canvas(2048, 1024, (ctx) => {
    emissive = canvas(2048, 1024, (ex) => { ex.fillStyle = '#000'; ex.fillRect(0, 0, 2048, 1024); });
    const ex = emissive.getContext('2d');
    for (let c = 0; c < FACADE.cells; c++) {
      const r = rnd(1000 + c * 77), x0 = c * 256;
      limestone(ctx, x0, 0, 256, 1024, r);
      ashlar(ctx, x0, 0, 256, 1024, 0.42 * PXM, r);
      const fl = FACADE.floors;
      for (let f = 0; f < 4; f++) {
        const yb = 1024 - fl[f] * PXM, yt = 1024 - fl[f + 1] * PXM, fh = yb - yt;
        // string course at floor base
        moulding(ctx, x0, yb - 10, 256, 10);
        const ww = 1.28 * PXM, wh = (f === 0 ? 2.65 : f === 3 ? 2.2 : 2.35) * PXM;
        const wx = x0 + 128 - ww / 2, wy = yb - 0.12 * PXM - wh;
        // window surround
        ctx.fillStyle = '#e8d9b8'; ctx.fillRect(wx - 12, wy - 12, ww + 24, wh + 14);
        ctx.strokeStyle = 'rgba(110,92,66,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(wx - 12, wy - 12, ww + 24, wh + 14);
        const lit = r() < (f === 0 ? 0.55 : 0.42);
        glass(ctx, ex, wx, wy, ww, wh, lit, r, f === 0 ? 4 : 3);
        // keystone / pediment
        if (f === 0) {
          ctx.fillStyle = '#efe1c2';
          if (c % 2) { ctx.beginPath(); ctx.moveTo(wx - 22, wy - 14); ctx.lineTo(wx + ww / 2, wy - 46); ctx.lineTo(wx + ww + 22, wy - 14); ctx.closePath(); ctx.fill(); }
          else { ctx.beginPath(); ctx.ellipse(wx + ww / 2, wy - 14, ww / 2 + 22, 28, 0, Math.PI, 0); ctx.fill(); }
          ctx.strokeStyle = 'rgba(100,84,60,0.6)'; ctx.stroke();
          ctx.fillStyle = '#d9c7a2'; ctx.fillRect(wx - 26, wy - 18, 12, 40); ctx.fillRect(wx + ww + 14, wy - 18, 12, 40);
        } else {
          ctx.fillStyle = '#efe1c2'; ctx.fillRect(wx + ww / 2 - 10, wy - 18, 20, 20);
        }
        if (f === 1 || f === 2) balconette(ctx, wx - 4, yb - 0.12 * PXM - 0.95 * PXM, ww + 8, 0.95 * PXM);
        void fh;
      }
      // frieze under the main cornice
      ctx.fillStyle = '#e3d2ae'; ctx.fillRect(x0, 0, 256, 18);
      for (let k = 0; k < 8; k++) { ctx.fillStyle = 'rgba(120,100,70,0.5)'; ctx.fillRect(x0 + 8 + k * 32, 4, 14, 10); }
      // pilaster edges
      ctx.fillStyle = 'rgba(255,245,220,0.18)'; ctx.fillRect(x0, 0, 6, 1024); ctx.fillStyle = 'rgba(80,65,45,0.18)'; ctx.fillRect(x0 + 250, 0, 6, 1024);
    }
  });
  const map = new THREE.CanvasTexture(color); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const em = new THREE.CanvasTexture(emissive); em.colorSpace = THREE.SRGBColorSpace; em.anisotropy = 8;
  return { map, emissiveMap: em };
}

// uv rect of one bay cell on the facade atlas
export function facadeUV(cell) { return [cell / 8, 0, (cell + 1) / 8, 1]; }
// uv rect of the top-floor window (used for dormers)
export function dormerUV(cell) {
  const ww = 1.28 * PXM, wx = cell * 256 + 128 - ww / 2 - 14, y0 = (FACADE.floors[3] + 0.0) * PXM, y1 = (FACADE.floors[3] + 2.5) * PXM;
  return [wx / 2048, y0 / 1024, (wx + ww + 28) / 2048, y1 / 1024];
}

export const SHOPS = [
  { name: 'CAFÉ DU COMMERCE', bg: '#5c1a1f', ink: '#f0d9a0', type: 'cafe' },
  { name: 'BOULANGERIE · PÂTISSERIE', bg: '#1f3b2e', ink: '#e8c873', type: 'bakery' },
  { name: 'PHARMACIE', bg: '#f2f2ee', ink: '#127a3e', type: 'pharma' },
  { name: '', bg: '#3a3d40', ink: '#fff', type: 'shutter' },
  { name: '', bg: '#20372c', ink: '#fff', type: 'door' },
  { name: 'MAISON LEMAIRE', bg: '#111111', ink: '#e6e0d0', type: 'boutique' },
  { name: 'TABAC · PRESSE', bg: '#1d2a4a', ink: '#f2e6c8', type: 'tabac' },
  { name: 'BRASSERIE DU NORD', bg: '#2a1b12', ink: '#f3cf86', type: 'cafe' },
];

// Ground-floor atlas: 4x2 cells, each 512x512 px covering 6.4 m x 4.6 m.
export function shopTextures(THREE) {
  let emissive;
  const color = canvas(2048, 1024, (ctx) => {
    emissive = canvas(2048, 1024, (ex) => { ex.fillStyle = '#000'; ex.fillRect(0, 0, 2048, 1024); });
    const ex = emissive.getContext('2d');
    SHOPS.forEach((shop, i) => {
      const r = rnd(500 + i * 31), x0 = (i % 4) * 512, y0 = Math.floor(i / 4) * 512, S = 512 / 4.6;
      limestone(ctx, x0, y0, 512, 512, r, [205, 190, 158]);
      // rusticated base: deep horizontal grooves
      ctx.fillStyle = 'rgba(90,75,55,0.55)'; for (let yy = y0 + 40; yy < y0 + 512; yy += 0.5 * S) ctx.fillRect(x0, yy, 512, 4);
      const fy = y0 + 0.25 * S, fh = 0.62 * S; // fascia
      const ox = x0 + 0.35 * S, ow = 512 - 0.7 * S, oy = fy + fh + 6, oh = y0 + 512 - oy - 0.1 * S;
      if (shop.type === 'door') {
        const dw = 2.9 * S, dx = x0 + 256 - dw / 2, dy = y0 + 0.35 * S;
        ctx.fillStyle = '#d6c4a0'; ctx.fillRect(dx - 16, dy - 16, dw + 32, 512);
        ctx.fillStyle = shop.bg; ctx.beginPath(); ctx.moveTo(dx, y0 + 512); ctx.lineTo(dx, dy + dw / 2); ctx.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); ctx.lineTo(dx + dw, y0 + 512); ctx.fill();
        ctx.strokeStyle = '#0c1a13'; ctx.lineWidth = 3; for (let k = 0; k < 6; k++) ctx.strokeRect(dx + 12 + (k % 2) * dw / 2, dy + dw / 2 + 20 + Math.floor(k / 2) * 90, dw / 2 - 24, 76);
        ctx.fillStyle = '#c9a54a'; ctx.beginPath(); ctx.arc(dx + dw / 2, dy + dw * 0.9, 7, 0, 7); ctx.fill();
        ctx.fillStyle = '#e9d9a6'; ctx.font = 'bold 30px serif'; ctx.textAlign = 'center'; ctx.fillText(String(12 + i * 7), dx + dw / 2, dy + 42);
        // side windows (lit concierge)
        glass(ctx, ex, x0 + 18, y0 + 2.0 * S, 0.7 * S, 1.6 * S, true, r, 3); glass(ctx, ex, x0 + 512 - 18 - 0.7 * S, y0 + 2.0 * S, 0.7 * S, 1.6 * S, false, r, 3);
        return;
      }
      if (shop.type === 'shutter') {
        ctx.fillStyle = '#6f7378'; ctx.fillRect(ox, fy, ow, y0 + 512 - fy);
        for (let yy = fy; yy < y0 + 512; yy += 9) { ctx.fillStyle = yy % 18 < 9 ? '#5b5f64' : '#7d8186'; ctx.fillRect(ox, yy, ow, 4); }
        ctx.fillStyle = 'rgba(30,30,30,0.6)'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('FERMÉ LE DIMANCHE', x0 + 256, fy + 0.9 * S);
        return;
      }
      // fascia sign board
      ctx.fillStyle = shop.bg; ctx.fillRect(ox - 8, fy, ow + 16, fh);
      ctx.strokeStyle = '#c8a95a'; ctx.lineWidth = 3; ctx.strokeRect(ox - 2, fy + 5, ow + 4, fh - 10);
      ctx.fillStyle = shop.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fs = 50; ctx.font = `bold ${fs}px serif`; while (ctx.measureText(shop.name).width > ow - 30 && fs > 14) { fs -= 2; ctx.font = `bold ${fs}px serif`; }
      ctx.fillText(shop.name, x0 + 256, fy + fh / 2 + 2);
      ex.fillStyle = shop.type === 'pharma' ? '#0d5a2b' : '#4a3a20'; ex.textAlign = 'center'; ex.textBaseline = 'middle'; ex.font = ctx.font; ex.fillText(shop.name, x0 + 256, fy + fh / 2 + 2);
      // shop window
      const warm = shop.type !== 'pharma';
      const g = ctx.createLinearGradient(0, oy, 0, oy + oh);
      g.addColorStop(0, warm ? '#ffcf85' : '#eaf6ee'); g.addColorStop(1, warm ? '#b55f22' : '#9cc6ad');
      ctx.fillStyle = g; ctx.fillRect(ox, oy, ow, oh);
      const ge = ex.createLinearGradient(0, oy, 0, oy + oh);
      ge.addColorStop(0, warm ? '#e0a85e' : '#b8d8c4'); ge.addColorStop(1, warm ? '#7a3a12' : '#4d7a60');
      ex.fillStyle = ge; ex.fillRect(ox, oy, ow, oh);
      // interior details
      if (shop.type === 'cafe') {
        ctx.fillStyle = '#3b2414'; ctx.fillRect(ox, oy + oh * 0.62, ow, oh * 0.38);
        ctx.fillStyle = '#b8bcc0'; ctx.fillRect(ox, oy + oh * 0.6, ow, 7);
        for (let k = 0; k < 18; k++) { ctx.fillStyle = ['#2f5d2a', '#6b2a1c', '#c9b07a', '#2c3e64'][k % 4]; ctx.fillRect(ox + 20 + k * (ow - 40) / 18, oy + oh * 0.2 + (k % 3) * 4, 9, 34); }
        ctx.fillStyle = 'rgba(40,20,10,0.55)'; for (let k = 0; k < 5; k++) { const px = ox + 40 + r() * (ow - 80); ctx.beginPath(); ctx.arc(px, oy + oh * 0.45, 13, 0, 7); ctx.fill(); ctx.fillRect(px - 15, oy + oh * 0.48, 30, oh * 0.2); }
      } else if (shop.type === 'bakery') {
        for (let k = 0; k < 3; k++) { ctx.fillStyle = '#7a5a33'; ctx.fillRect(ox, oy + oh * (0.32 + k * 0.22), ow, 6); for (let j = 0; j < 9; j++) { ctx.fillStyle = j % 2 ? '#c88a3d' : '#e0a650'; ctx.beginPath(); ctx.ellipse(ox + 30 + j * (ow - 60) / 8, oy + oh * (0.32 + k * 0.22) - 10, 22, 9, 0, 0, 7); ctx.fill(); } }
      } else if (shop.type === 'boutique') {
        for (let k = 0; k < 4; k++) { const px = ox + 60 + k * (ow - 120) / 3; ctx.fillStyle = ['#1a1a1a', '#7a1f2e', '#e8e2d2', '#2b3c5a'][k]; ctx.beginPath(); ctx.arc(px, oy + oh * 0.2, 12, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(px - 26, oy + oh * 0.92); ctx.lineTo(px - 14, oy + oh * 0.3); ctx.lineTo(px + 14, oy + oh * 0.3); ctx.lineTo(px + 26, oy + oh * 0.92); ctx.fill(); }
      } else if (shop.type === 'pharma') {
        ctx.fillStyle = '#ffffff'; for (let k = 0; k < 4; k++) ctx.fillRect(ox, oy + oh * (0.25 + k * 0.2), ow, 5);
        for (let k = 0; k < 30; k++) { ctx.fillStyle = ['#d8e8f0', '#f0d0d8', '#ffffff', '#c8e0c0'][k % 4]; ctx.fillRect(ox + 10 + (k % 10) * (ow - 20) / 10, oy + oh * (0.1 + Math.floor(k / 10) * 0.2), 22, 30); }
      } else if (shop.type === 'tabac') {
        for (let k = 0; k < 24; k++) { ctx.fillStyle = ['#c23a2b', '#f1f1f1', '#2d5aa0', '#f2c230', '#1c1c1c'][k % 5]; ctx.fillRect(ox + 10 + (k % 12) * (ow - 20) / 12, oy + oh * (0.2 + Math.floor(k / 12) * 0.32), 24, 40); }
      }
      // mullions + door
      ctx.fillStyle = shop.bg; for (let k = 1; k < 4; k++) ctx.fillRect(ox + k * ow / 4 - 4, oy, 8, oh);
      ctx.fillRect(ox, oy + oh - 26, ow, 26);
      ex.fillStyle = '#000'; for (let k = 1; k < 4; k++) ex.fillRect(ox + k * ow / 4 - 4, oy, 8, oh); ex.fillRect(ox, oy + oh - 26, ow, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(ox + 8, oy, ow * 0.12, oh);
    });
  });
  const map = new THREE.CanvasTexture(color); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const em = new THREE.CanvasTexture(emissive); em.colorSpace = THREE.SRGBColorSpace; em.anisotropy = 8;
  return { map, emissiveMap: em };
}
export function shopUV(i) { const c = i % 4, r = Math.floor(i / 4); return [c / 4, 1 - (r + 1) / 2, (c + 1) / 4, 1 - r / 2]; }

export function stoneTexture(THREE) {
  const c = canvas(512, 512, (ctx) => { const r = rnd(9); limestone(ctx, 0, 0, 512, 512, r, [210, 196, 166]); ashlar(ctx, 0, 0, 512, 512, 64, r); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function zincTexture(THREE) {
  const c = canvas(256, 256, (ctx) => {
    const r = rnd(4); ctx.fillStyle = '#7d878f'; ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) { const k = 120 + r() * 25; ctx.fillStyle = `rgb(${k - 8},${k},${k + 8})`; ctx.fillRect(x + 3, 0, 26, 256); ctx.fillStyle = '#a9b3ba'; ctx.fillRect(x, 0, 3, 256); ctx.fillStyle = '#4a5258'; ctx.fillRect(x + 29, 0, 3, 256); }
    for (let i = 0; i < 400; i++) { ctx.fillStyle = `rgba(40,45,50,${r() * 0.15})`; ctx.fillRect(r() * 256, r() * 256, 2, 6 + r() * 20); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// Wrought-iron balcony railing, 1 m x 1 m tile with alpha.
export function railingTexture(THREE) {
  const c = canvas(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256); ctx.strokeStyle = '#000'; ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 256, 16); ctx.fillRect(0, 236, 256, 20); ctx.fillRect(0, 196, 256, 7);
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 7, 256);
    ctx.lineWidth = 6;
    for (let x = 16; x < 256; x += 64) {
      ctx.beginPath(); ctx.arc(x + 16, 60, 24, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 8, 196); ctx.bezierCurveTo(x - 8, 120, x + 40, 140, x + 16, 88); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 40, 196); ctx.bezierCurveTo(x + 40, 120, x - 8, 140, x + 16, 88); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 16, 160, 10, 0, 7); ctx.fill();
    }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export const AWNINGS = [
  { name: 'CAFÉ DU COMMERCE', bg: '#7a1c22', ink: '#f6e7c4' },
  { name: 'BRASSERIE DU NORD', bg: '#1d4a35', ink: '#f2dca0' },
  { name: 'LE ZINC · BAR TABAC', bg: '#8a1e1e', ink: '#ffffff' },
  { name: 'CAFÉ DE LA PAIX', bg: '#14304f', ink: '#f2e2b8' },
  { name: 'LE SAINT-GERMAIN', bg: '#6b1530', ink: '#f6e7c4' },
  { name: 'BISTROT DES AMIS', bg: '#2b4d24', ink: '#f6e7c4' },
  { name: 'CAFÉ CRÈME', bg: '#9a6a1e', ink: '#2a1a0a' },
];
// Awning atlas: rows 0..6 valance lettering (1024x128), row 7 plain canvas fabric.
export function awningTexture(THREE) {
  const c = canvas(1024, 1024, (ctx) => {
    AWNINGS.forEach((a, i) => {
      const y = i * 128; ctx.fillStyle = a.bg; ctx.fillRect(0, y, 1024, 128);
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < 1024; x += 64) { ctx.beginPath(); ctx.moveTo(x, y + 104); ctx.quadraticCurveTo(x + 32, y + 140, x + 64, y + 104); ctx.lineTo(x + 64, y + 128); ctx.lineTo(x, y + 128); ctx.fill(); }
      ctx.fillStyle = a.ink; ctx.font = 'bold 64px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a.name, 512, y + 58); ctx.fillRect(40, y + 10, 944, 3); ctx.fillRect(40, y + 98, 944, 3);
    });
    const y = 896; ctx.fillStyle = '#e8e0d0'; ctx.fillRect(0, y, 1024, 128);
    for (let x = 0; x < 1024; x += 4) { ctx.fillStyle = `rgba(0,0,0,${0.04 + (x % 16 === 0 ? 0.06 : 0)})`; ctx.fillRect(x, y, 2, 128); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function awningUV(i) { return [0, 1 - (i + 1) / 8, 1, 1 - i / 8]; }
export const FABRIC_UV = [0, 0, 1, 1 / 8];

// Morris column poster drum: wraps once around a cylinder (u = angle).
export function morrisTexture(THREE) {
  const posters = [
    { t: 'OPÉRA', s: 'CARMEN · BIZET', bg: '#7d1420', ink: '#f3dfb0' },
    { t: 'ORANGINA', s: 'SECOUEZ-MOI !', bg: '#0f4fa8', ink: '#ff9a1a' },
    { t: 'THÉÂTRE', s: 'DU CHÂTELET', bg: '#1d1d1d', ink: '#e8c46a' },
    { t: "L'ORÉAL", s: 'PARIS', bg: '#d8c7a6', ink: '#1a1a1a' },
    { t: 'MOULIN ROUGE', s: 'FÉERIE', bg: '#b3121f', ink: '#ffe9b0' },
    { t: 'CINÉMA', s: 'LA NUIT AMÉRICAINE', bg: '#20324c', ink: '#f4f0e0' },
  ];
  const c = canvas(1536, 512, (ctx) => {
    ctx.fillStyle = '#ece4d0'; ctx.fillRect(0, 0, 1536, 512);
    posters.forEach((p, i) => {
      const x = i * 256 + 8; ctx.fillStyle = p.bg; ctx.fillRect(x, 14, 240, 484);
      ctx.fillStyle = p.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fs = 54; ctx.font = `bold ${fs}px serif`; while (ctx.measureText(p.t).width > 220) { fs -= 2; ctx.font = `bold ${fs}px serif`; }
      ctx.fillText(p.t, x + 120, 110);
      ctx.font = 'bold 22px sans-serif'; ctx.fillText(p.s, x + 120, 170);
      ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(x + 120, 330, 70, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = p.bg; ctx.font = 'bold 30px serif'; ctx.fillText(['★', '●', '♪', '◆', '❦', '▲'][i], x + 120, 332);
      ctx.fillStyle = p.ink; ctx.font = '18px sans-serif'; ctx.fillText('PARIS · 2026', x + 120, 470);
    });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// Misc sign atlas (512x512): rows of 512x128 cells.
// 0 METROPOLITAIN, 1 PHARMACIE cross (left half) / TABAC carotte (right half), 2 HÔTEL, 3 Paris street plate
export function signTexture(THREE) {
  const c = canvas(1024, 512, (ctx) => {
    // METROPOLITAIN (Guimard lettering: dark green on cream-yellow)
    let g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#f2e6a8'); g.addColorStop(1, '#d8c470');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 128);
    ctx.strokeStyle = '#21402b'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 1012, 116);
    ctx.fillStyle = '#1f3d2a'; ctx.font = 'italic bold 84px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('METROPOLITAIN', 512, 68);
    // PHARMACIE green cross
    ctx.fillStyle = '#062010'; ctx.fillRect(0, 128, 256, 256);
    ctx.fillStyle = '#2bff7a'; ctx.fillRect(96, 148, 64, 216); ctx.fillRect(20, 224, 216, 64);
    ctx.fillStyle = '#b6ffd0'; ctx.fillRect(112, 164, 32, 184); ctx.fillRect(36, 240, 184, 32);
    // TABAC carotte (red diamond lozenge)
    ctx.fillStyle = '#d0251c'; ctx.beginPath(); ctx.moveTo(384, 136); ctx.lineTo(500, 256); ctx.lineTo(384, 376); ctx.lineTo(268, 256); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 46px sans-serif'; ctx.fillText('TABAC', 384, 258);
    // HÔTEL vertical sign (two lines)
    ctx.fillStyle = '#16233d'; ctx.fillRect(512, 128, 512, 128); ctx.fillStyle = '#f5d98a'; ctx.font = 'bold 76px serif'; ctx.fillText('HÔTEL ★★★', 768, 194);
    ctx.fillStyle = '#5e1420'; ctx.fillRect(512, 256, 512, 128); ctx.fillStyle = '#f6e6c0'; ctx.font = 'bold 70px serif'; ctx.fillText('RESTAURANT', 768, 322);
    // street name plate (blue enamel)
    ctx.fillStyle = '#16327a'; ctx.fillRect(0, 384, 1024, 128); ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 8; ctx.strokeRect(10, 394, 1004, 108);
    ctx.fillStyle = '#eef2f8'; ctx.font = 'bold 48px sans-serif'; ctx.fillText('8e Arr.  BOULEVARD HAUSSMANN', 512, 450);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const SIGN_UV = {
  metro: [0, 0.75, 1, 1], cross: [0, 0.25, 0.25, 0.75], tabac: [0.25, 0.25, 0.5, 0.75],
  hotel: [0.5, 0.5, 1, 0.75], resto: [0.5, 0.25, 1, 0.5], plate: [0, 0, 1, 0.25],
};

export function glowTexture(THREE) {
  const c = canvas(128, 128, (ctx) => { const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); });
  return new THREE.CanvasTexture(c);
}

// Eiffel lattice: girders + X bracing, alpha.
export function latticeTexture(THREE) {
  const c = canvas(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 22, 256); ctx.fillRect(234, 0, 22, 256); ctx.fillRect(0, 0, 256, 10); ctx.fillRect(0, 124, 256, 8);
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(22, 10); ctx.lineTo(234, 124); ctx.moveTo(234, 10); ctx.lineTo(22, 124); ctx.moveTo(22, 132); ctx.lineTo(234, 256); ctx.moveTo(234, 132); ctx.lineTo(22, 256); ctx.stroke();
    ctx.lineWidth = 3; for (let x = 22; x < 234; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 13, 10); ctx.stroke(); }
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function paveTexture(THREE) {
  const c = canvas(256, 256, (ctx) => {
    const r = rnd(77); ctx.fillStyle = '#5d5a55'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) { const k = 80 + r() * 30; ctx.fillStyle = `rgb(${k},${k - 3},${k - 8})`; ctx.fillRect(x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30); }
    for (let i = 0; i < 600; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.15})`; ctx.fillRect(r() * 256, r() * 256, 2, 2); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function cobbleTexture(THREE) {
  const c = canvas(256, 256, (ctx) => {
    const r = rnd(78); ctx.fillStyle = '#2e2b28'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) { const k = 70 + r() * 40; ctx.fillStyle = `rgb(${k},${k - 4},${k - 10})`; ctx.beginPath(); ctx.ellipse(x + 8 + ((y / 16) % 2) * 4, y + 8, 7, 6.5, 0, 0, 7); ctx.fill(); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export function waterTexture(THREE) {
  const c = canvas(512, 512, (ctx) => {
    const r = rnd(5); ctx.fillStyle = '#0a141c'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const y = r() * 512, x = r() * 512, w = 10 + r() * 50; ctx.fillStyle = r() < 0.2 ? `rgba(255,190,110,${0.15 + r() * 0.35})` : `rgba(120,150,180,${0.05 + r() * 0.12})`; ctx.fillRect(x, y, w, 1.5); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export { hash };

// Distant Paris skyline (replaces the core's generic high-rise ring): low zinc
// roofline with chimneys, plus Sacré-Cœur on Montmartre, Invalides, Panthéon,
// Notre-Dame, Tour Montparnasse and the La Défense cluster — each only once.
export function parisSkylineTexture(T, k) {
  const W = 4096, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); let sd = 7 + k * 13; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const sc = k ? 0.68 : 1, base = H, body = k ? '#20222c' : '#2a2b34', roof = k ? '#2b2f3a' : '#3a3f4a';
  const win = (x0, y0, w, h, p) => { for (let yy = y0 + 2; yy < y0 + h - 2; yy += 3) for (let xx = x0 + 1; xx < x0 + w - 1; xx += 3) if (r() < p) { x.fillStyle = r() < 0.7 ? '#f2b964' : '#f6dca0'; x.fillRect(xx, yy, 1, 1); } };
  // continuous roofline
  for (let px = 0; px < W;) {
    const w = 10 + r() * 26, h = (18 + r() * 12) * sc, mh = (5 + r() * 4) * sc;
    x.fillStyle = body; x.fillRect(px, base - h, w + 1, h); win(px, base - h, w, h, k ? 0.12 : 0.22);
    x.fillStyle = roof; x.beginPath(); x.moveTo(px, base - h); x.lineTo(px + 2, base - h - mh); x.lineTo(px + w - 2, base - h - mh); x.lineTo(px + w, base - h); x.fill();
    if (r() < 0.6) { x.fillStyle = body; x.fillRect(px + r() * (w - 3), base - h - mh - 3 * sc, 2, 3 * sc); }
    px += w;
  }
  const dome = (cx, by, rw, rh, drum, col = '#3d414c', gilt = false) => {
    x.fillStyle = body; x.fillRect(cx - rw * 1.4, by - drum * 0.4, rw * 2.8, drum * 0.4);
    x.fillStyle = col; x.fillRect(cx - rw * 0.9, by - drum, rw * 1.8, drum * 0.6);
    x.beginPath(); x.ellipse(cx, by - drum, rw, rh, 0, Math.PI, 0); x.fill();
    x.fillStyle = gilt ? '#c79a4a' : col; x.fillRect(cx - 1, by - drum - rh - 10 * sc, 2, 10 * sc);
    if (gilt) { x.strokeStyle = 'rgba(230,180,90,.7)'; x.lineWidth = 1; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(cx + i * rw / 4, by - drum); x.quadraticCurveTo(cx + i * rw / 7, by - drum - rh, cx, by - drum - rh); x.stroke(); } }
  };
  const s = (f) => Math.round(f * W) + k * 1300;
  const wrap = (v) => ((v % W) + W) % W;
  // Montmartre hill + Sacré-Cœur (white, floodlit)
  { const cx = wrap(s(0.12)); x.fillStyle = body; x.beginPath(); x.moveTo(cx - 260, base - 24 * sc); x.quadraticCurveTo(cx, base - 150 * sc, cx + 260, base - 24 * sc); x.fill(); win(cx - 150, base - 100 * sc, 300, 70 * sc, 0.15);
    const by = base - 128 * sc; x.fillStyle = '#d9d2c2'; x.fillRect(cx - 38 * sc, by - 30 * sc, 76 * sc, 30 * sc);
    for (const [dx, rw, rh, dr] of [[0, 15, 22, 34], [-26, 7, 10, 18], [26, 7, 10, 18]]) { x.fillStyle = '#e8e2d4'; x.fillRect(cx + dx * sc - rw * sc * 0.9, by - dr * sc, rw * sc * 1.8, dr * sc); x.beginPath(); x.ellipse(cx + dx * sc, by - dr * sc, rw * sc, rh * sc, 0, Math.PI, 0); x.fill(); }
    x.fillStyle = '#e8e2d4'; x.fillRect(cx + 34 * sc, by - 70 * sc, 8 * sc, 70 * sc); x.fillRect(cx - 1, by - 64 * sc, 2, 10 * sc); }
  dome(wrap(s(0.33)), base - 26 * sc, 16 * sc, 22 * sc, 42 * sc, '#4a4436', true);   // Invalides (gilded)
  dome(wrap(s(0.47)), base - 26 * sc, 14 * sc, 16 * sc, 44 * sc, '#545966');         // Panthéon
  { const cx = wrap(s(0.56)); x.fillStyle = '#5a5850'; x.fillRect(cx - 22 * sc, base - 66 * sc, 15 * sc, 46 * sc); x.fillRect(cx + 7 * sc, base - 66 * sc, 15 * sc, 46 * sc); x.fillRect(cx - 22 * sc, base - 40 * sc, 44 * sc, 20 * sc); x.fillRect(cx + 40 * sc, base - 90 * sc, 2, 50 * sc); x.fillRect(cx + 20 * sc, base - 30 * sc, 70 * sc, 10 * sc); } // Notre-Dame
  { const cx = wrap(s(0.71)), w = 26 * sc, h = 200 * sc; x.fillStyle = '#1b1d24'; x.fillRect(cx - w / 2, base - h, w, h); for (let yy = base - h + 4; yy < base - 20; yy += 4) for (let xx = cx - w / 2 + 2; xx < cx + w / 2 - 1; xx += 3) if (r() < 0.35) { x.fillStyle = '#d8d8c8'; x.fillRect(xx, yy, 1, 2); } x.fillStyle = '#ff3a2a'; x.fillRect(cx - 1, base - h - 3, 2, 2); } // Montparnasse
  { const cx = wrap(s(0.88)); for (let i = 0; i < 14; i++) { const w = (10 + r() * 16) * sc, h = (60 + r() * 120) * sc * 0.75, px = cx - 160 * sc + i * 23 * sc; x.fillStyle = i === 6 ? '#262a33' : '#1d2028'; x.fillRect(px, base - h, w, h); win(px, base - h, w, h, 0.3); } x.strokeStyle = '#3a3e48'; x.lineWidth = 3; x.strokeRect(cx - 18 * sc, base - 60 * sc, 36 * sc, 40 * sc); } // La Défense + Grande Arche
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = T.RepeatWrapping; return tex;
}
