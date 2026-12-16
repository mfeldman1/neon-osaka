import * as THREE from 'three';
import { FOG_PARS } from './shaders.js';

const CTRL = [[-200,0,0],[100,0,0],[400,0,0],[620,0,-60],[720,4,-250],[660,12,-450],[500,20,-560],[280,22,-560],[120,18,-470],[-20,12,-560],[-120,8,-720],[-320,4,-780],[-520,0,-680],[-580,0,-480],[-460,0,-390],[-290,0,-320],[-240,0,-190],[-380,0,-110],[-520,4,-20],[-460,8,90],[-320,4,70]];

export const HALF_W = 13;
export const ROAD_Y = 0.12;

function makeColdGasLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(31,36,40,.96)'; ctx.fillRect(4, 4, 248, 120);
  ctx.strokeStyle = '#9caab1'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, 244, 116);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f1f5f7'; ctx.font = '700 52px Orbitron, Arial, sans-serif';
  ctx.fillText('N₂', 128, 47);
  ctx.fillStyle = '#c5d0d5'; ctx.font = '700 24px monospace';
  ctx.fillText('6000 PSI', 128, 94);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeCarbonFiberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#202328'; ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 12) {
    for (let x = 0; x < 128; x += 12) {
      const offset = y % 24 === 0 ? 0 : 6;
      ctx.fillStyle = (x + y) % 24 === 0 ? '#34383d' : '#292d32';
      ctx.fillRect(x + offset, y, 6, 6);
      ctx.strokeStyle = 'rgba(128,140,148,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + offset + 1, y + 6); ctx.lineTo(x + offset + 6, y + 1); ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeGaugeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 96; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#cdd5d9'; ctx.fillRect(0, 0, 96, 96);
  ctx.beginPath(); ctx.arc(48, 48, 43, 0, Math.PI * 2);
  ctx.fillStyle = '#edf1f3'; ctx.fill(); ctx.strokeStyle = '#5e6a70'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#30383d'; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * 0.8 + i * Math.PI * 1.4 / 10;
    ctx.beginPath(); ctx.moveTo(48 + Math.cos(angle) * 30, 48 + Math.sin(angle) * 30);
    ctx.lineTo(48 + Math.cos(angle) * 37, 48 + Math.sin(angle) * 37); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(48, 48); ctx.lineTo(63, 32);
  ctx.strokeStyle = '#5b2020'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(48, 48, 4, 0, Math.PI * 2); ctx.fillStyle = '#3d4549'; ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeVaporTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(250,253,255,.56)');
  gradient.addColorStop(0.38, 'rgba(241,248,251,.22)');
  gradient.addColorStop(1, 'rgba(241,248,251,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Track {
  constructor(fogUniforms, theme) {
    const pts = CTRL.map(([x, y, z]) => new THREE.Vector3(x * 1.2, y * 1.15 + ROAD_Y, z * 1.2));
    // Rotate so the start straight points along +Z for nicer start cam, keep as-is coordinates otherwise
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.5);
    this.length = this.curve.getLength();
    this.N = Math.round(this.length / 2);
    this.seg = this.length / this.N;
    this.pos = []; this.tan = []; this.right = []; this.curv = new Float32Array(this.N); this.heading = new Float32Array(this.N);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < this.N; i++) {
      const u = i / this.N;
      const p = this.curve.getPointAt(u);
      const t = this.curve.getTangentAt(u);
      const th = new THREE.Vector3(t.x, 0, t.z).normalize();
      const r = new THREE.Vector3().crossVectors(th, up).normalize();
      this.pos.push(p); this.tan.push(t.clone().normalize()); this.right.push(r);
      this.heading[i] = Math.atan2(th.x, th.z);
    }
    for (let i = 0; i < this.N; i++) {
      const a = this.heading[(i - 3 + this.N) % this.N], b = this.heading[(i + 3) % this.N];
      let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.curv[i] = d / (6 * this.seg); // signed: +left turn (heading increasing)
    }
    this.fog = fogUniforms; this.theme = theme;
    this.boostColors = {
      a: new THREE.Color(theme.boost?.a || theme.ui.accent),
      b: theme.boost?.b ? new THREE.Color(theme.boost.b) : new THREE.Color(...theme.lamps.head),
    };
    this.group = new THREE.Group();
    this.pads = [];
    this.padStyle = 'turbo';
    this.padScratch = {
      up: new THREE.Vector3(0, 1, 0),
      matrix: new THREE.Matrix4(),
      rotation: new THREE.Quaternion(),
      scale: new THREE.Vector3(1, 1, 1),
      position: new THREE.Vector3(),
    };
    this.uniforms = {
      uTime: { value: 0 }, uTrackLen: { value: this.length },
      uPlayerPos: { value: new THREE.Vector3() }, uPlayerFwd: { value: new THREE.Vector3(0, 0, 1) },
      uPads: { value: Array.from({ length: 10 }, () => new THREE.Vector2(-1000, 0)) },
      tReflect: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uReflOn: { value: 0 },
      uWet: { value: 0 }, uRain: { value: 0 },
      uLampPoolL: { value: new THREE.Color(...theme.lamps.pool) },
      uLampPoolR: { value: new THREE.Color(...theme.lamps.pool) },
      uEdgeColor: { value: new THREE.Color(...theme.barrier.left) },
      uBoostColor: { value: this.boostColors.a },
      uBoostColor2: { value: this.boostColors.b },
      ...fogUniforms,
    };
    this.placePads();
    this.buildRoad();
    this.buildBarriers();
    this.buildLights();
    this.buildPillars();
    this.buildBoostPads();
    this.buildColdGasPads();
    this.setPadStyle('turbo');
  }

  idx(i) { return ((i % this.N) + this.N) % this.N; }

  sample(s, d = 0, out = new THREE.Vector3()) {
    s = ((s % this.length) + this.length) % this.length;
    const f = s / this.seg; const i0 = Math.floor(f); const t = f - i0; const i1 = this.idx(i0 + 1);
    const p0 = this.pos[this.idx(i0)], p1 = this.pos[i1];
    out.lerpVectors(p0, p1, t);
    const r = this.right[this.idx(i0)];
    out.addScaledVector(r, d);
    return out;
  }
  headingAt(s) {
    s = ((s % this.length) + this.length) % this.length;
    const f = s / this.seg; const i0 = Math.floor(f); const t = f - i0;
    const a = this.heading[this.idx(i0)]; let b = this.heading[this.idx(i0 + 1)];
    let dd = b - a; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
    return a + dd * t;
  }
  curvAt(s) { s = ((s % this.length) + this.length) % this.length; return this.curv[this.idx(Math.floor(s / this.seg))]; }
  slopeAt(s) { const a = this.sample(s - 2).y, b = this.sample(s + 2).y; return Math.atan2(b - a, 4); }

  // project world xz to track coords using local search around hint index
  project(p, hint = -1) {
    let best = 1e18, bi = 0;
    if (hint < 0) {
      for (let i = 0; i < this.N; i += 2) { const q = this.pos[i]; const dx = p.x - q.x, dz = p.z - q.z; const d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    } else {
      for (let k = -40; k <= 40; k++) { const i = this.idx(hint + k); const q = this.pos[i]; const dx = p.x - q.x, dz = p.z - q.z; const d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
    }
    const q = this.pos[bi], tn = this.tan[bi], r = this.right[bi];
    const dx = p.x - q.x, dz = p.z - q.z;
    const th = Math.hypot(tn.x, tn.z);
    let along = (dx * tn.x + dz * tn.z) / th;
    const d = dx * r.x + dz * r.z;
    let s = bi * this.seg + along;
    s = ((s % this.length) + this.length) % this.length;
    const y = this.sample(s).y;
    return { i: bi, s, d, y };
  }

  placePads() {
    const spots = [[0.08, -5], [0.16, 5], [0.27, 0], [0.38, -6], [0.5, 6], [0.6, 0], [0.71, -5], [0.82, 5], [0.92, 0]];
    spots.forEach(([f, d], k) => { const s = f * this.length; this.pads.push({ s, d }); this.uniforms.uPads.value[k].set(s, d); });
  }

  ribbon(fn, closed = true) {
    // fn(i) -> [leftVec3, rightVec3, vL, vR] ; builds strip geometry
    const N = this.N; const count = closed ? N + 1 : N;
    const positions = new Float32Array(count * 2 * 3), uvs = new Float32Array(count * 2 * 2), normals = new Float32Array(count * 2 * 3);
    const idx = [];
    for (let k = 0; k < count; k++) {
      const i = k % N;
      const [a, b, ua, ub, n] = fn(i, k);
      positions.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 6);
      const v = k * this.seg;
      uvs.set([ua, v, ub, v], k * 4);
      const nn = n || new THREE.Vector3(0, 1, 0);
      normals.set([nn.x, nn.y, nn.z, nn.x, nn.y, nn.z], k * 6);
      if (k < count - 1) { const o = k * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.setIndex(idx);
    return g;
  }

  buildRoad() {
    const W = HALF_W + 0.6;
    const g = this.ribbon(i => {
      const p = this.pos[i], r = this.right[i];
      return [p.clone().addScaledVector(r, -W), p.clone().addScaledVector(r, W), -W / HALF_W, W / HALF_W];
    });
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      extensions: { derivatives: true },
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec3 vWorld;
        void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */`
        ${FOG_PARS}
        uniform float uTime, uTrackLen, uWet, uRain; uniform vec3 uPlayerPos, uPlayerFwd, uLampPoolL, uLampPoolR, uEdgeColor, uBoostColor, uBoostColor2; uniform vec2 uPads[10];
        uniform sampler2D tReflect; uniform mat4 uReflMat; uniform float uReflOn;
        varying vec2 vUv; varying vec3 vWorld;
        void main(){
          float u=vUv.x; float v=vUv.y; float m = u*${HALF_W.toFixed(1)};
          // asphalt: coarse aggregate + patches
          float agg = hash21(floor(vWorld.xz*28.0));
          float grain = vnoise(vWorld.xz*3.0)*0.5+vnoise(vWorld.xz*0.35)*0.5;
          float patchM = smoothstep(0.62,0.66,vnoise(vWorld.xz*0.045+7.0));
          vec3 albedo = vec3(0.022,0.021,0.026)*(0.65+0.5*grain+0.25*agg) * mix(1.0,0.85,patchM);
          float tyre = exp(-pow((abs(m)-6.3)/1.6,2.0))+exp(-pow((abs(m)-2.1)/1.4,2.0))*0.7;
          // wetness: puddles pool in tyre grooves and low spots
          float wet = smoothstep(0.42,0.7,vnoise(vWorld.xz*0.07)*0.7+vnoise(vWorld.xz*0.6)*0.3+tyre*0.18)*uWet;
          vec3 col = albedo*mix(1.0,0.45,wet);
          // rain ripples
          vec2 rp = vWorld.xz*1.4; vec2 rid = floor(rp); vec2 rf = fract(rp)-0.5;
          float ph = fract(uTime*1.3 + hash21(rid)); float rr = length(rf - (vec2(hash21(rid+3.1),hash21(rid+7.7))-0.5)*0.5);
          float ring = sin((rr - ph*0.5)*60.0)*(1.0-smoothstep(0.0,0.08,abs(rr-ph*0.5)))*(1.0-ph)*uRain;
          vec2 nrm = vec2(vnoise(vWorld.xz*1.7)-0.5, vnoise(vWorld.xz*1.7+19.0)-0.5)*mix(0.12,0.03,wet) + safeNormalize(rf)*ring*0.05*wet;
          vec3 V = safeNormalize(cameraPosition - vWorld);
          float NdV = clamp(V.y,0.0,1.0);
          float F = 0.02 + 0.98*pow(max(1.0-NdV,0.0),5.0);
          // real planar reflection, stretched vertically like a wet road
          vec3 refl = vec3(0.0);
          if(uReflOn>0.5){
            vec4 rc = uReflMat*vec4(vWorld,1.0); vec2 ruv = rc.xy/safeDenominator(rc.w) + nrm*0.22;
            float rough = mix(0.022,0.0025,wet);
            refl += texture2D(tReflect, ruv).rgb*0.2;
            for(int k=1;k<=4;k++){ float o=float(k)*rough; refl += (texture2D(tReflect, ruv+vec2(o*0.25,o*1.6)).rgb + texture2D(tReflect, ruv-vec2(o*0.25,o*1.6)).rgb)*0.1; }
            refl = min(refl, vec3(12.0));
          } else {
            refl = vec3(0.14,0.15,0.16)*(0.6+0.4*wet);
          }
          col += refl * F * mix(0.06,1.0,uWet);
          // lamp pools
          float lv = mod(v, 50.0); float lv2 = mod(v+25.0, 50.0);
          float poolL = exp(-pow(min(lv,50.0-lv)/7.0,2.0))*exp(-pow((m+10.5)/6.0,2.0));
          float poolR = exp(-pow(min(lv2,50.0-lv2)/7.0,2.0))*exp(-pow((m-10.5)/6.0,2.0));
          col += (uLampPoolL*poolL + uLampPoolR*poolR)*mix(0.18,0.1,wet);
          // lane markings
          float aw = abs(m);
          float edge = 1.0-smoothstep(0.08,0.18,abs(aw-12.2));
          float wear = 0.65+0.35*vnoise(vWorld.xz*2.3);
          col = mix(col, uEdgeColor*wear*mix(1.0,0.6,wet) + refl*F*mix(0.02,0.4,uWet), edge*step(aw,12.6));
          float dash = step(fract(v/14.0),0.45);
          float lane = (1.0-smoothstep(0.06,0.14,abs(aw-4.3)))*dash + (1.0-smoothstep(0.06,0.14,abs(aw-8.4)))*dash + (1.0-smoothstep(0.06,0.16,aw))*step(fract(v/7.0),0.5)*0.0;
          col = mix(col, vec3(0.62,0.64,0.68)*wear*mix(1.0,0.6,wet) + refl*F*mix(0.02,0.4,uWet), lane*0.9);
          // curb outside the edge
          if(aw>12.6){ float c=step(0.5,fract(v/4.0)); col = mix(uEdgeColor,vec3(0.72),c)*0.35; }
          // start line
          float sv = mod(v+3.0, uTrackLen);
          if(sv<6.0 && aw<12.6){ float ch = mod(floor(sv/1.5)+floor(m/1.5),2.0); col = mix(vec3(0.02),vec3(1.2),ch); }
          // boost pads
          for(int k=0;k<10;k++){
            vec2 pd=uPads[k]; float dv=v-pd.x; float du=m-pd.y;
            dv = mod(dv+uTrackLen*0.5, uTrackLen)-uTrackLen*0.5;
            float sd = max(abs(du)-2.8,abs(dv)-6.0);
            float padAA = max(fwidth(sd),0.002);
            float padMask = 1.0-smoothstep(-padAA,padAA,sd);
            vec2 outside = max(vec2(abs(du)-2.8,abs(dv)-6.0),vec2(0.0));
            float outsideDist = length(outside);
            float pool = exp(-outsideDist*1.35)*(1.0-smoothstep(0.75,1.5,outsideDist))*(1.0-padMask);
            float edgeFade = 1.0-smoothstep(5.25,6.0,abs(dv));
            float pulse = 0.78+0.22*sin(uTime*4.8+pd.x*0.017);
            float railDist = abs(abs(du)-2.46);
            float railAA = max(fwidth(railDist),0.003);
            float rails = (1.0-smoothstep(0.045-railAA,0.045+railAA,railDist))*edgeFade;
            float railGlow = exp(-railDist*2.8)*edgeFade;
            float tile = mod(dv-uTime*4.8+2.2,4.4)-2.2;
            float chevronDist = abs(tile+abs(du)*0.62-0.82);
            float chevronAA = max(fwidth(chevronDist),0.018);
            float chevron = 1.0-smoothstep(0.19-chevronAA,0.19+chevronAA,chevronDist);
            float core = 1.0-smoothstep(0.055-chevronAA,0.055+chevronAA,chevronDist);
            float detailWidth = max(fwidth(vWorld.x),fwidth(vWorld.z))*18.0;
            float detailFade = 1.0-smoothstep(0.08,0.32,detailWidth);
            float shimmer = vnoise(vWorld.xz*18.0+vec2(uTime*0.7,-uTime*2.4));
            float energy = mix(0.82,0.58+shimmer*0.72,detailFade);
            vec3 padBase = mix(vec3(0.018,0.035,0.043),uBoostColor*0.24,0.32);
            col = mix(col,padBase,padMask*0.88);
            col += (uBoostColor*0.62+uBoostColor2*0.1)*pool;
            col += uBoostColor*railGlow*pulse*0.72;
            col += uBoostColor*rails*pulse*2.0;
            col += uBoostColor*chevron*energy*2.1*padMask;
            col += uBoostColor2*core*3.8*padMask;
            float wetStreak = exp(-pow(du/1.65,2.0))*exp(-pow(max(abs(dv)-5.7,0.0)/1.1,2.0));
            col += (uBoostColor*0.72+uBoostColor2*0.42)*wetStreak*F*uWet*1.4;
          }
          // player headlights
          vec2 lp = vWorld.xz - uPlayerPos.xz; vec2 fw = safeNormalize(uPlayerFwd.xz);
          float f = dot(lp, fw); float sd = abs(lp.x*fw.y - lp.y*fw.x);
          float forward = max(f,0.0);
          float beam = exp(-pow(sd/max(2.6+forward*0.16,1e-4),2.0)) * exp(-forward/45.0) * smoothstep(1.5,5.0,forward);
          col += vec3(1.0,0.88,0.72)*beam*(0.11*(1.0-wet)+0.045);
          col = applyFog(col, vWorld);
          gl_FragColor = vec4(col,1.0);
        }`,
    });
    const road = new THREE.Mesh(g, mat);
    road.frustumCulled = false; road.layers.set(1); this.road = road;
    this.group.add(road);

    // underside + side skirts
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0x14101f, roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide });
    const D = 1.6;
    for (const side of [-1, 1]) {
      const sg = this.ribbon(i => {
        const p = this.pos[i], r = this.right[i];
        const a = p.clone().addScaledVector(r, side * W);
        const b = a.clone(); b.y -= D;
        return side < 0 ? [a, b, 0, 1, r.clone().multiplyScalar(-1)] : [b, a, 1, 0, r.clone()];
      });
      this.group.add(new THREE.Mesh(sg, skirtMat));
    }
    const ug = this.ribbon(i => {
      const p = this.pos[i], r = this.right[i];
      const a = p.clone().addScaledVector(r, W); a.y -= D; const b = p.clone().addScaledVector(r, -W); b.y -= D;
      return [a, b, 0, 1, new THREE.Vector3(0, -1, 0)];
    });
    this.group.add(new THREE.Mesh(ug, skirtMat));
  }

  buildBarriers() {
    const H = 1.15;
    for (const side of [-1, 1]) {
      const W = HALF_W + 0.9;
      const g = this.ribbon(i => {
        const p = this.pos[i], r = this.right[i];
        const a = p.clone().addScaledVector(r, side * W);
        const b = a.clone(); b.y += H;
        const n = r.clone().multiplyScalar(-side);
        return side < 0 ? [b, a, 1, 0, n] : [a, b, 0, 1, n];
      });
      // swap uv semantics: x = height 0..1, y = distance
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          ...this.uniforms,
          uColor: { value: new THREE.Color(...(side < 0 ? this.theme.barrier.left : this.theme.barrier.right)) },
          uReflectorAmber: { value: new THREE.Color(...this.theme.lamps.head) },
          uReflectorWhite: { value: new THREE.Color(0.78, 0.81, 0.83) },
          uGlow: { value: this.theme.barrier.glow },
        },
        side: THREE.DoubleSide,
        vertexShader: `varying vec2 vUv; varying vec3 vWorld; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${FOG_PARS}
          uniform vec3 uColor,uReflectorAmber,uReflectorWhite; uniform float uGlow; varying vec2 vUv; varying vec3 vWorld;
          void main(){
            float h=vUv.x; float v=vUv.y;
            vec3 col=vec3(0.035,0.04,0.045);
            float panel = step(0.96, fract(v/6.0));
            col += vec3(0.055)*panel;
            float top = 1.0-smoothstep(0.008,0.025,abs(h-0.9));
            float markerPhase = fract(v/7.0);
            float marker = step(0.12,markerPhase)*step(markerPhase,0.84);
            vec3 reflector = mix(uReflectorAmber,uReflectorWhite,step(0.5,fract(v/14.0)));
            col = mix(col,reflector*(0.34+uGlow*0.2),top*marker);
            float mid = 1.0-smoothstep(0.012,0.03,abs(h-0.42));
            col += uColor*mid*0.12;
            float chev = step(0.75, fract(v/3.0 + abs(h-0.45)*1.5)) * step(abs(h-0.45),0.25);
            col += uColor*chev*0.035;
            gl_FragColor=vec4(applyFog(col,vWorld),1.0);
          }`,
      });
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
      this.group.add(m);
    }
  }

  buildLights() {
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 9, 6); poleGeo.translate(0, 4.5, 0);
    const armGeo = new THREE.BoxGeometry(0.15, 0.15, 4.2); armGeo.translate(0, 9, 2);
    const headGeo = new THREE.BoxGeometry(0.6, 0.18, 1.8); headGeo.translate(0, 8.85, 3.6);
    const count = Math.floor(this.length / 25);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1a1530, metalness: 0.7, roughness: 0.4 });
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, count);
    const arms = new THREE.InstancedMesh(armGeo, poleMat, count);
    const headColor = new THREE.Color(...this.theme.lamps.head).multiplyScalar(0.82);
    const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    for (let k = 0; k < count; k++) {
      const s = k * 25; const side = k % 2 === 0 ? -1 : 1;
      this.sample(s, side * (HALF_W + 1.6), p);
      const h = this.headingAt(s);
      e.set(0, h + (side < 0 ? -Math.PI / 2 : Math.PI / 2), 0); q.setFromEuler(e);
      m.compose(p, q, sc);
      poles.setMatrixAt(k, m); arms.setMatrixAt(k, m); heads.setMatrixAt(k, m);
      heads.setColorAt(k, headColor);
    }
    this.group.add(poles, arms, heads);
  }

  buildPillars() {
    const list = [];
    for (let s = 0; s < this.length; s += 26) { const p = this.sample(s); if (p.y > 4) list.push(s); }
    const geo = new THREE.BoxGeometry(3.2, 1, 2.2); geo.translate(0, 0.5, 0);
    const ringGeo = new THREE.BoxGeometry(3.4, 0.3, 2.4);
    const mat = new THREE.MeshStandardMaterial({ color: 0x221c35, metalness: 0.4, roughness: 0.6 });
    const pil = new THREE.InstancedMesh(geo, mat, list.length * 2);
    const ringColor = new THREE.Color(...this.theme.barrier.left).multiplyScalar(0.45);
    const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: ringColor }), list.length * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3();
    let n = 0;
    list.forEach(s => {
      const h = this.headingAt(s); q.setFromEuler(new THREE.Euler(0, h, 0));
      for (const side of [-1, 1]) {
        this.sample(s, side * 7, p); const top = p.y - 1.6; p.y = 0;
        m.compose(p, q, new THREE.Vector3(1, top, 1)); pil.setMatrixAt(n, m);
        m.compose(new THREE.Vector3(p.x, top * 0.35, p.z), q, new THREE.Vector3(1, 1, 1)); rings.setMatrixAt(n, m);
        rings.setColorAt(n, new THREE.Color(...(side < 0 ? this.theme.barrier.left : this.theme.barrier.right)).multiplyScalar(0.45));
        n++;
      }
    });
    this.group.add(pil, rings);
  }

  buildBoostPads() {
    const gatePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.95, 0, 0), new THREE.Vector3(-2.95, 2.35, 0),
      new THREE.Vector3(-2.55, 2.85, 0), new THREE.Vector3(2.55, 2.85, 0),
      new THREE.Vector3(2.95, 2.35, 0), new THREE.Vector3(2.95, 0, 0),
    ], false, 'centripetal');
    const gateGeo = new THREE.TubeGeometry(gatePath, 24, 0.065, 6, false);
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(-1.2, 0); arrowShape.lineTo(0, 0.78); arrowShape.lineTo(1.2, 0);
    arrowShape.lineTo(0.78, 0); arrowShape.lineTo(0, 0.48); arrowShape.lineTo(-0.78, 0); arrowShape.closePath();
    const arrowGeo = new THREE.ShapeGeometry(arrowShape);
    const shaftGeo = new THREE.CylinderGeometry(0.025, 0.085, 1, 5);
    const gateMat = new THREE.MeshBasicMaterial({
      color: this.boostColors.a.clone().multiplyScalar(1.5), transparent: true, opacity: 0.62,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const arrowMat = new THREE.MeshBasicMaterial({
      color: this.boostColors.b.clone().multiplyScalar(2.4), side: THREE.DoubleSide, transparent: true, opacity: 0.76,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const shaftMat = new THREE.MeshBasicMaterial({
      color: this.boostColors.a.clone().multiplyScalar(1.8), transparent: true, opacity: 0.48,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const gates = new THREE.InstancedMesh(gateGeo, gateMat, this.pads.length);
    const chevrons = new THREE.InstancedMesh(arrowGeo, arrowMat, this.pads.length * 3);
    const shafts = new THREE.InstancedMesh(shaftGeo, shaftMat, this.pads.length * 4);
    for (const mesh of [gates, chevrons, shafts]) mesh.frustumCulled = false;
    this.group.add(gates, chevrons, shafts);
    this.boostViz = { gates, chevrons, shafts };
    this.updateBoostPadInstances(0);
  }

  buildColdGasPads() {
    const tankCount = this.pads.length * 2;
    const tankGeometry = new THREE.LatheGeometry([
      new THREE.Vector2(0, -0.55), new THREE.Vector2(0.2, -0.55),
      new THREE.Vector2(0.36, -0.48), new THREE.Vector2(0.43, -0.32),
      new THREE.Vector2(0.43, 0.32), new THREE.Vector2(0.36, 0.48),
      new THREE.Vector2(0.2, 0.55), new THREE.Vector2(0, 0.55),
    ], 16);
    const tankMaterial = new THREE.MeshStandardMaterial({
      color: 0x62676d, map: makeCarbonFiberTexture(), roughness: 0.62, metalness: 0.34,
    });
    const tanks = new THREE.InstancedMesh(tankGeometry, tankMaterial, tankCount);
    const capGeometry = new THREE.CylinderGeometry(0.17, 0.19, 0.13, 16);
    const caps = new THREE.InstancedMesh(capGeometry, new THREE.MeshStandardMaterial({
      color: 0xaeb8bd, roughness: 0.28, metalness: 0.82,
    }), tankCount);
    const valveGeometry = new THREE.CylinderGeometry(0.052, 0.072, 0.16, 10);
    const valves = new THREE.InstancedMesh(valveGeometry, new THREE.MeshStandardMaterial({
      color: 0xc2c9cd, roughness: 0.24, metalness: 0.88,
    }), tankCount);
    const labelGeometry = new THREE.PlaneGeometry(0.9, 0.46);
    const labels = new THREE.InstancedMesh(labelGeometry, new THREE.MeshBasicMaterial({
      map: makeColdGasLabelTexture(), side: THREE.DoubleSide, transparent: true, toneMapped: false,
    }), tankCount);
    const gaugeGeometry = new THREE.CircleGeometry(0.12, 16);
    const gauges = new THREE.InstancedMesh(gaugeGeometry, new THREE.MeshBasicMaterial({
      map: makeGaugeTexture(), side: THREE.DoubleSide, toneMapped: false,
    }), tankCount);
    const vapor = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: makeVaporTexture(), color: 0xf4f8fa, transparent: true, opacity: 0.34,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }), tankCount);
    for (const mesh of [tanks, caps, valves, labels, gauges, vapor]) {
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(mesh);
    }
    this.coldGasViz = { tanks, caps, valves, labels, gauges, vapor };
    this.updateColdGasPadInstances(0);
  }

  updateBoostPadInstances(t) {
    if (!this.boostViz) return;
    const { gates, chevrons, shafts } = this.boostViz;
    const { up, matrix, rotation, scale, position } = this.padScratch;
    let arrowIndex = 0, shaftIndex = 0;
    for (let padIndex = 0; padIndex < this.pads.length; padIndex++) {
      const pad = this.pads[padIndex];
      rotation.setFromAxisAngle(up, this.headingAt(pad.s));
      this.sample(pad.s, pad.d, position);
      position.y += 0.08;
      matrix.compose(position, rotation, scale);
      gates.setMatrixAt(padIndex, matrix);
      for (let i = 0; i < 3; i++) {
        const rise = (t * 1.35 + i * 0.82 + padIndex * 0.31) % 2.35;
        this.sample(pad.s, pad.d, position);
        position.y += 0.55 + rise;
        matrix.compose(position, rotation, scale);
        chevrons.setMatrixAt(arrowIndex++, matrix);
      }
      for (let i = 0; i < 4; i++) {
        const s = pad.s + (i < 2 ? -4.3 : 4.3);
        const d = pad.d + (i % 2 ? 1.65 : -1.65);
        this.sample(s, d, position);
        const height = 0.42 + 0.52 * (0.5 + 0.5 * Math.sin(t * 4.2 + padIndex * 1.8 + i * 1.3));
        position.y += 0.16 + height * 0.5;
        scale.set(1, height, 1);
        matrix.compose(position, rotation, scale);
        shafts.setMatrixAt(shaftIndex++, matrix);
      }
      scale.set(1, 1, 1);
    }
    gates.instanceMatrix.needsUpdate = true;
    chevrons.instanceMatrix.needsUpdate = true;
    shafts.instanceMatrix.needsUpdate = true;
  }

  updateColdGasPadInstances(t) {
    if (!this.coldGasViz) return;
    const { tanks, caps, valves, labels, gauges, vapor } = this.coldGasViz;
    const { up, matrix, rotation, scale, position } = this.padScratch;
    for (let padIndex = 0; padIndex < this.pads.length; padIndex++) {
      const pad = this.pads[padIndex];
      const heading = this.headingAt(pad.s);
      const bob = Math.sin(t * 1.1 + padIndex * 0.7) * 0.045;
      for (let tankIndex = 0; tankIndex < 2; tankIndex++) {
        const d = pad.d + (tankIndex === 0 ? -3.4 : 3.4);
        const index = padIndex * 2 + tankIndex;
        const yaw = heading + Math.PI
          + t * 0.12 + Math.sin(t * 0.33 + padIndex * 0.6) * 0.035;
        this.sample(pad.s, d, position);
        position.y += 0.58 + bob;
        rotation.setFromAxisAngle(up, yaw);
        scale.set(1, 1, 1);
        matrix.compose(position, rotation, scale);
        tanks.setMatrixAt(index, matrix);
        this.sample(pad.s, d, position);
        position.y += 1.22 + bob;
        matrix.compose(position, rotation, scale);
        caps.setMatrixAt(index, matrix);
        position.y += 0.12;
        matrix.compose(position, rotation, scale);
        valves.setMatrixAt(index, matrix);

        this.sample(pad.s, d, position);
        position.y += 0.58 + bob;
        position.x += Math.sin(yaw) * 0.47;
        position.z += Math.cos(yaw) * 0.47;
        matrix.compose(position, rotation, scale);
        labels.setMatrixAt(index, matrix);

        this.sample(pad.s, d, position);
        position.y += 0.89 + bob;
        position.x += Math.sin(yaw) * 0.46;
        position.z += Math.cos(yaw) * 0.46;
        matrix.compose(position, rotation, scale);
        gauges.setMatrixAt(index, matrix);

        this.sample(pad.s - 0.5, d, position);
        position.y += 1.27 + bob + 0.06 * Math.sin(t * 1.8 + padIndex + tankIndex);
        rotation.setFromAxisAngle(up, heading + Math.PI);
        const puff = 0.13 + 0.08 * (0.5 + 0.5 * Math.sin(t * 2.1 + padIndex * 1.7 + tankIndex));
        scale.set(puff, puff * 2.6, 1);
        matrix.compose(position, rotation, scale);
        vapor.setMatrixAt(index, matrix);
      }
    }
    tanks.instanceMatrix.needsUpdate = true;
    caps.instanceMatrix.needsUpdate = true;
    valves.instanceMatrix.needsUpdate = true;
    labels.instanceMatrix.needsUpdate = true;
    gauges.instanceMatrix.needsUpdate = true;
    vapor.instanceMatrix.needsUpdate = true;
  }

  setPadStyle(style) {
    this.padStyle = style === 'coldgas' ? 'coldgas' : 'turbo';
    const turboVisible = this.padStyle === 'turbo';
    for (const mesh of Object.values(this.boostViz)) mesh.visible = turboVisible;
    for (const mesh of Object.values(this.coldGasViz)) mesh.visible = !turboVisible;
  }

  update(t, player) {
    this.uniforms.uTime.value = t;
    if (this.padStyle === 'coldgas') this.updateColdGasPadInstances(t);
    else this.updateBoostPadInstances(t);
    if (player) { this.uniforms.uPlayerPos.value.copy(player.pos); this.uniforms.uPlayerFwd.value.set(Math.sin(player.heading), 0, Math.cos(player.heading)); }
  }
}
