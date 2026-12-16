import { Builder, edge, panel, polygon } from '../geometry.js';
import { mulberry32 } from '../../util.js';
import { SIGN, signUV, tokyoMaterial } from './tokyo-surface.js';

const CHUNK_METRES = 105;
const DETAIL_METRES = 245;
const STEEL = [0.095, 0.118, 0.145], DARK = [0.023, 0.027, 0.034];
const SHADOW = [0.028, 0.031, 0.037], FRAME = [0.115, 0.130, 0.142];
const STRIP = [[0.09,0.54,0.39], [0.74,0.12,0.35], [0.73,0.28,0.14], [0.27,0.24,0.73]];
const UP = [0, 1, 0], DOWN = [0, -1, 0];
const scale = (color, power) => color.map(c => c * power);
const normal = e => [e.n[0], 0, e.n[1]];
const along = e => [-e.n[1], 0, e.n[0]];
const faces = poly => poly.map((p, i) => edge(p, poly[(i + 1) % poly.length]));

function mapped(builder, a, b, c, d, n, tint, light, [u0, v0, u1, v1]) {
  const start = builder.uv.length;
  builder.quad(a, b, c, d, n, 1, 1, tint, light);
  if (builder.uv.length !== start) builder.uv.data.set([u0,v0,u1,v0,u1,v1,u0,v1], start);
}

// Cross-section used for mullions, projections and beams. The back face is
// omitted: either it meets the wall or the adjacent pane closes it.
function profile(builder, e, l, r, lo, hi, outer, inner, color, glow) {
  const p = (u, y, inset) => e.point(u, y, inset);
  panel(builder, e, l, r, lo, hi, outer, color, glow);
  builder.quad(p(l,hi,outer),p(r,hi,outer),p(r,hi,inner),p(l,hi,inner),UP,r-l,inner-outer,color,glow);
  builder.quad(p(l,lo,outer),p(r,lo,outer),p(r,lo,inner),p(l,lo,inner),DOWN,r-l,inner-outer,scale(color,0.48));
  builder.quad(p(l,lo,outer),p(l,hi,outer),p(l,hi,inner),p(l,lo,inner),scale(along(e),-1),hi-lo,inner-outer,SHADOW);
  builder.quad(p(r,lo,outer),p(r,hi,outer),p(r,hi,inner),p(r,lo,inner),along(e),hi-lo,inner-outer,color);
}

function clearProjection(api, b, e, l, r, depth) {
  const p = e.point((l+r)/2, 0, -depth/2);
  const c = Math.cos(b.rot), s = Math.sin(b.rot);
  return api.clearOfTrack(b.x+c*p[0]+s*p[2], b.z-s*p[0]+c*p[2], Math.hypot((r-l)/2,depth/2));
}

function glass(out, e, l, r, lo, hi, recess, seed, power) {
  mapped(out,e.point(l,lo,recess),e.point(r,lo,recess),e.point(r,hi,recess),e.point(l,hi,recess),
    normal(e),STEEL,[-2,seed,power],[0,0,1,1]);
}

function storefrontGlass(out, e, l, r, lo, hi, recess, tenant, bay, display) {
  mapped(out,e.point(l,lo,recess),e.point(r,lo,recess),e.point(r,hi,recess),e.point(l,hi,recess),
    normal(e),STEEL,[-4,tenant+0.05+(bay%9)*0.09,display?1:0],[0,0,1,1]);
}

function reveal(out, e, l, r, lo, hi, recess, sill) {
  out.quad(e.point(l,lo),e.point(r,lo),e.point(r,lo,recess),e.point(l,lo,recess),UP,r-l,recess,sill);
  out.quad(e.point(l,hi),e.point(r,hi),e.point(r,hi,recess),e.point(l,hi,recess),DOWN,r-l,recess,SHADOW);
}

function upperWall(out, e, lo, hi, spec, seed) {
  if (hi-lo < 0.01) return;
  mapped(out,e.point(0,lo),e.point(e.length,lo),e.point(e.length,hi),e.point(0,hi),
    normal(e),spec.wall,[-1,spec.kind,seed],[seed*11,lo,e.length+seed*11,hi]);
}

function floor(out, api, b, e, bottom, height, spec, row, rng, front) {
  const { kind, wall } = spec, office = kind === 0;
  const sill = bottom + height*(office ? 0.15 : 0.26);
  const head = bottom + height*(office ? 0.88 : 0.87);
  const pitch = [2.2, 3.35, 4.2][kind], recess = office ? 0.31 : 0.65;
  const bays = Math.max(1, Math.round(e.length / pitch)), span = e.length / bays;
  const pier = Math.min(span*0.28, office ? 0.13 : kind === 1 ? 0.48 : 0.32);
  panel(out,e,0,e.length,bottom,sill,0,scale(wall,0.85));
  panel(out,e,0,e.length,head,bottom+height,0,wall);
  for (let i = 0; i < bays; i++) {
    const l = i * span, r = l + span, left = l+pier/2, right = r-pier/2;
    if (i === 0) profile(out,e,l,left,sill,head,0,recess,office?STEEL:wall);
    profile(out,e,right,i===bays-1?r:r+pier/2,sill,head,0,recess,office?STEEL:wall);
    reveal(out,e,left,right,sill,head,recess,FRAME);
    const seed = rng(), power = seed > 0.48 ? 0.15+0.39*rng() : 0;
    glass(out,e,left,right,sill,head,recess,seed,power);
    if (kind !== 0) panel(out,e,(l+r)/2-0.035,(l+r)/2+0.035,sill,head,recess-0.025,DARK);
  }
  profile(out,e,0,e.length,bottom+height-0.19,bottom+height-0.03,-0.14,0,kind===0?STEEL:wall);

  if (kind === 1 && row % 3 === 1) {
    const r = e.length-0.42, l = Math.max(0.42,r-8), depth = front ? 1.0 : 0.85;
    if (!clearProjection(api,b,e,l,r,depth)) return;
    profile(out,e,l,r,bottom+0.19,bottom+0.43,-depth,0,wall);
    panel(out,e,l,r,bottom+0.43,bottom+1.32,-depth,[0.053,0.082,0.103]);
    profile(out,e,l,r,bottom+1.32,bottom+1.42,-depth-0.03,-depth+0.04,FRAME);
    for (let x=l+0.07;x+0.06<r;x+=1.04) panel(out,e,x,x+0.06,bottom+0.44,bottom+1.32,-depth-0.012,FRAME);
  }
}

function adPanel(out, e, l, r, y, h, depth, i) {
  mapped(out,e.point(l,y,depth),e.point(r,y,depth),e.point(r,y+h,depth),e.point(l,y+h,depth),normal(e),FRAME,SIGN,signUV(i));
}

function bladeSigns(out, api, b, e, x, y, depth, count, seed) {
  if (!clearProjection(api,b,e,x-0.15,x+0.15,depth)) return;
  const base = e.point(x,0,-0.13), tip = e.point(x,0,-depth);
  const sign = edge([base[0],base[2]],[tip[0],tip[2]]);
  const back = edge([tip[0],tip[2]],[base[0],base[2]]);
  const width = sign.length, height = count * 1.04 + 0.18;
  profile(out,sign,0,width,y,y+height,-0.14,0.14,DARK);
  for (let i=0;i<count;i++) {
    const index = 2 + ((seed + i*5) % 6), rowY = y+0.09+i*1.04;
    adPanel(out,sign,0.06,width-0.06,rowY,0.96,-0.15,index);
    adPanel(out,back,0.06,width-0.06,rowY,0.96,-0.15,index);
  }
}

function shops(out, api, b, e, y, spec, seed, detailed) {
  const units = Math.max(1, Math.min(3, Math.round(e.length/8.2)));
  const span = e.length/units;
  const recess = detailed ? 0.88 : 0.0;
  const head = y+3.55, sill = y+0.18;
  panel(out,e,0,e.length,y,sill,0,STEEL);
  panel(out,e,0,e.length,head,y+4.8,0,STEEL);
  for (let i=0;i<units;i++) {
    const start=i*span, end=start+span, l=start+0.28, r=end-0.28;
    const tenant = (seed + i*3) % 8;
    const trim = STRIP[tenant%STRIP.length];
    if (!detailed) {
      panel(out,e,start,l,sill,head,0,STEEL);
      panel(out,e,r,end,sill,head,0,STEEL);
      glass(out,e,l,r,sill,head,0,tenant*0.118,0.38);
      adPanel(out,e,l+0.08,r-0.08,y+3.76,0.85,-0.012,tenant);
      continue;
    }
    profile(out,e,start,l,sill,head,0,recess,STEEL);
    profile(out,e,r,end,sill,head,0,recess,STEEL);
    reveal(out,e,l,r,sill,head,recess,FRAME);
    const doors = Math.max(2,Math.round((r-l)/1.6)), step = (r-l)/doors;
    for (let j=0;j<doors;j++) {
      const a=l+j*step, c=a+step;
      storefrontGlass(out,e,a+0.038,c-0.038,sill,head,recess,tenant,j,j!==1);
      panel(out,e,a,a+0.038,sill,head,recess-0.02,DARK);
      if (j === 1) panel(out,e,c-0.19,c-0.12,y+0.96,y+1.32,recess-0.045,FRAME);
      else panel(out,e,a+0.06,c-0.06,y+0.28,y+0.47,recess-0.04,STEEL);
    }
    profile(out,e,l,r,y+3.70,y+4.67,-0.12,0,DARK);
    adPanel(out,e,l+0.08,r-0.08,y+3.76,0.85,-0.128,tenant);
    const depth = tenant===1 ? 1.48 : 1.18;
    if (clearProjection(api,b,e,l,r,depth)) {
      profile(out,e,l,r,head-0.20,head-0.02,-depth,0,STEEL);
      panel(out,e,l+0.04,r-0.04,head-0.17,head-0.055,-depth-0.006,DARK,scale(trim,0.68));
      out.quad(e.point(l+0.25,head-0.205,-0.42),e.point(r-0.25,head-0.205,-0.42),
        e.point(r-0.25,head-0.205,-0.29),e.point(l+0.25,head-0.205,-0.29),DOWN,r-l-0.5,0.13,STEEL,[0.62,0.49,0.34]);
      if (tenant < 2) {
        const accent = tenant===0 ? [0.80,0.33,0.06] : [0.71,0.25,0.12];
        panel(out,e,l+0.05,r-0.05,y+3.63,y+3.71,-0.132,DARK,accent);
        if (tenant === 1) for (let x=l+0.20;x+0.08<r;x+=0.54)
          panel(out,e,x,x+0.075,head-0.18,head-0.05,-depth-0.013,DARK,[0.95,0.28,0.08]);
      }
    }
  }
  if (detailed && spec.kind !== 0) {
    bladeSigns(out,api,b,e,e.length*0.14,y+6.6,1.66,spec.kind===2?6:4,seed);
    if (spec.kind===2 && e.length > 17) bladeSigns(out,api,b,e,e.length*0.76,y+8.1,1.32,4,seed+2);
  }
}

function massing(b, roadY, rng, palette) {
  const kind = b.h > 135 || rng() < 0.32 ? 0 : (b.d < 21 || rng() < 0.43 ? 1 : 2);
  const wall = scale(palette[Math.floor(rng()*palette.length)], kind===0 ? 0.22 : kind===1 ? 0.38 : 0.31);
  const retail = Math.min(roadY, b.h-15);
  const podium = Math.min(b.h-8, Math.max(16,retail+6.5+rng()*6));
  const stepped = b.h > 54 || kind === 1;
  const crown = stepped ? Math.max(podium+3,b.h - (kind===0?7.2:4.8)) : b.h;
  // The old sign batch anchors its roadside planes at d/2, not w/2.
  const trim = Math.max(0, (b.w-b.d)/2);
  const w = b.w-trim, shift = -b.side*trim/2, d = b.d;
  const bevel = 0.60 + rng()*1.55;
  const tiers = [
    { poly:polygon(w,d,bevel,shift), lo:0, hi:podium, retail:true },
    { poly:polygon(w-1.15,d*(kind===1?0.62:kind===2?0.87:0.95),bevel,shift-b.side*0.34), lo:podium, hi:crown },
  ];
  if (stepped) tiers.push({
    poly:polygon(w*(kind===0?0.77:0.73),d*(kind===1?0.50:0.77),bevel*0.82,shift-b.side*0.36),
    lo:crown, hi:b.h,
    slope:kind===0 && rng()<0.34 ? 3.2 : 0,
  });
  return { kind, wall, tiers, retail };
}

function roof(out, tier, tint) {
  const { poly, hi, slope } = tier;
  if (!slope) {
    out.cap(poly,hi,tint);
    return;
  }
  const xs = poly.map(p => p[0]), min=Math.min(...xs), pitch=slope/(Math.max(...xs)-min);
  const points=poly.map(([x,z])=>[x,hi-slope+(x-min)*pitch,z]);
  const len=Math.hypot(pitch,1), n=[-pitch/len,1/len,0];
  for (let i=1;i<points.length-1;i++) out.triangle(points[0],points[i],points[i+1],n,[[0,0],[1,0],[0,1]],tint,[0,0,0]);
  for (const [i,e] of faces(poly).entries()) {
    out.quad(e.point(0,hi-slope-0.3),e.point(e.length,hi-slope-0.3),points[(i+1)%points.length],points[i],
      normal(e),e.length,slope+0.3,STEEL);
  }
}

function equipment(out, tier, seed, detailed) {
  if (tier.slope) return;
  const { poly, hi } = tier;
  const x = poly.map(p => p[0]), z = poly.map(p => p[1]);
  const w = Math.max(...x)-Math.min(...x), d = Math.max(...z)-Math.min(...z);
  const cx = (Math.max(...x)+Math.min(...x))/2, cz = (Math.max(...z)+Math.min(...z))/2;
  out.box(cx+w*0.21,hi+0.83,cz,2.65,1.66,Math.min(4,d*0.48),STEEL);
  out.box(cx-w*0.18,hi+0.46,cz-d*0.23,2.22,0.92,1.4,FRAME);
  if (!detailed) return;
  for (let i=0;i<5;i++) out.box(cx-w*0.18+(i-2)*0.37,hi+0.97,cz-d*0.23,0.11,0.10,1.2,DARK);
  const tx = cx-w*0.22, tz = cz+d*0.24;
  if (seed%3 !== 0) {
    const ring = Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4; return [tx+Math.cos(a)*1.05,tz+Math.sin(a)*1.05];
    });
    out.box(tx,hi+0.42,tz,1.4,0.84,1.4,DARK);
    out.cap(ring,hi+2.4,FRAME);
    for (const e of faces(ring)) panel(out,e,0,e.length,hi+0.82,hi+2.4,0,FRAME);
  }
  const mx = cx-w*0.27, mz = cz-d*0.24, mast = 2.8+seed%5;
  out.box(mx,hi+mast*0.5,mz,0.13,mast,0.13,FRAME);
  out.box(mx,hi+mast-0.27,mz,2.30,0.10,0.10,FRAME);
  out.box(mx,hi+mast+0.03,mz,0.17,0.13,0.17,DARK,[0.68,0.04,0.07]);
  for (const e of faces(poly)) {
    panel(out,e,0,e.length,hi,hi+0.34,0,STEEL);
    if (e.length<3) continue;
    profile(out,e,0.15,e.length-0.15,hi+1.02,hi+1.12,0.11,0.18,FRAME);
    for (let x=0.24;x+0.08<e.length;x+=2.3) panel(out,e,x,x+0.075,hi+0.32,hi+1.06,0.145,FRAME);
  }
}

function renderBuilding(out, api, b, spec, i, detailed) {
  const random = mulberry32(i+6753);
  const tint = scale(spec.wall,0.64);
  for (const tier of spec.tiers) {
    const { lo, hi, poly } = tier, wallTop = hi-(tier.slope ? tier.slope+0.3 : 0);
    for (const e of faces(poly)) {
      const front = e.n[0]*b.side > 0.98, side = Math.abs(e.n[1]) > 0.98;
      const seed = random(), height = [3.85,3.4,3.55][spec.kind];
      let y = lo;
      if (tier.retail && front) {
        upperWall(out,e,y,spec.retail,spec,seed);
        shops(out,api,b,e,spec.retail,spec,i,detailed);
        y = spec.retail+4.8;
      }
      if (detailed && (front || side)) {
        const stop = Math.min(wallTop,spec.retail+(front?30:16));
        for (let row=0;y+height<=stop;y+=height,row++) floor(out,api,b,e,y,height,spec,row,random,front);
      }
      upperWall(out,e,y,wallTop,spec,seed);
      if (!tier.slope && e.length>=2.0) {
        profile(out,e,0,e.length,hi-0.36,hi,-0.125,0,STEEL);
        if (detailed && tier.retail && spec.kind===2 && front)
          panel(out,e,0.35,e.length-0.35,hi-0.18,hi-0.115,-0.134,STEEL,[0.06,0.14,0.20]);
      }
    }
    roof(out,tier,tint);
  }
  equipment(out,spec.tiers.at(-1),i,detailed);
  if (detailed && spec.tiers.length>2 && i%3===0) {
    const podium=spec.tiers[0].poly;
    const e=faces(podium).find(e=>e.n[0]*b.side>0.98);
    if (e) {
      const p = e.point(e.length*0.77,spec.tiers[0].hi+0.46,1.34);
      out.box(...p,0.84,0.92,1.6,FRAME);
      for (let j=0;j<3;j++) out.box(p[0],p[1]+0.49,p[2]+(j-1)*0.44,0.77,0.052,0.10,DARK);
    }
  }
}

export function buildFrontage(api, list, detailed) {
  const { THREE, scene, track } = api;
  const material = tokyoMaterial(api), chunks = new Map();
  const stats = { buildings:detailed.size,chunks:0,triangles:0,droppedTriangles:0 };
  const low = new URLSearchParams(location.search);
  const detailEnabled = !low.has('lowres') && low.get('q') !== 'low';
  for (const i of detailed) {
    const b = list[i], bin = Math.floor(b.s/CHUNK_METRES);
    if (!chunks.has(bin)) {
      const origin=track.sample((bin+0.5)*CHUNK_METRES);
      origin.y=0;
      chunks.set(bin,{origin, far:new Builder(stats), near:detailEnabled?new Builder(stats):null});
    }
    const { origin, near, far } = chunks.get(bin);
    const rng=mulberry32(Math.imul(i+1,73856093));
    const spec=massing(b,Math.max(0,track.sample(b.s).y),rng,api.theme.buildings.palette);
    far.place(b,origin);
    renderBuilding(far,api,b,spec,i,false);
    if (near) {
      near.place(b,origin);
      renderBuilding(near,api,b,spec,i,true);
    }
  }
  for (const [bin,{origin,near,far}] of chunks) {
    const lod=new THREE.LOD();
    lod.name=`tokyo-frontage-${bin}`;
    lod.position.copy(origin);
    if (near) lod.addLevel(near.finish(material,`tokyo-detail-${bin}-near`),0);
    lod.addLevel(far.finish(material,`tokyo-detail-${bin}-far`),near?DETAIL_METRES:0,0.12);
    scene.add(lod);
    stats.chunks++;
  }
  return stats;
}
