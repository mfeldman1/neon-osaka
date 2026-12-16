import * as THREE from 'three';

// Mirror-camera planar reflection (same math as three's Reflector) rendered into an HDR target
// and sampled by the wet road shader.
export class PlanarReflection {
  constructor(renderer, scale = 0.5) {
    this.renderer = renderer; this.scale = scale;
    this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(0);
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
    this.rt.texture.generateMipmaps = false;
    this.matrix = new THREE.Matrix4();
    this._v = new THREE.Vector3(); this._t = new THREE.Vector3(); this._d = new THREE.Vector3();
    this._plane = new THREE.Plane(); this._clip = new THREE.Vector4(); this._q = new THREE.Vector4();
    this.resize();
  }
  resize() {
    const v = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.rt.setSize(Math.max(2, Math.floor(v.x * this.scale)), Math.max(2, Math.floor(v.y * this.scale)));
  }
  update(scene, camera, y) {
    const cam = this.cam, cp = this._v.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(this._d);
    const target = this._t.copy(cp).add(this._d);
    cam.position.set(cp.x, 2 * y - cp.y, cp.z);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion); up.y = -up.y;
    cam.up.copy(up);
    cam.lookAt(target.x, 2 * y - target.y, target.z);
    cam.far = camera.far; cam.near = camera.near;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    this.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // oblique near plane = mirror plane, so nothing under the road leaks into the reflection
    this._plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y - 0.05, 0)).applyMatrix4(cam.matrixWorldInverse);
    const c = this._clip.set(this._plane.normal.x, this._plane.normal.y, this._plane.normal.z, this._plane.constant);
    const pm = cam.projectionMatrix.elements, q = this._q;
    q.x = (Math.sign(c.x) + pm[8]) / pm[0]; q.y = (Math.sign(c.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
    c.multiplyScalar(2 / c.dot(q));
    pm[2] = c.x; pm[6] = c.y; pm[10] = c.z + 1; pm[14] = c.w;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const r = this.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); r.setRenderTarget(prev);
  }
}
