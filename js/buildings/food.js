import * as THREE from 'three';
import { Builder } from './geometry.js';
import { JP_FONT } from '../util.js';

function mount(city,root,frontage,y) {
  const forward=new THREE.Vector3(Math.sin(frontage.rot),0,Math.cos(frontage.rot));
  const toTrack=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize().multiplyScalar(-frontage.side);
  const p=new THREE.Vector3(frontage.x,y,frontage.z).addScaledVector(toTrack,frontage.w/2+2.1);
  root.position.copy(p);root.rotation.y=frontage.rot+frontage.side*Math.PI/2;
}

function support(city,root,z,length,x=1.5,y=0) {
  const builder=new Builder(city.buildingDetailStats);builder.place({x:0,z:0,rot:0},{x:0,z:0});
  for(const side of[-1,1])builder.box(side*x,y,z,0.14,0.16,length,[0.24,0.27,0.25]);
  const mesh=builder.finish(city.fogMaterial(new THREE.MeshStandardMaterial({color:0x717a75,roughness:0.7,vertexColors:true})),'building-food-mount');
  mesh.userData.trackSegments=[[-x,y,z-length/2,-x,y,z+length/2],[x,y,z-length/2,x,y,z+length/2]];root.add(mesh);
}

function instance(geometry,material,positions,name,scale) {
  const mesh=new THREE.InstancedMesh(geometry,material,positions.length),matrix=new THREE.Matrix4(),q=new THREE.Quaternion();
  for(let i=0;i<positions.length;i++)matrix.compose(new THREE.Vector3(...positions[i]),q,scale),mesh.setMatrixAt(i,matrix);
  mesh.computeBoundingSphere();mesh.name=name;return mesh;
}

function crabSign(city) {
  const crab=city.scene.getObjectByName('osaka-mechanical-crab');if(!crab)return;
  const frontage=city.foodSignBuildings?.[0];if(!frontage)return;
  const legs=crab.children.find(o=>o.isInstancedMesh && o.count===16),hulls=[];
  for(const side of[-1,1])for(let i=0;i<4;i++) {
    const point=(x,z)=>[side*x,0,z],hip=point(1.7,1.25),a=point(2.5+i*0.06-0.08*2.5,1.75),b=point(2.5+i*0.06+0.08*2.5,1.75),c=point(3-i*0.08-0.1*2.5,2.1),d=point(3-i*0.08+0.1*2.5,2.1);
    hulls.push([hip,a,b],[a,b,d],[a,d,c]);
  }
  legs.userData.trackHulls=hulls;legs.userData.trackRadius=0.19;
  const material=crab.children[0].material;material.color.setHex(0xf16a32);material.emissive.setHex(0xb73b15);material.emissiveIntensity=0.8;
  const claws=instance(new THREE.SphereGeometry(1,12,8),material,[[-2.45,1,1.05],[2.45,1,1.05]],'building-food-crab-claws',new THREE.Vector3(0.9,0.65,0.55));
  const fingers=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07,0.38,1.7,7),material,4),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1),scale=new THREE.Vector3(1,1,1);
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){q.setFromAxisAngle(axis,(j?1:-1)*0.42);matrix.compose(new THREE.Vector3((i?2.45:-2.45)+(j?0.32:-0.32),1.9,1.05),q,scale);fingers.setMatrixAt(i*2+j,matrix);}
  fingers.name='building-food-crab-fingers';fingers.computeBoundingSphere();crab.add(claws,fingers);
  crab.add(instance(new THREE.SphereGeometry(0.125,10,6),city.fogMaterial(new THREE.MeshBasicMaterial({color:0x211914})),[[-0.72,1.55,1.9],[0.72,1.55,1.9]],'building-food-crab-pupils',scale));
  support(city,crab,-2.2,6,1.7);crab.scale.setScalar(1);mount(city,crab,frontage,7.5);
  city.landmarkTargets.crab.point.copy(crab.children[0].getWorldPosition(new THREE.Vector3()));
  city.scene.add(crab);
}

function fishSkin() {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const c=canvas.getContext('2d');
  c.fillStyle='#f6e8bd';c.fillRect(0,0,1024,512);c.fillStyle='#6b827d';c.fillRect(0,0,1024,122);
  for(let y=105;y<300;y+=32)for(let x=12;x<1024;x+=37){if(y>180 && x>160 && x<350)continue;c.fillStyle=y<160?'#475d59':'#a49e78';c.beginPath();c.ellipse(x+(y%64?14:0),y,5,7,0,0,Math.PI*2);c.fill();}
  c.strokeStyle='rgba(107,94,62,0.18)';c.lineWidth=2;for(let x=0;x<1024;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,512);c.stroke();}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}

function fishSign(city) {
  const fish=city.scene.getObjectByName('osaka-pufferfish-lantern');if(!fish)return;
  const frontage=city.foodSignBuildings?.[1];if(!frontage)return;
  const body=fish.children[0],spots=fish.children[1];fish.remove(spots);spots.geometry.dispose();spots.material.dispose();
  const map=fishSkin();body.material.map=map;body.material.emissiveMap=map;body.material.color.setHex(0xffffff);body.material.emissive.setHex(0xffffff);body.material.emissiveIntensity=0.7;body.material.needsUpdate=true;
  const dark=city.fogMaterial(new THREE.MeshStandardMaterial({color:0x243b3a,roughness:0.5,emissive:0x102323,emissiveIntensity:0.2}));
  fish.add(instance(new THREE.SphereGeometry(1,12,8),city.fogMaterial(new THREE.MeshBasicMaterial({color:0xfff4da})),[[-0.9,0.55,2.43],[0.9,0.55,2.43]],'building-food-fugu-eyes',new THREE.Vector3(0.4,0.45,0.35)));
  fish.add(instance(new THREE.SphereGeometry(1,10,6),dark,[[-0.9,0.55,2.77],[0.9,0.55,2.77]],'building-food-fugu-pupils',new THREE.Vector3(0.2,0.27,0.12)));
  fish.add(instance(new THREE.SphereGeometry(1,10,6),dark,[[0,-0.75,2.36]],'building-food-fugu-mouth',new THREE.Vector3(0.55,0.45,0.3)));
  const spikes=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012,0.09,0.65,5),city.fogMaterial(new THREE.MeshStandardMaterial({color:0x9a9c76,roughness:0.8,emissive:0x5c6244,emissiveIntensity:0.25})),100);
  const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),normal=new THREE.Vector3(),position=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1);let count=0;
  for(let i=0;i<100;i++) {
    const y=1-2*(i+0.5)/100,r=Math.sqrt(1-y*y),a=i*2.3999632297;normal.set(r*Math.cos(a),y,r*Math.sin(a));
    if(normal.z>0.55 && Math.abs(normal.x)<0.65 && y<0.7 && y>-0.5)continue;
    q.setFromUnitVectors(up,normal);position.copy(normal).multiplyScalar(2.72);matrix.compose(position,q,scale);spikes.setMatrixAt(count++,matrix);
  }
  spikes.count=count;spikes.name='building-food-fugu-spikes';spikes.computeBoundingSphere();fish.add(spikes);
  const fins=new Builder(city.buildingDetailStats);fins.place({x:0,z:0,rot:0},{x:0,z:0});
  for(const side of[-1,1])fins.triangle([side*2,0.1,0.3],[side*3.8,1,-0.5],[side*3.8,-1,-0.5],[0,0,1],[[0,0],[1,0],[1,1]],[0.72,0.69,0.45],[0,0,0]);
  fins.triangle([-0.75,2,0],[0,3.5,-0.4],[0.75,2,0],[0,0,1],[[0,0],[1,0],[1,1]],[0.64,0.67,0.45],[0,0,0]);
  fish.add(fins.finish(city.fogMaterial(new THREE.MeshStandardMaterial({color:0xe7d391,vertexColors:true,roughness:0.65,emissive:0xa38d53,emissiveIntensity:0.5,side:THREE.DoubleSide})),'building-food-fugu-fins'));
  support(city,fish,-4.5,10.4,0.8);fish.scale.setScalar(0.72);mount(city,fish,frontage,6.8);
  city.landmarkTargets.pufferfish.point.copy(body.getWorldPosition(new THREE.Vector3()));
  city.scene.add(fish);
}

function gyozaSign(city) {
  const frontage=city.foodSignBuildings?.[2];if(!frontage)return;
  const b=new Builder(city.buildingDetailStats);b.place({x:0,z:0,rot:0},{x:0,z:0});
  const outer=a=>[6.5*Math.cos(a),3.4*Math.sin(a),0.65],inner=a=>[6*Math.cos(a),0.35*Math.sin(a),1.25];
  const back=p=>[p[0],p[1],-0.8],quad=(a,c,d,e,color)=>{const ab=new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a)),ac=new THREE.Vector3().subVectors(new THREE.Vector3(...d),new THREE.Vector3(...a)),n=ab.cross(ac).normalize().toArray();b.quad(a,c,d,e,n,1,2,color);};
  for(let i=0;i<32;i++) {
    const a=i*Math.PI/32,z=(i+1)*Math.PI/32,A=outer(a),B=outer(z),C=inner(z),D=inner(a);
    quad(A,B,C,D,[1,0.81,0.54]);quad(back(D),back(C),back(B),back(A),[0.68,0.43,0.22]);
    quad(A,back(A),back(B),B,[0.89,0.59,0.3]);quad(D,C,back(C),back(D),[0.8,0.49,0.22]);
    if(i>0) {
      const A=outer(a-0.02),B=outer(a+0.02),C=inner(a+0.032),D=inner(a-0.032);A[2]+=0.12;B[2]+=0.12;C[2]+=0.12;D[2]+=0.12;
      quad(A,B,C,D,[1,0.94,0.76]);
      const E=outer(a+0.025),F=outer(a+0.035),G=inner(a+0.047),H=inner(a+0.037);E[2]+=0.04;F[2]+=0.04;G[2]+=0.04;H[2]+=0.04;quad(E,F,G,H,[0.42,0.23,0.1]);
    }
  }
  for(const a of[0,Math.PI]){const A=outer(a),B=inner(a);quad(A,B,back(B),back(A),[0.72,0.43,0.2]);}
  const material=new THREE.MeshStandardMaterial({color:0xffe3a7,vertexColors:true,roughness:0.55,emissive:0xc98d46,emissiveIntensity:0.55});
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;');};
  material.customProgramCacheKey=()=> 'osaka-gyoza-pleats';
  const first=new THREE.Group();first.name='building-canal-gyoza';const body=b.finish(city.fogMaterial(material),'building-food-gyoza-body');body.userData.trackSurface=true;first.add(body);
  support(city,first,-3.5,9.6,3.5,1);first.scale.setScalar(0.45);mount(city,first,frontage,6.5);
  city.scene.add(first);
}

function lanterns(city) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
  const paint=()=>{for(let half=0;half<2;half++){c.fillStyle=half?'#b83727':'#fff0c8';c.fillRect(half*512,0,512,256);c.fillStyle='#593525';c.fillRect(half*512,0,512,12);c.fillRect(half*512,244,512,12);c.fillStyle=half?'#fff5d8':'#292b27';c.font=`39px ${JP_FONT}`;c.textAlign='center';c.textBaseline='middle';for(let j=0;j<4;j++)[...'大阪王将'].forEach((ch,i)=>c.fillText(ch,half*512+64+j*128,44+i*55));}};
  paint();const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  document.fonts.load('39px "Dela Gothic One"','大阪王将').then(()=>{paint();map.needsUpdate=true;}).catch(()=>{});
  const mat=city.fogMaterial(new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:0.8,roughness:0.8}));
  const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,10),mat,40),caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6,0.6,0.1,12),city.fogMaterial(new THREE.MeshStandardMaterial({color:0x593525,roughness:0.75})),80);
  lamps.name='building-canal-lanterns';caps.name='building-canal-lantern-ribs';
  const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),scale=new THREE.Vector3(),d=city.theme.buildings.district;let count=0;
  for(let i=0;i<40;i++) {
    const stack=i<16,s=stack?(i<8?311:537):20+(i-16)*20,p=city.track.sample(s,d.side*(stack?31:d.canalNear-0.5));p.y=stack?3+(i%8)*3.3:2.5;
    scale.set(stack?2:0.82,stack?1.7:1.05,stack?2:0.82);if(!city.clearOfTrack(p.x,p.z,stack?2.1:0.85))continue;
    q.setFromAxisAngle(up,city.track.headingAt(s)+d.side*(Math.PI/2+0.4)+(i%2?Math.PI:0));matrix.compose(p,q,scale);lamps.setMatrixAt(count,matrix);
    for(let j=0;j<2;j++){const y=p.y+(j?1:-1)*(stack?1.5:0.9);matrix.makeScale(stack?1.5:1,1,stack?1.5:1);matrix.setPosition(p.x,y,p.z);caps.setMatrixAt(count*2+j,matrix);}count++;
  }
  lamps.count=count;caps.count=count*2;for(const mesh of[lamps,caps]){mesh.computeBoundingSphere();city.scene.add(mesh);}
  const mounts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),caps.material,4);let mountCount=0;
  for(const s of[311,537]) {
    const p=city.track.sample(s,d.side*31);q.setFromAxisAngle(up,city.track.headingAt(s)+d.side*Math.PI/2);
    if(city.clearOfTrack(p.x,p.z,0.2)){p.y=15;matrix.compose(p,q,scale.set(0.2,30,0.2));mounts.setMatrixAt(mountCount++,matrix);}
    city.track.sample(s,d.side*44.5,p);
    if(city.clearOfTrack(p.x,p.z,13.6)){p.y=24;matrix.compose(p,q,scale.set(0.2,0.2,27));mounts.setMatrixAt(mountCount++,matrix);}
  }
  mounts.count=mountCount;mounts.name='building-food-lantern-mounts';mounts.computeBoundingSphere();city.scene.add(mounts);
}

export function buildFoodSigns(city) {crabSign(city);fishSign(city);gyozaSign(city);lanterns(city);}
