export const HOTELS = ['COLONY', 'BREAKWATER', 'CARLYLE', 'CAVALIER', 'PARK CENTRAL', 'CLEVELANDER', 'LESLIE', 'VICTOR'];
export const PASTELS = ['#f28fab', '#7ddbb7', '#73cedd', '#b7a0e5', '#f6df83', '#f4ad89', '#f5f0e7', '#9ebee1'];

export function makeFacadeAtlas(api, lights = false) {
  return api.makeCanvasTexture(2048, 2048, ctx => {
    for (let i = 0; i < 16; i++) {
      const x = i % 4 * 512, y = Math.floor(i / 4) * 512;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = lights ? '#000000' : (i < 8 ? PASTELS[i] : '#e6d7bb'); ctx.fillRect(0, 0, 512, 512);
      if (lights && i < 8) { ctx.fillStyle = PASTELS[i]; ctx.globalAlpha = 0.25; ctx.fillRect(0, 0, 512, 512); ctx.globalAlpha = 1; }
      if (i === 15) { ctx.fillStyle = lights ? '#000000' : '#ffffff'; ctx.fillRect(0, 0, 512, 512); ctx.restore(); continue; }
      if (i < 8) {
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 5; col++) {
            const wx = 22 + col * 80, wy = 75 + row * 95;
            ctx.fillStyle = lights ? '#1d1a13' : '#f6ead6'; ctx.fillRect(wx - 5, wy - 5, 53, 66);
            ctx.fillStyle = (col + row + i) % 4 ? (lights ? '#ffd69a' : '#bba16d') : '#243d48';
            if (lights && (col + row + i) % 4 === 0) ctx.fillStyle = '#000000';
            ctx.fillRect(wx, wy, 43, 55);
            ctx.fillStyle = lights ? '#19160e' : '#18323e'; ctx.fillRect(wx + 19, wy, 3, 55);
          }
          ctx.fillStyle = lights ? '#000000' : '#f7ead5'; ctx.fillRect(0, 139 + row * 95, 424, 7);
        }
        ctx.fillStyle = lights ? '#83c2b5' : '#254b57'; ctx.font = 'bold 29px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(HOTELS[i], 210, 42, 400);
        ctx.fillStyle = lights ? '#eebf8e' : '#21434a'; ctx.fillRect(9, 378, 407, 119);
        ctx.fillStyle = lights ? '#1c1811' : '#eed4ac'; ctx.fillRect(14, 382, 397, 24);
        ctx.font = 'bold 22px sans-serif'; ctx.fillStyle = lights ? '#a0a080' : '#33534e';
        ctx.fillText(['OCEAN DRIVE CAFÉ', 'MOJITOS • COCINA', 'CAFÉ BUSTELO', 'SOUTH BEACH', 'BACARDÍ • BAR', 'CORONA • TERRACE', 'PASTELITOS', 'CAFECITO'][i], 212, 402, 390);
        for (let k = 1; k < 6; k++) { ctx.fillStyle = lights ? '#000000' : '#f3e7c9'; ctx.fillRect(k * 69, 407, 6, 90); }
        for (let k = 0; k < 6; k++) {
          const sx = k * 69 + 15;
          ctx.fillStyle = lights ? '#29261c' : '#6e7162'; ctx.fillRect(sx, 442, 42, 5); ctx.fillRect(sx + 18, 447, 5, 38);
          ctx.fillStyle = lights ? '#141b19' : '#315150'; ctx.fillRect(sx, 479, 42, 7);
          ctx.fillStyle = lights ? '#000000' : '#9f845f'; ctx.fillRect(sx + 6, 412, 4, 25);
        }
        ctx.fillStyle = lights ? '#121113' : '#263c4b'; ctx.fillRect(430, 0, 82, 512);
        ctx.strokeStyle = lights ? '#dba9ba' : '#d0b9bd'; ctx.lineWidth = 3; ctx.strokeRect(437, 8, 67, 495);
        const letters = HOTELS[i].replaceAll(' ', ''); const step = Math.min(49, 450 / letters.length);
        ctx.fillStyle = lights ? '#e8c4c8' : '#f9eadc'; ctx.font = 'bold 39px sans-serif';
        [...letters].forEach((letter, k) => ctx.fillText(letter, 470, 42 + k * step));
      } else if (i === 14) {
        ctx.fillStyle = lights ? '#000000' : '#193c37'; ctx.fillRect(0, 0, 426, 512);
        ctx.strokeStyle = lights ? '#584b30' : '#d1ad73'; ctx.lineWidth = 18; ctx.strokeRect(12, 12, 400, 488);
        ctx.textAlign = 'center'; ctx.fillStyle = lights ? '#938c6d' : '#fff0c9';
        ['CAFÉ', 'MENU', 'CAFECITO $2', 'PASTELITOS $3', 'MOJITOS', 'BIENVENIDOS'].forEach((text, j) => { ctx.font = `bold ${j < 2 ? 60 : 31}px sans-serif`; ctx.fillText(text, 212, 83 + j * 72, 370); });
      } else if (i < 12) {
        const names = ['CAFÉ LA VENTANITA', 'MIAMI SURF • BOARDS', 'Publix MARKET', 'FARMACIA • PHARMACY'];
        ctx.fillStyle = lights ? '#c5a97f' : '#e7d3ab'; ctx.fillRect(8, 150, 412, 340);
        ctx.fillStyle = lights ? '#000000' : ['#517267', '#a05e4c', '#467759', '#897097'][i % 4]; ctx.fillRect(0, 15, 426, 130);
        ctx.font = 'bold 31px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = lights ? '#bdb090' : '#fff1cf';
        ctx.fillText(names[i % 4], 210, 70, 400); ctx.font = '23px sans-serif'; ctx.fillText('CAFECITO • ¡QUÉ RICO!', 210, 113, 390);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = lights ? '#24251a' : '#24494b'; ctx.fillRect(20 + k * 80, 183, 59, 260); }
      } else if (i === 12) {
        ctx.fillStyle = lights ? '#000000' : '#354650'; ctx.fillRect(0, 0, 426, 512);
        for (let row = 0; row < 22; row++) for (let col = 0; col < 12; col++) {
          const v = Math.sin(row * 17.17 + col * 73.41) * 43758.5453, r = v - Math.floor(v);
          ctx.fillStyle = lights ? (r > 0.72 ? '#c6ab7d' : r > 0.59 ? '#36372f' : '#000000') : (r > 0.72 ? '#cdbb98' : r > 0.59 ? '#707b7b' : '#233943');
          ctx.fillRect(col * 36 + 2, row * 24 + 2, 29, 18);
          if (r > 0.59) { ctx.fillStyle = lights ? '#161b18' : '#425254'; ctx.fillRect(col * 36 + 16, row * 24 + 2, 2, 18); }
        }
      } else {
        for (let j = 0; j < 40; j++) { ctx.fillStyle = lights ? '#000000' : ['#df7e75', '#3b948f', '#e6bb58', '#526780', '#aa5c83'][j % 5]; ctx.beginPath(); ctx.arc((j * 83) % 425, (j * 137) % 512, 25 + j % 55, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = lights ? '#776d4e' : '#fff1cb'; ctx.font = 'bold 52px sans-serif'; ctx.fillText('WYNWOOD', 8, 280, 410);
      }
      ctx.restore();
    }
  });
}
