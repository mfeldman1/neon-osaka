import * as THREE from 'three';
import { withDetail, mesh, tube, lettering, panelGap, plate } from './common.js';
import { chassis, shell, surface, profile, rounded, mirror, doorGap } from './showroom-parts.js';

function greenhouse(model,sections,{roadster=false}={}) {
  const {body,m}=model,rear=sections[0][0],front=sections.at(-1)[0];
  const point=(q,z,offset=0)=>{
    const [,w,h]=profile(sections,z),base=Math.min(roadster?.745:.825,h-.022),a=Math.abs(q);
    return [q*w,base+(h-base)*(1-THREE.MathUtils.smoothstep(a,.60,1))+.012*(1-q*q)+offset,z];
  };
  surface(body,m.glass,(u,v)=>point(u*2-1,rear+(front-rear)*v),96,144);
  for(const s of [-1,1]){
    surface(body,m.paint,(u,v)=>{const z=rear+(front-rear)*v,p=point(s,z),x=s*(roadster?.69:.75);return [p[0]*(1-u)+x*u,p[1]*(1-u)+model.shape.top(x,z)*u,z];},16,112);
    for(const q of [.97,.66])tube(body,m.paint,Array.from({length:49},(_,i)=>point(s*q,rear+(front-rear)*i/48,.008)),q>.9?.014:.012);
    const pillars=roadster?[-.68,.23]:[-1.30,-.31,.52];
    for(const z of pillars)tube(body,z===-.31?m.black:m.paint,Array.from({length:13},(_,i)=>point(s*(.65+.35*i/12),z,.012)),z===-.31?.021:.015);
    if(!roadster)surface(body,m.paint,(u,v)=>point(s*(.66+.34*u),rear+(.60)*v,.01),24,32);
  }
  for(const z of [rear,front])surface(body,m.paint,(u,v)=>{const p=point(u*2-1,z),deck=model.shape.top(p[0],z);return [p[0],deck+(p[1]-deck)*v,z];},64,12);
  if(roadster)for(const z of [-.68,.23])panelGap(body,Array.from({length:33},(_,i)=>point(-.66+1.32*i/32,z,.015)),.003);
  return point;
}

export function buildShowroomEV(def,plateKind,{roadster=false}={}) {
  return withDetail('showroom',()=>{
    const axles=roadster?[1.38,-1.42]:[1.45,-1.51];
    const model=chassis(def,{axles,track:roadster?.86:.85,rearTrack:roadster?.88:.87,rearWidth:roadster?.32:.30,spokes:10,rimColor:roadster?0x717982:0x343a42}),{body,m}=model;
    const sections=roadster?
      [[-2.35,.73,.48,.54],[-2.16,.88,.57,.64],[-1.80,.98,.69,.78],[-1.42,1,.75,.84],[-.90,.96,.74,.79],[-.15,.88,.65,.71],[.65,.88,.65,.72],[1.38,.98,.59,.77],[1.85,.93,.50,.67],[2.15,.85,.38,.50],[2.35,.73,.30,.36]]:
      [[-2.51,.76,.56,.66],[-2.30,.91,.70,.78],[-1.90,.98,.78,.86],[-1.51,.995,.80,.87],[-.80,.97,.81,.86],[0,.94,.80,.85],[.90,.94,.77,.83],[1.45,.98,.72,.82],[1.95,.94,.64,.75],[2.30,.85,.51,.63],[2.51,.73,.40,.49]];
    const shape=shell(model,sections,{axles,opening:roadster?[-1.65,.95]:[-2.02,1.10],cabinWidth:roadster?.69:.75,rake:roadster?.12:.04,frontRound:.20,rearRound:.20,scallop:roadster?.09:0,noseRadius:roadster?0:.24});model.shape=shape;
    m.glass.color.setHex(0x233039);m.glass.opacity=.67;m.glass.roughness=.065;m.paint.roughness=.23;
    greenhouse(model,roadster?
      [[-1.65,.62,.80],[-1.26,.69,.96],[-.78,.72,1.12],[-.35,.72,1.19],[.12,.73,1.18],[.44,.74,1.05],[.77,.73,.86],[.95,.71,.75]]:
      [[-2.02,.68,.87],[-1.60,.73,1.08],[-1.10,.77,1.30],[-.60,.78,1.40],[-.10,.79,1.41],[.34,.80,1.35],[.67,.80,1.14],[1.10,.77,.84]],{roadster});
    const vent=new THREE.MeshStandardMaterial({color:0x272f35,roughness:.78,side:THREE.DoubleSide});
    for(const s of [-1,1]){
      const lamp=[];
      for(let i=0;i<=24;i++){const t=i/24,x=s*(.47+.33*t),z=(roadster?2.19:2.32)-.18*t;lamp.push(shape.position(x,shape.top(x,z)+.012,z));}
      tube(body,vent,lamp,.009);tube(body,m.head,lamp.map(p=>[p[0],p[1]+.011,p[2]+.003]),.0045);
      mirror(model,s,{x:roadster?1.03:1.05,y:roadster?.87:1.01,z:roadster?.66:.88});
      doorGap(model,s,roadster?[[.73,.75],[.45,.58],[.24,.28],[.24,-.78],[.56,-1.0],[.77,-.99]]:[[.82,1.03],[.48,.86],[.25,.65],[.25,-.29],[.83,-.33]],shape);
      if(!roadster)doorGap(model,s,[[.83,-.33],[.25,-.29],[.25,-1.19],[.55,-1.38],[.84,-1.35]],shape);
      for(const z of roadster?[-.38]:[.42,-.91])rounded(body,m.chrome,[.012,.020,.15],[s*(shape.side(roadster?.70:.79,z)+.008),roadster?.70:.79,z],[0,0,0],.005);
      rounded(body,m.carbon,[.035,.045,roadster?1.86:2.37],[s*(roadster?.92:.95),.22,-.12],[0,0,0],.009);
      if(roadster){
        const point=(u,v,offset)=>{const z=.36-1.33*v,y=.43+.20*u+.035*v;return [s*(shape.side(y,z)+offset),y,z];};
        surface(body,vent,(u,v)=>point(u,.72+.28*v,.005),24,32);
        tube(body,m.paint,[point(0,.72,.016),point(0,1,.016),point(1,1,.016),point(1,.72,.016),point(0,.72,.016)],.008,true);
        tube(body,m.paint,[[s*.91,.66,.36],[s*.95,.67,-.30],[s*.99,.75,-.97]],.012);
      }
      const rear=roadster?-2.35:-2.51,tailLamp=Array.from({length:25},(_,i)=>{const x=s*(.08+.65*i/24),p=shape.position(x,shape.top(x,rear)-.055,rear);p[2]-=.010;return p;});
      tube(body,vent,tailLamp,.009);
      tube(body,m.tail,tailLamp.map(p=>[p[0],p[1]+.003,p[2]-.012]),.0055);
      if(!roadster)for(const wheel of model.wheels.filter(w=>Math.sign(w.position.x)===s)){
        const aero=new THREE.MeshStandardMaterial({color:0x333b43,metalness:.7,roughness:.25,side:THREE.DoubleSide}),face=s*(wheel.position.z>0?.146:.171);
        for(let k=0;k<5;k++){
          const shape=new THREE.Shape();shape.moveTo(.02,.055);shape.bezierCurveTo(.13,.11,.13,.20,.075,.265);shape.lineTo(.025,.268);shape.bezierCurveTo(.07,.18,.02,.12,-.015,.06);shape.closePath();
          const blade=mesh(wheel,new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,curveSegments:16}),aero,[face,0,0]);blade.rotation.set(0,s*Math.PI/2,k/5*Math.PI*2);
        }
      }
    }
    const nose=roadster?2.35:2.51,tail=roadster?-2.35:-2.51;
    rounded(body,vent,[roadster?1.12:.96,.040,.014],[0,.265,nose-.065],[0,0,0],.009);
    surface(body,m.carbon,(u,v)=>{const x=(2*u-1)*.72,p=shape.position(x,.193,nose+.003);p[2]-=.055*v;return p;},64,8);
    surface(body,m.carbon,(u,v)=>{const x=(2*u-1)*(roadster?.78:.84),z=tail+.12+.07*v;return [x,shape.top(x,z)+.016+.014*Math.sin(v*Math.PI),z];},64,12);
    for(const x of [-.54,-.27,0,.27,.54])rounded(body,m.carbon,[.012,.06,.20],[x,.215,shape.position(x,.215,tail)[2]+.12],[0,0,0],.004);
    lettering(body,'T E S L A',{width:.43,height:.035,pos:[0,shape.top(0,tail)-.075,tail-.018],rot:[0,Math.PI,0],color:'#dbe1e5'});
    lettering(body,roadster?'ROADSTER':'P L A I D',{width:roadster?.25:.20,height:.026,pos:[.47,shape.top(.47,tail)-.15,shape.position(.47,.4,tail)[2]-.019],rot:[0,Math.PI,0],color:'#d8dde3'});
    lettering(body,'T',{width:.045,height:.055,pos:[0,shape.top(0,nose-.34)+.009,nose-.34],rot:[-Math.PI/2,0,0],color:'#aab2bb'});
    const upholstery=new THREE.MeshStandardMaterial({color:roadster?0x33252b:0x323338,roughness:.86});
    for(const s of [-1,1]){
      rounded(body,upholstery,[roadster?.28:.42,.075,.28],[s*(roadster?.24:.32),.42,roadster?-.94:-1.07],[0,0,0],.03);
      rounded(body,upholstery,[roadster?.27:.40,roadster?.29:.38,.085],[s*(roadster?.24:.32),roadster?.58:.66,roadster?-1.05:-1.22],[-.15,0,0],.03);
    }
    const screen=new THREE.MeshStandardMaterial({color:0x20272f,roughness:.3,emissive:0x264351,emissiveIntensity:.3});
    rounded(body,screen,[.32,.18,.012],[0,.78,.40],[-.2,0,0],.01);
    for(const s of [-1,1])tube(body,m.black,[[s*.52,.83,.96],[s*.23,.90,.80],[s*.04,.92,.78]],.0035,true);
    plate(body,m,tail-.026,roadster?.28:.34,plateKind);
    return model;
  });
}
