import { StreetBatch } from './batch.js';

export function buildNeighborhoods(street, art) {
  const { api, solid, glow, detail, prop, at, palm, car, person, cafe } = street, T = api.THREE;
  const pastels = ['#d8b49b', '#c4c7a5', '#d4a49f', '#e2c28e', '#a8c3ba', '#c4b5c8'];
  const tile = new T.CylinderGeometry(0.4, 0.4, 1.5, 3, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
  const frame = (s, side, offset = 35) => {
    const p = api.track.sample(s, side * offset), yaw = api.track.headingAt(s) + side * Math.PI / 2;
    return { p, yaw, local: (x, y, z) => [p.x + Math.cos(yaw) * x + Math.sin(yaw) * z, p.y + y, p.z - Math.sin(yaw) * x + Math.cos(yaw) * z] };
  };
  const sign = (f, textCell, width, y, z, height = 1.8) => {
    const uv = art.uv(textCell); uv[1] += 0.196; uv[3] = 0.048;
    art.shops.face(f.local(0, y, z), [width, height], f.yaw, uv);
  };
  function streets(start, end, havana) {
    for (const side of [-1, 1]) {
      for (let s = start; s < end; s += 6) {
        const yaw = api.track.headingAt(s);
        solid.box(at(s, side * 23, 0.1), [12, 0.2, 8.8], yaw, '#b2a78f');
        solid.box(at(s, side * 17.3, 0.22), [0.25, 0.3, 8.8], yaw, '#d4cbb5');
      }
      for (let s = start + 8, i = 0; s < end; s += 18, i++) {
        if (havana && side < 0 && s > 4060 && s < 4140) continue;
        const f = frame(s, side), { local, yaw, p } = f;
        const width = Math.min(33, 18 * (1 + Math.abs(api.track.curvAt(s)) * 35) + 3), height = havana ? 5.5 + i % 3 * 1.5 : 6 + i % 2 * 3;
        const color = havana ? pastels[i % 6] : '#657577';
        detail.neighborhood({ x:p.x, y:p.y, z:p.z, rot:yaw, s, w:width, d:14, h:height, index:i, color, havana });
        solid.box(local(0, height / 2, 0), [width, height, 14], yaw, color);
        if (havana) {
          for (const side of [-1, 1]) {
            art.stucco.face(local(0, height / 2, side * 7.02), [width, height], yaw + (side < 0 ? Math.PI : 0), art.uv(i % 16));
            art.stucco.face(local(side * (width / 2 + 0.025), height / 2, 0), [14, height], yaw + side * Math.PI / 2, art.uv((i + 2) % 16));
          }
          art.shops.face(local(0, 2.2, 7.03), [width, 4.4], yaw, art.uv(i % 9));
          solid.box(local(0, 4.9, 8), [width + 0.5, 0.3, 3], yaw, '#d3b08f');
          for (const x of [-width * 0.42, 0, width * 0.42]) solid.box(local(x, 2.35, 8.7), [0.35, 4.7, 0.4], yaw, '#e2c6a4');
          for (let x = -width / 2; x < width / 2; x += 1) {
            solid.geometry(tile, local(x, height + 0.05, 6.7), [1, 1, 1], yaw, ['#b67554', '#a76e53', '#c28c63'][Math.floor(x + width) % 3]);
            solid.geometry(tile, local(x, height + 0.05, -6.7), [1, 1, 1], yaw, '#ac7757');
          }
          if (i % 3 === 0) { person(s, side * 25, i); person(s + 1.3, side * 25, i + 1); cafe(s + 3, side, i); }
          if (i % 9 === 1 || i % 9 === 2) { person(s, side * 26, i); person(s + 1, side * 26, i + 1); }
        } else {
          for (const back of [-1, 1]) art.murals.face(local(0, height / 2, back * 7.03), [width, height], yaw + (back < 0 ? Math.PI : 0), art.uv((i + (side > 0 ? 7 : 0)) % 16));
          for (const end of [-1, 1]) art.murals.face(local(end * (width / 2 + 0.02), height / 2, 0), [14, height], yaw + end * Math.PI / 2, art.uv((i + 3) % 16));
          solid.box(local(width * 0.28, 1.7, 7.08), [4, 3.4, 0.08], yaw, '#4f666c');
          for (let y = 0.4; y < 3.4; y += 0.4) solid.box(local(width * 0.28, y, 7.15), [3.9, 0.035, 0.06], yaw, '#98a8a4');
          for (let k = 0; k < 7; k++) glow.box(local(-width / 2 + k * width / 6, height - 0.6 - Math.sin(k / 6 * Math.PI) * 0.8, 8), [0.14, 0.17, 0.14], yaw, '#eed0a0');
          solid.box(local(0, height - 0.4, 8), [width, 0.025, 0.025], yaw, '#34434a');
          if (i % 3 === 0) {
            prop('box', 'dark', at(s + 3, side * 21.5, 0.25), [0.18, 0.5, 0.18]);
            prop('box', 'dark', at(s + 3, side * 21.5, 0.5), [0.45, 0.1, 1.1], api.track.headingAt(s));
            prop('box', 'stone', at(s + 3.5, side * 21.5, 1.05), [0.08, 1.1, 0.08], 0, '#d29473');
            person(s + 5, side * 23, i);
          }
        }
        api.addBuilding({ x: p.x, z: p.z, w: width, d: 14, h: height, rot: yaw });
        if (i % 3 === 0) { palm(s, side * 19, 8); car(s + 8, side * 16, i); }
        if (i % 2 === 0) {
          prop('box', 'dark', at(s, side * 18.5, 3.5), [0.14, 7, 0.14]);
          prop('box', 'lamp', at(s, side * 18.5, 7), [0.6, 0.18, 0.6]);
        }
      }
    }
  }
  streets(2968, 3558, false); streets(3548, 4428, true);

  const gate = frame(3210, 1, 27);
  for (const x of [-9, 9]) solid.box(gate.local(x, 3.5, 0), [0.5, 7, 0.5], gate.yaw, '#455b59');
  solid.box(gate.local(0, 6.4, 0), [20, 2, 0.5], gate.yaw, '#6f8080'); sign(gate, 12, 19, 6.4, 0.3, 1.6);
  api.registerLandmark('Wynwood Walls', new T.Vector3(...gate.local(0, 4, 0)));
  for (const s of [3085, 3305, 3460]) {
    const f = frame(s, -1, 21);
    solid.box(f.local(0, 1.7, 0), [7, 2.9, 2.7], f.yaw, '#c39c68');
    art.shops.face(f.local(0, 1.9, 1.4), [6.5, 2.2], f.yaw, art.uv(8));
    solid.box(f.local(0, 3.4, 1.9), [7, 0.16, 2], f.yaw, '#ab6b55');
    for (const x of [-2.5, 2.5]) prop('box', 'dark', f.local(x, 0.5, 0), [0.8, 0.9, 2.9], f.yaw);
    person(s, -24, 1);
  }

  const theater = frame(3850, 1, 42);
  solid.box(theater.local(0, 7, 0), [25, 14, 20], theater.yaw, '#d7bf9e');
  art.stucco.face(theater.local(0, 7, -10.03), [25, 14], theater.yaw + Math.PI, art.uv(6));
  for (const end of [-1, 1]) art.stucco.face(theater.local(end * 12.53, 7, 0), [20, 14], theater.yaw + end * Math.PI / 2, art.uv(6));
  solid.box(theater.local(-7, 14, 10), [5.5, 28, 4], theater.yaw, '#dbd3b3');
  for (const x of [-9, -7, -5]) glow.box(theater.local(x, 17, 12.1), [0.09, 21, 0.06], theater.yaw, '#8fbdb7');
  const towerTexture = api.makeCanvasTexture(256, 1024, c => {
    c.fillStyle = '#a5574b'; c.fillRect(0, 0, 256, 1024); c.fillStyle = '#f8dba8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 156px sans-serif';
    [...'TOWER'].forEach((v, i) => c.fillText(v, 128, 112 + i * 195));
  });
  const towerMaterial = api.fogMaterial(new T.MeshBasicMaterial({ map: towerTexture, vertexColors: true }));
  const towerSign = new StreetBatch(api, towerMaterial);
  for (const turn of [0, Math.PI / 2, -Math.PI / 2]) towerSign.face(theater.local(-7, 17, 12.3), [3, 20], theater.yaw + turn, [0, 0, 1, 1]);
  solid.box(theater.local(0, 4, 12), [26, 1.3, 5], theater.yaw, '#9c574d');
  sign(theater, 15, 24, 4.1, 14.6, 1);
  towerSign.finish('miami-tower-theater-sign'); api.registerLandmark('Tower Theater', new T.Vector3(...theater.local(-7, 18, 12)));

  const park = frame(4100, -1, 37);
  solid.box(park.local(0, 0.13, 0), [78, 0.26, 36], park.yaw, '#c7b498');
  for (let x = -39; x <= 39; x += 3) {
    solid.box(park.local(x, 0.275, 0), [0.035, 0.025, 36], park.yaw, '#958d78');
    solid.box(park.local(x, 0.8, 18), [0.15, 0.8, 0.15], park.yaw, '#5a786a');
  }
  for (let z = -18; z <= 18; z += 3) solid.box(park.local(0, 0.275, z), [78, 0.025, 0.035], park.yaw, '#958d78');
  solid.box(park.local(0, 0.3, 18), [78, 0.6, 0.3], park.yaw, '#c8bd9e');
  solid.box(park.local(0, 1.2, 18), [78, 0.08, 0.12], park.yaw, '#5f7d6e');
  const roof = new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  for (const x of [-26, 0, 26]) {
    for (const dx of [-10, 10]) for (const z of [5, 16]) solid.box(park.local(x + dx, 2.1, z), [0.4, 4.2, 0.4], park.yaw, '#b7a37b');
    solid.geometry(roof, park.local(x, 4.7, 10.5), [16.2, 1.6, 9.5], park.yaw, '#b17b55');
    for (let dx = -11; dx <= 11; dx++) for (const z of [4.4, 16.6]) solid.geometry(tile, park.local(x + dx, 4, z), [1, 1, 1], park.yaw, '#c38f65');
    for (const dx of [-5, 5]) {
      const tx = x + dx, z = 12;
      solid.box(park.local(tx, 0.95, z), [1.9, 0.14, 1.9], park.yaw, '#ded2aa');
      solid.box(park.local(tx, 0.5, z), [0.3, 0.9, 0.3], park.yaw, '#83917a');
      glow.box(park.local(tx, 3.85, z), [0.5, 0.18, 0.5], park.yaw, '#e1c18a');
      for (const side of [-1, 1]) {
        const px = tx + side * 1.35;
        solid.box(park.local(px, 0.5, z), [0.65, 0.15, 0.65], park.yaw, '#7d8a76');
        solid.box(park.local(px, 1.05, z), [0.48, 0.68, 0.38], park.yaw, side > 0 ? '#6f867e' : '#a78e73');
        prop('head', 'stone', park.local(px, 1.6, z), [0.2, 0.23, 0.2], 0, '#b59576');
        solid.box(park.local(px - side * 0.35, 1.15, z), [0.7, 0.13, 0.16], park.yaw, '#b6997a');
        for (const leg of [-1, 1]) solid.box(park.local(px, 0.3, z + leg * 0.2), [0.16, 0.6, 0.16], park.yaw, '#3e514c');
      }
      for (let j = 0; j < 8; j++) {
        solid.box(park.local(tx - 0.7 + j * 0.2, 1.05, z), [0.14, 0.04, 0.08], park.yaw, '#f5e9c8');
        solid.box(park.local(tx - 0.7 + j * 0.2, 1.075, z), [0.025, 0.01, 0.025], park.yaw, '#354943');
      }
    }
  }
  roof.dispose();
  const mural = api.makeCanvasTexture(2048, 512, c => {
    c.fillStyle = '#548987'; c.fillRect(0, 0, 2048, 512); c.fillStyle = '#eadcb5'; c.textAlign = 'center'; c.font = 'bold 62px sans-serif'; c.fillText('CUMBRE DE LAS AMÉRICAS', 1024, 75);
    c.font = '32px sans-serif'; c.fillText('SUMMIT OF THE AMERICAS • MIAMI 1994', 1024, 122);
    for (let i = 0; i < 16; i++) {
      const x = 65 + i * 128;
      c.fillStyle = ['#3f5465', '#526558', '#655b59'][i % 3]; c.beginPath(); c.ellipse(x, 475, 65, 120, 0, Math.PI, Math.PI * 2); c.fill();
      c.fillStyle = ['#d1ac88', '#a88063', '#c69b77', '#d0b18c'][i % 4]; c.beginPath(); c.ellipse(x, 275, 45, 72, i % 2 * 0.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = i % 4 ? '#414d49' : '#bab7a1'; c.beginPath(); c.ellipse(x, 220, 44, 24, 0, Math.PI, Math.PI * 2); c.fill();
      c.fillStyle = '#3c504f'; c.fillRect(x - 28, 266, 17, 4); c.fillRect(x + 11, 266, 17, 4); c.fillRect(x - 12, 316, 24, 4);
      c.fillStyle = '#d6b76d'; c.fillRect(x - 56, 455, 112, 45); c.fillStyle = ['#9f5d57', '#507986', '#d6c48b'][i % 3]; c.fillRect(x - 56, 470, 112, 15);
    }
  });
  const muralBatch = new StreetBatch(api, api.fogMaterial(new T.MeshBasicMaterial({ map: mural, vertexColors: true })));
  solid.box(park.local(0, 3, -17.5), [78, 6, 0.5], park.yaw, '#d0bfa0');
  muralBatch.face(park.local(0, 3, -17.2), [77, 5.7], park.yaw, [0, 0, 1, 1]); muralBatch.finish('miami-summit-of-americas-mural');
  const parkSign = { ...park, local: (x, y, z) => park.local(x - 24, y, z) };
  sign(parkSign, 14, 20, 2.7, 18.3, 1.7);
  sign(parkSign, 15, 12, 1.35, 18.3, 0.7);
  for (const x of [-35, -13, 13, 35]) {
    prop('box', 'dark', park.local(x, 1.9, 16.8), [0.12, 3.8, 0.12]);
    prop('head', 'lamp', park.local(x, 3.9, 16.8), [0.3, 0.4, 0.3]);
    prop('trunk', 'stone', park.local(x, 4.2, -11), [1, 8.4, 1], 0, '#8c8067');
    for (let j = 0; j < 7; j++) prop('leaf', 'green', park.local(x, 8.4, -11), [1, 1, 1], j * Math.PI * 2 / 7);
  }
  api.registerLandmark('Domino Park', new T.Vector3(...park.local(-15, 2, 14)));
  const crown = new T.IcosahedronGeometry(1, 0);
  for (const x of [-23, 23]) {
    solid.box(park.local(x, 2.7, -8), [0.4, 5.4, 0.4], park.yaw, '#83765e');
    for (const dx of [-3, 0, 3]) solid.geometry(crown, park.local(x + dx, 6.2, -8), [4, 1.8, 3.2], park.yaw, dx ? '#647b57' : '#b0794d');
  }
  for (let s = 3580; s < 4400; s += 90) {
    const f = frame(s, s % 180 < 90 ? -1 : 1, 23);
    solid.box(f.local(0, 3, 0), [0.35, 6, 0.35], 0, '#7d7760');
    for (const x of [-2.5, 0, 2.5]) solid.geometry(crown, f.local(x, 6.4 + Math.abs(x) * 0.15, 0), [3.1, 1.6, 3.1], 0, x ? '#60775a' : '#a96846');
    const rooster = frame(s + 18, 1, 23);
    solid.geometry(crown, rooster.local(0, 1.3, 0), [0.8, 0.8, 0.45], 0, '#b87c4f');
    solid.geometry(crown, rooster.local(0.5, 2.1, 0), [0.3, 0.55, 0.3], 0, '#bc5c4d');
    solid.geometry(crown, rooster.local(-0.7, 1.5, 0), [0.6, 1.1, 0.25], 0, '#4c817a');
    solid.box(rooster.local(0, 0.3, 0), [1.5, 0.6, 1.2], 0, '#c8b898');
  }
  crown.dispose();
  tile.dispose();
}
