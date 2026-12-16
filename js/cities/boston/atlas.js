// Procedural canvas atlases for Boston: facades, shopfronts, plain material tiles, street-furniture sprites.
export class Atlas {
  constructor(W, H, { alpha = false, emissive = true } = {}) {
    this.W = W; this.H = H; this.alpha = alpha; this.regions = {};
    this.c = mk(W, H); this.g = this.c.getContext('2d');
    if (!alpha) { this.g.fillStyle = '#808080'; this.g.fillRect(0, 0, W, H); }
    if (emissive) { this.ec = mk(W, H); this.e = this.ec.getContext('2d'); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, W, H); }
  }
  add(name, x, y, w, h, inset = 1.5) { this.regions[name] = [x, y, w, h, inset]; return name; }
  // uv rect [u0,v0,u1,v1] (v up), optional sub-rect in 0..1 fractions of the region
  uv(name, fx0 = 0, fy0 = 0, fx1 = 1, fy1 = 1) {
    const r = this.regions[name]; if (!r) throw new Error('atlas region ' + name);
    const [x, y, w, h, i] = r; const W = this.W, H = this.H;
    const X0 = x + i + (w - 2 * i) * fx0, X1 = x + i + (w - 2 * i) * fx1;
    const Y0 = y + h - i - (h - 2 * i) * fy0, Y1 = y + h - i - (h - 2 * i) * fy1; // fy measured from bottom
    return [X0 / W, 1 - Y0 / H, X1 / W, 1 - Y1 / H];
  }
  textures(THREE, renderer = null) {
    const t = c => {
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.needsUpdate = true; return tx;
    };
    return { map: t(this.c), emissive: this.ec ? t(this.ec) : null };
  }
}
function mk(w, h) {
  if (typeof OffscreenCanvas !== 'undefined' && false) return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
export const hex = (h, k = 1) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255 * k, ((n >> 8) & 255) / 255 * k, (n & 255) / 255 * k]; };
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
const shade = (h, k, rnd = 0, R = Math.random) => { const [r, g, b] = hex(h); const j = 1 + (R() - 0.5) * rnd; return rgb(r * 255 * k * j, g * 255 * k * j, b * 255 * k * j); };

// ---------- surface painters ----------
export function paintBrick(g, x, y, w, h, base, R, bw = 14, bh = 5, mortar = '#6d625a') {
  g.fillStyle = mortar; g.fillRect(x, y, w, h);
  for (let j = 0, yy = y; yy < y + h; j++, yy += bh) {
    const off = (j % 2) * bw / 2;
    for (let xx = x - off; xx < x + w; xx += bw) {
      g.fillStyle = shade(base, 1, 0.32, R);
      const x0 = Math.max(x, xx + 0.6), x1 = Math.min(x + w, xx + bw - 0.6);
      if (x1 > x0) g.fillRect(x0, yy + 0.6, x1 - x0, Math.min(bh - 1.1, y + h - yy - 0.6));
    }
  }
}
export function paintStone(g, x, y, w, h, base, R, cw = 40, ch = 16, joint = 'rgba(0,0,0,0.25)') {
  g.fillStyle = base; g.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 30; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + R() * 0.05})`; g.fillRect(x + R() * w, y + R() * h, 1 + R() * 3, 1 + R() * 3); }
  g.fillStyle = joint;
  for (let j = 0, yy = y; yy < y + h; j++, yy += ch) {
    g.fillRect(x, yy, w, 1);
    const off = (j % 2) * cw / 2; for (let xx = x - off; xx < x + w; xx += cw) if (xx > x) g.fillRect(xx, yy, 1, ch);
  }
}
function noise(g, x, y, w, h, R, n = 400, a = 0.06) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${a * R()})`; g.fillRect(x + R() * w, y + R() * h, 1 + R() * 4, 1 + R() * 2); }
}
function wall(g, x, y, w, h, st, R) {
  if (st.wallType === 'brick') paintBrick(g, x, y, w, h, st.wall, R, st.bw || 12, st.bh || 4, st.mortar || '#5e554e');
  else if (st.wallType === 'stone') paintStone(g, x, y, w, h, st.wall, R, st.cw || 36, st.ch || 12);
  else if (st.wallType === 'clap') { g.fillStyle = st.wall; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let yy = y; yy < y + h; yy += 4) g.fillRect(x, yy, w, 1); }
  else { g.fillStyle = st.wall; g.fillRect(x, y, w, h); noise(g, x, y, w, h, R, w * h / 60, 0.05); }
}

const WARM = ['#ffd08a', '#ffc778', '#ffdca6', '#f7b56a', '#ffe7c0', '#ffbf70'];
const COOL = ['#cfe0ff', '#b8ccff', '#e8f0ff'];
// A window with panes, frame, sill/lintel; lit -> emissive drawn too
function windowAt(A, x, y, w, h, st, R, lit, arch = false, glow = null) {
  const g = A.g, e = A.e;
  const trim = st.trim || '#d8d0c0', frameC = st.frame || '#e8e4da';
  if (st.lintel !== false) { g.fillStyle = trim; g.fillRect(x - 3, y - 4, w + 6, 4); }
  g.fillStyle = trim; g.fillRect(x - 2, y + h, w + 4, 3);
  const path = gg => {
    gg.beginPath();
    if (arch) { gg.moveTo(x, y + h); gg.lineTo(x, y + w / 2); gg.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); gg.lineTo(x + w, y + h); gg.closePath(); }
    else gg.rect(x, y, w, h);
  };
  g.fillStyle = frameC; path(g); g.fill();
  const ix = x + 1.5, iy = y + 1.5, iw = w - 3, ih = h - 3;
  let col = glow || (R() < 0.12 ? R.pick(COOL) : R.pick(WARM));
  g.save(); path(g); g.clip();
  if (lit) {
    const gr = g.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, col); gr.addColorStop(1, shade(col, 0.6));
    g.fillStyle = gr; g.fillRect(ix, iy, iw, ih);
    if (R() < 0.6) { g.fillStyle = 'rgba(90,50,30,0.55)'; const cw = iw * (0.15 + R() * 0.25); g.fillRect(ix, iy, cw, ih); g.fillRect(ix + iw - cw * (0.5 + R()), iy, iw, ih); }
    if (R() < 0.25) { g.fillStyle = 'rgba(40,25,20,0.6)'; g.fillRect(ix + iw * R() * 0.6, iy + ih * 0.35, iw * 0.18, ih * 0.65); }
  } else {
    const gr = g.createLinearGradient(ix, iy, ix + iw, iy + ih); gr.addColorStop(0, '#2a3442'); gr.addColorStop(0.5, '#121821'); gr.addColorStop(1, '#1f2732');
    g.fillStyle = gr; g.fillRect(ix, iy, iw, ih);
    if (R() < 0.5) { g.fillStyle = 'rgba(200,190,170,0.18)'; g.fillRect(ix, iy, iw, ih * 0.3); }
  }
  g.restore();
  // muntins
  g.fillStyle = frameC; const panes = st.panes || 2;
  g.fillRect(ix, iy + ih * 0.5 - 1, iw, 2);
  if (panes >= 4) for (let k = 1; k < 3; k++) g.fillRect(ix + iw * k / 3 - 0.5, iy, 1, ih);
  else g.fillRect(ix + iw / 2 - 0.5, iy, 1, ih);
  if (panes >= 6) { g.fillRect(ix, iy + ih * 0.25, iw, 1); g.fillRect(ix, iy + ih * 0.75, iw, 1); }
  if (lit && e) {
    e.save(); path(e); e.clip();
    e.fillStyle = col; e.globalAlpha = 0.55 + R() * 0.45; e.fillRect(ix, iy, iw, ih);
    e.globalAlpha = 1; e.fillStyle = '#000'; e.fillRect(ix, iy + ih * 0.5 - 1, iw, 2); e.fillRect(ix + iw / 2 - 0.5, iy, 1, ih);
    e.restore();
  }
  if (st.shutters) { g.fillStyle = st.shutters; g.fillRect(x - 7, y, 5, h); g.fillRect(x + w + 2, y, 5, h); }
}

// ---------- facade styles ----------
// Each facade slot: 4 bays x 8 floors (64 px each).
export const FACADES = [
  { id: 'brownstone', wallType: 'stone', wall: '#6b4436', trim: '#7d5444', frame: '#2b211c', panes: 2, lit: 0.42, stoop: true, cw: 64, ch: 11 },
  { id: 'brownstone2', wallType: 'stone', wall: '#5c3a2f', trim: '#6e4a3c', frame: '#e6dfd2', panes: 2, lit: 0.38, stoop: true, cw: 64, ch: 11 },
  { id: 'redbrick', wallType: 'brick', wall: '#8a3b2a', trim: '#d9d0c0', frame: '#efe9df', panes: 6, lit: 0.4, stoop: true },
  { id: 'redbrick2', wallType: 'brick', wall: '#7a3426', trim: '#3a2a22', frame: '#1d1a18', panes: 2, lit: 0.45, stoop: true },
  { id: 'darkbrick', wallType: 'brick', wall: '#5f2b22', trim: '#c8bba4', frame: '#f2ede2', panes: 6, lit: 0.36, stoop: true, shutters: '#1b1f1c' },
  { id: 'beaconhill', wallType: 'brick', wall: '#93422c', trim: '#ece6da', frame: '#f4f1ea', panes: 6, lit: 0.5, stoop: true, shutters: '#14201a' },
  { id: 'limestone', wallType: 'stone', wall: '#c9bea6', trim: '#b2a68c', frame: '#2a2a28', panes: 2, lit: 0.5, cw: 48, ch: 16 },
  { id: 'lightbrick', wallType: 'brick', wall: '#c4a57e', trim: '#ddd3bf', frame: '#3b3530', panes: 2, lit: 0.45, mortar: '#8f8170' },
  { id: 'buffbrick', wallType: 'brick', wall: '#b98a5e', trim: '#d8cbb1', frame: '#2e2a26', panes: 4, lit: 0.48, mortar: '#7d6d5d' },
  { id: 'harvard', wallType: 'brick', wall: '#8e3a28', trim: '#ece4d4', frame: '#f5f2ea', panes: 6, lit: 0.55, shutters: false, stoop: false },
  { id: 'harvard2', wallType: 'brick', wall: '#7c3326', trim: '#e3dccb', frame: '#f5f2ea', panes: 6, lit: 0.45, stoop: false },
  { id: 'granite', wallType: 'stone', wall: '#8f8f8a', trim: '#a9a9a2', frame: '#202224', panes: 2, lit: 0.55, cw: 50, ch: 18 },
  { id: 'office', wallType: 'smooth', wall: '#8c877c', trim: '#6f6b63', frame: '#1c1e20', panes: 1, lit: 0.6, wide: true },
  { id: 'glass', glass: true, wall: '#1a2a3a', lit: 0.45 },
  { id: 'glassblue', glass: true, wall: '#203a55', lit: 0.3 },
  { id: 'prudential', pru: true, wall: '#9a9a94', lit: 0.5 },
  { id: 'rear', wallType: 'brick', wall: '#7b3a2c', trim: '#5f4b40', frame: '#2a2420', panes: 2, lit: 0.32, sparse: true, fireEsc: true },
  { id: 'rear2', wallType: 'brick', wall: '#6a3227', trim: '#56463c', frame: '#2a2420', panes: 2, lit: 0.28, sparse: true },
  { id: 'fenway', wallType: 'brick', wall: '#7d3223', trim: '#9a4a33', frame: '#1e3b2b', panes: 1, lit: 0.0, arch: true, fenway: true },
  { id: 'hotelcomm', wallType: 'stone', wall: '#d0c3a6', trim: '#bcae90', frame: '#2a2622', panes: 2, lit: 0.62, cw: 44, ch: 14 },
  { id: 'mit', wallType: 'stone', wall: '#d6cfbd', trim: '#c4bca8', frame: '#3a3a3a', panes: 4, lit: 0.55, cw: 50, ch: 16 },
  { id: 'cambridge', wallType: 'brick', wall: '#9a5138', trim: '#cfc5b2', frame: '#2c2925', panes: 2, lit: 0.5 },
  { id: 'clapboard', wallType: 'clap', wall: '#d7d0bf', trim: '#f2eee5', frame: '#f3f0ea', panes: 6, lit: 0.5, shutters: '#2a3a2a' },
  { id: 'bucampus', wallType: 'stone', wall: '#a89a82', trim: '#c2b79f', frame: '#2a2622', panes: 2, lit: 0.55, cw: 44, ch: 14 },
];
export const MANSARD = ['mansard_slate', 'mansard_copper'];

function drawFacade(A, ox, oy, st, R) {
  const g = A.g, e = A.e, W = 256, H = 512, C = 64;
  if (st.glass || st.pru) {
    g.fillStyle = st.wall; g.fillRect(ox, oy, W, H);
    const rows = st.pru ? 16 : 24, cols = st.pru ? 10 : 12;
    for (let j = 0; j < rows; j++) {
      const floorLit = R() < st.lit; const y = oy + j * H / rows;
      for (let i = 0; i < cols; i++) {
        const x = ox + i * W / cols, w = W / cols, h = H / rows;
        if (st.pru) {
          g.fillStyle = '#a6a59d'; g.fillRect(x, y, w, h);
          const lit = floorLit ? R() < 0.7 : R() < 0.15;
          g.fillStyle = lit ? '#efe3c4' : '#262b31'; g.fillRect(x + 3, y + h * 0.35, w - 6, h * 0.5);
          if (lit) { e.fillStyle = R() < 0.6 ? '#f4ead2' : '#d8e4ff'; e.globalAlpha = 0.55 + R() * 0.4; e.fillRect(x + 3, y + h * 0.35, w - 6, h * 0.5); e.globalAlpha = 1; }
        } else {
          const lit = floorLit ? R() < 0.55 : R() < 0.06;
          const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, shade(st.wall, 1.4)); gr.addColorStop(1, shade(st.wall, 0.8));
          g.fillStyle = lit ? '#cfd8e0' : gr; g.fillRect(x + 0.5, y + 0.5, w - 1, h - 1);
          if (lit) { e.fillStyle = R() < 0.7 ? '#dfe8f4' : '#f4e6c8'; e.globalAlpha = 0.35 + R() * 0.4; e.fillRect(x + 0.5, y + 0.5, w - 1, h - 1); e.globalAlpha = 1; }
        }
      }
      if (!st.pru) { g.fillStyle = 'rgba(150,170,190,0.55)'; g.fillRect(ox, y, W, 1.5); }
    }
    if (!st.pru) { g.fillStyle = 'rgba(160,180,200,0.4)'; for (let i = 0; i <= cols; i++) g.fillRect(ox + i * W / cols - 0.5, oy, 1, H); }
    return;
  }
  wall(g, ox, oy, W, H, st, R);
  for (let f = 0; f < 8; f++) {
    const y = oy + H - (f + 1) * C; const floorLit = R() < 0.25;
    // string course every other floor
    if (st.wallType !== 'clap' && f % 3 === 0) { g.fillStyle = st.trim; g.globalAlpha = 0.55; g.fillRect(ox, y + C - 2, W, 2); g.globalAlpha = 1; }
    for (let b = 0; b < 4; b++) {
      const x = ox + b * C;
      if (st.sparse && R() < 0.35) continue;
      const lit = R() < st.lit || (floorLit && R() < 0.5);
      if (f === 0 && st.stoop && b === 0) {
        // entry: arched doorway with lit transom
        const dw = 26, dh = 46, dx = x + (C - dw) / 2, dy = y + C - dh;
        g.fillStyle = st.trim; g.fillRect(dx - 4, dy - 6, dw + 8, dh + 6);
        g.fillStyle = '#ffcf86'; g.beginPath(); g.arc(dx + dw / 2, dy + 8, dw / 2, Math.PI, 0); g.fill();
        e.fillStyle = '#ffc070'; e.beginPath(); e.arc(dx + dw / 2, dy + 8, dw / 2, Math.PI, 0); e.fill();
        g.fillStyle = R() < 0.5 ? '#1a1412' : '#2c1c14'; g.fillRect(dx + 2, dy + 9, dw - 4, dh - 9);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(dx + 5, dy + 13, dw / 2 - 6, 14); g.fillRect(dx + dw / 2 + 1, dy + 13, dw / 2 - 6, 14);
        g.fillStyle = '#c9a54e'; g.fillRect(dx + dw - 7, dy + 28, 2, 2);
        continue;
      }
      if (st.fenway) {
        if (f === 0 || f === 1) { const w = 44, h = 100; if (f === 0) windowAt(A, x + 10, y - 40, w, h, st, R, false, true); continue; }
        if (f <= 3) { windowAt(A, x + 12, y + 10, 40, 44, st, R, false, true); continue; }
        continue;
      }
      const ww = st.wide ? 48 : (st.panes >= 6 ? 24 : 26), wh = st.wide ? 34 : 40;
      windowAt(A, x + (C - ww) / 2, y + 12, ww, wh, st, R, lit, st.arch && f === 0);
      if (st.fireEsc && b === 1 && f > 0) { g.fillStyle = '#161616'; g.fillRect(x - 6, y + C - 6, C + 12, 2); for (let k = 0; k < 12; k++) g.fillRect(x - 6 + k * 6.5, y + C - 18, 1, 12); g.fillRect(x - 6, y + C - 18, C + 12, 1); }
    }
  }
  noise(g, ox, oy, W, H, R, 600, 0.05);
  // grime gradient at top/bottom
  const gr = g.createLinearGradient(0, oy, 0, oy + H); gr.addColorStop(0, 'rgba(0,0,0,0.15)'); gr.addColorStop(0.9, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.2)');
  g.fillStyle = gr; g.fillRect(ox, oy, W, H);
}

function drawMansard(A, ox, oy, slate, R) {
  const g = A.g, e = A.e, W = 256, H = 512, C = 64;
  const base = slate ? '#3d3f45' : '#4f7a6c';
  g.fillStyle = base; g.fillRect(ox, oy, W, H);
  for (let yy = oy; yy < oy + H; yy += 5) for (let xx = ox - ((yy / 5) % 2) * 4; xx < ox + W; xx += 8) {
    g.fillStyle = shade(base, 1, 0.35, R); g.beginPath(); g.arc(xx + 4, yy + 2, 4, 0, Math.PI); g.fill();
  }
  for (let f = 0; f < 8; f++) for (let b = 0; b < 4; b++) {
    const x = ox + b * C, y = oy + H - (f + 1) * C;
    g.fillStyle = '#e2dccf'; g.fillRect(x + 18, y + 14, 28, 44); g.beginPath(); g.moveTo(x + 14, y + 16); g.lineTo(x + 32, y + 4); g.lineTo(x + 50, y + 16); g.fill();
    windowAt(A, x + 22, y + 20, 20, 32, { trim: '#e2dccf', frame: '#f0ebe2', panes: 2, lintel: false }, R, R < 0.4);
  }
}

const SHOPS = [
  { n: "DUNKIN'", band: '#ffffff', ink: '#f26a21', ink2: '#e11383', font: '900 64px Arial Black, Arial, sans-serif', inside: '#fff2dc', awn: null },
  { n: 'CVS pharmacy', band: '#ffffff', ink: '#cc0000', font: 'bold 54px Arial, sans-serif', inside: '#f4f6ff' },
  { n: 'LEGAL SEA FOODS', band: '#14253f', ink: '#f2eee6', font: 'bold 44px Georgia, serif', inside: '#ffd8a0', awn: '#14253f' },
  { n: 'BLEACHER BAR', band: '#123d26', ink: '#f4efe0', font: 'bold 50px Georgia, serif', inside: '#ffb060', bar: true },
  { n: "CASK 'N FLAGON", band: '#5a1414', ink: '#e8c46a', font: 'bold 48px Georgia, serif', inside: '#ffb060', bar: true, awn: '#0f2d55' },
  { n: 'BOSTON BEER WORKS', band: '#161616', ink: '#e9d8b0', font: 'bold 40px Georgia, serif', inside: '#ffb870', bar: true },
  { n: 'HOUSE OF BLUES', band: '#101418', ink: '#3d7bd6', font: 'bold 48px Georgia, serif', inside: '#7a5aff', bar: true },
  { n: 'LANSDOWNE PUB', band: '#1c4a2c', ink: '#f0e2b8', font: 'bold 46px Georgia, serif', inside: '#ffb060', bar: true },
  { n: 'NEWBURY COMICS', band: '#111111', ink: '#ff7a1a', font: 'bold 46px Arial, sans-serif', inside: '#fff0d8', awn: '#ff7a1a' },
  { n: 'TRIDENT BOOKSELLERS', band: '#4a1520', ink: '#f0e0c0', font: 'bold 36px Georgia, serif', inside: '#ffd9a0', awn: '#4a1520' },
  { n: 'J.P. LICKS', band: '#f8f4ec', ink: '#d6338a', font: 'bold 56px Arial, sans-serif', inside: '#fff0e8', awn: '#d6338a' },
  { n: 'TATTE', band: '#1a1a1a', ink: '#f5f0e6', font: 'bold 60px Georgia, serif', inside: '#ffe6c0', awn: '#2a2a2a' },
  { n: 'CHEERS', band: '#173f2a', ink: '#e7c76a', font: 'bold italic 60px Georgia, serif', inside: '#ffb060', bar: true, awn: '#173f2a' },
  { n: 'THE COOP', band: '#7a1020', ink: '#f6efe2', font: 'bold 58px Georgia, serif', inside: '#fff0d4', awn: '#7a1020' },
  { n: "MIKE'S PASTRY", band: '#f4f2ee', ink: '#1d4fa0', font: 'bold 46px Georgia, serif', inside: '#fff3e0', awn: '#1d4fa0' },
  { n: "BERTUCCI'S", band: '#1d3f2a', ink: '#f0e6cc', font: 'bold italic 52px Georgia, serif', inside: '#ffcf8a', awn: '#9a1d1d' },
  { n: 'Citizens Bank', band: '#ffffff', ink: '#008555', font: 'bold 50px Arial, sans-serif', inside: '#eef6ff' },
  { n: 'EASTERN STANDARD', band: '#7d1414', ink: '#f1e6c8', font: 'bold 40px Georgia, serif', inside: '#ffc070', awn: '#7d1414', bar: true },
  { n: 'BARNES & NOBLE', band: '#1f3b2c', ink: '#ece2c6', font: 'bold 42px Georgia, serif', inside: '#ffe2b0' },
  { n: 'THE PARAMOUNT', band: '#16120f', ink: '#e85a3a', font: 'bold 46px Georgia, serif', inside: '#ffcf8a', awn: '#5a1a14' },
];
export const SHOP_IDS = SHOPS.map((s, i) => 'shop' + i);
export const SHOP_INDEX = Object.fromEntries(SHOPS.map((s, i) => [s.n, 'shop' + i]));
export const BAR_SHOPS = SHOPS.map((s, i) => s.bar ? 'shop' + i : null).filter(Boolean);

function fitText(g, text, font, maxW) {
  g.font = font; let w = g.measureText(text).width;
  if (w > maxW) { const m = font.match(/(\d+)px/); const size = Math.floor(+m[1] * maxW / w); g.font = font.replace(/\d+px/, size + 'px'); }
}
function drawShop(A, ox, oy, sp, R) {
  const g = A.g, e = A.e, W = 512, H = 256;
  // masonry piers
  paintStone(g, ox, oy, W, H, '#5a4a40', R, 64, 20);
  const bandH = 58;
  g.fillStyle = sp.band; g.fillRect(ox + 8, oy + 10, W - 16, bandH);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(ox + 8, oy + 10 + bandH - 3, W - 16, 3);
  // text
  g.textAlign = 'center'; g.textBaseline = 'middle';
  fitText(g, sp.n, sp.font, W - 60);
  const txtFill = gg => {
    if (sp.ink2 && sp.n === "DUNKIN'") {
      const w = gg.measureText('DUNKIN').width; const x0 = ox + W / 2 - w / 2;
      gg.textAlign = 'left'; gg.fillStyle = sp.ink; gg.fillText('DUNK', x0, oy + 10 + bandH / 2 + 2);
      const w2 = gg.measureText('DUNK').width; gg.fillStyle = sp.ink2; gg.fillText("IN'", x0 + w2, oy + 10 + bandH / 2 + 2); gg.textAlign = 'center';
    } else { gg.fillStyle = sp.ink; gg.fillText(sp.n, ox + W / 2, oy + 10 + bandH / 2 + 2); }
  };
  txtFill(g);
  e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.globalAlpha = 0.85; txtFill(e); e.globalAlpha = 1;
  // gooseneck lamps over sign
  for (let k = 0; k < 3; k++) { const x = ox + 80 + k * 176; e.fillStyle = 'rgba(255,210,150,0.25)'; e.fillRect(x - 40, oy + 10, 80, bandH); }
  // shopfront glass
  const gy = oy + bandH + 22, gh = H - bandH - 34;
  const doorX = ox + (R() < 0.5 ? 40 : W - 110);
  g.fillStyle = '#2a2420'; g.fillRect(ox + 14, gy - 4, W - 28, gh + 8);
  const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, sp.inside); gr.addColorStop(1, shade(sp.inside, sp.bar ? 0.35 : 0.65));
  g.fillStyle = gr; g.fillRect(ox + 20, gy, W - 40, gh);
  e.fillStyle = sp.inside; e.globalAlpha = sp.bar ? 0.55 : 0.75; e.fillRect(ox + 20, gy, W - 40, gh); e.globalAlpha = 1;
  // interior silhouettes (shelves / people / bar stools)
  for (let k = 0; k < 7; k++) {
    const x = ox + 30 + R() * (W - 80), h = 30 + R() * 50;
    g.fillStyle = `rgba(30,20,15,${0.35 + R() * 0.4})`; g.fillRect(x, gy + gh - h, 10 + R() * 14, h);
    g.beginPath(); g.arc(x + 9, gy + gh - h - 7, 8, 0, Math.PI * 2); g.fill();
    e.fillStyle = 'rgba(0,0,0,0.5)'; e.fillRect(x, gy + gh - h, 14, h);
  }
  if (sp.bar) { // small window neon beer signs (realistic bar windows)
    const cols = ['#ff3b3b', '#3bb0ff', '#ffd23b'];
    for (let k = 0; k < 2; k++) { const x = ox + 120 + k * 220, y = gy + 18; const c = R.pick(cols); g.strokeStyle = c; e.strokeStyle = c; g.lineWidth = e.lineWidth = 3; g.strokeRect(x, y, 56, 22); e.strokeRect(x, y, 56, 22); }
  }
  // mullions + door
  g.fillStyle = '#2a2420'; for (let k = 1; k < 4; k++) g.fillRect(ox + 20 + k * (W - 40) / 4, gy, 4, gh);
  g.fillStyle = '#231a14'; g.fillRect(doorX, gy - 2, 70, gh + 2); g.fillStyle = sp.inside; g.globalAlpha = 0.65; g.fillRect(doorX + 8, gy + 8, 54, gh * 0.6); g.globalAlpha = 1;
  e.fillStyle = sp.inside; e.globalAlpha = 0.5; e.fillRect(doorX + 8, gy + 8, 54, gh * 0.6); e.globalAlpha = 1;
  e.fillStyle = '#000'; e.fillRect(doorX, gy - 2, 8, gh); e.fillRect(doorX + 62, gy - 2, 8, gh);
  g.fillStyle = '#3c3632'; g.fillRect(ox, oy + H - 10, W, 10);
}

const PLAIN = {
  brick: (g, x, y, R) => paintBrick(g, x, y, 256, 256, '#83392a', R, 16, 5),
  brownstone: (g, x, y, R) => paintStone(g, x, y, 256, 256, '#64402f', R, 64, 16),
  limestone: (g, x, y, R) => paintStone(g, x, y, 256, 256, '#cdc2aa', R, 48, 20),
  granite: (g, x, y, R) => paintStone(g, x, y, 256, 256, '#8b8b86', R, 64, 24),
  slate: (g, x, y, R) => { g.fillStyle = '#3a3c42'; g.fillRect(x, y, 256, 256); for (let yy = y; yy < y + 256; yy += 8) for (let xx = x - ((yy / 8) % 2) * 6; xx < x + 256; xx += 12) { g.fillStyle = shade('#3a3c42', 1, 0.35, R); g.fillRect(xx + 0.5, yy + 0.5, 11, 7); } },
  tar: (g, x, y, R) => { g.fillStyle = '#2c2b2a'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 1500, 0.12); },
  copper: (g, x, y, R) => { g.fillStyle = '#5d9583'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 1500, 0.14); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let xx = x; xx < x + 256; xx += 16) g.fillRect(xx, y, 2, 256); },
  white: (g, x, y, R) => { g.fillStyle = '#eeebe4'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 600, 0.05); },
  clapboard: (g, x, y, R) => { g.fillStyle = '#e8e3d7'; g.fillRect(x, y, 256, 256); g.fillStyle = 'rgba(0,0,0,0.16)'; for (let yy = y; yy < y + 256; yy += 10) g.fillRect(x, yy, 256, 2); },
  steel: (g, x, y, R) => { g.fillStyle = '#4a4e52'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 800, 0.08); },
  concrete: (g, x, y, R) => { g.fillStyle = '#8d8a84'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 1600, 0.1); },
  wood: (g, x, y, R) => { g.fillStyle = '#4a3324'; g.fillRect(x, y, 256, 256); g.fillStyle = 'rgba(0,0,0,0.2)'; for (let xx = x; xx < x + 256; xx += 12) g.fillRect(xx, y, 2, 256); },
  gold: (g, x, y, R) => { const gr = g.createLinearGradient(x, y, x + 256, y + 256); gr.addColorStop(0, '#f6d77a'); gr.addColorStop(0.5, '#c79a2e'); gr.addColorStop(1, '#f2cf6a'); g.fillStyle = gr; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 300, 0.08); },
  green: (g, x, y, R) => { g.fillStyle = '#1f4a34'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 900, 0.06); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let xx = x; xx < x + 256; xx += 32) g.fillRect(xx, y, 1.5, 256); },
  darkgreen: (g, x, y, R) => { g.fillStyle = '#14301f'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 600, 0.05); },
  water: (g, x, y, R) => { g.fillStyle = '#0c1418'; g.fillRect(x, y, 256, 256); },
  black: (g, x, y, R) => { g.fillStyle = '#121212'; g.fillRect(x, y, 256, 256); },
  cream: (g, x, y, R) => { g.fillStyle = '#d9cfb8'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 600, 0.06); },
  redpaint: (g, x, y, R) => { g.fillStyle = '#8f1c1c'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 400, 0.05); },
  blackiron: (g, x, y, R) => { g.fillStyle = '#1a1b1d'; g.fillRect(x, y, 256, 256); noise(g, x, y, 256, 256, R, 400, 0.08); },
  sail: (g, x, y, R) => { g.fillStyle = '#e8e6e0'; g.fillRect(x, y, 256, 256); },
  lightbrickp: (g, x, y, R) => paintBrick(g, x, y, 256, 256, '#c2a27a', R, 16, 5, '#8f8170'),
  buffstone: (g, x, y, R) => paintStone(g, x, y, 256, 256, '#b5a789', R, 48, 20),
  shingle: (g, x, y, R) => { g.fillStyle = '#4a3a34'; g.fillRect(x, y, 256, 256); for (let yy = y; yy < y + 256; yy += 8) for (let xx = x - ((yy / 8) % 2) * 6; xx < x + 256; xx += 12) { g.fillStyle = shade('#4a3a34', 1, 0.4, R); g.fillRect(xx + 0.5, yy + 0.5, 11, 7); } },
};
export const PLAIN_IDS = Object.keys(PLAIN);

// glowing plain emissive tiles in plain region (emissive copy)
const PLAIN_GLOW = { gold: 0.0 };

export function buildFacadeAtlas(R) {
  const A = new Atlas(2048, 4096);
  FACADES.forEach((st, i) => { const x = (i % 8) * 256, y = Math.floor(i / 8) * 512; A.add(st.id, x, y, 256, 512, 2); drawFacade(A, x, y, st, R); });
  MANSARD.forEach((id, k) => { const i = FACADES.length + k; const x = (i % 8) * 256, y = Math.floor(i / 8) * 512; A.add(id, x, y, 256, 512, 2); drawMansard(A, x, y, k === 0, R); });
  SHOPS.forEach((sp, i) => { const x = (i % 4) * 512, y = 2048 + Math.floor(i / 4) * 256; A.add('shop' + i, x, y, 512, 256, 2); drawShop(A, x, y, sp, R); });
  PLAIN_IDS.forEach((id, i) => { const x = (i % 8) * 256, y = 3328 + Math.floor(i / 8) * 256; A.add(id, x, y, 256, 256, 3); PLAIN[id](A.g, x, y, R); });
  return A;
}

// ---------- misc sprite atlas (alpha) ----------
export function buildMiscAtlas(R) {
  const A = new Atlas(1024, 1024, { alpha: true });
  const g = A.g, e = A.e;
  // solid white for vertex-coloured geometry
  A.add('solid', 0, 0, 32, 32, 4); g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 32);
  A.add('glowsolid', 32, 0, 32, 32, 4); g.fillStyle = '#fff'; g.fillRect(32, 0, 32, 32); e.fillStyle = '#fff'; e.fillRect(32, 0, 32, 32);
  // tree canopy sprites (4 variants) 128x192
  for (let k = 0; k < 4; k++) {
    const x = 64 + k * 128, y = 0; A.add('tree' + k, x, y, 128, 192, 1);
    g.fillStyle = '#2a1e16'; g.fillRect(x + 60, y + 120, 8, 72);
    const cols = k === 3 ? ['#2d3a1c', '#3c4a22', '#4f5a2a'] : ['#1d3220', '#27422a', '#355434', '#1a2a1c'];
    for (let i = 0; i < 260; i++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 52; const cx = x + 64 + Math.cos(a) * r, cy = y + 72 + Math.sin(a) * r * 1.1;
      g.fillStyle = R.pick(cols); g.globalAlpha = 0.8; g.beginPath(); g.arc(cx, cy, 4 + R() * 7, 0, Math.PI * 2); g.fill();
      if (R() < 0.12) { g.fillStyle = 'rgba(255,190,110,0.5)'; g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  // iron railing 256x64
  A.add('railing', 576, 0, 256, 64, 1);
  g.fillStyle = '#121314'; g.fillRect(576, 4, 256, 4); g.fillRect(576, 52, 256, 4);
  for (let xx = 578; xx < 832; xx += 9) { g.fillRect(xx, 4, 2, 52); g.beginPath(); g.moveTo(xx - 2, 4); g.lineTo(xx + 1, -2 + 4); g.lineTo(xx + 4, 4); g.fill(); }
  // chain link / ballpark fence 128x64
  A.add('fence', 832, 0, 128, 64, 1);
  g.strokeStyle = 'rgba(30,32,34,0.9)'; g.lineWidth = 1; for (let xx = -64; xx < 128; xx += 6) { g.beginPath(); g.moveTo(832 + xx, 0); g.lineTo(832 + xx + 64, 64); g.moveTo(832 + xx + 64, 0); g.lineTo(832 + xx, 64); g.stroke(); }
  // awnings 128x64 (striped & solid)
  const awn = [['#14253f', '#14253f'], ['#7d1414', '#efe6d2'], ['#173f2a', '#173f2a'], ['#1d4fa0', '#f4f2ee'], ['#2a2a2a', '#2a2a2a'], ['#9a1d1d', '#9a1d1d'], ['#d6338a', '#f8f4ec'], ['#3d2a1a', '#e9dcc0']];
  awn.forEach((c, i) => {
    const x = (i % 8) * 128, y = 192; A.add('awn' + i, x, y, 128, 64, 1);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? c[1] : c[0]; g.fillRect(x + k * 16, y, 16, 54); }
    g.fillStyle = c[0]; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(x + k * 16 + 8, y + 54, 8, 0, Math.PI); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y, 128, 4);
  });
  // car sides 256x64 (5 paints), car front, rear
  const paints = ['#1c1f24', '#8a8f96', '#2a3a5a', '#6a1418', '#e8e6e0', '#2e3a2e', '#4a4a4f'];
  paints.forEach((p, i) => {
    const x = (i % 4) * 256, y = 256 + Math.floor(i / 4) * 64; A.add('carside' + i, x, y, 256, 64, 1);
    g.fillStyle = p; g.beginPath(); g.moveTo(x + 6, y + 50); g.lineTo(x + 6, y + 32); g.quadraticCurveTo(x + 20, y + 26, x + 60, y + 24); g.lineTo(x + 90, y + 6); g.lineTo(x + 180, y + 6); g.lineTo(x + 212, y + 24); g.quadraticCurveTo(x + 248, y + 26, x + 250, y + 36); g.lineTo(x + 250, y + 50); g.closePath(); g.fill();
    g.fillStyle = '#20262e'; g.beginPath(); g.moveTo(x + 70, y + 24); g.lineTo(x + 94, y + 10); g.lineTo(x + 176, y + 10); g.lineTo(x + 202, y + 24); g.closePath(); g.fill();
    g.fillStyle = p; g.fillRect(x + 134, y + 10, 5, 14);
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 10, y + 30, 236, 2);
    g.fillStyle = '#0c0c0c'; for (const wx of [56, 200]) { g.beginPath(); g.arc(x + wx, y + 50, 13, 0, Math.PI * 2); g.fill(); g.fillStyle = '#777'; g.beginPath(); g.arc(x + wx, y + 50, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0c0c0c'; }
  });
  A.add('carfront', 768, 320, 128, 64, 1);
  g.fillStyle = '#30343a'; g.fillRect(772, 330, 120, 50); g.fillStyle = '#20262e'; g.fillRect(784, 324, 96, 18);
  g.fillStyle = '#fff6e0'; g.fillRect(776, 352, 22, 10); g.fillRect(866, 352, 22, 10); e.fillStyle = '#fff2d0'; e.fillRect(776, 352, 22, 10); e.fillRect(866, 352, 22, 10);
  A.add('carrear', 896, 320, 128, 64, 1);
  g.fillStyle = '#30343a'; g.fillRect(900, 330, 120, 50); g.fillStyle = '#20262e'; g.fillRect(912, 324, 96, 18);
  g.fillStyle = '#c01818'; g.fillRect(902, 350, 24, 10); g.fillRect(994, 350, 24, 10); e.fillStyle = '#ff2a1a'; e.globalAlpha = 0.6; e.fillRect(902, 350, 24, 10); e.fillRect(994, 350, 24, 10); e.globalAlpha = 1;
  g.fillStyle = '#e8e4d0'; g.fillRect(946, 360, 28, 9);
  // MBTA T sign (circle) 128x128
  A.add('tsign', 0, 384, 128, 128, 1);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 448, 60, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 8; g.beginPath(); g.arc(64, 448, 52, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#111'; g.font = 'bold 84px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('T', 64, 452);
  e.fillStyle = '#d8d8d8'; e.beginPath(); e.arc(64, 448, 60, 0, Math.PI * 2); e.fill(); e.fillStyle = '#000'; e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText('T', 64, 452); e.lineWidth = 8; e.strokeStyle = '#000'; e.beginPath(); e.arc(64, 448, 52, 0, Math.PI * 2); e.stroke();
  // station name boards 256x48 (green line)
  const stations = ['KENMORE', 'HYNES CONVENTION CTR', 'ARLINGTON', 'CHARLES/MGH', 'HARVARD', 'PARK STREET', 'GOVERNMENT CENTER', 'COPLEY'];
  stations.forEach((n, i) => {
    const x = 128 + (i % 3) * 256, y = 384 + Math.floor(i / 3) * 48; A.add('station' + i, x, y, 256, 48, 1);
    g.fillStyle = '#111'; g.fillRect(x, y, 256, 48); g.fillStyle = '#00843d'; g.fillRect(x, y + 40, 256, 8);
    g.fillStyle = '#fff'; g.font = 'bold 26px Arial, sans-serif'; g.textAlign = 'center'; fitText(g, n, 'bold 26px Arial, sans-serif', 230); g.fillText(n, x + 128, y + 21);
    e.fillStyle = '#ccc'; e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(n, x + 128, y + 21);
  });
  // street-name blades 128x24 (green Boston blades)
  const streets = ['BEACON ST', 'COMMONWEALTH AV', 'BROOKLINE AV', 'LANSDOWNE ST', 'JERSEY ST', 'NEWBURY ST', 'BOYLSTON ST', 'STORROW DR', 'MASS AVE', 'MT AUBURN ST', 'JFK ST', 'CHARLES ST', 'CAMBRIDGE ST', 'TREMONT ST', 'CONGRESS ST', 'IPSWICH ST'];
  streets.forEach((n, i) => {
    const x = (i % 8) * 128, y = 528 + Math.floor(i / 8) * 24; A.add('blade' + i, x, y, 128, 24, 1);
    g.fillStyle = '#0d5c35'; g.fillRect(x, y, 128, 24); g.strokeStyle = '#eee'; g.lineWidth = 1.5; g.strokeRect(x + 2, y + 2, 124, 20);
    g.fillStyle = '#fff'; fitText(g, n, 'bold 15px Arial, sans-serif', 112); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 64, y + 13);
  });
  // Boston Globe / newspaper boxes front 64x96
  const boxes = [['#1d4fa0', 'The Boston Globe'], ['#c8102e', 'BOSTON HERALD'], ['#2a7a3a', 'METRO'], ['#e8e4da', 'DIG']];
  boxes.forEach(([c, n], i) => {
    const x = i * 64, y = 576; A.add('newsbox' + i, x, y, 64, 96, 1);
    g.fillStyle = c; g.fillRect(x + 4, y + 2, 56, 92); g.fillStyle = '#e8eef2'; g.fillRect(x + 10, y + 24, 44, 34); g.fillStyle = '#333'; for (let k = 0; k < 5; k++) g.fillRect(x + 13, y + 28 + k * 6, 38, 2);
    g.fillStyle = i === 3 ? '#222' : '#fff'; fitText(g, n, 'bold 12px Georgia, serif', 52); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 32, y + 13);
  });
  // traffic light head 32x80: three states share sprite; red/amber/green lit drawn in emissive
  A.add('signal', 256, 576, 32, 80, 1);
  g.fillStyle = '#1e2a1e'; g.fillRect(258, 578, 28, 76);
  [['#ff3020', 594], ['#ffb020', 616], ['#20ff8a', 638]].forEach(([c, y], k) => { g.fillStyle = k === 0 ? '#ff4030' : '#2a2a2a'; g.beginPath(); g.arc(272, y, 9, 0, Math.PI * 2); g.fill(); if (k === 0) { e.fillStyle = c; e.beginPath(); e.arc(272, y, 9, 0, Math.PI * 2); e.fill(); } });
  A.add('signalg', 288, 576, 32, 80, 1);
  g.fillStyle = '#1e2a1e'; g.fillRect(290, 578, 28, 76);
  [['#ff3020', 594], ['#ffb020', 616], ['#30ffa0', 638]].forEach(([c, y], k) => { g.fillStyle = k === 2 ? '#40ffa0' : '#2a2a2a'; g.beginPath(); g.arc(304, y, 9, 0, Math.PI * 2); g.fill(); if (k === 2) { e.fillStyle = c; e.beginPath(); e.arc(304, y, 9, 0, Math.PI * 2); e.fill(); } });
  // walk signal 32x32
  A.add('walk', 320, 576, 32, 32, 1); g.fillStyle = '#111'; g.fillRect(320, 576, 32, 32); g.fillStyle = '#ff7a20'; g.fillRect(328, 582, 16, 20); e.fillStyle = '#ff7a20'; e.fillRect(328, 582, 16, 20);
  // pedestrians 32x96 (several silhouettes, coats in muted colours)
  const coats = ['#2a2a30', '#4a3a2a', '#1f2a3a', '#6a2a2a', '#3a3a3a', '#2a3a2a', '#8a7a60', '#1a1a1a'];
  coats.forEach((c, i) => {
    const x = 384 + i * 32, y = 576; A.add('ped' + i, x, y, 32, 96, 1);
    g.fillStyle = '#e0b89a'; g.beginPath(); g.arc(x + 16, y + 12, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = R() < 0.5 ? '#2a1a12' : '#111'; g.beginPath(); g.arc(x + 16, y + 9, 6, Math.PI, 0); g.fill();
    g.fillStyle = c; g.fillRect(x + 9, y + 19, 14, 36); g.fillRect(x + 6, y + 22, 4, 26); g.fillRect(x + 22, y + 22, 4, 26);
    g.fillStyle = '#1a1c22'; const st = i % 2 ? 3 : 0; g.fillRect(x + 10 - st, y + 55, 5, 38); g.fillRect(x + 17 + st, y + 55, 5, 38);
    if (i % 3 === 0) { g.fillStyle = '#8b1a1a'; g.fillRect(x + 8, y + 18, 16, 6); } // Sox scarf/cap
  });
  // vendor cart 128x96 (sausage / sox merch)
  A.add('vendor', 640, 576, 128, 96, 1);
  g.fillStyle = '#c8c8c4'; g.fillRect(648, 620, 112, 40); g.fillStyle = '#c8102e'; g.fillRect(648, 596, 112, 22);
  g.fillStyle = '#fff'; g.font = 'bold 15px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('SAUSAGES · PRETZELS', 704, 608);
  for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : '#c8102e'; g.fillRect(644 + k * 20, 578, 20, 16); }
  g.fillStyle = '#111'; g.beginPath(); g.arc(670, 666, 7, 0, Math.PI * 2); g.arc(738, 666, 7, 0, Math.PI * 2); g.fill();
  e.fillStyle = 'rgba(255,200,140,0.6)'; e.fillRect(648, 620, 112, 14);
  // steel lattice (Citgo frame, light towers, bridge truss) 128x128
  A.add('lattice', 768, 576, 128, 128, 1);
  g.strokeStyle = '#3a3e42'; g.lineWidth = 3; g.strokeRect(770, 578, 124, 124); g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const y = 578 + k * 31; g.beginPath(); g.moveTo(770, y); g.lineTo(894, y + 31); g.moveTo(894, y); g.lineTo(770, y + 31); g.moveTo(770, y); g.lineTo(894, y); g.stroke(); }
  // fire escape 128x128
  A.add('fireesc', 896, 576, 128, 128, 1);
  g.fillStyle = '#141414'; for (let k = 0; k < 2; k++) { const y = 576 + k * 64; g.fillRect(896, y + 56, 128, 4); g.fillRect(896, y + 30, 128, 2); for (let xx = 896; xx < 1024; xx += 8) g.fillRect(xx, y + 30, 1.5, 28); g.save(); g.translate(896, y); g.beginPath(); g.moveTo(20, 60); g.lineTo(80, 4); g.lineWidth = 3; g.strokeStyle = '#141414'; g.stroke(); g.restore(); }
  // lamp glow halo (radial) 128x128
  A.add('halo', 0, 704, 128, 128, 2);
  { const gr = g.createRadialGradient(64, 768, 0, 64, 768, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 704, 128, 128); e.fillStyle = gr; e.fillRect(0, 704, 128, 128); }
  // ivy/hedge 128x64
  A.add('hedge', 128, 704, 128, 64, 1);
  for (let i = 0; i < 300; i++) { g.fillStyle = R.pick(['#1a2a1a', '#24381f', '#2e4426']); g.beginPath(); g.arc(128 + R() * 128, 714 + R() * 50, 3 + R() * 5, 0, Math.PI * 2); g.fill(); }
  // sailboat sail 64x128
  A.add('sail', 256, 704, 64, 128, 1);
  g.fillStyle = '#efece6'; g.beginPath(); g.moveTo(258, 830); g.lineTo(314, 830); g.lineTo(262, 708); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 6; k++) g.fillRect(260, 720 + k * 18, 40, 1);
  // pennant/banner (Red Sox, BU, Harvard) 64x128
  const banners = [['#bd3039', 'B'], ['#cc0000', 'BU'], ['#a51c30', 'VE RI TAS'], ['#0c2340', 'B'], ['#1d4f2a', 'HUB']];
  banners.forEach(([c, t], i) => {
    const x = 320 + i * 64, y = 704; A.add('banner' + i, x, y, 64, 128, 1);
    g.fillStyle = c; g.fillRect(x + 6, y + 4, 52, 110); g.beginPath(); g.moveTo(x + 6, y + 114); g.lineTo(x + 32, y + 126); g.lineTo(x + 58, y + 114); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (t.includes(' ')) { g.font = 'bold 16px Georgia, serif'; t.split(' ').forEach((w, k) => g.fillText(w, x + 32, y + 34 + k * 22)); }
    else { fitText(g, t, 'bold italic 44px Georgia, serif', 44); g.fillText(t, x + 32, y + 56); }
  });
  // window grid generic dim (for far skyline) 256x128
  A.add('skyline', 640, 704, 256, 128, 0);
  g.fillStyle = '#1a1e24'; g.fillRect(640, 704, 256, 128);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 32; i++) { const lit = R() < 0.32; g.fillStyle = lit ? '#e8d6b0' : '#262a30'; g.fillRect(640 + i * 8 + 2, 704 + j * 8 + 2, 4, 5); if (lit) { e.fillStyle = R() < 0.7 ? '#ffe0a8' : '#d8e4ff'; e.globalAlpha = 0.5 + R() * 0.5; e.fillRect(640 + i * 8 + 2, 704 + j * 8 + 2, 4, 5); e.globalAlpha = 1; } }
  // bench 64x32, hydrant 32x48
  A.add('hydrant', 896, 704, 32, 48, 1);
  g.fillStyle = '#c81c1c'; g.fillRect(906, 714, 12, 32); g.fillRect(902, 726, 20, 6); g.beginPath(); g.arc(912, 714, 7, Math.PI, 0); g.fill(); g.fillStyle = '#e8e4d8'; g.fillRect(904, 744, 16, 4);
  A.add('bench', 928, 704, 64, 32, 1);
  g.fillStyle = '#2a2016'; for (let k = 0; k < 3; k++) g.fillRect(928, 708 + k * 6, 64, 4); g.fillStyle = '#111'; g.fillRect(932, 708, 4, 24); g.fillRect(984, 708, 4, 24);
  return A;
}
