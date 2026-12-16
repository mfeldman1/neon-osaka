// PARIS — Haussmann boulevards at night. Fully procedural plug-in city.
import musicModule from '../music/paris.js';
import { buildParisBuildings } from './paris/buildings.js';
import { buildParisLandmarks } from './paris/landmarks.js';
import { buildParisStreet } from './paris/street.js';

export const theme = {
  id: 'paris',
  label: 'PARIS',
  kanji: 'パリ',
  subtitle: 'BOULEVARD HAUSSMANN NIGHT RUN · PARIS',
  sky: { hor: [0.20, 0.14, 0.11], mid: [0.06, 0.07, 0.12], zen: [0.012, 0.018, 0.05], cloud: [0.20, 0.19, 0.21], stars: [0.55, 0.58, 0.66], moonGlow: [0.80, 0.80, 0.86] },
  fog: { color: 0x2a2c38, density: 0.00065 },
  light: { hemiSky: 0xa9a6b8, hemiGround: 0x2a2018, hemiI: 0.62, moonColor: 0xcfd6e6, moonI: 0.7, exposure: 0.95 },
  bloom: { strength: 0.24, radius: 0.18, threshold: 1.25 },
  env: [[0xe8a860, [20, 5, 0], 6], [0xc2c4cf, [-20, 6, 5], 6], [0xf0c27a, [0, 25, -10], 4], [0xd99550, [5, 4, 22], 5], [0x8f98b0, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
  buildings: {
    palette: [[0.80, 0.74, 0.62], [0.76, 0.70, 0.60], [0.82, 0.77, 0.66], [0.72, 0.68, 0.60]],
    neon: 0.02, style: 'haussmann',
    architecture: { spacing: [30, 40], width: [13, 26], depth: [17, 17], floors: [6, 6], floorHeight: 3.2, backgroundCount: 0, backgroundHeight: [0, 0] },
  },
  lamps: { head: [1, 0.78, 0.52], pool: [0.86, 0.62, 0.38] },
  barrier: { left: [0.86, 0.70, 0.48], right: [0.78, 0.80, 0.88], glow: 0.06 },
  signs: { words: ['CAFÉ', 'BRASSERIE', 'BOULANGERIE', 'PHARMACIE', 'TABAC', 'HÔTEL', 'BISTROT', 'LIBRAIRIE', 'FROMAGERIE', 'PÂTISSERIE', 'CRÊPERIE', 'MÉTRO', 'CINÉMA', 'OPÉRA', 'FLEURISTE', 'PARIS'], style: 'backlit', density: 0.0 },
  ads: { region: 'paris', density: 0.42, intensity: 0.95, featuredStart: true, autoWide: [0, 1, 2, 3] },
  landmarks: 'paris',
  landmarkConfig: {},
  music: 'paris',
  plate: 'paris',
  ui: { accent: '#d8b073', secondary: '#9fb0c8', highlight: '#f0d9a0', deep: '#1a1d2a' },
};

export { musicModule };

export const ads = [
  { brand: 'PEUGEOT', product: 'NOUVELLE 208', line: 'Motion & Emotion', url: 'peugeot.fr', kind: 'car', bg: '#0d1b2a', accent: '#c9d6e3', ink: '#ffffff' },
  { brand: 'RENAULT', product: 'R5 E-TECH ÉLECTRIQUE', line: 'La voiture à vivre', url: 'renault.fr', kind: 'car', bg: '#f6d21a', accent: '#111111', ink: '#111111' },
  { brand: 'MICHELIN', product: 'PILOT SPORT 5', line: 'La bonne route', url: 'michelin.fr', kind: 'tire', bg: '#27509b', accent: '#fce500', ink: '#ffffff' },
  { brand: "L'ORÉAL PARIS", product: 'REVITALIFT', line: 'Parce que vous le valez bien', url: 'loreal-paris.fr', kind: 'cosmetic', bg: '#1a1a1a', accent: '#c8a45c', ink: '#f6efe2' },
  { brand: 'EVIAN', product: 'EAU MINÉRALE NATURELLE', line: 'Live young', url: 'evian.com', kind: 'bottle', bg: '#e9f2fa', accent: '#e4007f', ink: '#0b3a78' },
  { brand: 'ORANGINA', product: 'PULPE NATURELLE', line: 'Secouez-moi !', url: 'orangina.fr', kind: 'bottle', bg: '#0f4fa8', accent: '#ff8a00', ink: '#ffffff' },
  { brand: 'GALERIES LAFAYETTE', product: 'HAUSSMANN', line: 'Le grand magasin de Paris', url: 'galerieslafayette.com', kind: 'shirt', bg: '#111111', accent: '#e20613', ink: '#ffffff' },
  { brand: 'PERRIER', product: 'EAU GAZEUSE', line: "C'est fou !", url: 'perrier.com', kind: 'bottle', bg: '#0c6b3a', accent: '#f4d03f', ink: '#ffffff' },
  { brand: 'CITROËN', product: 'C4 X', line: 'Inspired by you', url: 'citroen.fr', kind: 'car', bg: '#6b0f1a', accent: '#ffffff', ink: '#ffffff' },
  { brand: 'TOTALENERGIES', product: 'EXCELLIUM', line: "L'énergie en mouvement", url: 'totalenergies.fr', kind: 'fuel', bg: '#ffffff', accent: '#ed0000', ink: '#00346b' },
  { brand: 'LACOSTE', product: 'POLO L.12.12', line: 'Life is a beautiful sport', url: 'lacoste.com', kind: 'shirt', bg: '#0b4f2c', accent: '#ffffff', ink: '#ffffff' },
  { brand: 'KRONENBOURG 1664', product: 'BLANC', line: 'Savourez avec modération', url: 'kronenbourg.fr', kind: 'beer', bg: '#0f2a5a', accent: '#d8b35c', ink: '#ffffff' },
  { brand: 'LU', product: 'PETIT BEURRE', line: 'Depuis 1886', url: 'lu.fr', kind: 'snack', bg: '#f3c64b', accent: '#1d3f8f', ink: '#1d3f8f' },
  { brand: 'DECATHLON', product: 'KIPRUN', line: 'Le sport pour tous', url: 'decathlon.fr', kind: 'shoe', bg: '#0082c3', accent: '#ffffff', ink: '#ffffff' },
  { brand: 'BIC', product: 'FLEX 5', line: 'Fabriqué en France', url: 'bic.com', kind: 'razor', bg: '#f39200', accent: '#0d2c6c', ink: '#0d2c6c' },
  { brand: 'CARTE NOIRE', product: 'ESPRESSO', line: 'Un café nommé désir', url: 'cartenoire.fr', kind: 'coffee', bg: '#14100e', accent: '#c4192e', ink: '#f1e6d2' },
];

export function buildBuildings(api) { buildParisBuildings(api); }
export function buildLandmarks(api) { buildParisLandmarks(api); }
export function buildExtras(api) { return buildParisStreet(api); }
