// ST PETERSBURG — shared helpers: instance batching, procedural textures, materials.
// Everything here is procedural; no external assets.

// Collects instance entries per (geometry, material) key and flushes them as
// a handful of InstancedMeshes so the whole city stays inside the draw budget.
export class Batch {
  constructor(api) { this.api = api; this.groups = new Map(); }
  group(key, makeGeometry, makeMaterial) {
    let g = this.groups.get(key);
    if (!g) { g = { geometry: makeGeometry(), material: makeMaterial(), entries: [] }; this.groups.set(key, g); }
    return g;
  }
  push(key, makeGeometry, makeMaterial, entry) {
    this.group(key, makeGeometry, makeMaterial).entries.push(entry);
  }
  flush(prefix = 'stpetersburg') {
    const meshes = [];
    for (const [key, g] of this.groups) {
      const mesh = this.api.addOrientedInstances(g.geometry, g.material, g.entries, `${prefix}-${key}`);
      if (mesh) meshes.push(mesh);
    }
    this.groups.clear();
    return meshes;
  }
  get size() { let n = 0; for (const g of this.groups.values()) n += g.entries.length; return n; }
}

// Anchor on the track centre line: everything is placed in a local frame where
// +z is along the track heading and +x is the LEFT side (negative track offset).
export function anchor(api, s) {
  const p = api.track.sample(s, 0);
  return { s, x: p.x, z: p.z, y: p.y, rot: api.track.headingAt(s) };
}

// local x for a point `dist` metres to the side `side` (+1 = positive track offset)
export const lateral = (side, dist) => -side * dist;

export function makeTextures(api) {
  const { makeCanvasTexture, THREE } = api;
  const tex = {};

  const noise = (c, w, h, n, alpha, colors) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      c.globalAlpha = alpha;
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    c.globalAlpha = 1;
  };

  // granite sidewalk slabs
  tex.pavement = makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#4a4742'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 85) {
        const o = (y / 64) % 2 ? 42 : 0;
        c.fillStyle = ['#565249', '#4f4c45', '#5b564c', '#474440'][(x + y) % 4];
        c.fillRect(x + o + 1.5, y + 1.5, 82, 61);
      }
    }
    noise(c, 512, 512, 3000, 0.25, ['#2e2c29', '#6b6659', '#3a3835']);
  });
  tex.pavement.wrapS = tex.pavement.wrapT = THREE.RepeatWrapping;
  tex.pavement.repeat.set(1, 3);

  // rough granite for embankment walls / plinths
  tex.granite = makeCanvasTexture(512, 512, c => {
    c.fillStyle = '#56534c'; c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 48) for (let x = 0; x < 512; x += 96) {
      const o = (y / 48) % 2 ? 48 : 0;
      c.fillStyle = ['#5d594f', '#525048', '#615c51', '#4b4943'][(x / 96 + y / 48) % 4];
      c.fillRect(x + o + 2, y + 2, 92, 44);
      c.strokeStyle = 'rgba(30,29,27,0.6)'; c.lineWidth = 2; c.strokeRect(x + o + 2, y + 2, 92, 44);
    }
    noise(c, 512, 512, 4000, 0.3, ['#3a3835', '#6e695c']);
  });
  tex.granite.wrapS = tex.granite.wrapT = THREE.RepeatWrapping;

  // sheet-metal roof (St Petersburg roofs are grey-green seamed metal)
  tex.roof = makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#3b453f'; c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      c.fillStyle = 'rgba(120,134,124,0.35)'; c.fillRect(x, 0, 3, 256);
      c.fillStyle = 'rgba(20,24,22,0.5)'; c.fillRect(x + 3, 0, 2, 256);
    }
    noise(c, 256, 256, 900, 0.22, ['#2b332e', '#59655c']);
  });
  tex.roof.wrapS = tex.roof.wrapT = THREE.RepeatWrapping;
  tex.roof.repeat.set(3, 2);

  // stucco with faint plaster mottling, tinted per instance
  tex.stucco = makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = `rgba(${200 + Math.random() * 40 | 0},${198 + Math.random() * 40 | 0},${190 + Math.random() * 40 | 0},0.22)`;
      c.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 6, 2 + Math.random() * 4);
    }
    c.strokeStyle = 'rgba(165,160,152,0.45)'; c.lineWidth = 1;
    for (let y = 16; y < 256; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + (Math.random() * 4 - 2)); c.stroke(); }
  });
  tex.stucco.wrapS = tex.stucco.wrapT = THREE.RepeatWrapping;
  tex.stucco.repeat.set(3, 3);

  // warm window glow with curtains / room hints
  tex.litWindow = makeCanvasTexture(128, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffe3ab'); g.addColorStop(0.55, '#f6c680'); g.addColorStop(1, '#b67c3d');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    c.fillStyle = 'rgba(255,248,226,0.85)'; c.fillRect(6, 4, 22, 120); c.fillRect(100, 4, 22, 120);
    c.fillStyle = 'rgba(80,52,28,0.5)'; c.fillRect(0, 88, 128, 10);
    c.fillStyle = 'rgba(60,40,24,0.55)'; c.fillRect(60, 0, 7, 128); c.fillRect(0, 56, 128, 6);
    c.strokeStyle = '#e9e4d8'; c.lineWidth = 11; c.strokeRect(5.5, 5.5, 117, 117);
  });
  tex.darkWindow = makeCanvasTexture(64, 64, c => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, '#2c3540'); g.addColorStop(1, '#171d24');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(90,110,130,0.35)'; c.fillRect(0, 0, 64, 10);
    c.fillStyle = 'rgba(25,32,38,0.9)'; c.fillRect(30, 0, 4, 64); c.fillRect(0, 30, 64, 3);
    c.strokeStyle = '#e9e4d8'; c.lineWidth = 6; c.strokeRect(3, 3, 58, 58);
  });

  // ground-floor shop interior (visible through the glass)
  tex.shopGlass = makeCanvasTexture(256, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffeec6'); g.addColorStop(1, '#c98f4f');
    c.fillStyle = g; c.fillRect(0, 0, 256, 128);
    for (let x = 8; x < 256; x += 34) {
      c.fillStyle = 'rgba(120,70,40,0.55)'; c.fillRect(x, 54, 26, 60);
      c.fillStyle = 'rgba(255,240,205,0.9)'; c.fillRect(x + 4, 24, 18, 12);
    }
    c.fillStyle = 'rgba(70,45,28,0.75)'; c.fillRect(0, 118, 256, 10);
    c.fillStyle = 'rgba(255,250,230,0.5)'; c.fillRect(0, 0, 256, 6);
    c.strokeStyle = '#e9e4d8'; c.lineWidth = 10; c.strokeRect(5, 5, 246, 118);
  });
  tex.shopGlass.wrapS = THREE.RepeatWrapping;

  // Cyrillic metro "М"
  tex.metro = makeCanvasTexture(256, 256, c => {
    c.fillStyle = '#10141a'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#c8362c'; c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f7ecd8'; c.font = '900 168px DejaVu Sans, Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('М', 128, 136);
  });

  // pedestrian silhouettes (two sheets so the crowd is not one repeated pose)
  const people = (poses) => makeCanvasTexture(128, 256, c => {
    c.clearRect(0, 0, 128, 256);
    const [coat, hat] = poses;
    c.fillStyle = coat;
    c.beginPath(); c.ellipse(64, 46, 17, 19, 0, 0, Math.PI * 2); c.fill(); // head/hat
    c.fillStyle = hat; c.fillRect(44, 28, 40, 12);
    c.fillStyle = coat;
    c.beginPath(); c.moveTo(40, 66); c.lineTo(88, 66); c.lineTo(94, 168); c.lineTo(34, 168); c.closePath(); c.fill();
    c.fillRect(30, 70, 14, 72); c.fillRect(84, 70, 14, 72);
    c.fillStyle = '#1b1d22'; c.fillRect(48, 160, 14, 86); c.fillRect(68, 160, 14, 86);
    c.fillRect(42, 238, 24, 14); c.fillRect(66, 238, 24, 14);
  });
  tex.personA = people(['#2b2f38', '#1b1e24']);
  tex.personB = people(['#4a3a33', '#2b2320']);

  // tree canopy card (bare-ish late-evening linden)
  tex.canopy = makeCanvasTexture(256, 256, c => {
    c.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.pow(Math.random(), 0.6) * 118;
      const x = 128 + Math.cos(a) * r, y = 132 + Math.sin(a) * r * 0.92;
      c.fillStyle = ['#2c3a28', '#37462e', '#223020', '#3f4a2f'][i % 4];
      c.globalAlpha = 0.85;
      c.beginPath(); c.ellipse(x, y, 10 + Math.random() * 16, 8 + Math.random() * 12, Math.random(), 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    c.strokeStyle = '#2a241d'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(128, 256); c.lineTo(128, 150); c.stroke();
  });

  return tex;
}

export function makeMaterials(api, tex) {
  const { THREE, fogMaterial } = api;
  const std = (o) => fogMaterial(new THREE.MeshStandardMaterial(o));
  const basic = (o) => fogMaterial(new THREE.MeshBasicMaterial(o));
  return {
    stucco: std({ map: tex.stucco, color: 0xffffff, roughness: 0.92, emissive: 0x171310, emissiveIntensity: 0.5 }),
    stone: std({ map: tex.granite, color: 0xb9b4a7, roughness: 0.94, emissive: 0x14120f, emissiveIntensity: 0.4 }),
    granite: std({ map: tex.granite, color: 0x8e8a80, roughness: 0.95 }),
    trim: std({ color: 0xe9e4d8, roughness: 0.85, emissive: 0x1d1a15, emissiveIntensity: 0.55 }),
    gildedTrim: std({ color: 0xd9bc77, roughness: 0.6, metalness: 0.35, emissive: 0x332506, emissiveIntensity: 0.5 }),
    roof: std({ map: tex.roof, color: 0x9aa79d, roughness: 0.78, metalness: 0.25 }),
    litGlass: basic({ map: tex.litWindow, color: 0xffffff }),
    darkGlass: std({ map: tex.darkWindow, color: 0x9aa6b2, roughness: 0.25, metalness: 0.3, emissive: 0x0b1016, emissiveIntensity: 0.6 }),
    shopGlass: basic({ map: tex.shopGlass, color: 0xffffff }),
    pavement: std({ map: tex.pavement, color: 0xb0aba0, roughness: 0.95 }),
    iron: std({ color: 0x1d2024, roughness: 0.5, metalness: 0.7 }),
    gold: std({ color: 0xcfa445, roughness: 0.32, metalness: 0.85, emissive: 0x3a2a09, emissiveIntensity: 0.8 }),
    lampGlow: basic({ color: new THREE.Color(1.0, 0.86, 0.62) }),
    carBody: std({ color: 0xffffff, roughness: 0.42, metalness: 0.35 }),
    carGlass: std({ color: 0x2a3340, roughness: 0.2, metalness: 0.5, emissive: 0x0a1016, emissiveIntensity: 0.4 }),
    carLight: basic({ color: new THREE.Color(1.0, 0.82, 0.6) }),
    carTail: basic({ color: new THREE.Color(0.85, 0.16, 0.12) }),
    trunk: std({ color: 0x2f2922, roughness: 0.95 }),
    canopy: fogMaterial(new THREE.MeshStandardMaterial({ map: tex.canopy, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: 0x9aa690, roughness: 0.9 })),
    personA: fogMaterial(new THREE.MeshStandardMaterial({ map: tex.personA, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xb9b4ad, roughness: 0.9 })),
    personB: fogMaterial(new THREE.MeshStandardMaterial({ map: tex.personB, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, color: 0xb9b4ad, roughness: 0.9 })),
    metro: basic({ map: tex.metro, color: 0xffffff }),
    kiosk: std({ color: 0x3c4a45, roughness: 0.8, metalness: 0.2 }),
  };
}

// Shared geometries (kept tiny: boxes and planes dominate the city).
export function makeGeometries(THREE) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  const planeX = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2); // faces +x
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1);
  const cyl12 = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1);
  const cone = new THREE.ConeGeometry(0.5, 1, 8);
  const sphere = new THREE.SphereGeometry(0.5, 14, 10);
  return { box, plane, planeX, cyl, cyl12, cone, sphere };
}

// Water surface shared by the Neva and the canals.
export function waterMaterial(api, { color = [0.025, 0.047, 0.072], glow = [0.12, 0.17, 0.23], scale = 1 } = {}) {
  const { THREE, fogMaterial, time } = api;
  return fogMaterial(new THREE.ShaderMaterial({
    uniforms: {
      uTime: time,
      uColor: { value: new THREE.Color(...color) },
      uGlow: { value: new THREE.Color(...glow) },
      uScale: { value: scale },
    },
    vertexShader: `varying vec3 vW; void main(){
      vec4 local=vec4(position,1.0);
      #ifdef USE_INSTANCING
        local=instanceMatrix*local;
      #endif
      vec4 w=modelMatrix*local; vW=w.xyz; vCityPluginWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `uniform float uTime,uScale; uniform vec3 uColor,uGlow; varying vec3 vW;
      float h21(vec2 p){ return fract(sin(dot(p,vec2(27.13,61.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y); }
      void main(){
        vec2 p = vW.xz*uScale;
        float w = n2(p*0.09+vec2(uTime*0.05,0.0))*0.6 + n2(p*0.31-vec2(0.0,uTime*0.08))*0.3 + n2(p*0.9+uTime*0.12)*0.1;
        vec3 col = uColor*(0.6+0.9*w);
        float streak = 0.5+0.5*sin(p.x*0.07+w*2.0);
        col += uGlow*streak*0.12;
        vec3 V = normalize(cameraPosition-vW);
        col += uGlow*0.18*pow(1.0-clamp(V.y,0.0,1.0),5.0);
        gl_FragColor = vec4(col,1.0);
      }`,
  }));
}
