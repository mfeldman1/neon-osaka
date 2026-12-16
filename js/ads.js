import * as THREE from 'three';
import { JP_FONT, HUD_FONT } from './util.js';

export const AD_WIDE = 16, AD_STRIP = 16, AD_TALL = 16;

const ADS = [
  { brand: 'YOKOHAMA', product: 'ADVAN SPORT', line: 'グリップは裏切らない', url: 'y-yokohama.com / ADVAN', kind: 'tire', bg: '#321d20', accent: '#e33537', ink: '#fff4eb' },
  { brand: 'BRIDGESTONE', product: 'POTENZA', line: '走りに、確かな手応え。', url: 'bridgestone.co.jp / POTENZA', kind: 'tire', bg: '#202326', accent: '#d7443b', ink: '#fff8ef' },
  { brand: 'DUNLOP', product: 'DIREZZA', line: '次のコーナーが待ち遠しい。', url: 'dunlop.co.jp / DIREZZA', kind: 'tire', bg: '#272b23', accent: '#d7c650', ink: '#fff9e9' },
  { brand: 'TOYO TIRES', product: 'PROXES', line: '路面をつかむ、その一瞬。', url: 'toyotires.jp / PROXES', kind: 'tire', bg: '#202832', accent: '#4d8ec5', ink: '#f5f8fb' },
  { brand: 'SONY', product: 'WH-1000X', line: '静けさまで、連れていく。', url: 'sony.jp / audio', kind: 'headphones', bg: '#292a2d', accent: '#dedbd5', ink: '#f9f7f2' },
  { brand: 'NINTENDO', product: 'NINTENDO SWITCH', line: 'いつでも、どこでも。', url: 'nintendo.co.jp', kind: 'controller', bg: '#6b282b', accent: '#f06a63', ink: '#fff8ef' },
  { brand: 'Panasonic', product: 'LUMIX', line: '一瞬を、作品に。', url: 'panasonic.jp / lumix', kind: 'camera', bg: '#252b2e', accent: '#8db5a5', ink: '#f7f4ec' },
  { brand: 'ASAHI SUPER DRY', product: '辛口、冴える。', line: 'キレのある一杯を。', url: 'asahibeer.co.jp', kind: 'beer', bg: '#293039', accent: '#d5b665', ink: '#fffaf0' },
  { brand: 'KIRIN', product: '一番搾り', line: '麦のうまみを、まっすぐに。', url: 'kirin.co.jp / ichiban', kind: 'beer', bg: '#6b4b22', accent: '#e2bd63', ink: '#fff8df' },
  { brand: 'SUNTORY', product: 'BOSS COFFEE', line: 'この一杯が、相棒だ。', url: 'suntory.co.jp / boss', kind: 'coffee', bg: '#293138', accent: '#c89142', ink: '#f9f5e9' },
  { brand: 'POCARI SWEAT', product: 'ION WATER', line: 'からだに、すっと。', url: 'pocarisweat.jp', kind: 'bottle', bg: '#174e87', accent: '#73c4e6', ink: '#f4fbff' },
  { brand: 'NISSIN', product: 'CUP NOODLE', line: '世界のカップヌードル。', url: 'nissin.com / cupnoodle', kind: 'noodle', bg: '#a9382b', accent: '#efbd54', ink: '#fff6df' },
  { brand: 'GLICO', product: 'POCKY', line: 'おいしさを、シェアしよう。', url: 'glico.com / pocky', kind: 'snack', bg: '#9d292c', accent: '#f2c46c', ink: '#fff8e9' },
  { brand: 'UNIQLO', product: 'LifeWear', line: '服を変え、常識を変え、世界を変える。', url: 'uniqlo.com / LifeWear', kind: 'shirt', bg: '#a92d32', accent: '#f0e9dd', ink: '#fffaf3' },
  { brand: 'Canon', product: 'EOS R', line: 'その一瞬に、心を込めて。', url: 'canon.jp / eos', kind: 'camera', bg: '#f1e9dc', accent: '#bd3838', ink: '#262a2b' },
  { brand: 'SEIKO', product: 'PRESAGE', line: '時を超えて、受け継ぐ美。', url: 'seiko.co.jp / presage', kind: 'watch', bg: '#203a39', accent: '#c6a765', ink: '#f8f3e8' },

  { brand: 'SHISEIDO', product: 'ULTIMUNE', line: '美しさを、めぐらせる。', url: 'shiseido.co.jp', kind: 'cosmetic', bg: '#732f3b', accent: '#d4a47f', ink: '#fff5ed' },
  { brand: 'YAMAHA', product: 'MT-09', line: '街を、自由に駆け抜ける。', url: 'yamaha-motor.co.jp', kind: 'motorcycle', bg: '#292d32', accent: '#d34a46', ink: '#f8f7f2' },
  { brand: 'HONDA', product: 'CIVIC TYPE R', line: '走りに、心まで熱くなる。', url: 'honda.co.jp / civic', kind: 'car', bg: '#283037', accent: '#d2443b', ink: '#f8f4ec' },
  { brand: 'TOYOTA', product: 'GR YARIS', line: '道を選ばない、意志がある。', url: 'toyota.jp / gazoo_racing', kind: 'car', bg: '#30353a', accent: '#e3e0d6', ink: '#fffaf2' },
  { brand: 'NISSAN', product: 'NISSAN Z', line: '鼓動が、高鳴る。', url: 'nissan.co.jp / Z', kind: 'car', bg: '#233b4b', accent: '#69a5c8', ink: '#f4f7f7' },
  { brand: 'MAZDA', product: 'ROADSTER', line: '人馬一体の歓びを。', url: 'mazda.co.jp / roadster', kind: 'car', bg: '#4c302e', accent: '#c78664', ink: '#fbf4e9' },
  { brand: 'SUBARU', product: 'LEVORG', line: '走りに、安心という翼を。', url: 'subaru.jp / levorg', kind: 'car', bg: '#26384c', accent: '#7dadd0', ink: '#f5f7fa' },
  { brand: 'CASIO G-SHOCK', product: 'TOUGHNESS', line: '限界を、タフに越えていけ。', url: 'g-shock.jp', kind: 'watch', bg: '#25282b', accent: '#d6a347', ink: '#fff7e8' },
  { brand: 'MUJI', product: '無印良品', line: '感じ良い暮らしと社会。', url: 'muji.com / jp', kind: 'package', bg: '#e7e2d7', accent: '#9c3e34', ink: '#343432' },
  { brand: 'LAWSON', product: 'MACHI café', line: 'いつもの街に、ほっとひと息。', url: 'lawson.co.jp', kind: 'coffee', bg: '#dce8e8', accent: '#39838a', ink: '#263b40' },
  { brand: '7-ELEVEN', product: 'SEVEN CAFÉ', line: '挽きたての香り、毎日に。', url: 'sej.co.jp / seven-cafe', kind: 'coffee', bg: '#f1e9d7', accent: '#d54838', ink: '#26302d' },
  { brand: 'FamilyMart', product: 'ファミチキ', line: 'あなたと、コンビに。', url: 'family.co.jp', kind: 'snack', bg: '#e4eee3', accent: '#39865c', ink: '#25372c' },
  { brand: 'KEWPIE', product: 'マヨネーズ', line: '野菜をもっと、おいしく。', url: 'kewpie.co.jp', kind: 'bottle', bg: '#f4eadb', accent: '#b9433a', ink: '#41332e' },
  { brand: '明治 MEIJI', product: 'ミルクチョコレート', line: 'ひとくちに、やさしさを。', url: 'meiji.co.jp', kind: 'snack', bg: '#522c31', accent: '#d6ad70', ink: '#fff4e2' },
  { brand: 'Yakult', product: 'Yakult 1000', line: 'いい毎日は、いい眠りから。', url: 'yakult.co.jp', kind: 'bottle', bg: '#f1e7db', accent: '#d94849', ink: '#353232' },
  { brand: 'ENEOS', product: 'ENEOS X PRIME', line: '走りを支える、確かな品質。', url: 'eneos.co.jp', kind: 'fuel', bg: '#292d33', accent: '#e07535', ink: '#fff6e8' },

  { brand: 'DAIKIN', product: 'うるさらX', line: '空気で答えを出す会社。', url: 'daikin.co.jp', kind: 'aircon', bg: '#174d78', accent: '#70b7d5', ink: '#f2fbff' },
  { brand: 'YOKOHAMA', product: 'ADVAN dB', line: '静けさと、確かなグリップ。', url: 'y-yokohama.com / ADVAN', kind: 'tire', bg: '#332123', accent: '#d94a3e', ink: '#fff5e9' },
  { brand: 'BRIDGESTONE', product: 'REGNO', line: '移動の時間を、上質に。', url: 'bridgestone.co.jp / REGNO', kind: 'tire', bg: '#292a29', accent: '#c9aa6b', ink: '#faf6ed' },
  { brand: 'TOYO TIRES', product: 'OPEN COUNTRY', line: 'まだ見ぬ景色へ。', url: 'toyotires.jp / OPEN COUNTRY', kind: 'tire', bg: '#34402d', accent: '#b6bd74', ink: '#f7f7e8' },
  { brand: 'DUNLOP', product: 'SPORT MAXX', line: '走り出せば、景色が変わる。', url: 'dunlop.co.jp / SPORT MAXX', kind: 'tire', bg: '#352c21', accent: '#d8b343', ink: '#fff8e9' },
  { brand: 'YAMAHA', product: 'TRACER 9 GT', line: '旅の続きは、走りながら。', url: 'yamaha-motor.co.jp', kind: 'motorcycle', bg: '#273541', accent: '#d44943', ink: '#f7f7f2' },
  { brand: 'HONDA', product: 'CIVIC', line: '日常に、走る歓びを。', url: 'honda.co.jp / civic', kind: 'car', bg: '#293033', accent: '#e3e0d7', ink: '#fffaf1' },
  { brand: 'TOYOTA', product: 'PRIUS', line: 'あしたの景色を、つくろう。', url: 'toyota.jp / prius', kind: 'car', bg: '#344044', accent: '#84b6ba', ink: '#f5f8f6' },
  { brand: 'NISSAN', product: 'ARIYA', line: '静かに、未来へ走り出す。', url: 'nissan.co.jp / ariya', kind: 'car', bg: '#293643', accent: '#90a9bb', ink: '#f6f7f8' },
  { brand: 'MAZDA', product: 'CX-60', line: '心を動かす、走りの質感。', url: 'mazda.co.jp / cx-60', kind: 'car', bg: '#45312c', accent: '#d2a170', ink: '#fff7ee' },
  { brand: 'SUBARU', product: 'OUTBACK', line: '次の週末が、待ち遠しい。', url: 'subaru.jp / outback', kind: 'car', bg: '#29394a', accent: '#78a8c5', ink: '#f5f8fa' },
  { brand: 'SONY', product: 'INZONE', line: 'ゲームに、深く没入する。', url: 'sony.jp / inzone', kind: 'headphones', bg: '#282d32', accent: '#a7babe', ink: '#f7f6ef' },
  { brand: 'NINTENDO', product: 'スプラトゥーン', line: 'みんなで遊べば、もっと楽しい。', url: 'nintendo.co.jp', kind: 'controller', bg: '#4b3a67', accent: '#d0a4cd', ink: '#fff6fa' },
  { brand: 'Panasonic', product: 'Technics', line: '音楽に、深くひたる。', url: 'panasonic.jp / technics', kind: 'headphones', bg: '#303431', accent: '#c0b27f', ink: '#f9f5ea' },
  { brand: 'SUNTORY', product: '角ハイボール', line: '食事に、すっきり。', url: 'suntory.co.jp / whisky', kind: 'highball', bg: '#293849', accent: '#d5bb6b', ink: '#fff8e7' },
  { brand: 'NISSIN', product: 'カップヌードル', line: 'おいしいは、世界のことば。', url: 'nissin.com / cupnoodle', kind: 'noodle', bg: '#a64031', accent: '#ecc75f', ink: '#fff7df' },
];

const US_BRANDS = [
  { brand: "Dunkin'", product: 'HOT COFFEE', line: 'Keep the city moving.', url: 'dunkin.com', kind: 'coffee', bg: '#f2e4d0', accent: '#e66f35', ink: '#173d70' },
  { brand: 'SAMUEL ADAMS', product: 'BOSTON LAGER', line: 'Brewed with a little more character.', url: 'samueladams.com', kind: 'beer', bg: '#24344a', accent: '#d0ad66', ink: '#fff5df' },
  { brand: 'NEW BALANCE', product: 'MADE IN USA 990', line: 'Run your own way.', url: 'newbalance.com', kind: 'shoe', bg: '#e8e8e5', accent: '#b83b3b', ink: '#252b31' },
  { brand: 'GILLETTE', product: 'PROGLIDE', line: 'Precision for every morning.', url: 'gillette.com', kind: 'razor', bg: '#153c67', accent: '#54a2c9', ink: '#f4f6f3' },
  { brand: 'FIDELITY', product: 'INVESTING', line: 'Build a future that feels like yours.', url: 'fidelity.com', kind: 'finance', bg: '#e8e8df', accent: '#4c7049', ink: '#29382c' },
  { brand: 'CONVERSE', product: 'CHUCK 70', line: 'Made for the next mile.', url: 'converse.com', kind: 'shoe', bg: '#eee4d7', accent: '#bd4335', ink: '#292c2d' },
  { brand: 'GOODYEAR', product: 'EAGLE F1', line: 'Confidence at every corner.', url: 'goodyear.com', kind: 'tire', bg: '#243244', accent: '#e3bd43', ink: '#fff8e8' },
  { brand: 'COCA-COLA', product: 'CLASSIC', line: 'Refresh the moment.', url: 'coca-cola.com', kind: 'bottle', bg: '#f2e9de', accent: '#bd302e', ink: '#242b2d' },
  { brand: 'FORD', product: 'MUSTANG', line: 'Built for the open road.', url: 'ford.com', kind: 'car', bg: '#183653', accent: '#c0d0d7', ink: '#f8f6ef' },
  { brand: 'CHEVROLET', product: 'CORVETTE', line: 'Performance, made personal.', url: 'chevrolet.com', kind: 'car', bg: '#34393c', accent: '#cfaa53', ink: '#f7f2e6' },
  { brand: 'BUDWEISER', product: 'AMERICAN LAGER', line: 'Good times, well earned.', url: 'budweiser.com', kind: 'beer', bg: '#eee6d7', accent: '#ad332f', ink: '#28313c' },
  { brand: 'VERIZON', product: '5G', line: 'Stay connected to every mile.', url: 'verizon.com', kind: 'phone', bg: '#222b35', accent: '#cc3a37', ink: '#f6f6f2' },
];

const US_ADS = [
  ...US_BRANDS, ...US_BRANDS.slice(0, 4),
  ...US_BRANDS, ...US_BRANDS.slice(4, 8),
  ...US_BRANDS, ...US_BRANDS.slice(8, 12),
].map(ad => ({ ...ad, region: 'us' }));
const REGION_ADS = { jp: ADS, us: US_ADS };
const AD_COUNTS = { wide: AD_WIDE, strip: AD_STRIP, tall: AD_TALL };

export function registerAdRegion(region, cells) {
  if (!region || !Array.isArray(cells) || !cells.length) {
    throw new TypeError('An ad region needs a name and at least one cell');
  }
  const normalized = cells.map(cell => ({
    brand: cell.brand || '',
    product: cell.product || '',
    line: cell.line || '',
    url: cell.url || '',
    kind: cell.kind || 'package',
    bg: cell.bg || '#292d30',
    accent: cell.accent || '#d0ad66',
    ink: cell.ink || '#f8f3e8',
    region,
  }));
  REGION_ADS[region] = Array.from({ length: 48 }, (_, i) => normalized[i % normalized.length]);
}

function adsForRegion(region) {
  const ads = REGION_ADS[region];
  if (!ads) throw new RangeError(`Unsupported ad atlas region: ${region}`);
  return { wide: ads.slice(0, 16), strip: ads.slice(16, 32), tall: ads.slice(32, 48) };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fittedFont(ctx, text, family, weight, maxSize, maxWidth, minSize = 16) {
  let size = maxSize;
  do {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth || size <= minSize) return size;
    size -= 1;
  } while (size > minSize);
  return minSize;
}

function fontForText(text) {
  return /^[\x20-\x7e]*$/.test(text) ? `${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif` : `${JP_FONT}, sans-serif`;
}

function drawProduct(ctx, type, x, y, scale, accent, ink, brand, region = 'jp') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (type === 'tire') {
    const r = 72;
    const rubber = ctx.createRadialGradient(-18, -18, 10, 0, 0, r);
    rubber.addColorStop(0, '#55585a'); rubber.addColorStop(0.62, '#242729'); rubber.addColorStop(1, '#101214');
    ctx.fillStyle = rubber; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#858582'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 28; i++) {
      ctx.save(); ctx.rotate(i / 28 * Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#151719' : '#777775';
      roundedRect(ctx, -5, -69, 10, 15, 2); ctx.fill();
      ctx.strokeStyle = '#101214'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, -66); ctx.lineTo(3, -59); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#aaa9a1'; ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4c5050'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dad8ce'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f1eee4'; ctx.font = `700 9px ${HUD_FONT}`; ctx.textAlign = 'center'; ctx.fillText(brand.slice(0, 12), 0, -43);
  } else if (type === 'beer' || type === 'coffee' || type === 'highball') {
    const metal = ctx.createLinearGradient(-64, 0, 64, 0);
    metal.addColorStop(0, '#777b79'); metal.addColorStop(0.16, '#f2eee2'); metal.addColorStop(0.52, '#c5c6bc'); metal.addColorStop(0.84, '#f8f3e5'); metal.addColorStop(1, '#7b7e7b');
    roundedRect(ctx, -54, -83, 108, 166, 16); ctx.fillStyle = metal; ctx.fill();
    ctx.fillStyle = '#92948d'; ctx.beginPath(); ctx.ellipse(0, -78, 48, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8d5c9'; ctx.beginPath(); ctx.ellipse(0, -81, 18, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent; roundedRect(ctx, -49, -40, 98, 92, 5); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${brand.length > 10 ? 11 : 17}px ${HUD_FONT}, sans-serif`; ctx.fillText(brand, 0, -8, 88);
    ctx.font = `700 9px ${region === 'us' ? HUD_FONT : JP_FONT}`; ctx.fillText(region === 'us' ? (type === 'coffee' ? 'FRESH ROAST' : 'CRAFT BREW') : type === 'coffee' ? '深い味わい' : type === 'highball' ? '角 HIGHBALL' : '麦芽 100%', 0, 17, 86);
    ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fillRect(-42, 58, 84, 3);
  } else if (type === 'bottle' || type === 'cosmetic') {
    const glass = ctx.createLinearGradient(-48, 0, 48, 0);
    glass.addColorStop(0, '#6e8f9c'); glass.addColorStop(.16, '#d8e6df'); glass.addColorStop(.48, '#f8f4e7'); glass.addColorStop(.78, '#b8d2d1'); glass.addColorStop(1, '#62818a');
    ctx.beginPath(); ctx.moveTo(-24, -77); ctx.lineTo(-23, -96); ctx.lineTo(23, -96); ctx.lineTo(24, -77);
    ctx.lineTo(43, -53); ctx.quadraticCurveTo(49, -46, 49, -34); ctx.lineTo(45, 71); ctx.quadraticCurveTo(44, 82, 32, 84); ctx.lineTo(-32, 84); ctx.quadraticCurveTo(-44, 82, -45, 71); ctx.lineTo(-49, -34); ctx.quadraticCurveTo(-49, -46, -43, -53); ctx.closePath();
    ctx.fillStyle = type === 'cosmetic' ? '#d7b5ac' : glass; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = type === 'cosmetic' ? '#6d4247' : accent; roundedRect(ctx, -44, -27, 88, 70, 3); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${brand.length > 8 ? 10 : 14}px ${HUD_FONT}, sans-serif`; ctx.fillText(brand, 0, -6, 80);
    ctx.font = `700 9px ${region === 'us' ? HUD_FONT : JP_FONT}`; ctx.fillText(region === 'us' ? 'REFRESH' : type === 'cosmetic' ? '美容液' : 'からだに水分', 0, 13, 80);
    ctx.fillStyle = '#9b9d97'; roundedRect(ctx, -17, -106, 34, 13, 3); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-34 + i * 10, -91, 4, 7); }
  } else if (type === 'noodle') {
    ctx.fillStyle = '#c9c5b9'; ctx.beginPath(); ctx.ellipse(0, -58, 70, 18, 0, 0, Math.PI * 2); ctx.fill();
    const cup = ctx.createLinearGradient(-60, 0, 60, 0);
    cup.addColorStop(0, '#d1c9b8'); cup.addColorStop(.25, '#fff6df'); cup.addColorStop(1, '#c7bda8');
    ctx.beginPath(); ctx.moveTo(-65, -57); ctx.lineTo(-47, 78); ctx.quadraticCurveTo(0, 94, 47, 78); ctx.lineTo(65, -57); ctx.closePath(); ctx.fillStyle = cup; ctx.fill();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-60, -28); ctx.lineTo(60, -28); ctx.lineTo(51, 44); ctx.lineTo(-51, 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${brand.length > 8 ? 11 : 16}px ${HUD_FONT}, sans-serif`; ctx.fillText(brand, 0, 1, 94);
    ctx.font = `900 11px ${JP_FONT}`; ctx.fillText('おいしさ一杯', 0, 20, 93);
    ctx.strokeStyle = '#ece2c9'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, -59, 69, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f1e5bf'; ctx.beginPath(); ctx.ellipse(0, -61, 60, 12, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = -2; i <= 2; i++) { ctx.strokeStyle = '#d4a556'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(i * 16, -63); ctx.quadraticCurveTo(i * 13 + 9, -78, i * 18 + 4, -88); ctx.stroke(); }
  } else if (type === 'controller') {
    ctx.fillStyle = '#25292c'; ctx.strokeStyle = '#ddd9cc'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-92, -28); ctx.quadraticCurveTo(-102, -52, -77, -58); ctx.lineTo(-37, -48); ctx.quadraticCurveTo(0, -37, 37, -48); ctx.lineTo(77, -58); ctx.quadraticCurveTo(102, -52, 92, -28); ctx.lineTo(75, 54); ctx.quadraticCurveTo(66, 68, 53, 52); ctx.lineTo(28, 22); ctx.quadraticCurveTo(0, 11, -28, 22); ctx.lineTo(-53, 52); ctx.quadraticCurveTo(-66, 68, -75, 54); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#aaa99f'; ctx.fillRect(-60, -22, 40, 12); ctx.fillRect(-46, -36, 12, 40);
    for (const [bx, by, c] of [[48, -28, '#cc4842'], [64, -12, '#679c78'], [32, -12, '#d6b65c'], [48, 4, '#789cb8']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#777a78'; ctx.beginPath(); ctx.arc(-14, 37, 8, 0, Math.PI * 2); ctx.arc(14, 37, 8, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'headphones') {
    ctx.strokeStyle = '#25292c'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(0, -5, 60, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = '#aaa99f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -5, 60, Math.PI, 0); ctx.stroke();
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.translate(sx * 57, 0); ctx.fillStyle = '#24282a'; roundedRect(ctx, -22, -3, 44, 82, 14); ctx.fill();
      ctx.fillStyle = accent; roundedRect(ctx, -14, 7, 28, 59, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = '#dad7ca'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-27, -57); ctx.quadraticCurveTo(0, -78, 27, -57); ctx.stroke();
  } else if (type === 'watch') {
    const band = ctx.createLinearGradient(-25, 0, 25, 0); band.addColorStop(0, '#3e4241'); band.addColorStop(.5, '#b0aaa0'); band.addColorStop(1, '#414544');
    roundedRect(ctx, -22, -101, 44, 202, 12); ctx.fillStyle = band; ctx.fill();
    ctx.fillStyle = '#202426'; roundedRect(ctx, -11, -91, 22, 21, 4); ctx.fill(); roundedRect(ctx, -11, 70, 22, 21, 4); ctx.fill();
    const face = ctx.createRadialGradient(-12, -16, 2, 0, 0, 54); face.addColorStop(0, '#4b5554'); face.addColorStop(1, '#111719');
    ctx.fillStyle = face; ctx.strokeStyle = accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#e5e1d5'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i / 12 * Math.PI * 2); ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(0, -34); ctx.stroke(); ctx.restore(); }
    ctx.strokeStyle = '#f2eee4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(-5, -31); ctx.moveTo(0, 1); ctx.lineTo(24, 11); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'camera') {
    ctx.fillStyle = '#222729'; ctx.strokeStyle = '#aaa99e'; ctx.lineWidth = 3;
    roundedRect(ctx, -89, -48, 178, 109, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#343a3b'; roundedRect(ctx, -44, -66, 77, 22, 5); ctx.fill();
    ctx.fillStyle = '#a7a89e'; roundedRect(ctx, 54, -38, 18, 10, 3); ctx.fill();
    const lens = ctx.createRadialGradient(-12, -2, 8, 0, 0, 50); lens.addColorStop(0, '#7195a1'); lens.addColorStop(.28, '#192528'); lens.addColorStop(.62, '#58605d'); lens.addColorStop(1, '#15191a');
    ctx.fillStyle = lens; ctx.strokeStyle = '#c6c1b4'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 7, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e6dfce'; ctx.beginPath(); ctx.arc(-14, -9, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = accent; roundedRect(ctx, -72, -30, 19, 12, 3); ctx.fill();
  } else if (type === 'motorcycle') {
    ctx.strokeStyle = '#a8aaa2'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-57, 41, 28, 0, Math.PI * 2); ctx.arc(60, 41, 28, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#444b4e'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-57, 41); ctx.lineTo(-9, -2); ctx.lineTo(12, 41); ctx.lineTo(60, 41); ctx.lineTo(32, -17); ctx.lineTo(-9, -2); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-25, -21); ctx.quadraticCurveTo(10, -46, 51, -22); ctx.lineTo(32, 1); ctx.lineTo(-2, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9d7ce'; roundedRect(ctx, -20, -46, 42, 9, 4); ctx.fill();
    ctx.strokeStyle = '#c6c5bd'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(29, -20); ctx.lineTo(45, -48); ctx.lineTo(68, -48); ctx.moveTo(50, -47); ctx.lineTo(67, -29); ctx.stroke();
    ctx.fillStyle = '#212628'; roundedRect(ctx, -29, 3, 49, 16, 5); ctx.fill();
    ctx.fillStyle = '#e7dfc9'; ctx.beginPath(); ctx.arc(60, 41, 4, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'car') {
    ctx.strokeStyle = '#a5a7a0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-53, 43, 23, 0, Math.PI * 2); ctx.arc(57, 43, 23, 0, Math.PI * 2); ctx.stroke();
    const body = ctx.createLinearGradient(0, -45, 0, 55); body.addColorStop(0, '#e5e4dc'); body.addColorStop(.46, accent); body.addColorStop(1, '#34383a');
    ctx.beginPath(); ctx.moveTo(-95, 25); ctx.lineTo(-81, -1); ctx.quadraticCurveTo(-75, -10, -51, -13); ctx.lineTo(-18, -48); ctx.quadraticCurveTo(-8, -57, 27, -54); ctx.lineTo(57, -14); ctx.quadraticCurveTo(81, -9, 91, 9); ctx.lineTo(98, 32); ctx.lineTo(83, 43); ctx.lineTo(-82, 43); ctx.closePath();
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = '#222729'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#28363b'; ctx.beginPath(); ctx.moveTo(-40, -14); ctx.lineTo(-13, -43); ctx.quadraticCurveTo(-5, -48, 21, -45); ctx.lineTo(42, -14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(4, -14); ctx.stroke();
    ctx.fillStyle = '#f4e5bc'; roundedRect(ctx, 77, 7, 14, 8, 3); ctx.fill();
    ctx.fillStyle = '#bc4e42'; roundedRect(ctx, -91, 7, 14, 8, 3); ctx.fill();
    for (const wx of [-53, 57]) { ctx.fillStyle = '#222628'; ctx.beginPath(); ctx.arc(wx, 43, 14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#9a9d99'; ctx.beginPath(); ctx.arc(wx, 43, 6, 0, Math.PI * 2); ctx.fill(); }
  } else if (type === 'snack' || type === 'package') {
    ctx.save(); ctx.transform(1, -.15, .12, 1, 0, 0);
    const box = ctx.createLinearGradient(-60, 0, 60, 0); box.addColorStop(0, '#d5d0c4'); box.addColorStop(.22, '#f5efdf'); box.addColorStop(.84, '#e6dece'); box.addColorStop(1, '#aaa79e');
    roundedRect(ctx, -61, -79, 122, 158, 5); ctx.fillStyle = box; ctx.fill(); ctx.strokeStyle = '#faf5e9'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = accent; ctx.fillRect(-57, -44, 114, 66);
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${brand.length > 8 ? 10 : 15}px ${HUD_FONT}, sans-serif`; ctx.fillText(brand, 0, -16, 103);
    ctx.font = `700 10px ${region === 'us' ? HUD_FONT : JP_FONT}`; ctx.fillText(region === 'us' ? (type === 'package' ? 'QUALITY' : 'ORIGINAL') : type === 'package' ? 'くらしの品' : 'おいしさ', 0, 2, 100);
    ctx.fillStyle = '#676a63'; ctx.fillRect(-42, 39, 84, 3); ctx.fillRect(-31, 49, 62, 3); ctx.restore();
  } else if (type === 'shoe') {
    ctx.fillStyle = '#ebe9e3'; ctx.strokeStyle = '#373d42'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-92, 20); ctx.lineTo(-48, 18); ctx.lineTo(-18, -27); ctx.lineTo(13, -40); ctx.lineTo(42, 12); ctx.lineTo(79, 29); ctx.lineTo(99, 48); ctx.lineTo(91, 69); ctx.lineTo(-73, 69); ctx.quadraticCurveTo(-105, 55, -92, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-28, -12); ctx.lineTo(26, -5); ctx.lineTo(42, 22); ctx.stroke();
    ctx.strokeStyle = '#f9f7ef'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 13, -5 + i * 2); ctx.lineTo(-7 + i * 13, 11 + i * 2); ctx.stroke(); }
    ctx.fillStyle = accent; ctx.fillRect(-60, 51, 143, 8);
  } else if (type === 'razor') {
    ctx.fillStyle = '#657f8f'; roundedRect(ctx, -19, -44, 38, 118, 13); ctx.fill();
    ctx.fillStyle = '#d4d9d7'; roundedRect(ctx, -55, -72, 110, 39, 12); ctx.fill();
    ctx.fillStyle = accent; for (let i = 0; i < 5; i++) ctx.fillRect(-43 + i * 20, -63, 8, 21);
    ctx.fillStyle = ink; roundedRect(ctx, -13, 8, 26, 55, 8); ctx.fill();
  } else if (type === 'phone') {
    ctx.fillStyle = '#101316'; ctx.strokeStyle = '#9da8ad'; ctx.lineWidth = 4;
    roundedRect(ctx, -54, -87, 108, 174, 16); ctx.fill(); ctx.stroke();
    const screen = ctx.createLinearGradient(-45, -68, 42, 68); screen.addColorStop(0, '#153b57'); screen.addColorStop(1, '#346c73');
    roundedRect(ctx, -43, -67, 86, 132, 8); ctx.fillStyle = screen; ctx.fill();
    ctx.strokeStyle = '#d6dfd5'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, 28); ctx.lineTo(-8, 3); ctx.lineTo(7, 16); ctx.lineTo(30, -26); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, -75, 3, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'finance') {
    ctx.fillStyle = '#f0eee5'; ctx.strokeStyle = '#536454'; ctx.lineWidth = 5;
    roundedRect(ctx, -86, -66, 172, 132, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-65, 42); ctx.lineTo(-30, 12); ctx.lineTo(0, 22); ctx.lineTo(28, -13); ctx.lineTo(63, -42); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(63, -42, 8, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'shirt') {
    ctx.fillStyle = '#e8e5dc'; ctx.strokeStyle = '#c9c5ba'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-35, -69); ctx.lineTo(-69, -51); ctx.lineTo(-93, -17); ctx.lineTo(-68, 1); ctx.lineTo(-51, -17); ctx.lineTo(-48, 78); ctx.lineTo(48, 78); ctx.lineTo(51, -17); ctx.lineTo(68, 1); ctx.lineTo(93, -17); ctx.lineTo(69, -51); ctx.lineTo(35, -69); ctx.quadraticCurveTo(0, -42, -35, -69); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#c7c2b4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, -60); ctx.quadraticCurveTo(0, -35, 26, -60); ctx.stroke();
    ctx.fillStyle = accent; ctx.fillRect(-11, -3, 22, 22);
  } else if (type === 'fuel') {
    ctx.fillStyle = '#282d2f'; ctx.strokeStyle = '#aaa99e'; ctx.lineWidth = 4;
    roundedRect(ctx, -61, -75, 116, 142, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent; roundedRect(ctx, -49, -45, 92, 72, 5); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 15px ${HUD_FONT}, sans-serif`; ctx.fillText('ENEOS', -3, -11);
    ctx.strokeStyle = '#d8d5c9'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(53, -42); ctx.bezierCurveTo(85, -45, 77, 22, 63, 36); ctx.lineTo(51, 40); ctx.stroke();
    ctx.fillStyle = '#ddd9ce'; roundedRect(ctx, -24, -96, 44, 18, 5); ctx.fill();
  } else if (type === 'aircon') {
    const unit = ctx.createLinearGradient(-90, 0, 90, 0); unit.addColorStop(0, '#bac7c7'); unit.addColorStop(.2, '#f4f5ee'); unit.addColorStop(.8, '#e6ece8'); unit.addColorStop(1, '#aabbbd');
    roundedRect(ctx, -91, -51, 182, 103, 16); ctx.fillStyle = unit; ctx.fill(); ctx.strokeStyle = '#d8e2e0'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#315a68'; roundedRect(ctx, -74, 16, 148, 20, 8); ctx.fill();
    ctx.strokeStyle = '#b4d9e1'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 20, 45); ctx.bezierCurveTo(i * 26 - 14, 62, i * 21 + 17, 72, i * 25, 88); ctx.stroke(); }
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(68, -31, 5, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

function drawPaperTexture(ctx, x, y, w, h, seed) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  let n = seed * 1664525 + 1013904223;
  for (let i = 0; i < 210; i++) {
    n = (n * 1664525 + 1013904223) >>> 0;
    const px = x + (n / 4294967296) * w;
    n = (n * 1664525 + 1013904223) >>> 0;
    const py = y + (n / 4294967296) * h;
    const alpha = 0.025 + ((n >>> 8) % 5) * 0.009;
    ctx.fillStyle = i % 2 ? `rgba(255,247,222,${alpha})` : `rgba(8,12,14,${alpha})`;
    ctx.fillRect(px, py, 1 + (i % 4), 1 + (i % 2));
  }
  const vignette = ctx.createRadialGradient(x + w * .5, y + h * .46, Math.min(w, h) * .18, x + w * .5, y + h * .5, Math.max(w, h) * .69);
  vignette.addColorStop(0, 'rgba(255,255,255,0)');
  vignette.addColorStop(1, 'rgba(8,10,12,.18)');
  ctx.fillStyle = vignette; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawAd(ctx, ad, x, y, w, h, kind, index) {
  const inset = 6;
  const left = x + inset, top = y + inset, width = w - inset * 2, height = h - inset * 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(left, top, width, height); ctx.clip();

  ctx.fillStyle = ad.bg; ctx.fillRect(left, top, width, height);

  if (kind === 'wide') {
    const edge = ctx.createLinearGradient(left, top, left + width, top);
    edge.addColorStop(0, ad.accent); edge.addColorStop(.36, ad.accent); edge.addColorStop(.36, 'rgba(255,255,255,.10)'); edge.addColorStop(1, 'rgba(255,255,255,.10)');
    ctx.fillStyle = edge; ctx.fillRect(left, top, width, 10);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(left + width * .57, top + 10, width * .43, height - 10);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(left + 600, top + 10); ctx.lineTo(left + width, top + 10); ctx.lineTo(left + width, top + height); ctx.lineTo(left + 800, top + height); ctx.closePath(); ctx.fill();

    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const family = fontForText(ad.brand);
    const brandSize = fittedFont(ctx, ad.brand, family, 900, 78, 560, 36);
    ctx.font = `900 ${brandSize}px ${family}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.brand, left + 44, top + 146, 560);
    ctx.fillStyle = ad.accent; ctx.fillRect(left + 45, top + 164, 86, 7);
    ctx.fillStyle = ad.ink; ctx.globalAlpha = .82; ctx.font = `700 25px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillText(ad.product, left + 45, top + 213, 550); ctx.globalAlpha = 1;
    const lineFamily = fontForText(ad.line), lineSize = fittedFont(ctx, ad.line, lineFamily, 700, 34, 548, 23);
    ctx.font = `700 ${lineSize}px ${lineFamily}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.line, left + 45, top + 295, 550);
    ctx.globalAlpha = .68; ctx.font = `500 16px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillText(ad.url.toUpperCase(), left + 45, top + height - 35, 560); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.27)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left + 44, top + 322); ctx.lineTo(left + 500, top + 322); ctx.stroke();
    ctx.fillStyle = ad.accent; ctx.beginPath(); ctx.arc(left + 515, top + 428, 4, 0, Math.PI * 2); ctx.fill();
    drawProduct(ctx, ad.kind, left + 764, top + 278, 1.22, ad.accent, ad.ink, ad.brand, ad.region);
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.strokeRect(left + 600, top + 44, 372, 424);
    ctx.fillStyle = ad.accent; ctx.font = `700 13px ${HUD_FONT}, Arial, sans-serif`; ctx.textAlign = 'right'; ctx.fillText(String(index + 1).padStart(2, '0'), left + width - 26, top + height - 23);
  } else if (kind === 'strip') {
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(left, top, width, 8);
    ctx.fillStyle = 'rgba(0,0,0,.13)'; ctx.fillRect(left + width * .72, top + 8, width * .28, height - 8);
    ctx.fillStyle = ad.accent; ctx.fillRect(left + 28, top + 24, 8, height - 48);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const family = fontForText(ad.brand);
    const brandSize = fittedFont(ctx, ad.brand, family, 900, 56, 540, 30);
    ctx.font = `900 ${brandSize}px ${family}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.brand, left + 58, top + 104, 540);
    ctx.font = `700 19px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillStyle = ad.accent; ctx.fillText(ad.product, left + 60, top + 138, 525);
    const lineFamily = fontForText(ad.line), lineSize = fittedFont(ctx, ad.line, lineFamily, 700, 25, 550, 17);
    ctx.font = `700 ${lineSize}px ${lineFamily}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.line, left + 60, top + 183, 550);
    ctx.globalAlpha = .68; ctx.font = `500 13px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillText(ad.url.toUpperCase(), left + 60, top + 224, 550); ctx.globalAlpha = 1;
    drawProduct(ctx, ad.kind, left + 820, top + 133, .66, ad.accent, ad.ink, ad.brand, ad.region);
    ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(left + 650, top + 25); ctx.lineTo(left + 650, top + height - 25); ctx.stroke();
    ctx.fillStyle = ad.accent; ctx.fillRect(left + width - 92, top + height - 29, 62, 3);
  } else {
    ctx.fillStyle = ad.accent; ctx.fillRect(left, top, width, 18);
    ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.fillRect(left + 18, top + 202, width - 36, 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const family = fontForText(ad.brand);
    const brandSize = fittedFont(ctx, ad.brand, family, 900, 37, width - 34, 18);
    ctx.font = `900 ${brandSize}px ${family}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.brand, left + width / 2, top + 111, width - 34);
    ctx.font = `700 18px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillStyle = ad.accent; ctx.fillText(ad.product, left + width / 2, top + 151, width - 34);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.ellipse(left + width / 2, top + 471, 104, 177, 0, 0, Math.PI * 2); ctx.fill();
    drawProduct(ctx, ad.kind, left + width / 2, top + 475, 1.02, ad.accent, ad.ink, ad.brand, ad.region);
    ctx.fillStyle = ad.accent; ctx.fillRect(left + 50, top + 688, width - 100, 3);
    const lineFamily = fontForText(ad.line), lineSize = fittedFont(ctx, ad.line, lineFamily, 700, 29, width - 34, 18);
    ctx.font = `700 ${lineSize}px ${lineFamily}`; ctx.fillStyle = ad.ink; ctx.fillText(ad.line, left + width / 2, top + 748, width - 34);
    ctx.globalAlpha = .74; ctx.font = `500 12px ${HUD_FONT}, 'Helvetica Neue', Arial, sans-serif`; ctx.fillText(ad.url.toUpperCase(), left + width / 2, top + 951, width - 24); ctx.globalAlpha = 1;
    ctx.fillStyle = ad.accent; ctx.beginPath(); ctx.arc(left + width / 2, top + 847, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.20)'; ctx.lineWidth = 1; ctx.strokeRect(left + 17, top + 225, width - 34, 492);
  }

  drawPaperTexture(ctx, left, top, width, height, index + (kind === 'wide' ? 1 : kind === 'strip' ? 23 : 45));
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.strokeRect(left + .5, top + .5, width - 1, height - 1);
  ctx.restore();
}

export function buildAdAtlas(region = 'jp') {
  const byKind = adsForRegion(region);
  const canvas = document.createElement('canvas');
  canvas.width = 4096; canvas.height = 4096;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#151718'; ctx.fillRect(0, 0, 4096, 4096);

  for (let k = 0; k < AD_WIDE; k++) {
    drawAd(ctx, byKind.wide[k], (k % 4) * 1024, Math.floor(k / 4) * 512, 1024, 512, 'wide', k);
  }
  for (let k = 0; k < AD_STRIP; k++) {
    drawAd(ctx, byKind.strip[k], (k % 4) * 1024, 2048 + Math.floor(k / 4) * 256, 1024, 256, 'strip', k);
  }
  for (let k = 0; k < AD_TALL; k++) {
    drawAd(ctx, byKind.tall[k], k * 256, 3072, 256, 1024, 'tall', k);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

export function adUV(kind, k) {
  if (!Number.isInteger(k) || k < 0 || k >= AD_COUNTS[kind] || !AD_COUNTS[kind]) {
    throw new RangeError(`Invalid ad atlas cell: ${kind} ${k}`);
  }
  if (kind === 'wide') {
    const x = (k % 4) / 4, y = Math.floor(k / 4) / 4;
    return [x, 1 - y - 0.25, x + 0.25, 1 - y];
  }
  if (kind === 'strip') {
    const x = (k % 4) / 4, y = 0.5 + Math.floor(k / 4) / 16;
    return [x, 1 - y - 1 / 16, x + 0.25, 1 - y];
  }
  const x = k / 16, y = 0.75;
  return [x, 1 - y - 0.25, x + 1 / 16, 1 - y];
}
