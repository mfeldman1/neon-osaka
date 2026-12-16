export function coastalHorizon(api) {
  const T = api.THREE;
  const height = 850, radius = 2100;
  const texture = api.makeCanvasTexture(2048, 512, ctx => {
    const hor = new T.Color(...api.theme.sky.hor), mid = new T.Color(...api.theme.sky.mid);
    const zen = new T.Color(...api.theme.sky.zen), col = new T.Color();
    for (let row = 0; row < 512; row++) {
      const y = (1 - row / 512) * height, direction = y / Math.hypot(y, radius);
      col.copy(hor).lerp(mid, T.MathUtils.smoothstep(direction, -0.02, 0.18));
      col.lerp(zen, T.MathUtils.smoothstep(direction, 0.15, 0.65));
      ctx.globalAlpha = T.MathUtils.smoothstep(row, 0, 190);
      ctx.fillStyle = col.getStyle(); ctx.fillRect(0, row, 2048, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#273b3d'; ctx.fillRect(0, 509, 2048, 3);
    for (let i = 0; i < 96; i++) {
      const x = i * 22, y = 502 - i * 7 % 8;
      ctx.strokeStyle = '#304a47'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, 512); ctx.lineTo(x + 1, y); ctx.stroke();
      for (let j = 0; j < 5; j++) {
        const a = j / 5 * Math.PI;
        ctx.beginPath(); ctx.moveTo(x + 1, y);
        ctx.quadraticCurveTo(x + Math.cos(a) * 5, y - 3, x + Math.cos(a) * 7, y + Math.sin(a) * 3); ctx.stroke();
      }
    }
  });
  texture.wrapS = T.RepeatWrapping;
  const geometry = new T.CylinderGeometry(radius, radius, height, 128, 1, true);
  geometry.translate(0, height / 2 - 5, 0);
  const material = api.fogMaterial(new T.MeshBasicMaterial({ map: texture, transparent: true, side: T.BackSide, depthWrite: false }));
  material.fog = false;
  const horizon = new T.Mesh(geometry, material);
  horizon.name = 'miami-coastal-horizon'; horizon.position.set(80, 0, -400); horizon.renderOrder = -7;
  api.scene.add(horizon);
}
