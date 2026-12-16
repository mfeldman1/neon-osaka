import * as THREE from 'three';
import { Builder, polygon, edge } from '../geometry.js';

const STONE = [0.70, 0.65, 0.56], TRIM = [0.83, 0.80, 0.71];
const BRICK = new THREE.Color(0x755044).toArray(), STOCK = new THREE.Color(0x87715d).toArray();
const STUCCO = [0.86, 0.84, 0.76], SLATE = [0.20, 0.25, 0.29];
const IRON = [0.065, 0.085, 0.10], REVEAL = [0.17, 0.16, 0.14];
const GLASS = [0.14, 0.22, 0.26], WARM = [0.48, 0.32, 0.13];

class LondonBuilder extends Builder {
  place(building, origin) { super.place(building, origin); this.baseY = building.y || 0; this.setback = 0; }
  vertex(p, n, u, v, color, light) {
    const z=p[2]+this.setback;
    this.position.three(this.b.x-this.origin.x+this.c*p[0]+this.s*z, p[1]+this.baseY,
      this.b.z-this.origin.z-this.s*p[0]+this.c*z);
    this.normal.three(this.c*n[0]+this.s*n[2], n[1], -this.s*n[0]+this.c*n[2]);
    this.uv.two(u,v); this.color.three(...color); this.light.three(...light);
  }
}

function masonryMaterial(api) {
  const map = api.makeCanvasTexture(128, 256, c => {
    c.fillStyle = '#e7e3dc'; c.fillRect(0, 0, 128, 256);
    for (let y=0; y<128; y+=8) for (let x=(y%16 ? -16 : 0); x<128; x+=32) {
      c.fillStyle = '#a69c90'; c.fillRect(x,y,32,8);
      c.fillStyle = `rgb(${205+(x+y+256)%29},${201+(x+y+256)%29},${196+(x+y+256)%29})`;
      c.fillRect(x+1,y+1,30,6);
    }
    for (let i=0; i<1800; i++) {
      c.fillStyle = i%2 ? '#ffffff12' : '#30281d0a';
      c.fillRect(i*73%128,128+i*37%128,1,1);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.86, metalness: 0.08 });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 windowLight; varying vec3 vLondonLight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLondonLight=windowLight;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLondonLight;')
      .replace('#include <map_fragment>', `
        vec2 londonUV=fract(vMapUv/vec2(2.4,1.2));
        londonUV.y=(londonUV.y+(vLondonLight.x < -0.5 ? 0.0 : 1.0))*0.5;
        diffuseColor *= texture2D(map,londonUV);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vLondonLight,vec3(0.0));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(vLondonLight.x>0.0) roughnessFactor=0.26;');
  };
  mat.customProgramCacheKey = () => 'london-masonry-1';
  return api.fogMaterial(mat);
}

function face(b, x0, x1, y0, y1, z, color, light = [0,0,0]) {
  if (x1-x0<0.001 || y1-y0<0.001) return;
  b.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,-1],x1-x0,y1-y0,color,light);
}

function slope(b, a, c, d, e, color) {
  const u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]], v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  if (length<1e-8) return;
  b.quad(a,c,d,e,n.map(x=>x/length),Math.hypot(...u),Math.hypot(...v),color);
}

function windowBay(b, x, y, w, h, tint, lit, ornate) {
  const a=x-w/2, c=x+w/2;
  face(b,a,c,y,y+h,0.52,lit ? [0.40,0.34,0.23] : GLASS,lit ? WARM : [0,0,0]);
  for (const at of [a,c]) b.quad([at,y,0.04],[at,y,0.53],[at,y+h,0.53],[at,y+h,0.04],
    [at===a?1:-1,0,0],0.49,h,REVEAL);
  b.quad([a,y+h,0.04],[c,y+h,0.04],[c,y+h,0.53],[a,y+h,0.53],[0,-1,0],w,0.49,REVEAL);
  for (const at of [a-0.10,c+0.10]) b.box(at,y+h/2,0.30,0.20,h+0.3,0.60,tint);
  b.box(x,y+h+0.13,0.30,w+0.4,0.26,0.60,tint);
  b.box(x,y-0.10,0.27,w+0.52,0.20,0.54,TRIM);
  for (const at of [a+0.04,c-0.04,x]) b.box(at,y+h/2,0.47,0.065,h,0.12,TRIM);
  for (const at of [y+0.08,y+h*0.48,y+h-0.06]) b.box(x,at,0.46,w,0.055,0.12,TRIM);
  face(b,a-0.015,c+0.015,y+h,y+h+0.09,0.07,REVEAL);
  if (ornate) {
    b.box(x,y+h+0.35,0.27,w+0.65,0.13,0.54,TRIM);
    for (const at of [a-0.13,c+0.13]) b.box(at,y-0.28,0.30,0.17,0.30,0.34,STONE);
  }
}

function railing(b, x, y, width, z, tint = IRON) {
  b.box(x,y+0.92,z,width,0.085,0.08,tint);
  b.box(x,y+0.20,z,width,0.055,0.06,tint);
  const bars=Math.max(2,Math.ceil(width/0.38));
  for (let i=0;i<=bars;i++) b.box(x-width/2+i*width/bars,y+0.55,z,0.045,0.76,0.045,tint);
}

function cylinder(b, x, y, z, radius, height, tint, hollow = false) {
  const ring=[], inner=radius*0.58;
  for (let i=0;i<8;i++) ring.push([x+Math.cos(i*Math.PI/4)*radius,z+Math.sin(i*Math.PI/4)*radius]);
  for (let i=0;i<8;i++) {
    const a=ring[i], c=ring[(i+1)%8], angle=(i+0.5)*Math.PI/4;
    b.quad([a[0],y,a[1]],[c[0],y,c[1]],[c[0],y+height,c[1]],[a[0],y+height,a[1]],
      [Math.cos(angle),0,Math.sin(angle)],radius,height,tint);
    if (hollow) {
      const u=[x+(a[0]-x)*inner/radius,z+(a[1]-z)*inner/radius];
      const v=[x+(c[0]-x)*inner/radius,z+(c[1]-z)*inner/radius];
      b.quad([a[0],y+height,a[1]],[c[0],y+height,c[1]],[v[0],y+height,v[1]],[u[0],y+height,u[1]],
        [0,1,0],radius,radius-inner,tint);
      b.quad([u[0],y,u[1]],[v[0],y,v[1]],[v[0],y+height,v[1]],[u[0],y+height,u[1]],
        [-Math.cos(angle),0,-Math.sin(angle)],inner,height,IRON);
    }
  }
  b.cap(ring,hollow?y:y+height,hollow?IRON:tint);
}

function roof(b, w, h, kind, seed, detail) {
  const l=-w/2, r=w/2;
  if (kind===0) {
    slope(b,[l,h,0.3],[r,h,0.3],[r,h+2.9,3.0],[l,h+2.9,3.0],SLATE);
    slope(b,[l,h+2.9,3],[r,h+2.9,3],[r,h+2.9,12.5],[l,h+2.9,12.5],SLATE);
    slope(b,[l,h+2.9,12.5],[r,h+2.9,12.5],[r,h,15.5],[l,h,15.5],SLATE);
    for (const x of [l,r]) slope(b,[x,h,0.3],[x,h+2.9,3],[x,h+2.9,12.5],[x,h,15.5],SLATE);
    if (detail) for (let x=l+1.7;x<r-0.8;x+=3.3) {
      b.box(x,h+1.15,1.8,1.65,2.2,1.6,STONE);
      windowBay(b,x,h+0.45,1.0,1.35,TRIM,seed%3===0,false);
      b.box(x,h+2.35,1.7,1.95,0.18,2.1,SLATE);
    }
  } else if (kind===1) {
    slope(b,[l,h,0.3],[r,h,0.3],[r,h+3.4,7.75],[l,h+3.4,7.75],SLATE);
    slope(b,[l,h+3.4,7.75],[r,h+3.4,7.75],[r,h,15.5],[l,h,15.5],SLATE);
    for (const x of [l,r]) b.triangle([x,h,0.3],[x,h,15.5],[x,h+3.4,7.75],[x<0?-1:1,0,0],[[0,0],[15,0],[7.5,3.4]],STOCK,[0,0,0]);
    b.box(0,h+3.4,7.75,w,0.16,0.22,TRIM);
  } else {
    b.box(0,h-0.1,7.75,w,0.2,15.5,SLATE);
    b.box(0,h+0.45,0.40,w,0.9,0.50,STONE);
    b.box(0,h+0.95,0.40,w,0.16,0.70,TRIM);
    for (const x of [l+0.2,r-0.2]) b.box(x,h+0.35,7.75,0.4,0.7,15.5,STONE);
  }
  if (!detail) return;
  const top=h+(kind===0?2.9:kind===1?1.8:0);
  b.box(w*0.32,top+0.85,10.3,1.3,1.7,0.85,BRICK,[-1,0,0]);
  b.box(w*0.32,top+1.75,10.3,1.6,0.18,1.1,TRIM);
  for (const dx of [-0.43,0,0.43]) {
    cylinder(b,w*0.32+dx,top+1.84,10.3,0.14,0.62,BRICK,true);
    cylinder(b,w*0.32+dx,top+2.39,10.3,0.18,0.12,STOCK,true);
  }
  if (kind!==1) {
    b.box(-w*0.26,top+0.48,8,1.6,0.9,1.3,[0.37,0.40,0.40]);
    for (let y=top+0.2;y<top+0.9;y+=0.16) b.box(-w*0.26,y,7.32,1.35,0.055,0.06,IRON);
    if (seed%3===0) {
      cylinder(b,w*0.18,top,6,0.82,1.7,[0.29,0.33,0.34]);
      cylinder(b,w*0.18,top+1.7,6,0.90,0.12,IRON);
    }
    b.box(-w*0.33,top+2.1,12.5,0.065,4.2,0.065,IRON);
    for (const y of [top+3.2,top+3.8]) b.box(-w*0.33,y,12.5,1.4,0.045,0.045,IRON);
    if (kind===3) railing(b,0,h,w-0.7,14.9);
  }
}

function shop(b, signs, w, cell, style, detail, awning) {
  const count=Math.max(2,Math.round(w/3)), bay=w/count;
  for (let j=0;j<count;j++) {
    const x=-w/2+(j+0.5)*bay;
    if (detail) {
      b.box(x,1.65,0.68,bay-0.24,3.05,0.2,GLASS,WARM.map(v=>v*0.35));
      for (const xx of [x-bay/2+0.13,x+bay/2-0.13]) b.box(xx,1.8,0.27,0.26,3.6,0.54,style===2?STONE:STOCK);
      b.box(x,0.35,0.25,bay-0.25,0.65,0.5,style===2?STONE:IRON);
      for (const xx of [x-bay*0.18,x+bay*0.18]) b.box(xx,1.8,0.45,0.07,2.9,0.18,TRIM);
      b.box(x,2.75,0.45,bay-0.3,0.09,0.18,TRIM);
    }
    const u=(cell%4)/4, v=1-(Math.floor(cell/4)+1)/4;
    signs.tile([-w/2+(j+1)*bay,0.65,0.56],[-w/2+j*bay,0.65,0.56],[-w/2+j*bay,3.2,0.56],[-w/2+(j+1)*bay,3.2,0.56],
      [0,0,-1],[u+0.005,v+0.037/4,u+0.245,v+0.168/4]);
  }
  const u=(cell%4)/4, v=1-(Math.floor(cell/4)+1)/4;
  signs.tile([w/2,3.3,0.16],[-w/2,3.3,0.16],[-w/2,4.2,0.16],[w/2,4.2,0.16],[0,0,-1],
    [u,v+0.18/4,u+0.25,v+0.27/4]);
  b.box(0,4.28,0.25,w,0.16,0.5,TRIM);
  b.box(0,3.23,0.27,w,0.12,0.54,TRIM);
  if (detail && awning) {
    const tint=cell%2 ? [0.20,0.27,0.23] : [0.40,0.11,0.14];
    slope(b,[-w/2+0.2,3.25,0.16],[w/2-0.2,3.25,0.16],[w/2-0.2,2.95,-0.95],[-w/2+0.2,2.95,-0.95],tint);
    b.box(0,2.86,-0.91,w-0.4,0.22,0.08,tint);
  }
}

function terrace(b, signs, spec, detail, canExtend) {
  const { w, h, style, seed, cell }=spec, l=-w/2, r=w/2;
  const tint=style===0?BRICK:style===1?STONE:style===2?STUCCO:STOCK;
  const texture=style===0 || style===3 ? [-1,0,0] : [0,0,0];
  b.box(0,h/2,8.35,w,h,14.3,tint,texture);
  shop(b,signs,w,cell,style,detail,seed%2===0 && canExtend(0,-0.45,w/2));
  const floors=Math.max(1,Math.round((h-4.5)/3.3)), floor=(h-4.5)/floors;
  const bays=Math.max(2,Math.round(w/2.9)), bay=w/bays;
  if (detail) {
    for (let row=0;row<floors;row++) {
      const y=4.5+row*floor, wh=Math.min(2.25,floor-0.85), wy=y+0.50;
      b.setback=style===1 && row===floors-1 && floors>2 ? 0.45 : 0;
      if (b.setback) b.box(0,y,0.12,w,0.18,1.1,TRIM);
      face(b,l,r,y,wy,0.04,tint,texture);
      face(b,l,r,wy+wh,y+floor,0.04,tint,texture);
      for (let col=0;col<bays;col++) {
        const x=l+(col+0.5)*bay, ww=Math.min(1.55,bay*0.56);
        face(b,l+col*bay,x-ww/2,wy,wy+wh,0.04,tint,texture);
        face(b,x+ww/2,l+(col+1)*bay,wy,wy+wh,0.04,tint,texture);
        windowBay(b,x,wy,ww,wh,style===0?STOCK:TRIM,(row*7+col+seed)%5<2,style===1 && row<2);
        if (row===0 && style===2 && canExtend(x,-0.45,ww/2+0.55)) {
          b.box(x,wy-0.16,-0.30,ww+0.8,0.18,1.1,TRIM);
          railing(b,x,wy-0.07,ww+0.65,-0.8);
          for (const xx of [x-(ww+0.65)/2,x+(ww+0.65)/2]) b.box(xx,wy+0.82,-0.35,0.06,0.08,0.9,IRON);
        }
      }
      b.box(0,y+floor-0.13,0.25,w,0.23,0.5,style===0?STOCK:TRIM);
      if (style===2) b.box(0,y+floor-0.35,0.32,w,0.11,0.64,STONE);
    }
    b.setback=0;
    if (spec.plotStart || spec.plotEnd) {
      const x=spec.plotStart?l+0.22:r-0.22;
      b.box(x,h/2+2.15,0.22,0.44,h-4.3,0.44,style===0?STOCK:TRIM);
      for (let y=4.6;y<h-0.5;y+=0.6) b.box(x,y,0.27,0.64,0.27,0.54,TRIM);
    }
    for (let x=l+0.4;x<r;x+=0.7) b.box(x,h-0.35,0.23,0.20,0.27,0.46,TRIM);
  } else {
    face(b,l,r,4.5,h,0.04,tint,texture);
    for (let row=0;row<floors;row++) for (let col=0;col<bays;col++) {
      const x=l+(col+0.5)*bay;
      face(b,x-0.65,x+0.65,5+row*floor,5+row*floor+Math.min(2.25,floor-0.85),0.02,GLASS,
        (row*7+col+seed)%5<2 ? WARM : [0,0,0]);
    }
  }
  b.box(0,4.5,0.32,w,0.28,0.64,TRIM);
  b.box(0,h,0.40,w,0.25,0.80,TRIM);
  b.box(0,h-0.20,0.28,w,0.13,0.56,STONE);
  roof(b,w,h,style,seed,detail);
}

function tower(builder, w, d, h, detailed, seed) {
  const poly=polygon(w,d,3.5);
  builder.cap(poly,h,SLATE);
  for (let i=0;i<poly.length;i++) {
    const e=edge(poly[i],poly[(i+1)%poly.length]);
    builder.quad(e.point(0,0),e.point(e.length,0),e.point(e.length,h),e.point(0,h),[e.n[0],0,e.n[1]],e.length,h,[0.20,0.30,0.35],[0.015,0.025,0.03]);
    const floors=Math.floor(h/3.8);
    for (let y=3.8;y<h;y+=3.8) {
      const a=e.point(0,y,-0.08), b=e.point(e.length,y,-0.08);
      builder.quad(a,b,[b[0],y+0.18,b[2]],[a[0],y+0.18,a[2]],[e.n[0],0,e.n[1]],e.length,0.18,TRIM);
    }
    if (!detailed) continue;
    for (let u=0.2;u<e.length;u+=2.2) {
      const p=e.point(u,h/2,-0.13);
      builder.box(...p,0.14,h,0.14,[0.52,0.58,0.60]);
      for (let f=1;f<floors;f++) if ((f*13+Math.floor(u)*7+seed)%9<2) {
        const a=e.point(u,f*3.8+0.4,-0.02), b=e.point(Math.min(u+1.8,e.length),f*3.8+0.4,-0.02);
        builder.quad(a,b,[b[0],a[1]+2.4,b[2]],[a[0],a[1]+2.4,a[2]],[e.n[0],0,e.n[1]],1.8,2.4,GLASS,WARM.map(v=>v*0.35));
      }
    }
  }
  builder.box(0,h+1.3,0,w*0.65,2.6,d*0.65,SLATE);
  if (detailed) builder.box(0,h+6,0,0.15,9,0.15,IRON);
}

export function londonFrontages(api, atlas, reservations) {
  const stats={ chunks:0, plots:0, brickPlots:0, stuccoPlots:0, segments:0, towers:0, triangles:0, droppedTriangles:0, frontDirectionErrors:0 };
  const chunks=new Map(), mat=masonryMaterial(api);
  const signMat=api.fogMaterial(new THREE.MeshStandardMaterial({ map:atlas, emissiveMap:atlas, emissive:0xe3bc76, emissiveIntensity:0.48, roughness:0.38 }));
  function chunkAt(s) {
    const bin=Math.floor(s/200);
    if (!chunks.has(bin)) {
      const origin=api.track.sample((bin+0.5)*200); origin.y=0;
      chunks.set(bin,{origin,levels:[[new LondonBuilder(stats),new LondonBuilder(stats)],[new LondonBuilder(stats),new LondonBuilder(stats)]]});
    }
    return chunks.get(bin);
  }
  return {
    plot(style) { stats.plots++; if (style===0 || style===3) stats.brickPlots++; if (style===2) stats.stuccoPlots++; },
    segment(spec) {
      const {a,b,side}=spec, s=(a+b)/2;
      const p=api.track.sample(a,side*23.5), q=api.track.sample(b,side*23.5);
      const dx=(q.x-p.x)*side, dz=(q.z-p.z)*side, w=Math.hypot(dx,dz);
      const building={ x:(p.x+q.x)/2, z:(p.z+q.z)/2, y:Math.min(p.y,q.y), rot:Math.atan2(-dz,dx) };
      const chunk=chunkAt(s), c=Math.cos(building.rot), sn=Math.sin(building.rot);
      const outside=api.track.sample(s,side*24.5), front=api.track.sample(s,side*23.5);
      if ((outside.x-front.x)*sn+(outside.z-front.z)*c<0.98) stats.frontDirectionErrors++;
      const canExtend=(x,z,r)=>api.clearOfTrack(building.x+c*x+sn*z,building.z-sn*x+c*z,Math.hypot(r,0.6));
      chunk.levels.forEach(([solid,signs],level)=>{
        solid.place(building,chunk.origin); signs.place(building,chunk.origin);
        terrace(solid,signs,{...spec,w},level===0,canExtend);
      });
      stats.segments++;
    },
    finish() {
      for (const [i,s] of [1780,2020,3020,3330,3690].entries()) for (const side of [-1,1]) {
        if ((i+(side+1)/2)%2) continue;
        const p=api.track.sample(s,side*83), w=24+i%3*4, d=24, radius=Math.hypot(w,d)/2+2;
        if (!api.clearOfTrack(p.x,p.z,radius)) continue;
        const reserved=reservations.some(q=>{
          for (let off=q.offset;off<=q.offset+160;off+=12) {
            const r=api.track.sample(q.s,q.side*off);
            if (Math.hypot(p.x-r.x,p.z-r.z)<q.radius+radius+12) return true;
          }
          return false;
        });
        if (reserved) continue;
        const h=48+i*7, chunk=chunkAt(s), building={ x:p.x,z:p.z,y:p.y,rot:api.track.headingAt(s) };
        chunk.levels.forEach(([solid],level)=>{ solid.place(building,chunk.origin); tower(solid,w,d,h,level===0,i); });
        api.addBuilding({x:p.x,z:p.z,w,d,h,rot:building.rot}); stats.towers++;
      }
      for (const [bin,chunk] of chunks) {
        const lod=new THREE.LOD(); lod.name=`london-frontage-${bin}`; lod.position.copy(chunk.origin);
        lod.userData.londonFrontage=true;
        chunk.levels.forEach((builders,level)=>{
          const group=new THREE.Group();
          builders.forEach((builder,i)=>{
            const mesh=builder.finish(i===0?mat:signMat,`london-frontage-${bin}-${level}-${i}`);
            if (mesh) { mesh.userData.londonFrontage=true; group.add(mesh); }
          });
          lod.addLevel(group,level===0?0:250,0.08);
        });
        api.scene.add(lod); stats.chunks++;
      }
      api.scene.userData.londonFrontages=stats;
      return stats;
    },
  };
}
