import { theme as osakaTheme } from './osaka.js';
import musicModule from '../music/_example.js';

export const theme = {
  ...osakaTheme,
  id: 'example',
  label: 'EXAMPLE',
  kanji: '例',
  subtitle: 'CITY PLUG-IN TEST',
  buildings: { ...osakaTheme.buildings, style: 'modern' },
  ads: { region: 'example', density: 0.5, intensity: 0.45 },
  landmarks: 'example',
  landmarkConfig: {},
  music: '_example',
  ui: { accent: '#c87855', secondary: '#adb8b7', highlight: '#e8ca9b', deep: '#1d2527' },
};

export const ads = [
  { brand: 'PLUGIN', product: 'EXAMPLE CITY', line: 'One cell, drawn procedurally.', url: 'example.invalid', kind: 'package', bg: '#eee5d5', accent: '#b65b42', ink: '#302c28' },
  { brand: 'NIGHT RUN', product: 'CITY PACK', line: 'Two cells make a region.', url: 'example.invalid / city', kind: 'car', bg: '#263746', accent: '#d1a86b', ink: '#f5eee0' },
];

export { musicModule };

export function buildBuildings(api) {
  const s = 320, w = 18, d = 14, h = 12, offset = api.HALF_W + 25;
  const p = api.track.sample(s, offset);
  const radius = Math.hypot(w, d) * 0.55;
  if (!api.clearOfTrack(p.x, p.z, radius)) return;
  const mesh = new api.THREE.Mesh(
    new api.THREE.BoxGeometry(w, h, d),
    api.fogMaterial(new api.THREE.MeshStandardMaterial({ color: 0x775345, roughness: 0.88 })),
  );
  mesh.position.set(p.x, p.y + h / 2, p.z);
  mesh.rotation.y = api.track.headingAt(s);
  api.scene.add(mesh);
  api.addBuilding({ x: p.x, z: p.z, w, d, h, rot: mesh.rotation.y });
}

export function buildLandmarks(api) {
  const s = 420, p = api.track.sample(s, api.HALF_W + 46);
  p.y += 8;
  const marker = new api.THREE.Mesh(
    new api.THREE.SphereGeometry(3, 12, 8),
    api.fogMaterial(new api.THREE.MeshStandardMaterial({ color: 0xe6bb76, emissive: 0x603c14, roughness: 0.5 })),
  );
  marker.position.copy(p);
  api.scene.add(marker);
  api.registerLandmark('Example marker', marker.position);
}

export function buildExtras(api) {
  const extra = new api.THREE.Mesh(
    new api.THREE.TorusGeometry(5, 0.25, 6, 24),
    api.fogMaterial(new api.THREE.MeshStandardMaterial({ color: 0x8daeb0, emissive: 0x17282a, roughness: 0.6 })),
  );
  extra.position.copy(api.track.sample(420, api.HALF_W + 46));
  extra.position.y += 8;
  api.scene.add(extra);
  let ticks = 0;
  return {
    get ticks() { return ticks; },
    update(dt, t) {
      ticks++;
      extra.rotation.y = t;
      extra.position.y += Math.sin(t * 1.5) * dt * 0.5;
    },
  };
}
