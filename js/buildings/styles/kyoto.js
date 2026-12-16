import * as THREE from 'three';
import { rand, rng, pick } from '../../util.js';
import { horzUV, HCOUNT } from '../../signs.js';
import { buildHouses } from './kyoto-houses.js';

function makeWoodTexture(api) {
  const texture = api.makeCanvasTexture(512, 512, ctx => {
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

export function buildBuildings(api) {
  const { track, HALF_W, theme } = api, config = theme.buildings.architecture;
  const houses = [], background = [], blocks = [];
  const clearOfBlocks = (x, z, r) => blocks.every(b => (b.x - x) ** 2 + (b.z - z) ** 2 >= (b.r + r) ** 2);
  for (let s = 0; s < track.length; s += rand(config.spacing[0], config.spacing[1])) {
    for (const side of [-1, 1]) {
      const depth = rand(config.depth[0], config.depth[1]);
      const width = rand(config.width[0], config.width[1]);
      const h = config.floors[0] * config.floorHeight + rand(-0.25, 0.25);
      const p = track.sample(s, side * (HALF_W + 4 + depth / 2));
      const radius = Math.hypot(depth, width) * 0.46;
      if (!api.clearOfTrack(p.x, p.z, radius * 0.35) || !clearOfBlocks(p.x, p.z, radius * 0.5)) continue;
      houses.push({ x: p.x, z: p.z, rot: track.headingAt(s), w: depth, d: width, h, side, s });
      blocks.push({ x: p.x, z: p.z, r: radius });
    }
  }
  for (let i = 0; i < config.backgroundCount; i++) {
    const s = (i * 337 + 180) % track.length, side = i % 2 ? -1 : 1;
    const p = track.sample(s, side * rand(105, 180));
    const width = rand(18, 28), depth = rand(18, 26), h = rand(config.backgroundHeight[0], config.backgroundHeight[1]);
    background.push({ x: p.x, z: p.z, rot: track.headingAt(s), w: depth, d: width, h, side, s, background: true });
    blocks.push({ x: p.x, z: p.z, r: Math.hypot(depth, width) * 0.42 });
  }
  for (const b of [...houses.map(h => ({ ...h, front: true })), ...background.map(h => ({ ...h, front: false }))]) {
    const descriptor = api.addBuilding(b);
    for (const key of Object.keys(descriptor)) delete descriptor[key];
    Object.assign(descriptor, b);
  }
  // Preserve the legacy shared RNG stream before generating independently seeded detail.
  const wood = makeWoodTexture(api);
  const colors = houses.map(() => new THREE.Color(pick([0xe0cbb0, 0xd7bea1, 0xe9d5bb])));
  const backgroundEntries = [], backgroundWindows = [];
  for (const b of background) {
    backgroundEntries.push({ ...b, position: [0, b.h / 2, 0], scale: [b.w, b.h, b.d] });
    const floors = Math.max(2, Math.round(b.h / 3.1));
    for (let floor = 0; floor < floors; floor++) for (const z of [-b.d * 0.26, b.d * 0.26]) {
      backgroundWindows.push({ ...b, position: [b.side * (b.w / 2 + 0.12), 1.5 + floor * 3.1, z],
        scale: [0.08, 1.25, 0.8], color: new THREE.Color(rng() < 0.66 ? 0xffd294 : 0x34322b) });
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  api.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0x82735e, emissive: 0x352514, emissiveIntensity: 0.62, roughness: 0.92 }), backgroundEntries, 'kyoto-background-buildings');
  api.addOrientedInstances(box, new THREE.MeshStandardMaterial({ color: 0xffd69a, emissive: 0xd38d49, emissiveIntensity: 0.9, roughness: 0.85 }), backgroundWindows, 'kyoto-background-windows');
  const up = new THREE.Vector3(0, 1, 0), adsEnabled = Boolean(theme.ads.region && theme.ads.density > 0);
  houses.forEach((house, index) => {
    const { w, d, side } = house;
    if (index % 11 === 0 || (adsEnabled && index % 23 === 0)) {
      const heading = new THREE.Vector3(Math.sin(house.rot), 0, Math.cos(house.rot));
      const right = heading.clone().multiplyScalar(-side);
      const local = new THREE.Vector3(side * (w / 2 + 0.3), index % 23 === 0 ? 6.45 : 5.1, 0).applyAxisAngle(up, house.rot);
      const center = new THREE.Vector3(house.x, 0, house.z).add(local);
      if (adsEnabled && index % 23 === 0) api.adSigns.quad(center, right, up, 5.4, 1.35, api.adUV('strip', api.adCell('strip', index)));
      else api.signs.quad(center, right, up, 3.8, 1.1, horzUV(index % HCOUNT));
    }
    if (index % 18 === 0) {
      const p = new THREE.Vector3(side * (w / 2 + 1.8), 3.7, -d * 0.34).applyAxisAngle(up, house.rot).add(new THREE.Vector3(house.x, 0, house.z));
      const light = new THREE.PointLight(0xffb96d, 1.05, 12, 2);
      light.position.copy(p); api.scene.add(light);
    }
  });
  buildHouses(api, houses, colors, wood);
}
