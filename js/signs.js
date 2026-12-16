import * as THREE from 'three';
import { JP_FONT, HUD_FONT, rng, pick } from './util.js';

const NEON = ['#ff2bd6', '#00f0ff', '#ffe14a', '#ff4a3d', '#7dff5a', '#b44bff', '#ff8a1a', '#ffffff'];
const VERT = ['ラーメン', 'たこ焼き', '道頓堀', '串カツ', '居酒屋', 'カラオケ', '電脳街', '未来', '通天閣', '難波', '梅田', '心斎橋', '新世界', 'お好み焼', 'ホテル', 'ゲーム', '喫茶店', '寿司', '酒場', '天神橋', '電気街', 'ロボ', '夜市', '大阪城', '湯', '薬', '本', '映画館', 'バー', '漫画', '占い', '餃子'];
const HORZ = [['NEON OSAKA', '大阪電脳都市'], ['くいだおれ', 'KUIDAORE 2099'], ['DOTONBORI', '道頓堀ネオン街'], ['ROBO RAMEN', 'ロボラーメン'], ['サイバー寿司', 'CYBER SUSHI'], ['KANSAI EXP', '関西超高速'], ['未来都市', 'FUTURE CITY'], ['阪神高速', 'HANSHIN EXPWY'], ['SHINSEKAI', '新世界'], ['たこ焼き', 'TAKOYAKI ∞'], ['NAMBA', 'なんば'], ['UMEDA SKY', '梅田スカイ'], ['電脳GP', 'CYBER GRAND PRIX'], ['かに道楽', 'GIANT CRAB'], ['HOLO KARAOKE', 'ホロカラオケ'], ['MECHA', 'メカ整備工場'], ['OKONOMI', 'お好み焼き'], ['24H', '営業中'], ['ANIME', 'アニメ専門店'], ['PACHI', 'パチンコ'], ['NEO KYOTO', '←京都 45km'], ['ARCADE', 'ゲームセンター'], ['夢', 'DREAM'], ['大阪', 'OSAKA']];

export const VCOUNT = 32, HCOUNT = 32;

function glowText(ctx, text, x, y, color, size, font) {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = color; ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.35; ctx.fillText(text, x, y);
  ctx.shadowBlur = size * 0.12; ctx.fillText(text, x, y);
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `${size}px ${font}`; ctx.fillText(text, x, y);
  ctx.globalCompositeOperation = 'source-atop'; ctx.globalCompositeOperation = 'source-over';
}

export function buildSignAtlas(theme = null) {
  const W = 4096, H = 4096;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = theme?.signs?.words || VERT;
  const style = theme?.signs?.style || 'neon';
  const panels = ['#e7e0d2', '#ad4938', '#254a3e', '#d5c28e', '#263b54', '#e0a05d', '#e9e7dd', '#552d27'];
  const paint = (x, y, w, h, text, vertical, k) => {
    ctx.save(); ctx.translate(x, y);
    const panel = panels[k % panels.length];
    if (style === 'neon') {
      const col = NEON[k % NEON.length], col2 = NEON[(k * 3 + 2) % NEON.length];
      ctx.fillStyle = k % 2 ? '#100b12' : '#0a0d10'; ctx.fillRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = col2; ctx.lineWidth = 8; ctx.shadowColor = col2; ctx.shadowBlur = 14;
      ctx.strokeRect(16, 16, w - 32, h - 32); ctx.shadowBlur = 0;
      if (vertical && !/^[\x00-\x7F∞←]+$/.test(text)) {
        const chars = [...text], size = Math.min(150, (h - 80) / chars.length);
        chars.forEach((ch, j) => glowText(ctx, ch, w / 2, h / 2 + (j - (chars.length - 1) / 2) * size, col, size, JP_FONT));
      } else {
        const latin = /^[\x00-\x7F∞←]+$/.test(text);
        if (vertical) ctx.translate(w / 2, h / 2), ctx.rotate(-Math.PI / 2), ctx.translate(-w / 2, -h / 2);
        const maxW = vertical ? h - 54 : w - 48;
        const size = Math.min(vertical ? 76 : 112, (vertical ? w - 42 : h * 0.62), maxW / Math.max(text.length * 0.64, 1));
        glowText(ctx, text, w / 2, h / 2, col, size, latin ? `900 ${HUD_FONT}` : JP_FONT);
      }
    } else {
      if (style === 'wood') {
        const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#493326'); g.addColorStop(0.5, '#302218'); g.addColorStop(1, '#21170f');
        ctx.fillStyle = g; ctx.fillRect(6, 6, w - 12, h - 12);
        ctx.strokeStyle = '#806443'; ctx.lineWidth = 3; ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.strokeStyle = 'rgba(15,9,5,.7)'; ctx.lineWidth = 2;
        for (let yy = 30; yy < h - 20; yy += 28) { ctx.beginPath(); ctx.moveTo(18, yy); ctx.lineTo(w - 18, yy + (yy % 3)); ctx.stroke(); }
        ctx.fillStyle = '#d7c39b';
      } else {
        ctx.fillStyle = '#17202a'; ctx.fillRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = panel; ctx.fillRect(14, 14, w - 28, h - 28);
        ctx.strokeStyle = '#29343a'; ctx.lineWidth = 5; ctx.strokeRect(14, 14, w - 28, h - 28);
        ctx.fillStyle = k % 8 === 0 || k % 8 === 6 ? '#202525' : '#f4efe5';
      }
      const latin = /^[\x00-\x7F∞←]+$/.test(text);
      if (vertical && !latin) {
        const chars = [...text], size = Math.min(style === 'wood' ? 112 : 128, (h - 70) / chars.length);
        chars.forEach((ch, j) => { ctx.font = `${size}px ${JP_FONT}`; ctx.fillText(ch, w / 2, h / 2 + (j - (chars.length - 1) / 2) * size); });
      } else {
        if (vertical) ctx.translate(w / 2, h / 2), ctx.rotate(-Math.PI / 2), ctx.translate(-w / 2, -h / 2);
        const maxW = vertical ? h - 64 : w - 42;
        let size = Math.min(vertical ? 64 : 106, vertical ? w - 36 : h * 0.6);
        ctx.font = `${latin ? '700 ' : ''}${size}px ${latin ? HUD_FONT : JP_FONT}`;
        while (ctx.measureText(text).width > maxW && size > 18) {
          size -= 2; ctx.font = `${latin ? '700 ' : ''}${size}px ${latin ? HUD_FONT : JP_FONT}`;
        }
        ctx.fillText(text, w / 2, h / 2);
      }
    }
    ctx.restore();
  };
  // vertical cells: 16 x 2 of 256x1024
  for (let k = 0; k < VCOUNT; k++) {
    const cx = (k % 16) * 256, cy = Math.floor(k / 16) * 1024;
    paint(cx, cy, 256, 1024, words[k % words.length], true, k);
  }
  // horizontal cells: 4 x 8 of 1024x256 starting at y=2048
  for (let k = 0; k < HCOUNT; k++) {
    const cx = (k % 4) * 1024, cy = 2048 + Math.floor(k / 4) * 256;
    paint(cx, cy, 1024, 256, words[k % words.length], false, k + 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

export function vertUV(k) { const x = (k % 16) / 16, y = Math.floor(k / 16) * 0.25; return [x, 1 - y - 0.25, x + 1 / 16, 1 - y]; }
export function horzUV(k) { const x = (k % 4) / 4, y = 0.5 + Math.floor(k / 4) / 16; return [x, 1 - y - 1 / 16, x + 0.25, 1 - y]; }

// Accumulates quads into a single merged geometry with atlas UVs + flicker attribute
export class SignBatch {
  constructor() { this.p = []; this.uv = []; this.uvBounds = []; this.f = []; this.idx = []; this.n = 0; }
  quad(center, rightV, upV, w, h, uvr, flick = 0) {
    const [u0, v0, u1, v1] = uvr;
    const hw = w / 2, hh = h / 2;
    const corners = [[-hw, -hh, u0, v0], [hw, -hh, u1, v0], [hw, hh, u1, v1], [-hw, hh, u0, v1]];
    for (const [x, y, u, v] of corners) {
      this.p.push(center.x + rightV.x * x + upV.x * y, center.y + rightV.y * x + upV.y * y, center.z + rightV.z * x + upV.z * y);
      this.uv.push(u, v); this.uvBounds.push(u0, u1); this.f.push(flick);
    }
    const o = this.n; this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); this.n += 4;
    return o / 4;
  }
  build(tex, fogUniforms, timeUniform, intensity = 2.6) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aUvBounds', new THREE.Float32BufferAttribute(this.uvBounds, 2));
    g.setAttribute('aFlick', new THREE.Float32BufferAttribute(this.f, 1));
    g.setIndex(this.idx);
    this.geometry = g;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: tex }, uTime: timeUniform, uIntensity: { value: intensity }, ...fogUniforms },
      side: THREE.DoubleSide,
      vertexShader: `attribute float aFlick; attribute vec2 aUvBounds; varying vec2 vUv; varying vec2 vUvBounds; varying float vF; varying vec3 vWorld;
        void main(){ vUv=uv; vUvBounds=aUvBounds; vF=aFlick; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uTime, uIntensity; uniform vec3 uFogColor; uniform float uFogDensity;
        varying vec2 vUv; varying vec2 vUvBounds; varying float vF; varying vec3 vWorld;
        void main(){
          vec2 uv = vUv;
          if(!gl_FrontFacing) uv.x = vUvBounds.x+vUvBounds.y-uv.x;
          vec3 c = texture2D(uMap, uv).rgb;
          c = pow(max(c,vec3(0.0)), vec3(2.2));
          float fl = 1.0;
          if(vF>0.0){ float t=uTime*(3.0+vF*6.0)+vF*100.0; fl = 0.35+0.65*step(0.18, fract(sin(floor(t))*43758.5)); }
          c *= uIntensity*fl;
          float dist=length(vWorld-cameraPosition); float f=1.0-exp(-uFogDensity*uFogDensity*dist*dist*0.45);
          gl_FragColor=vec4(mix(c,uFogColor,clamp(f,0.0,1.0)),1.0);
        }`,
    });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  }
  updateUV(quadIndex, uvr) {
    if (!this.geometry) return;
    const [u0, v0, u1, v1] = uvr;
    const coords = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const attr = this.geometry.getAttribute('uv'), bounds = this.geometry.getAttribute('aUvBounds'), first = quadIndex * 4;
    coords.forEach(([u, v], i) => {
      this.uv[(first + i) * 2] = u; this.uv[(first + i) * 2 + 1] = v;
      attr.setXY(first + i, u, v);
      this.uvBounds[(first + i) * 2] = u0; this.uvBounds[(first + i) * 2 + 1] = u1;
      bounds.setXY(first + i, u0, u1);
    });
    attr.needsUpdate = true; bounds.needsUpdate = true;
  }
}

export function makeRunnerTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#0a5cff'); g.addColorStop(1, '#00d0ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 24; i++) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(512, 520); const a = i / 24 * Math.PI * 2; ctx.lineTo(512 + Math.cos(a) * 900, 520 + Math.sin(a) * 900); ctx.stroke(); }
  ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 46;
  ctx.beginPath(); ctx.arc(512, 250, 58, 0, Math.PI * 2); ctx.fill();
  const L = (pts) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); };
  L([[512, 330], [512, 560]]);
  L([[512, 360], [400, 260], [330, 150]]); L([[512, 360], [624, 260], [694, 150]]);
  L([[512, 560], [420, 680], [330, 760]]); L([[512, 560], [600, 690], [560, 820]]);
  ctx.textAlign = 'center'; ctx.font = `120px ${JP_FONT}`; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 20;
  ctx.fillText('ゴール！', 512, 930);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 16; ctx.strokeRect(14, 14, 996, 996);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

export function makeSkylineTexture(seed = 1, theme = null) {
  const W = 4096, H = 512; const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  if (theme?.id === 'kyoto') {
    const mountain = (color, base, a, b, phase) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 32) {
        const t = x / W * Math.PI * 2;
        const peak = base + Math.sin(t * 2 + phase) * a + Math.sin(t * 5 + phase * 1.7) * b + Math.sin(t * 9 + phase * 2.4) * b * 0.35;
        ctx.lineTo(x, H - peak);
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    mountain('#111714', 128, 46, 24, seed * 0.7);
    mountain('#1c211c', 86, 28, 17, seed * 1.3 + 1);
    let x = 0;
    while (x < W) {
      const w = 18 + rng() * 34, h = 12 + rng() * 18, y = H - h;
      ctx.fillStyle = rng() < 0.5 ? '#292820' : '#30291f';
      ctx.fillRect(x, y, w, h);
      for (let wy = y + 4; wy < H - 3; wy += 7) for (let wx = x + 4; wx < x + w - 3; wx += 8) {
        if (rng() < 0.34) { ctx.fillStyle = pick(['#c28a4d', '#e0b777', '#a76d39']); ctx.globalAlpha = 0.78; ctx.fillRect(wx, wy, 3, 3); ctx.globalAlpha = 1; }
      }
      x += w + 8 + rng() * 12;
    }
  } else if (theme?.id === 'boston') {
    const windows = (x, y, w, h) => {
      for (let wy = y + 10; wy < H - 5; wy += 14) for (let wx = x + 7; wx < x + w - 5; wx += 13) {
        if (rng() < 0.38) { ctx.fillStyle = pick(['#d8a86b', '#f1cb8d', '#b77d48']); ctx.globalAlpha = 0.78; ctx.fillRect(wx, wy, 3, 5); ctx.globalAlpha = 1; }
      }
    };
    let x = 0;
    while (x < W) {
      const w = 34 + rng() * 72, h = 74 + rng() * 108, y = H - h;
      ctx.fillStyle = pick(['#201c19', '#29231f', '#242426']);
      ctx.fillRect(x, y, w, h); windows(x, y, w, h);
      x += w + 5 + rng() * 12;
    }
    const hancockX = 0.43 * W, hancockY = H - 344;
    ctx.fillStyle = '#1b2020'; ctx.beginPath();
    ctx.moveTo(hancockX - 27, H); ctx.lineTo(hancockX - 27, hancockY + 40);
    ctx.lineTo(hancockX - 7, hancockY); ctx.lineTo(hancockX + 7, hancockY);
    ctx.lineTo(hancockX + 27, hancockY + 40); ctx.lineTo(hancockX + 27, H);
    ctx.closePath(); ctx.fill(); windows(hancockX - 24, hancockY + 38, 48, 306);
    const pruX = 0.71 * W, pruY = H - 266;
    ctx.fillStyle = '#24221e'; ctx.fillRect(pruX - 44, pruY, 88, 266);
    ctx.fillRect(pruX - 20, pruY - 24, 40, 24); ctx.fillRect(pruX - 2, pruY - 82, 4, 58);
    windows(pruX - 40, pruY, 80, 266);
  } else {
    let x = 0;
    while (x < W) {
      const w = 30 + rng() * 90, h = 80 + rng() * 380 * (rng() < 0.15 ? 1.2 : 0.7);
      ctx.fillStyle = `rgb(${12 + rng() * 10},${8 + rng() * 6},${28 + rng() * 16})`;
      ctx.fillRect(x, H - h, w, h);
      if (rng() < 0.25) { ctx.fillRect(x + w / 2 - 2, H - h - 40, 4, 40); ctx.fillStyle = '#ff3355'; ctx.fillRect(x + w / 2 - 3, H - h - 44, 6, 6); }
      for (let yy = H - h + 8; yy < H - 6; yy += 9) for (let xx = x + 4; xx < x + w - 4; xx += 7) {
        if (rng() < 0.32) { ctx.fillStyle = pick(['#ffd27a', '#9fd8ff', '#ff8be6', '#ffffff', '#ffb36b']); ctx.globalAlpha = 0.5 + rng() * 0.5; ctx.fillRect(xx, yy, 3, 4); ctx.globalAlpha = 1; }
      }
      if (rng() < 0.2 * (theme?.buildings?.neon ?? 0.25)) {
        ctx.fillStyle = theme?.ui?.accent || '#c7a072'; ctx.globalAlpha = 0.35;
        ctx.fillRect(x, H - h, w, 3); ctx.globalAlpha = 1;
      }
      x += w + rng() * 6;
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
