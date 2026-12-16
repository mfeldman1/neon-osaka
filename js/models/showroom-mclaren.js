import * as THREE from 'three';
import { withDetail, mesh, tube, lettering, panelGap, plate } from './common.js';
import { chassis, shell, canopy, surface, quad, rounded, mirror, grille, exhaust, wipers, doorGap } from './showroom-parts.js';

export function buildMclarenShowroom(def,plateKind='naniwa') {
  return withDetail('showroom',()=>{
    const model=chassis(def,{axles:[1.29,-1.38],track:.85,rearWidth:.30,spokes:10,rimColor:0x9da6b0}),{body,m,liner}=model;
    const sections=[[-2.27,.78,.56,.60],[-2.06,.91,.65,.70],[-1.65,.96,.72,.78],[-1.38,.965,.73,.80],[-.9,.92,.69,.74],[-.4,.84,.63,.67],[.2,.81,.62,.68],[.75,.87,.66,.72],[1.29,.965,.64,.79],[1.70,.94,.60,.73],[2.02,.85,.52,.61],[2.27,.68,.40,.46]];
    const shape=shell(model,sections,{axles:[1.29,-1.38],opening:[-1.17,.88],cabinWidth:.67});
    const cabin=canopy(model,[[-1.17,.62,.76],[-.95,.65,.92],[-.65,.65,1.13],[-.3,.65,1.19],[.1,.66,1.18],[.30,.67,1.10],[.62,.70,.91],[.88,.70,.74]],{roof:[-.64,.10],base:.72,crown:.55,roofWidth:[.23,.77]});
    for(const z of [-1.17,.88])surface(body,m.paint,(u,v)=>{const p=cabin(u,z),y=shape.top(p[0],z);return [p[0],y+(p[1]-y)*v,z];},64,12);
    panelGap(body,Array.from({length:65},(_,i)=>cabin(.23+i/64*.54,-.25,.014)),.003);
    const lensMaterial=m.glass.clone();lensMaterial.opacity=.58;
    const intakeMaterial=new THREE.MeshStandardMaterial({color:0x252c32,roughness:.82,side:THREE.DoubleSide});
    for(const s of [-1,1]) {
      const socket=[[s*.42,.49,2.16],[s*.54,.60,2.05],[s*.77,.59,2.06],[s*.84,.48,2.17],[s*.75,.30,2.35],[s*.55,.32,2.33]];
      const shape2=new THREE.Shape();shape2.moveTo(.43,.50);shape2.quadraticCurveTo(.52,.60,.73,.58);shape2.quadraticCurveTo(.82,.57,.83,.48);shape2.quadraticCurveTo(.80,.35,.72,.32);shape2.lineTo(.56,.36);shape2.quadraticCurveTo(.44,.41,.43,.50);
      const cavityGeometry=new THREE.ShapeGeometry(shape2,64),p=cavityGeometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setZ(i,2.35-(p.getY(i)-.30));cavityGeometry.computeVertexNormals();
      const cavity=mesh(body,cavityGeometry,liner);cavity.scale.x=s;
      tube(body,m.paint,socket.slice(0,4),.006);
      tube(body,m.head,[[s*.465,.51,2.157],[s*.54,.567,2.10],[s*.67,.574,2.093],[s*.77,.532,2.135],[s*.785,.46,2.207]],.007);
      rounded(body,m.chrome,[.045,.025,.022],[s*.64,.49,2.175],[-.6,0,s*.10],.006);
      quad(body,lensMaterial,[s*.57,.46,2.20],[s*.72,.46,2.20],[s*.72,.53,2.13],[s*.57,.53,2.13],.004);
      for(let k=0;k<3;k++)rounded(body,liner,[.055,.006,.015],[s*.64,.36+k*.02,2.31-k*.02],[-.6,0,0],.002);
      grille(body,m.black,{width:.36,height:.085,pos:[s*.37,.275,2.316],step:.022});
      mirror(model,s,{y:.85,z:.56,x:1.02});
      doorGap(model,s,[[.71,.66],[.51,.50],[.29,.28],[.26,-.45],[.45,-.78],[.70,-.87]],shape);
      const lower=[[s*.84,.51,.30],[s*.93,.55,-.75],[s*.935,.68,-.86],[s*.83,.64,.34]];
      surface(body,intakeMaterial,(u,v)=>{const p=lower[0].map((n,k)=>(n*(1-u)+lower[1][k]*u)*(1-v)+(lower[3][k]*(1-u)+lower[2][k]*u)*v);p[0]-=s*.025*Math.sin(u*Math.PI)*Math.sin(v*Math.PI);return p;},48,24);
      tube(body,intakeMaterial,[...lower,lower[0]],.006,true);
      surface(body,m.paint,(u,v)=>{const z=.36-1.22*v,x=s*(.835+.10*v+.045*Math.sin(v*Math.PI)+u*.018),y=.65+.055*v+.014*Math.sin(u*Math.PI);return [x,y,z];},20,96);
      tube(body,m.paint,[[s*.84,.65,.36],[s*.88,.63,-.18],[s*.945,.71,-.86]],.019);
      rounded(body,m.carbon,[.055,.058,1.72],[s*.87,.22,-.03],[0,0,0],.010);
      lettering(body,'720S',{width:.16,height:.038,pos:[s*.94,.70,-.77],rot:[0,s*Math.PI/2,0],color:'#d9dee4'});
      const buttress=[[s*.49,1.10,-.64],[s*.59,1.10,-.65],[s*.77,.75,-1.67],[s*.68,.75,-1.69]];
      quad(body,m.glass,...buttress,.010);
      tube(body,m.paint,[buttress[0],buttress[3]],.017);
      tube(body,m.paint,[buttress[1],buttress[2]],.018);
      quad(body,m.paint,buttress[1],[s*.64,1.07,-.65],[s*.82,.73,-1.66],buttress[2],.008);
      tube(body,m.tail,[[s*.19,.67,-2.31],[s*.57,.685,-2.305],[s*.80,.64,-2.225],[s*.82,.55,-2.225],[s*.68,.49,-2.305],[s*.39,.50,-2.325]],.009);
      tube(body,m.black,[[s*.18,.67,-2.275],[s*.57,.685,-2.27],[s*.81,.64,-2.19],[s*.83,.55,-2.19],[s*.68,.49,-2.27],[s*.39,.50,-2.29]],.020);
      exhaust(model,s*.20,.615,-2.30);
      rounded(body,m.black,[.04,.12,.10],[s*.50,.775,-1.98],[0,0,0],.008);
      panelGap(body,Array.from({length:41},(_,i)=>{const z=.90+i*.026,x=s*(.49-.12*(z-.90));return [x,shape.top(x,z)+.004,z];}),.003);
    }
    grille(body,m.black,{width:1.45,height:.19,pos:[0,.44,-2.305],rot:[0,Math.PI,0],step:.025});
    for(let k=0;k<9;k++){const z=-1.22-k*.061;rounded(body,liner,[.70,.008,.024],[0,shape.top(0,z)+.012,z],[0,0,0],.004);}
    surface(body,m.paint,(u,v)=>{const x=(2*u-1)*.79,z=-1.84-.26*v;return [x,.835+.018*Math.sin(v*Math.PI)-.013*(x/.79)**2,z];},80,32);
    for(const x of [-.64,-.42,-.20,0,.20,.42,.64])rounded(body,m.carbon,[.016,.12,.36],[x,.22,-2.12],[0,0,0],.004);
    rounded(body,m.carbon,[1.48,.022,.08],[0,.19,2.235],[0,0,0],.008);
    lettering(body,'McLaren',{width:.35,height:.047,pos:[0,.73,-2.272],rot:[0,Math.PI,0]});
    lettering(body,'720S SPIDER',{width:.30,height:.034,pos:[.49,.38,-2.30],rot:[0,Math.PI,0]});
    lettering(body,'McLaren',{width:.12,height:.027,pos:[0,shape.top(0,2.00)+.004,2.00],rot:[-Math.PI/2,0,0],color:'#d8dce5'});
    wipers(model,{y:.747,z:.85});plate(body,m,-2.305,.32,plateKind);
    return model;
  });
}
