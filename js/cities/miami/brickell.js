import { StreetBatch } from './batch.js';
import { towerKit } from './towers.js';

export function buildBrickell(street, art) {
  const { api, solid, glow, detail, prop, at, palm, car } = street, T = api.THREE;
  const kit = towerKit(api, solid, glow);
  const texture = api.makeCanvasTexture(2048, 256, ctx => {
    ctx.fillStyle = '#203f49'; ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = '#eadfc3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '82px sans-serif';
    ctx.fillText('BRICKELL CITY CENTRE', 1024, 130, 1940);
  });
  const signs = new StreetBatch(api, api.fogMaterial(new T.MeshBasicMaterial({ map: texture, vertexColors: true })));
  for (const side of [-1, 1]) {
    for (let s = 2100; s < 2980; s += 6) {
      const yaw = api.track.headingAt(s);
      solid.box(at(s, side * 35, -4), [22, 25, 6.4], yaw, '#606e70');
      solid.box(at(s, side * 21, 0), [4, 0.3, 6.4], yaw, '#a8aaa0');
      solid.box(at(s, side * 21, 5.6), [4.5, 0.35, 6.4], yaw, '#c6c7b8');
      const shop = 9 + Math.floor(s / 18) % 3, cell = art.uv(shop);
      if (Math.floor(s / 6) % 3) { cell[3] *= 0.72; }
      art.shops.face(at(s, side * 23.9, 2.5), [5.5, 4.7], yaw + side * Math.PI / 2, cell);
      solid.box(at(s, side * 23.8, 2.5), [0.12, 5.2, 0.25], yaw, '#263c43');
      for (const y of [-8, -5]) solid.box(at(s, side * 23.9, y), [0.1, 1.2, 5.5], yaw, '#293c43');
      if (Math.floor(s / 6) % 3 === 0) for (const y of [-7.2, -4.2]) {
        glow.box(at(s, side * 23.7, y), [0.08, 0.08, 5.6], yaw, side > 0 ? '#6ba5ba' : '#b29b71');
        for (let j = -2; j <= 2; j++) solid.box(at(s + j, side * 23.7, y - 0.7), [0.1, 1.2, 0.08], yaw, '#788e91');
      }
    }
    for (let s = 2120, i = 0; s < 2970; s += 34, i++) {
      const yaw = api.track.headingAt(s), p = at(s, side * 42, 0);
      const local = (x, y, z) => [p[0] + Math.cos(yaw) * x + Math.sin(yaw) * z, p[1] + y, p[2] - Math.sin(yaw) * x + Math.cos(yaw) * z];
      const height = 80 + (i * 47 + (side + 1) * 19) % 171;
      const width = 25 + i % 3 * 2, style = i % 9 === 0 ? 1 : 0;
      const detailed = detail.brickell({ x:p[0], y:p[1], z:p[2], rot:yaw, s, w:width, d:27, h:height, index:i, side, style });
      if (!detailed) {
        kit.tower(local, yaw, width, 27, height, 8, style);
        if (i % 3 === 0) for (let y = 15; y < height; y += 12) solid.box(local(0, y, -side * 14.2), [29, 0.4, 2], yaw, '#b4c6c5');
      }
      api.addBuilding({ x: p[0], z: p[2], w: 29, d: 27, h: height, rot: yaw });
      palm(s, side * 18, 10);
      car(s + 10, side * 17, i);
      prop('box', 'dark', at(s + 14, side * 18.5, 4), [0.16, 8, 0.16], yaw);
      prop('box', 'lamp', at(s + 14, side * 18.5, 8), [0.4, 0.18, 0.6], yaw);
      if (i % 4 === 0) {
        const front = at(s, side * 23.7, 4.6);
        signs.face(front, [27, 2], yaw + side * Math.PI / 2, [0, 0.32, 1, 0.38]);
      }
      if (i % 2 === 0) {
        const ground = api.track.sample(s, side * 65);
        solid.box([ground.x, 0.15, ground.z], [9, 0.3, 30], yaw, '#7b8580');
        prop('trunk', 'stone', [ground.x, 5, ground.z], [1, 10, 1], 0, '#8b8069');
        for (let j = 0; j < 7; j++) prop('leaf', 'green', [ground.x, 10, ground.z], [1, 1, 1], j * Math.PI * 2 / 7);
        prop('box', 'dark', [ground.x + 3, 3, ground.z], [0.16, 6, 0.16], yaw);
        prop('box', 'lamp', [ground.x + 3, 6.1, ground.z], [0.5, 0.15, 0.6], yaw);
      }
    }
  }
  for (let s = 2120; s < 2950; s += 8) {
    const yaw = api.track.headingAt(s);
    solid.box(at(s, -19.2, 12), [3.5, 0.8, 8.3], yaw, '#acb7b6');
    for (const d of [-20.7, -17.7]) solid.box(at(s, d, 12.6), [0.1, 0.4, 8.3], yaw, '#6b858d');
    if (s % 40 === 0) prop('box', 'stone', at(s, -19.2, 1), [1.1, 22, 1.1], yaw, '#a8b6b5');
  }
  for (const s of [2360, 2700]) {
    const yaw = api.track.headingAt(s);
    solid.box(at(s, -19.2, 14.4), [2.8, 3.3, 13], yaw, '#c4d2d0');
    for (const d of [-20.62, -17.78]) {
      glow.box(at(s, d, 14.7), [0.04, 1.5, 11], yaw, '#a2b9af');
      for (let j = -4; j <= 4; j += 2) solid.box(at(s + j, d, 14.7), [0.06, 1.8, 0.15], yaw, '#314d58');
    }
    solid.box(at(s, -19.2, 16.2), [3, 0.25, 13.5], yaw, '#a7bcbd');
  }
  api.registerLandmark('Brickell', api.track.sample(2440).add(new T.Vector3(0, 70, 0)));
  signs.finish('miami-brickell-signs'); kit.finish();
}
