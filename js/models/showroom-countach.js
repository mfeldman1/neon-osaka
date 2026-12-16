import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { withDetail, materials, mesh, wheel, tube, ellipsoid, lettering, interior, panelGap, plate } from './common.js';

function surface(parent, material, fn, nu=48, nv=96) {
  const positions=[],uv=[],indices=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){positions.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  return mesh(parent,g,material);
}
function quad(parent,material,a,b,c,d,bulge=0) {
  return surface(parent,material,(u,v)=>a.map((n,k)=>(n*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v+(k===1?Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*bulge:0)),32,36);
}
function rounded(parent,mat,size,pos,rot=[0,0,0],radius=.008) {
  return mesh(parent,new RoundedBoxGeometry(...size,3,Math.min(radius,...size.map(n=>n*.35))),mat,pos,rot);
}
const sections=[[-2.07,.88,.60,.63],[-1.90,.96,.67,.71],[-1.27,.995,.72,.72],[-.90,.96,.72,.72],[-.52,.92,.70,.70],[.15,.91,.67,.68],[.85,.92,.7372,.7372],[1.18,.98,.65,.61],[1.65,.96,.49,.49],[1.90,.91,.37,.36],[2.07,.81,.29,.30]];
function section(z) {
  let i=0;while(i<sections.length-2&&z>sections[i+1][0])i++;
  const t=THREE.MathUtils.clamp((z-sections[i][0])/(sections[i+1][0]-sections[i][0]),0,1),p=sections[Math.max(0,i-1)],a=sections[i],b=sections[i+1],q=sections[Math.min(sections.length-1,i+2)];
  return a.map((n,k)=>{const v0=(b[k]-p[k])*.5,v1=(q[k]-n)*.5;return k===0?z:k>=2&&z>=.85?.42+(2.07-z)*.26:(2*n-2*b[k]+v0+v1)*t*t*t+(-3*n+3*b[k]-2*v0-v1)*t*t+v0*t+n;});
}
const axles=[1.18,-1.27],archR=.395;
function arch(z) {
  let y=.18;
  for(const axle of axles){const d=Math.abs(z-axle)/archR;if(d<1)y=Math.max(y,.18+.52*Math.min(1,(1-d)/.30));}
  return y;
}
function edge(z) {return Math.max(section(z)[2],arch(z)+.012);}
function top(x,z) {const [,w,,deck]=section(z),u=Math.abs(x)/w,t=THREE.MathUtils.smoothstep(u,.65,.90);return deck+(edge(z)-deck)*t+.005*(1-u*u);}
function sideX(y,z) {const [,w]=section(z),t=THREE.MathUtils.clamp((y-arch(z))/(edge(z)-arch(z)),0,1);return w-.024*Math.sin(Math.PI*t)-.025*(1-t);}
function archPoint(s,axle,t,inset=0) {const z=axle-archR+2*archR*t;return [s*(section(z)[1]+.003-inset),arch(z)+.002,z];}

export function buildCountachShowroom(def,plateKind='naniwa') {
  return withDetail('showroom',()=>{
    const car=new THREE.Group(),body=new THREE.Group(),m=materials(def.color),wheels=[];car.add(body);
    m.glass.color.setHex(0x13232b);m.glass.opacity=.78;m.glass.metalness=.28;m.glass.roughness=.065;m.glass.envMapIntensity=1.65;
    m.paint.roughness=.25;m.paint.envMapIntensity=1.2;
    m.rim=new THREE.MeshStandardMaterial({color:0xe4e7eb,metalness:.72,roughness:.20,side:THREE.DoubleSide,envMapIntensity:1.8});
    const liner=new THREE.MeshStandardMaterial({color:0x101216,roughness:.94,side:THREE.DoubleSide});
    for(const [index,z] of axles.entries())for(const s of [-1,1]) {
      const width=index?.36:.25,w=wheel(m,{radius:.34,width,style:'dial',side:s}),rim=.34*.76,face=s*(width*.5+.005);
      for(const part of [...w.children])if(part.geometry?.type==='ExtrudeGeometry'){w.remove(part);part.geometry.dispose();}
      const dish=new THREE.Shape();dish.absarc(0,0,rim*.99,0,Math.PI*2,false);
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2,hole=new THREE.Path();hole.absarc(Math.cos(a)*rim*.60,Math.sin(a)*rim*.60,rim*.245,0,Math.PI*2,true);dish.holes.push(hole);}
      mesh(w,new THREE.ExtrudeGeometry(dish,{depth:.025,bevelEnabled:true,bevelSegments:4,bevelSize:.005,bevelThickness:.005,curveSegments:48}),m.rim,[face,0,0],[0,s*Math.PI/2,0]);
      mesh(w,new THREE.RingGeometry(rim*.96,rim*1.025,128),m.rim,[face+s*.005,0,0],[0,s*Math.PI/2,0]);
      w.traverse(part=>{if(part.material?.color?.getHex()===0xd6a13b){part.position.x=face-s*.075;part.position.z=rim*.81;}});
      w.position.set(s*(index?.81:.86),.34,z);car.add(w);wheels.push(w);
    }
    // The side shells stop at the arch openings; the inner liners close the wheel wells.
    for(const s of [-1,1]) {
      surface(body,m.paint,(u,v)=>{const z=-2.07+4.14*v,y=arch(z)+(edge(z)-arch(z))*u;return [s*sideX(y,z),y,z];},32,360);
      for(const axle of axles){
        surface(body,liner,(u,v)=>{const p=archPoint(s,axle,v),x=s*(.70+(Math.abs(p[0])-.70)*u);return [x,Math.min(p[1],top(x,p[2]))-.012,p[2]];},18,96);
        tube(body,m.paint,Array.from({length:97},(_,i)=>archPoint(s,axle,i/96)),.008);
        rounded(body,m.paint,[.045,.055,.50],[s*.96,.23,axle-.38],[0,0,0],.01);
      }
      for(const [z0,z1] of [[-.9,.85]])surface(body,m.paint,(u,v)=>{const z=z0+(z1-z0)*v,x=s*(.77+(section(z)[1]-.77)*u);return [x,top(x,z),z];},32,160);
    }
    for(const [z0,z1] of [[-2.07,-.90],[.85,2.07]])surface(body,m.paint,(u,v)=>{const z=z0+(z1-z0)*v,x=(u*2-1)*section(z)[1];return [x,top(x,z),z];},112,100);
    for(const z of [-2.07,2.07])surface(body,m.paint,(u,v)=>{const x=(u*2-1)*section(z)[1];return [x,.18+(top(x,z)-.18)*v,z+(z>0?1:-1)*.012*Math.sin(Math.PI*v)];},96,32);
    rounded(body,liner,[1.35,.028,3.85],[0,.17,0]);
    interior(body,m,{pos:[0,.20,-.08],scale:.83,width:1.36});
    quad(body,m.glass,[-.765,.711,.85],[.765,.711,.85],[.58,1.045,-.04],[-.58,1.045,-.04],.016);
    quad(body,m.paint,[-.58,1.045,-.04],[.58,1.045,-.04],[.575,1.045,-.72],[-.575,1.045,-.72],.025);
    quad(body,m.glass,[-.575,1.04,-.72],[.575,1.04,-.72],[.76,.73,-.91],[-.76,.73,-.91],.008);
    for(const s of [-1,1]) {
      const frame=[[s*.765,.714,.85],[s*.58,1.046,-.04],[s*.575,1.046,-.72],[s*.765,.73,-.89],[s*.765,.714,.85]];
      quad(body,m.glass,frame[0],frame[1],frame[2],frame[3],.008);
      tube(body,m.paint,frame,.017,true);
      tube(body,m.black,[[s*.756,.76,.66],[s*.754,.76,-.73]],.005);
      tube(body,m.black,[[s*.65,.96,-.30],[s*.756,.76,-.30]],.006);
      panelGap(body,[[s*.77,.707,.81],[s*.90,.65,.63],[s*.917,.28,.47],[s*.919,.265,-.57],[s*.954,.66,-.75],[s*.77,.73,-.88]]);
      const duct=[[.26,.54],[-.38,.39],[-.64,.41],[-.60,.57]];
      const p=duct.map(([z,y])=>[s*(sideX(y,z)+.004),y,z]);quad(body,liner,p[0],p[1],p[2],p[3]);
      tube(body,m.paint,[p[1],p[2],p[3]],.007,true);
      rounded(body,m.chrome,[.009,.018,.09],[s*.924,.64,-.32]);
      rounded(body,m.paint,[.225,.265,.43],[s*.85,.82,-1.01],[0,0,0],.025);
      rounded(body,liner,[.173,.165,.012],[s*.85,.835,-.789],[0,0,0],.008);
      for(let j=0;j<6;j++)rounded(body,m.black,[.155,.008,.018],[s*.85,.77+j*.025,-.78],[.2,0,0],.002);
      tube(body,m.black,[[s*.78,.74,.53],[s*.98,.78,.50]],.012);
      ellipsoid(body,m.paint,[.075,.033,.083],[s*1.015,.79,.49]);
      quad(body,m.chrome,[s*.957,.775,.426],[s*1.073,.775,.426],[s*1.073,.807,.431],[s*.957,.807,.431]);
      for(const z of [1.31,1.65])panelGap(body,Array.from({length:21},(_,i)=>{const x=s*(.32+i*.024);return [x,top(x,z)+.002,z];}),.0028);
      for(const x of [.32,.80])panelGap(body,Array.from({length:21},(_,i)=>{const z=1.31+i*.017;return [s*x,top(x,z)+.002,z];}),.0028);
      rounded(body,m.head,[.30,.045,.014],[s*.51,.258,2.087],[0,0,0],.005);
      rounded(body,m.amber,[.13,.045,.014],[s*.755,.258,2.087],[0,0,0],.005);
      for(let j=0;j<7;j++)rounded(body,m.chrome,[.002,.04,.004],[s*(.38+j*.043),.258,2.098],[0,0,0],.0005);
      rounded(body,m.black,[.41,.127,.018],[s*.55,.505,-2.087],[0,0,0],.008);
      for(let j=0;j<3;j++)rounded(body,j===2?m.amber:m.tail,[.117,.099,.012],[s*(.42+j*.13),.505,-2.10],[0,0,0],.008);
      for(let j=0;j<8;j++)rounded(body,m.black,[.40,.0018,.003],[s*.55,.46+j*.013,-2.11],[0,0,0],.0004);
      for(let j=0;j<9;j++)rounded(body,m.black,[.002,.10,.003],[s*(.35+j*.05),.505,-2.112],[0,0,0],.0004);
      for(const x of [.53,.68]){
        mesh(body,new THREE.CylinderGeometry(.045,.048,.17,48,1,true),m.chrome,[s*x,.245,-2.10],[Math.PI/2,0,0]);
        mesh(body,new THREE.CircleGeometry(.039,48),liner,[s*x,.245,-2.19],[0,Math.PI,0]);
      }
      rounded(body,m.carbon,[.045,.08,1.25],[s*.91,.205,-.02],[0,0,0],.008);
      rounded(body,m.paint,[.042,.18,.09],[s*.58,.78,-1.75],[.17,0,s*.22],.012);
      surface(body,m.paint,(u,v)=>{const x=s*u*.94,z=-1.70-.22*v-.13*u;return [x,.905+.035*u-.014*Math.sin(v*Math.PI),z];},64,24);
      tube(body,m.paint,[[0,.905,-1.70],[s*.94,.94,-1.83]],.013,true);
    }
    for(let k=0;k<11;k++) {
      const z=-.96-k*.086,y=top(0,z)+.009;
      rounded(body,liner,[.99,.006,.034],[0,y,z],[.04,0,0],.003);
      rounded(body,m.paint,[.99,.009,.022],[0,y+.006,z+.020],[.05,0,0],.003);
    }
    for(const s of [-1,1])rounded(body,m.paint,[.027,.022,.54],[s*.105,1.075,-.34],[0,0,s*.10],.006);
    rounded(body,liner,[.17,.003,.39],[0,1.066,-.34],[0,0,0],.001);
    for(const s of [-1,1])panelGap(body,[[s*.72,top(.72,.86)+.004,.86],[s*.66,top(.66,1.15)+.004,1.15],[s*.53,top(.53,1.83)+.004,1.83]],.003);
    rounded(body,m.black,[1.55,.047,.13],[0,.183,2.02],[0,0,0],.01);
    rounded(body,m.carbon,[1.65,.09,.12],[0,.20,-2.02],[0,0,0],.008);
    for(const x of [-.55,-.28,0,.28,.55])rounded(body,m.black,[.014,.10,.22],[x,.20,-1.99],[0,0,0],.004);
    tube(body,m.black,[[-.56,.726,.81],[-.26,.765,.69],[-.03,.78,.65]],.005,true);
    tube(body,m.black,[[.50,.726,.81],[.23,.755,.70],[.03,.766,.67]],.005,true);
    lettering(body,'COUNTACH',{width:.48,height:.065,pos:[.40,.64,-2.085],rot:[0,Math.PI,0]});
    lettering(body,'5000 QV',{width:.23,height:.033,pos:[-.52,.626,-2.086],rot:[0,Math.PI,0]});
    lettering(body,'N',{width:.045,height:.055,pos:[0,top(0,1.95)+.004,1.95],rot:[-Math.PI/2,0,0],color:'#d7b875',background:'#11151b'});
    plate(body,m,-2.091,.365,plateKind);
    car.userData.dedicatedShowroom=true;
    return {car,body,m,wheels,flames:[],showroomInterior:true};
  });
}
