import { theme as base } from './boston.js';
import { buildShore, featuredAds } from './istanbul/shore.js';
import { buildFrontage, buildStreetLife } from './istanbul/streets.js';
import musicModule from '../music/istanbul.js';

export { musicModule };

export const theme = {
  ...base,
  id: 'istanbul', label: 'ISTANBUL', kanji: 'イスタンブール',
  subtitle: 'GOLDEN HORN NIGHT RUN · ISTANBUL',
  sky: { ...base.sky, hor: [0.24, 0.135, 0.065], mid: [0.025, 0.055, 0.12], zen: [0.006, 0.015, 0.045] },
  fog: { color: 0x1d3048, density: 0.00042 },
  light: { ...base.light, hemiI: 0.85, moonI: 0.95, exposure: 1.0 },
  bloom: { strength: 0.16, radius: 0.12, threshold: 1.5 },
  buildings: { ...base.buildings, style: 'machiya' },
  signs: { words: ['ÇAY BAHÇESİ', 'LOKANTA', 'BÖREK', 'KEBAP', 'BALIK', 'SİMİT', 'KAHVE', 'PASTANE', 'BAKKAL', 'ECZANE', 'HAMAM', 'OTEL', 'BEYOĞLU', 'KARAKÖY', 'EMİNÖNÜ', 'GALATA'], style: 'wood', density: 0.5 },
  ads: { region: 'istanbul', density: 0.48, intensity: 0.65, featuredStart: false },
  landmarks: 'istanbul', landmarkConfig: {}, music: 'istanbul', plate: 'istanbul',
  ui: { accent: '#ac3538', secondary: '#aabbd0', highlight: '#dfb967', deep: '#101d32' },
};

export const ads = [
  ['Ülker', 'MUTLU BİR AN', 'package', '#b61f2b', '#f1c462'],
  ['Turkcell', 'HAYAT PAYLAŞINCA GÜZEL', 'package', '#142849', '#ffcf22'],
  ['Efes', 'PILSEN · 1969', 'beer', '#102b50', '#dab971'],
  ['Beko', 'EVİNİZİN YANINDA', 'package', '#f1eee6', '#087fc1'],
  ['Arçelik', 'İYİLİĞİ AŞKLA TASARLAR', 'package', '#a1202b', '#eee6d7'],
  ['Koton', 'ŞEHRİN RİTMİ', 'shoe', '#171f2b', '#e7d4ba'],
  ['Simit Sarayı', 'HER ZAMAN TAZE', 'coffee', '#7e2029', '#dcaf60'],
  ['Türk Telekom', 'DEĞERLİ HİSSETTİRİR', 'package', '#143e65', '#cf3882'],
  ['Pınar', 'YAŞAM PINARIM', 'package', '#f0e9d9', '#27834f'],
  ['Eti', 'MUTLULUK DENİNCE', 'package', '#a7202b', '#eab952'],
  ['Mavi', 'İSTANBUL', 'shoe', '#123759', '#e4ded0'],
  ['Kahve Dünyası', 'BİR FİNCAN MUTLULUK', 'coffee', '#273f2a', '#d9b87d'],
].map(([brand, product, kind, bg, accent]) => ({ brand, product, kind, bg, accent, ink: ['Beko','Pınar'].includes(brand)?'#173d50':'#fff4df', line: 'İstanbul · Gece ve gündüz', url: '' }));

function kit(api) {
  const T = api.THREE, groups = new Map();
  const geometries = {
    box: new T.BoxGeometry(1, 1, 1),
    panel: new T.PlaneGeometry(1,1).rotateY(Math.PI/2),
    frontpanel: new T.PlaneGeometry(1,1),
    cylinder: new T.CylinderGeometry(1, 1, 1, 8),
    cone: new T.ConeGeometry(1, 1, 12),
    dome: new T.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2),
    ring: new T.TorusGeometry(1, 0.07, 4, 12),
    roof: new T.CylinderGeometry(0.35, 1, 1, 4, 1, false, Math.PI / 4),
  };
  function add(shape, color, p, scale, rot = 0, glow = false) {
    const key = shape + color + glow;
    if (!groups.has(key)) groups.set(key, { shape, color, glow, entries: [] });
    groups.get(key).entries.push({ x: p[0], z: p[2], position: [0, p[1], 0], scale, rot });
  }
  function line(a, b, radius, color, glow = false) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const g = new T.CylinderGeometry(radius, radius, v.length(), 5);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    // Cable segments share a single mesh after concatenation below.
    const key = 'lines' + color + glow;
    if (!groups.has(key)) groups.set(key, { color, glow, lines: [] });
    groups.get(key).lines.push(g.toNonIndexed());
  }
  function flush() {
    const meshes = [];
    for (const [name, b] of groups) {
      const mat = api.fogMaterial(new T.MeshStandardMaterial({ color: b.color, roughness: 0.82, side:b.shape?.includes('panel')?T.DoubleSide:T.FrontSide, emissive: b.glow ? b.color : 0x000000, emissiveIntensity: typeof b.glow==='number'?b.glow:b.glow ? 0.65 : 0 }));
      if (b.lines) {
        const g = new T.BufferGeometry();
        for (const attr of ['position', 'normal', 'uv']) {
          const arrays = b.lines.map(l => l.attributes[attr].array);
          const data = new Float32Array(arrays.reduce((n, a) => n + a.length, 0));
          let offset = 0; for (const a of arrays) { data.set(a, offset); offset += a.length; }
          g.setAttribute(attr, new T.BufferAttribute(data, attr === 'uv' ? 2 : 3));
        }
        const m = new T.Mesh(g, mat); api.scene.add(m); meshes.push(m);
      } else meshes.push(api.addOrientedInstances(geometries[b.shape], mat, b.entries, 'istanbul-' + name));
    }
    return meshes;
  }
  return { add, line, flush };
}

export function buildBuildings(api) {
  const k = kit(api), T = api.THREE;
  const skyline = api.makeCanvasTexture(2048, 512, ctx => {
    ctx.clearRect(0, 0, 2048, 512);
    ctx.fillStyle = '#172433';
    for (let x = 0; x < 2048; x += 18) {
      const h = 22 + api.rng() * 35 + Math.sin(x / 170) * 18;
      ctx.fillRect(x, 512 - h, 19, h);
    }
    for (let x = 90; x < 2048; x += 270) {
      ctx.fillRect(x - 30, 438, 60, 74);
      ctx.beginPath(); ctx.arc(x, 438, 31, Math.PI, 0); ctx.fill();
      for (const dx of [-45, 45]) { ctx.fillRect(x + dx, 394, 4, 118); ctx.beginPath(); ctx.moveTo(x + dx - 2, 394); ctx.lineTo(x + dx + 2, 373); ctx.lineTo(x + dx + 6, 394); ctx.fill(); }
    }
  });
  skyline.wrapS = T.RepeatWrapping; skyline.repeat.set(4, 1);
  api.scene.traverse(m => { if (m.geometry?.type === 'CylinderGeometry' && m.geometry.parameters.radiusTop > 2000) { m.material.map = skyline; m.material.color.set(0xffffff); m.material.needsUpdate = true; } });
  buildFrontage(api);
}

function site(api, s, offset, radius) {
  for (let d = offset; d < offset + 300; d += 20) {
    const p = api.track.sample(s, d);
    if (api.clearOfTrack(p.x, p.z, radius)) return p;
  }
  return null;
}

export function buildLandmarks(api) {
  const k = kit(api), T = api.THREE;
  function mosque(name, x, z, blue) {
    const p = new T.Vector3(x,0,z); if (!api.clearOfTrack(x,z,76)) throw new Error(name+' footprint intersects track');
    const wall = blue ? 0xb8bab0 : 0xc17e69, lead = 0x394754;
    const add = (shape, color, x, y, z, scale, glow = false) => k.add(shape, color, [p.x + x, y+8, p.z + z], scale, 0, color===wall?.17:glow);
    add('box', 0x7d7567, 0, -3, 0, [150, 10, 130]);
    add('box', wall, 0, 15, 0, [60, 28, 52]);
    add('cylinder', wall, 0, blue?27:35, 0, [blue?19:17, 12, blue?19:17]);
    add('dome', lead, 0, blue?33:44, 0, [blue?20:18, blue?10:12, blue?20:18]);
    for (const z of [-29, 29]) {
      add('box', wall, 0, 13, z, [40, 24, 22]);
      add('dome', lead, 0, blue?22:25, z, [21, blue?10:15, 19]);
    }
    for (const x of [-27, 27]) for (const z of [-23, 23]) {
      add('box', wall, x, 12, z, [17, 22, 18]);
      if(blue) add('dome', lead, x, 24, z, [11, 11, 11]);
      else add('roof',0x885142,x,24,z,[13,4,13]);
      add('box', wall, x * 1.17, blue?8:12, z * 1.2, blue?[5,16,7]:[9,24,12]);
    }
    if(!blue) for(const x of [-23,23]) {
      add('box',0xa96b55,x,18,-35,[9,36,18]);
      add('roof',0x885142,x,37,-35,[8,3,16]);
      for(const z of [-13,13]) add('box',0xa96b55,x*1.62,15,z,[13,30,9]);
    }
    for (const x of [-46, 46]) for (const z of (blue ? [-43, 0, 43] : [-40, 40])) {
      const h = blue ? 54 : 53;
      add('cylinder', wall, x, 5, z, [4.1, 10, 4.1]);
      add('cylinder', wall, x, h / 2, z, [1.9, h, 1.9]);
      for (const y of [h * 0.53, h * 0.72, ...(blue ? [h * 0.85] : [])]) {
        add('cylinder', wall, x, y, z, [3, 1.3, 3]);
        add('cylinder', 0xc69b54, x, y + 0.8, z, [3.05, 0.22, 3.05], true);
      }
      add('cone', lead, x, h + 5, z, [2.2, 11, 2.2]);
      add('cylinder', 0xcaa75b, x, h + 11.5, z, [0.25, 3, 0.25], true);
    }
    for (let x = -17; x <= 17; x += 5.5) for (const y of [8, 17]) {
      add('box', 0x4b4033, x, y, -40.2, [2.8, 4.5, 0.25]);
      add('dome', 0x4b4033, x, y+2.25, -40.2, [1.4,1.5,.2]);
      add('box', 0xc4934d, x, y, -40.4, [1.8, 3.7, 0.12], true);
      add('box',wall,x+2.5,y,-41,[.8,7,2]);
    }
    for (const x of [-35.7,35.7]) for(let z=-25;z<=25;z+=7) {
      add('box',0x463d32,x,16,z,[.3,4,2]);
      add('box',0xc4934d,x+Math.sign(x)*.2,16,z,[.1,3,1.2],true);
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) add('cylinder', 0xe4b976, Math.cos(a) * (blue?19:17), blue?29:37, Math.sin(a) * (blue?19:17), [0.65, 3.7, 0.65], true);
    add('cylinder', 0xcda552, 0, blue?45:58, 0, [0.25, 4, 0.25], true);
    api.registerLandmark(name, new T.Vector3(p.x, 43, p.z));
  }
  mosque('Hagia Sophia', 450, 135, false);
  mosque('Blue Mosque', 960, 100, true);
  const p = site(api, 1920, 70, 18);
  if (p) {
    const add = (shape, color, y, scale) => k.add(shape, color, [p.x, p.y + y, p.z], scale);
    add('cylinder', 0x9d9075, 23, [12, 46, 12]);
    add('cylinder', 0xbab19a, 43, [15, 3, 15]);
    add('cylinder', 0x4b4540, 47, [12.8, 6, 12.8]);
    add('cylinder', 0xc5ad86, 51, [14, 2, 14]);
    add('cone', 0x263743, 63, [15, 24, 15]);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 9) {
      k.add('box', 0xe2ae62, [p.x + Math.sin(a) * 12.8, p.y + 47, p.z + Math.cos(a) * 12.8], [2.3, 3.5, 0.3], a, true);
      for (const y of [12, 25, 35]) k.add('box', 0x343a3c, [p.x + Math.sin(a) * 12, p.y + y, p.z + Math.cos(a) * 12], [1.2, 2.8, 0.3], a);
    }
    api.registerLandmark('Galata Tower', p.clone().add(new T.Vector3(0, 40, 0)));
  }
  k.flush();
}

export function buildExtras(api) {
  const T = api.THREE, k = kit(api);
  const water = buildShore(api);
  const streetLife = buildStreetLife(api);
  featuredAds(api);
  const bp = new T.Vector3(550,0,260);
  const led = [];
  if (bp) {
    const bridge=kit(api);
    const x0 = bp.x - 320, z = bp.z, y = 22;
    bridge.add('box', 0x646b70, [bp.x, y, z], [640, 3, 25]);
    for (const x of [x0 + 100, x0 + 540]) {
      for (const dz of [-16, 16]) {
        if(!api.clearOfTrack(bp.x+dz,bp.z-(x-bp.x),4)) throw new Error('Bridge tower intersects track');
        bridge.add('box', 0x9d9b91, [x, 93.5, z + dz], [5, 187, 5]);
      }
      for (const h of [55,175]) bridge.add('box',0x9d9b91,[x,h,z],[5,4,37]);
    }
    for (const dz of [-13, 13]) for (let i = 0; i < 80; i++) {
      const x = x0 + i * 8, nx = x + 8;
      const height = a => a < x0 + 100 ? 26 + (a - x0) / 100 * 150 : a > x0 + 540 ? 176 - (a - x0 - 540) / 100 * 150 : 65 + 111 * (Math.cosh((a - x0 - 320) / 220)-1)/(Math.cosh(1)-1);
      bridge.line([x, height(x), z + dz], [nx, height(nx), z + dz], 0.45, 0x9a9d99);
      if (i % 2 === 0) bridge.line([x, y, z + dz], [x, height(x), z + dz], 0.14, 0x7f8e95);
      led.push({ x, z: z + dz, position: [0, y + 2, 0], scale: [8.05, 0.6, 0.6] });
      led.push({ x, z: z + dz, position: [0, height(x), 0], scale: [1.3, 1.3, 1.3] });
      if(i%4===0) led.push({x,z:z+dz,position:[0,(height(x)+y)/2,0],scale:[.3,(height(x)-y)*.7,.3]});
    }
    const root=new T.Group(); root.position.copy(bp);root.position.y=0;root.rotation.y=Math.PI/2;api.scene.add(root);
    for(const m of bridge.flush()) {root.add(m);m.position.x-=bp.x;m.position.z-=bp.z;}
    for(const e of led) {const x=e.x;e.x=bp.x+e.z-bp.z;e.z=bp.z-x+bp.x;}
    api.registerLandmark('Bosphorus Bridge', new T.Vector3(bp.x, 100, bp.z-220));
  }
  const ledMat = api.fogMaterial(new T.MeshStandardMaterial({ color: 0x8fbdff, emissive: 0x3688ff, emissiveIntensity: 2.8 }));
  api.addOrientedInstances(new T.BoxGeometry(1, 1, 1), ledMat, led, 'bridge-leds');
  const flag = api.makeCanvasTexture(384, 256, ctx => {
    ctx.fillStyle = '#b32230'; ctx.fillRect(0, 0, 384, 256);
    ctx.fillStyle = '#fff3df'; ctx.beginPath(); ctx.arc(147, 128, 65, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b32230'; ctx.beginPath(); ctx.arc(166, 116, 53, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3df'; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 33; ctx.lineTo(239 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  });
  const flags = [];
  const cartSign=api.makeCanvasTexture(512,256,ctx=>{
    ctx.fillStyle='#a12a2e';ctx.fillRect(0,0,512,256);ctx.fillStyle='#f2d6a1';ctx.textAlign='center';ctx.font='bold 78px Arial';ctx.fillText('SİMİT',256,95);
    ctx.strokeStyle='#e2aa55';ctx.lineWidth=18;
    for(let x=80;x<500;x+=116){ctx.beginPath();ctx.ellipse(x,177,40,27,0,0,Math.PI*2);ctx.stroke();}
  });
  const cartPoint=api.track.sample(1550,-23.5);
  const cartArt=new T.Mesh(new T.PlaneGeometry(3.2,1.6),api.fogMaterial(new T.MeshStandardMaterial({map:cartSign,emissiveMap:cartSign,emissive:0xffffff,emissiveIntensity:.5})));
  cartArt.position.copy(cartPoint);cartArt.position.y+=2.1;cartArt.rotation.y=api.track.headingAt(1550)+Math.PI;api.scene.add(cartArt);
  k.add('box',0x8e292c,[cartPoint.x,cartPoint.y+.8,cartPoint.z],[3,1.5,1.7]);
  const flagMat = api.fogMaterial(new T.MeshStandardMaterial({ map: flag, emissiveMap:flag,emissive:0xffffff,emissiveIntensity:.25,roughness: 1 }));
  const streetSites=[80,280,650,1480,1520,1560,1600,1640,2100,2500,2900,3300,3700,4100,4500];
  for (const s of streetSites) {
    const p = api.track.sample(s, -19), y = p.y;
    k.add('cylinder', 0x38444a, [p.x, y + 4, p.z], [0.13, 8, 0.13]);
    k.add('box', 0x353d40, [p.x, y + 8, p.z], [0.8, 0.9, 0.8]);
    k.add('box', 0xe4b975, [p.x, y + 8, p.z], [0.58, 0.65, 0.58], 0, true);
    k.add('cone', 0x38444a, [p.x, y + 8.65, p.z], [0.65, 0.6, 0.65]);
    {
      const mesh = new T.Mesh(new T.PlaneGeometry(5.4, 3.6, 6, 1), flagMat);
      mesh.position.set(p.x, y + 6.3, p.z); mesh.rotation.y = api.track.headingAt(s) + Math.PI;
      api.scene.add(mesh); flags.push(mesh);
    }
    const q = api.track.sample(s + 9, s>1400&&s<1770?-24:-20);
    k.add('box', 0x8e292c, [q.x, q.y + 0.9, q.z], [2.4, 1.3, 1.4]);
    k.add('box', 0x8fb7b1, [q.x, q.y + 1.9, q.z], [2.3, 0.8, 1.3]);
    k.add('roof', 0x9f3534, [q.x, q.y + 2.6, q.z], [2.1, 0.5, 1.4]);
    for (let i = 0; i < 5; i++) k.add('ring', 0xe2a750, [q.x - 0.8 + i * 0.4, q.y + 1.7, q.z - 0.7], [0.21, 0.21, 0.21],0,true);
    for (let i = 0; i < 3; i++) {
      k.add('cylinder', 0x6b4932, [q.x + i * 2, q.y + 0.6, q.z + 4], [0.65, 0.12, 0.65]);
      k.add('cylinder', 0x413b33, [q.x + i * 2, q.y + 0.3, q.z + 4], [0.1, 0.6, 0.1]);
      k.add('box', 0xe3aa5c, [q.x + i * 2, q.y + 4.3 - Math.sin(i) * 0.3, q.z + 4], [0.5, 0.75, 0.5], 0, true);
    }
    k.line([q.x, q.y + 4.5, q.z + 4], [q.x + 4, q.y + 4.3, q.z + 4], 0.035, 0x393a37);
  }
  for(let s=1510;s<1630;s+=6) {
    const p=api.track.sample(s,-26), q=api.track.sample(s+6,-26);
    const y=p.y+5.6+Math.sin((s-1510)*.15)*.35;
    k.add('box',0xffc879,[p.x,y,p.z],[.32,.48,.32],0,2.2);
    k.line([p.x,y+.3,p.z],[q.x,q.y+5.9+Math.sin((s-1504)*.15)*.35,q.z],.045,0x343b3c);
    if(s%30===10) k.add('cylinder',0x38444a,[p.x,p.y+3,p.z],[.12,6,.12]);
  }
  // Rails follow the same sampled curve as the tram, outside the road barriers.
  for (let s = 1450; s < 1750; s += 5) for (const d of [-21, -19.6]) {
    const a = api.track.sample(s, d), b = api.track.sample(s + 5, d);
    k.line([a.x, a.y + 0.15, a.z], [b.x, b.y + 0.15, b.z], 0.08, 0x777b78);
    if (d === -21) {
      k.line([a.x, a.y + 5.6, a.z], [b.x, b.y + 5.6, b.z], 0.06, 0x474c50);
      if(s%30===0) k.line([a.x,a.y,a.z],[a.x,a.y+6.4,a.z],.09,0x474c50);
    }
  }
  k.flush();
  const tram = new T.Group(); api.scene.add(tram);
  const part = (color, x, y, z, w, h, d, glow = false) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), api.fogMaterial(new T.MeshStandardMaterial({ color, emissive: glow ? color : 0, emissiveIntensity: 0.5 })));
    m.position.set(x, y, z); tram.add(m);
  };
  part(0x982e31, 0, 1.2, 0, 2.5, 1.8, 8);
  part(0xd6c7a6, 0, 2.7, 0, 2.5, 1.4, 8);
  part(0x353e45, 0, 3.6, 0, 2.8, 0.3, 8.4);
  for (const x of [-1.27, 1.27]) for (let z = -3; z <= 3; z += 1.2) part(0xc4aa77, x, 2.7, z, 0.05, 1, 0.85, true);
  for (const z of [-4.03, 4.03]) { part(0xc3b693, 0, 2.7, z, 1.8, 1, 0.05, true); part(0xe6c386, 0, 1, z, 0.45, 0.45, 0.08, true); }
  for (const z of [-2.5, 2.5]) part(0x242a30, 0, 0.4, z, 2.8, 0.65, 0.6);
  for (const a of [-0.65, 0.65]) { part(0x4d5052, a, 4.5, 0, 0.1, 1.8, 0.1); tram.children[tram.children.length - 1].rotation.z = a; }
  part(0x4d5052, 0, 5.3, 0, 2.1, 0.1, 0.1);
  return { update(dt, t) {
    streetLife.update(dt, t);
    const hue=.6+Math.sin(t*.065)*.25;
    ledMat.color.setHSL(hue, .7, .65);
    ledMat.emissive.copy(ledMat.color);
    water.uniforms.uHue.value=hue;
    const s = 1530 + (Math.sin(t * 0.055) * 0.5 + 0.5) * 80;
    tram.position.copy(api.track.sample(s, -20.3)); tram.rotation.y = api.track.headingAt(s);
    for (const f of flags) {
      const pos = f.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 2 + t * 1.7) * 0.12);
      pos.needsUpdate = true; f.geometry.computeVertexNormals();
    }
  } };
}
