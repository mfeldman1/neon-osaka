import * as THREE from 'three';
import { clamp, damp } from './util.js';

const bankAxis=new THREE.Vector3();

export function updateBike(vehicle,dt,steer=0) {
  if(vehicle.def.kind!=='bike'||!vehicle.leanRoot)return;
  const latAcc=vehicle.yawRate===undefined ? -vehicle.track.curvAt(vehicle.s)*vehicle.speed**2 : vehicle.latAcc;
  vehicle.latAcc=latAcc;
  const target=clamp(Math.atan(latAcc/9.81),-Math.PI*50/180,Math.PI*50/180);
  vehicle.lean=damp(vehicle.lean??0,target,7,dt);
  vehicle.leanRoot.rotation.z=vehicle.lean;
  vehicle.body.rotation.z=0;
  vehicle.wheels.forEach(w=>{w.rotation.y=0;});
  const angle=-steer*(vehicle.maxSteer?.(Math.abs(vehicle.speed))??.28);
  vehicle.steerParts.forEach(p=>{p.rotation.y=angle;});
  vehicle.rider.position.x=-Math.sin(vehicle.lean)*.09;
  vehicle.rider.rotation.z=vehicle.lean*.08;
}

export function bankBikeCamera(camera,vehicle,mode) {
  camera.up.set(0,1,0);
  if(vehicle?.def.kind!=='bike')return;
  bankAxis.set(Math.sin(vehicle.heading),0,Math.cos(vehicle.heading));
  camera.up.applyAxisAngle(bankAxis,(vehicle.lean??0)*(mode===0?.6:.35));
}
