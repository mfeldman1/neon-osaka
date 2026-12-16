// Whitewashed Balearic frontage, merged into the street kit's chunk LODs.
export function buildIbizaHouse(kit, house, cells) {
  const { mx, mz, nx, nz, W, D, fl, GH, floors, tint: houseTint, d, gCell, shop, top } = house;
  let tint = houseTint;
  const stats = window.__ibzDetailStats ||= { houses: 0, quads: 0, dropped: 0, badNormals: 0, maxProjection: 0 };
  stats.houses++;
  let seed = house.seed;
  const random = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const white = houseTint, ao = houseTint.map(v => v * 0.5);
  const iron = [0.075, 0.09, 0.09], stone = [0.64, 0.57, 0.45];
  let shutter = random() < 0.5 ? [0.075, 0.23, 0.34] : [0.12, 0.25, 0.18];
  const linear = hex => [0,2,4].map(i => {
    const v = parseInt(hex.slice(i,i+2),16)/255;
    return v <= 0.04045 ? v/12.92 : ((v+0.055)/1.055)**2.4;
  });
  const plain = linear('efebe3');
  const plasterTint = cell => {
    const base = linear(cell.includes('ochre') ? 'e7d3b2' : cell.includes('green') ? 'ecdcc0' : cell.startsWith('m_') ? 'f2f1ed' : cell.startsWith('h_') ? 'f3efe6' : cell.startsWith('w_tiny') ? 'f0ece4' : 'efebe3');
    return base.map((v,i) => houseTint[i]*v/plain[i]);
  };
  const modern = ['marina', 'bossa', 'santantoni'].includes(d.id);
  const rustic = ['penya', 'dalt', 'village'].includes(d.id);
  const H = top - fl, half = W / 2;
  const point = ([x, y, z]) => [mx + nz * x + nx * z, fl + y, mz - nx * x + nz * z];
  function quad(mat, points, color, cell = null) {
    const p = points.map(point);
    const a=p[0], b=p[1], c=p[2], e=p[3];
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    const wx=e[0]-a[0], wy=e[1]-a[1], wz=e[2]-a[2];
    const n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx], area=Math.hypot(...n);
    if (area < 1e-8 || Math.hypot(vy*wz-vz*wy,vz*wx-vx*wz,vx*wy-vy*wx) < 1e-8) { stats.dropped++; return; }
    const normal = n.map(v => v / area);
    if (!normal.every(Number.isFinite) || Math.abs(Math.hypot(...normal) - 1) > 1e-6) {
      stats.badNormals++; throw new Error('Ibiza detail: invalid normal');
    }
    stats.maxProjection = Math.max(stats.maxProjection, ...points.map(p => p[2]));
    kit.quad(mat, ...p, normal, [0, 0, 1, 0, 1, 1, 0, 1], color, cell || undefined);
    stats.quads++;
  }
  function front(x0, y0, x1, y1, z, color = tint, mat = 'dfacade', cell = cells.w_plain) {
    quad(mat, [[x0,y0,z], [x1,y0,z], [x1,y1,z], [x0,y1,z]], color, cell);
  }
  function box(x, y, z, w, h, depth, color = white, mat = 'dsolid', angle = 0) {
    const cs = Math.cos(angle), sn = Math.sin(angle);
    const p = (u, v, t) => [x + cs * u + sn * t, y + v, z - sn * u + cs * t];
    const a = -w/2, b = w/2, c = -depth/2, e = depth/2;
    for (const face of [
      [p(a,0,e),p(b,0,e),p(b,h,e),p(a,h,e)],
      [p(b,0,c),p(a,0,c),p(a,h,c),p(b,h,c)],
      [p(b,0,e),p(b,0,c),p(b,h,c),p(b,h,e)],
      [p(a,0,c),p(a,0,e),p(a,h,e),p(a,h,c)],
      [p(a,h,e),p(b,h,e),p(b,h,c),p(a,h,c)],
      [p(a,0,c),p(b,0,c),p(b,0,e),p(a,0,e)],
    ]) quad(mat, face, color, mat === 'dfacade' ? cells.w_plain : null);
  }
  function opening(x0, y0, x1, y1, z, depth, lit, ground = false) {
    const back = z - depth;
    quad('dfacade', [[x0,y0,z],[x0,y0,back],[x0,y1,back],[x0,y1,z]], ao, cells.w_plain);
    quad('dfacade', [[x1,y0,back],[x1,y0,z],[x1,y1,z],[x1,y1,back]], ao, cells.w_plain);
    quad('dfacade', [[x0,y1,z],[x0,y1,back],[x1,y1,back],[x1,y1,z]], ao, cells.w_plain);
    quad('dfacade', [[x0,y0,back],[x0,y0,z],[x1,y0,z],[x1,y0,back]], white, cells.w_plain);
    const glass = lit ? [0.75 + random() * 0.3, 0.46 + random() * 0.18, 0.23] : [0.055,0.10,0.14];
    if (ground) front(x0,y0,x1,y1,back,houseTint,'dfacade',cells[gCell]);
    else front(x0,y0,x1,y1,back,glass,lit ? 'dglow' : 'dgloss', null);
    const w = x1-x0, h = y1-y0, zf = back + 0.045;
    front(x0,y0,x1,y0+0.07,zf+0.035,white,'dsolid',null);
    front(x0,y1-0.07,x1,y1,zf+0.035,white,'dsolid',null);
    for (const x of [x0+0.035,x1-0.035]) front(x-0.0325,y0,x+0.0325,y1,zf+0.035,ground ? iron : white,'dsolid',null);
    box((x0+x1)/2,y0,zf,0.065,h,0.07,ground ? iron : white);
    front(x0,y0+h*0.68,x1,y0+h*0.68+0.055,zf+0.035,white,'dsolid',null);
    if (!ground && lit && random() < 0.4) front(x0+0.08,y0+0.08,x0+w*0.27,y1-0.08,back+0.008,[0.37,0.27,0.19],'dglow',null);
    box((x0+x1)/2,y0-0.09,z+0.08,w+0.25,0.12,0.36,white);
  }
  function roundRoof(x, y, z, radius, height, dome = false) {
    const ring = (r, h) => Array.from({length:8}, (_,i) => [x+Math.cos(i*Math.PI/4)*r,y+h,z+Math.sin(i*Math.PI/4)*r]);
    let lower = ring(radius,0);
    const profiles = dome ? [[radius*0.85,height*0.55],[radius*0.45,height*0.9],[radius*0.18,height]] : [[radius,height]];
    for (const [r,h] of profiles) {
      const upper=ring(r,h);
      for (let i=0;i<8;i++) { const j=(i+1)%8; quad('dsolid',[lower[j],lower[i],upper[i],upper[j]],white); }
      lower=upper;
    }
    for (const ids of [[0,3,2,1],[0,7,4,3],[7,6,5,4]]) quad('dsolid',ids.map(i=>lower[i]),white);
  }
  // A closed shell behind the perforated front; neighbouring gables remain plain.
  const setback = ['penya','dalt'].includes(d.id) && floors > 1 && random() < 0.65 ? 1.5 + random()*1.3 : 0;
  const roofFront = -setback;
  const chamfer = random() < 0.3 ? 0.3 : 0;
  const shell = (y, height, z) => {
    const f = z - chamfer;
    quad('dfacade', [[half,y,f],[half,y,-D],[half,y+height,-D],[half,y+height,f]], tint, cells.w_plain);
    quad('dfacade', [[-half,y,-D],[-half,y,f],[-half,y+height,f],[-half,y+height,-D]], tint, cells.w_plain);
    quad('dfacade', [[half,y,-D],[-half,y,-D],[-half,y+height,-D],[half,y+height,-D]], tint, cells.w_plain);
    if (chamfer) {
      quad('dfacade', [[half-chamfer,y,z],[half,y,f],[half,y+height,f],[half-chamfer,y+height,z]], white, cells.w_plain);
      quad('dfacade', [[-half,y,f],[-half+chamfer,y,z],[-half+chamfer,y+height,z],[-half,y+height,f]], white, cells.w_plain);
    }
    quad('dfacade', [[-half,y+height,z],[half,y+height,z],[half,y+height,-D],[-half,y+height,-D]], tint, cells.w_plain);
  };
  const terraceY = H - 3.2;
  if (setback) { shell(0,terraceY,0); shell(terraceY,3.2,roofFront); }
  else shell(0,H,0);
  const edge = half - chamfer;
  for (let floor = 0; floor <= floors; floor++) {
    const ground = floor === 0, y = ground ? 0 : GH + (floor-1)*3.2;
    const cell = (floor <= (house.upperSplit ?? floors) ? house.upper : house.upper2) || 'w_shut_lit';
    tint = ground ? houseTint : plasterTint(cell);
    shutter = linear(cell.includes('ochre') ? '486f4e' : cell.includes('green') ? '3d6b4a' : '2f6da3');
    const litFraction = cell.includes('dark') ? 0.03 : cell.includes('closed') ? 0.5 : cell === 'w_tiny' ? 0.85 : 0.97;
    const fh = ground ? GH : 3.2, z = setback && floor === floors ? roofFront : 0;
    const bays = Math.max(1, Math.round(W / (ground ? 4 : rustic ? 3.5 : 3.2)));
    const step = (W-2*chamfer)/bays;
    const oh = ground ? (shop ? 2.85 : 2.5) : d.id === 'vara' ? 2.35 : rustic ? 1.5 : 2.1;
    const bottom = y + (ground ? 0.12 : d.id === 'vara' ? 0.28 : 0.65);
    const width = step * (ground && shop ? 0.82 : rustic ? 0.39 : 0.55);
    front(-edge,y,edge,bottom,z);
    front(-edge,bottom+oh,edge,y+fh,z);
    let previous = -edge;
    for (let b = 0; b < bays; b++) {
      const x = -edge + (b+0.5)*step, x0 = x-width/2, x1 = x+width/2;
      front(previous,bottom,x0,bottom+oh,z);
      const closed = ground && gCell === 'g_shutter';
      opening(x0,bottom,x1,bottom+oh,z,ground ? (shop ? 0.8 : 0.45) : rustic ? 0.43 : 0.3, !closed && random()<litFraction,ground);
      if (closed) {
        for (let sy = bottom+0.18; sy < bottom+oh; sy+=0.22) box(x,sy,z-0.39,width,0.035,0.035,[0.36,0.39,0.42]);
      } else if (ground && !shop) {
        box(x1-0.16,bottom+1.1,z-0.29,0.055,0.16,0.07,[0.65,0.48,0.2]);
        if (gCell === 'g_arch') {
          for (let a=0;a<6;a++) {
            const t0=a*Math.PI/6,t1=(a+1)*Math.PI/6,r=width/2;
            quad('dsolid',[[x+Math.cos(t1)*(r+0.16),bottom+oh-0.4+Math.sin(t1)*(r+0.16),z+0.04],[x+Math.cos(t1)*r,bottom+oh-0.4+Math.sin(t1)*r,z+0.04],[x+Math.cos(t0)*r,bottom+oh-0.4+Math.sin(t0)*r,z+0.04],[x+Math.cos(t0)*(r+0.16),bottom+oh-0.4+Math.sin(t0)*(r+0.16),z+0.04]],white);
          }
        }
      }
      if (!ground && !modern) {
        const closed = random() < 0.18, sw = width*0.45;
        for (const side of [-1,1]) {
          const sx = closed ? x+side*width*0.245 : x+side*(width/2+sw/2+0.06);
          const angle = closed ? 0 : side*(0.12+random()*0.35);
          box(sx,bottom,z+0.06,sw,oh,0.075,shutter,'dsolid',angle);
          for (let l=1;l<=5;l++) {
            const y=bottom+oh*l/6, hw=sw*0.425;
            const px=(u,v)=>[sx+Math.cos(angle)*u+Math.sin(angle)*0.055,v,z+0.06-Math.sin(angle)*u+Math.cos(angle)*0.055];
            quad('dsolid',[px(-hw,y),px(hw,y),px(hw,y+0.035),px(-hw,y+0.035)],shutter.map(v=>v*1.3));
          }
        }
      }
      if (!ground && d.id === 'vara') {
        box(x,y+0.05,z+0.37,width+0.5,0.15,0.85,white);
        box(x,y+1.04,z+0.77,width+0.4,0.055,0.05,iron);
        for (let k=0;k<6;k++) box(x-width/2-0.16+k*(width+0.32)/5,y+0.20,z+0.77,0.035,0.85,0.035,iron);
      }
      previous = x1;
    }
    front(previous,bottom,edge,bottom+oh,z);
    box(0,y+fh-0.13,z+0.06,W+0.12,0.13,0.22,white);
    if (!ground && modern) {
      box(0,y+0.02,z+0.39,W*0.94,0.15,0.9,white);
      box(0,y+0.20,z+0.81,W*0.93,0.75,0.06,d.id==='santantoni'?white:[0.29,0.43,0.48],d.id==='santantoni'?'dsolid':'dgloss');
      box(0,y+0.96,z+0.81,W*0.95,0.06,0.08,white);
      if (random()<0.35) {
        box(half-1.0,y+0.18,z+0.24,0.75,0.5,0.38,[0.7,0.71,0.67]);
        front(half-1.30,y+0.26,half-0.70,y+0.59,z+0.44,[0.24,0.27,0.26],'dgloss',null);
      }
    }
  }
  if (d.id==='vara') {
    for (const x of [-half+0.18,half-0.18]) box(x,GH,0.08,0.26,H-GH,0.24,white);
    for (let k=0;k<3;k++) box(0,H-0.28+k*0.14,0.10+k*0.08,W+0.3+k*0.15,0.12,0.35+k*0.12,white);
  }
  if (d.id==='dalt' || d.id==='village') {
    for (let course=0;course<3;course++) {
      for (const x of [-half+0.22,half-0.22]) box(x,course*0.32,0.07,0.46,0.29,0.18,stone);
    }
    // Stone courses are on the piers, not over the ground-floor openings.
    for (const x of [-half+0.20,half-0.20]) for (let y=1;y<H;y+=0.6) box(x,y,0.04,0.35,0.25,0.14,stone);
  }
  // Open parapet ring, with a stepped skyline on the hill-town terraces.
  const roofY = H, parapet = rustic ? 0.65 : 0.45;
  box(0,roofY,roofFront-0.12,W,parapet,0.24,white);
  box(0,roofY,-D+0.12,W,parapet,0.24,white);
  for (const x of [-half+0.12,half-0.12]) box(x,roofY,(roofFront-D)/2,0.24,parapet,D+roofFront,white);
  if (setback) {
    box(0,terraceY+0.05,-0.12,W,0.55,0.24,white);
    box(0,terraceY+0.85,-0.12,W,0.045,0.045,iron);
    for (let x=-half+0.4;x<half;x+=1.2) box(x,terraceY+0.55,-0.12,0.035,0.3,0.035,iron);
  }
  if (rustic && random()<0.5) {
    box(half*0.55,H,-D*0.65,1.5,1.35,1.8,white);
    box(half*0.55,H+1.35,-D*0.65,1.65,0.16,1.95,white);
    box(-half*0.5,H,-D*0.7,0.45,1.7,0.45,white);
    box(-half*0.5,H+1.7,-D*0.7,0.65,0.12,0.65,white);
  } else {
    box(-half*0.45,H,-D*0.55,1.2,0.65,0.9,[0.64,0.66,0.63]);
    box(-half*0.45,H+0.65,-D*0.55,1.25,0.06,0.95,[0.30,0.34,0.34]);
  }
  if (random()<0.4) {
    box(half*0.6,H,-D*0.75,0.035,2.4,0.035,iron);
    for (let y=H+1.8;y<H+2.4;y+=0.25) box(half*0.6,y,-D*0.75,1.2,0.025,0.035,iron);
  }
  if (random()<0.23) roundRoof(half*0.4,H+0.1,-D*0.45,0.55,0.9);
  if (['penya','village'].includes(d.id)) {
    if (random()<0.18) roundRoof(0,H,-D*0.65,1.4,0.8,true);
    if (random()<0.35) {
      const x=-half*0.4, z=-D*0.42;
      box(x,H,z,1.75,0.18,1.5,white);
      quad('dgloss',[[x-0.8,H+0.2,z+0.6],[x+0.8,H+0.2,z+0.6],[x+0.8,H+0.75,z-0.6],[x-0.8,H+0.75,z-0.6]],[0.055,0.14,0.24]);
      box(x,H+0.77,z-0.6,1.8,0.18,0.25,white);
    }
    if (d.id==='village' && random()<0.12) {
      const x0=-half+0.1,x1=half-0.1,z0=-0.3,z1=-D+0.3,ry=H+1.2;
      for (const face of [
        [[x0,H,z0],[x1,H,z0],[x1-1,ry,z0-1], [x0+1,ry,z0-1]],
        [[x1,H,z1],[x0,H,z1],[x0+1,ry,z1+1], [x1-1,ry,z1+1]],
        [[x1,H,z0],[x1,H,z1],[x1-1,ry,z1+1], [x1-1,ry,z0-1]],
        [[x0,H,z1],[x0,H,z0],[x0+1,ry,z0-1], [x0+1,ry,z1+1]],
        [[x0+1,ry,z0-1],[x1-1,ry,z0-1],[x1-1,ry,z1+1],[x0+1,ry,z1+1]],
      ]) quad('dsolid',face,[0.58,0.32,0.19]);
    }
  }
}
