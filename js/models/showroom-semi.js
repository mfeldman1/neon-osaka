import * as THREE from 'three';
import { withDetail, materials, wheel, mesh, tube, lettering, panelGap, plate } from './common.js';
import { surface, profile, rounded } from './showroom-parts.js';

export function buildSemiShowroom(def,plateKind='naniwa') {
  return withDetail('showroom',()=>{
    const car=new THREE.Group(),body=new THREE.Group(),m=materials(def.color),wheels=[];car.add(body);
    m.glass.color.setHex(0x253946);m.glass.opacity=.76;m.glass.roughness=.055;m.glass.envMapIntensity=1.4;m.glass.side=THREE.FrontSide;
    m.rim=new THREE.MeshStandardMaterial({color:0xa7afb7,metalness:.85,roughness:.23,side:THREE.DoubleSide});
    const frame=new THREE.MeshStandardMaterial({color:0x252a30,metalness:.65,roughness:.48}),rubber=new THREE.MeshStandardMaterial({color:0x14171b,roughness:.88});
    for(const z of [1.80,-1.80,-2.85])for(const s of [-1,1])for(const track of z>0?[1.02]:[.90,1.17]){
      const w=wheel(m,{radius:.52,width:.24,style:'truck',side:s});w.position.set(s*track,.52,z);car.add(w);wheels.push(w);
    }
    const sections=[[-1.16,.97,.67,3.12],[-.85,1.15,.64,3.65],[-.35,1.22,.64,3.87],[.65,1.24,.64,3.91],[1.35,1.24,.64,3.86],[1.65,1.23,.65,3.76],[2.05,1.20,.67,3.46],[2.40,1.15,.69,3.13],[2.80,1.06,.70,2.62],[3.05,.91,.71,2.20],[3.22,.70,.74,1.63],[3.25,.58,.78,1.30]];
    const point=(u,z)=>{
      const [,w,lo,hi]=profile(sections,z),a=-u*Math.PI*2,c=Math.cos(a),sn=Math.sin(a),x=Math.sign(c)*Math.abs(c)**.55*w;
      let y=(lo+hi)/2+Math.sign(sn)*Math.abs(sn)**.55*(hi-lo)/2;
      if(sn<0){const dz=(z-1.8)/.56,cut=Math.abs(dz)<1?1.10*Math.sqrt(1-dz*dz):.64;y=Math.max(y,cut*THREE.MathUtils.smoothstep(Math.abs(x)/w,.65,.86));}
      return [x,y,z];
    };
    const cab=surface(body,m.paint,(u,v)=>point(u,-1.16+4.41*v),512,256),p=cab.geometry.attributes.position,paint=[],glass=[];
    const index=cab.geometry.index.array;
    for(let i=0;i<index.length;i+=3){
      const ids=[index[i],index[i+1],index[i+2]],x=ids.reduce((n,j)=>n+p.getX(j),0)/3,y=ids.reduce((n,j)=>n+p.getY(j),0)/3,z=ids.reduce((n,j)=>n+p.getZ(j),0)/3,w=profile(sections,z)[1];
      const front=z>1.54&&z<3.14&&y>1.76&&y<3.53&&Math.abs(x)<w*.998,side=z>.58&&z<1.38&&y>2.12&&y<3.10&&Math.abs(x)>w*.94;
      (front||side?glass:paint).push(...ids);
    }
    cab.geometry.setIndex([...paint,...glass]);cab.geometry.clearGroups();cab.geometry.addGroup(0,paint.length,0);cab.geometry.addGroup(paint.length,glass.length,1);cab.material=[m.paint,m.glass];
    const nosePoint=(x,y,offset=0)=>{let lo=2.0,hi=3.25;for(let i=0;i<32;i++){const z=(lo+hi)/2,[,w,b,t]=profile(sections,z),q=(y-(b+t)/2)/((t-b)/2),inside=Math.pow(Math.abs(x)/w,2/.55)+Math.pow(Math.abs(q),2/.55)<=1;if(inside)lo=z;else hi=z;}return [x,y,(lo+hi)/2+offset];};
    for(const z of [-1.16,3.25])surface(body,m.paint,(u,v)=>{const p=point(z<0?1-v:v,z),centre=(profile(sections,z)[2]+profile(sections,z)[3])/2,r=.001+.999*u;return [p[0]*r,centre+(p[1]-centre)*r,z];},16,128);
    for(const s of [-1,1]){
      const arch=[];for(let i=0;i<=48;i++){const a=i/48*Math.PI;arch.push([s*1.18,.52+Math.sin(a)*.58,1.80+Math.cos(a)*.58]);}tube(body,m.paint,arch,.016);
      rounded(body,frame,[.14,.25,3.27],[s*.48,.68,-1.60],[0,0,0],.02);
      rounded(body,m.paint,[.14,.42,.75],[s*1.12,.86,-1.08],[0,0,0],.035);
      rounded(body,m.paint,[.48,.055,2.19],[s*1.07,1.10,-2.32],[0,0,0],.026);
      rounded(body,rubber,[.46,.48,.028],[s*1.06,.30,-3.39],[0,0,0],.015);
      for(const z of [-1.80,-2.85]){mesh(body,new THREE.CylinderGeometry(.12,.12,.22,32),rubber,[s*.69,.68,z]);tube(body,frame,[[s*.48,.69,z-.28],[s*.80,.59,z],[s*.48,.69,z+.28]],.035);}
      for(const y of [.52,.79,1.06])rounded(body,m.chrome,[.27,.040,.43],[s*1.13,y,.30],[0,0,0],.012);
      panelGap(body,[[s*1.245,1.25,.18],[s*1.245,3.20,.18],[s*1.245,3.26,1.48],[s*1.245,1.26,1.48],[s*1.245,1.25,.18]],.006);
      rounded(body,m.chrome,[.018,.045,.20],[s*1.255,1.95,.53],[0,0,0],.007);
      tube(body,frame,[[s*1.19,2.72,1.82],[s*1.44,2.72,1.63]],.018,true);
      rounded(body,frame,[.105,.32,.14],[s*1.44,2.60,1.63],[0,0,0],.025);
      rounded(body,m.chrome,[.012,.26,.11],[s*1.50,2.60,1.63],[0,0,0],.012);
      rounded(body,m.tail,[.25,.065,.025],[s*.95,.67,-3.36],[0,0,0],.013);
      lettering(body,'SEMI',{width:.34,height:.075,pos:[s*1.265,1.65,.55],rot:[0,s*Math.PI/2,0],color:'#5c656e'});
    }
    for(let z=-3.05;z<-.4;z+=.40)rounded(body,frame,[1.08,.12,.08],[0,.69,z],[0,0,0],.01);
    for(const z of [-1.80,-2.85])mesh(body,new THREE.CylinderGeometry(.075,.075,2.12,32),frame,[0,.52,z],[0,0,Math.PI/2]);
    rounded(body,frame,[1.16,.16,.92],[0,.95,-2.12],[0,0,0],.035);
    const fifth=new THREE.Shape(),a=Math.asin(.10/.60);fifth.absarc(0,0,.60,-Math.PI/2+a,Math.PI*1.5-a,false);fifth.lineTo(-.10,-.12);fifth.quadraticCurveTo(0,.025,.10,-.12);fifth.closePath();
    mesh(body,new THREE.ExtrudeGeometry(fifth,{depth:.08,bevelEnabled:true,bevelSize:.008,bevelThickness:.005,bevelSegments:3,curveSegments:64}),m.chrome,[0,1.17,-2.12],[Math.PI/2,0,0]);
    for(const x of [-.37,.37])for(const z of [-2.42,-1.82])mesh(body,new THREE.CylinderGeometry(.018,.018,.014,6),frame,[x,1.18,z]);
    tube(body,m.black,[[0,1.05,-1.18],[0,1.57,-1.18],[.45,1.57,-1.18]],.018,true);
    const hose=[];for(let i=0;i<=160;i++){const t=i/160,a=t*Math.PI*14;hose.push([.17+.045*Math.cos(a),1.36+.045*Math.sin(a),-1.14-.50*t]);}tube(body,new THREE.MeshStandardMaterial({color:0x9a4648,roughness:.7}),hose,.007);
    const seat=new THREE.MeshStandardMaterial({color:0x292e35,roughness:.86});
    rounded(body,frame,[1.90,.07,2.10],[0,1.19,1.06],[0,0,0],.035);
    rounded(body,seat,[.57,.16,.58],[0,1.48,1.08],[0,0,0],.06);
    rounded(body,seat,[.55,.70,.14],[0,1.90,.81],[-.12,0,0],.06);
    rounded(body,seat,[.33,.25,.12],[0,2.36,.80],[0,0,0],.045);
    tube(body,frame,[[0,1.3,1.55],[0,1.85,1.89]],.042,true);
    mesh(body,new THREE.TorusGeometry(.21,.022,16,64),seat,[0,1.94,1.95],[-.40,0,0]);
    for(const s of [-1,1]){
      const g=new THREE.Group();g.position.set(s*.47,1.95,1.93);g.rotation.set(-.15,-s*.22,0);body.add(g);
      rounded(g,m.black,[.43,.28,.022],[0,0,0],[0,0,0],.014);
      lettering(g,'N / 00',{width:.35,height:.16,pos:[0,0,.015],color:'#8fced7',background:'#17252e'});
    }
    const lights=[];for(let i=0;i<=48;i++)lights.push(nosePoint(-1.03+i/48*2.06,1.35,.012));tube(body,m.black,lights,.019);tube(body,m.head,lights.map(p=>[p[0],p[1]+.002,p[2]+.024]),.010);
    rounded(body,frame,[1.16,.055,.028],[0,.94,3.24],[0,0,0],.014);
    for(const s of [-1,1])tube(body,m.black,[[s*.90,2.04],[s*.40,2.12],[s*.08,2.12]].map(([x,y])=>nosePoint(x,y,.022)),.008,true);
    lettering(body,'T E S L A',{width:.53,height:.10,pos:nosePoint(0,1.65,.014),color:'#8d979e'});
    plate(body,m,3.282,1.02,plateKind);plate(body,m,-3.36,.50,plateKind);
    car.userData.dedicatedShowroom=true;
    return {car,body,m,wheels,flames:[],showroomInterior:true};
  });
}
