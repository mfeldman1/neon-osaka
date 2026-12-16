import * as THREE from 'three';

// First-person cockpit with live rear-view and side mirrors (each mirror is its own camera
// rendered to an HDR target and shown flipped on the mirror glass).
const COCKPIT_LAYER = 2;

function carbonTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const g = x.createLinearGradient(i * 8, j * 8, i * 8 + 8, j * 8 + 8);
    const a = (i + j) % 2 ? ['#15131c', '#24212e'] : ['#24212e', '#15131c'];
    g.addColorStop(0, a[0]); g.addColorStop(1, a[1]); x.fillStyle = g; x.fillRect(i * 8, j * 8, 8, 8);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 4); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Cockpit {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.group = new THREE.Group(); scene.add(this.group);
    this.eye = new THREE.Vector3(0, 1.12, -0.35);
    const g = this.group;
    const frameM = new THREE.MeshStandardMaterial({ color: 0x0d0b14, metalness: 0.55, roughness: 0.42 });
    const carbon = new THREE.MeshStandardMaterial({ map: carbonTex(), metalness: 0.35, roughness: 0.38 });
    const softTouch = new THREE.MeshStandardMaterial({ color: 0x25272a, metalness: 0.04, roughness: 0.78 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.04, roughness: 0.6 });
    const spokes = new THREE.MeshStandardMaterial({ color: 0x55595e, metalness: 0.62, roughness: 0.42 });
    const redStripe = new THREE.MeshStandardMaterial({ color: 0xa52e36, emissive: 0x210407, roughness: 0.48, metalness: 0.12 });
    this.neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5a5364).multiplyScalar(0.5) });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

    // dashboard + cowl
    const dash = add(new THREE.BoxGeometry(1.55, 0.06, 0.52), softTouch, 0, 0.73, 0.65); dash.rotation.x = -0.04;
    add(new THREE.BoxGeometry(0.4, 0.028, 0.14), carbon, 0, 0.77, 0.24);
    add(new THREE.BoxGeometry(1.45, 0.008, 0.008), this.neon, 0, 0.79, 0.2);
    // sills + pillars + roof frame
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.12, 0.1, 1.6), frameM, sx * 0.86, 0.95, -0.1);
      add(new THREE.BoxGeometry(0.02, 0.012, 1.5), this.neon, sx * 0.8, 1.005, -0.1);
      this.beam(new THREE.Vector3(sx * 0.9, 0.96, 0.8), new THREE.Vector3(sx * 0.64, 1.47, -0.05), 0.022, frameM);
      this.beam(new THREE.Vector3(sx * 0.64, 1.47, -0.05), new THREE.Vector3(sx * 0.66, 1.42, -0.9), 0.022, frameM);
    }
    this.beam(new THREE.Vector3(-0.64, 1.47, -0.05), new THREE.Vector3(0.64, 1.47, -0.05), 0.022, frameM);
    add(new THREE.BoxGeometry(1.24, 0.008, 0.008), this.neon, 0, 1.448, -0.03);

    // steering wheel
    const wheelMount = new THREE.Group(); wheelMount.position.set(0, 0.94, 0.02); wheelMount.lookAt(this.eye.x, this.eye.y + 0.25, this.eye.z); g.add(wheelMount);
    this.wheel = new THREE.Group(); wheelMount.add(this.wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 40, Math.PI * 1.5), leather); rim.rotation.z = -Math.PI * 0.25; this.wheel.add(rim);
    const flat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.04), leather); flat.position.y = -0.12; this.wheel.add(flat);
    for (const sx of [-1, 1]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.024), spokes); sp.position.x = sx * 0.085; this.wheel.add(sp); }
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.03), spokes); hub.position.y = 0.012; this.wheel.add(hub);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.04, 0.012), redStripe); mark.position.set(0, 0.16, 0.022); this.wheel.add(mark);
    this.leds = [];
    for (let i = 0; i < 10; i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.01, 0.01), new THREE.MeshBasicMaterial({ color: 0x111111 }));
      l.position.set((i - 4.5) * 0.017, 0.06, 0.028); this.wheel.add(l); this.leds.push(l);
    }

    // mirrors
    const mk = (w, h, rw, rh, fov) => {
      const rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType });
      rt.texture.repeat.set(-1, 1); rt.texture.offset.set(1, 0);
      const cam = new THREE.PerspectiveCamera(fov, w / h, 0.5, 2600); cam.layers.enable(1); g.add(cam);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: rt.texture, color: new THREE.Color(0.8, 0.82, 0.86) }));
      const housing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, 0.05), frameM); housing.position.z = -0.028;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.034, 0.006, 0.052), this.neon); edge.position.set(0, (h + 0.03) / 2, -0.028);
      const m = new THREE.Group(); m.add(glass, housing, edge); g.add(m);
      return { rt, cam, m };
    };
    this.rear = mk(0.46, 0.12, 640, 168, 15);
    this.rear.m.position.set(0, 1.335, 0.3); this.rear.m.lookAt(this.eye.x, this.eye.y, this.eye.z);
    this.beam(new THREE.Vector3(0, 1.4, 0.29), new THREE.Vector3(0, 1.45, -0.05), 0.012, frameM);
    this.rear.cam.position.set(0, 1.34, -0.4); this.rear.cam.lookAt(0, 1.0, -40);
    this.sides = [-1, 1].map(sx => {
      const s = mk(0.36, 0.22, 384, 236, 26);
      s.m.position.set(sx * 1.0, 1.04, 0.98); s.m.lookAt(this.eye.x, this.eye.y, this.eye.z);
      this.beam(new THREE.Vector3(sx * 0.88, 0.97, 0.8), new THREE.Vector3(sx * 0.98, 1.02, 0.97), 0.02, frameM);
      s.cam.position.set(sx * 1.08, 1.0, 0.95); s.cam.lookAt(sx * 6.5, 0.4, -40);
      return s;
    });

    g.traverse(o => o.layers.set(COCKPIT_LAYER));
    this.rear.cam.layers.set(0); this.rear.cam.layers.enable(1);
    this.sides.forEach(s => { s.cam.layers.set(0); s.cam.layers.enable(1); });
    g.visible = false;
    this.frame = 0;
  }
  static get LAYER() { return COCKPIT_LAYER; }
  beam(a, b, r, mat) {
    const len = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.group.add(m); return m;
  }
  setAccent(c) { this.neon.color.copy(c).multiplyScalar(0.45); }
  follow(player, dt, info) {
    const g = this.group;
    g.position.copy(player.car.position); g.quaternion.copy(player.car.quaternion);
    g.rotateZ((player.roll || 0) * 0.5); g.rotateX((player.pitch || 0) * 0.6);
    g.updateMatrixWorld(true);
    this.wheel.rotation.z = -(player.steerSm || 0) * 1.7;
    const rpm = info.rpm;
    this.leds.forEach((l, i) => { const on = rpm * 10 > i; l.material.color.setRGB(on ? (i > 7 ? 4 : i > 4 ? 3.5 : 0.2) : 0.05, on ? (i > 7 ? 0.2 : i > 4 ? 2.8 : 3.2) : 0.05, on ? (i > 7 ? 0.6 : 0.3) : 0.07); });
  }
  eyeWorld(out) { return this.group.localToWorld(out.copy(this.eye)); }
  renderMirrors(scene, hide, roadUniforms) {
    const r = this.renderer, prev = r.getRenderTarget();
    const refl = roadUniforms.uReflOn.value; roadUniforms.uReflOn.value = 0;
    const visibility = hide.map(o => o.visible); hide.forEach(o => o.visible = false); // [vehicles]
    if (!this.skipRearMirror) { r.setRenderTarget(this.rear.rt); r.clear(); r.render(scene, this.rear.cam); } // [vehicles]
    const s = this.sides[this.frame++ % 2];
    r.setRenderTarget(s.rt); r.clear(); r.render(scene, s.cam);
    hide.forEach((o, i) => o.visible = visibility[i]); // [vehicles]
    roadUniforms.uReflOn.value = refl;
    r.setRenderTarget(prev);
  }
}
