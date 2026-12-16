import * as THREE from 'three';
import { Builder, polygon, edge } from './geometry.js';
import { facade, rooftop } from './facade.js';
import { materials } from './materials.js';
import { streetMaterial, tenantSigns, buildUtilities } from './street.js';
import { shopMaterials } from './shops.js';
import { PanelBuilder, panelMaterial } from './instances.js';

function randomFor(b, index) {
  let seed=(Math.imul(index+1,73856093)^Math.round(b.x*100)^Math.imul(Math.round(b.z*100),19349663))>>>0;
  return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
}

function massing(b, random, umeda=false) {
  const choice=Math.floor(random()*4),style=umeda?(choice%2?0:3):b.detailStyle ?? (b.h>100?3:choice),floorHeight=3.3+random()*0.3;
  const podium=b.h>65 || umeda ? Math.min(31,b.h*0.5) : Math.min(b.h*0.4,4.8+Math.floor(random()*4)*floorHeight);
  const crown=Math.min(b.h*0.3,10+random()*8), steps=2+Math.floor(random()*2);
  const chamfer=random()<0.7?1+random()*1.8:0;
  const side=b.side || 1, setback=Math.min(b.h>65?4+random()*3:1.1+random()*1.8,Math.max(0,(Math.min(b.w,b.d)-6)*0.5));
  const shift=-side*setback*0.28,stepSize=Math.max(0,Math.min(1.3,(Math.min(b.w,b.d)-setback-5.5)/steps/2));
  const tiers=[{poly:polygon(b.w,b.d,chamfer),bottom:0,top:4.8,ground:true}];
  if(podium>4.9)tiers.push({poly:polygon(b.w,b.d,chamfer),bottom:4.8,top:podium});
  tiers.push({poly:polygon(b.w-setback,b.d-setback,chamfer,shift),bottom:Math.max(4.8,podium),top:b.h-crown});
  for (let i=0;i<steps;i++) {
    const inset=(i+1)*stepSize;
    tiers.push({poly:polygon(b.w-setback-inset*2,b.d-setback-inset*2,chamfer,shift),
      bottom:b.h-crown+i*crown/steps,top:b.h-crown+(i+1)*crown/steps});
  }
  const sloped=!umeda && style===3 && random()<0.25;
  if(sloped)tiers.at(-1).top-=1.4;
  const palette=[[0.96,0.94,0.88],[0.89,0.81,0.68],[0.72,0.77,0.82],[0.99,0.98,0.95],[0.71,0.64,0.55],[0.94,0.83,0.71],[0.78,0.84,0.82],[0.88,0.73,0.66],[0.85,0.84,0.92]];
  return {tiers,style,side,floorHeight,sloped,umeda,cornerShops:b.detailStyle===undefined,tint:palette[Math.floor(random()*palette.length)]};
}

function slopedCrown(builder, poly, h, tint) {
  const xs=poly.map(p=>p[0]),min=Math.min(...xs),max=Math.max(...xs),slope=1.2/(max-min);
  const top=poly.map(p=>[p[0],h-1.2+(p[0]-min)*slope,p[1]]),normal=new THREE.Vector3(-slope,1,0).normalize().toArray();
  for(let i=1;i<poly.length-1;i++)builder.triangle(top[0],top[i],top[i+1],normal,[[0,0],[1,0],[1,1]],tint,[0,0,0]);
  for(let i=0;i<poly.length;i++) {
    const j=(i+1)%poly.length,e=edge(poly[i],poly[j]);
    builder.quad(e.point(0,h-1.4),e.point(e.length,h-1.4),top[j],top[i],[e.n[0],0,e.n[1]],e.length,1.4,tint);
  }
}

function neighbours(b, index) {
  const random=randomFor(b,index+311);
  if (!b.front || b.h>45 || random()>0.75) return [b];
  const count=Math.max(2,Math.min(4,Math.ceil(b.d/10))), result=[];
  for (let i=0;i<count;i++) {
    const z=-b.d/2+(i+0.5)*b.d/count;
    result.push({...b,d:b.d/count-0.08,x:b.x+Math.sin(b.rot)*z,z:b.z+Math.cos(b.rot)*z,
      h:b.h-(i===Math.floor(count/2)?0:random()*1.5),detailStyle:random()<0.8?2:1});
  }
  return result;
}

export function buildDetailedBuildings(city, list, near, projections, edgeDetail) {
  const low=new URLSearchParams(location.search).has('lowres') || new URLSearchParams(location.search).get('q')==='low';
  const mats=materials(m=>city.fogMaterial(m),low);
  mats.push(streetMaterial(city));
  mats.push(...shopMaterials(city));
  panelMaterial(mats[8]);
  const stats={buildings:near.size,chunks:0,triangles:0,droppedTriangles:0};
  const chunks=new Map();
  for (const index of near) {
    const original=list[index], projection=projections.get(index), bin=Math.floor(projection.s/200);
    let chunk=chunks.get(bin);
    if (!chunk) {
      const origin=city.track.sample((bin+0.5)*200).clone(); origin.y=0;
      chunk={origin,levels:[mats.map((_,i)=>i===6 || i===7?new Builder(stats):new PanelBuilder(stats)),[null,null,null,null,null,new Builder(stats)]]};
      chunks.set(bin,chunk);
    }
    for (const [part,b] of neighbours(original,index).entries()) {
      const umeda=projection.s>1280 && projection.s<1700 && b.h>38 && ((projection.s>1360 && projection.s<1500) || index%3!==0);
      const spec=massing(b,randomFor(b,index+part),umeda);
      spec.tenantSeed=index+part;
      spec.side=b.side || (projection.d<0?-1:1);
      if(edgeDetail.has(index)) {
        spec.edgeDetail=true;
        const target=city.track.sample(projection.s),dx=target.x-b.x,dz=target.z-b.z,c=Math.cos(b.rot),s=Math.sin(b.rot);
        const x=c*dx-s*dz,z=s*dx+c*dz;
        spec.streetNormal=Math.abs(x)>Math.abs(z)?[Math.sign(x),0]:[0,Math.sign(z)];
      }
      const roadY=city.track.sample(projection.s).y;
      if(roadY>2 && roadY+4.8<b.h-0.5) {
        spec.retailY=roadY;
        const tiers=[];
        for(const tier of spec.tiers) {
          if(tier.top<=roadY || tier.bottom>=roadY+4.8)tiers.push(tier);
          else {
            if(tier.bottom<roadY)tiers.push({...tier,top:roadY});
            if(tier.top>roadY+4.8)tiers.push({...tier,bottom:roadY+4.8});
          }
        }
        tiers.push({poly:spec.tiers[0].poly,bottom:roadY,top:roadY+4.8,ground:true});
        spec.tiers=tiers.sort((a,b)=>a.bottom-b.bottom);
      }
      const canAwning=(p,r)=>{
        const c=Math.cos(b.rot),s=Math.sin(b.rot);
        return city.clearOfTrack(b.x+c*p[0]+s*p[2],b.z-s*p[0]+c*p[2],r);
      };
      for (let level=0;level<2;level++) {
        const builders=chunk.levels[level], random=randomFor(b,index+9001);
        for (const builder of builders) builder?.place(b,chunk.origin);
        for (const tier of spec.tiers) {
          facade(builders,tier.poly,tier.bottom,tier.top,spec,random,level===1,tier.ground,canAwning);
          (builders[0] || builders[5]).cap(tier.poly,tier.top,spec.tint.map(v=>v*0.64));
        }
        if(spec.sloped)slopedCrown(builders[2]||builders[5],spec.tiers.at(-1).poly,b.h,spec.tint);
        else rooftop(builders,spec.tiers.at(-1).poly,b,random,canAwning,level===1);
        if(level===0&&!b.foodSign)tenantSigns(builders,spec.tiers[0].poly,b,spec,index+part,canAwning);
      }
    }
  }
  for (const [bin,chunk] of chunks) {
    const lod=new THREE.LOD(); lod.name=`building-detail-${bin}`; lod.position.copy(chunk.origin);
    chunk.levels.forEach((builders,level)=>{
      const group=new THREE.Group();
      builders.forEach((builder,i)=>{
        const mesh=builder?.finish(mats[i],`building-detail-${bin}-${level}-${i}`);
        if (mesh) group.add(mesh);
      });
      lod.addLevel(group,level===0?0:250,0.08);
    });
    city.scene.add(lod); stats.chunks++;
  }
  city.buildingDetailStats=stats;
  buildUtilities(city,list,stats);
  return stats;
}
