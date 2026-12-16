import * as THREE from 'three';
import { materials, mesh, box, ellipsoid, panel, tube, loft, wheel, plate, flame, finalize, showroomDetail } from './common.js';
import { contactShadowTexture } from '../fx.js';

export function buildMotorcycle(def,plateKind,bmw=false) {
  const car=new THREE.Group(),leanRoot=new THREE.Group(),body=new THREE.Group(),m=materials(def.color);
  car.add(leanRoot);leanRoot.add(body);
  const gold=new THREE.MeshStandardMaterial({color:0xc79a39,metalness:.85,roughness:.25});
  const rim=new THREE.MeshStandardMaterial({color:0x272c33,metalness:.9,roughness:.25,side:THREE.DoubleSide});
  m.brake.side=THREE.DoubleSide;
  const blue=new THREE.MeshStandardMaterial({color:0x1456b5,metalness:.4,roughness:.28,side:THREE.DoubleSide});
  const red=bmw?new THREE.MeshStandardMaterial({color:0xd52833,metalness:.4,roughness:.28,side:THREE.DoubleSide}):m.paint;
  const white=new THREE.MeshStandardMaterial({color:0xe5e7e9,roughness:.62});
  ellipsoid(body,m.black,[.19,.23,.29],[0,.46,-.12]);
  const rings=[],shape=[[1.055,.018,.65,.73],[.95,.19,.64,.86],[.75,.28,.64,.96],[.42,.31,.35,.93],[.04,.29,.22,.83],[-.32,.22,.24,.72]];
  for(let j=0;j<=45;j++){
    const z=1.055-j/45*1.375;let a=shape.at(-2),b=shape.at(-1);
    for(let i=1;i<shape.length;i++)if(z>=shape[i][0]){a=shape[i-1];b=shape[i];break;}
    const t=(a[0]-z)/(a[0]-b[0]),w=a[1]+(b[1]-a[1])*t,lo=a[2]+(b[2]-a[2])*t,hi=a[3]+(b[3]-a[3])*t,ring=[];
    for(let i=0;i<=32;i++){const q=i/32*Math.PI*2;ring.push([Math.cos(q)*w,(lo+hi)/2+Math.sin(q)*(hi-lo)/2,z]);}rings.push(ring);
  }
  mesh(body,loft(rings),m.paint);
  ellipsoid(body,m.paint,[.235,.19,.32],[0,.85,.04]);
  const tail=[];
  const tailEnd=bmw?-1.02:-.84;
  for(const [z,w,y] of [[-.27,.20,.84],[-.51,.16,.91],[tailEnd+.12,.10,.97],[tailEnd,.035,.99]])tail.push([[-w,y-.04,z],[-w,y,z],[0,y+.025,z],[w,y,z],[w,y-.04,z],[-w,y-.04,z]]);
  mesh(body,loft(tail),m.paint);
  ellipsoid(body,m.black,[.16,.035,.21],[0,.916,-.43]);
  tube(body,m.tail,[[-.06,.99,tailEnd+.02],[0,.997,tailEnd-.012],[.06,.99,tailEnd+.02]],.009);
  for(const s of [-1,1]){
    tube(body,red,[[s*.17,.77,.23],[s*.19,.62,-.32],[s*.11,.79,-.52],[s*.17,.77,.23]],.024,true);
    tube(body,m.black,[[s*.29,.69,.51],[s*.31,.54,.21],[s*.25,.34,-.14]],.025);
    const x=bmw?(s<0?.15:.12):.15;
    tube(body,m.black,[[s*.06,.78,1.025],[s*x,.82,.99],[s*.235,.84,.89]],.026);
    tube(body,m.head,[[s*.06,.79,1.045],[s*x,.834,1.005],[s*.23,.85,.905]],.009);
    panel(body,m.black,[[s*.28,.72,.73],[s*.54,.66,.61],[s*.55,.63,.48],[s*.29,.66,.50]]);
    panel(body,m.paint,[[s*.29,.74,.71],[s*.49,.70,.61],[s*.54,.66,.61],[s*.28,.72,.73]]);
    panel(body,m.black,[[s*.297,.68,.31],[s*.303,.48,.26],[s*.24,.39,-.19],[s*.26,.63,-.10]]);
    if(bmw){
      panel(body,blue,[[s*.285,.76,.64],[s*.317,.57,.40],[s*.30,.47,.02],[s*.29,.62,.22]]);
      panel(body,red,[[s*.278,.73,.72],[s*.305,.69,.46],[s*.30,.64,.26],[s*.29,.70,.49]]);
      tube(body,red,[[s*.294,.76,.65],[s*.322,.68,.44],[s*.306,.57,.13]],.012);
      panel(body,blue,[[s*.14,.94,-.65],[s*.10,1.01,-.86],[s*.04,1.026,-.98],[s*.07,.95,-.67]]);
    }
    tube(body,m.chrome,[[s*.15,.46,-.26],[s*.22,.38,-.34]],.019,true);
  }
  const screen=[];
  for(let j=0;j<=12;j++){const t=j/12,z=.78-.35*t,ring=[];for(let i=0;i<=20;i++){const q=i/20*Math.PI;ring.push([Math.cos(q)*(.20-.035*t),.91+Math.sin(q)*(.10+.12*t),z]);}screen.push(ring);}
  mesh(body,loft(screen,false),m.glass);
  const fork=new THREE.Group();fork.position.set(0,.88,.53);leanRoot.add(fork);
  for(const s of [-1,1]){
    tube(fork,gold,[[s*.115,0,0],[s*.115,-.37,.115]],.025,true);
    tube(fork,m.chrome,[[s*.115,-.33,.10],[s*.115,-.58,.17]],.020,true);
    tube(fork,m.black,[[s*.06,.02,-.01],[s*.26,.035,.04]],.018,true);
    ellipsoid(fork,m.black,[.055,.028,.032],[s*.26,.035,.04]);
  }
  const fender=[];
  for(let i=0;i<=18;i++){const a=i/18*Math.PI*.8+.10,ring=[];for(const x of [-.105,.105])ring.push([x,-.58+Math.sin(a)*.335,.17+Math.cos(a)*.335]);fender.push(ring);}
  mesh(fork,loft(fender,false),m.paint);
  const wm={...m,chrome:rim},front=wheel(wm,{radius:def.wheelR,width:.13,style:bmw?'spoke':'tri'}),rear=wheel(wm,{radius:def.wheelR,width:.19,style:bmw?'spoke':'tri'});
  if(!showroomDetail())for(const w of [front,rear]){for(const part of [...w.children])if(part.material!==m.black){const copy=part.clone();copy.scale.x=-1;w.add(copy);}finalize(w);}
  front.position.set(0,-.58,.17);fork.add(front);rear.position.set(0,.30,-.74);leanRoot.add(rear);
  for(const s of (bmw?[-1,1]:[-1]))tube(body,m.chrome,[[s*.14,.48,-.25],[s*.16,.31,-.74]],.045,true);
  tube(body,m.black,[[-.175,.45,-.29],[-.175,.28,-.74]],.017,true);
  if(bmw)tube(body,m.chrome,[[.18,.30,.16],[.24,.26,-.15],[.24,.30,-.49]],.052);
  else {
    ellipsoid(body,rim,[.075,.095,.13],[.225,.26,-.39]);
    for(const y of [.20,.25,.30,.35]){
      tube(body,m.chrome,[[.22,y,-.39],[.25,y,-.54]],.023,true);
      ellipsoid(body,m.black,[.019,.019,.007],[.25,y,-.555]);
    }
  }
  const exhaustPos=bmw?[.24,.30,-.50]:[.25,.275,-.56];
  const flames=[flame(body,...exhaustPos)];
  const rider=new THREE.Group();body.add(rider);
  const suit=bmw?white:new THREE.MeshStandardMaterial({color:0xcb1421,roughness:.65}),accent=bmw?blue:m.black;
  ellipsoid(rider,suit,[.185,.145,.18],[0,.99,-.40]);
  const torso=[];
  for(const [z,w,y,h] of [[-.43,.14,1.01,.13],[-.28,.19,1.08,.15],[-.05,.215,1.13,.16],[.17,.20,1.12,.145],[.25,.12,1.10,.10]]){
    const ring=[];for(let i=0;i<=24;i++){const q=i/24*Math.PI*2;ring.push([Math.cos(q)*w,y+Math.sin(q)*h,z]);}torso.push(ring);
  }
  mesh(rider,loft(torso),suit);
  ellipsoid(rider,accent,[.12,.075,.22],[0,1.25,-.11]);
  ellipsoid(rider,white,[.10,.018,.13],[0,1.28,.01]);
  ellipsoid(rider,suit,[.15,.15,.16],[0,1.27,.33]);
  ellipsoid(rider,m.black,[.139,.072,.058],[0,1.285,.465]);
  ellipsoid(rider,m.glass,[.132,.057,.061],[0,1.298,.472]);
  ellipsoid(rider,suit,[.126,.035,.053],[0,1.217,.465]);
  function limb(mat,a,b,r1,r2){
    const part=mesh(rider,new THREE.CylinderGeometry(r2,r1,new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b)),14),mat);
    part.position.fromArray(a).add(new THREE.Vector3(...b)).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize());
    ellipsoid(rider,mat,[r1,r1,r1],a);ellipsoid(rider,mat,[r2,r2,r2],b);
  }
  for(const s of [-1,1]){
    limb(suit,[s*.13,.99,-.40],[s*.225,.72,.02],.09,.079);
    limb(accent,[s*.225,.72,.02],[s*.18,.41,-.34],.076,.062);
    ellipsoid(rider,white,[.08,.10,.055],[s*.235,.73,.045]);
    ellipsoid(rider,m.black,[.075,.075,.15],[s*.18,.39,-.28]);
    limb(suit,[s*.195,1.12,.15],[s*.225,.98,.29],.079,.071);
    limb(accent,[s*.225,.98,.29],[s*.26,.92,.57],.071,.061);
    ellipsoid(rider,white,[.065,.03,.075],[s*.20,1.18,.14]);
    if(bmw)tube(rider,red,[[s*.14,1.245,.12],[s*.185,1.19,.20]],.018,true);
    ellipsoid(rider,m.black,[.054,.041,.065],[s*.26,.92,.57]);
  }
  const tag=new THREE.Group();tag.position.set(0,.81,tailEnd+.04);tag.scale.setScalar(.53);body.add(tag);plate(tag,m,-.035,0,plateKind);
  mesh(car,new THREE.PlaneGeometry(.9,2.5),new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.65,depthWrite:false}),[0,.009,0],[-Math.PI/2,0,0]);
  finalize(rider);rider.userData.dynamic=true;finalize(fork);fork.userData.dynamic=true;finalize(body);
  return {car,body,wheels:[front,rear],flames,paint:m.paint,rider,steerParts:[fork],leanRoot};
}
