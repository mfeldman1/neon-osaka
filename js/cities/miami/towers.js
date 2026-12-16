import { StreetBatch } from './batch.js';

export function towerKit(api, solid, glow) {
  const T = api.THREE;
  function facade(emissive) {
    return api.makeCanvasTexture(512, 1024, ctx => {
      ctx.fillStyle = emissive ? '#02090c' : '#1c485a'; ctx.fillRect(0, 0, 512, 1024);
      for (let col = 0; col < 16; col++) {
        if (!emissive) {
          const gradient = ctx.createLinearGradient(col * 32, 0, col * 32 + 32, 0);
          gradient.addColorStop(0, '#234e63'); gradient.addColorStop(0.65, col % 5 === 0 ? '#59848d' : '#315e70'); gradient.addColorStop(1, '#163e51');
          ctx.fillStyle = gradient; ctx.fillRect(col * 32, 0, 31, 1024);
        }
        for (let row = 0; row < 32; row++) {
          if ((row * 7 + Math.floor(col / 3) * 13) % 19 < 3) {
            ctx.fillStyle = emissive ? '#6d6953' : '#a8a58b'; ctx.fillRect(col * 32 + 2, row * 32 + 3, 27, 12);
          }
          ctx.fillStyle = emissive ? '#040b0e' : '#153342'; ctx.fillRect(col * 32, row * 32 + 28, 32, 4);
        }
        ctx.fillStyle = emissive ? '#08161b' : '#78959b'; ctx.fillRect(col * 32, 0, 2, 1024);
      }
    });
  }
  const glass = new StreetBatch(api, api.fogMaterial(new T.MeshStandardMaterial({ map: facade(false), emissiveMap: facade(true), emissive: 0xffffff, emissiveIntensity: 0.65, roughness: 0.28, metalness: 0.3, vertexColors: true })));
  function tower(local, yaw, width, depth, height, base = 0, style = 0) {
    solid.box(local(0, base + height / 2, 0), [width, height, depth], yaw, '#214350');
    for (const side of [-1, 1]) {
      glass.face(local(0, base + height / 2, side * (depth / 2 + 0.02)), [width, height], yaw + (side < 0 ? Math.PI : 0), [0, 0, 1, 1]);
      glass.face(local(side * (width / 2 + 0.02), base + height / 2, 0), [depth, height], yaw + side * Math.PI / 2, [0, 0, 1, 1]);
      glow.box(local(side * (width / 2 - 0.5), base + height / 2, depth / 2 + 0.08), [0.13, height, 0.1], yaw, '#6b9fa9');
    }
    solid.box(local(0, base + height + 0.5, 0), [width + 1, 1, depth + 1], yaw, '#89a9ad');
    if (style === 1) {
      for (let j = 0; j < 4; j++) {
        solid.box(local(j * 1.5, base + height + j * 5 + 2, 0), [width - j * 5, 4, depth - j * 3], yaw, '#416879');
        glow.box(local(j * 1.5, base + height + j * 5 + 4, depth / 2 - j * 1.5 + 0.1), [width - j * 5, 0.5, 0.1], yaw, '#c4cfbc');
      }
    } else if (style === 2) {
      const colors = ['#d28193', '#e0ae71', '#cfcd86', '#76bea6', '#6aa9ce', '#9a98d0', '#c293c6'];
      for (let j = 0; j < 7; j++) for (let k = 0; k < 8; k++) {
        const angle = (k + 0.5) / 8 * Math.PI;
        glow.box(local((k - 3.5) * width / 8, base + height + Math.sin(angle) * 12 - j * 1.1, depth / 2 + 0.3), [width / 8 + 0.12, 0.65, 0.18], yaw, colors[j]);
      }
    } else {
      glow.box(local(0, base + height + 1.1, depth / 2), [width, 0.6, 0.15], yaw, '#a8c6c3');
    }
  }
  return { tower, finish: () => glass.finish('miami-glass-towers') };
}
