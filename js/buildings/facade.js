import { edge, panel } from './geometry.js';
import { shopfront } from './shops.js';

const WHITE = [0.88,0.88,0.85], SHADE = [0.43,0.45,0.46];

function windowLight(random, shop = false, fraction = 0.45) {
  const lit = shop || random() < fraction;
  const warm = random() < 0.65;
  const power = lit ? (shop ? 0.65 : 0.22 + random() * 0.38) : 0;
  return (shop ? [1,0.49,0.19] : warm ? [1,0.79,0.56] : [0.72,0.84,1]).map(c=>c*power);
}

function strip(builders, e, u0, u1, y, height, depth, material, tint, accent) {
  panel(builders[material],e,u0,u1,y,y+height,0,tint,accent);
  const p = e.point(u0,y,depth), q = e.point(u1,y,depth);
  builders[material].quad(p,q,e.point(u1,y),e.point(u0,y),[0,-1,0],u1-u0,depth,SHADE,[0.045,0.032,0.018]);
  builders[material].quad(e.point(u0,y+height),e.point(u1,y+height),e.point(u1,y+height,depth),e.point(u0,y+height,depth),[0,1,0],u1-u0,depth,tint);
}

export function facade(builders, poly, bottom, top, spec, random, low, ground, canAwning) {
  const wall = ground ? 3 : spec.style===1 ? 1 : spec.style===3 ? 2 : 0;
  const tint = spec.tint;
  for (let k=0;k<poly.length;k++) {
    const e=edge(poly[k],poly[(k+1)%poly.length]);
    const facing=e.n[0]*(spec.streetNormal?.[0]??spec.side)+e.n[1]*(spec.streetNormal?.[1]??0);
    const street=ground && (facing>0.95 || (spec.cornerShops && facing>-0.1));
    if (top-bottom<2.4) {
      panel(builders[low?5:wall],e,0,e.length,bottom,top,0,spec.tint);
      continue;
    }
    if(!low && !ground && spec.umeda) {
      panel(builders[4],e,0,e.length,bottom,top,0.75,[0.8,0.9,0.98],[-1,0.23,0]);
      for(let u=0.1;u<e.length;u+=1.5) {
        const fin=Math.round(u/1.5)%3===0,depth=fin?1.05:0.35,p=e.point(u,(bottom+top)/2,fin?0.55:0.6),alongX=Math.abs(e.n[0])<0.5;
        builders[2].box(...p,alongX?fin?0.2:0.075:depth,top-bottom,alongX?depth:fin?0.2:0.075,[0.76,0.8,0.8]);
      }
      for(let y=bottom+spec.floorHeight;y<top;y+=spec.floorHeight)strip(builders,e,0,e.length,y-0.24,0.24,0.95,2,[0.68,0.76,0.79],[0.1,0.14,0.17]);
      strip(builders,e,0,e.length,top-0.5,0.5,1,2,WHITE,[0.1,0.13,0.15]);
      continue;
    }
    if (low || (!ground && (spec.edgeDetail || (facing < 0.1 && spec.style!==2)))) {
      panel(builders[5],e,0,e.length,bottom,top,low?0:0.9,spec.tint);
      if(!low && facing>-0.1) {
        for(let y=bottom+spec.floorHeight;y<top-0.3;y+=spec.floorHeight)strip(builders,e,0,e.length,y,0.4,spec.style===1?1.45:1.05,0,WHITE);
        if(spec.style===0 || spec.style===3)for(let u=0.15;u<e.length-0.35;u+=4.5) {
          panel(builders[2],e,u,u+0.25,bottom,top,0.01,WHITE);
          builders[2].quad(e.point(u,bottom,0.01),e.point(u,top,0.01),e.point(u,top,0.6),e.point(u,bottom,0.6),[e.n[1],0,-e.n[0]],top-bottom,0.59,SHADE);
        }
      }
      continue;
    }
    const rows=Math.max(1,Math.round((top-bottom)/(ground?4.8:spec.floorHeight))), fh=(top-bottom)/rows;
    const curtain=!ground && (spec.style===0 || spec.style===3);
    const bays=Math.max(1,Math.round(e.length/(street?3.6:spec.style===0?1.5:spec.style===3?2.8:3.7))), bw=e.length/bays;
    const residential=spec.style===1 && !ground;
    if (spec.style===2 && e.n[0]*spec.side<0.9 && !ground) {
      panel(builders[wall],e,0,e.length,bottom,top,1.1,tint.map(v=>v*0.78));
      for(let y=bottom+spec.floorHeight;y<top-0.3;y+=spec.floorHeight)strip(builders,e,0,e.length,y,0.38,1.1,wall,WHITE);
      if (!low && k===0 && e.length>5) {
        const stairWidth=Math.min(4,e.length-0.4);
        for (let y=bottom+0.25, flight=0;y+3.3<top;y+=3.5,flight++) {
          for (let step=0;step<8;step++) {
            const u=0.2+(flight%2?7-step:step)*stairWidth/8;
            const a=e.point(u,y+step*0.4,0.05), b=e.point(u+stairWidth/8,y+step*0.4,0.05);
            builders[2].quad(a,b,e.point(u+stairWidth/8,y+step*0.4,0.85),e.point(u,y+step*0.4,0.85),[0,1,0],stairWidth/8,0.8,SHADE);
          }
          const end=flight%2?0.2:0.2+stairWidth-0.6;
          builders[2].quad(e.point(end,y+3.2,0.05),e.point(end+0.6,y+3.2,0.05),e.point(end+0.6,y+3.2,0.95),e.point(end,y+3.2,0.95),[0,1,0],0.6,0.9,SHADE);
        }
      }
      continue;
    }
    for (let row=0;row<rows;row++) {
      const y=bottom+row*fh, rim=Math.min(bw*0.22,street?0.35:curtain?0.1:0.65);
      const sill=y+(street?0.28:residential?0.36:curtain?0.32:0.75), head=y+fh-(street?0.65:curtain?0.35:0.55);
      const shell=ground?0:residential?1.2:curtain?0.55:0.85;
      const inset=low?0.025:residential?1.4:street?1.7:shell+0.45;
      panel(builders[wall],e,0,e.length,y,sill,shell,tint.map(v=>v*(row===0?0.5:0.86)));
      panel(builders[wall],e,0,e.length,head,y+fh,shell,tint);
      for (let bay=0;bay<bays;bay++) {
        const u=bay*bw, left=u+rim, right=u+bw-rim;
        panel(builders[wall],e,u,left,sill,head,shell,tint);
        panel(builders[wall],e,right,u+bw,sill,head,shell,tint);
        const glow=windowLight(random,street,spec.umeda?0.23:0.45),variant=(spec.tenantSeed*7+k*3+bay)%70,shutter=street && variant%10===9;
        if(street && !shutter && !low)shopfront(builders,e,left,right,sill,head,variant,canAwning);
        else panel(builders[shutter?2:4],e,left,right,sill,head,inset,shutter?SHADE:WHITE,shutter?[0,0,0]:glow);
        if (low) continue;
        // Reveals close the punched openings; their darkened sides provide stable baked AO.
        if (!residential) {
          for (const u of [left,right]) builders[wall].quad(e.point(u,sill,shell),e.point(u,head,shell),e.point(u,head,inset),e.point(u,sill,inset),
            [u===left?-e.n[1]:e.n[1],0,u===left?e.n[0]:-e.n[0]],head-sill,inset-shell,SHADE);
          builders[wall].quad(e.point(left,head,shell),e.point(right,head,shell),e.point(right,head,inset),e.point(left,head,inset),[0,-1,0],right-left,inset-shell,SHADE);
          builders[wall].quad(e.point(left,sill,inset),e.point(right,sill,inset),e.point(right,sill,shell),e.point(left,sill,shell),[0,1,0],right-left,inset-shell,tint);
        }
        if (spec.style===0 || street) panel(builders[2],e,(left+right)/2-0.035,(left+right)/2+0.035,sill,head,inset-0.025,SHADE);
        if (shutter) for (let sy=sill+0.22;sy<head;sy+=0.22) panel(builders[2],e,left,right,sy,Math.min(sy+0.025,head),inset-0.01,[0.28,0.3,0.31]);
        if (residential && random()<0.35) {
          const p=e.point(u+bw*0.72,sill+0.35,0.75);
          builders[2].box(...p,Math.abs(e.n[0])>0.5?0.4:0.8,0.58,Math.abs(e.n[0])>0.5?0.8:0.4,[0.65,0.65,0.59]);
          const heater=e.point(u+bw*0.25,sill+1.2,1.12);
          builders[2].box(...heater,0.25,0.7,0.25,[0.76,0.74,0.66]);
        }
      }
      if (!low) {
        const band=row===rows-1?0.6:0.38;
        strip(builders,e,0,e.length,y+fh-band,band,residential?1.45:curtain?0.8:1.1,spec.style===0?2:wall,WHITE,spec.umeda?[0.12,0.15,0.17]:undefined);
        if (residential) {
          strip(builders,e,0,e.length,y+0.1,0.28,1.45,0,WHITE);
          panel(builders[4],e,0.08,e.length-0.08,y+0.4,y+1.35,0.04,[0.56,0.61,0.62]);
          panel(builders[2],e,0,e.length,y+1.35,y+1.43,0.02,WHITE);
          for (let u=0.1;u<e.length;u+=1.4) panel(builders[2],e,u,Math.min(e.length,u+0.045),y+0.3,y+1.2,0.015,SHADE);
          for (let u=6.5;u<e.length;u+=6.5) builders[1].quad(e.point(u,y+0.3,0.05),e.point(u,y+0.3,1.3),e.point(u,y+2.8,1.3),e.point(u,y+2.8,0.05),[e.n[1],0,-e.n[0]],1.25,2.5,[0.62,0.6,0.53]);
        }
      }
    }
    if (!low && (spec.style===3 || spec.umeda) && !ground) {
      for (let u=0.2;u<e.length-0.1;u+=3.8) {
        panel(builders[2],e,u,Math.min(u+0.22,e.length-0.01),bottom,top,0.005,WHITE);
        const depth=spec.umeda?1.05:0.55;
        builders[2].quad(e.point(u,bottom,0.005),e.point(u,top,0.005),e.point(u,top,depth),e.point(u,bottom,depth),[e.n[1],0,-e.n[0]],top-bottom,depth-0.005,SHADE);
        if (k%3===0 && u+0.18<e.length) panel(builders[4],e,u+0.14,u+0.18,bottom,top,0.01,WHITE,[0.18,0.16,0.12]);
      }
    }
    if (!low && residential) {
      const pipe=e.point(0.13,(bottom+top)/2,0.18);
      builders[2].box(...pipe,0.09,top-bottom,0.09,[0.31,0.3,0.27]);
    }
    if (street && !low) {
      panel(builders[2],e,0,e.length,bottom+3.5,bottom+4.15,0.02,[0.38,0.34,0.28]);
      for(let bay=0;bay<bays;bay++) {
        const left=bay*bw+0.12,right=(bay+1)*bw-0.12,middle=e.point((left+right)/2,bottom+3.4,-0.65);
        if (!canAwning(middle,Math.hypot((right-left)/2,1.15))) continue;
        const a=e.point(left,bottom+3.35,0), b=e.point(right,bottom+3.35,0);
        const c=e.point(right,bottom+3.12,-1.15), d=e.point(left,bottom+3.12,-1.15);
        const color=[[0.83,0.62,0.24],[0.65,0.19,0.12],[0.83,0.8,0.69]][Math.floor(random()*3)];
        builders[2].quad(a,b,c,d,[0,1,0],right-left,1.17,color);
        builders[2].quad(d,c,b,a,[0,-1,0],right-left,1.17,[0.9,0.68,0.36],[0.32,0.19,0.07]);
        builders[2].quad(d,c,[c[0],bottom+2.9,c[2]],[d[0],bottom+2.9,d[2]],[e.n[0],0,e.n[1]],right-left,0.22,color);
        builders[0].stats.canopies=(builders[0].stats.canopies||0)+1;
      }
    }
  }
}

export function rooftop(builders, poly, b, random, clear, low=false) {
  let metal=builders[2], wall=builders[0];
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
  const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cz=(Math.max(...zs)+Math.min(...zs))/2;
  if(Math.min(w,d)<4.5 || !clear([cx,b.h,cz],Math.hypot(w,d)/2+2))return;
  if(low) {
    const box=(x,y,z,W,H,D,color=WHITE)=>builders[5].box(x+cx,y,z+cz,W,H,D,color,[-3,0,0]);
    const x=w*0.1296,z=-d*0.1296,frameWidth=Math.min(7.5,w*0.792),fz=d*0.4608;
    box(x,b.h+5.2,z,4,4.6,4);
    for(const dx of[-1.25,1.25])for(const dz of[-1.25,1.25])box(x+dx,b.h+1.4,z+dz,0.18,2.7,0.18,SHADE);
    box(-w*0.432,b.h+7,d*0.4032,0.28,14,0.28);
    box(-w*0.432,b.h+12,d*0.4032,3.2,0.16,0.12);
    for(const dx of[-frameWidth/2,0,frameWidth/2])box(dx,b.h+4.2,fz,0.22,8.4,0.22);
    for(const y of[b.h+1,b.h+3.5,b.h+8.3])box(0,y,fz,frameWidth,0.2,0.2);
    return;
  }
  for (let k=0;k<poly.length;k++) {
    const e=edge(poly[k],poly[(k+1)%poly.length]);
    strip(builders,e,0,e.length,b.h,0.8,0.35,0,[0.72,0.72,0.67]);
    panel(metal,e,0.1,e.length-0.1,b.h+1.1,b.h+1.18,0.12,[0.58,0.61,0.6]);
    for(let u=0.2;u<e.length;u+=1.5) {
      const p=e.point(u,b.h+0.95,0.12);metal.box(...p,0.07,0.5,0.07,SHADE);
    }
  }
  const rawMetal=metal,rawWall=wall;
  metal={box:(x,y,z,...args)=>rawMetal.box(x+cx,y,z+cz,...args)};
  wall={box:(x,y,z,...args)=>rawWall.box(x+cx,y,z+cz,...args)};
  b={...b,w:w*0.72,d:d*0.72};
  wall.box(-b.w*0.38,b.h+1.5,-b.d*0.2,Math.min(4,b.w*0.28),3,Math.min(4,b.d*0.28),[0.83,0.82,0.75]);
  const units=Math.max(2,Math.min(5,Math.floor(w/1.65)));
  for (let i=0;i<units;i++) {
    const x=(i-(units-1)/2)*1.65, z=b.d*0.31;
    metal.box(x,b.h+0.6,z,1.5,1.1,1.05,[0.72,0.75,0.72]);
    for (let n=0;n<4;n++) metal.box(x-0.55+n*0.36,b.h+1.18,z,0.08,0.05,0.95,[0.24,0.27,0.28]);
  }
  const x=b.w*0.18, z=-b.d*0.18;
  for (const dx of [-1.25,1.25]) for (const dz of [-1.25,1.25]) metal.box(x+dx,b.h+1.4,z+dz,0.18,2.7,0.18,SHADE);
  metal.box(x,b.h+2.8,z,3,0.25,3,[0.35,0.39,0.37]);
  metal.box(x,b.h+5.2,z,4,4.6,4,[0.98,0.99,0.94],[0.08,0.09,0.09]);
  for(const dx of [-1,0,1])metal.box(x+dx,b.h+5.2,z+2.015,0.065,4.6,0.03,[0.35,0.39,0.37]);
  for(const y of [b.h+3.6,b.h+4.8,b.h+6,b.h+7.2]) {
    metal.box(x,y,z+2.015,4.05,0.065,0.03,[0.35,0.39,0.37]);
    metal.box(x+2.015,y,z,0.03,0.065,4.05,[0.35,0.39,0.37]);
  }
  if(w>13 && d>13)metal.box(-b.w*0.25,b.h+4.95,-b.d*0.15,2.8,3.5,2.8,[0.95,0.97,0.92],[0.08,0.09,0.09]);
  metal.box(-b.w*0.6,b.h+7,b.d*0.56,0.28,14,0.28,WHITE,[0.08,0.08,0.08]);
  for (let y=6;y<14;y+=2) metal.box(-b.w*0.6,b.h+y,b.d*0.56,3.2,0.16,0.12,WHITE);
  // Empty rooftop sign frame, kept behind the street plane.
  const frameWidth=Math.min(7.5,b.w*1.1),fz=b.d*0.64;
  for (const dx of [-frameWidth/2,0,frameWidth/2]) metal.box(dx,b.h+4.2,fz,0.22,8.4,0.22,[0.86,0.88,0.83]);
  for (const y of [b.h+1,b.h+3.5,b.h+6,b.h+8.3]) metal.box(0,y,fz,frameWidth,0.2,0.2,[0.88,0.9,0.85]);
  for(const side of[-1,1])rawMetal.quad([-frameWidth/2+cx,b.h+(side>0?1:8.1),fz+cz+0.12],[frameWidth/2+cx,b.h+(side>0?8.1:1),fz+cz+0.12],[frameWidth/2+cx,b.h+(side>0?8.3:1.2),fz+cz+0.12],[-frameWidth/2+cx,b.h+(side>0?1.2:8.3),fz+cz+0.12],[0,0,1],frameWidth,7.1,[0.82,0.85,0.8]);
}
