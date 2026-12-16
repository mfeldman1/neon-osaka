import musicModule from '../music/boston.js';
import { createContext, buildStreets, buildFar, finalize } from './boston/streets.js';
import { buildBostonLandmarks, initLandmarkAtlas } from './boston/landmarks.js';
import { buildRiver } from './boston/river.js';

export const theme = {
    id: 'boston',
    label: 'BOSTON',
    kanji: 'ボストン',
    subtitle: 'COMMONWEALTH NIGHT RUN · BOSTON',
    sky: { hor: [0.17, 0.12, 0.095], mid: [0.045, 0.075, 0.14], zen: [0.01, 0.022, 0.06], cloud: [0.18, 0.20, 0.24], stars: [0.62, 0.68, 0.78], moonGlow: [0.76, 0.82, 0.90] },
    fog: { color: 0x263448, density: 0.0008 },
    light: { hemiSky: 0x9baec6, hemiGround: 0x211c19, hemiI: 0.6, moonColor: 0xc6d3e4, moonI: 0.78, exposure: 0.92 },
    bloom: { strength: 0.2, radius: 0.14, threshold: 1.4 },
    env: [[0xe0a15d, [20, 5, 0], 6], [0xb5c3d2, [-20, 6, 5], 6], [0xe8bd78, [0, 25, -10], 4], [0xd18e50, [5, 4, 22], 5], [0x8ca2b9, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
    buildings: {
      palette: [[0.34, 0.31, 0.29], [0.39, 0.34, 0.29], [0.30, 0.33, 0.37], [0.41, 0.36, 0.31]],
      neon: 0.0, style: 'brick',
      architecture: { spacing: [34, 42], width: [10, 16], depth: [12, 18], floors: [3, 5], floorHeight: 3.25, backgroundCount: 8, backgroundHeight: [180, 260] },
      heights: { rowMin: 36, rowRange: 8, firstMin: 15, firstMax: 27, firstTallChance: 0.03, firstTallMin: 28, firstTallMax: 36, secondMin: 18, secondMax: 32, secondTallChance: 0.05, secondTallMin: 34, secondTallMax: 44, gridMin: 15, gridMax: 34, gridTallChance: 0.02, gridTallMin: 38, gridTallMax: 52, farScale: 0.68 },
    },
    lamps: { head: [1, 0.74, 0.48], pool: [0.83, 0.57, 0.35] },
    barrier: { left: [0.42, 0.41, 0.4], right: [0.42, 0.41, 0.4], glow: 0.0 },
    signs: { words: ['SOUTH STATION', 'FANEUIL HALL', 'NEWBURY ST', 'BEACON HILL', 'PIZZERIA', 'OYSTER BAR', 'PUB', 'TAVERN', 'CHOWDER', 'BAKERY', 'COFFEE', 'MARKET', 'NORTH END', 'SEAFOOD', 'BOOKS', 'BOSTON'], style: 'backlit', density: 0.38 },
    ads: { region: 'us', density: 0.0001, intensity: 1.0, featuredStart: false },
    landmarks: 'boston',
    landmarkConfig: { fenwayCenter: 590, fenwayLength: 90, fenwaySide: 1, citgo: 660, citgoSide: 1, citgoOffset: 33, zakim: 1200 },
    music: 'boston',
    plate: 'ma',
    ui: { accent: '#d09a68', secondary: '#a6b7cc', highlight: '#e5c893', deep: '#192131' },
  };

export { musicModule };

export const ads = [
  { brand: "Dunkin'", product: 'ICED COFFEE', line: 'America runs on Dunkin\'.', url: 'dunkin.com', kind: 'coffee', bg: '#f5e9dc', accent: '#e66f35', ink: '#d6127e' },
  { brand: 'SAMUEL ADAMS', product: 'BOSTON LAGER', line: 'Take pride in your beer.', url: 'samueladams.com', kind: 'beer', bg: '#1d2f4a', accent: '#c9a24a', ink: '#f5efe2' },
  { brand: 'NEW BALANCE', product: 'MADE IN USA 990', line: 'Fearlessly independent since 1906.', url: 'newbalance.com', kind: 'shoe', bg: '#e9e9e6', accent: '#c8102e', ink: '#1d1d1f' },
  { brand: 'GILLETTE', product: 'PROGLIDE', line: 'The best a man can get.', url: 'gillette.com', kind: 'razor', bg: '#163d6b', accent: '#59a6d4', ink: '#f4f7fb' },
  { brand: 'FIDELITY', product: 'INVESTMENTS', line: 'Boston-born since 1946.', url: 'fidelity.com', kind: 'finance', bg: '#ececE3', accent: '#3d8b37', ink: '#222' },
  { brand: 'CONVERSE', product: 'CHUCK 70', line: 'Since 1908. Malden, Mass.', url: 'converse.com', kind: 'shoe', bg: '#f0e7da', accent: '#c13b2f', ink: '#262626' },
  { brand: 'HARPOON', product: 'IPA', line: 'Brewed on the Boston waterfront.', url: 'harpoonbrewery.com', kind: 'beer', bg: '#0f3c5c', accent: '#e0e6ea', ink: '#f6f6f2' },
  { brand: 'LEGAL SEA FOODS', product: 'CLAM CHOWDER', line: 'If it isn\'t fresh, it isn\'t Legal.', url: 'legalseafoods.com', kind: 'package', bg: '#13284a', accent: '#d4b26a', ink: '#f2eee6' },
  { brand: 'The Boston Globe', product: 'BOSTONGLOBE.COM', line: 'Stay informed. Every day.', url: 'bostonglobe.com', kind: 'package', bg: '#f3f0e8', accent: '#1d4fa0', ink: '#141414' },
  { brand: 'RED SOX', product: 'FENWAY PARK', line: 'America\'s Most Beloved Ballpark.', url: 'redsox.com', kind: 'shirt', bg: '#0c2340', accent: '#bd3039', ink: '#ffffff' },
  { brand: 'HOOD', product: 'NEW ENGLAND MILK', line: 'Since 1846.', url: 'hood.com', kind: 'bottle', bg: '#f4f4f0', accent: '#d2232a', ink: '#1b3d8f' },
  { brand: 'POLAR', product: 'SELTZER', line: 'Worcester, Mass. since 1882.', url: 'polarbev.com', kind: 'bottle', bg: '#e8f0f6', accent: '#c8102e', ink: '#0d3a6e' },
  { brand: 'BOSE', product: 'QUIETCOMFORT', line: 'Framingham engineered.', url: 'bose.com', kind: 'headphones', bg: '#1b1b1d', accent: '#d9d9d9', ink: '#ffffff' },
  { brand: 'OCEAN SPRAY', product: 'CRANBERRY', line: 'Straight from the bog.', url: 'oceanspray.com', kind: 'bottle', bg: '#7e1022', accent: '#f2d2d6', ink: '#ffffff' },
  { brand: 'CAPE COD', product: 'POTATO CHIPS', line: 'Kettle cooked in Hyannis.', url: 'capecodchips.com', kind: 'snack', bg: '#f1e6cf', accent: '#b0322b', ink: '#1b3f7a' },
  { brand: 'REEBOK', product: 'CLASSIC', line: 'Boston-based. Born to move.', url: 'reebok.com', kind: 'shoe', bg: '#1f2b45', accent: '#e23a3a', ink: '#f6f6f6' },
];

let CTX = null;
export function buildBuildings(api) {
  CTX = createContext(api);
  buildStreets(CTX);
}
export function buildLandmarks(api) {
  const ctx = CTX || (CTX = createContext(api));
  initLandmarkAtlas(ctx);
  buildRiver(ctx);
  buildBostonLandmarks(ctx);
  finalize(ctx);
  lowerCoreGround(api);
}

function lowerCoreGround(api) {
  let minY = 0;
  for (let s = 0; s < api.track.length; s += 5) minY = Math.min(minY, api.track.sample(s, 0).y);
  for (const o of api.scene.children) {
    const p = o.isMesh && o.geometry?.parameters;
    if (p && p.width >= 9000) o.position.y = Math.min(o.position.y, minY - 0.4);
  }
}
export function buildExtras(api) {
  const ctx = CTX; let ticks = 0;
  return {
    get ticks() { return ticks; },
    update(dt, t) { ticks++; if (ctx) for (const u of ctx.updaters) u(dt, t); },
  };
}
