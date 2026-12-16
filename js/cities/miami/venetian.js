import { StreetBatch } from './batch.js';

export function buildVenetian(street) {
  const { api, solid, glow, prop, at } = street, T = api.THREE;
  const waterMaterial = api.fogMaterial(new T.ShaderMaterial({
    uniforms: { uTime: api.time }, side: T.DoubleSide,
    vertexShader: 'varying vec3 vWater;void main(){vWater=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWater,1.);}',
    fragmentShader: 'uniform float uTime;varying vec3 vWater;void main(){float r=sin(vWater.x*1.3+uTime*.6)*sin(vWater.z*.8-uTime*.3);gl_FragColor=vec4(vec3(.035,.095,.12)+r*.008,1.);}',
  }));
  const waters = new StreetBatch(api, waterMaterial);
  for (let s = 4424; s < 4800; s += 8) {
    const yaw = api.track.headingAt(s);
    for (const side of [-1, 1]) {
      for (const y of [0.6, 1.25]) solid.box(at(s, side * 15, y), [0.15, 0.15, 8.4], yaw, '#d5cbb2');
      prop('box', 'stone', at(s, side * 15, 0.6), [0.2, 1.2, 0.2]);
      if (s % 32 === 8) {
        prop('box', 'stone', at(s, side * 16, 4), [0.15, 8, 0.15]);
        prop('box', 'lamp', at(s, side * 16, 8), [0.6, 0.2, 0.6]);
      }
      const points = [[s, 16], [s, 200], [s + 8, 16], [s + 8, 200]].map(([along, d]) => api.track.sample(along, side * d));
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(points.flatMap(p => [p.x, -0.5, p.z]), 3));
      geometry.setIndex([0, 2, 1, 1, 2, 3]); geometry.computeVertexNormals();
      const center = api.track.sample(s, side * 110);
      geometry.translate(-center.x, 0, -center.z);
      waters.geometry(geometry, [center.x, 0, center.z], [1, 1, 1]); geometry.dispose();
    }
  }
  const mound = new T.CylinderGeometry(1, 1.08, 1, 12);
  const roof = new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  const hull = new T.Shape(); hull.moveTo(-9, -2.5); hull.lineTo(6.5, -2.5); hull.lineTo(10, 0); hull.lineTo(6.5, 2.5); hull.lineTo(-9, 2.5); hull.closePath();
  const yacht = new T.ExtrudeGeometry(hull, { depth: 2, bevelEnabled: false, steps: 1 }).rotateX(-Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const s = 4435 + i * 30, side = i % 2 ? -1 : 1, p = api.track.sample(s, side * (55 + i % 3 * 10)), yaw = api.track.headingAt(s);
    const local = (x, y, z) => [p.x + Math.cos(yaw) * x + Math.sin(yaw) * z, y, p.z - Math.sin(yaw) * x + Math.cos(yaw) * z];
    solid.geometry(mound, local(0, 0.5, 0), [23, 1, 26], yaw, '#6e8068');
    solid.box(local(0, 3.7, 0), [18, 6, 15], yaw, i % 3 ? '#d4bea0' : '#d4c5af');
    solid.box(local(0, 7, 0), [21, 0.7, 18], yaw, '#b38364');
    solid.geometry(roof, local(0, 8.1, 0), [15, 3, 12.7], yaw, '#bd8762');
    solid.box(local(6, 7.8, -3), [3, 4.2, 3], yaw, '#c7b28e');
    for (const x of [-6, 0, 6]) for (const end of [-1, 1]) glow.box(local(x, 3.7, end * 7.55), [3.8, 2.5, 0.1], yaw, '#bda57e');
    for (const z of [-4, 2]) for (const end of [-1, 1]) glow.box(local(end * 9.05, 3.7, z), [0.08, 2.7, 3.1], yaw, '#bda57e');
    for (const x of [-16, 15]) {
      prop('trunk', 'stone', local(x, 5, 8), [1, 10, 1], 0, '#8e8169');
      for (let j = 0; j < 7; j++) prop('leaf', 'green', local(x, 10, 8), [1, 1, 1], j * Math.PI * 2 / 7);
    }
    solid.box(local(side * 20, 0.8, 0), [27, 0.5, 3], yaw, '#aa9b7e');
    for (const x of [12, 24, 33]) glow.box(local(side * x, 1.15, 0), [0.22, 0.25, 2.7], yaw, '#d3ba8b');
    solid.geometry(yacht, local(side * 27, 0.6, 8), [1, 1, 1], yaw, '#e1dfcc');
    solid.box(local(side * 25, 3.2, 8), [8, 1.6, 3.8], yaw, '#abbec0');
    solid.box(local(side * 25, 3.4, 10), [7, 0.7, 0.05], yaw, '#466673');
    glow.box(local(side * 27, 0.3, 8), [18, 0.04, 8], yaw, '#466b77');
  }
  mound.dispose(); roof.dispose(); yacht.dispose();
  waters.finish('miami-venetian-water');
  api.registerLandmark('Venetian Islands', api.track.sample(4600, 60).add(new T.Vector3(0, 5, 0)));
}
