import { theme as bostonTheme } from './boston.js';
import musicModule from '../music/miami.js';
import { createStreets, DISTRICTS } from './miami/streets.js';
import { coastalHorizon } from './miami/coast.js';
import { buildCollins } from './miami/collins.js';
import { buildBay } from './miami/bay.js';
import { buildBrickell } from './miami/brickell.js';
import { neighborhoodAtlas } from './miami/neighborhood-atlas.js';
import { buildNeighborhoods } from './miami/neighborhoods.js';
import { buildVenetian } from './miami/venetian.js';

export const theme = {
  ...bostonTheme,
  id: 'miami', label: 'MIAMI', kanji: 'マイアミ',
  subtitle: 'OCEAN DRIVE NIGHT RUN · MIAMI',
  sky: { hor: [0.25, 0.13, 0.16], mid: [0.055, 0.105, 0.15], zen: [0.018, 0.035, 0.07], cloud: [0.22, 0.21, 0.25], stars: [0.65, 0.73, 0.78], moonGlow: [0.81, 0.85, 0.81] },
  fog: { color: 0x2a3340, density: 0.00072 },
  light: { hemiSky: 0xb9d0d6, hemiGround: 0x57433f, hemiI: 1.12, moonColor: 0xd8e1dd, moonI: 1.0, exposure: 1.04 },
  bloom: { strength: 0.15, radius: 0.16, threshold: 1.35 },
  buildings: { ...bostonTheme.buildings, style: 'deco', neon: 0.12, palette: [[0.83, 0.64, 0.66], [0.62, 0.79, 0.74], [0.82, 0.79, 0.62], [0.62, 0.7, 0.8]] },
  lamps: { head: [1, 0.83, 0.64], pool: [0.83, 0.68, 0.5] },
  barrier: { left: [0.72, 0.8, 0.78], right: [0.79, 0.7, 0.61], glow: 0.025 },
  signs: { words: ['OCEAN DRIVE', 'CAFÉ', 'CAFECITO', 'CROQUETAS', 'FARMACIA', 'BODEGA', 'CALLE OCHO', 'HOTEL', 'BAR', 'SOUTH BEACH', 'PASTELITOS', 'MOJITOS', 'COLLINS AVE', 'BRICKELL', 'WYNWOOD', 'MIAMI'], style: 'backlit', density: 0.45 },
  ads: { region: 'miami', density: 0.06, intensity: 0.62, featuredStart: false },
  landmarks: 'miami', landmarkConfig: { districts: DISTRICTS },
  music: 'miami', plate: 'fl',
  ui: { accent: '#d4a6b6', secondary: '#91c9c5', highlight: '#e9d1a3', deep: '#202e3a' },
};

const adSpecs = [
  ['BACARDÍ', 'OCHO • RESERVA', 'El ritmo de Miami', 'bottle', '#383e40', '#bd6a65'],
  ['Publix', 'FRESH MARKET', 'Donde comprar es un placer', 'package', '#e4e8d3', '#4d865d'],
  ['CAFÉ BUSTELO', 'CAFÉ ESPRESSO', '¡Dale sabor a la noche!', 'coffee', '#e7c442', '#bd3c37'],
  ['Hard Rock', 'MIAMI', 'Live your night', 'watch', '#34384a', '#d8ba78'],
  ['MIAMI HEAT', 'HEAT CULTURE', '305 • OUR CITY', 'shirt', '#56252d', '#e8ba6a'],
  ['MIAMI DOLPHINS', 'FINS UP', 'MIAMI • 305', 'shirt', '#235d61', '#da8c4e'],
  ['Carnival', 'CHOOSE FUN', 'PORTMIAMI • CARIBBEAN', 'package', '#284d69', '#d15f5f'],
  ['ROYAL CARIBBEAN', 'MIAMI TO THE ISLANDS', 'Biscayne Bay departures', 'package', '#273b65', '#d9be6b'],
  ['POLLO TROPICAL', 'SABOR TROPICAL', '¡Qué rico!', 'snack', '#eed9a6', '#b95244'],
  ['Corona', 'EXTRA', 'La playa te espera', 'beer', '#e9dfb9', '#346c88'],
  ['LA VENTANITA', 'CAFECITO', 'Café cubano • Pa’lante', 'coffee', '#b8cbb9', '#8b5745'],
  ['VERSAILLES', 'CUBAN BAKERY', 'Pastelitos • Calle Ocho', 'snack', '#ebe0c9', '#486652'],
  ['SEDANO’S', 'SUPERMARKETS', 'Sabor de aquí', 'package', '#e9d9b9', '#bd5042'],
  ['LA CARRETA', 'COCINA CUBANA', 'Croquetas • café • tradición', 'coffee', '#e0d2ae', '#5c7558'],
  ['MIAMI BEACH', 'OCEAN DRIVE', 'Art Deco Historic District', 'package', '#a8c4c1', '#a56d80'],
  ['GUAYABERA', 'LITTLE HAVANA', 'Hecho para la noche', 'shirt', '#ded8bc', '#8b7461'],
];
export const ads = adSpecs.map(([brand, product, line, kind, bg, accent]) => ({ brand, product, line, kind, bg, accent, ink: '#fcf1da', url: 'MIAMI • FLORIDA' }));

export { musicModule };

const streets = new WeakMap();

export function buildBuildings(api) {
  coastalHorizon(api);
  const street = createStreets(api); streets.set(api.scene, street);
  const art = neighborhoodAtlas(api);
  for (const [start, end] of [[0, 468], [4782, api.track.length]]) {
    for (const side of [-1, 1]) street.frontage(start, end, side, { ocean: true });
    street.water(start, end, 1);
  }
  street.lifeguard(160); street.lifeguard(355); street.lifeguard(4870);
  buildCollins(street);
  buildBay(street);
  buildBrickell(street, art);
  buildNeighborhoods(street, art);
  buildVenetian(street);
  art.shops.finish('miami-local-shop-glazing'); art.murals.finish('miami-wynwood-murals');
  art.stucco.finish('miami-stucco-windows-and-shops');
}

export function buildLandmarks(api) {
  api.registerLandmark('Ocean Drive', api.track.sample(135, -34).add(new api.THREE.Vector3(0, 12, 0)));
  api.registerLandmark('South Beach • Lummus Park', api.track.sample(250, 54));
}

export function buildExtras(api) {
  const street = streets.get(api.scene); street.finish();
  const props = [];
  api.scene.traverse(o => { if (o.isInstancedMesh && o.name.startsWith('miami-')) props.push(o); });
  for (const mesh of props) {
    const bound = mesh.boundingSphere, lod = new api.THREE.LOD();
    lod.name = 'miami-prop-lod';
    lod.position.copy(bound.center);
    mesh.position.copy(bound.center).negate();
    lod.addLevel(mesh, 0);
    lod.addLevel(new api.THREE.Group(), 180 + bound.radius);
    api.scene.add(lod);
  }
  return { update() {} };
}
