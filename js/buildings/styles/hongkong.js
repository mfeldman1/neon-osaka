// Hong Kong near-road facades built on the shared detail Builder/materials.
// Local frame per building: x across the street (street face normal = +side),
// z along the track. Distant buildings keep the city's instanced facade boxes;
// callers shrink those boxes to `rec.proxy` so they sit inside this shell.
import * as THREE from 'three';
import { Builder, polygon, edge, panel } from '../geometry.js';
import { materials } from '../materials.js';

const WALL=0, TILE=1, METAL=2, GLASS=3, FLAT=4, SHOP=5;
const CHUNK=300, FAR=300;
const SHADE=[.34,.35,.35], DEEP=[.15,.16,.16], FRAME=[.5,.53,.52], CAGE=[.42,.45,.43], RUSTY=[.47,.4,.33], AC=[.82,.82,.77], PLANT=[.24,.36,.22];
const TINTS={
  tonglau:[[.4,.34,.16],[.28,.34,.18],[.4,.31,.15],[.43,.4,.24],[.44,.4,.23],[.36,.29,.14],[.34,.37,.18]],
  slab:[[.45,.4,.22],[.32,.39,.23],[.43,.35,.19],[.34,.39,.24],[.45,.4,.2]],
  glass:[[.5,.56,.58],[.56,.57,.54],[.44,.5,.55]],
  port:[[.38,.36,.22],[.3,.34,.23],[.4,.34,.2]],
};
const mul=(c,k)=>c.map(v=>v*k);
const pick=(R,a)=>a[Math.floor(R()*a.length)];
function seeded(seed) {
  let t=seed>>>0;
  return ()=>{t=t+0x6D2B79F5|0;let r=Math.imul(t^t>>>15,1|t);r=r+Math.imul(r^r>>>7,61|r)^r;return((r^r>>>14)>>>0)/4294967296;};
}

// Builder whose local y is lifted onto the building's road level.
class Lifted {
  constructor(stats){this.builder=new Builder(stats);this.y=0;}
  place(b,origin){this.builder.place(b,origin);this.y=b.y;}
  lift(p){return [p[0],p[1]+this.y,p[2]];}
  quad(a,b,c,d,...r){this.builder.quad(this.lift(a),this.lift(b),this.lift(c),this.lift(d),...r);}
  triangle(a,b,c,...r){this.builder.triangle(this.lift(a),this.lift(b),this.lift(c),...r);}
  tile(a,b,c,d,...r){this.builder.tile(this.lift(a),this.lift(b),this.lift(c),this.lift(d),...r);}
  box(x,y,z,...r){this.builder.box(x,y+this.y,z,...r);}
  cap(poly,y,color){this.builder.cap(poly,y+this.y,color);}
  finish(m,n){return this.builder.finish(m,n);}
}

const straight=e=>Math.abs(e.n[0])>0.99 || Math.abs(e.n[1])>0.99;
const tangent=e=>[-e.n[1],0,e.n[0]];
const flip=v=>v.map(x=>-x);
// Axis-aligned box centred at u along the edge; `inset` is the centre depth (negative = outward).
function ebox(B,e,u,y,inset,along,h,thick,color,light) {
  if(along<0.02 || h<0.02 || thick<0.02)return;
  const p=e.point(u,y,inset),x=Math.abs(e.n[0])>0.5;
  B.box(p[0],p[1],p[2],x?thick:along,h,x?along:thick,color,light);
}
function side(B,e,u,y0,y1,d0,d1,normal,color,light) {
  if(y1-y0<0.02 || Math.abs(d1-d0)<0.02)return;
  B.quad(e.point(u,y0,d0),e.point(u,y1,d0),e.point(u,y1,d1),e.point(u,y0,d1),normal,y1-y0,Math.abs(d1-d0),color,light);
}
function flat(B,e,u0,u1,y,d0,d1,normal,color,light) {
  if(u1-u0<0.02 || Math.abs(d1-d0)<0.02)return;
  B.quad(e.point(u0,y,d0),e.point(u1,y,d0),e.point(u1,y,d1),e.point(u0,y,d1),normal,u1-u0,Math.abs(d1-d0),color,light);
}
function wall(B,e,u0,u1,y0,y1,inset,color,light) {
  if(u1-u0>0.02 && y1-y0>0.02)panel(B,e,u0,u1,y0,y1,inset,color,light);
}
function glow(R,fraction) {
  if(R()>fraction)return [0,0,0];
  const power=0.2+R()*0.42;
  return mul(R()<0.9?[1,0.62,0.22]:[0.72,0.8,0.68],power);
}

function specFor(rec,R) {
  const kind=rec.kind,tint=pick(R,TINTS[kind]).map(v=>v*(0.92+R()*0.14));
  const base={kind,tint,wallMat:WALL,protrude:rec.protrude!==false,slot:false,balcony:false,hood:0};
  if(kind==='slab')return {...base,wallMat:TILE,fh:3.6,bayW:3.3,rim:0.32,sill:0.9,head:0.35,recess:0.28,lit:0.55,cage:0.3,ac:0.5,hood:0.04,slot:R()<0.7};
  if(kind==='glass')return {...base,fh:3.6,spandrel:mul(tint,0.45),lit:0.5};
  if(kind==='port')return {...base,fh:3.6,bayW:4.4,rim:0.5,sill:1.3,head:0.5,recess:0.3,lit:0.3,cage:0,ac:0.2,hood:0.3};
  return {...base,fh:3.6+R()*0.15,bayW:4.3,rim:0.4,sill:0.95,head:0.45,recess:0.34,lit:0.5,cage:0.35,ac:0.38,hood:0.12,balcony:R()<0.35};
}

function massing(rec,spec,R) {
  const D=rec.depth,W=rec.w,h=rec.h,s=rec.side,podium=Math.min(7.4,h),tiers=[];
  tiers.push({poly:polygon(D,W),bottom:0,top:podium,ground:true,parapet:h<=7.6,roof:h<=7.6});
  if(h<=7.6)return {tiers,main:tiers[0],front:0};
  if(spec.kind==='glass') {
    const c=1.2+R()*1.2,sb=1.2+R()*0.8,main=Math.max(podium+6,h-6-R()*6),mid=main+(h-main)*0.55;
    const t=(dx,dz,ch)=>polygon(D-sb-dx,W-0.8-dz,ch,-s*(sb+dx)/2);
    tiers.push({poly:t(0,0,c),bottom:podium,top:main,curtain:true,chamfer:c,parapet:true});
    tiers.push({poly:t(2.4,2.6,c),bottom:main,top:mid,curtain:true,crown:true,parapet:true});
    tiers.push({poly:t(4.6,5.4,c*0.6),bottom:mid,top:h,curtain:true,crown:true,roof:true,spire:true});
    return {tiers,main:tiers[1],front:sb,chamfer:c};
  }
  if(spec.kind==='slab') {
    const c=R()<0.4?0.9:0,sb=1,crown=Math.min(4.5,h*0.08),top=h-crown;
    tiers.push({poly:polygon(D-sb,W,c,-s*sb/2),bottom:podium,top,parapet:true,rail:true,roof:true});
    tiers.push({poly:polygon(D*0.6,W*0.62,0,-s*0.6),bottom:top,top:h,crown:true,parapet:true,roof:true});
    return {tiers,main:tiers[1],front:sb,chamfer:c};
  }
  const setback=spec.kind==='tonglau' && h>20 && R()<0.4,top=setback?h-3:h;
  tiers.push({poly:polygon(D,W),bottom:podium,top,parapet:true,roof:!setback,cornice:true});
  if(setback)tiers.push({poly:polygon(D-1.8,W-0.6,0,-s*0.9),bottom:top,top:h,parapet:true,rail:true,roof:true});
  return {tiers,main:tiers[1],front:0};
}

function blocked(rec,e,u0,u1,y0,y1) {
  const za=e.point(u0,0)[2],zb=e.point(u1,0)[2],z0=Math.min(za,zb),z1=Math.max(za,zb);
  return rec.ex.some(x=>x.z0<z1 && x.z1>z0 && x.y0<y1 && x.y1>y0);
}

function cage(B,e,l,r,sill,head,R) {
  const M=B[METAL],color=R()<0.5?CAGE:RUSTY,w=r-l+0.16,m=(l+r)/2;
  ebox(M,e,m,sill-0.1,-0.29,w,0.1,0.6,color);
  ebox(M,e,m,head+0.12,-0.29,w,0.06,0.6,color);
  const bars=Math.max(3,Math.round(w/0.48));
  for(let i=0;i<=bars;i++){const u=l-0.08+i*w/bars;wall(M,e,u-0.018,u+0.018,sill-0.05,head+0.09,-0.6,color);}
  wall(M,e,l-0.08,r+0.08,(sill+head)/2-0.02,(sill+head)/2+0.02,-0.61,color);
  if(R()<0.4)ebox(M,e,l+0.35,sill+0.15,-0.3,0.45,0.35,0.35,PLANT);
}
function acUnit(B,e,u,y) {
  const M=B[METAL];
  ebox(M,e,u,y,-0.21,0.78,0.5,0.52,AC);
  wall(M,e,u-0.3,u+0.3,y-0.19,y+0.19,-0.5,DEEP);
  ebox(M,e,u,y-0.3,-0.25,0.7,0.06,0.5,RUSTY);
}

function windows(B,e,y0,y1,spec,R,rec,street) {
  const W=B[spec.wallMat],G=B[GLASS],M=B[METAL],tint=spec.tint,len=e.length,axis=straight(e);
  const rows=Math.max(1,Math.round((y1-y0)/spec.fh)),fh=(y1-y0)/rows;
  const bays=Math.max(1,Math.round(len/spec.bayW)),bw=len/bays;
  const slot=spec.slot && bays>=5?Math.floor(bays/2):-1;
  const balconies=new Set();
  if(spec.balcony && axis)for(let bay=R()<0.5?0:1;bay<bays;bay+=2)balconies.add(bay);
  const t=tangent(e);
  for(let row=0;row<rows;row++) {
    const y=y0+row*fh,head=y+fh-Math.min(spec.head,fh*0.2);
    for(let bay=0;bay<bays;bay++) {
      if(bay===slot)continue;
      const u=bay*bw,rim=Math.min(spec.rim,bw*0.22),l=u+rim,r=u+bw-rim,m=(l+r)/2;
      const balcony=balconies.has(bay) && row<rows && !blocked(rec,e,u,u+bw,y,y+1.2) && spec.protrude;
      const sill=balcony?y+0.1:y+Math.min(spec.sill,fh*0.35),D=spec.recess;
      wall(W,e,u,u+bw,y,sill,0,row===0?mul(tint,0.82):tint);
      wall(W,e,u,u+bw,head,y+fh,0,tint);
      wall(W,e,u,l,sill,head,0,tint);wall(W,e,r,u+bw,sill,head,0,tint);
      wall(G,e,l,r,sill,head,D,[0.72,0.78,0.8],glow(R,spec.lit));
      side(W,e,l,sill,head,0,D,t,SHADE);side(W,e,r,sill,head,0,D,flip(t),SHADE);
      flat(W,e,l,r,head,0,D,[0,-1,0],DEEP);flat(W,e,l,r,sill,0,D,[0,1,0],tint);
      wall(M,e,m-0.035,m+0.035,sill,head,D-0.02,FRAME);
      if(head-sill>1.3)wall(M,e,l,r,head-0.45,head-0.4,D-0.02,FRAME);
      if(!street || !axis || !spec.protrude)continue;
      if(balcony) {
        const color=mul(tint,0.95),a=u+0.06,b=u+bw-0.06;
        ebox(W,e,(a+b)/2,y+0.09,-0.43,b-a,0.18,0.92,color);
        wall(W,e,a,b,y+0.18,y+1.05,-0.88,color);
        flat(W,e,a,b,y+1.05,-0.88,-0.8,[0,1,0],color);
        W.quad(e.point(a,y+0.18,-0.8),e.point(b,y+0.18,-0.8),e.point(b,y+1.05,-0.8),e.point(a,y+1.05,-0.8),[-e.n[0],0,-e.n[1]],b-a,0.87,mul(color,0.8));
        side(W,e,a,y+0.18,y+1.05,0,-0.88,flip(t),color);side(W,e,b,y+0.18,y+1.05,0,-0.88,t,color);
        if(R()<0.3)ebox(M,e,a+0.5,y+0.6,-0.45,0.5,0.6,0.4,R()<0.5?PLANT:AC);
        continue;
      }
      if(blocked(rec,e,l-0.1,r+0.1,y,y+fh))continue;
      const roll=R();
      if(roll<spec.cage)cage(B,e,l,r,sill,head,R);
      if(roll>spec.cage*0.6 && roll<spec.cage+spec.ac && sill-y>=0.65)acUnit(B,e,m+(R()-0.5)*Math.max(0,r-l-0.9),sill-0.36);
      else if(roll>=spec.cage+spec.ac && roll<spec.cage+spec.ac+spec.hood)ebox(W,e,m,head+0.06,-0.2,r-l+0.3,0.1,0.5,tint);
    }
    if(axis) {
      wall(W,e,0,len,y-0.1,y+0.1,-0.25,mul(tint,0.92));
      flat(W,e,0,len,y+0.1,-0.25,0.05,[0,1,0],tint);
    }
  }
  if(slot>=0) {
    const u=slot*bw,l=u+0.25,r=u+bw-0.25,S=1.8;
    wall(W,e,u,l,y0,y1,0,tint);wall(W,e,r,u+bw,y0,y1,0,tint);
    wall(W,e,l,r,y0,y1,S,mul(tint,0.32));
    side(W,e,l,y0,y1,0,S,t,mul(SHADE,0.7));side(W,e,r,y0,y1,0,S,flip(t),mul(SHADE,0.7));
    flat(W,e,l,r,y0+0.02,0,S,[0,1,0],DEEP);
    for(const k of [0.3,0.6])ebox(M,e,l+(r-l)*k,(y0+y1)/2,S-0.15,0.12,y1-y0,0.12,[0.3,0.3,0.28]);
    for(let y=y0+2;y<y1-1;y+=spec.fh*2)acUnit({[METAL]:M},{...e,point:(uu,yy,d=0)=>e.point(uu,yy,d+S-0.55)},l+0.55+(Math.round(y)%2)*(r-l-1.1),y);
  }
}

function curtain(B,e,y0,y1,spec) {
  const W=B[WALL],G=B[GLASS],M=B[METAL],len=e.length,t=tangent(e);
  const rows=Math.max(1,Math.round((y1-y0)/spec.fh)),fh=(y1-y0)/rows,D=0.14;
  for(let row=0;row<rows;row++) {
    const y=y0+row*fh,sp=y+0.95;
    wall(W,e,0,len,y,sp,0,spec.spandrel);
    wall(G,e,0,len,sp,y+fh,D,[0.8,0.86,0.9],[-1,spec.lit,0]);
    flat(W,e,0,len,sp,0,D,[0,1,0],spec.spandrel);
    if(row<rows-1)flat(W,e,0,len,y+fh,0,D,[0,-1,0],DEEP);
  }
  side(W,e,0,y0,y1,0,D,t,SHADE);side(W,e,len,y0,y1,0,D,flip(t),SHADE);
  if(straight(e))for(let u=0.8;u<len-0.4;u+=1.6)ebox(M,e,u,(y0+y1)/2,-0.08,0.12,y1-y0,0.34,[0.62,0.66,0.66]);
}

function shopUV(i){const x=(i%4)/4;return [x+0.004,0.02,x+0.25-0.004,0.98];}
function shops(B,e,rec,spec,R,top) {
  const W=B[spec.wallMat],M=B[METAL],S=B[SHOP],G=B[GLASS],len=e.length,col=mul(spec.tint,0.8),H=Math.min(4.8,top),head=Math.min(3.9,H-0.3),t=tangent(e);
  const cuts=[0];
  for(const z of rec.piers||[]){const u=(z-e.a[1])*t[2]+(0-e.a[0])*t[0];if(u>1.5 && u<len-1.5)cuts.push(u);}
  if(cuts.length===1)for(let u=4.5;u<len-2;u+=4.5)cuts.push(u);
  cuts.push(len);cuts.sort((a,b)=>a-b);
  for(const u of cuts)wall(W,e,Math.max(0,u-0.25),Math.min(len,u+0.25),0,H,0,col);
  for(let i=0;i<cuts.length-1;i++) {
    const a=cuts[i]+0.25,b=cuts[i+1]-0.25,variant=(rec.n*5+i*3+(spec.kind==='port'?0:1))%9;
    if(b-a<0.8)continue;
    wall(W,e,a,b,head,H,0,spec.tint);
    const shutter=spec.kind==='port'?variant%3!==1:variant===0;
    if(shutter) {
      wall(M,e,a,b,0,head,0.12,[0.52,0.54,0.52]);
      for(let y=0.3;y<head-0.1;y+=0.32)wall(M,e,a,b,y,y+0.05,0.1,[0.34,0.36,0.35]);
      side(W,e,a,0,head,0,0.12,t,SHADE);side(W,e,b,0,head,0,0.12,flip(t),SHADE);
      flat(W,e,a,b,head,0,0.12,[0,-1,0],DEEP);
      continue;
    }
    const D=1.6,warm=[0.22,0.16,0.09];
    S.tile(e.point(b,0.02,D),e.point(a,0.02,D),e.point(a,head,D),e.point(b,head,D),[e.n[0],0,e.n[1]],shopUV(rec.n+i*3));
    side(W,e,a,0.02,head,0,D,t,col,warm);side(W,e,b,0.02,head,0,D,flip(t),col,warm);
    flat(W,e,a,b,head,0,D,[0,-1,0],[0.9,0.88,0.8],[0.55,0.47,0.34]);
    flat(W,e,a,b,0.04,0,D,[0,1,0],[0.42,0.4,0.36]);
    const half=variant===1;
    if(half) {
      wall(M,e,a,b,2.5,head,0.12,[0.52,0.54,0.52]);
      for(let y=2.7;y<head-0.1;y+=0.32)wall(M,e,a,b,y,y+0.05,0.1,[0.34,0.36,0.35]);
    } else wall(G,e,a,b,head-0.5,head,0.14,[0.8,0.85,0.85],[0.5,0.38,0.22]);
    const posts=Math.max(1,Math.round((b-a)/1.4));
    for(let k=0;k<=posts;k++){const u=a+(b-a-0.06)*k/posts;wall(M,e,u,u+0.06,0,half?2.5:head-0.5,0.15,FRAME);}
    if(!half)wall(M,e,a,b,head-0.56,head-0.5,0.15,FRAME);
    wall(M,e,a,b,0.02,0.32,0.15,[0.3,0.32,0.31]);
  }
  if(top>H+0.05) {
    wall(W,e,0,len,H,top,0,spec.tint);
    if(straight(e))ebox(W,e,len/2,top-0.12,-0.15,len,0.25,0.4,mul(spec.tint,0.9));
  }
  if(straight(e))ebox(W,e,len/2,H,-0.1,len,0.16,0.3,mul(spec.tint,0.9));
}

function parapet(B,poly,y,spec,rail) {
  const W=B[spec.wallMat===TILE?WALL:spec.wallMat],M=B[METAL],color=mul(spec.tint,0.85);
  for(let k=0;k<poly.length;k++) {
    const e=edge(poly[k],poly[(k+1)%poly.length]);
    wall(W,e,0,e.length,y,y+1,0,color);
    W.quad(e.point(0,y,0.2),e.point(e.length,y,0.2),e.point(e.length,y+1,0.2),e.point(0,y+1,0.2),[-e.n[0],0,-e.n[1]],e.length,1,mul(color,0.8));
    flat(W,e,0,e.length,y+1,0,0.2,[0,1,0],color);
    if(rail && straight(e)) {
      ebox(M,e,e.length/2,y+2,0.1,e.length,0.06,0.06,FRAME);
      for(let u=0.1;u<e.length;u+=1.8)ebox(M,e,u,y+1.5,0.1,0.05,1,0.05,FRAME);
    }
  }
}

function rooftop(B,poly,top,rec,spec,R,tier) {
  const W=B[spec.wallMat===TILE?WALL:spec.wallMat],M=B[METAL],s=rec.side;
  const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),w=x1-x0,d=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2;
  if(w<4 || d<4)return;
  if(rec.tank && rec.h-top<0.01)for(const dx of [-1.05,1.05])for(const dz of [-1.15,1.15])M.box(rec.tank[0]+dx,top+0.13,rec.tank[1]+dz,0.14,0.26,0.14,DEEP);
  if(tier.spire) {
    M.box(cx,top+0.8,cz,Math.min(5,w*0.6),1.6,Math.min(5,d*0.6),[0.55,0.6,0.62]);
    const L=8+R()*10;M.box(cx,top+1.6+L/2,cz,0.25,L,0.25,[0.75,0.78,0.78]);
    M.box(cx,top+1.6+L,cz,0.4,0.4,0.4,[0.6,0.1,0.1],[2.2,0.25,0.2]);
    return;
  }
  if(rec.h<=7.6)return;
  if(spec.kind!=='slab' || tier.crown) {
    const hw=Math.min(3.4,w*0.34),hd=Math.min(3,d*0.24),hh=2.7,hx=cx-s*w*0.12,hz=cz+d*0.26;
    W.box(hx,top+hh/2,hz,hw,hh,hd,mul(spec.tint,0.9));
    W.box(hx,top+hh+0.08,hz,hw+0.3,0.16,hd+0.3,mul(spec.tint,0.75));
    B[METAL].quad([hx+s*(hw/2+0.02),top,hz-0.45],[hx+s*(hw/2+0.02),top,hz+0.45],[hx+s*(hw/2+0.02),top+2.1,hz+0.45],[hx+s*(hw/2+0.02),top+2.1,hz-0.45],[s,0,0],0.9,2.1,DEEP,[0.05,0.04,0.02]);
  }
  const units=2+Math.floor(R()*3);
  for(let i=0;i<units;i++) {
    const ux=cx-s*(w/2-1.1),uz=cz+d*0.1+(i-units/2)*1.15;
    M.box(ux,top+0.45,uz,0.85,0.9,1,AC);
    M.quad([ux-0.3,top+0.91,uz-0.35],[ux+0.3,top+0.91,uz-0.35],[ux+0.3,top+0.91,uz+0.35],[ux-0.3,top+0.91,uz+0.35],[0,1,0],0.6,0.7,DEEP);
  }
  if(spec.kind==='slab' && !tier.crown)return;
  if(R()<0.55) {
    const L=4+R()*6,ax=cx+s*w*0.2,az=cz-d*0.3;
    M.box(ax,top+L/2,az,0.12,L,0.12,FRAME);
    for(let k=1;k<=3;k++)M.box(ax,top+L*(0.45+k*0.15),az,0.06,0.05,1.8-k*0.35,FRAME);
  }
  if(spec.kind==='tonglau' && R()<0.4) {
    const sx0=cx+s*0.2,sx1=cx+s*(w*0.42),sz0=cz-d*0.05,sz1=cz+d*0.18,wx=Math.abs(sx1-sx0),wz=sz1-sz0,lowY=top+2,highY=top+2.4;
    W.box((sx0+sx1)/2,top+1,(sz0+sz1)/2,wx,2,wz,mul(spec.tint,0.7));
    const xa=sx0-s*0.2,xb=sx1+s*0.2,k=(lowY-highY)/(xb-xa),n=new THREE.Vector3(-k,1,0).normalize().toArray();
    M.quad([xa,highY,sz0-0.2],[xa,highY,sz1+0.2],[xb,lowY,sz1+0.2],[xb,lowY,sz0-0.2],n,wz+0.4,Math.hypot(xb-xa,0.4),RUSTY);
    for(const [z,nz] of [[sz0,-1],[sz1,1]])W.triangle([sx0,lowY,z],[sx1,lowY,z],[sx0,highY,z],[0,0,nz],[[0,0],[1,0],[0,1]],mul(spec.tint,0.7),[0,0,0]);
  }
}

function buildOne(B,rec,R) {
  const spec=specFor(rec,R),mass=massing(rec,spec,R),s=rec.side;
  for(const tier of mass.tiers) {
    const poly=tier.poly;
    for(let k=0;k<poly.length;k++) {
      const e=edge(poly[k],poly[(k+1)%poly.length]),facing=e.n[0]*s,street=facing>0.95;
      if(tier.ground) {
        if(street)shops(B,e,rec,spec,R,tier.top);
        else if(facing>0.3)wall(B[spec.wallMat],e,0,e.length,tier.bottom,tier.top,0,spec.tint);
        else wall(B[FLAT],e,0,e.length,tier.bottom,tier.top,0,spec.tint);
      } else if(tier.curtain) curtain(B,e,tier.bottom,tier.top,spec);
      else if(tier.crown) wall(B[WALL],e,0,e.length,tier.bottom,tier.top,0,mul(spec.tint,0.9));
      else if(street || (facing>0.3 && e.length>2.4)) windows(B,e,tier.bottom,tier.top,spec,R,rec,street);
      else if(facing>0.3) wall(B[spec.wallMat],e,0,e.length,tier.bottom,tier.top,0,spec.tint);
      else wall(B[FLAT],e,0,e.length,tier.bottom,tier.top,0,spec.tint);
      if(tier.cornice && street)ebox(B[spec.wallMat],e,e.length/2,tier.top-0.2,-0.2,e.length,0.4,0.5,mul(spec.tint,0.9));
    }
    (B[spec.wallMat===TILE?WALL:spec.wallMat]).cap(poly,tier.top,mul(spec.tint,0.55));
    if(tier.parapet)parapet(B,poly,tier.top,spec,tier.rail);
    if(tier.roof)rooftop(B,poly,tier.top,rec,spec,R,tier);
  }
  // Inner proxy: the far-LOD box must stay behind every near-LOD surface.
  const main=mass.main.poly,xs=main.map(p=>p[0]),zs=main.map(p=>p[1]),m=(mass.chamfer||0)+0.45;
  let x0=Math.min(...xs)+m,x1=Math.max(...xs)-m;
  const front=rec.depth/2-Math.max(1.8,mass.front+(spec.slot?2.1:0.6));
  if(s>0)x1=Math.min(x1,front);else x0=Math.max(x0,-front);
  const z0=Math.min(...zs)+m,z1=Math.max(...zs)-m,top=Math.max(1,mass.main.top-0.3);
  rec.proxy={x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h:top};
  return spec;
}

export function buildHongKongDetail(api,records,{shopTexture}={}) {
  const mats=materials(m=>api.fogMaterial(m),true);
  const shopMat=api.fogMaterial(new THREE.MeshStandardMaterial({map:shopTexture,emissiveMap:shopTexture,emissive:0xfff1d6,emissiveIntensity:0.85,color:0xddd2b2,roughness:0.7,vertexColors:true}));
  const slotMats=[mats[0],mats[1],mats[2],mats[4],mats[5],shopMat];
  const stats={buildings:records.length,chunks:0,triangles:0,droppedTriangles:0};
  const chunks=new Map();
  for(const rec of records) {
    const bin=Math.floor(rec.s/CHUNK);
    let chunk=chunks.get(bin);
    if(!chunk){const origin=api.track.sample((bin+0.5)*CHUNK).clone();origin.y=0;chunk={origin,builders:slotMats.map(()=>new Lifted(stats))};chunks.set(bin,chunk);}
    for(const b of chunk.builders)b.place(rec,chunk.origin);
    buildOne(chunk.builders,rec,seeded(Math.imul(rec.n+1,73856093)^(rec.side>0?0x9e3779b9:0x85ebca6b)));
  }
  for(const [bin,chunk] of chunks) {
    const group=new THREE.Group(),lod=new THREE.LOD();
    chunk.builders.forEach((b,i)=>{const mesh=b.finish(slotMats[i],`hk-detail-${bin}-${i}`);if(mesh)group.add(mesh);});
    lod.name=`hk-detail-${bin}`;lod.position.copy(chunk.origin);
    lod.addLevel(group,0);lod.addLevel(new THREE.Group(),FAR,0.06);
    api.scene.add(lod);stats.chunks++;
  }
  api.scene.userData.hongkongDetail=stats;
  return stats;
}
