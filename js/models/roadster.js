import * as THREE from 'three';
import { createModel, finishModel, hull, roundedNose, glassCanopy, canopyFrame, box, mesh, tube, plate, finalize } from './common.js';

export function buildRoadster(def,plateKind) {
  const model=createModel(def,{axles:[1.38,-1.42],track:.86,rearTrack:.88,rearWidth:.34,style:'turbine',rimColor:0x6d7178}),{body,m}=model;
  hull(body,m.paint,[[1.80,.945,.575,.61],[1.55,.98,.66,.68],[1.0,.94,.71,.73],[.25,.89,.73,.74],[-.55,.93,.74,.76],[-1.25,1,.83,.83],[-1.78,.99,.78,.80],[-2.12,.92,.62,.68],[-2.35,.79,.56,.63]],[1.38,-1.42],.35);
  roundedNose(body,m.paint,{tip:2.42,join:1.80,width:.945,top:.61,shoulder:.575,tipY:.29});
  const canopy=glassCanopy(body,m,[[.91,.74,.75],[.29,.67,1.13],[-.16,.66,1.20],[-.65,.65,1.15],[-1.18,.61,.95],[-1.65,.56,.79]],.75);
  for(const t of [.24,.60])canopyFrame(body,m.black,canopy,t,.75,.012);
  for(const s of [-1,1]){
    tube(body,m.black,[[s*.40,.46,2.30],[s*.62,.51,2.18],[s*.81,.55,2.03]],.022);
    tube(body,m.head,[[s*.40,.47,2.32],[s*.62,.52,2.20],[s*.81,.56,2.05]],.008);
    tube(body,m.paint,[[s*.91,.73,.72],[s*.94,.73,-.1],[s*1.0,.84,-1.1]],.022);
    tube(body,m.black,[[s*.9,.73,.64],[s*.90,.30,.51],[s*.93,.26,-.65],[s*.96,.75,-.76]],.007);
    box(body,m.chrome,[.015,.022,.15],[s*.945,.71,-.35]);
    tube(body,m.tail,[[s*.06,.61,-2.37],[s*.57,.62,-2.34],[s*.80,.63,-2.20]],.016);
    box(body,m.black,[.035,.075,1.82],[s*.92,.20,-.10]);
  }
  box(body,m.black,[1.45,.11,.25],[0,.24,-2.22]);
  for(let i=-3;i<=3;i++)box(body,m.black,[.022,.13,.32],[i*.2,.20,-2.21]);
  // Open hinged plate above the recessed cold-gas nozzle bay.
  box(body,m.black,[.62,.29,.055],[0,.43,-2.36]);
  const nozzles=[];
  const coldGasFx=new THREE.Group();coldGasFx.name='roadster_cold_gas_nozzles';body.add(coldGasFx);
  function nozzle(pos,dir,size){
    const p=new THREE.Vector3(...pos),d=new THREE.Vector3(...dir).normalize();
    const g=new THREE.CylinderGeometry(size,size*.45,size*.85,24,1,true);g.rotateX(Math.PI/2);
    const outer=mesh(coldGasFx,g,m.chrome,pos);outer.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d);
    const hole=mesh(coldGasFx,new THREE.CircleGeometry(size*.72,24),m.black,p.clone().addScaledVector(d,size*.44).toArray());hole.quaternion.copy(outer.quaternion);
    if(d.z===-1){const rim=mesh(coldGasFx,new THREE.TorusGeometry(size*.91,size*.09,8,32),m.chrome,p.clone().addScaledVector(d,size*.46).toArray());rim.quaternion.copy(outer.quaternion);}
    nozzles.push({pos:p.clone().addScaledVector(d,size*.45),dir:d,size});
  }
  nozzle([0,.43,-2.37],[0,0,-1],.105);
  for(const s of [-1,1])nozzle([s*.21,.43,-2.37],[0,0,-1],.046);
  for(const s of [-1,1])for(const z of [1.92,-1.94])for(const y of [.26,z>0?.56:.72]){
    nozzle([s*(z>0?.93:.97),y,z],[s,0,0],.025);
    nozzle([s*.82,y>.4?(z>0?.56:.73):.19,z],[0,y>.4?1:-1,0],.023);
  }
  const plateHinge=new THREE.Group();plateHinge.position.set(0,.60,-2.38);plateHinge.rotation.x=1.4;plateHinge.userData.dynamic=true;body.add(plateHinge);
  plate(plateHinge,m,-.015,-.085,plateKind);finalize(plateHinge);
  model.nozzles=nozzles;model.coldGasFx=coldGasFx;model.plateHinge=plateHinge;
  return finishModel(model,def,plateKind,{exhaust:false,addPlate:false,mirrorY:.83,mirrorZ:.74});
}
