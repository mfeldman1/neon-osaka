import { Builder, edge, panel, polygon } from '../geometry.js';

const CHUNK_LENGTH = 145;
const WHITE = [1, 1, 1];
const ATLAS = [-1, 0, 0];
const DISTANT_GLASS = [-4, 0, 0];
const PALM_SHADOW = [0.055, 0.073, 0.074];
const MORTAR = [0.33, 0.43, 0.43];
const GLASS = [0.09, 0.22, 0.29];
const FRAME = [0.37, 0.51, 0.53];
const WARM = [-2.57, 0.32, 0.13];
const DARK = [-2.015, 0.027, 0.039];

class MiamiBuilder extends Builder {
  vertex(p, ...args) {
    super.vertex([p[0], this.b.y + p[1], p[2]], ...args);
  }
}

function material(api, source) {
  const mat = new api.THREE.MeshStandardMaterial({
    map: source.map, emissiveMap: source.emissiveMap, emissive: 0xffffff,
    vertexColors: true, roughness: 0.82, metalness: 0.16,
  });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 windowLight; varying vec3 vFrontage;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrontage = windowLight;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFrontage;')
      .replace('#include <map_fragment>', `
        if (vFrontage.r < -0.5 && vFrontage.r > -1.5) diffuseColor *= texture2D(map, vMapUv);
        float roomLight = 0.0;
        if (vFrontage.r < -3.5) {
          vec2 cell = vMapUv / vec2(2.25, 3.55);
          vec2 f = fract(cell);
          float pane = step(0.05,f.x) * step(f.x,0.95) * step(0.13,f.y) * step(f.y,0.88);
          float room = fract(sin(dot(floor(cell),vec2(127.1,311.7))) * 43758.5453);
          diffuseColor.rgb *= mix(0.68, 1.03 + 0.25 * f.x, pane);
          roomLight = pane * step(0.86,room);
        }`)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        if (vFrontage.r < -1.5) roughnessFactor = 0.23;`)
      .replace('#include <emissivemap_fragment>', `
        totalEmissiveRadiance = diffuseColor.rgb * 0.11;
        if (vFrontage.r < -0.5 && vFrontage.r > -1.5)
          totalEmissiveRadiance += texture2D(emissiveMap, vEmissiveMapUv).rgb * 0.74;
        else if (vFrontage.r < -3.5) totalEmissiveRadiance += roomLight * vec3(0.26,0.21,0.13);
        else if (vFrontage.r < -1.5) totalEmissiveRadiance += vec3(-vFrontage.r-2.0,vFrontage.gb);
        else totalEmissiveRadiance += vFrontage;`);
  };
  mat.customProgramCacheKey = () => 'miami-frontage';
  return api.fogMaterial(mat);
}

export function createMiamiDetail(api, source) {
  const chunks = new Map(), stats = { buildings: 0, triangles: 0, droppedTriangles: 0, clearanceChecks: 0 };
  const mat = material(api, source);
  function add(b, render) {
    const radius = Math.hypot(b.w, b.d) * 0.55;
    if (!api.clearOfTrack(b.x, b.z, radius)) return false;
    const id = Math.floor(b.s / CHUNK_LENGTH);
    let chunk = chunks.get(id);
    if (!chunk) {
      const origin = api.track.sample((id + 0.5) * CHUNK_LENGTH);
      origin.y = 0;
      chunk = { origin, near: new MiamiBuilder(stats), far: new MiamiBuilder(stats) };
      chunks.set(id, chunk);
    }
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const clear = (e, u0, u1, outset) => {
      const spans = Math.max(1, Math.ceil((u1-u0) / 2));
      const step = (u1-u0) / spans;
      for (let i = 0; i < spans; i++) {
        const [x, , z] = e.point(u0 + (i+0.5)*step, 0, -outset/2);
        stats.clearanceChecks++;
        if (!api.clearOfTrack(b.x+c*x+s*z, b.z-s*x+c*z, Math.hypot(step/2, outset/2))) return false;
      }
      return true;
    };
    for (const [builder, far] of [[chunk.near, false], [chunk.far, true]]) {
      builder.place(b, chunk.origin);
      render(builder, b, far, clear);
    }
    stats.buildings++;
    return true;
  }
  return {
    deco: b => add({ ...b, tint: new api.THREE.Color(b.color).toArray() }, deco),
    brickell: b => add(b, brickell),
    neighborhood: b => add({ ...b, tint: new api.THREE.Color(b.color).toArray() }, neighborhood),
    finish() {
      const group = new api.THREE.Group();
      group.name = 'miami-detailed-buildings';
      group.userData.miamiDetail = stats;
      for (const [id, { origin, near, far }] of chunks) {
        const close = near.finish(mat, `miami-frontage-near-${id}`);
        const distant = far.finish(mat, `miami-frontage-far-${id}`);
        if (!close && !distant) continue;
        const lod = new api.THREE.LOD();
        lod.position.copy(origin);
        lod.addLevel(close || new api.THREE.Group(), 0);
        lod.addLevel(distant || new api.THREE.Group(), 250, 0.12);
        group.add(lod);
      }
      api.scene.add(group);
    },
  };
}

function atlas(g, e, u0, u1, y0, y1, inset, cell, x0, x1, from, to) {
  const x = cell % 4 * 512, y = Math.floor(cell / 4) * 512;
  const first = g.uv.length;
  panel(g, e, u0, u1, y0, y1, inset, WHITE, ATLAS);
  if (g.uv.length !== first) g.uv.data.set([
    (x+x1)/2048, 1-(y+to)/2048, (x+x0)/2048, 1-(y+to)/2048,
    (x+x0)/2048, 1-(y+from)/2048, (x+x1)/2048, 1-(y+from)/2048,
  ], first);
}

function solid(g, e, u0, u1, y0, y1, from, to, tint, ends = true) {
  const a = e.point(u0,y0,from), b = e.point(u1,y0,from), c = e.point(u1,y1,from), d = e.point(u0,y1,from);
  const A = e.point(u0,y0,to), B = e.point(u1,y0,to), C = e.point(u1,y1,to), D = e.point(u0,y1,to);
  const w = u1-u0, h = y1-y0, depth = Math.abs(to-from), [nx,nz] = e.n;
  const dir = Math.sign(to-from), shade = tint.map(v => v * (dir > 0 ? 0.49 : 0.64));
  g.quad(a,b,B,A,[0,dir,0],w,depth,shade);
  g.quad(d,c,C,D,[0,-dir,0],w,depth,tint);
  if (ends) {
    g.quad(a,A,D,d,[-nz*dir,0,nx*dir],depth,h,shade);
    g.quad(b,B,C,c,[nz*dir,0,-nx*dir],depth,h,shade);
  }
}

function ledge(g, e, u0, u1, y, height, depth, tint) {
  solid(g,e,u0,u1,y,y+height,0,-depth,tint);
  panel(g,e,u0,u1,y,y+height,-depth,tint);
}

function row(g, e, y0, y1, count, options) {
  const { tint, glass = GLASS, margin, sill, head, inset, seed, hotel, trim = FRAME } = options;
  const l = e.length, pitch = l/count, bottom = y0+sill, top = y1-head;
  panel(g,e,0,l,y0,bottom,0,tint);
  panel(g,e,0,l,top,y1,0,tint);
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const a = i*pitch+margin, b = (i+1)*pitch-margin, mid = (a+b)/2;
    panel(g,e,cursor,a,bottom,top,0,tint);
    solid(g,e,a,b,bottom,top,0,inset,trim);
    const lit = hotel ? (i+seed)%4 !== 0 : (i*7+seed*13)%17 < 6;
    const light = lit ? WARM : DARK;
    const pane = light === DARK ? glass : glass.map((c,j) => c + [0.17,0.10,0.018][j]);
    panel(g,e,a,b,bottom,top,inset,pane,light);
    solid(g,e,mid-0.036,mid+0.036,bottom,top,inset,inset-0.048,trim);
    panel(g,e,mid-0.036,mid+0.036,bottom,top,inset-0.048,trim);
    cursor = b;
  }
  panel(g,e,cursor,l,bottom,top,0,tint);
}

function porthole(g, e, u, y, r) {
  const [nx,nz] = e.n, n = [nx,0,nz];
  for (let j = 0; j < 12; j++) {
    const pt = (k, radius, inset) => e.point(u+Math.cos(k*Math.PI/6)*radius,y+Math.sin(k*Math.PI/6)*radius,inset);
    const a = pt(j,r,-0.11), b = pt(j+1,r,-0.11), c = pt(j+1,r*0.72,-0.11), d = pt(j,r*0.72,-0.11);
    g.quad(a,b,c,d,n,1,1,MORTAR);
    const i = pt(j,r*0.72,-0.03), k = pt(j+1,r*0.72,-0.03);
    const ang = (j+0.5)*Math.PI/6;
    g.quad(d,c,k,i,[nz*Math.cos(ang),-Math.sin(ang),-nx*Math.cos(ang)],1,1,PALM_SHADOW);
    g.triangle(e.point(u,y,-0.03),i,k,n,[[0,0],[1,0],[0,1]],GLASS,[-2.075,0.16,0.18]);
  }
}

function roof(g, w, d, h, seed) {
  const air = [0.39,0.45,0.45], grille = [0.10,0.14,0.15];
  for (const x of [-w*0.24, w*0.26]) {
    g.box(x,h+0.45,-d*0.13,1.8,0.9,1.3,air);
    for (const z of [-0.39,-0.13,0.13,0.39]) g.box(x,h+0.92,-d*0.13+z,1.44,0.04,0.08,grille);
  }
  const x = w*0.18, z = d*0.24;
  for (const dx of [-0.69,0.69]) g.box(x+dx,h+0.45,z,0.11,0.9,1.15,grille);
  const tank = polygon(1.9,1.56,0.37,x).map(p => [p[0],p[1]+z]);
  for (let i = 0; i < tank.length; i++) {
    const e = edge(tank[i],tank[(i+1)%tank.length]);
    panel(g,e,0,e.length,h+0.75,h+2.05,0,air);
    panel(g,e,0,e.length,h+0.96,h+1.08,-0.015,grille);
  }
  g.cap(tank,h+2.05,air);
  if (seed % 3 !== 1) {
    g.box(-w*0.25,h+1.85,d*0.25,0.12,3.7,0.12,air);
    g.box(-w*0.25,h+2.9,d*0.25,1.75,0.07,0.09,air);
  }
  const railWidth = w*0.78, railZ = d*0.4;
  g.box(0,h+0.92,railZ,railWidth,0.068,0.075,air);
  for (let i = 0; i <= 6; i++) g.box((i/6-0.5)*railWidth,h+0.46,railZ,0.07,0.92,0.075,air);
}

function deco(g, b, far, clear) {
  const { w, d, h, tint, cell, index, collins, ground, crown, arcade } = b;
  const hotel = cell < 8 && !collins, kiosk = h < 5;
  const finish = collins ? [0.028,0.046,0.057] : tint;
  const coping = collins ? [0.79,0.81,0.72] : newTint(tint, 0.55);
  const cream = [0.82,0.70,0.49], glass = [0.012,0.028,0.041];
  const body = polygon(w-0.22,d,kiosk ? 0.38 : 0.68);
  for (let k = 0; k < body.length; k++) {
    const e = edge(body[k],body[(k+1)%body.length]);
    if (k !== 4) panel(g,e,0,e.length,0,h,0,finish);
  }
  g.cap(body,h,finish.map(c => c*0.58));
  const e = edge(body[4],body[5]), l = e.length;
  panel(g,e,0,l,0,arcade,0.35,cream);
  panel(g,e,0,l,arcade,ground,0,cream);
  solid(g,e,0,l,0,arcade,0,0.35,cream);
  if (hotel) panel(g,e,0,l,crown,h,0,tint);
  if (far) {
    if (hotel) atlas(g,e,0,l,ground,crown,0,cell,3.072,424.96,63.775,365.27);
    if (collins) atlas(g,e,0,l,ground,crown,0,12,3.072,424.96,3.072,508.928);
  } else {
    for (let i = 1; i <= (hotel ? 5 : 4); i++) {
      const u = hotel ? (1-(69*i+1-3.072)/421.888)*w-(w-l)/2 : l*i/5;
      if (clear(e,u-0.095,u+0.095,0.58)) {
        solid(g,e,u-0.095,u+0.095,0.08,arcade,0.34,-0.58,cream);
        panel(g,e,u-0.095,u+0.095,0.08,arcade,-0.58,cream);
      }
    }
    for (const [a,c] of [[0.13,0.41],[0.46,0.87]]) {
      if (!kiosk && clear(e,l*a,l*c,1.68)) {
        ledge(g,e,l*a,l*c,ground+0.04,0.22,1.68,index%2 ? [0.27,0.49,0.40] : [0.51,0.21,0.24]);
        for (let i = 0; i < 4; i++) {
          const u = l*(a+i*(c-a)/4);
          ledge(g,e,u,u+l*(c-a)/8,ground+0.26,0.045,1.68,cream);
        }
      }
    }
    if (!kiosk) {
      const floors = hotel ? 3 : Math.round((crown-ground)/3.05);
      const stride = (crown-ground)/floors, count = hotel ? 5 : 8;
      const pitch = l/count, margin = hotel ? pitch*0.2 : pitch*0.14;
      for (let f = 0; f < floors; f++) {
        const a = ground+f*stride, top = a+stride;
        row(g,e,a,top,count,{tint:finish,glass,margin,sill:stride*0.18,head:stride*0.22,
          inset:hotel ? 0.66+0.18*f : 0.79,seed:hotel ? cell+f : index+f*5,hotel});
        if (hotel) {
          for (let i = 0; i < count; i++) {
            const x = i*pitch+margin-0.25, end = (i+1)*pitch-margin+0.25;
            if (!clear(e,x,end,1.19)) continue;
            const y = top-stride*0.21;
            ledge(g,e,x,end,y,0.22,1.19,coping);
            ledge(g,e,x+0.15,end-0.15,y+0.22,0.14,0.91,tint);
            panel(g,e,x+0.12,end-0.12,y+0.05,y+0.125,-1.201,tint,b.neon);
          }
        } else if (clear(e,0.24,l-0.24,1.86)) {
          const out = f%3 === index%3 ? 1.86 : 1.18;
          ledge(g,e,0.24,l-0.24,a+0.12,0.29,out,coping);
          if (out > 1.2) {
            panel(g,e,0.25,l-0.25,a+0.41,a+0.96,-1.74,[0.095,0.26,0.31],[-2.02,0.085,0.10]);
            panel(g,e,0.25,l-0.25,a+0.90,a+0.99,-1.77,coping);
            panel(g,e,0.32,l-0.32,a+0.18,a+0.255,-1.873,coping,b.neon);
          }
        }
      }
      if (hotel) {
        for (const u of [l*0.09,l*0.91]) porthole(g,e,u,(crown+h)/2,Math.min(0.72,(h-crown)*0.49));
      } else {
        for (const u of [l*0.06,l*0.94]) porthole(g,e,u,ground+1.2,0.65);
      }
      for (const u of [l*0.035,l*0.965]) {
        if (!clear(e,u-0.17,u+0.17,0.91)) continue;
        ledge(g,e,u-0.17,u+0.17,ground+0.24,crown-ground-0.27,0.91,coping);
        panel(g,e,u-0.047,u+0.047,ground+0.37,crown-0.24,-0.923,tint,b.neon);
      }
      for (const u of [l*0.106,l*0.894]) {
        const height = Math.min(2.25,(crown-ground)*0.36), bottom = ground+0.25, half = 0.31;
        if (!clear(e,u-half,u+half,0.24)) continue;
        ledge(g,e,u-half,u+half,bottom,height,0.24,[0.19,0.46,0.48]);
        for (let i = 0; i < 5; i++) for (const x of [-0.15,0.15]) {
          const y = bottom + (i+0.12)*height/5;
          panel(g,e,u+x-0.13,u+x+0.13,y,y+height*0.15,-0.255,[0.30,0.65,0.66],[-2.06,0.17,0.16]);
        }
      }
    }
  }
  if (clear(e,0,l,0.66)) {
    ledge(g,e,0,l,h+0.02,0.34,0.66,coping);
    panel(g,e,0,l,h+0.085,h+0.18,-0.674,tint,b.neon);
  }
  if (!kiosk) {
    const crownWidth = w*(index%3 === 0 ? 0.58 : 0.38), tower = index%3 !== 1;
    const stair = polygon(crownWidth,2.35,0.41);
    for (let k = 0; k < stair.length; k++) {
      const a = stair[k], c = stair[(k+1)%stair.length];
      const front = edge([a[0],a[1]+d/2-2.12],[c[0],c[1]+d/2-2.12]);
      panel(g,front,0,front.length,h,h+1.18,0,k%2 ? coping : tint);
      if (k === 4) panel(g,front,0,front.length,h+0.97,h+1.09,-0.025,tint,b.neon);
    }
    g.box(0,h+1.19,d/2-2.12,crownWidth,0.11,2.35,coping);
    if (tower) {
      g.box(0,h+1.77,d/2-2.62,crownWidth*0.53,1.06,1.4,coping);
      g.box(0,h+2.34,d/2-2.62,crownWidth*0.57,0.13,1.49,tint,b.neon.map(x => x*0.32));
    }
    if (!far) roof(g,w,d,h,index);
  }
}

function neighborhood(g, b, far, clear) {
  const { w, d, h, index, tint, havana } = b;
  const facade = edge([w/2,d/2],[-w/2,d/2]), l = facade.length;
  if (!havana) {
    if (!far && clear(facade,l*0.21,l*0.50,1.05)) {
      ledge(g,facade,l*0.21,l*0.50,3.44,0.26,1.05,[0.21,0.32,0.34]);
      panel(g,facade,l*0.23,l*0.48,3.45,3.49,-1.06,FRAME,[0.27,0.15,0.07]);
    }
    return;
  }
  // Original neighborhood atlases supply the storefront art at the back of the arcade.
  const depth = 0.61, trim = newTint(tint,0.36);
  solid(g,facade,0,l,0.26,4.41,0,-depth,tint);
  panel(g,facade,0,l,0.15,0.26,-depth,tint);
  panel(g,facade,0,l,4.41,4.58,-depth,trim);
  for (let i = 0; i <= 6; i++) {
    const u = 0.12+(l-0.24)*i/6;
    ledge(g,facade,u-0.065,u+0.065,0.26,4.15,depth,trim);
  }
  if (!far && index%3 !== 1) roof(g,w,d,h,index);
}

function newTint(tint, white) {
  return tint.map((v,i) => v*(1-white)+[0.96,0.89,0.76][i]*white);
}

function brickell(g, b, far, clear) {
  const { w, d, h, index, side, style } = b;
  const floorY = 8, crownY = floorY+h;
  const belt = [0.28,0.43,0.47], concrete = [0.47,0.60,0.60];
  const stepY = crownY - (index%3 === 0 ? 17 : 10);
  for (const [bottom,top,inset] of [[floorY,stepY,0],[stepY,crownY,1.18]]) {
    const body = polygon(w-inset*2,d-inset*2,1.1);
    for (let k = 0; k < body.length; k++) {
      const e = edge(body[k],body[(k+1)%body.length]), l = e.length;
      if (k%2 !== 0) { panel(g,e,0,l,bottom,top,0,belt); continue; }
      const exposed = k === 0 || k === 4 || k === (side > 0 ? 2 : 6);
      if (far || !exposed) {
        panel(g,e,0,l,bottom,top,0,GLASS,DISTANT_GLASS);
      } else {
        const floors = Math.max(1,Math.round((top-bottom)/3.7));
        const stride = (top-bottom)/floors;
        const detailedFloors = inset || !exposed ? 0 : Math.min(17, floors);
        if (detailedFloors < floors) panel(g,e,0,l,bottom+detailedFloors*stride,top,0,GLASS,DISTANT_GLASS);
        for (let f = 0; f < floors; f++) {
          const y = bottom+f*stride;
          if (f < detailedFloors) row(g,e,y,y+stride,6,{tint:belt,glass:GLASS, margin:0.10,sill:0.31,head:0.27,inset:0.21,seed:index+f*7,trim:FRAME});
          if (f%3 === 0 && clear(e,0,l,0.82)) ledge(g,e,0,l,y,0.26,0.82,concrete);
          if (index%3 === 0 && f%6 === 2 && clear(e,l*0.12,l*0.88,1.37)) {
            ledge(g,e,l*0.12,l*0.88,y+0.26,0.19,1.37,concrete);
            panel(g,e,l*0.12,l*0.88,y+0.45,y+1.46,-1.32,[0.20,0.36,0.42],[-2.04,0.08,0.095]);
            panel(g,e,l*0.12,l*0.88,y+1.43,y+1.50,-1.34,FRAME);
          }
        }
      }
      if (clear(e,0,l,0.38)) {
        ledge(g,e,0,l,top-0.28,0.42,0.38,concrete);
        if (!far) panel(g,e,0,l,top-0.15,top-0.046,-0.391,FRAME,[0.055,0.16,0.18]);
      }
    }
    g.cap(body,top,belt);
  }
  if (style === 1) {
    for (let j = 0; j < 4; j++) {
      const roofW = w-3-j*4, roofD = d-3-j*3;
      g.box(j*0.75,crownY+j*3.1+1.55,0,roofW,3.1,roofD,belt);
      g.box(j*0.75,crownY+j*3.1+2.95,roofD/2+0.035,roofW,0.13,0.08,concrete,[0.21,0.26,0.22]);
    }
  }
  if (!far) roof(g,w*(style ? 0.36 : 0.79),d*(style ? 0.47 : 0.79),crownY+(style ? 12.4 : 0),index);
}
