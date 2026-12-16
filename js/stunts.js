import * as THREE from 'three';
import { HALF_W } from './track.js';
import { clamp, damp, wrapAngle } from './util.js';

const TAU=Math.PI*2,UP=new THREE.Vector3(0,1,0),FORWARD=new THREE.Vector3(0,0,1);
let gauge;

export class Stunt {
  constructor(player,scene) {
    this.player=player;this.scene=scene;this.fuel=100;this.active=false;this.recovery=0;
    this.velocity=new THREE.Vector3();this.pitch=0;this.roll=0;this.pitchRate=0;this.rollRate=0;
    this.accumRoll=0;this.accumPitch=0;this.altitude=0;this.time=0;this.sequence=0;this.trace=[];this.lastLanding=null;this.firing=false;this.turboFiring=0;
    this.input={};this.fx=new ThrusterFX(player,scene);
  }
  record(event) {
    const p=this.player;
    const n=v=>+v.toFixed(3);
    this.trace.push({sequence:this.sequence++,event,time:n(this.time),active:this.active,altitude:n(this.altitude),speed:n(p.speed),s:n(p.s),dist:n(p.dist),lap:Math.floor(p.dist/p.track.length)+1,roll:n(THREE.MathUtils.radToDeg(this.roll)),accumRoll:n(THREE.MathUtils.radToDeg(this.accumRoll)),accumPitch:n(THREE.MathUtils.radToDeg(this.accumPitch)),fuel:n(this.fuel),boost:n(p.meter),recovery:n(this.recovery)});
    if(this.trace.length>2000)this.trace.shift();
  }
  reset() {
    this.active=false;this.recovery=0;this.altitude=0;this.pitch=0;this.roll=0;this.pitchRate=0;this.rollRate=0;
    this.accumPitch=0;this.accumRoll=0;this.velocity.set(0,0,0);this.firing=false;this.turboFiring=0;this.fuel=100;this.lastLanding=null;
    const p=this.player;p.pitch=0;p.roll=0;p.bodyPitch=0;this.fx.clear();p.updateVisual(0);this.record('reset');
  }
  triggerTurbo() { this.turboFiring=1; }
  step(dt,input,sparks) {
    this.time+=dt;this.input=input;this.firing=!!input.thrust&&this.fuel>0;this.turboFiring=Math.max(0,this.turboFiring-dt);
    this.fuel=clamp(this.fuel+dt*(this.firing?-(this.active?14:12):input.thrust?0:this.active?2:14),0,100);
    if(this.recovery>0){
      const p=this.player;this.recovery=Math.max(0,this.recovery-dt);
      p.speed*=Math.exp(-.3*dt);const pos=p.track.sample(p.s+p.speed*dt,p.d);p.pos.copy(pos);this.project(dt);
      p.heading=p.track.headingAt(p.s)+TAU*this.recovery/1.05;p.roll=0;p.pitch=0;p.bodyPitch=0;p.updateVisual(dt);
      if(this.recovery===0){p.heading=p.track.headingAt(p.s);p.updateVisual(0);this.record('recovered');}
      return true;
    }
    if(!this.active){
      if(!this.firing)return false;
      if(input.brake>.2&&this.player.speed>20){
        const p=this.player;this.active=true;this.pitch=.38;this.roll=0;this.accumRoll=0;this.accumPitch=0;this.pitchRate=0;this.rollRate=0;this.lastLanding=null;
        this.velocity.set(Math.sin(p.heading)*p.speed,9,Math.cos(p.heading)*p.speed);p.pos.y+=.03;this.record('lift-off');
      }else{this.player.speed=Math.min(this.player.def.vmax+40,this.player.speed+32*dt);return false;}
    }
    for(let remaining=dt;remaining>1e-6;){const h=Math.min(remaining,1/120);this.fly(h,input);remaining-=h;if(!this.active)break;}
    const p=this.player;p.roll=0;p.pitch=0;p.bodyPitch=0;p.updateVisual(dt);
    if(this.active){p.car.rotation.set(-this.pitch,p.heading,this.roll,'YXZ');p.body.rotation.set(0,0,0);}
    if(sparks&&this.firing&&Math.random()<.4){p.car.updateMatrixWorld(true);const pos=p.body.localToWorld(new THREE.Vector3(0,.43,-2.5));sparks.emit(pos,this.velocity.clone().multiplyScalar(.25),new THREE.Color(.2,1.5,3),.22,2);}
    if(Math.floor((this.time-dt)*4)!==Math.floor(this.time*4))this.record('flight');
    return true;
  }
  project(dt) {
    const p=this.player,tr=p.track,lim=HALF_W-1.15;let q=tr.project(p.pos,p.idx),r=tr.right[q.i];
    if(Math.abs(q.d)>lim-1.5){
      const outward=this.velocity.dot(r)*Math.sign(q.d);
      this.velocity.addScaledVector(r,-Math.sign(q.d)*(Math.max(0,outward)*5+(Math.abs(q.d)-(lim-1.5))*14)*dt);
    }
    if(Math.abs(q.d)>lim){p.pos.addScaledVector(r,-(q.d-Math.sign(q.d)*lim));q=tr.project(p.pos,q.i);}
    let ds=q.s-p.s;if(ds>tr.length/2)ds-=tr.length;if(ds< -tr.length/2)ds+=tr.length;
    p.dist+=ds;p.s=q.s;p.d=q.d;p.idx=q.i;return q.y;
  }
  fly(dt,input) {
    const p=this.player;
    this.rollRate=damp(this.rollRate,(input.steer||0)*3.2,10,dt);
    this.pitchRate=damp(this.pitchRate,((input.brake||0)-(input.throttle||0))*2.4,10,dt);
    const dr=this.rollRate*dt,dp=this.pitchRate*dt;this.roll+=dr;this.pitch+=dp;this.accumRoll+=dr;this.accumPitch+=dp;
    p.heading+=wrapAngle(p.track.headingAt(p.s)-p.heading)*(1-Math.exp(-2*dt));
    const nose=new THREE.Vector3(Math.sin(p.heading)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(p.heading)*Math.cos(this.pitch));
    if(this.firing)this.velocity.addScaledVector(nose,28*dt);
    this.velocity.y-=9.81*dt;this.velocity.multiplyScalar(Math.exp(-.055*dt));p.pos.addScaledVector(this.velocity,dt);
    const ground=this.project(dt);this.altitude=p.pos.y-ground;
    if(this.altitude>40){p.pos.y=ground+40;this.altitude=40;this.velocity.y=Math.min(0,this.velocity.y);}
    p.speed=Math.hypot(this.velocity.x,this.velocity.z);p.slip=0;p.yawRate=0;p.latAcc=0;p.updateGearbox(dt,p.speed);
    if(this.altitude<=0&&this.velocity.y<=0)this.land(ground);
  }
  land(ground) {
    const p=this.player,roll=wrapAngle(this.roll),pitch=wrapAngle(this.pitch),clean=Math.abs(roll)<Math.PI*35/180&&Math.abs(pitch)<Math.PI*35/180;
    const labels=[];if(Math.abs(this.accumRoll)>=Math.PI*300/180)labels.push('BARREL ROLL!');
    if(Math.abs(this.accumPitch)>=Math.PI*300/180)labels.push(this.accumPitch>0?'BACKFLIP!':'FRONTFLIP!');
    this.active=false;this.altitude=0;p.pos.y=ground;this.firing=false;
    const boostBefore=p.meter,fuelBefore=this.fuel;
    if(clean&&labels.length){p.addTurboMeter(40);this.fuel=100;p.events.push('stunt:'+labels.join(' + '));}
    if(!clean){p.speed*=.45;this.recovery=1.05;p.events.push('stunt:SPIN OUT');}
    p.heading=p.track.headingAt(p.s)+clamp(wrapAngle(p.heading-p.track.headingAt(p.s)),-.25,.25);
    p.yawRate=0;p.slip=0;p.roll=0;p.pitch=0;p.bodyPitch=0;p.steerSm=0;p.boosting=0;
    this.lastLanding={clean,labels:clean?labels:[],rollDegrees:THREE.MathUtils.radToDeg(roll),pitchDegrees:THREE.MathUtils.radToDeg(pitch),accumRollDegrees:THREE.MathUtils.radToDeg(this.accumRoll),accumPitchDegrees:THREE.MathUtils.radToDeg(this.accumPitch),boostBefore,boostAfter:p.meter,fuelBefore,fuelAfter:this.fuel,speedAfter:p.speed};
    this.record(clean?'clean landing':'bad landing');
  }
  dispose(){this.fx.dispose();}
}

class ThrusterFX {
  constructor(player,scene) {
    this.player=player;this.scene=scene;this.root=new THREE.Group();player.body.add(this.root);this.cursor=0;this.spawn=0;
    const geo=new THREE.ConeGeometry(1,1,12,1,true);geo.translate(0,.5,0);
    const mat=(color,opacity)=>new THREE.MeshBasicMaterial({color:new THREE.Color(...color),transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
    this.outer=new THREE.InstancedMesh(geo,mat([.76,.84,.89],.42),19);this.inner=new THREE.InstancedMesh(geo.clone(),mat([1,1,1],.68),19);
    for(const m of [this.outer,this.inner]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;this.root.add(m);m.count=0;}
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const x=canvas.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'white');g.addColorStop(.2,'#e8eff2');g.addColorStop(1,'#e8eff200');x.fillStyle=g;x.fillRect(0,0,64,64);
    this.texture=new THREE.CanvasTexture(canvas);
    this.glow=new THREE.Sprite(new THREE.SpriteMaterial({map:this.texture,color:new THREE.Color(.82,.9,.94),transparent:true,opacity:.42,depthWrite:false}));this.glow.position.set(0,.43,-2.56);this.root.add(this.glow);
    this.decal=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:this.texture,color:new THREE.Color(.82,.9,.94),transparent:true,depthWrite:false}));this.decal.rotation.x=-Math.PI/2;this.decal.scale.setScalar(7);scene.add(this.decal);
    const smokeGeo=new THREE.PlaneGeometry(1,1);this.opacity=new Float32Array(64);smokeGeo.setAttribute('aOpacity',new THREE.InstancedBufferAttribute(this.opacity,1));
    const smokeMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`attribute float aOpacity;varying vec2 vUv;varying float vAlpha;void main(){vUv=uv;vAlpha=aOpacity;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec2 vUv;varying float vAlpha;void main(){float r=length(vUv*2.-1.);float a=exp(-r*r*4.)*(1.-smoothstep(.6,1.,r))*vAlpha;gl_FragColor=vec4(.78,.84,.88,a);}`});
    this.smoke=new THREE.InstancedMesh(smokeGeo,smokeMat,64);this.smoke.frustumCulled=false;scene.add(this.smoke);
    this.particles=Array.from({length:64},()=>({pos:new THREE.Vector3(),vel:new THREE.Vector3(),life:0}));this.dummy=new THREE.Object3D();this.clear();
  }
  clear(){this.root.visible=false;this.decal.visible=false;this.smoke.visible=false;this.particles.forEach(p=>p.life=0);}
  update(dt,stunt,enabled) {
    const p=this.player,mainFiring=stunt.firing||stunt.turboFiring>0;this.root.visible=enabled;const dummy=this.dummy;let count=0;
    for(const nozzle of p.nozzles){
      const main=nozzle.dir.z<-.5,torque=nozzle.pos.clone().cross(nozzle.dir).negate();
      const roll=stunt.active&&Math.abs(stunt.input.steer||0)>.1&&Math.sign(torque.z)===Math.sign(stunt.input.steer)&&Math.abs(torque.z)>.4;
      const pitch=stunt.active&&Math.abs((stunt.input.brake||0)-(stunt.input.throttle||0))>.1&&Math.sign(torque.x)===-Math.sign((stunt.input.brake||0)-(stunt.input.throttle||0))&&Math.abs(torque.x)>1;
      if(!enabled||!(main?mainFiring:(roll||pitch)&&stunt.fuel>0))continue;
      const length=(main?2.3:.7)*(.85+Math.random()*.3)*(main?Math.sqrt(nozzle.size/.105):1);
      dummy.position.copy(nozzle.pos);dummy.quaternion.setFromUnitVectors(UP,nozzle.dir);dummy.scale.set(nozzle.size*1.6,length,nozzle.size*1.6);dummy.updateMatrix();this.outer.setMatrixAt(count,dummy.matrix);
      dummy.scale.multiply(new THREE.Vector3(.48,.72,.48));dummy.updateMatrix();this.inner.setMatrixAt(count++,dummy.matrix);
    }
    this.outer.count=this.inner.count=count;this.outer.instanceMatrix.needsUpdate=true;this.inner.instanceMatrix.needsUpdate=true;
    this.glow.visible=mainFiring;this.glow.scale.setScalar(1.3+Math.random()*.4);
    this.decal.visible=enabled&&mainFiring&&stunt.altitude<12;this.decal.position.copy(p.pos);this.decal.position.y=p.track.sample(p.s).y+.035;this.decal.material.opacity=Math.max(0,.18-stunt.altitude*.02);
    p.car.updateMatrixWorld(true);this.spawn+=enabled&&mainFiring?dt*28:0;
    while(this.spawn>=1){this.spawn--;const particle=this.particles[this.cursor++%64];particle.pos.copy(p.nozzles[0].pos);p.body.localToWorld(particle.pos);particle.vel.copy(FORWARD).multiplyScalar(-5).applyQuaternion(p.car.quaternion);particle.vel.y+=.45;particle.life=.85;}
    let alive=0;
    for(let i=0;i<64;i++){const particle=this.particles[i];particle.life=Math.max(0,particle.life-dt);this.opacity[i]=particle.life/.85*.24;if(particle.life>0){alive++;particle.pos.addScaledVector(particle.vel,dt);dummy.position.copy(particle.pos);dummy.quaternion.identity();dummy.scale.setScalar(.15+(.85-particle.life)*.55);dummy.updateMatrix();this.smoke.setMatrixAt(i,dummy.matrix);}}
    this.smoke.visible=enabled&&alive>0;this.smoke.instanceMatrix.needsUpdate=true;this.smoke.geometry.attributes.aOpacity.needsUpdate=true;
  }
  dispose(){this.root.removeFromParent();this.smoke.removeFromParent();this.decal.removeFromParent();for(const m of [this.outer,this.inner,this.glow,this.smoke,this.decal]){if(!m.isSprite)m.geometry.dispose();m.material.dispose();}this.texture.dispose();}
}

export function updateStunts(player,state,dt) {
  const stunt=player?.stunt,shown=!!stunt&&state!=='title'&&state!=='results'&&state!=='loading';
  if(!gauge){gauge=document.createElement('div');gauge.id='thruster-fuel';gauge.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:20;min-width:230px;padding:9px 16px;border:1px solid #a9c7d0;border-radius:5px;background:#11191ddd;color:#e6f2f5;font:bold 13px monospace;pointer-events:none;box-shadow:0 0 14px #c8e6f044';document.body.append(gauge);}
  gauge.hidden=!shown;
  if(stunt){gauge.textContent=`COLD GAS N₂ ${stunt.firing||stunt.turboFiring>0?'FIRING':`${Math.ceil(stunt.fuel)}%`} ${'▰'.repeat(Math.ceil(stunt.fuel/10))}`;stunt.fx.update(dt,stunt,shown);}
}

export function stuntCamera(camera,player,mode) {
  if(mode===0&&player?.stunt?.active)camera.up.copy(UP).applyQuaternion(player.car.quaternion);
}

export function stuntTest(player,script) {
  if(!player?.stunt)throw Error('Thrusters are not enabled for this vehicle');
  const st=player.stunt,start=st.sequence,events=[];
  for(const step of script){
    if(step.reset){player.place(player.s,0);continue;}
    for(let t=0;t<(step.seconds??12);t+=1/120){
      const input={throttle:0,brake:0,steer:0,boost:false,drift:false,thrust:false,analog:true,...step.input};
      if(st.active&&step.levelPitch!==undefined){const c=clamp((step.levelPitch-st.pitch)*3-st.pitchRate*.7,-1,1);input.brake=Math.max(0,c);input.throttle=Math.max(0,-c);}
      if(st.active&&step.levelRoll!==undefined)input.steer=clamp((step.levelRoll-st.roll)*3-st.rollRate*.8,-1,1);
      const previous=player.events.length;player.update(1/120,input,null);events.push(...player.events.slice(previous));
      const until=step.until,value=step.value??0;
      if(until==='speed'&&player.speed>=value||until==='altitude'&&st.altitude>=value||until==='roll'&&Math.abs(st.accumRoll)>=value||until==='pitch'&&Math.abs(st.accumPitch)>=value||until==='landed'&&st.lastLanding&&!st.active||until==='recovered'&&st.lastLanding&&!st.active&&st.recovery===0)break;
    }
    st.record('script step');
  }
  return {trace:st.trace.filter(r=>r.sequence>=start),events,landing:st.lastLanding,fuel:st.fuel,boost:player.meter};
}
