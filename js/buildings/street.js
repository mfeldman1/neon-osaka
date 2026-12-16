import * as THREE from 'three';
import { Builder, edge } from './geometry.js';
import { HALF_W } from '../track.js';
import { JP_FONT } from '../util.js';

const NAMES=['月乃食堂','浪花酒店','花咲珈琲','白梅旅館','青葉書房','丸福寿司','夕凪茶房','南風飯店','星野薬局','春日洋服','梅田商会','銀杏会館','福月餃子','千鳥焼鳥','天満市場','朝日写真'];

export function streetMaterial(city) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d'),colors=['#fff8e5','#dfb447','#ebe7dc','#c96145','#cedbcf','#efe9db','#f5cf71','#f0e7d1'];
  const paint=()=>{for(let i=0;i<32;i++) {
    const x=i%8*128,y=Math.floor(i/8)*256;
    c.fillStyle='#3b3c37';c.fillRect(x,y,128,256);c.fillStyle=colors[i%8];c.fillRect(x+5,y+5,118,246);
    c.fillStyle='#242a29';c.textAlign='center';c.textBaseline='middle';
    if(i<16) [...NAMES[i]].forEach((ch,k)=>{c.font=`44px ${JP_FONT}`;c.fillText(ch,x+64,y+41+k*55);});
    else {
      c.save();c.translate(x+64,y+128);c.rotate(-Math.PI/2);c.font=`42px ${JP_FONT}`;
      c.fillText(NAMES[i-16],0,0,232);c.restore();
    }
  }};
  paint();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  document.fonts.load('44px "Dela Gothic One"',NAMES.join('')).then(()=>{paint();map.needsUpdate=true;}).catch(()=>{});
  return city.fogMaterial(new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0.65,roughness:0.65,side:THREE.DoubleSide}));
}

function uv(i) {const x=i%8/8,y=Math.floor(i/8)/4;return [x+0.004,1-y-0.25+0.004,x+0.125-0.004,1-y-0.004];}

export function tenantSigns(builders,poly,b,spec,index,clear) {
  const sign=builders[6],metal=builders[2],base=spec.retailY||0;
  for(let k=0;k<poly.length;k++) {
    const e=edge(poly[k],poly[(k+1)%poly.length]);
    const facing=e.n[0]*(spec.streetNormal?.[0]??spec.side)+e.n[1]*(spec.streetNormal?.[1]??0);
    if(facing<(spec.cornerShops?-0.1:0.95) || e.length<2.6)continue;
    const u=Math.min(e.length-1.55,0.25),width=Math.min(1.35,e.length*0.23),count=Math.min(5,Math.max(2,Math.floor((b.h-5)/2.9)));
    for(let j=0;j<count;j++) {
      const y=base+5.1+j*2.9,center=e.point(u+width/2,y+1.3,-0.18);
      if(y+2.65>b.h)continue;
      if(!clear(center,Math.hypot(width/2,0.3)))continue;
      const alongX=Math.abs(e.n[0])<0.5;
      metal.box(...center,alongX?width+0.14:0.28,2.75,alongX?0.28:width+0.14,[0.55,0.55,0.5]);
      sign.tile(e.point(u,y,-0.34),e.point(u+width,y,-0.34),e.point(u+width,y+2.65,-0.34),e.point(u,y+2.65,-0.34),[e.n[0],0,e.n[1]],uv((index+j*3)%16));
    }
    const bays=Math.max(1,Math.floor(e.length/5));
    for(const floor of base?[0,base]:[0])for(let j=0;j<bays;j++) {
      const left=(j+0.08)*e.length/bays,right=(j+0.92)*e.length/bays;
      if(clear(e.point((left+right)/2,floor+3.95,-0.15),Math.hypot((right-left)/2,0.25))) {
        const tile=16+(index+j)%16;
        sign.tile(e.point(left,floor+3.55,-0.18),e.point(right,floor+3.55,-0.18),e.point(right,floor+4.4,-0.18),e.point(left,floor+4.4,-0.18),[e.n[0],0,e.n[1]],uv(tile),true);
      }
    }
    const blade=e.length*0.77,center=e.point(blade,base+5.5,-0.8);
    if(clear(center,1.35)) {
      const normal=[e.n[1],0,-e.n[0]];
      sign.tile(e.point(blade,base+4.6,-0.1),e.point(blade,base+4.6,-1.5),e.point(blade,base+6.8,-1.5),e.point(blade,base+6.8,-0.1),normal,uv((index+7)%16));
      metal.box(...e.point(blade,base+6.82,-0.78),Math.abs(e.n[0])>0.5?1.5:0.09,0.09,Math.abs(e.n[0])>0.5?0.09:1.5,[0.42,0.43,0.4]);
    }
  }
  if(b.h>65 || spec.umeda)for(let k=0;k<spec.tiers.at(-1).poly.length;k++) {
    const roof=spec.tiers.at(-1).poly,e=edge(roof[k],roof[(k+1)%roof.length]);
    if(e.n[0]*(spec.streetNormal?.[0]??spec.side)+e.n[1]*(spec.streetNormal?.[1]??0)<0.95)continue;
    const left=e.length*0.2,right=e.length*0.8,y=b.h+0.3;
    sign.tile(e.point(left,y,0.1),e.point(right,y,0.1),e.point(right,y+2,0.1),e.point(left,y+2,0.1),[e.n[0],0,e.n[1]],uv(16+(index+10)%16),true);
    for(const u of [left,right])metal.box(...e.point(u,b.h+0.5,0.2),0.12,3,0.12,[0.48,0.49,0.45]);
  }
}

export function buildUtilities(city,list,stats) {
  const concrete=city.fogMaterial(new THREE.MeshStandardMaterial({color:0xb8b6aa,roughness:0.94,emissive:0x282824}));
  const metal=city.fogMaterial(new THREE.MeshStandardMaterial({color:0x777f7d,metalness:0.45,roughness:0.6}));
  const wireMat=city.fogMaterial(new THREE.MeshStandardMaterial({color:0x353c40,roughness:0.9,side:THREE.DoubleSide}));
  const chunks=new Map(),district=city.theme.buildings.district;
  for(const side of [-1,1]) {
    let previous=null;
    for(let s=40;s<city.track.length;s+=64) {
      if(district && s<district.end+65){previous=null;continue;}
      if(!list.some(b=>b.front&&b.side===side&&b.d<25&&Math.abs(b.s-s)<50)){previous=null;continue;}
      const p=city.track.sample(s,side*(HALF_W+8)),roadY=p.y;p.y=0;
      if(!city.clearOfTrack(p.x,p.z,1.4)){previous=null;continue;}
      const bin=Math.floor(s/360);let chunk=chunks.get(bin);
      if(!chunk){const origin=city.track.sample((bin+0.5)*360);origin.y=0;chunk={origin,poles:[],cans:[],arms:[],wires:new Builder(stats)};chunks.set(bin,chunk);}
      chunk.poles.push({p,y:(10+roadY)/2,h:10+roadY,w:0.22,rot:0});
      const rot=city.track.headingAt(s),r=new THREE.Vector3(Math.cos(rot),0,-Math.sin(rot));
      for(const x of [-0.65,0.65])chunk.cans.push({p:p.clone().addScaledVector(r,x),y:roadY+8.4,h:1.05,w:0.35,rot:0});
      for(const y of [9.1,9.7])chunk.arms.push({p,y:roadY+y,h:0.13,w:2.7,rot});
      if(previous && s-previous.s<70)for(let bundle=0;bundle<4;bundle++) {
        const offset=(bundle-1.5)*0.48;
        const point=t=>{const q=city.track.sample(previous.s+(s-previous.s)*t,side*(HALF_W+8)+offset);q.y+=9.8-1.35*4*t*(1-t);return q;};
        for(let j=0;j<14;j++) {
          const a=point(j/14),b=point((j+1)/14),mid=a.clone().add(b).multiplyScalar(0.5);
          if(!city.clearOfTrack(mid.x,mid.z,0.1))continue;
          chunk.wires.place({x:0,z:0,rot:0},chunk.origin);
          const normal=new THREE.Vector3(b.z-a.z,0,a.x-b.x).normalize().toArray();
          chunk.wires.quad(a.toArray(),b.toArray(),[b.x,b.y+0.045,b.z],[a.x,a.y+0.045,a.z],normal,a.distanceTo(b),0.045);
        }
      }
      previous={s,p};
    }
  }
  const cylinder=new THREE.CylinderGeometry(1,1,1,7),box=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),pos=new THREE.Vector3(),scale=new THREE.Vector3();
  for(const [bin,chunk]of chunks) {
    const lod=new THREE.LOD(),group=new THREE.Group();lod.position.copy(chunk.origin);lod.name=`building-utilities-${bin}`;
    for(const [entries,geometry,material]of [[chunk.poles,cylinder,concrete],[chunk.cans,cylinder,metal],[chunk.arms,box,metal]]) {
      const mesh=new THREE.InstancedMesh(geometry,material,entries.length);
      mesh.name=`building-utility-${bin}-${group.children.length}`;
      entries.forEach((entry,i)=>{pos.copy(entry.p).sub(chunk.origin);pos.y=entry.y;q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,entry.rot);scale.set(entry.w,entry.h,geometry===box?0.13:entry.w);matrix.compose(pos,q,scale);mesh.setMatrixAt(i,matrix);});
      mesh.computeBoundingSphere();group.add(mesh);
    }
    const wires=chunk.wires.finish(wireMat,`building-utility-wires-${bin}`);if(wires)group.add(wires);
    lod.addLevel(group,0);lod.addLevel(new THREE.Group(),380,0.08);city.scene.add(lod);
  }
}
