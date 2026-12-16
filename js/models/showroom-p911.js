import * as THREE from 'three';
import { withDetail, mesh, tube, lettering, panelGap, plate } from './common.js';
import { chassis, shell, canopy, surface, rounded, mirror, grille, exhaust, wipers, doorGap } from './showroom-parts.js';

export function buildP911Showroom(def,plateKind='naniwa') {
  return withDetail('showroom',()=>{
    const model=chassis(def,{axles:[1.30,-1.15],track:.845,rearTrack:.87,rearWidth:.25,spokes:10}),{body,m,liner}=model;
    const intakeMaterial=new THREE.MeshStandardMaterial({color:0x252c32,roughness:.82,side:THREE.DoubleSide});
    const sections=[[-2.2675,.70,.51,.54],[-2.16,.84,.60,.64],[-1.85,.94,.70,.75],[-1.35,.955,.74,.83],[-1.15,.955,.74,.83],[-.65,.92,.72,.79],[0,.85,.70,.73],[.65,.89,.69,.75],[1.30,.98,.62,.84],[1.70,.965,.57,.83],[1.98,.92,.53,.80],[2.14,.88,.47,.65],[2.2675,.84,.41,.49]];
    const shape=shell(model,sections,{axles:[1.30,-1.15],opening:[-2.12,.85],cabinWidth:.66,rake:.16,frontRound:.09});
    const bumperPoint=(x,y,offset)=>{const v=THREE.MathUtils.clamp((y-.18)/(shape.top(x,2.2675)-.18),0,1),p=shape.position(x,y,2.2675+.012*Math.sin(v*Math.PI));p[2]+=offset;return p;};
    const bumperIntake=(x,y,width,height)=>{
      const point=(u,v,offset)=>bumperPoint(x+(2*u-1)*(width*.5-.014*Math.pow(Math.abs(2*v-1),8)),y+(2*v-1)*height*.5,offset);
      surface(body,intakeMaterial,(u,v)=>point(u,v,.006),24,12);
      const rim=[];for(let k=0;k<4;k++)for(let j=0;j<3;j++){const t=j/3;rim.push(point(...[[t,0],[1,t],[1-t,1],[0,1-t]][k],.018));}rim.push(rim[0]);tube(body,m.paint,rim,.005);
    };
    m.glass.color.setHex(0x304451);m.glass.opacity=.62;
    const cabin=canopy(model,[[-2.12,.63,.69],[-1.90,.67,.80],[-1.65,.70,.91],[-1.35,.71,1.01],[-.95,.72,1.12],[-.60,.72,1.18],[-.20,.72,1.19],[.15,.72,1.17],[.40,.72,1.06],[.65,.72,.88],[.85,.70,.75]],{roof:[-.75,.21],base:.77,crown:1.15,roofWidth:[.18,.82]});
    surface(body,m.paint,(u,v)=>cabin(u,-2.12+.62*v,.009),64,40);
    for(const z of [-2.12,.85])surface(body,m.paint,(u,v)=>{const p=cabin(u,z),y=shape.top(p[0],z);return [p[0],y+(p[1]-y)*v,z];},64,12);
    for(const s of [-1,1]) {
      const lampPoint=(r,a,offset)=>{const x=s*.70+Math.cos(a)*.105*r,z=1.88+Math.sin(a)*.145*r;return shape.position(x,shape.top(x,z)+offset,z);};
      surface(body,m.chrome,(u,v)=>lampPoint(.001+.999*u,v*Math.PI*2,.002),16,64);
      surface(body,m.glass,(u,v)=>lampPoint(.001+.999*u,v*Math.PI*2,.006+.001*(1-u*u)),16,64);
      tube(body,m.paint,Array.from({length:65},(_,i)=>lampPoint(1,i/64*Math.PI*2,.004)),.002);
      for(const dx of [-1,1])for(const dz of [-1,1]) {
        const x=s*.70+dx*.040,z=1.88+dz*.055,p=shape.position(x,shape.top(x,z)+.014,z);
        const led=rounded(body,m.head,[.030,.005,.025],p,[0,0,0],.004);
        const normal=new THREE.Vector3(-(shape.top(x+.001,z)-shape.top(x-.001,z))/.002,1,-(shape.top(x,z+.001)-shape.top(x,z-.001))/.002).normalize();
        led.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal);
      }
      bumperIntake(s*.53,.315,.42,.12);
      rounded(body,m.black,[.042,.065,1.55],[s*.875,.225,-.02],[0,0,0],.01);
      doorGap(model,s,[[.72,.63],[.48,.53],[.29,.38],[.28,-.48],[.43,-.67],[.72,-.71]],shape);
      rounded(body,m.chrome,[.009,.025,.125],[s*(shape.side(.68,-.25)+.006),.68,-.25],[0,0,0],.006);
      const intakePoint=(u,v,offset)=>{const z=-.53-.29*v,y=.44+.20*u+.025*v;return [s*(shape.side(y,z)+offset),y,z];};
      surface(body,intakeMaterial,(u,v)=>intakePoint(u,v,.005),24,40);
      tube(body,m.paint,[intakePoint(0,0,.014),intakePoint(0,1,.014),intakePoint(1,1,.014),intakePoint(1,0,.014),intakePoint(0,0,.014)],.006,true);
      mirror(model,s,{y:.88,z:.51,x:1.01});
      panelGap(body,Array.from({length:41},(_,i)=>{const z=.86+i*.025,x=s*(.54-.12*(z-.86));return [x,shape.top(x,z)+.003,z];}),.0028);
      for(const x of [.54,.71])exhaust(model,s*x,.30,-2.22,{rectangular:true});
      rounded(body,m.tail,[.105,.018,.012],[s*.79,.35,-2.13],[0,s*-.25,0],.005);
    }
    bumperIntake(0,.285,.56,.065);
    tube(body,m.head,Array.from({length:25},(_,i)=>bumperPoint(-.70+i/24*1.40,.425,.012)),.0045);
    rounded(body,m.carbon,[1.52,.015,.055],[0,.205,2.145],[0,0,0],.005);
    grille(body,m.black,{width:1.30,height:.12,pos:[0,.35,-2.308],rot:[0,Math.PI,0],step:.026});
    tube(body,m.black,[[-.86,.63,-2.13],[-.55,.64,-2.24],[0,.64,-2.285],[.55,.64,-2.24],[.86,.63,-2.13]],.018);
    tube(body,m.tail,[[-.86,.635,-2.155],[-.55,.646,-2.265],[0,.646,-2.313],[.55,.646,-2.265],[.86,.635,-2.155]],.007);
    for(let i=-8;i<=8;i++) {
      const x=i*.056,z=-1.70;
      rounded(body,liner,[.018,.008,.24],[x,cabin(.5,z)[1]+.014,z],[.48,0,0],.004);
    }
    for(const s of [-1,1])rounded(body,m.black,[.045,.10,.085],[s*.50,.775,-2.12],[0,0,0],.008);
    surface(body,m.paint,(u,v)=>{const x=(2*u-1)*.77,z=-2.02-.20*v;return [x,.825+.021*Math.sin(Math.PI*v)-.008*(x/.77)**2,z];},80,32);
    for(const x of [-.60,-.30,0,.30,.60])rounded(body,m.carbon,[.014,.095,.24],[x,.215,-2.12],[0,0,0],.004);
    lettering(body,'P O R S C H E',{width:.72,height:.044,pos:[0,.565,-2.286],rot:[0,Math.PI,0],color:'#d8dce4'});
    lettering(body,'turbo S',{width:.28,height:.044,pos:[0,.493,-2.284],rot:[0,Math.PI,0]});
    lettering(body,'S',{width:.045,height:.058,pos:[0,shape.top(0,1.92)+.004,1.92],rot:[-Math.PI/2,0,0],color:'#d5b576',background:'#191d25'});
    wipers(model,{y:.751,z:.82});
    plate(body,m,-2.291,.382,plateKind);
    return model;
  });
}
