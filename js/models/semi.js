import * as THREE from 'three';
import { createModel, box, ellipsoid, mesh, panel, tube, plate, finalize } from './common.js';

export function buildSemi(def,plateKind) {
  const model=createModel(def,{axles:[1.8,-1.8,-2.85],track:1.02,rearTrack:1.03,rearWidth:.34,style:'truck'}),{body,m}=model;
  const sections=[[3.25,.015,1.25,1.28],[3.20,.55,.75,1.85],[3.08,.96,.65,2.24],[2.70,1.17,.64,2.66],[2.05,1.23,.64,3.25],[1.10,1.24,.64,3.86],[.10,1.24,.64,3.90],[-.65,1.16,.67,3.58],[-1.25,.97,.72,2.9]];
  const topCurve=new THREE.CatmullRomCurve3(sections.map(([z,w,b,t])=>new THREE.Vector3(z,t,w))),bottomCurve=new THREE.CatmullRomCurve3(sections.map(([z,w,b])=>new THREE.Vector3(z,b,w)));
  m.glass.transparent=true;m.glass.opacity=.86;
  function point(t,q,offset=0){const p=topCurve.getPoint(t),b=bottomCurve.getPoint(t),c=Math.cos(q),s=Math.sin(q);return [Math.sign(c)*Math.abs(c)**.35*(p.z+offset),(b.y+p.y)/2+Math.sign(s)*Math.abs(s)**.35*(p.y-b.y)/2+offset,p.x];}
  const positions=[],paintIndices=[],glassIndices=[];
  for(let j=0;j<=96;j++)for(let i=0;i<=48;i++)positions.push(...point(j/96,i/48*Math.PI*2));
  for(let j=0;j<96;j++){
    const p=topCurve.getPoint((j+.5)/96);
    for(let i=0;i<48;i++){
      const isGlass=p.x<2.96&&p.x>1.85&&i>=1&&i<23;
      const a=j*49+i,b=a+49,target=isGlass?glassIndices:paintIndices;target.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const cab=new THREE.BufferGeometry();cab.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));cab.setIndex([...paintIndices,...glassIndices]);cab.computeVertexNormals();cab.addGroup(0,paintIndices.length,0);cab.addGroup(paintIndices.length,glassIndices.length,1);mesh(body,cab,[m.paint,m.glass]);
  panel(body,m.paint,Array.from({length:48},(_,i)=>point(1,i/48*Math.PI*2)));
  box(body,m.black,[1.75,.22,3.05],[0,.55,-1.73]);
  for(const s of [-1,1]){
    box(body,m.paint,[.13,.43,2.35],[s*1.14,.86,-1.64]);
    panel(body,m.glass,[[s*1.248,2.0,1.63],[s*1.249,2.87,1.39],[s*1.248,2.91,.91],[s*1.249,2.0,.91]]);
    tube(body,m.black,[[s*1.255,1.10,1.69],[s*1.255,3.0,1.65],[s*1.255,3.15,.75],[s*1.255,1.10,.75]],.009,true);
    box(body,m.chrome,[.04,.06,.22],[s*1.27,1.90,1.08]);
    for(const y of [.47,.73,1.0])box(body,m.chrome,[.30,.065,.48],[s*1.16,y,.92]);
    tube(body,m.black,[[s*1.13,2.58,2.18],[s*1.47,2.58,1.98]],.032,true);
    box(body,m.black,[.16,.46,.20],[s*1.46,2.43,1.99]);box(body,m.chrome,[.025,.36,.14],[s*1.55,2.43,1.98]);
    box(body,m.tail,[.27,.12,.04],[s*.87,.68,-3.27]);
    box(body,m.black,[.32,.23,.035],[s*1.03,.25,-3.22]);
  }
  const lightBar=[];
  function halfWidth(t){
    const p=topCurve.getPoint(t),b=bottomCurve.getPoint(t),u=(1.31-(p.y+b.y)/2)/((p.y-b.y)/2);
    return Math.abs(u)>1 ? -1 : p.z*Math.max(0,1-Math.abs(u)**(2/.35))**(.35/2);
  }
  for(let i=0;i<=16;i++){
    const x=-1.08+i/16*2.16;let t=0;
    while(t<.5&&halfWidth(t)<Math.abs(x))t+=.001;
    let lo=Math.max(0,t-.001),hi=t;
    for(let k=0;k<16;k++){const mid=(lo+hi)/2;if(halfWidth(mid)<Math.abs(x))lo=mid;else hi=mid;}
    lightBar.push([x,1.31,topCurve.getPoint(hi).x+.035]);
  }
  tube(body,m.black,lightBar,.048);tube(body,m.head,lightBar.map(([x,y,z])=>[x,y,z+.028]),.023);
  box(body,m.black,[1.10,.11,1.05],[0,1.02,-2.08]);
  const fifth=mesh(body,new THREE.CylinderGeometry(.62,.62,.10,48),m.chrome,[0,1.12,-2.15]);fifth.scale.z=.82;
  box(body,m.black,[.13,.015,.63],[0,1.179,-2.45]);
  box(body,m.black,[2.3,.12,.12],[0,.47,-3.19]);
  box(body,m.black,[.48,.70,.35],[0,1.74,1.59]);ellipsoid(body,m.black,[.30,.10,.31],[0,1.44,1.75]);
  mesh(body,new THREE.TorusGeometry(.20,.025,8,28),m.chrome,[0,1.87,2.10],[-.45,0,0]);
  box(body,m.black,[1.40,.15,.34],[0,1.63,2.30]);
  plate(body,m,-3.275,.62,plateKind);finalize(body);return model;
}
