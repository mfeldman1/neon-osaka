import musicModule from '../music/tokyo.js';
export { buildFrontage } from '../buildings/styles/tokyo.js';

export const theme = {
    id: 'tokyo',
    label: 'TOKYO',
    kanji: '東京',
    subtitle: 'TOKYO AFTER DARK · SHUTO EXPRESSWAY',
    sky: { hor: [0.18, 0.15, 0.13], mid: [0.025, 0.055, 0.13], zen: [0.006, 0.016, 0.05], cloud: [0.15, 0.17, 0.21], stars: [0.42, 0.47, 0.57], moonGlow: [0.70, 0.77, 0.88] },
    fog: { color: 0x202e41, density: 0.00105 },
    light: { hemiSky: 0x9aafc7, hemiGround: 0x171b22, hemiI: 0.58, moonColor: 0xc2d4ec, moonI: 0.88, exposure: 0.94 },
    bloom: { strength: 0.38, radius: 0.17, threshold: 1.25 },
    env: [[0xd7e3ed, [20, 5, 0], 6], [0x9eb7d0, [-20, 6, 5], 6], [0xf2ce89, [0, 25, -10], 4], [0xcba46d, [5, 4, 22], 5], [0x9bb2ca, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
    buildings: {
      palette: [[0.27, 0.33, 0.40], [0.31, 0.35, 0.40], [0.34, 0.34, 0.36], [0.36, 0.34, 0.30]],
      neon: 0.4, style: 'modern',
      heights: { rowMin: 11, rowRange: 8, firstMin: 35, firstMax: 110, firstTallChance: 0.24, firstTallMin: 170, firstTallMax: 350, secondMin: 75, secondMax: 195, secondTallChance: 0.34, secondTallMin: 190, secondTallMax: 350, gridMin: 45, gridMax: 155, gridTallChance: 0.24, gridTallMin: 180, gridTallMax: 350, farScale: 0.9 },
    },
    lamps: { head: [0.83, 0.90, 1], pool: [0.69, 0.78, 0.91] },
    barrier: { left: [0.72, 0.82, 0.94], right: [0.94, 0.84, 0.65], glow: 0.15 },
    signs: { words: ['渋谷', '新宿', '秋葉原', '歌舞伎町一番街', '銀座', '池袋', '六本木', 'ラーメン', '寿司', '焼肉', '居酒屋', 'カラオケ', '牛丼', '薬', 'ゲーム', 'SHIBUYA', 'SHINJUKU', 'AKIHABARA'], style: 'backlit', density: 0.78 },
    ads: { region: 'jp', density: 1, intensity: 1.1, screenIntensity: 1.0, featuredStart: true },
    landmarks: 'tokyo',
    music: 'tokyo',
    plate: 'shinagawa',
    ui: { accent: '#a9c3dc', secondary: '#d4a77b', highlight: '#e9e9de', deep: '#111b2b' },
  };

export { musicModule };
