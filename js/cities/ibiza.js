// IBIZA (イビサ) — warm Balearic night. A continuous street lap: Vara de Rey → Marina Botafoch quay
// (Dalt Vila across the harbour) → under the Dalt Vila walls → Sa Penya hill town → Santa Gertrudis
// village & pine hills → Sant Antoni sunset strip → San Rafael club strip → Platja d'en Bossa.
import musicModule from '../music/ibiza.js';
import { createKit } from './ibiza/kit.js';
import { makeFacadeAtlas, makeSignAtlas, makePoolTexture } from './ibiza/textures.js';
import { buildStreets, makeTemplates, EXCLUDE } from './ibiza/street.js';
import { buildLandmarks as buildIbizaLandmarks, daltVilaSite } from './ibiza/landmarks.js';
import { buildLife } from './ibiza/life.js';
import { createDetailBuilder } from './ibiza/detail.js';

export const theme = {
  id: 'ibiza',
  label: 'IBIZA',
  kanji: 'イビサ',
  subtitle: 'BALEARIC NIGHT CIRCUIT · EIVISSA',
  sky: { hor: [0.42, 0.2, 0.13], mid: [0.08, 0.075, 0.15], zen: [0.012, 0.02, 0.055], cloud: [0.2, 0.15, 0.17], stars: [0.55, 0.56, 0.6], moonGlow: [0.75, 0.74, 0.72] },
  fog: { color: 0x2a2c33, density: 0.00105 },
  light: { hemiSky: 0x9aa0bb, hemiGround: 0x2b2119, hemiI: 0.62, moonColor: 0xc9cfdf, moonI: 0.62, exposure: 0.98 },
  bloom: { strength: 0.32, radius: 0.2, threshold: 1.3 },
  env: [[0xf2d6b0, [20, 5, 0], 5], [0xc8d4e6, [-20, 6, 5], 5], [0xfff2dc, [0, 25, -10], 4], [0xd8a880, [5, 4, 22], 4], [0x8aa0b8, [-6, 3, -22], 6], [0xffffff, [0, 30, 0], 3]],
  buildings: { palette: [[0.92, 0.9, 0.86], [0.9, 0.84, 0.74]], neon: 0, style: 'ibiza' },
  lamps: { head: [1, 0.8, 0.56], pool: [0.86, 0.6, 0.36] },
  barrier: { left: [0.82, 0.8, 0.75], right: [0.82, 0.8, 0.75], glow: 0.06 },
  signs: { words: ['EIVISSA', 'DALT VILA', 'SA PENYA', 'SANT ANTONI', 'SANT JOSEP', 'SANTA EULÀRIA', 'PORT', 'PLATJA', 'TAPES', 'CAFÈ', 'FORN', 'MERCAT'], style: 'backlit', density: 0 },
  ads: { region: 'ibiza', density: 0.0001, intensity: 0.92, screenIntensity: 0.8 },
  landmarks: 'ibiza',
  landmarkConfig: {},
  music: 'ibiza',
  ui: { accent: '#e08a52', secondary: '#9cc4c8', highlight: '#f3d39c', deep: '#16202b' },
};

export const ads = [
  { brand: 'Estrella Damm', product: 'CERVEZA MEDITERRÁNEA', line: 'Mediterráneamente.', url: 'estrelladamm.com', kind: 'beer', bg: '#f3ecdc', accent: '#b5121b', ink: '#1f2a44' },
  { brand: 'Pacha', product: 'FLOWER POWER · LUNES', line: 'Ibiza desde 1973.', url: 'pacha.com', kind: 'package', bg: '#f7f4ee', accent: '#d4141f', ink: '#1c1c1c' },
  { brand: 'San Miguel', product: 'ESPECIAL', line: 'Cerveza para gente que hace cosas.', url: 'sanmiguel.com', kind: 'beer', bg: '#f4efe2', accent: '#a0151d', ink: '#2a2420' },
  { brand: 'Amnesia', product: 'OPENING PARTY', line: 'La Terraza · San Rafael', url: 'amnesia.es', kind: 'package', bg: '#0d0d10', accent: '#ff3fa4', ink: '#f2f2f2' },
  { brand: 'Hierbas Ibicencas', product: 'MARÍ MAYANS · LICOR', line: 'El sabor de Eivissa desde 1880.', url: 'marimayans.com', kind: 'bottle', bg: '#1e4a2e', accent: '#e8d79a', ink: '#f5efe0' },
  { brand: 'Ushuaïa', product: 'OPEN-AIR CLUB · HOTEL', line: "Platja d'en Bossa, cada día.", url: 'theushuaiaexperience.com', kind: 'package', bg: '#0a5d70', accent: '#f4c54a', ink: '#ffffff' },
  { brand: 'Desigual', product: 'COLECCIÓN VERANO', line: 'La vida es chula.', url: 'desigual.com', kind: 'shirt', bg: '#ffffff', accent: '#e6007e', ink: '#222222' },
  { brand: 'Hï Ibiza', product: 'THEATRE · CLUB ROOM', line: 'La isla baila aquí.', url: 'hiibiza.com', kind: 'package', bg: '#050505', accent: '#ffffff', ink: '#ffffff' },
  { brand: 'Mahou', product: 'CINCO ESTRELLAS', line: 'El sabor de Madrid, en la isla.', url: 'mahou.es', kind: 'beer', bg: '#c8102e', accent: '#ffffff', ink: '#ffffff' },
  { brand: 'Baleària', product: 'IBIZA · DÉNIA · PALMA · FORMENTERA', line: 'Navega con nosotros.', url: 'balearia.com', kind: 'car', bg: '#ffffff', accent: '#003a70', ink: '#003a70' },
  { brand: 'Estrella Damm', product: 'BARCELONA 1876', line: 'Brindemos por el verano.', url: 'estrelladamm.com', kind: 'bottle', bg: '#1f2a44', accent: '#d9b46a', ink: '#f4ead6' },
  { brand: 'Café del Mar', product: 'SUNSET · SANT ANTONI', line: 'La puesta de sol, desde 1980.', url: 'cafedelmarmusic.com', kind: 'package', bg: '#e9d7bd', accent: '#c25a2a', ink: '#3a2414' },
];

export { musicModule };

let state = null;

export function buildBuildings(api) {
  const { THREE } = api;
  const tex = { facade: makeFacadeAtlas(THREE), signs: makeSignAtlas(THREE), pool: makePoolTexture(THREE) };
  api.__ibzCells = tex.facade.cells;
  const kit = createKit(api, tex), T = makeTemplates(THREE);
  const params = new URLSearchParams(location.search), requestedStart = Number(params.get('starts'));
  const startS = params.has('starts') && Number.isFinite(requestedStart) ? requestedStart : window.__game?.player?.s || 0;
  const detail = createDetailBuilder(kit, tex.facade.cells, startS);
  api.__ibzDetailHouse = detail.enqueue;
  EXCLUDE.length = 0;
  const dv = daltVilaSite(api); EXCLUDE.push({ x: dv.x, z: dv.z, r: dv.R + 4 });
  const S = buildStreets(api, kit, T);
  delete api.__ibzDetailHouse;
  detail.buildInitial();
  S.signTexture = tex.signs;
  state = { kit, T, S, detail };
  if (new URLSearchParams(location.search).has('validate-style')) {
    const stats = window.__ibzDetailStats;
    if (stats.badNormals || stats.dropped) throw new Error('Ibiza detail validation failed: ' + JSON.stringify(stats));
    console.info('Ibiza detail validation', JSON.stringify(stats));
  }
}

export function buildLandmarks(api) {
  state.L = buildIbizaLandmarks(api, state.kit, state.T, state.S);
}

export function buildExtras(api) {
  const detail = state.detail;
  const meshes = state.kit.finish();
  const life = buildLife(api, state.S, state.L);
  state = null;
  // distance culling for small street detail; facades, floodlit landmarks and signs stay visible far away
  const reach = { solid: 520, gloss: 420, glow: 900, pool: 380, signs: 900, facade: 2600, flood: 4000 };
  const cam = new api.THREE.Vector3();
  const lodBounds = new Map();
  for (const m of meshes) {
    const [, kind, chunk] = m.name.split('-');
    if (kind === 'lodfacade') lodBounds.set(chunk, m.geometry.boundingSphere);
  }
  meshes.forEach(m => { m.userData.reach = reach[m.name.split('-')[1]] ?? 3000; });
  return {
    get ticks() { return life.ticks; },
    update(dt, t) {
      life.update(dt, t);
      const camera = window.__game?.camera; if (!camera) return;
      cam.setFromMatrixPosition(camera.matrixWorld);
      for (const mesh of detail.update(cam, window.__game?.player?.s || 0)) meshes.push(mesh);
      for (const m of meshes) {
        const [, kind, chunk] = m.name.split('-');
        const bound = lodBounds.get(chunk);
        const near = detail.ready.has(Number(chunk)) && bound && bound.center.distanceTo(cam) - bound.radius < 280;
        const b = m.geometry.boundingSphere;
        if (kind.startsWith('lod')) m.visible = !near && b.center.distanceTo(cam) - b.radius < 2600;
        else if (kind.startsWith('d') && kind !== 'facade') m.visible = !!near;
        else m.visible = b.center.distanceTo(cam) - b.radius < m.userData.reach;
      }
    },
  };
}
