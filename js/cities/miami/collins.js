import { StreetBatch, atlasCell } from './batch.js';

export function buildCollins(street) {
  const { api, solid, glow, prop, palm, cafe, at } = street;
  const T = api.THREE;
  for (const side of [-1, 1]) street.frontage(468, 1250, side, { collins: true, spacing: 20, reserve: side > 0 ? [980, 1110] : null });
  for (let s = 490; s < 1240; s += 60) for (const side of [-1, 1]) cafe(s, side, Math.floor(s / 60));

  const anchor = api.track.sample(1040, 48), yaw = api.track.headingAt(1040) + Math.PI / 2;
  const world = (x, y, z) => [anchor.x + Math.cos(yaw) * x + Math.sin(yaw) * z, anchor.y + y, anchor.z - Math.sin(yaw) * x + Math.cos(yaw) * z];
  const radius = 70, segments = 16, arc = Math.PI / 2, height = 65;
  for (let i = 0; i < segments; i++) {
    const a = -arc / 2 + (i + 0.5) * arc / segments;
    const rot = yaw + a;
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius - radius;
    const local = (dx, y, dz) => world(x + Math.cos(a) * dx + Math.sin(a) * dz, y, z - Math.sin(a) * dx + Math.cos(a) * dz);
    const width = radius * arc / segments + 0.35;
    solid.box(local(0, height / 2, -10), [width, height, 20], rot, '#f4f1df');
    solid.face(local(0, height / 2 + 2, 0.04), [width - 0.6, height - 5], rot, atlasCell(12));
    solid.face(local(0, height / 2, -20.04), [width, height - 1], rot + Math.PI, atlasCell(12));
    for (const end of [-1, 1]) solid.face(local(end * (width / 2 + 0.03), height / 2, -10), [20, height - 1], rot + end * Math.PI / 2, atlasCell(12));
    for (let floor = 1; floor <= 20; floor++) {
      solid.face(local(0, floor * 3.1, 1.5), [width + 0.2, 0.28], rot, [0.94, 0.06, 0.001, 0.001], '#f5f1e2');
      solid.face(local(0, floor * 3.1 + 0.52, 1.41), [width, 0.6], rot, [0.94, 0.06, 0.001, 0.001], '#bdd4d1');
    }
    solid.box(local(0, height, -9.5), [width + 0.4, 0.8, 21.4], rot, '#fff4df');
    if (i % 2 === 0) glow.box(local(0, height + 0.42, 1.2), [width, 0.08, 0.06], rot, '#a7d7da');
    const p = local(0, 0, -10);
    api.addBuilding({ x: p[0], z: p[2], w: width, d: 20, h: height, rot });
  }
  for (let s = 982; s < 1110; s += 6) solid.box(at(s, 48, 0.07), [62, 0.12, 6.3], api.track.headingAt(s), '#c7c2b0');
  const porte = world(0, 4.8, 12);
  solid.box(porte, [48, 1.1, 16], yaw, '#ede5ce');
  for (const x of [-21, -7, 7, 21]) {
    prop('box', 'stone', world(x, 2.2, 19), [0.65, 4.4, 0.65], yaw, '#e3dfc8');
    glow.box(world(x, 4.14, 12), [9, 0.06, 13], yaw, '#bda67e');
  }
  for (const x of [-36, 36]) {
    prop('trunk', 'stone', world(x, 6, 14), [1, 12, 1], 0, '#9d8e79');
    for (let j = 0; j < 7; j++) prop('leaf', 'green', world(x, 12, 14), [1.2, 1.2, 1.2], j * Math.PI * 2 / 7);
  }
  const sign = label(api, 'Fontainebleau', '#c5eee7', true);
  sign.face(world(0, 68, 1.4), [73, 6.5], yaw, [0, 0, 1, 1]);
  sign.finish('miami-fontainebleau-rooftop-sign');
  api.registerLandmark('Fontainebleau', new T.Vector3(...world(0, 37, 0)));

  const eden = api.track.sample(1180, 67), er = api.track.headingAt(1180) + Math.PI / 2;
  const local = (x, y, z) => [eden.x + Math.cos(er) * x + Math.sin(er) * z, eden.y + y, eden.z - Math.sin(er) * x + Math.cos(er) * z];
  solid.box(local(0, 28, 0), [48, 56, 22], er, '#dfded4');
  solid.face(local(0, 29, 11.03), [46, 52], er, atlasCell(12));
  solid.face(local(0, 29, -11.03), [46, 52], er + Math.PI, atlasCell(12));
  for (const end of [-1, 1]) solid.face(local(end * 24.03, 29, 0), [22, 52], er + end * Math.PI / 2, atlasCell(12));
  for (let j = 1; j < 18; j++) solid.face(local(0, j * 3.1, 12.3), [49, 0.25], er, [0.94, 0.06, 0.001, 0.001], '#e7eee0');
  const edenSign = label(api, 'EDEN ROC', '#d1e1d3');
  edenSign.face(local(0, 59, 11.2), [29, 4.2], er, [0, 0, 1, 1]); edenSign.finish('miami-eden-roc-sign');
  api.addBuilding({ x: eden.x, z: eden.z, w: 48, d: 22, h: 56, rot: er });
  palm(1180, 40, 12); palm(1200, 40, 11);
}

function label(api, text, color, script = false) {
  const texture = api.makeCanvasTexture(2048, 256, ctx => {
    ctx.clearRect(0, 0, 2048, 256); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = script ? 'italic 170px cursive' : '140px sans-serif';
    ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.fillStyle = color; ctx.fillText(text, 1024, 130, 1960);
  });
  return new StreetBatch(api, api.fogMaterial(new api.THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, vertexColors: true })));
}
