import musicModule from '../music/kyoto.js';
export { buildBuildings } from '../buildings/styles/kyoto.js';

export const theme = {
    id: 'kyoto',
    label: 'KYOTO',
    kanji: '京都',
    subtitle: 'ANCIENT STREETS · KYOTO',
    sky: { hor: [0.22, 0.19, 0.14], mid: [0.055, 0.085, 0.16], zen: [0.012, 0.025, 0.07], cloud: [0.17, 0.20, 0.25], stars: [0.68, 0.72, 0.83], moonGlow: [0.76, 0.81, 0.88] },
    fog: { color: 0x263348, density: 0.00065 },
    light: { hemiSky: 0x9caec8, hemiGround: 0x29241f, hemiI: 0.68, moonColor: 0xc7d4ed, moonI: 0.72, exposure: 0.96 },
    bloom: { strength: 0.17, radius: 0.12, threshold: 1.45 },
    env: [[0xd9a360, [20, 5, 0], 6], [0xb4bdc7, [-20, 6, 5], 6], [0xe8c58a, [0, 25, -10], 4], [0xd49d5c, [5, 4, 22], 5], [0x8b9caf, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
    buildings: {
      palette: [[0.36, 0.31, 0.26], [0.42, 0.35, 0.27], [0.32, 0.32, 0.30], [0.38, 0.34, 0.29]],
      neon: 0, style: 'machiya',
      architecture: { spacing: [24, 32], width: [8, 12], depth: [9, 14], floors: [2, 2], floorHeight: 3.15, backgroundCount: 18, backgroundHeight: [8, 13] },
      heights: { rowMin: 25, rowRange: 8, firstMin: 8, firstMax: 24, firstTallChance: 0.015, firstTallMin: 28, firstTallMax: 55, secondMin: 10, secondMax: 30, secondTallChance: 0.02, secondTallMin: 32, secondTallMax: 62, gridMin: 12, gridMax: 34, gridTallChance: 0.015, gridTallMin: 34, gridTallMax: 65, farScale: 0.55 },
    },
    lamps: { head: [1, 0.72, 0.42], pool: [0.82, 0.55, 0.30] },
    barrier: { left: [0.82, 0.59, 0.35], right: [0.82, 0.59, 0.35], glow: 0.02 },
    signs: { words: ['京都', '祇園', '先斗町', '抹茶', '和菓子', '湯豆腐', '茶屋', '錦市場', '八坂', '宿', '呉服', '京料理', '寺町', '京の宿', '甘味処', '清水'], style: 'wood', density: 0.2 },
    ads: { region: 'jp', density: 0.12, intensity: 0.32, featuredStart: false, cells: { wide: [14], strip: [8, 12, 14], tall: [13, 14, 10] } },
    landmarks: 'kyoto',
    landmarkConfig: { toriiStart: 420, toriiEnd: 540, toriiStep: 8, pagoda: 690, pagodaSide: 1, pagodaOffset: 24, tower: 1120, towerSide: -1, towerOffset: 360, sanmon: 930, sanmonSide: -1, sanmonOffset: 10 },
    music: 'kyoto',
    plate: 'kyoto',
    ui: { accent: '#c69b68', secondary: '#aab6c3', highlight: '#e6d1a8', deep: '#17202b' },
  };

export { musicModule };
