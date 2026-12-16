import { StreetBatch, atlasCell } from './batch.js';
import { towerKit } from './towers.js';

export function buildBay(street) {
  const { api, solid, glow, prop, at } = street, T = api.THREE;
  const kit = towerKit(api, solid, glow);
  const names = ['CARNIVAL', 'ROYAL CARIBBEAN', 'PORTMIAMI', 'MIAMI HEAT', 'FREEDOM TOWER', 'BISCAYNE BAY', '♛', '⚓'];
  const texture = api.makeCanvasTexture(2048, 1024, ctx => {
    ctx.clearRect(0, 0, 2048, 1024);
    names.forEach((name, i) => {
      const x = i % 4 * 512, y = Math.floor(i / 4) * 512;
      ctx.fillStyle = i === 0 || i === 3 ? '#923e3f' : '#29485e'; ctx.fillRect(x, y, 512, 512);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f7e5ba';
      ctx.font = i >= 6 ? '300px sans-serif' : 'bold 61px sans-serif'; ctx.fillText(name, x + 256, y + 256, 485);
      if (i === 1) {
        ctx.lineWidth = 8; ctx.strokeStyle = '#efcc73'; ctx.beginPath(); ctx.moveTo(x + 220, y + 155); ctx.lineTo(x + 292, y + 155); ctx.lineTo(x + 284, y + 114); ctx.lineTo(x + 268, y + 140); ctx.lineTo(x + 256, y + 110); ctx.lineTo(x + 242, y + 140); ctx.lineTo(x + 225, y + 114); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 256, y + 160); ctx.lineTo(x + 256, y + 215); ctx.moveTo(x + 227, y + 184); ctx.quadraticCurveTo(x + 256, y + 237, x + 285, y + 184); ctx.stroke();
      }
    });
  });
  const labels = new StreetBatch(api, api.fogMaterial(new T.MeshBasicMaterial({ map: texture, vertexColors: true })));
  const bannerUV = i => [i % 4 / 4 + 0.002, (1 - Math.floor(i / 4)) / 2 + 214 / 1024, 0.246, 90 / 1024];
  const funnelUV = i => [i % 4 / 4 + 0.002, (1 - Math.floor(i / 4)) / 2 + 202 / 1024, 0.246, (i === 1 ? 220 : 110) / 1024];
  const frame = (s, d, side = 1) => {
    const p = api.track.sample(s, d), yaw = api.track.headingAt(s) + side * Math.PI / 2;
    return { yaw, p, local: (x, y, z) => [p.x + Math.cos(yaw) * x + Math.sin(yaw) * z, y, p.z - Math.sin(yaw) * x + Math.cos(yaw) * z] };
  };
  function palm(local, x, z, height = 9) {
    prop('trunk', 'stone', local(x, height / 2 + 0.8, z), [1, height, 1], 0, '#8a806b');
    for (let j = 0; j < 7; j++) prop('leaf', 'green', local(x, height + 0.8, z), [1, 1, 1], j * Math.PI * 2 / 7);
  }

  const bayCenter = api.track.sample(1680), lights = [];
  for (let s = 1240; s <= 2110; s += 10) for (const side of [-1, 1]) {
    const yaw = api.track.headingAt(s);
    for (const h of [0.65, 1.25]) solid.box(at(s, side * 14.7, h), [0.14, 0.14, 10.4], yaw, '#b6c3bf');
    prop('box', 'stone', at(s, side * 14.7, 0.65), [0.17, 1.3, 0.17], yaw, '#bfc7bf');
    if (s % 30 === 0) {
      prop('box', 'stone', at(s, side * 16.4, 4.7), [0.22, 9.4, 0.22], yaw, '#889892');
      prop('box', 'stone', at(s, side * 15.2, 9.25), [2.7, 0.16, 0.16], yaw, '#a6b8b1');
      prop('box', 'lamp', at(s, side * 14.2, 9.14), [0.7, 0.12, 0.4], yaw);
    }
  }

  function ship(s, d, carnival, length) {
    const { yaw, local } = frame(s, d, 1), width = 43;
    solid.box(local(0, 0.5, 0), [length + 35, 1, 55], yaw, '#566c6b');
    const hull = new T.Shape(); hull.moveTo(-length / 2, -13); hull.lineTo(length / 2 - 17, -17); hull.lineTo(length / 2 + 5, 0); hull.lineTo(length / 2 - 17, 17); hull.lineTo(-length / 2, 14); hull.closePath();
    const geometry = new T.ExtrudeGeometry(hull, { depth: 9, bevelEnabled: false, steps: 1 }); geometry.rotateX(-Math.PI / 2);
    solid.geometry(geometry, local(0, 1.5, 0), [1, 1, 1], yaw, '#e7e9db'); geometry.dispose();
    for (let deck = 0; deck < 14; deck++) {
      const len = length - 12 - Math.max(0, deck - 8) * 19, w = width - deck * 0.9, y = 11 + deck * 2.8;
      solid.box(local(-3, y, 0), [len, 2.5, w], yaw, '#ecebdb');
      solid.face(local(-3, y, w / 2 + 0.03), [len - 3, 1.65], yaw, atlasCell(12));
      glow.box(local(-3, y + 1.17, w / 2 + 0.15), [len - 3, 0.065, 0.1], yaw, '#dfc99e');
      solid.box(local(-3, y + 0.55, w / 2 + 0.2), [len - 3, 0.08, 0.08], yaw, '#7c949a');
      solid.box(local(-3, y + 1.4, 0), [len + 1, 0.18, w + 0.6], yaw, '#f5ecda');
    }
    for (let i = 0; i < 10; i++) {
      solid.box(local(-length * 0.35 + i * length * 0.075, 11.4, 19), [7.4, 1.8, 2.5], yaw, '#d99452');
    }
    solid.box(local(-length * 0.25, 53, 0), [28, 14, 15], yaw, carnival ? '#aa4148' : '#264a6a');
    if (carnival) {
      solid.box(local(-length * 0.25, 60.2, 0), [42, 2.5, 17], yaw, '#c74c51');
      for (const x of [-17, 17]) solid.box(local(-length * 0.25 + x, 63.2, 0), [10, 4.2, 18], yaw, '#ce5a5a');
      solid.box(local(-length * 0.25, 49, 7.6), [28, 3.3, 0.1], yaw, '#34557c');
    }
    labels.face(local(-length * 0.25, 54, 7.8), [27, 10], yaw, funnelUV(carnival ? 0 : 1));
    solid.box(local(length * 0.28, 53, 0), [1, 12, 1], yaw, '#e6dfce');
    labels.face(local(0, 7, 17.2), [length * 0.6, 6], yaw, bannerUV(carnival ? 0 : 1));
    lights.push(local(0, 0, 0));
    return local(0, 24, 0);
  }
  const port = ship(1510, 170, true, 300);
  ship(1810, 225, false, 320);
  ship(2100, 280, true, 285);
  api.registerLandmark('PortMiami', new T.Vector3(...port));

  for (let i = 0; i < 5; i++) {
    const { yaw, local } = frame(1450 + i * 105, 300, 1);
    solid.box(local(0, 1.2, 0), [78, 2.4, 65], yaw, '#4f6462');
    solid.box(local(-22, 26, -5), [2, 52, 2], yaw, '#a7997b');
    solid.box(local(22, 26, -5), [2, 52, 2], yaw, '#a7997b');
    solid.box(local(0, 51, -5), [48, 2, 3], yaw, '#b2a68a');
    solid.box(local(0, 52, 19), [2, 2, 64], yaw, '#b2a68a');
    solid.box(local(0, 35, 42), [0.12, 32, 0.12], yaw, '#7e8c85');
    for (let j = 0; j < 5; j++) solid.box(local(-28 + j * 12, 4.5, -18), [10, 5, 17], yaw, ['#7a8f91', '#9d7663', '#898b6b'][j % 3]);
  }
  for (let i = 0; i < 10; i++) {
    const { yaw, local } = frame(1300 + i * 75, -(125 + i % 3 * 32), -1);
    solid.box(local(0, 0.7, 0), [53, 1.4, 48], yaw, '#9f9c7f');
    solid.box(local(0, 3.8, -5), [23, 6.2, 14], yaw, i % 2 ? '#e6d2b6' : '#d5d4c4');
    solid.box(local(0, 7.2, -5), [25, 0.8, 16], yaw, '#ad806d');
    solid.box(local(0, 1, 12), [16, 0.4, 9], yaw, '#c9c1a4');
    glow.box(local(0, 1.23, 12), [13.5, 0.045, 6.5], yaw, '#3e929b');
    for (const x of [-7, 0, 7]) {
      glow.box(local(x, 3.8, 2.1), [4.4, 3, 0.03], yaw, '#c4ae84');
      solid.box(local(x, 3.8, 2.2), [0.1, 3.2, 0.07], yaw, '#847f6c');
    }
    palm(local, -19, 8, 9); palm(local, 17, -8, 11);
  }

  const downtown = { yaw: 0, local: (x, y, z) => [100 + x * 0.7, y, -1030 + z] };
  solid.box(downtown.local(0, 0.4, -35), [720, 0.8, 410], downtown.yaw, '#687b72');
  for (let i = 0; i < 34; i++) {
    const x = -330 + i % 17 * 42, z = -90 - Math.floor(i / 17) * 105, height = i === 13 ? 300 : i === 5 ? 235 : i === 22 ? 245 : 60 + i * 53 % 220;
    const local = (dx, y, dz) => downtown.local(x + dx, y, z + dz);
    kit.tower(local, 0, i === 13 ? 34 : 18 + i % 3 * 4, 25 + i % 4 * 3, height, 0, i === 8 ? 2 : i === 5 ? 1 : 0);
    if (i < 7) lights.push(local(0, 0, 0));
  }
  const freedom = downtown.local(-100, 0, 65);
  solid.box(downtown.local(-100, 10, 65), [24, 20, 20], downtown.yaw, '#d5bc88');
  for (const [height, width, y] of [[22, 12, 30], [6, 17, 44], [9, 10, 51], [4, 13, 57], [7, 6, 62]]) solid.box(downtown.local(-100, y, 65), [width, height, width], downtown.yaw, '#e0ca99');
  glow.box(downtown.local(-100, 49, 70.1), [6, 5, 0.08], downtown.yaw, '#e0c79b');
  const dome = new T.SphereGeometry(4.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  solid.geometry(dome, downtown.local(-100, 66, 65), [1, 1, 1], 0, '#caa278'); dome.dispose();
  solid.box(downtown.local(-100, 72, 65), [0.5, 5, 0.5], 0, '#d5b784');
  labels.face(downtown.local(-100, 14, 75.1), [21, 4], downtown.yaw, bannerUV(4));
  solid.box(downtown.local(10, 12, 85), [100, 24, 65], downtown.yaw, '#d5d9d2');
  solid.box(downtown.local(10, 25, 85), [108, 3, 69], downtown.yaw, '#b6c2bd');
  labels.face(downtown.local(10, 17, 117.6), [64, 11], downtown.yaw, bannerUV(3));
  api.registerLandmark('Biscayne Bay skyline', new T.Vector3(...freedom).add(new T.Vector3(0, 35, 0)));

  const waterMaterial = api.fogMaterial(new T.ShaderMaterial({
    uniforms: { uTime: api.time, uLights: { value: lights.slice(0, 10).map(p => new T.Vector3(...p)) } },
    vertexShader: 'varying vec3 vBay; void main(){vBay=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vBay,1.0);}',
    fragmentShader: `uniform float uTime; uniform vec3 uLights[10]; varying vec3 vBay;
      void main(){ float ripple=sin(vBay.x*.8+uTime*.5)*sin(vBay.z*.55-uTime*.4);
        vec3 c=vec3(.025,.065,.082)+ripple*.003;
        for(int i=0;i<10;i++){vec2 d=vBay.xz-uLights[i].xz;float streak=exp(-abs(d.x+sin(d.y*.6)*2.3)*.07)*exp(-abs(d.y)*.0035);
          c+=mix(vec3(.30,.58,.65),vec3(.55,.39,.18),mod(float(i),2.))*streak*(.3+.7*pow(max(0.,sin(d.y*2.1+uTime*.6)),5.));}
        gl_FragColor=vec4(c,1.0);}`, side: T.DoubleSide,
  }));
  const water = new T.Mesh(new T.PlaneGeometry(1700, 1200).rotateX(-Math.PI / 2), waterMaterial);
  water.position.set(bayCenter.x + 100, 0.065, bayCenter.z - 130); water.name = 'miami-biscayne-water'; api.scene.add(water);
  labels.finish('miami-bay-brand-signs');
  kit.finish();
}
