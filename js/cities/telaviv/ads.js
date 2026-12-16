const FONT = '"Arial Hebrew", Arial, "DejaVu Sans", sans-serif';
const BRANDS = [
  ['תנובה', 'TNUVA', 'הבית של מוצרי החלב', 'FRESH DAIRY · EVERY DAY', '#1769ab', '#f4f7ed', 'milk'],
  ['עלית', 'ELITE', 'רגע קטן של מתיקות', 'CHOCOLATE & COFFEE', '#b91f32', '#fff1d7', 'chocolate'],
  ['במבה', 'BAMBA · OSEM', 'הטעם שכולנו אוהבים', 'PEANUT SNACK', '#c64317', '#ffd640', 'bamba'],
  ['אסם', 'OSEM', 'טעם של בית', 'GOOD FOOD · GOOD COMPANY', '#b62428', '#fff2cd', 'pasta'],
  ['שטראוס', 'STRAUSS', 'רגע של הנאה', 'DAIRY · MADE FOR YOUR DAY', '#c12a37', '#f8ede3', 'dairy'],
  ['גולדסטאר', 'GOLDSTAR', 'הלילה עוד צעיר', 'DARK LAGER · 18+', '#ead19a', '#312b23', 'beer'],
  ['מכבי תל אביב', 'MACCABI TEL AVIV', 'צהוב עולה', 'ONE CITY · ONE TEAM', '#ffe23d', '#16418b', 'ball'],
  ['ארומה', 'aroma', 'זמן לקפה', 'ESPRESSO BAR', '#ffffff', '#af202b', 'coffee'],
  ['ביסלי', 'BISSLI · OSEM', 'קראנץ׳ בכל ביס', 'CRUNCHY WHEAT SNACK', '#a92922', '#f3b742', 'bissli'],
  ['פריגת', 'PRIGAT', 'קצת שמש בכוס', 'ORANGE · FRESH TASTE', '#245f35', '#fff0a0', 'juice'],
  ['שופרסל', 'SHUFERSAL', 'הכל בשביל הבית', 'YOUR NEIGHBOURHOOD MARKET', '#b52136', '#f8f2e6', 'market'],
  ['סופר-פארם', 'SUPER-PHARM', 'להרגיש טוב', 'HEALTH · BEAUTY · CARE', '#12589a', '#eff8f6', 'pharmacy'],
];

function text(ctx, value, x, y, size, color, rtl = false, align = 'left') {
  ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textAlign = align;
  ctx.font = `bold ${size}px ${FONT}`; ctx.fillStyle = color; ctx.fillText(value, x, y);
}

function product(ctx, kind, x, y, scale) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const rect = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const circle = (x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); };
  const path = (points, color) => { ctx.beginPath(); points.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };
  ctx.shadowColor = '#0004'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 6;
  if (kind === 'milk' || kind === 'juice') {
    const blue = kind === 'milk' ? '#2279b6' : '#ec8b13';
    path([[-42, -57], [-20, -82], [27, -82], [44, -56], [44, 73], [-42, 73]], '#fffdf0');
    path([[-42, -57], [-20, -82], [27, -82], [13, -57]], blue);
    rect(-42, -38, 86, 67, blue); rect(-42, 54, 86, 8, blue);
    text(ctx, kind === 'milk' ? 'תנובה' : 'פריגת', 0, -8, 22, '#fff', true, 'center');
    circle(0, 37, 24, kind === 'milk' ? '#c5e1ed' : '#ffb82b');
    if (kind === 'juice') { circle(0, 37, 18, '#ffda69'); path([[3, 7], [33, -4], [23, 16]], '#3e7840'); }
    else { text(ctx, '3%', 0, 44, 19, '#2269a4', false, 'center'); }
  } else if (kind === 'chocolate') {
    ctx.rotate(-0.13); rect(-52, -77, 104, 151, '#a81930'); rect(-44, -12, 88, 78, '#6b3425');
    for (let a = -40; a < 40; a += 28) for (let b = -8; b < 60; b += 24) { rect(a, b, 24, 20, '#8d4c32'); rect(a + 2, b + 2, 19, 3, '#ab6f48'); }
    text(ctx, 'עלית', 0, -36, 29, '#fff4d9', true, 'center');
  } else if (kind === 'bamba' || kind === 'bissli' || kind === 'pasta') {
    path([[-49, -77], [45, -82], [53, 72], [-49, 77], [-43, 4]], kind === 'pasta' ? '#d62f2d' : '#f7b82f');
    rect(-46, -76, 89, 8, '#ffdf65'); rect(-46, 65, 96, 7, '#d58c27');
    text(ctx, kind === 'bamba' ? 'במבה' : kind === 'bissli' ? 'ביסלי' : 'אסם', 0, -35, 29, kind === 'pasta' ? '#fff2ca' : '#a42127', true, 'center');
    if (kind === 'bamba') {
      circle(5, 5, 25, '#f0bd8c'); circle(-3, 1, 2, '#50382b'); circle(13, 1, 2, '#50382b');
      ctx.beginPath(); ctx.arc(5, 7, 10, 0.1, Math.PI - 0.1); ctx.strokeStyle = '#a45d40'; ctx.lineWidth = 2; ctx.stroke();
      rect(-15, 28, 40, 25, '#73bad9'); circle(-26, 38, 8, '#f0bd8c'); circle(35, 38, 8, '#f0bd8c');
    } else {
      circle(0, 18, 37, '#fff0ca');
      for (let j = 0; j < 11; j++) { ctx.save(); ctx.translate(Math.sin(j * 4) * 22, 18 + Math.cos(j * 3) * 24); ctx.rotate(j); rect(-3, -9, 6, 18, '#dc9b35'); ctx.restore(); }
    }
  } else if (kind === 'beer') {
    rect(-12, -81, 24, 37, '#9d632a'); rect(-15, -87, 30, 9, '#b49c68');
    path([[-12, -48], [-29, -27], [-29, 72], [29, 72], [29, -27], [12, -48]], '#6e3e1c');
    rect(-28, -10, 56, 58, '#b52a2a'); text(ctx, 'GOLD', 0, 10, 14, '#f2cf72', false, 'center');
    text(ctx, 'STAR', 0, 29, 14, '#f2cf72', false, 'center'); circle(0, -24, 9, '#e8ca72');
  } else if (kind === 'ball') {
    circle(0, 0, 72, '#f4c82f'); circle(0, 0, 57, '#d98628');
    ctx.strokeStyle = '#633e23'; ctx.lineWidth = 3;
    for (const a of [-1, 1]) { ctx.beginPath(); ctx.ellipse(a * 43, 0, 34, 54, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-55, 0); ctx.lineTo(55, 0); ctx.moveTo(0, -55); ctx.lineTo(0, 55); ctx.stroke();
    text(ctx, 'TEL AVIV', 0, 91, 17, '#ffe650', false, 'center');
  } else if (kind === 'coffee' || kind === 'dairy') {
    path([[-44, -35], [44, -35], [29, 68], [-29, 68]], kind === 'coffee' ? '#b71e2b' : '#fff9ef');
    rect(-48, -44, 96, 12, kind === 'coffee' ? '#232424' : '#c82e45');
    text(ctx, kind === 'coffee' ? 'aroma' : 'שטראוס', 0, 11, 23, kind === 'coffee' ? '#fff' : '#bb2442', kind === 'dairy', 'center');
    if (kind === 'dairy') { circle(-5, 44, 15, '#cf3049'); circle(13, 48, 11, '#9d2242'); }
    else { rect(-25, 35, 50, 3, '#f0d2b9'); circle(-53, 67, 9, '#3a2520'); circle(51, 58, 8, '#3a2520'); }
  } else if (kind === 'market') {
    rect(-51, -40, 102, 109, '#d4b786'); ctx.strokeStyle = '#a98858'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, -34, 29, Math.PI, 0); ctx.stroke();
    circle(-24, -32, 22, '#bf4736'); circle(13, -30, 23, '#628b45'); path([[27, -35], [47, -77], [51, -30]], '#5c8b46');
    text(ctx, 'שופרסל', 0, 24, 24, '#bd2838', true, 'center');
  } else {
    rect(-44, -55, 88, 124, '#fff'); rect(-24, -73, 48, 18, '#2379a8');
    rect(-34, -12, 68, 48, '#d8edf0'); rect(-6, -7, 12, 38, '#b72842'); rect(-19, 6, 38, 12, '#b72842');
    text(ctx, 'CARE', 0, 55, 15, '#246b8d', false, 'center');
  }
  ctx.restore();
}

function poster(ctx, brand, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  const [he, en, tagline, line, ink, paper, kind] = brand, portrait = w < h;
  ctx.fillStyle = paper; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ink; ctx.globalAlpha = 0.08;
  ctx.beginPath(); ctx.arc(w * 0.9, h * 0.5, h * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  const x = portrait ? w / 2 : 20, align = portrait ? 'center' : 'left';
  text(ctx, he, x, portrait ? 30 : 58, portrait ? 22 : he.length > 11 ? 35 : 44, ink, true, align);
  text(ctx, en, x, portrait ? 46 : 83, portrait ? 10 : 15, ink, false, align);
  product(ctx, kind, portrait ? w / 2 : 407, portrait ? 130 : 135, portrait ? 0.66 : 1);
  text(ctx, tagline, x, portrait ? 219 : 157, portrait ? 11 : 22, ink, true, align);
  text(ctx, line, x, portrait ? 235 : 183, portrait ? 7 : 10, ink, false, align);
  ctx.fillStyle = ink; ctx.fillRect(12, h - 10, w - 24, 2);
  if (!portrait) text(ctx, kind === 'beer' ? 'ENJOY RESPONSIBLY · 18+' : 'TEL AVIV · EVERYDAY MOMENTS', 20, h - 17, 8, ink, false, align);
  ctx.restore();
}

export function buildLocalAds(api, sites) {
  const { THREE, track } = api;
  const atlas = api.makeCanvasTexture(2048, 2048, ctx => {
    ctx.fillStyle = '#e6dfd0'; ctx.fillRect(0, 0, 2048, 2048);
    for (let i = 0; i < 16; i++) {
      const brand = BRANDS[i % BRANDS.length]; ctx.save(); ctx.translate(i % 4 * 512, Math.floor(i / 4) * 512);
      poster(ctx, brand, 512, 256); ctx.save(); ctx.translate(0, 256); poster(ctx, brand, 170, 256); ctx.restore();
      text(ctx, brand[0], 490, 318, 30, '#495454', true, 'right');
      text(ctx, brand[2], 490, 370, 20, '#495454', true, 'right');
      text(ctx, brand[1], 190, 420, 18, '#495454');
      text(ctx, brand[3], 190, 454, 11, '#495454'); ctx.restore();
    }
  });
  atlas.name = 'telaviv-ad-atlas';
  const shops = [['פלאפל', 'FALAFEL'], ['שווארמה', 'SHAWARMA'], ['קפה', 'CAFÉ'], ['מאפייה', 'BAKERY'], ['פיצה', 'PIZZA'], ['מיץ', 'JUICE'], ['ספרים', 'BOOKS'], ['בית מרקחת', 'PHARMACY'], ['גלידה', 'GELATO'], ['חומוס', 'HUMMUS']];
  const streets = [['שדרות רוטשילד', 'Rothschild Blvd', 'جادة روتشيلد'], ['דיזנגוף', 'Dizengoff', 'ديزنغوف'], ['הירקון', 'HaYarkon', 'اليركون']];
  const fascia = api.makeCanvasTexture(1024, 1024, ctx => {
    ctx.fillStyle = '#ece1c9'; ctx.fillRect(0, 0, 1024, 1024);
    [...shops, ...streets].forEach(([he, en, ar], i) => {
      ctx.save(); ctx.translate(i % 2 * 512, Math.floor(i / 2) * 128);
      const paper = ar ? '#1e5391' : ['#eee3c9', '#4c6655', '#803d35'][i % 3], ink = ar || i % 3 ? '#fff3d9' : '#3d5547';
      ctx.fillStyle = paper; ctx.fillRect(0, 0, 512, 128); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.strokeRect(6, 6, 500, 116);
      text(ctx, he, 490, ar ? 42 : 80, ar ? 32 : 48, ink, true, 'right');
      text(ctx, en, 22, ar ? 82 : 79, ar ? 24 : en.length > 7 ? 23 : 29, ink);
      if (ar) text(ctx, ar, 490, 109, 23, ink, true, 'right'); ctx.restore();
    });
  });
  fascia.name = 'telaviv-shop-atlas';
  const batches = [[], [], []], normals = [[], [], []], uvs = [[], [], []], placements = [];
  const up = new THREE.Vector3(0, 1, 0);
  function quad(batch, center, yaw, w, h, uv) {
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), normal = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const p = center.clone().addScaledVector(right, x * w / 2).addScaledVector(up, y * h / 2);
      batches[batch].push(p.x, p.y, p.z); normals[batch].push(normal.x, normal.y, normal.z);
      uvs[batch].push(uv[0] + (x + 1) / 2 * uv[2], uv[1] + (y + 1) / 2 * uv[3]);
    }
  }
  function box(center, yaw, w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.rotateY(yaw); g.translate(center.x, center.y, center.z);
    batches[2].push(...g.attributes.position.array); normals[2].push(...g.attributes.normal.array); uvs[2].push(...g.attributes.uv.array); g.dispose();
  }
  function board(batch, center, yaw, w, h, cell, portrait = false) {
    const normal = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    box(center.clone().addScaledVector(normal, -0.09), yaw, w + 0.16, h + 0.16, 0.16);
    let uv;
    if (batch === 0) {
      const x = cell % 4 * 512, y = Math.floor(cell / 4) * 512;
      uv = [(x + 2) / 2048, 1 - (y + (portrait ? 510 : 254)) / 2048, (portrait ? 166 : 508) / 2048, 252 / 2048];
    } else uv = [(cell % 2 * 512 + 2) / 1024, 1 - (Math.floor(cell / 2) * 128 + 126) / 1024, 508 / 1024, 124 / 1024];
    quad(batch, center, yaw, w, h, uv);
  }
  const targets = [145, 210, 285, 390, 525, 650, 850, 1050, 1250, 1450, 1650, 1850, 2050, 2250, 2450, 2650, 2850, 3040, 3160, 3280, 3410, 3540, 3680, 3820, 3970, 4150, 4400, 4550, 4720, 4860];
  targets.forEach((s, i) => {
    const kind = i === 18 || i === 20 ? 'coastal' : i % 4 === 1 ? 'shelter' : i % 4 === 3 && i !== 3 ? 'wall' : 'roof', side = i % 2 ? 1 : -1;
    const prominent = [0, 2, 3, 4].includes(i);
    const candidates = sites.filter(b => b.side === (s > 3050 && s < 4350 ? -1 : side) && (kind !== 'wall' || !b.pilotis) && (!prominent || b.h >= 12 && b.h <= 19));
    const b = candidates.reduce((a, b) => Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a, candidates[0]);
    if (!b) return;
    let p, yaw, w, h;
    if (kind === 'coastal') {
      const coastalS = i === 18 ? 3280 : 3350;
      p = track.sample(coastalS, 46); p.y = 6.8; w = 16; h = 6;
      if (!api.clearOfTrack(p.x, p.z, 8.5)) return;
      const view = track.sample(coastalS - 85); yaw = Math.atan2(view.x - p.x, view.z - p.z);
      for (const x of [-5.8, 5.8]) box(p.clone().add(new THREE.Vector3(Math.cos(yaw) * x, -4.8, -Math.sin(yaw) * x)), yaw, 0.2, 3.6, 0.2);
    } else if (kind === 'shelter') {
      p = track.sample(s, side * 19.8); p.y = Math.max(0, p.y) + 1.7; w = 1.2; h = 1.8;
      if (!api.clearOfTrack(p.x, p.z, 1)) return;
      const view = track.sample(s - 45); yaw = Math.atan2(view.x - p.x, view.z - p.z);
      box(new THREE.Vector3(p.x, p.y - 1.27, p.z), yaw, 0.13, 0.8, 0.15);
      box(new THREE.Vector3(p.x, p.y + 1.07, p.z), yaw, 2.6, 0.12, 1.3);
    } else {
      p = new THREE.Vector3(b.x, kind === 'roof' ? b.h + 3.3 : (b.shopY || 0) + 1.8, b.z); w = kind === 'roof' ? 10 : 6; h = kind === 'roof' ? 4 : 3;
      if (kind === 'roof') {
        if (prominent) {
          w = 16; h = 6; p.y = b.h + 4.5;
          p.add(new THREE.Vector3(b.side * (b.depth / 2 - 1), 0, 0).applyAxisAngle(up, b.rot));
        }
        const view = track.sample(b.s - 80); yaw = Math.atan2(view.x - p.x, view.z - p.z);
        if (!api.clearOfTrack(p.x, p.z, w / 2 + 0.3)) return;
        for (const x of [-w * 0.37, w * 0.37]) box(p.clone().add(new THREE.Vector3(Math.cos(yaw) * x, -h / 2 - 0.6, -Math.sin(yaw) * x)), yaw, 0.17, 1.6, 0.17);
      } else {
        p.add(new THREE.Vector3(b.side * (b.depth / 2 + 0.18), 0, 0).applyAxisAngle(up, b.rot)); yaw = b.rot + b.side * Math.PI / 2;
      }
    }
    board(0, p, yaw, w, h, i % 16, kind === 'shelter'); placements.push({ kind, s, cell: i % 16 });
  });
  sites.filter(b => !b.pilotis).forEach((b, i) => {
    const p = new THREE.Vector3(b.side * (b.depth / 2 + (b.awning ? 1.85 : 0.32)), (b.shopY || 0) + (b.awning ? 2.55 : 2.2), 0).applyAxisAngle(up, b.rot).add(new THREE.Vector3(b.x, 0, b.z));
    board(1, p, b.rot + b.side * Math.PI / 2, Math.min(8, b.width - 2), 0.65, i % shops.length);
  });
  for (const [s, cell] of [[175, 10], [610, 10], [1080, 11], [3245, 12]]) {
    const p = track.sample(s, 19.6); p.y = Math.max(0, p.y) + 3.3;
    if (!api.clearOfTrack(p.x, p.z, 1.5)) continue;
    const view = track.sample(s - 30), yaw = Math.atan2(view.x - p.x, view.z - p.z);
    board(1, p, yaw, 2.8, 0.7, cell); box(new THREE.Vector3(p.x, p.y - 1.6, p.z), yaw, 0.08, 3.4, 0.08);
  }
  const materials = [atlas, fascia].map(map => api.fogMaterial(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.82 })));
  materials.push(api.fogMaterial(new THREE.MeshStandardMaterial({ color: 0x454c49, roughness: 0.8 })));
  batches.forEach((positions, i) => {
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals[i], 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs[i], 2));
    const mesh = new THREE.Mesh(geometry, materials[i]); mesh.name = ['telaviv-local-billboards', 'telaviv-local-fascias', 'telaviv-ad-frames'][i];
    if (i === 0) mesh.userData.placements = placements;
    api.scene.add(mesh);
  });
}
