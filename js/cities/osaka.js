import musicModule from '../music/osaka.js';

export const theme = {
    id: 'osaka',
    label: 'OSAKA',
    kanji: '大阪',
    subtitle: 'NANIWA NIGHT CIRCUIT · OSAKA',
    sky: { hor: [0.34, 0.16, 0.065], mid: [0.035, 0.075, 0.13], zen: [0.008, 0.018, 0.045], cloud: [0.18, 0.19, 0.19], stars: [0.48, 0.52, 0.56], moonGlow: [0.72, 0.75, 0.78] },
    fog: { color: 0x26323b, density: 0.00115 },
    light: { hemiSky: 0x8b9cae, hemiGround: 0x17191a, hemiI: 0.56, moonColor: 0xc1cbd4, moonI: 0.78, exposure: 0.92 },
    bloom: { strength: 0.3, radius: 0.16, threshold: 1.35 },
    env: [[0xe0a45c, [20, 5, 0], 6], [0xc4d1d9, [-20, 6, 5], 6], [0xe8c588, [0, 25, -10], 4], [0xb98050, [5, 4, 22], 5], [0x8297a4, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
    buildings: {
      detail: 'high',
      palette: [[0.30, 0.34, 0.38], [0.38, 0.32, 0.26], [0.29, 0.34, 0.35], [0.40, 0.36, 0.29]],
      neon: 0.25, style: 'modern',
      heights: { rowMin: 14, rowRange: 10, firstMin: 22, firstMax: 85, firstTallChance: 0.05, firstTallMin: 115, firstTallMax: 170, secondMin: 42, secondMax: 110, secondTallChance: 0.09, secondTallMin: 120, secondTallMax: 220, gridMin: 24, gridMax: 88, gridTallChance: 0.04, gridTallMin: 125, gridTallMax: 240, farScale: 0.7 },
      district: { start: 0, end: 520, side: 1, canalNear: 23, canalFar: 43, buildingOffset: 58, spacing: [40, 55] },
    },
    lamps: { head: [1, 0.82, 0.64], pool: [0.82, 0.61, 0.42] },
    barrier: { left: [0.92, 0.72, 0.43], right: [0.74, 0.82, 0.88], glow: 0.15 },
    signs: { words: ['道頓堀', 'なんば', '新世界', 'たこ焼き', '串カツ', 'お好み焼き', '居酒屋', 'カラオケ', '寿司', '大阪', '梅田', '心斎橋', 'ラーメン', '通天閣', 'くいだおれ', 'KUSHIKATSU'], style: 'backlit', density: 0.9 },
    ads: { region: 'jp', density: 0.88, intensity: 1.1, featuredStart: true },
    landmarks: 'osaka',
    music: 'osaka',
    plate: 'naniwa',
    ui: { accent: '#cb8c54', secondary: '#aab6bc', highlight: '#e4bf79', deep: '#17202a' },
};

export { musicModule };
