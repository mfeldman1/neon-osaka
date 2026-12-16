import * as THREE from 'three';
import { FOG_PARS } from './shaders.js';
import { HALF_W } from './track.js';
import { rand, rng, pick } from './util.js';
import { buildSignAtlas, SignBatch, vertUV, horzUV, VCOUNT, HCOUNT, makeRunnerTexture, makeSkylineTexture } from './signs.js';
import { buildAdAtlas, adUV, registerAdRegion } from './ads.js';
import { buildDetailedBuildings } from './buildings/index.js';
import { paintCanalAtlas, buildCanalExtras } from './buildings/canal.js';

const SAFE_COLOR_GLSL = `
vec3 cityPluginSafeColor(vec3 c) {
  bool invalid = !(c.r == c.r) || !(c.g == c.g) || !(c.b == c.b)
    || abs(c.r) > 65000.0 || abs(c.g) > 65000.0 || abs(c.b) > 65000.0;
  return invalid ? vec3(0.0) : min(c, vec3(64.0));
}`;

function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeWoodTexture() {
  const texture = makeCanvasTexture(512, 512, ctx => {
    ctx.fillStyle = '#4b3021'; ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = pick(['#543624', '#60402b', '#442a1e', '#69452c']);
      ctx.fillRect(x + 1, 0, 30, 512);
      ctx.strokeStyle = 'rgba(20,12,8,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
      for (let y = 0; y < 512; y += 17 + rng() * 12) {
        ctx.strokeStyle = `rgba(24,13,7,${0.08 + rng() * 0.15})`;
        ctx.beginPath(); ctx.moveTo(x + 4, y); ctx.lineTo(x + 27, y + rng() * 5); ctx.stroke();
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

function makeBrickTexture(brownstone = false) {
  const texture = makeCanvasTexture(512, 512, ctx => {
    const brickW = brownstone ? 64 : 56, brickH = brownstone ? 34 : 24;
    ctx.fillStyle = brownstone ? '#8c7967' : '#9a8270'; ctx.fillRect(0, 0, 512, 512);
    const colors = brownstone
      ? ['#563a2e', '#654334', '#754d3a', '#49332b', '#805843']
      : ['#773326', '#87392b', '#974333', '#a24a36', '#692d24', '#8e3b2c'];
    for (let row = 0, y = 0; y < 512; row++, y += brickH) {
      const offset = row % 2 ? -brickW / 2 : 0;
      for (let x = offset; x < 512; x += brickW) {
        ctx.fillStyle = pick(colors);
        ctx.fillRect(x + 2, y + 2, brickW - 4, brickH - 4);
        ctx.fillStyle = 'rgba(255,220,180,0.07)';
        ctx.fillRect(x + 4, y + 3, brickW - 8, 2);
      }
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 4);
  return texture;
}

function makeScoreboardTexture() {
  return makeCanvasTexture(1536, 512, ctx => {
    const w = 1536, h = 512;
    const green = ctx.createLinearGradient(0, 0, 0, h); green.addColorStop(0, '#1b5940'); green.addColorStop(1, '#103827');
    ctx.fillStyle = green; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e2e3d6'; ctx.lineWidth = 10; ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = '#f4f0dd'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 29px Arial, sans-serif'; ctx.fillText('INNING', 675, 72);
    const xs = Array.from({ length: 10 }, (_, i) => 690 + i * 79);
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'R'].forEach((number, i) => ctx.fillText(number, xs[i], 120));
    ctx.textAlign = 'left'; ctx.font = '700 39px Arial, sans-serif';
    ctx.fillText('BOSTON', 42, 213); ctx.fillText('VISITORS', 42, 302);
    ctx.textAlign = 'center'; ctx.font = '700 38px Arial, sans-serif';
    const home = ['1', '0', '2', '0', '1', '0', '0', '1', '0', '5'];
    const away = ['0', '1', '0', '0', '0', '2', '0', '0', '1', '4'];
    for (let i = 0; i < 10; i++) {
      ctx.fillText(home[i], xs[i], 213);
      ctx.fillText(away[i], xs[i], 302);
    }
    ctx.strokeStyle = '#8ba896'; ctx.lineWidth = 2;
    for (const y of [162, 255, 349]) { ctx.beginPath(); ctx.moveTo(31, y); ctx.lineTo(w - 31, y); ctx.stroke(); }
    for (const x of xs.slice(0, 9)) { ctx.beginPath(); ctx.moveTo(x + 38, 95); ctx.lineTo(x + 38, 348); ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.font = '700 23px Arial, sans-serif'; ctx.fillText('H  9    E  1', 42, 403); ctx.fillText('H  7    E  0', 42, 455);
    ctx.fillStyle = '#dfd7bf'; ctx.fillRect(38, 482, 355, 4);
  });
}

function makeCitgoTexture() {
  return makeCanvasTexture(1024, 1024, ctx => {
    ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = '#293744'; ctx.lineWidth = 12; ctx.strokeRect(12, 12, 1000, 1000);
    const triangle = (inset, fill) => {
      ctx.beginPath();
      ctx.moveTo(512, 84 + inset);
      ctx.lineTo(168 + inset, 638 - inset);
      ctx.lineTo(856 - inset, 638 - inset);
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    triangle(0, '#d53c31');
    triangle(52, '#f1a42e');
    triangle(105, '#1c5f9e');
    ctx.fillStyle = '#12457e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 184px Arial, Helvetica, sans-serif'; ctx.fillText('CITGO', 512, 818);
  });
}

function makeFenwayWallTexture() {
  return makeCanvasTexture(1024, 512, ctx => {
    const wall = ctx.createLinearGradient(0, 0, 0, 512);
    wall.addColorStop(0, '#24583b'); wall.addColorStop(0.64, '#1a4a32'); wall.addColorStop(1, '#123725');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = x % 256 ? 'rgba(4,25,18,.16)' : 'rgba(184,206,175,.045)';
      ctx.fillRect(x, 0, 4, 512);
      ctx.strokeStyle = 'rgba(220,232,208,.08)'; ctx.lineWidth = 2;
      for (let y = 32; y < 512; y += 48) { ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 110, y + 4); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(5,28,18,.3)'; ctx.fillRect(0, 446, 1024, 66);
    ctx.strokeStyle = 'rgba(220,232,208,.18)'; ctx.lineWidth = 5; ctx.strokeRect(8, 8, 1008, 496);
  });
}

function makeFenwaySignTexture() {
  return makeCanvasTexture(1024, 256, ctx => {
    ctx.fillStyle = '#fff9ed'; ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#a3322c'; ctx.lineWidth = 18; ctx.strokeRect(12, 12, 1000, 232);
    ctx.fillStyle = '#9c302a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 105px Georgia, serif'; ctx.fillText('FENWAY PARK', 512, 133);
  });
}

function makeDotonboriAtlas() {
  return makeCanvasTexture(2048, 2048, ctx => {
    const cell = (index, paint) => {
      ctx.save();
      ctx.translate((index % 4) * 512, Math.floor(index / 4) * 512);
      paint(ctx);
      ctx.restore();
    };
    const frame = (c, background, border = '#f0e8d9') => {
      c.fillStyle = background; c.fillRect(0, 0, 512, 512);
      c.strokeStyle = border; c.lineWidth = 18; c.strokeRect(12, 12, 488, 488);
    };
    const label = (c, text, y, size, color = '#fff8e9', weight = 900) => {
      c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `${weight} ${size}px Arial, sans-serif`; c.fillText(text, 256, y, 448);
    };
    cell(0, c => {
      const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#064b8f'); bg.addColorStop(1, '#168bc2');
      frame(c, bg, '#f9f5e9');
      c.save(); c.translate(255, 226);
      for (let i = 0; i < 18; i++) {
        c.save(); c.rotate(i * Math.PI / 9);
        c.fillStyle = i % 2 ? 'rgba(255,255,255,.11)' : 'rgba(245,217,91,.22)';
        c.beginPath(); c.moveTo(-10, -28); c.lineTo(-17, -255); c.lineTo(17, -255); c.lineTo(10, -28); c.fill();
        c.restore();
      }
      c.fillStyle = '#de3b32'; c.beginPath(); c.arc(0, 0, 100, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff3dc'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 100, 0, Math.PI * 2); c.stroke();
      c.restore();
      c.strokeStyle = '#fffdf1'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 25;
      c.beginPath(); c.moveTo(208, 326); c.lineTo(220, 248); c.lineTo(198, 183); c.lineTo(143, 135); c.moveTo(198, 183); c.lineTo(264, 141); c.lineTo(307, 90);
      c.moveTo(220, 248); c.lineTo(276, 275); c.lineTo(316, 346); c.moveTo(220, 248); c.lineTo(173, 290); c.lineTo(140, 361); c.stroke();
      c.fillStyle = '#fffdf1'; c.beginPath(); c.arc(264, 108, 23, 0, Math.PI * 2); c.fill();
      label(c, 'GLICO', 416, 72, '#fffdf1');
      c.fillStyle = '#ed382f'; c.fillRect(25, 458, 462, 28);
    });
    cell(1, c => {
      const bg = c.createLinearGradient(0, 0, 512, 512); bg.addColorStop(0, '#f3d33b'); bg.addColorStop(0.6, '#f8e27c'); bg.addColorStop(1, '#dfaf20');
      frame(c, bg, '#fff4c2');
      c.fillStyle = '#aa1f24'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '900 70px Arial, sans-serif'; c.fillText('ASAHI', 32, 96);
      c.font = '700 31px Arial, sans-serif'; c.fillText('SUPER DRY', 36, 142);
      c.fillStyle = '#192634'; c.font = '700 24px Arial, sans-serif'; c.fillText('JAPAN’S NO.1 BEER', 38, 186);
      const can = c.createLinearGradient(284, 0, 464, 0);
      can.addColorStop(0, '#79828a'); can.addColorStop(0.2, '#f9faf7'); can.addColorStop(0.55, '#b6c0c7'); can.addColorStop(0.82, '#f5f7f4'); can.addColorStop(1, '#68737a');
      c.fillStyle = can; c.beginPath(); c.roundRect(293, 213, 162, 236, 26); c.fill();
      c.fillStyle = '#a42327'; c.fillRect(304, 286, 140, 91);
      c.fillStyle = '#fff9e7'; c.textAlign = 'center'; c.font = '900 26px Arial, sans-serif'; c.fillText('ASAHI', 374, 318);
      c.font = '700 17px Arial, sans-serif'; c.fillText('SUPER DRY', 374, 349);
      c.fillStyle = '#72797d'; c.beginPath(); c.ellipse(374, 218, 78, 11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(316, 232, 15, 39);
    });
    cell(2, c => {
      frame(c, '#f5e7cb', '#b5362d');
      c.fillStyle = '#ad2d27'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 52px Arial, sans-serif'; c.fillText('かに道楽', 256, 78);
      c.fillStyle = '#f1a83b'; c.strokeStyle = '#81251e'; c.lineWidth = 8;
      c.beginPath(); c.ellipse(256, 268, 116, 95, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff0cf'; c.beginPath(); c.arc(216, 244, 15, 0, Math.PI * 2); c.arc(296, 244, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#241e1c'; c.beginPath(); c.arc(216, 244, 7, 0, Math.PI * 2); c.arc(296, 244, 7, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#b42e28'; c.lineWidth = 17; c.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = 256 + side * 74, y = 292 + i * 18;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * 91, y + 33); c.lineTo(x + side * 128, y + 10 + i * 11); c.stroke();
      }
      label(c, 'KANI DORAKU', 438, 33, '#7e2724');
    });
    cell(3, c => {
      const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#102c39'); bg.addColorStop(1, '#233f45');
      frame(c, bg, '#f6df9c');
      c.fillStyle = '#f6e6be'; c.beginPath(); c.ellipse(256, 257, 142, 164, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#8d4231'; c.lineWidth = 10; c.stroke();
      c.fillStyle = '#27292a';
      for (const [x, y, r] of [[188,186,15],[285,167,17],[332,227,13],[212,274,14],[302,315,17],[176,342,11],[258,383,13]]) {
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#ed6140'; c.beginPath(); c.arc(220, 235, 13, 0, Math.PI * 2); c.arc(288, 235, 13, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#f8dd99'; c.lineWidth = 14; c.beginPath(); c.moveTo(200, 204); c.lineTo(240, 218); c.moveTo(270, 218); c.lineTo(306, 201); c.stroke();
      label(c, 'ふぐ提灯', 61, 45, '#fff3d4');
    });
    const board = (index, title, subtitle, accent, bg) => cell(index, c => {
      const gradient = c.createLinearGradient(0, 0, 512, 512); gradient.addColorStop(0, bg); gradient.addColorStop(1, '#151d27');
      frame(c, gradient, accent);
      c.fillStyle = accent; c.fillRect(30, 42, 18, 420);
      c.fillStyle = '#fff8e8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '900 56px Arial, sans-serif'; c.fillText(title, 73, 200, 400);
      c.font = '700 26px Arial, sans-serif'; c.fillText(subtitle, 76, 263, 388);
      c.fillStyle = accent; c.font = '700 22px Arial, sans-serif'; c.fillText('DOTONBORI · OSAKA', 76, 421, 388);
    });
    board(4, 'CHINTAI', 'ROOMS FOR EVERY LIFE', '#e9d68b', '#226345');
    board(5, 'PROMISE', 'YOUR NEXT STEP', '#f2c84b', '#173c63');
    board(6, 'WAON', 'WELCOME TO NAMBA', '#e97d98', '#263e68');
    board(7, 'なんば', 'SHOP · EAT · WALK', '#f2dfbc', '#862c2a');
    cell(8, c => {
      const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#173e59'); bg.addColorStop(1, '#0c2535'); frame(c, bg, '#d8c184');
      for (let row = 0; row < 5; row++) {
        const y = 112 + row * 70;
        c.strokeStyle = row % 2 ? '#f3e4bb' : '#c6e5e0'; c.lineWidth = 13;
        c.beginPath(); c.moveTo(18, y + 55);
        for (let x = 18; x < 512; x += 32) c.quadraticCurveTo(x + 16, y - 16, x + 32, y + 55);
        c.stroke();
      }
      c.fillStyle = '#e8d5a2'; c.beginPath(); c.ellipse(270, 289, 121, 50, -0.12, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 7; i++) { c.fillStyle = ['#e8563c','#f3d17a','#e95b45'][i % 3]; c.beginPath(); c.ellipse(183 + i * 26, 282 + (i % 2) * 15, 18, 24, 0, 0, Math.PI * 2); c.fill(); }
      label(c, '道頓堀 食べ歩き', 74, 35, '#fff0cd');
    });
    cell(9, c => {
      const bg = c.createLinearGradient(0, 0, 0, 512); bg.addColorStop(0, '#b73b2f'); bg.addColorStop(1, '#562a2a'); frame(c, bg, '#f5dfb0');
      c.fillStyle = '#f2e1bf'; c.fillRect(34, 103, 444, 317);
      c.strokeStyle = '#27445a'; c.lineWidth = 12;
      for (let row = 0; row < 4; row++) {
        const y = 205 + row * 53; c.beginPath(); c.moveTo(38, y + 40);
        for (let x = 38; x < 478; x += 28) c.quadraticCurveTo(x + 15, y - 12, x + 28, y + 40);
        c.stroke();
      }
      for (let i = 0; i < 5; i++) { c.fillStyle = '#d84634'; c.fillRect(88 + i * 75, 155, 52, 57); c.fillStyle = '#f6d278'; c.beginPath(); c.arc(114 + i * 75, 170, 10, 0, Math.PI * 2); c.fill(); }
      label(c, '寿司 · 酒 · 道頓堀', 66, 34, '#fff2d2');
    });
    board(10, 'NANIWA NIGHT', 'OSAKA AFTER DARK', '#ef4e42', '#124975');
    board(11, 'TAKOYAKI', 'HOT FROM THE GRILL', '#f4c14d', '#8b352b');
    board(12, 'MINAMI', 'THE CITY THAT NEVER SLEEPS', '#54d5d2', '#27334c');
    board(13, 'OSAKA', 'RIVER OF LIGHT', '#f1dc91', '#28585b');
    cell(14, c => {
      frame(c, '#34251d', '#d6a75f');
      c.fillStyle = '#f7ead1'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 82px sans-serif';
      ['た','こ','焼'].forEach((ch, i) => c.fillText(ch, 256, 132 + i * 112));
    });
    cell(15, c => {
      frame(c, '#b3352d', '#f7e6ca');
      c.fillStyle = '#fff4df'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 62px Arial, sans-serif'; c.fillText('24H NAMBA', 256, 220);
      c.font = '700 29px Arial, sans-serif'; c.fillText('OPEN · EAT · SHOP', 256, 295);
    });
  });
}

function dotonboriUV(index) {
  const x = (index % 4) / 4, y = Math.floor(index / 4) / 4;
  return [x, 1 - y - 0.25, x + 0.25, 1 - y];
}

export class City {
  constructor(scene, track, fog, theme, cityModule = null) {
    this.scene = scene; this.track = track; this.fog = fog; this.theme = theme;
    this.cityModule = cityModule || { theme };
    this.time = { value: 0 };
    this.animated = [];
    this.coarse = [];
    for (let i = 0; i < track.N; i += 3) this.coarse.push(track.pos[i]);
    this.blocks = []; // {x,z,r}
    this.buildingList = [];
    this.landmarkTargets = {};
    this.cameraCeilings = [];
    this.signs = new SignBatch();
    this.adSigns = new SignBatch();
    this.screenSigns = new SignBatch();
    this.districtSigns = new SignBatch();
    this.districtTargets = [];
    this.districtScreens = [];
    this.districtAtlas = theme.buildings.district ? makeDotonboriAtlas() : null;
    if (this.districtAtlas && theme.buildings.detail === 'high') paintCanalAtlas(this.districtAtlas);
    this.screens = [];
    this.api = this.createPluginAPI();
    if (this.cityModule.ads?.length && theme.ads?.region) registerAdRegion(theme.ads.region, this.cityModule.ads);
    this.adsEnabled = Boolean(theme.ads.region && theme.ads.density > 0);
    if (this.adsEnabled) this.adAtlas = buildAdAtlas(theme.ads.region);
    this.buildSky();
    this.buildGround();
    if (typeof this.cityModule.buildBuildings === 'function') this.cityModule.buildBuildings(this.api);
    else this.buildBuildings();
    if (typeof this.cityModule.buildLandmarks === 'function') this.cityModule.buildLandmarks(this.api);
    else {
      if (theme.landmarks === 'osaka') this.buildLandmarks();
      if (theme.landmarks === 'kyoto') this.buildKyotoLandmarks();
      if (theme.landmarks === 'tokyo') this.buildTokyoTower();
      if (theme.landmarks === 'boston') this.buildBostonLandmarks();
    }
    this.extras = typeof this.cityModule.buildExtras === 'function' ? this.cityModule.buildExtras(this.api) : null;
    if (theme.buildings.style !== 'machiya') this.buildOverheads();
    this.buildAdvertising();
    if (theme.landmarks === 'kyoto') this.buildPetals();
    const intensity = theme.signs.style === 'wood' ? 0.5 : theme.signs.style === 'backlit' ? 1.3 : 2.6;
    this.scene.add(this.signs.build(buildSignAtlas(theme), fog, this.time, intensity));
    if (this.adSigns.n) this.scene.add(this.adSigns.build(this.adAtlas, fog, this.time, theme.ads.intensity ?? 1.1));
    if (this.screenSigns.n) this.scene.add(this.screenSigns.build(this.adAtlas, fog, this.time, theme.ads.screenIntensity ?? 1.0));
    if (this.districtSigns.n) {
      this.districtSignMesh = this.districtSigns.build(this.districtAtlas, fog, this.time, 1.35);
      this.districtSignMesh.name = 'osaka-dotonbori-atlas-signs';
      this.scene.add(this.districtSignMesh);
      this.districtTargets.forEach(target => {
        target.object = this.districtSignMesh;
        target.root = this.districtSignMesh;
      });
    }
  }

  createPluginAPI() {
    return {
      THREE, scene: this.scene, track: this.track, HALF_W, rng, theme: this.theme,
      fog: this.fog, time: this.time, clearOfTrack: (x, z, r) => this.clearOfTrack(x, z, r),
      addBuilding: spec => this.addBuilding(spec),
      signs: this.signs, adSigns: this.adSigns, screenSigns: this.screenSigns,
      adCell: (kind, index) => this.adCell(kind, index), adUV,
      makeCanvasTexture, fogMaterial: material => this.fogMaterial(material),
      registerLandmark: (name, point) => this.registerLandmark(name, point),
      addOrientedInstances: (...args) => this.addOrientedInstances(...args),
    };
  }

  addBuilding({ x, z, w, d, h, rot = 0 }) {
    const projection = this.track.project(new THREE.Vector3(x, 0, z));
    const building = { x, z, w, d, h, rot, front: true, side: projection.d < 0 ? -1 : 1, s: projection.s };
    this.buildingList.push(building);
    this.blocks.push({ x, z, r: Math.hypot(w, d) * 0.55 });
    return building;
  }

  registerLandmark(name, point) {
    if (!point?.isVector3) throw new TypeError('registerLandmark expects a THREE.Vector3');
    const target = { name, point: point.clone(), object: null, root: null };
    this.landmarkTargets[name] = target;
    return target;
  }

  fogMaterial(material) {
    if (!material) throw new TypeError('fogMaterial expects a material');
    if (material.isShaderMaterial) {
      if (material.glslVersion === THREE.GLSL3 || !material.fragmentShader.includes('gl_FragColor')) {
        throw new TypeError('fogMaterial supports GLSL1 ShaderMaterial shaders that write gl_FragColor');
      }
      material.uniforms.uFogColor = this.fog.uFogColor;
      material.uniforms.uFogDensity = this.fog.uFogDensity;
      const vertexMain = /void\s+main\s*\(\s*\)\s*\{/;
      const fragmentMain = /void\s+main\s*\(\s*\)\s*\{/;
      if (!vertexMain.test(material.vertexShader) || !fragmentMain.test(material.fragmentShader)) {
        throw new TypeError('fogMaterial could not find shader main()');
      }
      material.vertexShader = material.vertexShader.replace(vertexMain, match =>
        `varying vec3 vCityPluginWorld;\n${match}\n  vCityPluginWorld=(modelMatrix*vec4(position,1.0)).xyz;`);
      const needsFog = !/vec3\s+applyFog\s*\(/.test(material.fragmentShader);
      const needsSafety = !material.fragmentShader.includes('cityPluginSafeColor');
      material.fragmentShader = material.fragmentShader.replace(fragmentMain, match =>
        `varying vec3 vCityPluginWorld;\n${needsFog ? FOG_PARS : ''}\n${needsSafety ? SAFE_COLOR_GLSL : ''}\n${match}`);
      const mainOpen = material.fragmentShader.search(fragmentMain);
      const braceOpen = material.fragmentShader.indexOf('{', mainOpen);
      let depth = 0, braceClose = -1;
      for (let i = braceOpen; i < material.fragmentShader.length; i++) {
        if (material.fragmentShader[i] === '{') depth++;
        if (material.fragmentShader[i] === '}' && --depth === 0) { braceClose = i; break; }
      }
      if (braceClose < 0) throw new TypeError('fogMaterial could not find shader main() end');
      const fogLine = needsFog ? 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vCityPluginWorld);' : '';
      material.fragmentShader = `${material.fragmentShader.slice(0, braceClose)}\n  ${fogLine}\n  gl_FragColor.rgb=cityPluginSafeColor(gl_FragColor.rgb);\n${material.fragmentShader.slice(braceClose)}`;
      material.needsUpdate = true;
      return material;
    }
    material.fog = true;
    const previousCompile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      previousCompile.call(material, shader, renderer);
      shader.uniforms.fogColor = this.fog.uFogColor;
      shader.uniforms.fogDensity = this.fog.uFogDensity;
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${FOG_PARS}\n${SAFE_COLOR_GLSL}`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <output_fragment>', '#include <output_fragment>\ngl_FragColor.rgb=cityPluginSafeColor(gl_FragColor.rgb);');
    };
    const previousKey = material.customProgramCacheKey;
    material.customProgramCacheKey = () => `${previousKey.call(material)}|city-fog-safety`;
    material.needsUpdate = true;
    return material;
  }

  clearOfTrack(x, z, r) {
    const lim = HALF_W + 5 + r; const l2 = lim * lim;
    for (const p of this.coarse) { const dx = p.x - x, dz = p.z - z; if (dx * dx + dz * dz < l2) return false; }
    return true;
  }
  clearOfBlocks(x, z, r) {
    for (const b of this.blocks) { const dx = b.x - x, dz = b.z - z; const rr = b.r + r; if (dx * dx + dz * dz < rr * rr) return false; }
    return true;
  }

  adCell(kind, index) {
    const cells = this.theme.ads.cells?.[kind];
    if (cells?.length) return cells[((index % cells.length) + cells.length) % cells.length];
    return ((index % 16) + 16) % 16;
  }

  addOrientedInstances(geometry, material, entries, name = '') {
    if (!entries.length) return null;
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    mesh.name = name;
    const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), local = new THREE.Vector3();
    const yaw = new THREE.Quaternion(), tilt = new THREE.Quaternion(), rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0), zAxis = new THREE.Vector3(0, 0, 1);
    entries.forEach((entry, index) => {
      yaw.setFromAxisAngle(yAxis, entry.rot || 0);
      local.fromArray(entry.position || [0, 0, 0]).applyQuaternion(yaw);
      position.set(entry.x, 0, entry.z).add(local);
      rotation.copy(yaw);
      if (entry.tilt) {
        tilt.setFromAxisAngle(zAxis, entry.tilt);
        rotation.multiply(tilt);
      }
      scale.fromArray(entry.scale || [1, 1, 1]);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
      if (entry.color) mesh.setColorAt(index, entry.color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return mesh;
  }

  buildSky() {
    const g = new THREE.SphereGeometry(4000, 64, 32);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        ...this.fog, uTime: this.time, uMoonDir: { value: new THREE.Vector3(0.35, 0.32, -0.88).normalize() },
        uHor: { value: new THREE.Color(...this.theme.sky.hor) },
        uMid: { value: new THREE.Color(...this.theme.sky.mid) },
        uZen: { value: new THREE.Color(...this.theme.sky.zen) },
        uCloud: { value: new THREE.Color(...this.theme.sky.cloud) },
        uStars: { value: new THREE.Color(...this.theme.sky.stars) },
        uMoonGlow: { value: new THREE.Color(...this.theme.sky.moonGlow) },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir=position*inversesqrt(max(dot(position,position),1e-8)); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }`,
      fragmentShader: `${FOG_PARS}
        uniform float uTime; uniform vec3 uMoonDir,uHor,uMid,uZen,uCloud,uStars,uMoonGlow; varying vec3 vDir;
        void main(){
          vec3 d=safeNormalize(vDir); float y=d.y;
          vec3 col = mix(uHor, uMid, smoothstep(-0.02,0.18,y));
          col = mix(col, uZen, smoothstep(0.15,0.65,y));
          col = mix(col, uCloud*0.72, 1.0-smoothstep(-0.2,0.0,y));
          float cloudDenom = abs(y+0.25)<0.05 ? (y< -0.25 ? -0.05 : 0.05) : y+0.25;
          vec2 cp = d.xz/cloudDenom*3.0; cp.x += uTime*0.01;
          float cl = vnoise(cp*1.2)*0.6+vnoise(cp*2.7)*0.3+vnoise(cp*6.0)*0.1;
          cl = smoothstep(0.55,0.75,cl)*smoothstep(0.02,0.12,y)*(1.0-smoothstep(0.2,0.55,y));
          col = mix(col, uCloud, cl*0.4);
          vec3 sp = d*420.0; float st = hash21(floor(sp.xy)+floor(sp.z)*7.0);
          float tw = 0.6+0.4*sin(uTime*3.0+st*50.0);
          col += uStars*step(0.9985,st)*smoothstep(0.15,0.45,y)*tw;
          float md = dot(d,uMoonDir);
          col += uMoonGlow*smoothstep(0.9988,0.9992,md)*1.6;
          col += uMoonGlow*pow(max(md,0.0),300.0)*0.5 + uMoonGlow*pow(max(md,0.0),20.0)*0.12;
          gl_FragColor=vec4(col,1.0);
        }`,
    });
    const sky = new THREE.Mesh(g, mat); sky.frustumCulled = false; sky.renderOrder = -10;
    this.scene.add(sky);
    // distant skyline rings
    const skylineTint = this.theme.id === 'kyoto' ? new THREE.Color(0.78, 0.77, 0.67)
      : this.theme.id === 'boston' ? new THREE.Color(0.82, 0.75, 0.64) : null;
    [[2300, 520, 5, 0.85], [3000, 760, 4, 0.55]].forEach(([R, H, rep, b], k) => {
      const tex = makeSkylineTexture(k, this.theme); tex.repeat.set(rep, 1);
      const cg = new THREE.CylinderGeometry(R, R, H, 128, 1, true); cg.translate(0, H / 2 - 5, 0);
      const tint = skylineTint || new THREE.Color(b * 1.4, b * 1.2, b * 1.5);
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false, color: tint });
      const mesh = new THREE.Mesh(cg, m); mesh.position.set(80, 0, -400); mesh.renderOrder = -9 + (1 - k); this.scene.add(mesh);
    });
  }

  buildGround() {
    const g = new THREE.PlaneGeometry(9000, 9000); g.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...this.fog,
        uTime: this.time,
        uTrafficIntensity: { value: this.theme.id === 'osaka' || this.theme.id === 'tokyo' ? 0.22 : 0 },
        uTrafficTail: { value: new THREE.Color(0.56, 0.18, 0.13) },
        uTrafficWarm: { value: new THREE.Color(...this.theme.lamps.head).multiplyScalar(0.58) },
      },
      vertexShader: `varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${FOG_PARS} uniform float uTime, uTrafficIntensity; uniform vec3 uTrafficTail, uTrafficWarm; varying vec3 vWorld;
        void main(){
          vec2 p=vWorld.xz; vec3 col=vec3(0.02,0.015,0.035)*(0.7+0.5*vnoise(p*0.5));
          vec2 g = abs(fract(p/48.0)-0.5)*48.0;
          float street = 1.0-smoothstep(3.0,4.0,min(g.x,g.y));
          col = mix(col, vec3(0.03,0.025,0.05), street);
          float line = 1.0-smoothstep(0.0,0.25,abs(min(g.x,g.y)-3.2));
          col += vec3(1.0,0.5,0.2)*line*0.25;
          vec2 cell=floor(p/48.0);
          float traffic = step(0.6,fract(( g.x<g.y ? p.y : p.x)/9.0 - uTime*(0.5+hash21(cell)) ));
          col += mix(uTrafficTail,uTrafficWarm,step(0.5,hash21(cell+3.0)))*street*traffic*(1.0-smoothstep(0.8,1.6,abs(min(g.x,g.y)-1.6)))*uTrafficIntensity;
          vec3 V=safeNormalize(cameraPosition-vWorld); float fres=pow(max(1.0-clamp(V.y,0.0,1.0),0.0),4.0);
          col += vec3(0.055,0.06,0.07)*fres*0.5;
          gl_FragColor=vec4(applyFog(col,vWorld),1.0);
        }`,
    });
    let trackMinY = Infinity;
    const point = new THREE.Vector3();
    for (let s = 0; s < this.track.length; s += 2) {
      for (const d of [-HALF_W, 0, HALF_W]) {
        this.track.sample(s, d, point);
        trackMinY = Math.min(trackMinY, point.y);
      }
    }
    const m = new THREE.Mesh(g, mat);
    m.position.y = Math.min(-0.02, trackMinY - 0.05);
    this.scene.add(m);
  }

  buildBuildings() {
    if (this.theme.buildings.style === 'machiya') return this.buildMachiyaBuildings();
    if (this.theme.buildings.style === 'brick') return this.buildBostonBuildings();
    const list = [];
    const secondRow = new Set();
    const tr = this.track;
    const district = this.theme.buildings.district;
    const heights = this.theme.buildings.heights;
    const districtMargin = 110;
    const nearDistrict = s => {
      if (!district) return false;
      const span = district.end - district.start;
      const offset = ((s - district.start) % tr.length + tr.length) % tr.length;
      return offset <= span + districtMargin || offset >= tr.length - districtMargin;
    };
    // first + second row aligned to the track
    for (let s = 0; s < tr.length; s += heights.rowMin + rng() * heights.rowRange) {
      for (const side of [-1, 1]) {
        if (district && side === district.side && nearDistrict(s)) continue;
        if (rng() < 0.08) continue;
        const w = rand(14, 30), d = rand(14, 28);
        let h = rand(heights.firstMin, heights.firstMax);
        if (rng() < heights.firstTallChance) h = rand(heights.firstTallMin, heights.firstTallMax);
        const off = HALF_W + 9 + d / 2 + rand(0, 6);
        const p = tr.sample(s, side * off);
        const r = Math.hypot(w, d) / 2 * 0.82;
        if (!this.clearOfTrack(p.x, p.z, r * 0.8) || !this.clearOfBlocks(p.x, p.z, r)) continue;
        const hd = tr.headingAt(s);
        this.blocks.push({ x: p.x, z: p.z, r });
        list.push({ x: p.x, z: p.z, w, d, h, rot: hd, front: true, side, s });
        // second row
        const off2 = off + d / 2 + rand(14, 30);
        const p2 = tr.sample(s + rand(-6, 6), side * off2);
        const w2 = rand(16, 36), d2 = rand(16, 36); const r2 = Math.hypot(w2, d2) / 2 * 0.82;
        if (this.clearOfTrack(p2.x, p2.z, r2) && this.clearOfBlocks(p2.x, p2.z, r2)) {
          this.blocks.push({ x: p2.x, z: p2.z, r: r2 });
          const h2 = rng() < heights.secondTallChance ? rand(heights.secondTallMin, heights.secondTallMax) : rand(heights.secondMin, heights.secondMax);
          secondRow.add(list.length);
          list.push({ x: p2.x, z: p2.z, w: w2, d: d2, h: h2, rot: hd, front: false });
        }
      }
    }
    // grid fill
    for (let gx = -1500; gx <= 1600; gx += 46) for (let gz = -1700; gz <= 900; gz += 46) {
      const x = gx + rand(-8, 8), z = gz + rand(-8, 8);
      const w = rand(18, 38), d = rand(18, 38); const r = Math.hypot(w, d) / 2 * 0.8;
      if (!this.clearOfTrack(x, z, r) || !this.clearOfBlocks(x, z, r)) continue;
      if (district) {
        const projection = tr.project(new THREE.Vector3(x, 0, z));
        if (nearDistrict(projection.s)
          && projection.d * district.side > HALF_W && projection.d * district.side < district.buildingOffset + 80) continue;
      }
      const distC = Math.hypot(x - 80, z - 400 * -1);
      const tall = rng() < heights.gridTallChance ? rand(heights.gridTallMin, heights.gridTallMax) : rand(heights.gridMin, heights.gridMax);
      this.blocks.push({ x, z, r });
      list.push({ x, z, w, d, h: tall * (distC > 1500 ? heights.farScale : 1), rot: 0, front: false });
    }
    this.foodSignBuildings = [];
    if (district && this.theme.id === 'osaka') {
      const used = new Set();
      for (const targetS of [220, 295, 342]) {
        const frontage = list
          .filter(b => b.front && b.side === -district.side && b.s >= district.start && b.s <= district.end && !used.has(b))
          .sort((a, b) => Math.abs(a.s - targetS) - Math.abs(b.s - targetS))[0];
        if (frontage) {
          frontage.foodSign = true;
          used.add(frontage);
          this.foodSignBuildings.push(frontage);
        }
      }
    }
    this.buildingList = list;

    const detailed = new Set(), projections = new Map(), edgeDetail = new Set();
    const buildFrontage = this.cityModule.buildFrontage;
    if (buildFrontage) {
      list.forEach((b, i) => { if (b.front) detailed.add(i); });
    } else if (this.theme.buildings.detail === 'high') {
      const point = new THREE.Vector3();
      list.forEach((b, i) => {
        const projection = tr.project(point.set(b.x, 0, b.z));
        const angle = b.rot - tr.headingAt(projection.s);
        const reach = (Math.abs(Math.cos(angle)) * b.w + Math.abs(Math.sin(angle)) * b.d) / 2;
        const frontage = b.front || (secondRow.has(i) && Math.abs(projection.d) <= HALF_W + 75);
        if (frontage || Math.abs(projection.d) - reach <= HALF_W + 75) {
          detailed.add(i); projections.set(i, projection);
          if (!frontage) edgeDetail.add(i);
        }
      });
      this.detailedBuildings = new Set([...detailed].map(i => list[i]));
    }
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const seeds = new Float32Array(list.length - detailed.size);
    const mesh = new THREE.InstancedMesh(geo, this.buildingMaterial(), list.length - detailed.size);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let farIndex = 0;
    list.forEach((b, i) => {
      q.setFromEuler(e.set(0, b.rot, 0));
      m.compose(new THREE.Vector3(b.x, 0, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      const color = new THREE.Color(...pick(this.theme.buildings.palette));
      const seed = rng();
      if (!detailed.has(i)) {
        mesh.setMatrixAt(farIndex, m);
        mesh.setColorAt(farIndex, color);
        seeds[farIndex++] = seed;
      }
    });
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    if (detailed.size) {
      if (buildFrontage) this.buildingDetailStats = buildFrontage(this.api, list, detailed);
      else buildDetailedBuildings(this, list, detailed, projections, edgeDetail);
    }

    // rooftop antennas with blinking lights
    const ant = list.filter(b => b.h > 90);
    const ag = new THREE.CylinderGeometry(0.3, 0.5, 1, 5); ag.translate(0, 0.5, 0);
    const am = new THREE.InstancedMesh(ag, new THREE.MeshStandardMaterial({ color: 0x222233, metalness: 0.8, roughness: 0.4 }), ant.length);
    const bg = new THREE.SphereGeometry(1.2, 8, 6);
    this.beacons = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.3, 0.4) }), ant.length);
    ant.forEach((b, i) => {
      const hh = rand(12, 40);
      m.compose(new THREE.Vector3(b.x, b.h, b.z), new THREE.Quaternion(), new THREE.Vector3(1, hh, 1)); am.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(b.x, b.h + hh, b.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)); this.beacons.setMatrixAt(i, m);
    });
    this.scene.add(am, this.beacons);

    // signs on track-facing buildings (Dotonbori style protruding verticals + facade horizontals)
    const up = new THREE.Vector3(0, 1, 0);
    let facadeAd = 0, towerAd = 0;
    const priorityStrips = [2, 3, 4, 5, 6, 15, 1, 0, 2, 3, 4, 5, 6, 15, 1, 0];
    list.filter(b => b.front && !b.foodSign).forEach(b => {
      if (rng() > this.theme.signs.density) return;
      const fwd = new THREE.Vector3(Math.sin(b.rot), 0, Math.cos(b.rot));
      const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
      const toTrack = right.clone().multiplyScalar(-b.side);
      const face = new THREE.Vector3(b.x, 0, b.z).addScaledVector(toTrack, b.d / 2);
      const nv = 1 + Math.floor(rng() * 2.4 * this.theme.signs.density);
      for (let k = 0; k < nv; k++) {
        const along = rand(-b.w / 2 + 2, b.w / 2 - 2);
        const sh = rand(8, 16), sw = sh / 4;
        const y = rand(5 + sh / 2, Math.max(6 + sh / 2, Math.min(b.h - sh / 2 - 2, 40)));
        const c = face.clone().addScaledVector(fwd, along).addScaledVector(toTrack, sw / 2 + 0.4); c.y = y;
        const uvr = vertUV(Math.floor(rng() * VCOUNT));
        // protruding: plane normal is fwd -> plane spans toTrack & up
        this.signs.quad(c, toTrack, up, sw, sh, uvr, rng() < 0.12 ? rng() : 0);
      }
      if (rng() < 0.75 * this.theme.signs.density) {
        const hw = Math.min(b.w * 0.85, rand(14, 24)), hh = hw / 4;
        const y = Math.min(b.h - hh / 2 - 1, rand(10, 30) + hh);
        const c = face.clone().addScaledVector(toTrack, 0.25); c.y = y;
        const rv = fwd.clone().multiplyScalar(-b.side);
        if (this.adsEnabled && rng() < 0.5 * this.theme.ads.density) {
          this.adSigns.quad(c, rv, up, hw, hh, adUV('strip', this.adCell('strip', priorityStrips[facadeAd++ % priorityStrips.length])));
        } else {
          this.signs.quad(c, rv, up, hw, hh, horzUV(Math.floor(rng() * HCOUNT)), rng() < 0.1 ? rng() : 0);
        }
      }
      if (b.h > 60 && rng() < 0.4) { // rooftop billboard
        const hw = Math.min(b.w, 22), hh = hw / 4;
        const c = new THREE.Vector3(b.x, b.h + hh / 2 + 2, b.z).addScaledVector(toTrack, b.d * 0.3);
        this.signs.quad(c, fwd.clone().multiplyScalar(-b.side), up, hw, hh, horzUV(Math.floor(rng() * HCOUNT)));
      }
    });
    // big vertical banners on tall background towers
    list.filter(b => !b.front && b.h > 140).forEach(b => {
      const fwd = new THREE.Vector3(Math.sin(b.rot), 0, Math.cos(b.rot));
      const rightV = new THREE.Vector3().crossVectors(fwd, up).normalize();
      for (const dir of [fwd, fwd.clone().negate(), rightV, rightV.clone().negate()]) {
        if (rng() < 0.5) continue;
        const half = (dir === fwd || dir.equals(fwd.clone().negate())) ? b.d / 2 : b.w / 2;
        const sh = Math.min(b.h * 0.4, 70), sw = sh / 4;
        const c = new THREE.Vector3(b.x, b.h * 0.62, b.z).addScaledVector(dir, half + 0.3);
        const tang = new THREE.Vector3().crossVectors(up, dir).normalize();
        if (this.adsEnabled && rng() < 0.5 * this.theme.ads.density) {
          this.adSigns.quad(c, tang, up, sw, sh, adUV('tall', this.adCell('tall', towerAd++)));
        } else {
          this.signs.quad(c, tang, up, sw, sh, vertUV(Math.floor(rng() * VCOUNT)));
        }
      }
    });
    if (this.theme.id === 'osaka') this.buildMinamiShopfronts(district);
    if (district) {
      this.buildOsakaDistrict();
      if (this.theme.buildings.detail === 'high') buildCanalExtras(this);
    }
  }

  buildMinamiShopfronts(district) {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const windows = [], awnings = [], doorPanels = [];
    for (const [index, b] of this.buildingList.entries()) {
      if (this.detailedBuildings?.has(b)) continue;
      if (!b.front || (district && b.side === district.side && b.s >= district.start && b.s < district.end)) continue;
      const x = b.side * (b.w / 2 + 0.14);
      windows.push({ x: b.x, z: b.z, rot: b.rot, position: [x, 1.8, 0], scale: [0.16, 2.85, b.d * 0.84], color: new THREE.Color(0xc89561) });
      doorPanels.push({ x: b.x, z: b.z, rot: b.rot, position: [x + b.side * 0.05, 1.55, b.d * 0.2], scale: [0.08, 2.5, Math.min(2.1, b.d * 0.16)], color: new THREE.Color(index % 3 === 0 ? 0x9a4031 : 0x34332f) });
      if (index % 3 !== 1) {
        awnings.push({ x: b.x, z: b.z, rot: b.rot, position: [b.side * (b.w / 2 + 0.55), 3.43, 0], scale: [0.95, 0.32, b.d * 0.9], color: new THREE.Color(index % 2 ? 0x6b392f : 0x716044) });
      }
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0xffd29b, roughness: 0.7, emissive: 0xa96530, emissiveIntensity: 0.56 }), windows, 'osaka-minami-shop-windows');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x503a2d, roughness: 0.84 }), doorPanels, 'osaka-minami-shop-doors');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x8a6040, roughness: 0.86, emissive: 0x2e170e, emissiveIntensity: 0.38 }), awnings, 'osaka-minami-shop-awnings');
  }

  buildOsakaDistrict() {
    const config = this.theme.buildings.district;
    const { start, end, side, canalNear, canalFar, buildingOffset } = config;
    const tr = this.track, up = new THREE.Vector3(0, 1, 0);
    const span = end - start, steps = Math.ceil(span / 4);
    const stripGeometry = (near, far, yOffset) => {
      const positions = new Float32Array((steps + 1) * 6), uvs = new Float32Array((steps + 1) * 4), indices = [];
      for (let i = 0; i <= steps; i++) {
        const s = start + span * i / steps;
        const a = tr.sample(s, side * near), b = tr.sample(s, side * far);
        a.y += yOffset; b.y += yOffset;
        positions.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
        const v = i / steps; uvs.set([0, v, 1, v], i * 4);
        if (i < steps) {
          const o = i * 2;
          indices.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    };
    const walkway = new THREE.Mesh(
      stripGeometry(HALF_W + 2, canalNear - 0.8, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x514c43, roughness: 0.92, metalness: 0.04 }),
    );
    walkway.name = 'osaka-dotonbori-stone-walkway';
    this.scene.add(walkway);

    const waterMaterial = this.fogMaterial(new THREE.ShaderMaterial({
      uniforms: { uTime: this.time },
      vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        void main(){
          float flow = vUv.y*74.0 + uTime*0.38 + sin(vUv.x*17.0+uTime*0.22)*1.8;
          float streak = pow(max(sin(flow),0.0),18.0);
          float shimmer = 0.5+0.5*sin(vUv.y*19.0-uTime*0.17+vUv.x*6.0);
          float bands = smoothstep(0.82,0.96,fract(vUv.y*7.0+uTime*0.035));
          vec3 reflected = mix(vec3(0.8,0.16,0.075),vec3(0.92,0.63,0.24),step(0.5,fract(vUv.y*3.0)));
          reflected = mix(reflected,vec3(0.18,0.46,0.62),step(0.75,fract(vUv.y*5.0)));
          vec3 col=vec3(0.009,0.025,0.034)+reflected*(streak*0.18+bands*shimmer*0.08);
          gl_FragColor=vec4(col,1.0);
        }`,
    }));
    const canal = new THREE.Mesh(stripGeometry(canalNear, canalFar, 0.04), waterMaterial);
    canal.name = 'osaka-dotonbori-canal';
    this.scene.add(canal);
    const canalPoint = tr.sample((start + end) * 0.5, side * ((canalNear + canalFar) * 0.5));
    canalPoint.y += 0.08;
    this.landmarkTargets.canal = { name: 'Dotonbori canal', point: canalPoint, object: canal, root: canal };

    const box = new THREE.BoxGeometry(1, 1, 1);
    const postEntries = [], railEntries = [], pavers = [], lampPosts = [], lampHeads = [];
    const machines = [], machineFaces = [];
    for (let s = start + 2; s < end; s += 6) {
      const p = tr.sample(s, side * (canalNear - 0.6)), heading = tr.headingAt(s);
      postEntries.push({ x: p.x, z: p.z, rot: heading, position: [0, 0.78, 0], scale: [0.22, 1.56, 0.22] });
      railEntries.push(
        { x: p.x, z: p.z, rot: heading, position: [0, 1.39, 0], scale: [0.18, 0.16, 6.1] },
        { x: p.x, z: p.z, rot: heading, position: [0, 0.53, 0], scale: [0.13, 0.12, 6.1] },
      );
      const stone = tr.sample(s, side * (HALF_W + 5.4));
      pavers.push({ x: stone.x, z: stone.z, rot: heading, position: [0, 0.14, 0], scale: [6.2, 0.12, 2.0] });
      if (s % 36 < 6) {
        const lp = tr.sample(s, side * (HALF_W + 1.2));
        lampPosts.push({ x: lp.x, z: lp.z, rot: heading, position: [0, 1.5, 0], scale: [0.16, 3.0, 0.16] });
        lampHeads.push({ x: lp.x, z: lp.z, rot: heading, position: [0, 3.12, 0], scale: [0.48, 0.34, 0.42] });
      }
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x473e33, roughness: 0.85, metalness: 0.52 }), postEntries, 'osaka-canal-rail-posts');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x88765d, roughness: 0.72, metalness: 0.48 }), railEntries, 'osaka-canal-rail-bars');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x676055, roughness: 0.95 }), pavers, 'osaka-canal-stone-pavers');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x3d3d38, roughness: 0.88 }), lampPosts, 'osaka-canal-lamp-posts');
    this.addOrientedInstances(box, new THREE.MeshBasicMaterial({ color: 0xffd39a }), lampHeads, 'osaka-canal-lamps');

    const houseSpecs = [
      { s: 38, floors: 7, width: 40, depth: 15, cell: 0 },
      { s: 104, floors: 6, width: 34, depth: 15, cell: 4 },
      { s: 164, floors: 8, width: 40, depth: 17, cell: 1 },
      { s: 232, floors: 7, width: 36, depth: 15, cell: 5 },
      { s: 298, floors: 6, width: 34, depth: 16, cell: 6 },
      { s: 358, floors: 8, width: 42, depth: 16, cell: 7 },
      { s: 418, floors: 7, width: 39, depth: 16, cell: 8 },
      { s: 482, floors: 9, width: 46, depth: 18, cell: 10 },
    ];
    const buildings = [], windows = [], bands = [], awnings = [], lattice = [], shopDoors = [], norens = [], chochin = [];
    const buildMat = new THREE.MeshStandardMaterial({ color: 0x403a35, roughness: 0.91, metalness: 0.12, emissive: 0x21150c, emissiveIntensity: 0.52 });
    const windowMat = new THREE.MeshStandardMaterial({ color: 0xffd79a, roughness: 0.6, emissive: 0xc57c37, emissiveIntensity: 0.82 });
    const bandMat = new THREE.MeshBasicMaterial({ color: 0xffd7a0 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0x8a332c, roughness: 0.82, emissive: 0x30100c, emissiveIntensity: 0.45 });
    for (const [index, spec] of houseSpecs.entries()) {
      const height = spec.floors * 3.25, floorHeight = height / spec.floors;
      const centerD = buildingOffset + spec.depth / 2;
      const p = tr.sample(spec.s, side * centerD), rot = tr.headingAt(spec.s);
      const building = this.addBuilding({ x: p.x, z: p.z, w: spec.depth, d: spec.width, h: height, rot });
      building.front = true; building.side = side; building.s = spec.s;
      buildings.push({ ...building, x: p.x, z: p.z, rot, position: [0, height / 2, 0], scale: [spec.depth, height, spec.width], color: new THREE.Color(pick([0x352c27, 0x43352c, 0x353b3a, 0x44362c])) });
      for (let floor = 0; floor < spec.floors; floor++) {
        bands.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.18), floor * floorHeight + 0.24, 0], scale: [0.18, 0.34, spec.width * 0.9], color: new THREE.Color(floor % 3 === 0 ? 0xffd69a : 0xf0e0c2) });
        for (let col = 0; col < 3; col++) {
          const windowCenter = (col - 1) * spec.width * 0.27;
          if (floor === 0 && col === 1) {
            shopDoors.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.19), 1.42, windowCenter], scale: [0.13, 2.62, spec.width * 0.18] });
          } else {
            windows.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.2), floor * floorHeight + 1.68, windowCenter], scale: [0.13, 1.35, spec.width * 0.17], color: new THREE.Color(rng() < 0.78 ? 0xffdba3 : 0x373a38) });
          }
        }
      }
      if (index % 2 === 0) norens.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.3), 2.5, spec.width * 0.24], scale: [0.16, 1.36, spec.width * 0.28] });
      for (const sign of [-1, 1]) {
        chochin.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.52), 4.1, sign * spec.width * 0.35], scale: [0.52, 0.76, 0.48], color: new THREE.Color(sign < 0 ? 0xc64836 : 0xe8d7b9) });
      }
      const facePoint = tr.sample(spec.s, side * (centerD - spec.depth / 2 - 0.12));
      const tangent = new THREE.Vector3(Math.sin(rot), 0, Math.cos(rot)).multiplyScalar(-side);
      const toTrack = new THREE.Vector3().crossVectors(tangent, up).normalize();
      facePoint.addScaledVector(toTrack, 0.4);
      const addBoard = (name, y, w, h, cellIndex) => {
        const center = facePoint.clone(); center.y = y;
        const quadIndex = this.districtSigns.quad(center, tangent, up, w, h, dotonboriUV(cellIndex));
        if (name) {
          const target = { name, point: center.clone(), object: null, root: null };
          this.landmarkTargets[name] = target;
          this.districtTargets.push(target);
        }
        return quadIndex;
      };
      if (spec.cell === 1) {
        addBoard('asahiWrap', height * 0.53, spec.width * 0.95, height * 0.84, 1);
      } else if (spec.cell === 8) {
        addBoard('muralFacade', height * 0.53, spec.width * 0.94, height * 0.84, 8);
        for (let x = -4; x <= 4; x++) {
          lattice.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 0.24), 3.3, x * 3.8], scale: [0.15, 2.4, 0.12] });
        }
        for (const z of [-17, -8, 1, 10, 19]) awnings.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 2.2), 6.25, z], scale: [4.8, 0.42, 4.4] });
        const roofLights = [];
        for (const z of [-14, 0, 14]) {
          roofLights.push({ x: p.x, z: p.z, rot, position: [side * (spec.depth / 2 + 1.1), height - 1.3, z], scale: [2.1, 0.12, 0.16] });
          const center = facePoint.clone().addScaledVector(tangent, z); center.y = height - 0.8;
          this.districtSigns.quad(center, tangent, up, 0.65, 0.42, dotonboriUV(15));
        }
        this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x282624, metalness: 0.72, roughness: 0.42 }), roofLights, 'osaka-mural-rooflight-arms');
      } else {
        const fullWall = this.theme.buildings.detail === 'high' && [0,4,5,6,7,10].includes(spec.cell);
        const y = fullWall ? height * 0.53 : spec.cell === 0 ? height * 0.67 : height * 0.7;
        const w = fullWall ? spec.width * 0.98 : spec.cell === 0 ? spec.width * 0.92 : spec.width * 0.86;
        const h = fullWall ? height * 0.92 : spec.cell === 0 ? height * 0.56 : Math.min(5.4, height * 0.36);
        const quadIndex = addBoard(spec.cell === 0 ? 'glicoBoard' : null, y, w, h, spec.cell);
        if (spec.cell === 10) this.districtScreens.push({ quadIndex, cells: [10, 11, 12, 13], cell: 10, phase: 0 });
      }
      if (this.theme.buildings.detail !== 'high' && ![0, 1, 8, 10].includes(spec.cell)) {
        for (let floor = 1; floor < spec.floors; floor += 2) {
          const cellIndex = [4, 5, 6, 7, 14, 15][(index + floor) % 6];
          const center = facePoint.clone(); center.y = floor * floorHeight + 1.78;
          const quadIndex = this.districtSigns.quad(center, tangent, up, spec.width * 0.72, 2.15, dotonboriUV(cellIndex));
          if (floor === 1 && spec.cell === 0) {
            const target = { name: 'glicoBoard', point: center.clone(), object: null, root: null };
            this.landmarkTargets.glicoBoard = target; this.districtTargets.push(target);
          }
        }
      }
      const verticalCenter = facePoint.clone().addScaledVector(tangent, spec.width * 0.43).addScaledVector(toTrack, 1.6);
      verticalCenter.y = height * 0.54;
      this.districtSigns.quad(verticalCenter, toTrack, up, 2.2, Math.min(12, height * 0.56), dotonboriUV(14));
      if (spec.cell !== 1 && spec.cell !== 8) {
        const shop = facePoint.clone(); shop.y = 1.65;
        this.districtSigns.quad(shop, tangent, up, spec.width * 0.8, 2.4, dotonboriUV(15));
      }
    }
    this.addOrientedInstances(box, buildMat, buildings, 'osaka-dotonbori-buildings');
    this.addOrientedInstances(box, windowMat, windows, 'osaka-dotonbori-windows');
    this.addOrientedInstances(box, bandMat, bands, 'osaka-dotonbori-floor-lightboxes');
    this.addOrientedInstances(box, windowMat, shopDoors, 'osaka-dotonbori-shopfronts');
    this.addOrientedInstances(box, awningMat, awnings, 'osaka-dotonbori-tiled-awning');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x37291f, roughness: 0.89 }), lattice, 'osaka-dotonbori-mural-lattice');
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x9a4133, roughness: 0.91, emissive: 0x36140f, emissiveIntensity: 0.35 }), norens, 'osaka-dotonbori-noren');
    this.addOrientedInstances(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffdfb5, roughness: 0.78, emissive: 0xff9b42, emissiveIntensity: 0.92 }), chochin, 'osaka-dotonbori-chochin');

    const bridgeS = 205, bridgePoint = tr.sample(bridgeS), bridgeHeading = tr.headingAt(bridgeS);
    const bridge = new THREE.Group(); bridge.name = 'osaka-ebisu-style-bridge'; bridge.position.copy(bridgePoint); bridge.rotation.y = bridgeHeading;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(canalFar - (HALF_W + 3), 0.72, 6.8), new THREE.MeshStandardMaterial({ color: 0x777061, roughness: 0.83, metalness: 0.12 }));
    deck.position.set(-side * (canalNear + canalFar) * 0.5, 1.45, 0); deck.name = 'osaka-bridge-deck'; bridge.add(deck);
    const archPoints = [
      new THREE.Vector3(-side * (canalNear + 1), 1.85, -3.0),
      new THREE.Vector3(-side * (canalNear + 8), 3.3, -3.0),
      new THREE.Vector3(-side * (canalNear + 17), 3.9, -3.0),
      new THREE.Vector3(-side * (canalNear + 26), 3.2, -3.0),
      new THREE.Vector3(-side * (canalNear + 35), 1.85, -3.0),
    ];
    const arch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPoints), 28, 0.24, 7, false), new THREE.MeshStandardMaterial({ color: 0xb9ab8b, roughness: 0.58, metalness: 0.3 }));
    bridge.add(arch);
    const bridgeRails = [];
    for (const z of [-3.0, 3.0]) {
      bridgeRails.push({ x: bridgePoint.x, z: bridgePoint.z, rot: bridgeHeading, position: [-side * (canalNear + canalFar) * 0.5, 2.25, z], scale: [0.24, 0.58, canalFar - canalNear] });
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0xb7a784, metalness: 0.34, roughness: 0.58 }), bridgeRails, 'osaka-bridge-railings');
    this.scene.add(bridge);
    const bridgeTarget = { name: 'Ebisu-style canal bridge', point: deck.getWorldPosition(new THREE.Vector3()), object: deck, root: bridge };
    this.landmarkTargets.bridge = bridgeTarget;

    const crabS = this.theme.buildings.detail === 'high' ? 215 : 248, crabPoint = tr.sample(crabS, side * (this.theme.buildings.detail === 'high' ? canalFar + 0.5 : buildingOffset - 10));
    const crabGroup = new THREE.Group(); crabGroup.name = 'osaka-mechanical-crab'; crabGroup.position.set(crabPoint.x, this.theme.buildings.detail === 'high' ? 18 : 13.4, crabPoint.z);
    crabGroup.rotation.y = tr.headingAt(crabS) + side * Math.PI / 2;
    const crabMat = new THREE.MeshStandardMaterial({ color: 0xc7432e, roughness: 0.58, metalness: 0.28, emissive: 0x4f120b, emissiveIntensity: 0.42 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(2.75, 16, 10), crabMat); body.scale.set(1.18, 0.66, 0.54); body.position.z = 0.35; body.name = 'osaka-crab-body'; crabGroup.add(body);
    const eyeGeo = new THREE.SphereGeometry(0.24, 8, 6), eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
    const eyes = new THREE.InstancedMesh(eyeGeo, eyeMat, 2), eyeMatrix = new THREE.Matrix4();
    for (let i = 0; i < 2; i++) {
      eyeMatrix.makeTranslation(i ? 0.72 : -0.72, 1.55, this.theme.buildings.detail === 'high' ? 1.65 : 0.72); eyes.setMatrixAt(i, eyeMatrix);
    }
    crabGroup.add(eyes);
    const legGeometry = new THREE.CylinderGeometry(0.13, 0.19, 1, 6);
    const legs = new THREE.InstancedMesh(legGeometry, crabMat, 16);
    crabGroup.add(legs);
    const legY = new THREE.Vector3(0, 1, 0), segment = new THREE.Vector3(), midpoint = new THREE.Vector3();
    const legQuat = new THREE.Quaternion(), legScale = new THREE.Vector3(1, 1, 1), legMatrix = new THREE.Matrix4();
    const hip = new THREE.Vector3(), knee = new THREE.Vector3(), foot = new THREE.Vector3();
    const crabMotion = this.theme.buildings.detail === 'high' ? 2.5 : 1;
    const updateCrab = t => {
      let n = 0;
      for (let sx = -1; sx <= 1; sx += 2) for (let i = 0; i < 4; i++) {
        const phase = t * 0.7 + i * 0.8 + (sx > 0 ? Math.PI : 0);
        if (crabMotion > 1) {
          hip.set(sx * 1.7, 0.6 - i * 0.42, 1.25);
          knee.set(sx * (2.5 + i * 0.06 + Math.sin(phase) * 0.08 * crabMotion), 1.35 - i * 1.15, 1.75);
          foot.set(sx * (3.0 - i * 0.08 + Math.sin(phase) * 0.1 * crabMotion), 1 - i * 1.38 + Math.cos(phase) * 0.22, 2.1);
        } else {
          hip.set(sx * 1.7, -0.2, 0.15);
          knee.set(sx * (2.6 + Math.sin(phase) * 0.18), -1.0, -0.15 + i * 0.22);
          foot.set(sx * (3.4 + Math.sin(phase) * 0.32), -2.4 + Math.cos(phase) * 0.1, -0.55 + i * 0.42);
        }
        for (let j = 0; j < 2; j++) {
          const a = j ? knee : hip, b = j ? foot : knee;
          segment.subVectors(b, a); midpoint.addVectors(a, b).multiplyScalar(0.5);
          const length = segment.length();
          legQuat.setFromUnitVectors(legY, segment.multiplyScalar(1 / length));
          legScale.set(1, length, 1); legMatrix.compose(midpoint, legQuat, legScale);
          legs.setMatrixAt(n++, legMatrix);
        }
      }
      legs.instanceMatrix.needsUpdate = true;
    };
    updateCrab(0); this.animated.push(updateCrab); this.scene.add(crabGroup);
    if (this.theme.buildings.detail === 'high') legs.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1, 1.5), 6.5);
    const crabTarget = { name: 'Kani Doraku mechanical crab', point: body.getWorldPosition(new THREE.Vector3()), object: body, root: crabGroup };
    this.landmarkTargets.crab = crabTarget;
    this.blocks.push({ x: crabPoint.x, z: crabPoint.z, r: 6 });

    const pufferS = this.theme.buildings.detail === 'high' ? 165 : 350, pufferPoint = tr.sample(pufferS, side * (buildingOffset - 9));
    const puffer = new THREE.Group(); puffer.name = 'osaka-pufferfish-lantern'; puffer.position.set(pufferPoint.x, 10.2, pufferPoint.z);
    puffer.rotation.y = tr.headingAt(pufferS) + side * Math.PI / 2;
    const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(2.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xf2dfb3, roughness: 0.85, emissive: 0xbd8240, emissiveIntensity: 0.68 }));
    lanternBody.name = 'osaka-pufferfish'; puffer.add(lanternBody);
    const spotGeo = new THREE.SphereGeometry(0.13, 6, 4), spots = new THREE.InstancedMesh(spotGeo, new THREE.MeshStandardMaterial({ color: 0x42382d, roughness: 0.8 }), 18);
    const spotMatrix = new THREE.Matrix4();
    let spotIndex = 0;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
      const x = (col - 2.5) * 0.53, y = (row - 1) * 0.66;
      spotMatrix.makeTranslation(x, y, 2.25 - Math.abs(x) * 0.13 - Math.abs(y) * 0.1);
      spots.setMatrixAt(spotIndex++, spotMatrix);
    }
    puffer.add(spots); this.scene.add(puffer);
    this.landmarkTargets.pufferfish = { name: 'Dotonbori pufferfish lantern', point: lanternBody.getWorldPosition(new THREE.Vector3()), object: lanternBody, root: puffer };

    const pedestrianBody = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 1.45, 0.3), new THREE.MeshStandardMaterial({ color: 0x232221, roughness: 0.98 }), 20);
    const pedestrianHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 6, 5), new THREE.MeshStandardMaterial({ color: 0x8a6550, roughness: 0.94 }), 20);
    for (let i = 0; i < 20; i++) {
      const s = start + 15 + i * 24, p = tr.sample(s, side * (HALF_W + 5.2)), heading = tr.headingAt(s);
      const q = new THREE.Quaternion().setFromAxisAngle(up, heading + (i % 2 ? Math.PI / 2 : -Math.PI / 2));
      const position = p.clone(); position.y = 0.95;
      pedestrianBody.setMatrixAt(i, new THREE.Matrix4().compose(position, q, new THREE.Vector3(1, 1, 1)));
      position.y = 1.82;
      pedestrianHead.setMatrixAt(i, new THREE.Matrix4().compose(position, q, new THREE.Vector3(1, 1, 1)));
    }
    pedestrianBody.name = 'osaka-dotonbori-pedestrian-silhouettes';
    this.scene.add(pedestrianBody, pedestrianHead);

    for (let s = start + 32; s < end; s += 100) {
      const p = tr.sample(s, side * (HALF_W + 2.4)), rot = tr.headingAt(s);
      machines.push({ x: p.x, z: p.z, rot, position: [0, 1.25, 0], scale: [0.95, 2.5, 0.82] });
      machineFaces.push({ x: p.x, z: p.z, rot, position: [side * 0.49, 1.35, 0], scale: [0.06, 1.8, 0.62], color: new THREE.Color(0x6a9b91) });
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x33383a, metalness: 0.28, roughness: 0.68 }), machines, 'osaka-dotonbori-vending-machines');
    this.addOrientedInstances(box, new THREE.MeshBasicMaterial({ color: 0x99d9c2 }), machineFaces, 'osaka-dotonbori-vending-displays');
  }

  buildMachiyaBuildings() {
    const config = this.theme.buildings.architecture;
    const houses = [], background = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s < this.track.length; s += rand(config.spacing[0], config.spacing[1])) {
      for (const side of [-1, 1]) {
        const depth = rand(config.depth[0], config.depth[1]);
        const width = rand(config.width[0], config.width[1]);
        const h = config.floors[0] * config.floorHeight + rand(-0.25, 0.25);
        const p = this.track.sample(s, side * (HALF_W + 4 + depth / 2));
        const radius = Math.hypot(depth, width) * 0.46;
        if (!this.clearOfTrack(p.x, p.z, radius * 0.35) || !this.clearOfBlocks(p.x, p.z, radius * 0.5)) continue;
        houses.push({ x: p.x, z: p.z, rot: this.track.headingAt(s), w: depth, d: width, h, side, s });
        this.blocks.push({ x: p.x, z: p.z, r: radius });
      }
    }
    for (let i = 0; i < config.backgroundCount; i++) {
      const s = (i * 337 + 180) % this.track.length;
      const side = i % 2 ? -1 : 1;
      const p = this.track.sample(s, side * rand(105, 180));
      const width = rand(18, 28), depth = rand(18, 26), h = rand(config.backgroundHeight[0], config.backgroundHeight[1]);
      background.push({ x: p.x, z: p.z, rot: this.track.headingAt(s), w: depth, d: width, h, side, s, background: true });
      this.blocks.push({ x: p.x, z: p.z, r: Math.hypot(depth, width) * 0.42 });
    }
    this.buildingList = [
      ...houses.map(h => ({ ...h, front: true })),
      ...background.map(h => ({ ...h, front: false })),
    ];

    const box = new THREE.BoxGeometry(1, 1, 1);
    const woodTexture = makeWoodTexture();
    const body = new THREE.MeshStandardMaterial({ map: woodTexture, color: 0xe4cfb5, emissive: 0x452512, emissiveIntensity: 0.68, roughness: 0.94 });
    const backgroundBody = new THREE.MeshStandardMaterial({ color: 0x82735e, emissive: 0x352514, emissiveIntensity: 0.62, roughness: 0.92 });
    const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture, color: 0xc4a27e, emissive: 0x503019, emissiveIntensity: 0.78, roughness: 0.9 });
    const lattice = new THREE.MeshStandardMaterial({ color: 0x60452f, emissive: 0x2d190c, emissiveIntensity: 0.68, roughness: 0.92 });
    const plaster = new THREE.MeshStandardMaterial({ color: 0xe0d2b7, emissive: 0x584020, emissiveIntensity: 0.74, roughness: 0.94 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x626963, emissive: 0x1a1f1b, emissiveIntensity: 0.42, roughness: 0.88 });
    const roofTile = new THREE.MeshStandardMaterial({ color: 0x858b81, emissive: 0x262a24, emissiveIntensity: 0.45, roughness: 0.86 });
    const lantern = new THREE.MeshStandardMaterial({ color: 0xffd59c, emissive: 0xffad57, emissiveIntensity: 1.35, roughness: 0.75 });
    const shoji = new THREE.MeshStandardMaterial({ color: 0xffe7c0, emissive: 0xf2b862, emissiveIntensity: 1.24, roughness: 0.9 });
    const backgroundWindow = new THREE.MeshStandardMaterial({ color: 0xffd69a, emissive: 0xd38d49, emissiveIntensity: 0.9, roughness: 0.85 });
    const noren = new THREE.MeshStandardMaterial({ color: 0x687b72, emissive: 0x171f17, emissiveIntensity: 0.35, roughness: 0.9 });
    const bodyEntries = [], backgroundEntries = [], backgroundWindows = [];
    for (const house of houses) {
      bodyEntries.push({
        ...house, position: [0, house.h / 2, 0], scale: [house.w, house.h, house.d],
        color: new THREE.Color(pick([0xe0cbb0, 0xd7bea1, 0xe9d5bb])),
      });
    }
    for (const b of background) {
      backgroundEntries.push({
        ...b, position: [0, b.h / 2, 0], scale: [b.w, b.h, b.d],
      });
      const floors = Math.max(2, Math.round(b.h / 3.1));
      for (let floor = 0; floor < floors; floor++) for (const z of [-b.d * 0.26, b.d * 0.26]) {
        backgroundWindows.push({
          ...b, position: [b.side * (b.w / 2 + 0.12), 1.5 + floor * 3.1, z],
          scale: [0.08, 1.25, 0.8], color: new THREE.Color(rng() < 0.66 ? 0xffd294 : 0x34322b),
        });
      }
    }
    this.addOrientedInstances(box, body, bodyEntries, 'kyoto-machiya-rowhouses');
    this.addOrientedInstances(box, backgroundBody, backgroundEntries, 'kyoto-background-buildings');
    this.addOrientedInstances(box, backgroundWindow, backgroundWindows, 'kyoto-background-windows');

    const roofPanels = [], roofTiles = [], eaves = [], ridges = [], groundFacades = [];
    const upperFacades = [], latticeBars = [], mushiko = [], shojiPanels = [], lanterns = [], norens = [];
    houses.forEach((house, index) => {
      const { w, d, h, side } = house;
      roofPanels.push(
        { ...house, position: [-w * 0.25, h + 0.62, 0], scale: [w * 0.62, 0.34, d + 1.1], tilt: 0.34 },
        { ...house, position: [w * 0.25, h + 0.62, 0], scale: [w * 0.62, 0.34, d + 1.1], tilt: -0.34 },
      );
      for (let row = 0; row < 8; row++) {
        const x = (row - 3.5) * w / 8;
        roofTiles.push({
          ...house, position: [x, h + 0.82 - Math.abs(x) * 0.34, 0],
          scale: [0.1, 0.13, d + 1.15], tilt: x < 0 ? 0.34 : -0.34,
        });
      }
      eaves.push({ ...house, position: [side * (w / 2 + 0.28), h + 0.08, 0], scale: [0.7, 0.28, d + 1.3] });
      ridges.push({ ...house, position: [0, h + 1.22, 0], scale: [0.48, 0.4, d + 1.4] });
      const frontX = side * (w / 2 + 0.22);
      groundFacades.push({ ...house, position: [side * (w / 2 + 0.12), 1.68, 0], scale: [0.1, 3.28, d - 0.4] });
      upperFacades.push({ ...house, position: [side * (w / 2 + 0.14), 4.82, 0], scale: [0.12, h - 3.45, d - 0.35] });
      for (let z = -d / 2 + 0.4; z <= d / 2 - 0.2; z += 0.68) {
        latticeBars.push({ ...house, position: [frontX, 1.72, z], scale: [0.14, 3.1, 0.1] });
      }
      for (const y of [0.15, 0.72, 1.65, 2.65, 3.23]) {
        latticeBars.push({ ...house, position: [frontX, y, 0], scale: [0.15, 0.11, d - 0.2] });
      }
      const madoX = side * (w / 2 + 0.23), madoY = 4.83;
      mushiko.push({ ...house, position: [madoX, madoY, 0], scale: [0.06, 1.2, Math.min(3.1, d - 1)] });
      for (const y of [madoY - 0.58, madoY - 0.29, madoY, madoY + 0.29, madoY + 0.58]) {
        latticeBars.push({ ...house, position: [side * (w / 2 + 0.3), y, 0], scale: [0.08, 0.07, Math.min(3.2, d - 0.9)] });
      }
      for (const z of [-Math.min(1.5, d * 0.23), Math.min(1.5, d * 0.23)]) {
        latticeBars.push({ ...house, position: [side * (w / 2 + 0.3), madoY, z], scale: [0.08, 1.24, 0.08] });
      }
      if (index % 3 !== 1) for (const z of [-d * 0.29, 0, d * 0.29]) {
        shojiPanels.push({ ...house, position: [side * (w / 2 + 0.17), 1.78, z], scale: [0.06, 2.32, 1.6] });
      }
      if (index % 3 === 0) {
        lanterns.push({ ...house, position: [side * (w / 2 + 0.55), 3.55, -d * 0.34], scale: [0.52, 0.78, 0.44] });
      }
      if (index % 5 === 1) norens.push({ ...house, position: [frontX + side * 0.16, 2.42, d * 0.2], scale: [0.12, 1.42, 1.8] });
      if (index % 11 === 0 || (this.adsEnabled && index % 23 === 0)) {
        const heading = new THREE.Vector3(Math.sin(house.rot), 0, Math.cos(house.rot));
        const right = heading.clone().multiplyScalar(-side);
        const local = new THREE.Vector3(side * (w / 2 + 0.3), index % 23 === 0 ? 6.45 : 5.1, 0).applyAxisAngle(up, house.rot);
        const center = new THREE.Vector3(house.x, 0, house.z).add(local);
        if (this.adsEnabled && index % 23 === 0) this.adSigns.quad(center, right, up, 5.4, 1.35, adUV('strip', this.adCell('strip', index)));
        else this.signs.quad(center, right, up, 3.8, 1.1, horzUV(index % HCOUNT));
      }
      if (index % 18 === 0) {
        const lightPosition = new THREE.Vector3(side * (w / 2 + 1.8), 3.7, -d * 0.34)
          .applyAxisAngle(up, house.rot).add(new THREE.Vector3(house.x, 0, house.z));
        const light = new THREE.PointLight(0xffb96d, 1.05, 12, 2);
        light.position.copy(lightPosition); this.scene.add(light);
      }
    });
    this.addOrientedInstances(box, roof, roofPanels, 'kyoto-machiya-roofs');
    this.addOrientedInstances(box, roofTile, roofTiles, 'kyoto-machiya-roof-tiles');
    this.addOrientedInstances(box, darkWood, eaves, 'kyoto-machiya-eaves');
    this.addOrientedInstances(box, darkWood, ridges, 'kyoto-machiya-ridges');
    this.addOrientedInstances(box, darkWood, groundFacades, 'kyoto-machiya-facades');
    this.addOrientedInstances(box, plaster, upperFacades, 'kyoto-machiya-upper-facades');
    this.addOrientedInstances(box, lattice, latticeBars, 'kyoto-machiya-lattice');
    this.addOrientedInstances(box, lantern, lanterns, 'kyoto-machiya-lanterns');
    this.addOrientedInstances(box, shoji, shojiPanels, 'kyoto-machiya-shoji');
    this.addOrientedInstances(box, shoji, mushiko, 'kyoto-machiya-mushiko');
    this.addOrientedInstances(box, noren, norens, 'kyoto-machiya-noren');
  }

  buildBostonBuildings() {
    const config = this.theme.buildings.architecture;
    const landmarks = this.theme.landmarkConfig;
    const houses = [], towers = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (let s = 0; s < this.track.length; s += rand(config.spacing[0], config.spacing[1])) {
      for (const side of [-1, 1]) {
        if (side === landmarks.fenwaySide && s > landmarks.fenwayCenter - landmarks.fenwayLength / 2 - 40 && s < landmarks.citgo + 35) continue;
        const depth = rand(config.depth[0], config.depth[1]);
        const width = rand(config.width[0], config.width[1]);
        const floors = Math.round(rand(config.floors[0], config.floors[1]));
        const h = floors * config.floorHeight;
        const p = this.track.sample(s, side * (HALF_W + 4.5 + depth / 2));
        const radius = Math.hypot(depth, width) * 0.44;
        if (!this.clearOfTrack(p.x, p.z, radius * 0.35) || !this.clearOfBlocks(p.x, p.z, radius * 0.5)) continue;
        houses.push({ x: p.x, z: p.z, rot: this.track.headingAt(s), w: depth, d: width, h, floors, side, s });
        this.blocks.push({ x: p.x, z: p.z, r: radius });
      }
    }
    const box = new THREE.BoxGeometry(1, 1, 1);
    const redBrickTexture = makeBrickTexture();
    const brownstoneTexture = makeBrickTexture(true);
    const brick = new THREE.MeshStandardMaterial({ map: redBrickTexture, color: 0xffffff, emissive: 0x24100a, emissiveIntensity: 0.42, roughness: 0.94 });
    const brownstone = new THREE.MeshStandardMaterial({ map: brownstoneTexture, color: 0xffffff, emissive: 0x25150f, emissiveIntensity: 0.38, roughness: 0.94 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xb5a48e, emissive: 0x241a11, emissiveIntensity: 0.28, roughness: 0.88 });
    const bay = new THREE.MeshStandardMaterial({ color: 0x785143, roughness: 0.88 });
    const windows = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.08, emissive: 0xffb65f, emissiveIntensity: 0.62 });
    const darkWindows = new THREE.MeshStandardMaterial({ color: 0x39332b, roughness: 0.45, metalness: 0.04, emissive: 0x120d08, emissiveIntensity: 0.12 });
    const sash = new THREE.MeshStandardMaterial({ color: 0x493329, roughness: 0.9 });
    const stone = new THREE.MeshStandardMaterial({ color: 0x82796c, roughness: 0.93 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x222426, metalness: 0.75, roughness: 0.45 });
    const redBrickEntries = [], brownstoneEntries = [], redFacades = [], brownFacades = [];
    const cornices = [], bays = [], glass = [], darkGlass = [], lintels = [], sashes = [], stoops = [], railings = [];
    houses.forEach((house, index) => {
      const { w, d, h, side, floors } = house;
      const brownstoneHouse = index % 4 === 0;
      const facade = { ...house, position: [side * (w / 2 + 0.12), h / 2, 0], scale: [0.12, h, d - 0.35] };
      (brownstoneHouse ? brownstoneEntries : redBrickEntries).push({ ...house, position: [0, h / 2, 0], scale: [w, h, d] });
      (brownstoneHouse ? brownFacades : redFacades).push(facade);
      cornices.push({ ...house, position: [0, h + 0.35, 0], scale: [w + 0.7, 0.7, d + 0.9] });
      for (let floor = 0; floor < floors; floor++) {
        const windowY = 1.7 + floor * config.floorHeight;
        const windowZ = d >= 12 ? [-d * 0.3, 0, d * 0.3] : [-d * 0.25, d * 0.25];
        const windowWidth = d >= 12 ? 1.05 : 1.2;
        for (const z of windowZ) {
          bays.push({ ...house, position: [side * (w / 2 + 0.3), windowY, z], scale: [0.62, 2.32, windowWidth + 0.42] });
          const warm = rng() < 0.58;
          (warm ? glass : darkGlass).push({
            ...house, position: [side * (w / 2 + 0.65), windowY, z],
            scale: [0.07, 1.9, windowWidth],
            color: new THREE.Color(warm ? 0xffd99a : 0x75685a),
          });
          lintels.push(
            { ...house, position: [side * (w / 2 + 0.68), windowY + 1.03, z], scale: [0.2, 0.18, windowWidth + 0.28] },
            { ...house, position: [side * (w / 2 + 0.68), windowY - 1.03, z], scale: [0.24, 0.2, windowWidth + 0.38] },
          );
          sashes.push(
            { ...house, position: [side * (w / 2 + 0.71), windowY, z], scale: [0.07, 1.82, 0.07] },
            { ...house, position: [side * (w / 2 + 0.71), windowY, z], scale: [0.07, 0.08, windowWidth] },
          );
        }
      }
      if (index % 3 !== 1) {
        const entryZ = rand(-d * 0.18, d * 0.18);
        for (let step = 0; step < 3; step++) {
          stoops.push({
            ...house,
            position: [side * (w / 2 + 0.35 + step * 0.42), 0.17 + step * 0.34, entryZ],
            scale: [0.46, 0.34, 2.2 - step * 0.16],
          });
        }
        stoops.push({ ...house, position: [side * (w / 2 + 1.55), 1.02, entryZ], scale: [0.9, 0.25, 2.0] });
        for (const z of [entryZ - 0.92, entryZ + 0.92]) {
          railings.push({ ...house, position: [side * (w / 2 + 1.1), 0.9, z], scale: [0.12, 1.2, 0.12] });
        }
      }
      if (this.adsEnabled && index % 17 === 0) {
        const fwd = new THREE.Vector3(Math.sin(house.rot), 0, Math.cos(house.rot));
        const right = fwd.multiplyScalar(-side);
        const local = new THREE.Vector3(side * (w / 2 + 0.3), 6, 0).applyAxisAngle(up, house.rot);
        const center = new THREE.Vector3(house.x, 0, house.z).add(local);
        this.adSigns.quad(center, right, up, 6.5, 1.6, adUV('strip', this.adCell('strip', index)));
      }
    });
    this.buildingList = houses.map(h => ({ ...h, front: true }));
    this.addOrientedInstances(box, brick, redBrickEntries, 'boston-rowhouse-brick-bodies');
    this.addOrientedInstances(box, brownstone, brownstoneEntries, 'boston-rowhouse-brownstone-bodies');
    this.addOrientedInstances(box, brick, redFacades, 'boston-rowhouse-brick-facades');
    this.addOrientedInstances(box, brownstone, brownFacades, 'boston-rowhouse-brownstone-facades');
    this.addOrientedInstances(box, trim, cornices, 'boston-rowhouse-cornices');
    this.addOrientedInstances(box, bay, bays, 'boston-rowhouse-bay-windows');
    this.addOrientedInstances(box, windows, glass, 'boston-rowhouse-windows');
    this.addOrientedInstances(box, darkWindows, darkGlass, 'boston-rowhouse-dark-windows');
    this.addOrientedInstances(box, stone, lintels, 'boston-rowhouse-stone-trim');
    this.addOrientedInstances(box, sash, sashes, 'boston-rowhouse-sashes');
    this.addOrientedInstances(box, stone, stoops, 'boston-rowhouse-stoops');
    this.addOrientedInstances(box, iron, railings, 'boston-rowhouse-railings');

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x89918e, metalness: 0.52, roughness: 0.36, emissive: 0x100d09, emissiveIntensity: 0.2 });
    const towerTrim = new THREE.MeshStandardMaterial({ color: 0xbeb19c, metalness: 0.42, roughness: 0.42 });
    const glassPanels = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.28, roughness: 0.4, emissive: 0x56381a, emissiveIntensity: 0.22 });
    const towerSpecs = [
      { s: 980, side: -1, offset: 390, w: 32, d: 28, h: 245, style: 'prudential' },
      { s: 1780, side: 1, offset: 430, w: 24, d: 18, h: 255, style: 'hancock' },
      { s: 2810, side: -1, offset: 460, w: 58, d: 38, h: 155, style: 'midrise' },
    ];
    const towerBodies = [], towerWindows = [], towerCaps = [], towerAntennae = [];
    for (const spec of towerSpecs) {
      const p = this.track.sample(spec.s, spec.side * spec.offset);
      const rot = this.track.headingAt(spec.s);
      const tower = { x: p.x, z: p.z, rot, w: spec.w, d: spec.d, h: spec.h, s: spec.s };
      towers.push(tower);
      this.blocks.push({ x: p.x, z: p.z, r: Math.hypot(spec.w, spec.d) * 0.55 });
      towerBodies.push({ ...tower, position: [0, spec.h / 2, 0], scale: [spec.w, spec.h, spec.d], color: new THREE.Color(0x8298a6) });
      towerCaps.push({ ...tower, position: [0, spec.h + 1.1, 0], scale: [spec.w + 3, 2.2, spec.d + 3] });
      if (spec.style === 'prudential') towerAntennae.push({ ...tower, position: [0, spec.h + 18, 0], scale: [0.9, 34, 0.9] });
      const rows = Math.floor(spec.h / 9);
      for (let row = 1; row < rows; row++) {
        for (let col = -1; col <= 1; col++) {
          towerWindows.push({
            ...tower, position: [col * spec.w * 0.27, row * 8.4, spec.d / 2 + 0.08],
            scale: [Math.max(1.4, spec.w * 0.17), 2.6, 0.12],
            color: new THREE.Color(row % 4 === 0 ? 0xffd79a : 0x39332b),
          });
        }
      }
    }
    this.buildingList.push(...towers.map(t => ({ ...t, front: false })));
    this.addOrientedInstances(box, towerMat, towerBodies);
    this.addOrientedInstances(box, towerTrim, towerCaps);
    this.addOrientedInstances(box, glassPanels, towerWindows);
    this.addOrientedInstances(box, towerTrim, towerAntennae);
  }

  buildKyotoLandmarks() {
    const landmarks = this.theme.landmarkConfig;
    this.cameraCeilings.push({ s0: landmarks.toriiStart - 6, s1: landmarks.toriiEnd + 6, y: 4.6 });
    const vermilion = new THREE.MeshStandardMaterial({ color: 0xb34334, emissive: 0x1b0805, emissiveIntensity: 0.35, roughness: 0.7 });
    const blackCaps = new THREE.MeshStandardMaterial({ color: 0x211f1b, roughness: 0.78, metalness: 0.14 });
    const gateLegs = [], gateBases = [], gateBeams = [];
    for (let s = landmarks.toriiStart; s <= landmarks.toriiEnd; s += landmarks.toriiStep) {
      const p = this.track.sample(s);
      const rot = this.track.headingAt(s);
      const halfSpan = HALF_W + 1.7;
      for (const x of [-halfSpan, halfSpan]) {
        gateLegs.push({ x: p.x, z: p.z, rot, position: [x, 3.2, 0], scale: [1, 6.4, 1] });
        gateBases.push({ x: p.x, z: p.z, rot, position: [x, 0.38, 0], scale: [1.42, 0.76, 1.42] });
      }
      gateBeams.push(
        { x: p.x, z: p.z, rot, position: [0, 6.7, 0], scale: [2 * (halfSpan + 1.6), 0.84, 1.55] },
        { x: p.x, z: p.z, rot, position: [0, 5.2, 0], scale: [2 * (halfSpan - 2.1), 0.48, 0.72] },
        { x: p.x, z: p.z, rot, position: [-(halfSpan - 2), 7.0, 0], scale: [4.6, 0.7, 1.45], tilt: -0.16 },
        { x: p.x, z: p.z, rot, position: [halfSpan - 2, 7.0, 0], scale: [4.6, 0.7, 1.45], tilt: 0.16 },
      );
    }
    const toriiLegMeshes = this.addOrientedInstances(new THREE.CylinderGeometry(0.62, 0.82, 1, 8), vermilion, gateLegs);
    const toriiBeamMeshes = this.addOrientedInstances(new THREE.BoxGeometry(1, 1, 1), vermilion, gateBeams);
    const toriiBaseMeshes = this.addOrientedInstances(new THREE.CylinderGeometry(0.82, 1, 1, 10), blackCaps, gateBases);
    toriiLegMeshes.name = 'kyoto-torii-legs';
    toriiBeamMeshes.name = 'kyoto-torii-beams';
    toriiBaseMeshes.name = 'kyoto-torii-black-base-caps';
    const toriiTargetS = landmarks.toriiStart + Math.ceil((landmarks.toriiEnd - landmarks.toriiStart) / 2 / landmarks.toriiStep) * landmarks.toriiStep;
    const toriiTarget = this.track.sample(toriiTargetS);
    toriiTarget.y = 6.7;
    this.landmarkTargets.toriiTunnel = { name: 'Kyoto torii tunnel', point: toriiTarget, object: toriiBeamMeshes, root: toriiBeamMeshes };

    {
      const s = landmarks.pagoda, side = landmarks.pagodaSide;
      const p = this.track.sample(s, side * (HALF_W + landmarks.pagodaOffset));
      const group = new THREE.Group(); group.name = 'kyoto-pagoda'; group.position.copy(p); group.rotation.y = this.track.headingAt(s);
      const wood = new THREE.MeshStandardMaterial({ color: 0x51382a, roughness: 0.9 });
      const plaster = new THREE.MeshStandardMaterial({ color: 0x8c7960, roughness: 0.93 });
      const roof = new THREE.MeshStandardMaterial({ color: 0x424844, roughness: 0.86 });
      let levelY = 2.5, size = 18;
      let pagodaTarget;
      for (let tier = 0; tier < 5; tier++) {
        const storyH = tier === 0 ? 5 : 4.3;
        const body = new THREE.Mesh(new THREE.BoxGeometry(size * 0.56, storyH, size * 0.48), tier % 2 ? wood : plaster);
        body.name = `kyoto-pagoda-tier-${tier + 1}`;
        body.position.y = levelY + storyH / 2; group.add(body);
        pagodaTarget = body;
        const eave = new THREE.Mesh(new THREE.BoxGeometry(size, 0.28, size * 0.84), roof);
        eave.position.y = levelY + storyH + 0.18; group.add(eave);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(size * 0.63, 1.5, 4), roof);
        cap.rotation.y = Math.PI / 4; cap.position.y = levelY + storyH + 0.95; group.add(cap);
        levelY += storyH + 1.05;
        size *= 0.79;
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 13, 8), new THREE.MeshStandardMaterial({ color: 0x756a52, metalness: 0.5, roughness: 0.58 }));
      spire.position.y = levelY + 6; group.add(spire);
      this.scene.add(group);
      this.landmarkTargets.pagoda = { name: 'Kyoto pagoda', point: pagodaTarget.getWorldPosition(new THREE.Vector3()), object: pagodaTarget, root: group };
      this.blocks.push({ x: p.x, z: p.z, r: 21 });
      this.pagodaS = s;
    }

    {
      const s = landmarks.tower, side = landmarks.towerSide;
      const p = this.track.sample(s, side * landmarks.towerOffset);
      const group = new THREE.Group(); group.position.copy(p);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x77736c, roughness: 0.92 });
      const white = new THREE.MeshStandardMaterial({ color: 0xe0ddd4, roughness: 0.56, metalness: 0.18 });
      const red = new THREE.MeshStandardMaterial({ color: 0x9c3d34, roughness: 0.62 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(42, 32, 42), baseMat); base.position.y = 16; group.add(base);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(30, 3, 30), baseMat); plinth.position.y = 33.5; group.add(plinth);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 14, 96, 16), white); shaft.position.y = 82; group.add(shaft);
      for (const y of [53, 78, 103, 126]) {
        const radius = 14 - (y - 34) * 0.1;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(radius - 0.3, radius + 0.4, 2.4, 16), red);
        band.position.y = y; group.add(band);
      }
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.4, 7, 12), white); crown.position.y = 132; group.add(crown);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xd34d3b }));
      beacon.position.y = 137; group.add(beacon);
      this.scene.add(group);
      this.blocks.push({ x: p.x, z: p.z, r: 28 });
      this.kyotoTowerS = s;
    }

    {
      const s = landmarks.sanmon, side = landmarks.sanmonSide;
      const p = this.track.sample(s, side * (HALF_W + landmarks.sanmonOffset));
      const group = new THREE.Group(); group.name = 'kyoto-sanmon'; group.position.copy(p); group.rotation.y = this.track.headingAt(s);
      const wood = new THREE.MeshStandardMaterial({ color: 0x49382a, roughness: 0.91 });
      const roof = new THREE.MeshStandardMaterial({ color: 0x353b38, roughness: 0.84 });
      for (const z of [-7.5, 7.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(2.1, 9.5, 2.1), wood);
        post.position.set(0, 4.75, z); group.add(post);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1, 18), wood); lintel.position.y = 9.4; group.add(lintel);
      const eave = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.5, 21), roof); eave.name = 'kyoto-sanmon-roof'; eave.position.y = 10.2; group.add(eave);
      const roofCap = new THREE.Mesh(new THREE.ConeGeometry(12, 3.4, 4), roof); roofCap.rotation.y = Math.PI / 4; roofCap.position.y = 11.9; group.add(roofCap);
      this.scene.add(group);
      this.landmarkTargets.sanmon = { name: 'Kyoto sanmon', point: eave.getWorldPosition(new THREE.Vector3()), object: eave, root: group };
      this.blocks.push({ x: p.x, z: p.z, r: 14 });
      this.sanmonS = s;
    }
  }

  buildBostonLandmarks() {
    const landmarks = this.theme.landmarkConfig;
    const box = new THREE.BoxGeometry(1, 1, 1);
    const side = landmarks.fenwaySide, centerS = landmarks.fenwayCenter, length = landmarks.fenwayLength, wallHeight = 11;
    const wallPosition = this.track.sample(centerS, side * (HALF_W + 0.9));
    const heading = this.track.headingAt(centerS);
    const wallGroup = new THREE.Group(); wallGroup.name = 'boston-fenway'; wallGroup.position.copy(wallPosition); wallGroup.rotation.y = heading;
    const wallMaterial = new THREE.MeshStandardMaterial({
      map: makeFenwayWallTexture(), color: 0xffffff, emissive: 0x08130b, emissiveIntensity: 0.24, roughness: 0.93,
    });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, wallHeight, length), wallMaterial);
    wall.name = 'boston-fenway-wall';
    wall.position.y = wallHeight / 2; wallGroup.add(wall);
    const scoreboardTexture = makeScoreboardTexture();
    const scoreboardMaterial = new THREE.MeshBasicMaterial({ map: scoreboardTexture, toneMapped: false });
    const scoreboard = new THREE.Mesh(new THREE.PlaneGeometry(26, 8.7), scoreboardMaterial);
    scoreboard.position.set(side * 0.72, 6.25, -24); scoreboard.rotation.y = side * Math.PI / 2;
    scoreboard.name = 'boston-fenway-scoreboard';
    wallGroup.add(scoreboard);
    const seams = [];
    for (let z = -length / 2 + 10; z < length / 2; z += 10) {
      if (z > -33 && z < -11) continue;
      seams.push({ x: wallPosition.x, z: wallPosition.z, rot: heading, position: [side * 0.72, 5.5, z], scale: [0.07, 10.8, 0.08] });
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x0b3024, roughness: 0.94 }), seams);
    this.scene.add(wallGroup);
    this.landmarkTargets.fenwayWall = { name: 'Boston Green Monster', point: wall.getWorldPosition(new THREE.Vector3()), object: wall, root: wallGroup };
    this.landmarkTargets.fenwayScoreboard = { name: 'Fenway manual scoreboard', point: scoreboard.getWorldPosition(new THREE.Vector3()), object: scoreboard, root: wallGroup };
    this.blocks.push({ x: wallPosition.x, z: wallPosition.z, r: length / 2 + 3 });
    this.fenwayS = { start: centerS - length / 2, end: centerS + length / 2, center: centerS };

    const stadiumGroup = new THREE.Group(); stadiumGroup.position.copy(wallPosition); stadiumGroup.rotation.y = heading;
    const brickMaterial = new THREE.MeshStandardMaterial({ map: makeBrickTexture(true), color: 0xffffff, roughness: 0.93, emissive: 0x25140e, emissiveIntensity: 0.34 });
    const facade = new THREE.Mesh(new THREE.BoxGeometry(14, 24, length + 8), brickMaterial);
    facade.position.set(-side * 25, 12, 0); stadiumGroup.add(facade);
    const fenwayTexture = makeFenwaySignTexture();
    const fenwaySign = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.4), new THREE.MeshBasicMaterial({ map: fenwayTexture, toneMapped: false }));
    fenwaySign.position.set(-side * 17.9, 18.2, 0); fenwaySign.rotation.y = side * Math.PI / 2;
    stadiumGroup.add(fenwaySign);
    this.scene.add(stadiumGroup);

    const seatMaterial = new THREE.MeshStandardMaterial({ color: 0x35483a, roughness: 0.91 });
    const seats = [];
    for (let row = 0; row < 10; row++) {
      seats.push({
        x: wallPosition.x, z: wallPosition.z, rot: heading,
        position: [-side * (3.5 + row * 1.45), 1.15 + row * 1.35, 0],
        scale: [0.85, 0.48, length - 6],
      });
    }
    this.addOrientedInstances(box, seatMaterial, seats);

    const towerSupports = [], lampBanks = [];
    for (const z of [-40, -20, 0, 20, 40]) {
      towerSupports.push({
        x: wallPosition.x, z: wallPosition.z, rot: heading,
        position: [-side * 3.5, 15.5, z], scale: [0.42, 31, 0.42],
      });
      lampBanks.push({
        x: wallPosition.x, z: wallPosition.z, rot: heading,
        position: [-side * 3.2, 31.5, z], scale: [0.55, 2.4, 7.2],
      });
    }
    this.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x43474a, metalness: 0.72, roughness: 0.48 }), towerSupports);
    const lights = this.addOrientedInstances(
      box,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.9, 2.1), toneMapped: false }),
      lampBanks,
    );
    lights.name = 'boston-fenway-light-towers';
    this.landmarkTargets.fenwayLights = {
      name: 'Boston Fenway light banks',
      point: wallGroup.localToWorld(new THREE.Vector3(-side * 3.2, 31.5, 0)),
      object: lights,
      root: lights,
    };

    {
      const s = landmarks.citgo;
      const citgoSide = landmarks.citgoSide;
      const p = this.track.sample(s, citgoSide * (HALF_W + landmarks.citgoOffset));
      const rot = this.track.headingAt(s);
      const group = new THREE.Group(); group.name = 'boston-citgo'; group.position.copy(p); group.rotation.y = rot;
      const brick = new THREE.MeshStandardMaterial({ map: makeBrickTexture(), color: 0xffffff, roughness: 0.91, emissive: 0x24100a, emissiveIntensity: 0.42 });
      const structure = new THREE.Mesh(new THREE.BoxGeometry(18, 24, 24), brick);
      structure.position.y = 11.5; group.add(structure);
      const windowMaterial = new THREE.MeshStandardMaterial({ color: 0xffd99a, emissive: 0x7c4c1f, emissiveIntensity: 0.45, roughness: 0.42 });
      const windows = [];
      for (const y of [3.0, 6.7, 10.4, 14.1, 17.8, 21.2]) {
        for (const z of [-8, 0, 8]) {
          windows.push({ x: p.x, z: p.z, rot, position: [citgoSide * 9.08, y, z], scale: [0.08, 1.75, 1.9] });
        }
      }
      this.addOrientedInstances(box, windowMaterial, windows);
      const signTexture = makeCitgoTexture();
      const signMaterial = new THREE.MeshStandardMaterial({
        map: signTexture, emissive: 0xffffff, emissiveMap: signTexture,
        emissiveIntensity: 1.8, roughness: 0.92, toneMapped: false,
      });
      const signX = citgoSide * 9.22, signY = 36;
      const front = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), signMaterial);
      front.name = 'boston-citgo-sign-front';
      front.position.set(signX, signY, 0); front.rotation.y = citgoSide * Math.PI / 2; group.add(front);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), signMaterial);
      back.name = 'boston-citgo-sign-back';
      back.position.set(signX, signY, 0); back.rotation.y = -citgoSide * Math.PI / 2; group.add(back);
      this.scene.add(group);
      this.landmarkTargets.citgoSign = { name: 'Boston Citgo sign', point: front.getWorldPosition(new THREE.Vector3()), object: front, root: group };
      const frameX = citgoSide * 8.62;
      const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x394044, metalness: 0.78, roughness: 0.4 });
      const frame = [];
      for (const z of [-9.4, 9.4]) {
        frame.push({ x: p.x, z: p.z, rot, position: [frameX, 35.4, z], scale: [0.56, 22, 0.56] });
      }
      for (const y of [24.6, 28.4, 32.2, 36, 39.8, 43.6, 46.2]) {
        frame.push({ x: p.x, z: p.z, rot, position: [frameX, y, 0], scale: [0.56, 0.36, 18.8] });
      }
      frame.push({ x: p.x, z: p.z, rot, position: [frameX, 35.4, 0], scale: [0.48, 22, 0.48] });
      this.addOrientedInstances(box, frameMaterial, frame, 'boston-citgo-steel-frame');
      const border = [];
      for (const z of [-9.08, 9.08]) border.push({ x: p.x, z: p.z, rot, position: [signX + citgoSide * 0.08, signY, z], scale: [0.12, 18.2, 0.18] });
      for (const y of [signY - 9.08, signY + 9.08]) border.push({ x: p.x, z: p.z, rot, position: [signX + citgoSide * 0.08, y, 0], scale: [0.12, 0.18, 18.2] });
      this.addOrientedInstances(box, new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }), border, 'boston-citgo-led-border');
      this.blocks.push({ x: p.x, z: p.z, r: 18 });
      this.citgoS = s;
    }

    {
      const s = landmarks.zakim;
      const p = this.track.sample(s);
      const group = new THREE.Group(); group.position.copy(p); group.rotation.y = this.track.headingAt(s);
      const white = new THREE.MeshStandardMaterial({ color: 0xd5dcdb, metalness: 0.38, roughness: 0.56 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(180, 4, 14), white);
      deck.position.y = 43; group.add(deck);
      const beam = (a, b, thickness, material = white) => {
        const direction = new THREE.Vector3().subVectors(b, a);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, direction.length(), thickness), material);
        mesh.position.copy(a).add(b).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
        group.add(mesh);
      };
      const cablePositions = [];
      for (const x of [-72, 72]) {
        beam(new THREE.Vector3(x, 0, 0), new THREE.Vector3(x, 84, 0), 4.2);
        beam(new THREE.Vector3(x, 84, 0), new THREE.Vector3(x - 17, 43, 0), 3.5);
        beam(new THREE.Vector3(x, 84, 0), new THREE.Vector3(x + 17, 43, 0), 3.5);
        for (let i = 0; i < 10; i++) {
          const z = (i + 1) * 7.5;
          cablePositions.push(x, 83, 0, x, 43, -z, x, 83, 0, x, 43, z);
        }
      }
      const cableGeometry = new THREE.BufferGeometry();
      cableGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cablePositions, 3));
      const cables = new THREE.LineSegments(cableGeometry, new THREE.LineBasicMaterial({ color: 0xe3e9e6 }));
      group.add(cables);
      this.scene.add(group);
      this.zakimS = s;
    }
  }

  buildingMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        ...this.fog, uTime: this.time, uNeon: { value: this.theme.buildings.neon },
        uAccent: { value: new THREE.Color(this.theme.ui.accent) },
      },
      vertexShader: `attribute float aSeed; varying vec3 vLocal; varying vec3 vN; varying vec3 vWorld; varying float vSeed; varying vec3 vTint; varying vec3 vSize; varying vec3 vViewL;
        void main(){
          vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vLocal = position*s; vN = normal; vSeed=aSeed; vSize=s;
          #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
          #else
          vTint = vec3(1.0,0.2,0.8);
          #endif
          vec4 w = modelMatrix*instanceMatrix*vec4(position,1.0); vWorld=w.xyz;
          mat3 R = mat3(instanceMatrix[0].xyz/max(s.x,1e-4), instanceMatrix[1].xyz/max(s.y,1e-4), instanceMatrix[2].xyz/max(s.z,1e-4));
          vViewL = transpose(R)*(cameraPosition - w.xyz);
          gl_Position = projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: `${FOG_PARS} uniform float uTime, uNeon; uniform vec3 uAccent;
        varying vec3 vLocal; varying vec3 vN; varying vec3 vWorld; varying float vSeed; varying vec3 vTint; varying vec3 vSize; varying vec3 vViewL;
        void main(){
          vec3 n=safeNormalize(vN); float seed=vSeed; vec3 col;
          if(n.y>0.5){
            col=vec3(0.03,0.025,0.05);
            vec2 e = vSize.xz*0.5-abs(vLocal.xz); float edge=min(e.x,e.y);
            col += vTint*2.2*(1.0-smoothstep(0.0,0.7,edge))*uNeon;
            col += vec3(0.055,0.052,0.048)*step(0.7,fract(seed*17.0))*step(1.5,edge)*step(fract(vLocal.x*0.2),0.1)*uNeon;
          } else if(n.y < -0.5){ col=vec3(0.01); }
          else {
            bool xf = abs(n.x)>0.5;
            float fw = xf ? vSize.z : vSize.x;
            float u = (xf ? vLocal.z : vLocal.x) + fw*0.5 + (n.x*3.0+n.z*7.0)*11.0;
            float h = vLocal.y;
            float style = floor(fract(seed*3.7)*4.0);
            vec2 cs = style<1.0? vec2(3.2,3.6) : style<2.0? vec2(1.7,4.0) : style<3.0? vec2(5.5,3.4) : vec2(2.6,2.9);
            vec2 c = vec2(u,h)/cs; vec2 id=floor(c); vec2 f=fract(c);
            float win = step(0.12,f.x)*step(f.x,0.88)*step(0.2,f.y)*step(f.y,0.8);
            if(style>2.0) win = step(0.25,f.y)*step(f.y,0.75);
            float r = hash21(id+seed*91.0);
            float lit = step(0.58,r) * step(0.25, hash11(id.y*1.7+seed*13.0));
            vec3 wc = mix(vec3(1.0,0.72,0.42), vec3(0.55,0.8,1.0), step(0.55,hash11(r*7.0)));
            wc = mix(wc, vec3(0.78,0.72,0.60), step(0.96, hash11(r*13.0)));
            // facade: concrete/metal panels, floor slabs, grime streaks
            float panel = vnoise(vec2(u,h)*0.8)*0.5 + vnoise(vec2(u*0.12,h*0.05))*0.5;
            float grime = vnoise(vec2(u*1.5, h*0.08))*smoothstep(0.0,0.3,f.y);
            vec3 base = (vec3(0.026,0.024,0.034) + vTint*0.008)*(0.6+0.6*panel)*(1.0-0.35*grime);
            base += uAccent*0.05*exp(-h/18.0)*uNeon;
            base += vec3(0.012)*((1.0-smoothstep(0.0,0.05,abs(f.y-0.04)))+(1.0-smoothstep(0.0,0.05,abs(f.y-0.96))));
            // window: interior-mapped room behind glass
            vec2 lo = style>2.0 ? vec2(0.0,0.25) : vec2(0.12,0.2);
            vec2 wsz = (1.0-2.0*lo)*cs;
            vec2 wf = clamp((f-lo)/(1.0-2.0*lo),0.001,0.999);
            vec3 tng = xf ? vec3(0.0,0.0,1.0) : vec3(1.0,0.0,0.0);
            vec3 Vl = safeNormalize(vViewL);
            vec3 rd = vec3(-dot(Vl,tng)/safeDenominator(wsz.x), -Vl.y/safeDenominator(wsz.y), max(dot(Vl,n),0.05)/safeDenominator(wsz.x));
            float D = 0.7 + hash11(r*5.3)*0.7;
            vec3 tw = vec3(safeRayDistance((rd.x>0.0?1.0:0.0)-wf.x,rd.x), safeRayDistance((rd.y>0.0?1.0:0.0)-wf.y,rd.y), D/safeDenominator(rd.z));
            float t = min(min(tw.x,tw.y),tw.z); vec3 hp = vec3(wf,0.0)+rd*t;
            vec3 wall = mix(vec3(0.55,0.5,0.45), vTint*0.5+0.25, step(0.8,hash11(r*2.1)));
            vec3 room;
            if(t==tw.z){ room = wall; room *= 1.0 - 0.7*step(hp.y,0.33)*step(0.15,hp.x)*step(hp.x,0.65+0.3*hash11(r*9.1)); }
            else if(t==tw.y){ room = rd.y>0.0 ? vec3(0.8)+vec3(2.5)*(1.0-smoothstep(0.0,0.12,abs(hp.x-0.5)))*(1.0-smoothstep(0.0,0.3,abs(hp.z/D-0.5))) : vec3(0.18,0.16,0.15); }
            else { room = wall*0.7; }
            room *= mix(1.0,0.45,hp.z/D);
            float blinds = step(0.72,hash11(r*17.3));
            room = mix(room, vec3(0.7)*(0.85+0.15*step(0.5,fract(wf.y*16.0))), blinds);
            float blink = 1.0; if(hash11(r*3.3)>0.97) blink = 0.4+0.6*step(0.5,fract(uTime*0.3+r*9.0));
            vec3 inside = room*wc*lit*blink*(0.35+0.6*r)*1.1 + vec3(0.004,0.004,0.008)*(1.0-lit);
            float Fw = 0.04+0.96*pow(max(1.0-clamp(dot(Vl,n),0.0,1.0),0.0),5.0);
            vec3 glassRefl = uFogColor*2.2 + vTint*0.06 + vec3(0.02,0.02,0.035);
            vec3 glass = mix(inside, glassRefl, Fw*0.85);
            col = mix(base, glass, win);
            float bandH = 16.0+floor(fract(seed*5.1)*5.0)*9.0;
            float band = (1.0-smoothstep(0.0,0.45,abs(mod(h,bandH)-bandH*0.5))) * step(0.55,fract(seed*7.3)) * step(10.0,h);
            col += vTint*band*2.8*uNeon;
            col += vTint*(1.0-smoothstep(0.0,0.9,abs(h-vSize.y+0.6)))*3.2*uNeon;
            float ud = min(u - (n.x*3.0+n.z*7.0)*11.0, fw - (u - (n.x*3.0+n.z*7.0)*11.0));
            col += vTint*(1.0-smoothstep(0.15,0.45,ud))*step(0.6,fract(seed*11.3))*2.5*uNeon;
            vec3 V=safeNormalize(cameraPosition-vWorld);
            col += mix(vec3(0.035,0.04,0.045),uAccent*0.18,uNeon)*pow(max(1.0-abs(dot(n,V)),0.0),4.0)*uNeon;
          }
          gl_FragColor=vec4(applyFog(col,vWorld),1.0);
        }`,
    });
  }

  findSpot(x, z, r, tries = 40) {
    for (let k = 0; k < tries; k++) {
      const a = rng() * Math.PI * 2, d = k * 6;
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (this.clearOfTrack(px, pz, r)) return new THREE.Vector3(px, 0, pz);
    }
    return new THREE.Vector3(x, 0, z);
  }

  buildTokyoTower() {
    const sample = this.track.sample(160, 165);
    const base = this.findSpot(sample.x, sample.z, 38);
    const group = new THREE.Group();
    group.position.copy(base);
    const red = new THREE.MeshStandardMaterial({ color: 0x9f3c31, emissive: 0x170604, metalness: 0.45, roughness: 0.48 });
    const white = new THREE.MeshStandardMaterial({ color: 0xd6d1c5, emissive: 0x080808, metalness: 0.28, roughness: 0.52 });
    const deck = new THREE.MeshStandardMaterial({ color: 0x3b3a38, metalness: 0.62, roughness: 0.44 });
    const beams = [[], []];
    const beam = (a, b, size, material) => {
      beams[material === red ? 0 : 1].push({ a, b, size });
    };
    const levels = [0, 48, 96, 144, 192, 240, 264];
    const radii = [30, 24, 18, 13, 9, 6, 4];
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i], r = radii[i], material = i % 2 ? white : red;
      for (const side of [-1, 1]) {
        beam(new THREE.Vector3(-r, y, side * r), new THREE.Vector3(r, y, side * r), 1.6, material);
        beam(new THREE.Vector3(side * r, y, -r), new THREE.Vector3(side * r, y, r), 1.6, material);
      }
      if (i === levels.length - 1) continue;
      const nextY = levels[i + 1], nextR = radii[i + 1];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        beam(
          new THREE.Vector3(sx * r, y, sz * r),
          new THREE.Vector3(sx * nextR, nextY, sz * nextR),
          2.2,
          material,
        );
      }
      for (const side of [-1, 1]) {
        beam(new THREE.Vector3(-r, y, side * r), new THREE.Vector3(nextR, nextY, side * nextR), 1, white);
        beam(new THREE.Vector3(r, y, side * r), new THREE.Vector3(-nextR, nextY, side * nextR), 1, white);
        beam(new THREE.Vector3(side * r, y, -r), new THREE.Vector3(side * nextR, nextY, nextR), 1, white);
        beam(new THREE.Vector3(side * r, y, r), new THREE.Vector3(side * nextR, nextY, -nextR), 1, white);
      }
    }
    for (const [height, size] of [[126, 30], [210, 16]]) {
      const platform = new THREE.Mesh(new THREE.BoxGeometry(size, 3, size), deck);
      platform.position.y = height;
      group.add(platform);
    }
    const unitBeam = new THREE.BoxGeometry(1, 1, 1);
    beams.forEach((items, index) => {
      const mesh = new THREE.InstancedMesh(unitBeam, index ? white : red, items.length);
      const position = new THREE.Vector3(), direction = new THREE.Vector3();
      const rotation = new THREE.Quaternion(), scale = new THREE.Vector3();
      const matrix = new THREE.Matrix4();
      items.forEach(({ a, b, size }, i) => {
        direction.subVectors(b, a);
        position.copy(a).add(b).multiplyScalar(0.5);
        rotation.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
        scale.set(size, direction.length(), size);
        matrix.compose(position, rotation, scale);
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      group.add(mesh);
    });
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.2, 34, 6), red);
    antenna.position.y = 282;
    group.add(antenna);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9f3028 }));
    beacon.position.y = 301;
    group.add(beacon);
    this.scene.add(group);
    this.blocks.push({ x: base.x, z: base.z, r: 34 });
  }

  buildLandmarks() {
    const glow = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b).multiplyScalar(0.5) });
    // --- Tsutenkaku-style tower (center of the loop) ---
    {
      const p = this.findSpot(60, -330, 30);
      const grp = new THREE.Group(); grp.position.copy(p);
      const steel = new THREE.MeshStandardMaterial({ color: 0x383b3d, metalness: 0.8, roughness: 0.35, emissive: 0x090b0c });
      for (let k = 0; k < 4; k++) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(3, 46, 3), steel);
        const a = k * Math.PI / 2 + Math.PI / 4; leg.position.set(Math.cos(a) * 10, 22, Math.sin(a) * 10);
        leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); grp.add(leg);
      }
      const base = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 18), steel); base.position.y = 46; grp.add(base);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.5, 60, 8), steel); shaft.position.y = 80; grp.add(shaft);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(12, 9, 10, 8), steel); deck.position.y = 112; grp.add(deck);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 3, 40, 8), steel); top.position.y = 137; grp.add(top);
      this.towerBands = [];
      for (let k = 0; k < 7; k++) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(6.6 - k * 0.3, 6.6 - k * 0.3, 1.3, 8, 1, true), glow(1, 1, 1)); ring.position.y = 54 + k * 8.5; grp.add(ring); this.towerBands.push(ring);
      }
      const deckRing = new THREE.Mesh(new THREE.TorusGeometry(12.3, 0.5, 6, 32), glow(3, 2, 0.7)); deckRing.rotation.x = Math.PI / 2; deckRing.position.y = 116; grp.add(deckRing);
      const holo = new THREE.Mesh(new THREE.TorusGeometry(30, 0.6, 6, 80), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.78, 0.45), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
      holo.position.y = 125; grp.add(holo);
      const holo2 = holo.clone(); holo2.scale.setScalar(0.75); holo2.material = holo.material.clone(); holo2.material.color.setRGB(0.82, 0.72, 0.56); grp.add(holo2);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), glow(6, 0.4, 0.6)); beacon.position.y = 158; grp.add(beacon);
      // vertical sign on the shaft
      this.signs.quad(new THREE.Vector3(p.x, 82, p.z + 6.6), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), 7, 28, vertUV(8));
      this.signs.quad(new THREE.Vector3(p.x, 82, p.z - 6.6), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), 7, 28, vertUV(8));
      this.scene.add(grp);
      this.animated.push(t => {
        holo.rotation.x = Math.PI / 2 + Math.sin(t * 0.4) * 0.25; holo.rotation.z = t * 0.3;
        holo2.rotation.x = Math.PI / 2 + Math.cos(t * 0.5) * 0.3; holo2.rotation.y = t * 0.4;
        this.towerBands.forEach(r => r.material.color.setRGB(1.2, 0.9, 0.65));
        beacon.visible = Math.sin(t * 4) > 0;
      });
      this.towerPos = p;
    }
    // --- Osaka Castle (outside the east of the loop) ---
    {
      const p = this.findSpot(1100, -520, 70);
      const grp = new THREE.Group(); grp.position.copy(p); grp.rotation.y = -0.4;
      const stone = new THREE.MeshStandardMaterial({ color: 0x4a4458, roughness: 0.9, emissive: 0x120a1a });
      const wall = new THREE.MeshStandardMaterial({ color: 0xe8e4f0, roughness: 0.6, emissive: new THREE.Color(0.25, 0.21, 0.3) });
      const roof = new THREE.MeshStandardMaterial({ color: 0x2f8f7a, roughness: 0.4, metalness: 0.3, emissive: new THREE.Color(0.01, 0.09, 0.075) });
      const gold = glow(3.2, 2.2, 0.6);
      const baseG = new THREE.CylinderGeometry(36, 46, 22, 4, 1); baseG.rotateY(Math.PI / 4);
      const base = new THREE.Mesh(baseG, stone); base.position.y = 11; grp.add(base);
      let y = 22; let w = 50;
      for (let k = 0; k < 5; k++) {
        const h = k === 0 ? 12 : 9;
        const wm = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.8), wall); wm.position.y = y + h / 2; grp.add(wm);
        // windows band
        const wb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 1.2, w * 0.8 + 0.2), glow(2.5, 1.6, 0.5)); wb.position.y = y + h * 0.55; grp.add(wb);
        y += h;
        const rg = new THREE.CylinderGeometry(w * 0.42, w * 0.82, 6, 4, 1); rg.rotateY(Math.PI / 4); rg.scale(1, 1, 0.8);
        const rm = new THREE.Mesh(rg, roof); rm.position.y = y + 3; grp.add(rm);
        const eave = new THREE.Mesh(new THREE.BoxGeometry(w * 1.16, 0.5, w * 0.93), gold); eave.position.y = y + 0.3; grp.add(eave);
        // gable
        const gab = new THREE.Mesh(new THREE.ConeGeometry(w * 0.25, 5, 3), roof); gab.position.set(0, y + 5, w * 0.36); gab.rotation.x = 0.2; grp.add(gab);
        y += 5; w *= 0.78;
      }
      const shachi = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 6), gold); shachi.position.set(w * 0.4, y + 2.5, 0); grp.add(shachi);
      const shachi2 = shachi.clone(); shachi2.position.x = -w * 0.4; grp.add(shachi2);
      // floodlight beams
      for (let k = 0; k < 4; k++) {
        const bm = new THREE.Mesh(new THREE.CylinderGeometry(2, 14, 260, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.20, 0.17), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        bm.position.set((k % 2 ? 1 : -1) * 40, 130, (k < 2 ? 1 : -1) * 40); bm.rotation.z = (k % 2 ? -1 : 1) * 0.25; bm.rotation.x = (k < 2 ? 1 : -1) * 0.2;
        grp.add(bm);
        this.animated.push(t => { bm.rotation.z = (k % 2 ? -1 : 1) * (0.2 + 0.15 * Math.sin(t * 0.5 + k)); });
      }
      this.scene.add(grp);
    }
    // --- Ferris wheel near the start straight ---
    {
      const p = this.findSpot(220, 140, 34);
      const grp = new THREE.Group(); grp.position.set(p.x, 0, p.z); grp.rotation.y = 0.15;
      const R = 42;
      const steel = new THREE.MeshStandardMaterial({ color: 0x331018, metalness: 0.6, roughness: 0.4 });
      for (const sx of [-4, 4]) {
        for (const a of [-0.35, 0.35]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(1.5, R + 8, 1.5), steel); leg.position.set(sx, (R + 8) / 2, 0); leg.rotation.x = 0; leg.rotation.z = 0; leg.position.z = 0; const l = leg; l.rotation.x = a; l.position.z = Math.sin(a) * (R + 8) / 2 * -1; grp.add(l); }
      }
      const wheel = new THREE.Group(); wheel.position.y = R + 10; wheel.rotation.y = Math.PI / 2;
      const red = glow(3.5, 0.2, 0.3);
      for (const z of [-3, 3]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, 0.5, 8, 96), red); t.position.z = z; wheel.add(t); const t2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, 0.3, 6, 64), glow(3, 1.5, 0.3)); t2.position.z = z; wheel.add(t2); }
      const spokeG = new THREE.BoxGeometry(0.25, R * 2, 0.25);
      const cabG = new THREE.BoxGeometry(3, 3.4, 3);
      this.cabins = [];
      for (let k = 0; k < 24; k++) {
        const a = k / 24 * Math.PI * 2;
        const sp = new THREE.Mesh(spokeG, glow(1.6, 0.3, 0.6)); sp.rotation.z = a; wheel.add(sp);
        const cab = new THREE.Mesh(cabG, glow(...[[0.3, 2, 3], [3, 0.4, 2.2], [3, 2.4, 0.4]][k % 3]));
        cab.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(cab); this.cabins.push(cab);
      }
      grp.add(wheel); this.scene.add(grp);
      this.animated.push(t => { wheel.rotation.z = t * 0.05; this.cabins.forEach(c => c.rotation.z = -wheel.rotation.z); });
      this.blocks.push({ x: p.x, z: p.z, r: 20 });
    }
    // --- Giant mechanical crab on a building facing the start straight ---
    {
      const s = 110; const side = -1;
      const tr = this.track; const p = tr.sample(s, side * (HALF_W + 9));
      const hd = tr.headingAt(s);
      const grp = new THREE.Group(); grp.position.set(p.x, 14, p.z); grp.rotation.y = hd + Math.PI / 2 * -side; grp.scale.setScalar(0.22);
      const shell = new THREE.MeshStandardMaterial({ color: 0xd8202a, roughness: 0.35, metalness: 0.3, emissive: new THREE.Color(0.25, 0.015, 0.025) });
      const body = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), shell); body.scale.set(1.5, 0.6, 1); grp.add(body);
      for (const sx of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), glow(4, 4, 4)); eye.position.set(sx * 2.2, 4.5, 4.2); grp.add(eye);
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3), shell); stalk.position.set(sx * 2.2, 3, 4); grp.add(stalk);
        const arm = new THREE.Group(); arm.position.set(sx * 7, 0, 3); grp.add(arm);
        const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7), shell); a1.rotation.z = sx * 1.0; a1.position.set(sx * 2.5, 2, 0); arm.add(a1);
        const claw = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), shell); claw.scale.set(1, 1.6, 0.8); claw.position.set(sx * 5, 6, 1); arm.add(claw);
        this.animated.push(t => { arm.rotation.z = sx * 0.25 * Math.sin(t * 1.6); arm.rotation.x = 0.2 * Math.sin(t * 1.6 + sx); });
        for (let k = 0; k < 3; k++) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.3, 9), shell);
          leg.position.set(sx * (7 + k * 0.5), -2, -2 + k * 2.2); leg.rotation.z = sx * 1.1; grp.add(leg);
          this.animated.push(t => { leg.rotation.z = sx * (1.1 + 0.15 * Math.sin(t * 2 + k)); });
        }
      }
      this.scene.add(grp);
      const fwd = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
      this.signs.quad(new THREE.Vector3(p.x, 25, p.z), fwd.clone().multiplyScalar(-side).negate().multiplyScalar(-1), new THREE.Vector3(0, 1, 0), 20, 5, horzUV(13));
    }
    // --- Running man mega billboard ---
    {
      const s = 420; const side = 1; const tr = this.track;
      const p = tr.sample(s, side * (HALF_W + 26)); const hd = tr.headingAt(s);
      const tex = makeRunnerTexture();
      const bb = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0.9, 0.9, 0.9), fog: false }));
      bb.position.set(p.x, 48, p.z); bb.rotation.y = hd + Math.PI + 0.5 * side;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(36, 36, 1), new THREE.MeshStandardMaterial({ color: 0x111122, metalness: 0.7 }));
      frame.position.copy(bb.position); frame.rotation.copy(bb.rotation); frame.translateZ(-0.7);
      const post = new THREE.Mesh(new THREE.BoxGeometry(3, 31, 3), frame.material); post.position.set(p.x, 15, p.z);
      this.scene.add(bb, frame, post);
      this.animated.push(t => { bb.material.color.setScalar(0.82 + 0.08 * Math.sin(t * 2)); });
    }
  }

  buildOverheads() {
    const tr = this.track;
    const steel = new THREE.MeshStandardMaterial({ color: 0x33383c, metalness: 0.75, roughness: 0.38 });
    const up = new THREE.Vector3(0, 1, 0);
    const gantry = (s, label, kind) => {
      const p = tr.sample(s); const hd = tr.headingAt(s);
      const fwd = new THREE.Vector3(Math.sin(hd), 0, Math.cos(hd));
      const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
      const grp = new THREE.Group(); grp.position.copy(p); grp.rotation.y = hd;
      const H = 11, W = HALF_W + 2;
      for (const sx of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, H, 1.2), steel); post.position.set(sx * W, H / 2, 0); grp.add(post); }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + 1.2, 2.2, 1.2), steel); beam.position.y = H; grp.add(beam);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + 1.3, 0.25, 1.3), steel); strip.position.y = H - 1.2; grp.add(strip);
      this.scene.add(grp);
      const c = p.clone().addScaledVector(fwd, -0.65); c.y += H + 3.6;
      const adCell = s < 500 ? (label === 12 ? 2 : 3) : Math.floor(s / tr.length * 16) % 16;
      if (this.adsEnabled) this.adSigns.quad(c, right, up, 20, 5, adUV('strip', this.adCell('strip', adCell)));
      else this.signs.quad(c, right, up, 20, 5, horzUV(label));
      const c2 = p.clone().addScaledVector(fwd, 0.65); c2.y += H + 3.6;
      if (this.adsEnabled) this.adSigns.quad(c2, right.clone().negate(), up, 20, 5, adUV('strip', this.adCell('strip', adCell)));
      else this.signs.quad(c2, right.clone().negate(), up, 20, 5, horzUV(label));
    };
    gantry(0, 12, 'start');
    [0.2, 0.33, 0.45, 0.58, 0.68, 0.8].forEach((f, k) => gantry(f * tr.length, [7, 10, 20, 0, 11, 6][k]));

  }

  buildAdvertising() {
    if (!this.adsEnabled) return;
    const up = new THREE.Vector3(0, 1, 0);
    const steel = new THREE.MeshStandardMaterial({ color: 0x292f33, metalness: 0.72, roughness: 0.42 });
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.76, 0.48).multiplyScalar(0.8) });
    const boardGeo = new THREE.BoxGeometry(16.6, 8.6, 0.5);
    const postGeo = new THREE.BoxGeometry(0.38, 17, 0.38);
    const catwalkGeo = new THREE.BoxGeometry(18, 0.35, 1.8);
    const railGeo = new THREE.BoxGeometry(18, 0.1, 0.1);
    const armGeo = new THREE.BoxGeometry(16.4, 0.12, 0.35);
    const lampGeo = new THREE.BoxGeometry(0.75, 0.18, 0.8);
    const autoWide = this.theme.ads.autoWide || (this.theme.ads.region === 'us' ? [6, 8, 9, 6] : [0, 1, 2, 3]);
    let boardIndex = 0, slot = 0;
    for (let s = 80; s < this.track.length; s += 130 + rng() * 50) {
      const district = this.theme.buildings.district;
      if (district && s >= district.start && s < district.end) continue;
      const side = slot++ % 2 ? -1 : 1;
      const forcedAuto = this.theme.ads.featuredStart && s < 650;
      if (!forcedAuto && rng() > this.theme.ads.density) continue;
      const p = this.track.sample(s, side * (HALF_W + 7));
      const fwd = new THREE.Vector3(Math.sin(this.track.headingAt(s)), 0, Math.cos(this.track.headingAt(s)));
      const normal = this.track.right[this.track.idx(Math.floor(s / this.track.seg))]
        .clone().multiplyScalar(-side * 0.866).addScaledVector(fwd, -0.5).normalize();
      const group = new THREE.Group();
      group.position.set(p.x, 17, p.z);
      group.rotation.y = Math.atan2(normal.x, normal.z);
      group.add(new THREE.Mesh(boardGeo, steel));
      const postLeft = new THREE.Mesh(postGeo, steel); postLeft.position.set(-6.5, -9.5, -0.2); group.add(postLeft);
      const postRight = new THREE.Mesh(postGeo, steel); postRight.position.set(6.5, -9.5, -0.2); group.add(postRight);
      const catwalk = new THREE.Mesh(catwalkGeo, steel); catwalk.position.set(0, -4.5, -0.4); group.add(catwalk);
      const rail = new THREE.Mesh(railGeo, steel); rail.position.set(0, -4.1, 0.35); group.add(rail);
      const arm = new THREE.Mesh(armGeo, steel); arm.position.set(0, 4.65, 0.2); group.add(arm);
      for (const x of [-5.2, 0, 5.2]) {
        const head = new THREE.Mesh(lampGeo, lamp); head.position.set(x, 4.5, 0.52); group.add(head);
      }
      this.scene.add(group);
      const center = new THREE.Vector3(p.x, 17, p.z).addScaledVector(normal, 0.28);
      const right = new THREE.Vector3().crossVectors(up, normal).normalize();
      const cell = this.adCell('wide', forcedAuto ? autoWide[boardIndex % autoWide.length] : 4 + ((boardIndex - 4 + 12) % 12));
      this.adSigns.quad(center, right, up, 16, 8, adUV('wide', cell));
      boardIndex++;
    }

    if (this.theme.landmarks !== 'tokyo') return;
    const candidates = this.buildingList
      .filter(b => b.h > 110)
      .sort((a, b) => b.h - a.h)
      .slice(0, 240)
      .map(b => ({ b, projection: this.track.project(new THREE.Vector3(b.x, 0, b.z)) }))
      .filter(({ projection }) => Math.abs(projection.d) < 260)
      .sort((a, b) => Math.abs(a.projection.d) - Math.abs(b.projection.d));
    const selected = [];
    for (const { b, projection } of candidates) {
      if (selected.length >= 4) break;
      if (selected.some(screen => Math.abs(screen.s - projection.s) < 480)) continue;
      const fwd = new THREE.Vector3(Math.sin(b.rot), 0, Math.cos(b.rot));
      const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
      const toward = this.track.sample(projection.s).sub(new THREE.Vector3(b.x, 0, b.z)).setY(0).normalize();
      const dirs = [fwd, fwd.clone().negate(), right, right.clone().negate()];
      const normal = dirs.reduce((best, dir) => dir.dot(toward) > best.dot(toward) ? dir : best).clone();
      const half = Math.abs(normal.dot(fwd)) > 0.5 ? b.d / 2 : b.w / 2;
      const width = Math.min(32, Math.max(20, b.w * 0.9)), height = width / 2;
      const center = new THREE.Vector3(b.x, b.h * 0.68, b.z).addScaledVector(normal, half + 0.32);
      const group = new THREE.Group(); group.position.copy(center); group.rotation.y = Math.atan2(normal.x, normal.z);
      group.add(new THREE.Mesh(new THREE.BoxGeometry(width + 1.1, height + 0.8, 0.6), steel));
      this.scene.add(group);
      const face = center.clone().addScaledVector(normal, 0.32);
      const tangent = new THREE.Vector3().crossVectors(up, normal).normalize();
      const offset = selected.length;
      const initialCell = offset * 3;
      const quadIndex = this.screenSigns.quad(face, tangent, up, width, height, adUV('wide', this.adCell('wide', initialCell)));
      this.screens.push({ quadIndex, offset, cell: initialCell, s: projection.s });
      selected.push({ s: projection.s });
    }
  }

  buildFlyers() {
    const n = 260;
    const g = new THREE.BoxGeometry(2.4, 0.9, 5);
    this.flyers = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    this.flyerData = [];
    for (let i = 0; i < n; i++) {
      const axis = rng() < 0.5 ? 0 : 1; const dir = rng() < 0.5 ? -1 : 1;
      const lane = Math.floor(rand(-30, 30)) * 50;
      this.flyerData.push({ axis, dir, lane: lane + rand(-5, 5), y: 45 + Math.floor(rng() * 5) * 25, t: rand(-1800, 1800), v: rand(25, 60) });
      this.flyers.setColorAt(i, dir > 0 ? new THREE.Color(4, 0.4, 0.5) : new THREE.Color(3, 3, 4));
    }
    this.flyers.frustumCulled = false;
    this.scene.add(this.flyers);
  }

  buildKoi() {
    const g = new THREE.SphereGeometry(1, 48, 24); g.scale(2.6, 2.0, 13);
    const tail = new THREE.ConeGeometry(4.5, 9, 3, 1); tail.rotateX(-Math.PI / 2); tail.scale(1, 0.25, 1); tail.translate(0, 0, -16);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uTime: this.time, uColor: { value: new THREE.Color(1, 0.45, 0.1) } },
      vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){ vec3 p=position; float k=clamp((6.0-p.z)/26.0,0.0,1.0); p.x += sin(p.z*0.22 - uTime*4.0)*k*k*4.0; vP=position;
          vec4 mv=modelViewMatrix*vec4(p,1.0); vV=-mv.xyz; vN=normalMatrix*normal; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
        vec3 safeNormalize(vec3 v){ return v*inversesqrt(max(dot(v,v),1e-8)); }
        void main(){ float f=pow(max(1.0-abs(dot(safeNormalize(vN),safeNormalize(vV))),0.0),2.0);
          float spots = step(0.5, sin(vP.z*0.5+2.0)*sin(vP.x*0.8+vP.z*0.2));
          vec3 c = mix(uColor, vec3(1.0,0.95,0.95), spots);
          float scan = 0.6+0.4*step(0.5,fract(vP.z*0.8 - uTime*2.0));
          gl_FragColor=vec4(c*(0.25+f*2.2)*scan, 0.75); }`,
    });
    this.koi = [];
    const c = this.towerPos || new THREE.Vector3();
    for (let k = 0; k < 5; k++) {
      const m = mat.clone(); m.uniforms.uTime = this.time; m.uniforms.uColor = { value: k % 2 ? new THREE.Color(1, 0.45, 0.1) : new THREE.Color(1, 0.15, 0.35) };
      const fish = new THREE.Group(); fish.add(new THREE.Mesh(g, m), new THREE.Mesh(tail, m));
      fish.scale.setScalar(1.2 + rng() * 0.8);
      this.scene.add(fish);
      this.koi.push({ fish, r: 140 + k * 70, h: 90 + k * 22, sp: (0.08 + rng() * 0.05) * (k % 2 ? 1 : -1), ph: rng() * 6.28, c });
    }
  }

  buildPetals() {
    const n = 600; const pos = new Float32Array(n * 3); const rnd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = rand(0, 300); pos[i * 3 + 1] = rand(0, 120); pos[i * 3 + 2] = rand(0, 300); rnd[i] = rng(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.NormalBlending,
      uniforms: { uTime: this.time, uPR: { value: Math.min(devicePixelRatio, 2) } },
      vertexShader: `uniform float uTime; uniform float uPR; attribute float aR; varying float vR;
        void main(){ vec3 B=vec3(300.0,120.0,300.0); vec3 p=position + vec3(sin(uTime*0.5+aR*20.0)*6.0 + uTime*4.0, -uTime*(2.0+aR*3.0), cos(uTime*0.4+aR*9.0)*6.0);
          vec3 c=cameraPosition-B*0.5; c.y=cameraPosition.y-40.0; p = mod(p - c, B) + c; vR=aR;
          vec4 mv=viewMatrix*vec4(p,1.0); gl_PointSize = (1.4+aR*1.3)*uPR*120.0/max(-mv.z,1.0); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vR; void main(){ vec2 d=gl_PointCoord-0.5; d.x*=1.6; float a=1.0-smoothstep(0.18,0.5,length(d)); gl_FragColor=vec4(vec3(1.0,0.2+vR*0.12,0.42)*0.65, a*0.72); }`,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; this.scene.add(pts);
  }

  update(t, dt) {
    this.time.value = t;
    this.extras?.update?.(dt, t);
    this.animated.forEach(f => f(t));
    this.screens.forEach(screen => {
      const cell = (screen.offset * 3 + Math.floor(t / 6) % 3) % 16;
      if (cell !== screen.cell) {
        screen.cell = cell;
        this.screenSigns.updateUV(screen.quadIndex, adUV('wide', this.adCell('wide', cell)));
      }
    });
    this.districtScreens.forEach(screen => {
      const frame = Math.floor(t / 3.5) % screen.cells.length;
      const cell = screen.cells[frame];
      if (cell !== screen.cell) {
        screen.cell = cell;
        this.districtSigns.updateUV(screen.quadIndex, dotonboriUV(cell));
      }
    });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    this.flyerData?.forEach((f, i) => {
      f.t += f.v * f.dir * dt; if (f.t > 1900) f.t = -1900; if (f.t < -1900) f.t = 1900;
      if (f.axis === 0) { v.set(f.t, f.y, f.lane - 400); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.dir > 0 ? Math.PI / 2 : -Math.PI / 2); }
      else { v.set(f.lane, f.y, f.t - 400); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.dir > 0 ? 0 : Math.PI); }
      m.compose(v, q, one); this.flyers.setMatrixAt(i, m);
    });
    if (this.flyers) this.flyers.instanceMatrix.needsUpdate = true;
    this.koi?.forEach(k => {
      const a = t * k.sp + k.ph;
      k.fish.position.set(k.c.x + Math.cos(a) * k.r, k.h + Math.sin(t * 0.3 + k.ph) * 10, k.c.z + Math.sin(a) * k.r);
      k.fish.rotation.y = -a + (k.sp > 0 ? 0 : Math.PI);
    });
    if (this.beacons) this.beacons.visible = Math.sin(t * 2.5) > -0.2;
  }
}
