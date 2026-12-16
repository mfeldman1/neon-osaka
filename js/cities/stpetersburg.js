// ST PETERSBURG — white-night Imperial city. Nevsky Prospekt, Palace Square,
// the Neva, St Isaac's, the canals and the Petrograd side, as one continuous lap.
import musicModule from '../music/stpetersburg.js';
import { buildStreets } from './stpetersburg/streets.js';
import { buildLandmarks as buildSpbLandmarks } from './stpetersburg/landmarks.js';
import { buildTraffic } from './stpetersburg/traffic.js';

export const theme = {
  id: 'stpetersburg',
  label: 'ST PETERSBURG',
  kanji: 'サンクトペテルブルク',
  subtitle: 'WHITE NIGHTS CIRCUIT · САНКТ-ПЕТЕРБУРГ',
  // white nights: the sun barely sets; pale lilac-peach horizon, blue-grey zenith
  sky: { hor: [0.62, 0.45, 0.36], mid: [0.25, 0.27, 0.36], zen: [0.07, 0.10, 0.19], cloud: [0.46, 0.42, 0.45], stars: [0.10, 0.11, 0.13], moonGlow: [0.86, 0.80, 0.72] },
  fog: { color: 0x5b5a66, density: 0.00085 },
  light: { hemiSky: 0xb8bccb, hemiGround: 0x2a2622, hemiI: 0.82, moonColor: 0xf2d9b8, moonI: 0.9, exposure: 0.98 },
  bloom: { strength: 0.18, radius: 0.14, threshold: 1.45 },
  env: [[0xf0c48e, [20, 5, 0], 6], [0xb7c0d6, [-20, 6, 5], 6], [0xf5d6a6, [0, 25, -10], 4], [0xd59d6a, [5, 4, 22], 5], [0x9aa6c0, [-6, 3, -22], 7], [0xffffff, [0, 30, 0], 3]],
  buildings: {
    palette: [[0.80, 0.66, 0.40], [0.56, 0.68, 0.60], [0.78, 0.58, 0.56], [0.60, 0.66, 0.74]],
    neon: 0.02, style: 'imperial', detail: 'high',
    heights: { rowMin: 18, rowRange: 6, firstMin: 16, firstMax: 24, firstTallChance: 0, firstTallMin: 24, firstTallMax: 26, secondMin: 18, secondMax: 26, secondTallChance: 0, secondTallMin: 26, secondTallMax: 28, gridMin: 16, gridMax: 24, gridTallChance: 0, gridTallMin: 24, gridTallMax: 26, farScale: 0.7 },
  },
  lamps: { head: [1, 0.80, 0.56], pool: [0.84, 0.62, 0.40] },
  barrier: { left: [0.80, 0.72, 0.58], right: [0.72, 0.76, 0.84], glow: 0.05 },
  signs: {
    words: ['АПТЕКА', 'КАФЕ', 'БУЛОЧНАЯ', 'ПРОДУКТЫ', 'КНИГИ', 'ЦВЕТЫ', 'РЕСТОРАН', 'ПЫШКИ', 'ЧАСЫ', 'ГАСТРОНОМ', 'ПЕЛЬМЕННАЯ', 'ОБУВЬ', 'МОРОЖЕНОЕ', 'ШАВЕРМА', 'БАР', 'ТЕАТР', 'ГОСТИНЫЙ ДВОР', 'ПАССАЖ', 'ЕЛИСЕЕВСКИЙ', 'СТОЛОВАЯ', 'КОФЕЙНЯ', 'БЛИНЫ', 'ОПТИКА', 'СУВЕНИРЫ', 'ПАРИКМАХЕРСКАЯ', 'ТАБАК', 'РЮМОЧНАЯ', 'ЧЕБУРЕЧНАЯ', 'ГАЛЕРЕЯ', 'ВИНО', 'ХЛЕБ', 'НЕВСКИЙ'],
    style: 'backlit', density: 0.6,
  },
  // density > 0 builds the ad atlas; the city module places every board itself
  ads: { region: 'ru', density: 0.0001, intensity: 0.9, featuredStart: false },
  landmarks: 'stpetersburg',
  music: 'stpetersburg',
  plate: 'ru',
  ui: { accent: '#c9a45c', secondary: '#9fb7ad', highlight: '#e9d3a1', deep: '#1f2a33' },
};

export const ads = [
  { brand: 'Балтика', product: 'Балтика №7', line: 'Пиво из Санкт-Петербурга', url: 'baltika.ru', kind: 'beer', bg: '#12305a', accent: '#d9b25a', ink: '#f6efe0' },
  { brand: 'Аэрофлот', product: 'Пулково — весь мир', line: 'Летайте Аэрофлотом', url: 'aeroflot.ru', kind: 'package', bg: '#1d3f7a', accent: '#e8553f', ink: '#f7f3ea' },
  { brand: 'Яндекс', product: 'Яндекс Go', line: 'Такси, еда и доставка', url: 'go.yandex', kind: 'phone', bg: '#f4d93c', accent: '#1d1d1d', ink: '#1b1b1b' },
  { brand: 'СберБанк', product: 'СберПрайм', line: 'Всё для жизни — в одном', url: 'sberbank.ru', kind: 'finance', bg: '#1a7c46', accent: '#c8f06e', ink: '#f4fbf2' },
  { brand: 'ЛУКОЙЛ', product: 'ЭКТО 100', line: 'Топливо для вашей дороги', url: 'lukoil.ru', kind: 'car', bg: '#c22a2a', accent: '#f2e9dc', ink: '#ffffff' },
  { brand: 'Газпромнефть', product: 'G-Drive 100', line: 'Энергия движения', url: 'gpnbonus.ru', kind: 'car', bg: '#0f4f8a', accent: '#53b7e8', ink: '#f2f7fb' },
  { brand: 'Алёнка', product: 'Молочный шоколад', line: 'Вкус детства', url: 'alenka.ru', kind: 'snack', bg: '#f0e6d4', accent: '#c8312e', ink: '#3a2a22' },
  { brand: 'Копейка', product: 'Универсам', line: 'Каждый день дешевле', url: 'kopeyka.ru', kind: 'package', bg: '#e2362c', accent: '#ffe36b', ink: '#ffffff' },
  { brand: 'Дом Книги', product: 'Невский пр., 28', line: 'Главный книжный города', url: 'spbdk.ru', kind: 'package', bg: '#2d4a3b', accent: '#d8b366', ink: '#f6efdf' },
  { brand: 'ЗЕНИТ', product: 'Газпром Арена', line: 'Вместе — к победе!', url: 'fc-zenit.ru', kind: 'shirt', bg: '#0e6fb3', accent: '#7fd4f4', ink: '#ffffff' },
  { brand: 'Русский Стандарт', product: 'Водка премиум', line: 'Основано в Петербурге', url: 'russianstandard.com', kind: 'bottle', bg: '#1a1d2a', accent: '#c9a559', ink: '#f3ead7' },
  { brand: 'Мегафон', product: '5G в Петербурге', line: 'Будущее зависит от тебя', url: 'megafon.ru', kind: 'phone', bg: '#2f9a52', accent: '#7b3ea0', ink: '#ffffff' },
  { brand: 'Пышечная', product: 'с 1958 года', line: 'Пышки с сахарной пудрой', url: 'Большая Конюшенная', kind: 'coffee', bg: '#f1e3c4', accent: '#a0462d', ink: '#3a2a20' },
  { brand: 'ВкусВилл', product: 'Свежие продукты', line: 'Продукты для здорового питания', url: 'vkusvill.ru', kind: 'package', bg: '#e6efe0', accent: '#2f8f4e', ink: '#24352a' },
  { brand: 'Петмол', product: 'Молоко', line: 'Петербургское молоко', url: 'petmol.ru', kind: 'bottle', bg: '#e5eef6', accent: '#2563a6', ink: '#1d3550' },
  { brand: 'Метро СПб', product: 'Подземка', line: 'Самое глубокое метро', url: 'metro.spb.ru', kind: 'package', bg: '#c3382f', accent: '#f6ead8', ink: '#ffffff' },
];

export { musicModule };

let streetState = null;

export function buildBuildings(api) {
  streetState = buildStreets(api);
}

export function buildLandmarks(api) {
  buildSpbLandmarks(api, streetState);
}

export function buildExtras(api) {
  return buildTraffic(api, streetState);
}
