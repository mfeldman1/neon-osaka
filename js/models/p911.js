import * as THREE from 'three';
import { createModel, finishModel, hull, loft, box, mesh, ellipsoid, panel, tube, glare } from './common.js';

export function buildP911(def,plateKind) {
  const model=createModel({...def,wheelR:.36},{axles:[1.30,-1.15],track:.80,rearTrack:.87,rearWidth:.32}),{body,m}=model;
  hull(body,m.paint,[[2.27,.48,.35,.43],[2.20,.68,.45,.51],[2.04,.85,.53,.56],[1.65,.91,.64,.59],[1.30,.93,.77,.61],[.65,.85,.69,.68],[-.25,.88,.70,.70],[-.90,.98,.77,.73],[-1.40,.99,.77,.73],[-1.85,.91,.65,.68],[-2.15,.80,.52,.59],[-2.27,.65,.44,.51]],[1.30,-1.15],.36);
  const curve=new THREE.CatmullRomCurve3([[.86,.71],[.30,1.23],[-.18,1.31],[-.65,1.26],[-1.12,1.10],[-1.57,.86],[-2.24,.57]].map(([z,y])=>new THREE.Vector3(z,y,0)));
  const glass=[],roof=[],lid=[];
  for(let j=0;j<=80;j++){
    const p=curve.getPoint(j/80),z=p.x,base=z<-1.1?.69+(z+1.1)*.105:.71;
    const width=.70-Math.max(0,-z-.5)*.12,ring=[];
    for(let i=0;i<=24;i++){const a=i/24*Math.PI;ring.push([-Math.cos(a)*width,base+Math.sin(a)*(p.y-base),z]);}
    glass.push(ring);
    if(z<.25&&z>-.63)roof.push(ring.slice(7,18).map(v=>[v[0],v[1]+.008,v[2]]));
    if(z<-1.51)lid.push(ring.map(v=>[v[0],v[1]+.008,v[2]]));
  }
  mesh(body,loft(glass,false),m.glass);mesh(body,loft(roof,false),m.paint);mesh(body,loft(lid,false),m.paint);
  for(const s of [-1,1]) {
    const fender=[];
    for(const [z,rx,ry,cy] of [[2.03,.195,.195,.735],[1.85,.23,.215,.70],[1.55,.245,.23,.66],[1.20,.245,.22,.64],[.85,.22,.14,.65],[.61,.12,.055,.68]]){
      const ring=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI*2;ring.push([s*.68+Math.cos(a)*rx,cy+Math.sin(a)*ry,z]);}fender.push(ring);
    }
    mesh(body,loft(fender,false),m.paint);
    const lamp=new THREE.Group();lamp.position.set(s*.68,.735,2.005);lamp.rotation.x=-.12;body.add(lamp);
    const bezel=mesh(lamp,new THREE.CircleGeometry(.17,40),m.black,[0,0,.035]);bezel.scale.y=1.10;
    const lens=mesh(lamp,new THREE.CircleGeometry(.15,40),m.glass,[0,0,.041]);lens.scale.y=1.10;
    mesh(lamp,new THREE.RingGeometry(.154,.163,40),m.chrome,[0,0,.045]);
    for(const x of [-1,1])for(const y of [-1,1])box(lamp,m.head,[.044,.025,.012],[x*.088,y*.092,.05],[0,0,x*y*.25]);
    glare(body,m,s*.68,.735,2.07,.16);
    box(body,m.black,[.38,.15,.06],[s*.58,.34,2.15],[0,s*.18,0]);
    box(body,m.head,[.32,.018,.018],[s*.58,.47,2.16]);
    panel(body,m.black,[[s*.922,.66,-.53],[s*.978,.70,-.83],[s*.983,.45,-.79],[s*.927,.40,-.53]]);
    const pillar=[];
    for(let j=0;j<=30;j++){const p=curve.getPoint(j/30),w=.70-Math.max(0,-p.x-.5)*.12,b=p.x<-1.1?.69+(p.x+1.1)*.105:.71;pillar.push([s*w*.70,b+(p.y-b)*.72+.015,p.x]);}
    tube(body,m.paint,pillar,.018);
    tube(body,m.black,[[s*.69,.73,-.35],[s*.50,1.255,-.35]],.019);
    tube(body,m.black,[[s*.866,.69,.55],[s*.881,.32,.42],[s*.90,.29,-.51],[s*.918,.66,-.60]],.008);
    box(body,m.chrome,[.018,.028,.13],[s*.89,.67,-.20]);
    box(body,m.black,[.05,.07,1.55],[s*.88,.23,0]);
  }
  box(body,m.black,[1.10,.12,.035],[0,.30,2.26]);
  box(body,m.black,[1.5,.12,.16],[0,.28,-2.18]);
  tube(body,m.tail,[[-.83,.60,-2.13],[-.50,.61,-2.245],[0,.61,-2.285],[.50,.61,-2.245],[.83,.60,-2.13]],.018);
  for(let i=-6;i<=6;i++)box(body,m.black,[.023,.014,.28],[i*.065,.79,-1.75],[.38,0,0]);
  for(const s of [-1,1])box(body,m.paint,[.06,.055,.1],[s*.53,.735,-1.88]);
  box(body,m.paint,[1.49,.035,.25],[0,.775,-1.93],[.08,0,0]);
  return finishModel(model,def,plateKind,{exhaust:.65});
}
