import { StreetBatch } from './batch.js';

export const SHOP_NAMES = ['CAFÉ', 'VENTANITA', 'CAFECITO', 'TABAQUERÍA', 'PANADERÍA', 'FRUTERÍA', 'CALLE 8', 'FARMACIA', 'CROQUETAS', 'Publix', 'POLLO TROPICAL', 'CAFÉ BUSTELO', 'WYNWOOD WALLS', 'TOWER', 'DOMINO PARK', 'CALLE OCHO'];

export function neighborhoodAtlas(api) {
  const T = api.THREE;
  const make = draw => api.makeCanvasTexture(2048, 2048, ctx => {
    for (let i = 0; i < 16; i++) { ctx.save(); ctx.translate(i % 4 * 512, Math.floor(i / 4) * 512); draw(ctx, i); ctx.restore(); }
  });
  const shops = make((c, i) => {
    c.fillStyle = '#37535a'; c.fillRect(0, 0, 512, 512);
    const colors = ['#a6a08a', '#5b8881', '#a97c6d', '#956c53'];
    c.fillStyle = i === 9 ? '#3d7952' : i === 10 ? '#aa633f' : i === 11 ? '#dac049' : colors[i % 4]; c.fillRect(0, 0, 512, 110);
    c.fillStyle = i === 11 ? '#8d302d' : '#f9e6c2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 53px sans-serif'; c.fillText(SHOP_NAMES[i], 256, 58, 485);
    if (i === 14) { c.fillStyle = '#5b8881'; c.fillRect(0, 0, 512, 110); c.fillStyle = '#f9e6c2'; c.font = 'bold 45px sans-serif'; c.fillText('DOMINO PARK', 256, 37, 485); c.font = '27px sans-serif'; c.fillText('MÁXIMO GÓMEZ', 256, 83, 485); }
    for (let j = 0; j < 4; j++) {
      const x = 10 + j * 125;
      const gradient = c.createLinearGradient(x, 120, x + 110, 490); gradient.addColorStop(0, '#677e7c'); gradient.addColorStop(0.4, '#3a5759'); gradient.addColorStop(1, '#233d46');
      c.fillStyle = gradient; c.fillRect(x, 122, 112, 365);
      c.fillStyle = '#b9af89'; c.fillRect(x + 8, 145, 94, 8); c.fillRect(x + 6, 390, 101, 36);
      c.fillStyle = '#85998f'; c.fillRect(x + 12, 230, 86, 3);
      c.fillStyle = '#b3b3a0'; c.beginPath(); c.moveTo(x + 40, 145); c.lineTo(x + 20, 200); c.lineTo(x + 65, 200); c.fill();
      c.fillStyle = '#1a3037'; c.fillRect(x + 38, 340, 13, 50); c.beginPath(); c.arc(x + 44, 326, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#779397'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 5, 480); c.lineTo(x + 100, 270); c.stroke();
    }
    c.fillStyle = '#162c35'; c.fillRect(0, 488, 512, 24);
  });
  const murals = make((c, i) => {
    const palettes = [['#297c84', '#e6b349', '#e76585', '#442f61'], ['#e58148', '#3e7776', '#c8d77c', '#6c3a79'], ['#8375a2', '#efb087', '#489a9b', '#253f5c'], ['#c8586f', '#88b4a0', '#f0ce79', '#434471']];
    const p = palettes[Math.floor(i / 4)]; c.fillStyle = p[0]; c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 32; k++) { c.strokeStyle = p[k % 4]; c.lineWidth = 4 + k % 13; c.beginPath(); c.moveTo((k * 97 + i * 11) % 512, 0); c.lineTo((k * 143) % 512, 512); c.stroke(); }
    if (i % 4 === 0) {
      c.fillStyle = p[1]; c.beginPath(); c.ellipse(260, 260, 125, 210, -0.15, 0, Math.PI * 2); c.fill();
      c.fillStyle = p[3]; c.beginPath(); c.ellipse(210, 230, 32, 14, -0.1, 0, Math.PI * 2); c.ellipse(310, 220, 32, 14, -0.1, 0, Math.PI * 2); c.fill();
      c.strokeStyle = p[2]; c.lineWidth = 16; c.beginPath(); c.moveTo(265, 240); c.lineTo(242, 310); c.lineTo(280, 313); c.moveTo(210, 355); c.quadraticCurveTo(270, 392, 320, 343); c.stroke();
      c.fillStyle = p[3]; c.beginPath(); c.ellipse(255, 90, 145, 60, -0.2, 0, Math.PI * 2); c.fill();
    } else if (i % 4 === 1) {
      c.strokeStyle = p[1]; c.lineWidth = 13; c.beginPath(); c.moveTo(235, 360); c.lineTo(225, 470); c.moveTo(265, 360); c.lineTo(285, 470); c.stroke();
      c.fillStyle = p[2]; c.beginPath(); c.ellipse(250, 310, 130, 65, -0.3, 0, Math.PI * 2); c.fill();
      c.strokeStyle = p[2]; c.lineWidth = 30; c.beginPath(); c.moveTo(320, 280); c.bezierCurveTo(430, 220, 220, 180, 320, 115); c.stroke();
      c.fillStyle = p[1]; c.beginPath(); c.ellipse(335, 105, 30, 24, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = p[3]; c.beginPath(); c.moveTo(355, 105); c.lineTo(390, 128); c.lineTo(354, 125); c.fill();
      for (let k = 0; k < 6; k++) { c.strokeStyle = p[k % 4]; c.lineWidth = 8; c.beginPath(); c.moveTo(55 + k * 35, 60); c.quadraticCurveTo(200, 160, 80 + k * 48, 290); c.stroke(); }
    } else if (i % 4 === 2) {
      for (let k = 0; k < 12; k++) { c.fillStyle = p[k % 4]; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + Math.cos(k) * 380, 256 + Math.sin(k) * 380); c.lineTo(256 + Math.cos(k + 0.5) * 380, 256 + Math.sin(k + 0.5) * 380); c.fill(); }
      c.strokeStyle = '#efe0bc'; c.lineWidth = 9; c.strokeRect(90 + i, 90, 320 - i * 2, 320);
    } else {
      c.save(); c.translate(256, 250); c.rotate(-0.12 + i * 0.006); c.font = 'bold italic 105px sans-serif'; c.textAlign = 'center'; c.lineWidth = 14; c.strokeStyle = p[3]; c.strokeText(i % 8 === 3 ? 'WYNWOOD' : '305', 0, 15, 480); c.fillStyle = p[1]; c.fillText(i % 8 === 3 ? 'WYNWOOD' : '305', 0, 15, 480); c.restore();
      c.fillStyle = p[2]; for (let k = 0; k < 20; k++) c.fillRect((k * 113) % 512, 340 + k % 6 * 20, 4 + k % 8, 80);
    }
    c.globalAlpha = 0.12; c.fillStyle = '#14242a'; for (let y = 0; y < 512; y += 24) { c.fillRect(0, y, 512, 2); for (let x = y % 48; x < 512; x += 64) c.fillRect(x, y, 2, 24); } c.globalAlpha = 1;
  });
  const stucco = make((c, i) => {
    c.fillStyle = ['#c8ad96', '#b4bca0', '#c6a09a', '#d2bd94', '#a6bdb4', '#baadbf'][i % 6]; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#e2cfaa'; c.fillRect(0, 30, 512, 12); c.fillRect(0, 306, 512, 10);
    for (let k = 0; k < 700; k++) { c.fillStyle = k % 2 ? '#ffffff12' : '#252c2910'; c.fillRect(k * 137 % 512, k * 193 % 512, 2, 3); }
    for (let x = 30; x < 500; x += 94) {
      c.fillStyle = '#dfd2b3'; c.fillRect(x - 6, 90, 67, 166);
      c.fillStyle = (x + i) % 3 ? '#3c5961' : '#a8a086'; c.fillRect(x, 96, 55, 152);
      c.fillStyle = '#718277'; c.fillRect(x + 25, 96, 4, 152); c.fillRect(x, 170, 55, 5);
      c.fillStyle = '#7e9382'; c.fillRect(x - 15, 96, 8, 152); c.fillRect(x + 63, 96, 8, 152);
      c.fillStyle = '#bbae8d'; c.fillRect(x + 5, 101, 44, 5);
    }
    c.fillStyle = '#456a62'; c.fillRect(5, 330, 502, 65); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 42px sans-serif'; c.fillStyle = '#f0dfbb'; c.fillText(SHOP_NAMES[i % 9], 256, 365, 480);
    for (let x = 20; x < 500; x += 82) { c.fillStyle = '#344f53'; c.fillRect(x, 405, 65, 100); c.fillStyle = '#9d9f87'; c.fillRect(x + 5, 420, 55, 4); }
    for (let x = 0; x < 512; x += 23) { c.fillStyle = x % 46 ? '#a46d51' : '#bb8960'; c.fillRect(x, 0, 21, 24); }
  });
  const batch = map => new StreetBatch(api, api.fogMaterial(new T.MeshBasicMaterial({ map, vertexColors: true })));
  return { shops: batch(shops), murals: batch(murals), stucco: batch(stucco), uv: i => [i % 4 / 4 + 0.002, (3 - Math.floor(i / 4)) / 4 + 0.002, 0.246, 0.246] };
}
