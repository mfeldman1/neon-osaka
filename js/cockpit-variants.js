import * as THREE from 'three';
import { box, ellipsoid, mesh, tube, loft, finalize } from './models/common.js';

function screen(parent,w,h,pos,eye,canvas) {
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const m=mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),pos);
  m.lookAt(eye);return texture;
}

function display(label) {
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=320;
  const x=canvas.getContext('2d');
  x.fillStyle='#07151f';x.fillRect(0,0,640,320);
  x.strokeStyle='#277387';x.lineWidth=6;x.strokeRect(3,3,634,314);
  x.fillStyle='#71e4f4';x.font='bold 30px sans-serif';x.fillText(label,28,46);
  return canvas;
}

function initialize(c) {
  c.variantState={original:c.group.children.map(o=>({o,pos:o.position.clone(),quat:o.quaternion.clone(),scale:o.scale.clone(),visible:o.visible})),follow:c.follow};
  c.follow=function(player,dt,info){
    this.variantState.follow.call(this,player,dt,info);
    if(this.variantKind==='bike'){
      this.group.rotateZ((player.lean||0)*.6);this.group.updateMatrixWorld(true);
      this.clipOns.rotation.y=-(player.steerSm||0)*(player.maxSteer?.(Math.abs(player.speed))??.28);
    }
  };
}

export function applyCockpitVariant(c,def) {
  if(!c.variantState)initialize(c);
  if(c.variantExtras){
    const geometries=new Set(),materials=new Set(),textures=new Set();
    c.variantExtras.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);if(m.map)textures.add(m.map);}});
    c.variantExtras.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
  }
  for(const {o,pos,quat,scale,visible} of c.variantState.original){o.position.copy(pos);o.quaternion.copy(quat);o.scale.copy(scale);o.visible=visible;}
  c.variantKind=def.kind;c.skipRearMirror=def.kind==='bike';c.eye.set(0,def.eyeY,def.eyeZ);
  const extras=new THREE.Group();c.variantExtras=extras;c.group.add(extras);
  const black=new THREE.MeshStandardMaterial({color:0x151a22,roughness:.56,metalness:.3});
  const trim=new THREE.MeshStandardMaterial({color:0x424c58,roughness:.3,metalness:.8});
  const paint=new THREE.MeshStandardMaterial({color:def.color,roughness:.3,metalness:.4});
  const mirrorNodes=[c.rear.m,c.rear.cam,...c.sides.flatMap(s=>[s.m,s.cam])];
  const aim=(mirror,pos,camPos,target)=>{
    mirror.m.position.fromArray(pos);mirror.m.lookAt(c.eye);mirror.cam.position.fromArray(camPos);mirror.cam.lookAt(...target);
  };
  if(def.kind==='car'){
    for(const {o} of c.variantState.original){
      o.position.y+=def.eyeY-1.12;
      o.position.z+=def.eyeZ+.35;
      if(def.id==='countach'&&o.geometry?.type==='CylinderGeometry'){o.scale.x*=2.3;o.scale.z*=2.3;}
    }
  }else{
    for(const {o} of c.variantState.original)o.visible=mirrorNodes.includes(o)||(def.kind==='truck'&&o===c.wheel.parent);
    if(def.kind==='truck'){
      box(extras,black,[2.42,.16,.70],[0,1.98,2.45]);
      box(extras,trim,[2.42,.035,.04],[0,2.075,2.13]);
      for(const s of [-1,1]){
        tube(extras,black,[[s*1.22,2.02,2.92],[s*1.18,3.39,2.48]],.047,true);
        tube(extras,trim,[[s*1.17,2.42,2.83],[s*1.4,2.50,2.87]],.025,true);
        const canvas=display(s<0?'DRIVE / POWER':'ROUTE / OSAKA'),x=canvas.getContext('2d');
        if(s<0){x.fillStyle='#ffffff';x.font='bold 45px sans-serif';x.fillText('READY',35,115);x.fillStyle='#6cdda9';x.fillRect(35,155,480,30);x.font='27px sans-serif';x.fillText('BATTERY  92%     /     750 kW',35,249);}
        else{x.strokeStyle='#29c5df';x.lineWidth=16;x.beginPath();x.moveTo(80,270);x.lineTo(240,270);x.lineTo(240,130);x.lineTo(450,130);x.lineTo(530,80);x.stroke();x.fillStyle='#fff';x.font='24px sans-serif';x.fillText('NEXT  240 m',320,278);}
        screen(extras,.54,.27,[s*.56,2.17,2.68],c.eye,canvas);
        aim(c.sides[s<0?0:1],[s*1.16,2.48,2.95],[s*1.4,2.6,2.1],[s*7,2,-40]);
      }
      c.wheel.parent.position.set(0,2.18,2.18);c.wheel.parent.scale.setScalar(1.25);c.wheel.parent.lookAt(c.eye);
      aim(c.rear,[0,2.34,2.75],[0,2.9,-1.4],[0,2,-40]);
      const label=document.createElement('canvas');label.width=640;label.height=64;
      const x=label.getContext('2d');x.fillStyle='#07151f';x.fillRect(0,0,640,64);x.fillStyle='#71e4f4';x.font='bold 44px sans-serif';x.fillText('REAR CAMERA / LIVE',15,47);
      screen(extras,.46,.046,[0,2.43,2.75],c.eye,label);
    }else{
      c.rear.m.visible=false;
      const glass=new THREE.MeshPhysicalMaterial({color:0x8bb3c4,transparent:true,opacity:.22,roughness:.12,metalness:.1,side:THREE.DoubleSide,depthWrite:false});
      const rings=[];for(let j=0;j<=12;j++){const t=j/12,ring=[];for(let i=0;i<=20;i++){const q=i/20*Math.PI;ring.push([Math.cos(q)*(.31-.07*t),.98+Math.sin(q)*(.07+.13*t),.75+.34*t]);}rings.push(ring);}mesh(extras,loft(rings,false),glass);
      ellipsoid(extras,paint,[.25,.21,.36],[0,.86,.48]);
      ellipsoid(extras,trim,[.065,.012,.075],[0,1.075,.48]);
      tube(extras,paint,[[-.32,.96,.87],[0,.94,1.04],[.32,.96,.87]],.035);
      const bars=new THREE.Group();bars.userData.dynamic=true;bars.position.set(0,1.00,.74);extras.add(bars);c.clipOns=bars;
      for(const s of [-1,1]){
        tube(bars,trim,[[s*.10,0,0],[s*.36,.005,-.025]],.022,true);
        tube(bars,black,[[s*.25,.005,-.025],[s*.37,.005,-.025]],.033,true);
        tube(extras,trim,[[s*.31,1.00,.77],[s*.46,1.10,.88]],.014,true);
        aim(c.sides[s<0?0:1],[s*.47,1.115,.91],[s*.49,1.13,.76],[s*6,.8,-40]);c.sides[s<0?0:1].m.scale.set(.67,.50,1);
      }
    }
  }
  finalize(extras);extras.traverse(o=>o.layers.set(2));
}
