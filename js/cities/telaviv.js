import musicModule from '../music/telaviv.js';
export { musicModule };
export { buildBuildings } from './telaviv/bauhaus.js';
export { buildLandmarks } from './telaviv/landmarks.js';

export const theme = {
  id: 'telaviv', label: 'TEL AVIV', kanji: 'テルアビブ',
  subtitle: 'WHITE CITY NIGHT RUN · TEL AVIV',
  sky: { hor: [0.22, 0.135, 0.14], mid: [0.045, 0.065, 0.115], zen: [0.009, 0.021, 0.058], cloud: [0.16, 0.15, 0.18], stars: [0.65, 0.71, 0.8], moonGlow: [0.85, 0.85, 0.8] },
  fog: { color: 0x333b4a, density: 0.00038 },
  light: { hemiSky: 0xc3ced9, hemiGround: 0x54412d, hemiI: 1.15, moonColor: 0xe8e4d6, moonI: 1.1, exposure: 1.02 },
  bloom: { strength: 0.13, radius: 0.12, threshold: 1.5 },
  env: [[0xe7bc86, [20, 5, 0], 5], [0xc6d7df, [-20, 6, 5], 5], [0xf2d2a1, [0, 25, -10], 4], [0xc9ad87, [5, 4, 22], 4], [0x709eaa, [-6, 3, -22], 4], [0xffffff, [0, 30, 0], 3]],
  buildings: { palette: [[0.9, 0.87, 0.78], [0.95, 0.93, 0.86], [0.8, 0.74, 0.59]], neon: 0, style: 'bauhaus' },
  lamps: { head: [1, 0.84, 0.62], pool: [0.95, 0.73, 0.45] },
  barrier: { left: [0.8, 0.75, 0.6], right: [0.57, 0.72, 0.7], glow: 0.035 },
  signs: { words: ['FALAFEL', 'SHAWARMA', 'HUMMUS', 'KIOSK', 'CAFE', 'BAR', 'SABICH', 'JUICE', 'BOOKS', 'PHARMACY', 'BAKERY', 'ROTHSCHILD', 'DIZENGOFF', 'ALLENBY', 'SHUK', 'GELATO'], style: 'backlit', density: 0.28 },
  ads: { region: 'telaviv', density: 0 },
  landmarks: 'telaviv', landmarkConfig: {}, music: 'telaviv', plate: 'il',
  ui: { accent: '#d8c59e', secondary: '#76a5a5', highlight: '#eee5cf', deep: '#162b37' },
};
