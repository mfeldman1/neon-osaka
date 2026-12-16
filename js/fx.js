import * as THREE from 'three';
import { rand } from './util.js';

const exponentialTime = mean => -Math.log(1 - Math.random()) * mean;

export class Weather {
  constructor(force = null) {
    this.force = force;
    this.raining = force === null ? Math.random() < 0.1 : force;
    this.rain = force === null ? 0 : (force ? 1 : 0);
    this.wet = force ? 1 : 0;
    this.targetRain = this.raining ? 1 : 0;
    this.fadeFrom = this.rain;
    this.fadeElapsed = force === null && this.raining ? 0 : 8;
    this.fadeDuration = rand(6, 8);
    this.timer = this.raining ? 15 + exponentialTime(20) : exponentialTime(330);
  }

  update(dt) {
    if (this.force !== null) return { rain: this.rain, wet: this.wet };
    this.timer -= dt;
    if (this.timer <= 0) {
      this.raining = !this.raining;
      this.timer = this.raining ? 15 + exponentialTime(20) : exponentialTime(330);
      this.fadeFrom = this.rain;
      this.targetRain = this.raining ? 1 : 0;
      this.fadeElapsed = 0;
      this.fadeDuration = rand(6, 8);
    }
    this.fadeElapsed = Math.min(this.fadeDuration, this.fadeElapsed + dt);
    const t = this.fadeElapsed / this.fadeDuration;
    const eased = t * t * (3 - 2 * t);
    this.rain = this.fadeFrom + (this.targetRain - this.fadeFrom) * eased;
    const wetTarget = this.rain > 0.01 ? 1 : 0;
    const dryTime = 75;
    const rate = 1 - Math.exp(-dt / (wetTarget ? 10 : dryTime));
    this.wet += (wetTarget - this.wet) * rate;
    return { rain: this.rain, wet: this.wet };
  }
}

// Camera-following rain streaks; motion-stretched by the camera's velocity.
export class Rain {
  constructor(scene, count = 9000) {
    const box = new THREE.Vector3(90, 60, 90);
    const off = new Float32Array(count * 2 * 3), end = new Float32Array(count * 2), sp = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = Math.random(), y = Math.random(), z = Math.random(), s = rand(0.8, 1.2);
      for (let e = 0; e < 2; e++) { off.set([x, y, z], (i * 2 + e) * 3); end[i * 2 + e] = e; sp[i * 2 + e] = s; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(off, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(sp, 1));
    this.uniforms = { uTime: { value: 0 }, uIntensity: { value: 0 }, uBox: { value: box }, uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3() } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float aEnd; attribute float aSpeed; uniform float uTime, uIntensity; uniform vec3 uBox, uCam, uVel; varying float vA;
        void main(){
          vec3 fall = vec3(1.5, -26.0, 0.8)*aSpeed;
          vec3 p = position*uBox + fall*uTime;
          p = mod(p - uCam + uBox*0.5, uBox) - uBox*0.5 + uCam;
          vec3 streak = (fall - uVel)*0.03;
          p -= streak*aEnd;
          vec4 mv = modelViewMatrix*vec4(p,1.0);
          float d = length(mv.xyz);
          vA = smoothstep(2.0,6.0,d)*(1.0-smoothstep(20.0,45.0,d));
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */`uniform float uIntensity; varying float vA; void main(){ float a=vA*uIntensity; gl_FragColor = vec4(vec3(0.55,0.6,0.8)*a*0.35, a); }`,
    });
    this.mesh = new THREE.LineSegments(g, mat); this.mesh.frustumCulled = false; this.mesh.layers.set(1); this.mesh.visible = false;
    scene.add(this.mesh);
    this.prev = new THREE.Vector3(); this.first = true;
  }
  update(t, dt, camera, intensity = 1) {
    const u = this.uniforms; u.uTime.value = t; u.uIntensity.value = intensity;
    this.mesh.visible = intensity > 0.005;
    const cp = camera.position;
    if (!this.first && dt > 0) u.uVel.value.lerp(this._tmp = (this._tmp || new THREE.Vector3()).subVectors(cp, this.prev).divideScalar(dt), 0.3);
    this.first = false; this.prev.copy(cp); u.uCam.value.copy(cp);
  }
}

let shadowTex;
export function contactShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c); return shadowTex;
}

export class SkidMarks {
  constructor(scene, track, capacity = 800) {
    this.track = track;
    this.capacity = capacity;
    this.lifetime = 4.5;
    this.ages = new Float32Array(capacity).fill(-1);
    this.fade = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
    this.fade.setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
    ], 3));
    geometry.setAttribute('iFade', this.fade);
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(0x090b0d) }, uOpacity: { value: 0.62 } },
      transparent: true, depthTest: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: /* glsl */`
        attribute float iFade; varying float vFade;
        void main() {
          vFade = iFade;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uOpacity; varying float vFade;
        void main() { gl_FragColor = vec4(uColor, uOpacity * vFade); }`,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.count = capacity;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
    this.next = 0;
    this.sampleTime = 0;
    this.position = new THREE.Vector3();
    this.tangent = new THREE.Vector3();
    this.across = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.basis = new THREE.Matrix4();
    this.object = new THREE.Object3D();
  }
  add(player, lateral) {
    const def = player.def;
    const s = player.s - (def.wheelbase ?? 2.6) * 0.42;
    this.track.sample(s, player.d + lateral, this.position);
    this.position.y += 0.015;
    const heading = this.track.headingAt(s);
    this.tangent.set(Math.sin(heading), 0, Math.cos(heading));
    this.across.set(Math.cos(heading), 0, -Math.sin(heading));
    this.basis.makeBasis(this.tangent, this.across, this.up);
    this.object.position.copy(this.position);
    this.object.quaternion.setFromRotationMatrix(this.basis);
    this.object.scale.set(Math.min(2.2, Math.max(0.65, Math.abs(player.speed) * 0.05)), 0.15, 1);
    this.object.updateMatrix();
    this.mesh.setMatrixAt(this.next, this.object.matrix);
    this.ages[this.next] = 0;
    this.fade.setX(this.next, 1);
    this.next = (this.next + 1) % this.capacity;
  }
  clear() {
    this.ages.fill(-1);
    this.fade.array.fill(0);
    this.fade.needsUpdate = true;
    this.next = 0;
    this.sampleTime = 0;
  }
  update(dt, player) {
    this.sampleTime += dt;
    let changed = false;
    for (let i = 0; i < this.capacity; i++) {
      if (this.ages[i] < 0) continue;
      this.ages[i] += dt;
      const opacity = Math.max(0, 1 - this.ages[i] / this.lifetime);
      this.fade.setX(i, opacity);
      if (opacity === 0) this.ages[i] = -1;
      changed = true;
    }
    if (changed) this.fade.needsUpdate = true;
    if (this.sampleTime < 0.045 || !player || Math.abs(player.speed) < 8 || !(player.skid > 0.3 || player.drifting)) return;
    this.sampleTime = 0;
    const spread = (player.def.width ?? 2) * 0.36;
    this.add(player, -spread);
    this.add(player, spread);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.fade.needsUpdate = true;
  }
}
