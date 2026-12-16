import * as THREE from 'three';
import { withDetail, materials, mesh, tube, ellipsoid, lettering, canvasTexture, plate, panelGap } from './common.js';
import { surface, profile, rounded, quad } from './showroom-parts.js';

function pod(parent,mat,sections) {
  const rear=sections[0][0],front=sections.at(-1)[0];
  surface(parent,mat,(u,v)=>{const [z,w,y,h]=profile(sections,rear+(front-rear)*v),a=u*Math.PI*2;return [Math.cos(a)*w,y+Math.sin(a)*h,z];},80,96);
  for(const z of [rear,front]){const [,w,y,h]=profile(sections,z);surface(parent,mat,(u,v)=>{const a=v*Math.PI*2,r=.001+u*.999;return [Math.cos(a)*w*r,y+Math.sin(a)*h*r,z];},12,80);}
}
function disc(parent,m,x,z,r) {
  const shape=new THREE.Shape();shape.absarc(0,0,r,0,Math.PI*2,false);
  const centre=new THREE.Path();centre.absarc(0,0,r*.35,0,Math.PI*2,true);shape.holes.push(centre);
  for(const ratio of [.72,.88])for(let i=0;i<24;i++){const a=i/24*Math.PI*2+ratio,hole=new THREE.Path();hole.absarc(Math.cos(a)*r*ratio,Math.sin(a)*r*ratio,.0038,0,Math.PI*2,true);shape.holes.push(hole);}
  mesh(parent,new THREE.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false,curveSegments:12}),m.brake,[x,.30,z],[0,(x>0?1:-1)*Math.PI/2,0]);
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2;rounded(parent,m.chrome,[.008,.010,.010],[x,.30+Math.sin(a)*r*.44,z+Math.cos(a)*r*.44],[0,0,0],.002);}
}
function bikeWheel(parent,m,{z,width,front,bmw}) {
  const w=new THREE.Group();w.position.set(0,.30,z);parent.add(w);
  const tread=canvasTexture(256,256,(c,s)=>{c.fillStyle='#999';c.fillRect(0,0,s,s);c.strokeStyle='#333';c.lineWidth=3;for(let y=-64;y<320;y+=40){c.beginPath();c.moveTo(0,y);c.bezierCurveTo(60,y+4,50,y+24,112,y+34);c.moveTo(256,y+20);c.bezierCurveTo(205,y+25,205,y+45,145,y+54);c.stroke();}});tread.colorSpace=THREE.NoColorSpace;tread.wrapS=tread.wrapT=THREE.RepeatWrapping;tread.repeat.set(1,8);
  const rubber=new THREE.MeshStandardMaterial({color:0x25272b,roughness:.86,bumpMap:tread,bumpScale:.002});
  const curve=new THREE.CatmullRomCurve3([[.218,-.43],[.243,-.48],[.278,-.37],[.296,-.17],[.30,0],[.296,.17],[.278,.37],[.243,.48],[.218,.43]].map(([r,x])=>new THREE.Vector3(r,x*width,0)));
  const geometry=new THREE.LatheGeometry(curve.getPoints(48).map(p=>new THREE.Vector2(p.x,p.y)),128);geometry.rotateZ(Math.PI/2);mesh(w,geometry,rubber);
  const alloy=new THREE.MeshStandardMaterial({color:bmw?0x303944:0x34383f,metalness:.76,roughness:.25,envMapIntensity:1.8});
  mesh(w,new THREE.CylinderGeometry(.217,.217,width*.80,96,1,true),alloy,[0,0,0],[0,0,Math.PI/2]);
  for(const s of [-1,1]){
    mesh(w,new THREE.TorusGeometry(.218,.006,12,128),alloy,[s*width*.40,0,0],[0,Math.PI/2,0]);
    lettering(w,'NEON  /  200/55 ZR17',{width:.22,height:.019,pos:[s*width*.49,.249,0],rot:[0,s*Math.PI/2,0],color:'#999da5'});
  }
  for(let k=0;k<5;k++) {
    const shape=new THREE.Shape();shape.moveTo(-.017,.035);shape.bezierCurveTo(-.018,.10,-.034,.16,-.025,.218);shape.lineTo(.010,.218);shape.bezierCurveTo(.004,.14,.018,.08,.017,.035);shape.closePath();
    const part=mesh(w,new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelSegments:3,bevelSize:.003,bevelThickness:.003,curveSegments:20}),alloy,[-.0175,0,0]);part.rotation.set(0,Math.PI/2,k/5*Math.PI*2);
  }
  mesh(w,new THREE.CylinderGeometry(.044,.044,width+.035,64),alloy,[0,0,0],[0,0,Math.PI/2]);
  for(const s of [-1,1])mesh(w,new THREE.CylinderGeometry(.013,.013,.010,6),m.chrome,[s*(width/2+.024),0,0],[0,0,Math.PI/2]);
  if(front)for(const s of [-1,1])disc(parent,m,s*.083,z,.161);else disc(parent,m,.112,z,.12);
  return w;
}
function fairing(parent,mat,sections,s,offset=0) {
  const rear=sections[0][0],front=sections.at(-1)[0];
  const point=(u,z)=>{const [,w,hi,lo]=profile(sections,z);return [s*(w+.008*(1-Math.abs(2*u-1))+offset),lo+(hi-lo)*u,z];};
  surface(parent,mat,(u,v)=>point(u,rear+(front-rear)*v),40,112);return point;
}

export function buildShowroomMotorcycle(def,plateKind,{bmw=false}={}) {
  return withDetail('showroom',()=>{
    const car=new THREE.Group(),body=new THREE.Group(),m=materials(def.color);car.add(body);
    const metal=new THREE.MeshStandardMaterial({color:0xa5adb4,metalness:.85,roughness:.32}),gold=new THREE.MeshStandardMaterial({color:0xd9ab47,metalness:.78,roughness:.25}),dark=new THREE.MeshStandardMaterial({color:0x11151b,roughness:.75,side:THREE.DoubleSide}),bronze=new THREE.MeshStandardMaterial({color:bmw?0x41474e:0x806b55,metalness:.75,roughness:.38}),seat=new THREE.MeshStandardMaterial({color:0x16171b,roughness:.93});
    m.glass=new THREE.MeshPhysicalMaterial({color:0x869ca5,transparent:true,opacity:.24,roughness:.12,metalness:.02,transmission:.12,thickness:.002,envMapIntensity:.45,depthWrite:false,side:THREE.DoubleSide});
    const wheels=[bikeWheel(car,m,{z:.70,width:.13,front:true,bmw}),bikeWheel(car,m,{z:-.74,width:.19,front:false,bmw})];
    ellipsoid(body,dark,[.17,.18,.23],[0,.47,-.10]);
    for(const s of [-1,1]){
      mesh(body,new THREE.CylinderGeometry(.105,.105,.035,64),bronze,[s*.173,.445,-.09],[0,0,Math.PI/2]);
      mesh(body,new THREE.CylinderGeometry(.061,.061,.041,64),bronze,[s*.178,.56,.035],[0,0,Math.PI/2]);
      for(let k=0;k<8;k++){const a=k/8*Math.PI*2;mesh(body,new THREE.CylinderGeometry(.005,.005,.008,6),metal,[s*.195,.445+Math.sin(a)*.087,-.09+Math.cos(a)*.087],[0,0,Math.PI/2]);}
      for(let k=0;k<5;k++)rounded(body,metal,[.31,.006,.12],[0,.53+k*.022,.04],[.25,0,0],.002);
      tube(body,bmw?dark:metal,[[s*.13,.84,.48],[s*.18,.70,.21],[s*.18,.61,-.30]],.031,true);
      tube(body,metal,[[s*.18,.61,-.30],[s*.13,.81,-.47]],.022,true);
      tube(body,metal,[[s*.12,.84,-.32],[s*.105,.95,-.87],[s*.10,.76,-.40]],.012,true);
      tube(body,gold,[[s*.098,.90,.51],[s*.098,.49,.645]],.020,true);
      tube(body,m.chrome,[[s*.098,.52,.635],[s*.098,.30,.70]],.016,true);
      rounded(body,dark,[.046,.065,.055],[s*.098,.325,.70],[0,0,0],.010);
      rounded(body,bmw?dark:gold,[.033,.080,.043],[s*.111,.365,.565],[.45,0,0],.012);
      lettering(body,'RADIAL',{width:.055,height:.011,pos:[s*.130,.365,.565],rot:[0,s*Math.PI/2,Math.PI/2],color:bmw?'#dadde2':'#333137'});
      tube(body,dark,[[s*.13,.365,.56],[s*.13,.57,.61],[s*.12,.82,.52]],.003);
      tube(body,dark,[[s*.07,.91,.51],[s*.245,.91,.56]],.012,true);
      tube(body,seat,[[s*.19,.91,.545],[s*.26,.91,.57]],.016,true);
      tube(body,metal,[[s*.20,.91,.57],[s*.265,.925,.60]],.004);
      tube(body,dark,[[s*.21,.87,.76],[s*.32,1.005,.68]],.009,true);
      ellipsoid(body,m.carbon,[.062,.026,.037],[s*.34,1.01,.67]);
      rounded(body,m.chrome,[.094,.032,.004],[s*.34,1.01,.638],[0,0,0],.008);
      if(bmw||s<0)tube(body,metal,[[s*.13,.48,-.24],[s*.14,.34,-.55],[s*.13,.30,-.74]],bmw?.028:.042);
      tube(body,metal,[[s*.13,.49,-.25],[s*.23,.40,-.31]],.011,true);
      rounded(body,metal,[.105,.016,.033],[s*.24,.39,-.31],[0,0,0],.004);
      for(let k=0;k<6;k++)rounded(body,dark,[.003,.002,.029],[s*(.20+k*.014),.40,-.31],[0,0,0],.0005);
      tube(body,m.chrome,[[s*.08,.54,.04],[s*.12,.35,.14],[s*.13,.22,-.05],[.22,.24,-.35]],.016);
    }
    // Steering yokes and radiator sit between the fairing and the fork, not across the wheel.
    rounded(body,metal,[.24,.025,.085],[0,.855,.525],[.28,0,0],.008);
    rounded(body,metal,[.22,.025,.07],[0,.68,.58],[.28,0,0],.008);
    rounded(body,dark,[.27,.25,.026],[0,.51,.27],[.25,0,0],.015);
    for(let k=0;k<17;k++)rounded(body,metal,[.245,.003,.006],[0,.405+k*.012,.29+k*.003],[.25,0,0],.001);
    surface(body,m.paint,(u,v)=>{const a=.63+1.70*v,q=u*2-1;return [q*(.085+.01*Math.sin(v*Math.PI)),.30+Math.sin(a)*.324+.012*(1-q*q),.70+Math.cos(a)*.324];},28,80);
    pod(body,m.paint,[[-.30,.10,.83,.075],[-.18,.20,.85,.125],[.06,.215,.86,.132],[.26,.17,.84,.09],[.35,.07,.82,.04]]);
    mesh(body,new THREE.CylinderGeometry(.046,.046,.008,64),metal,[0,.996,.005]);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2;mesh(body,new THREE.CylinderGeometry(.003,.003,.003,6),dark,[Math.cos(a)*.035,1.002,.005+Math.sin(a)*.035]);}
    pod(body,m.paint,[[-1.01,.026,.972,.015],[-.89,.075,.949,.021],[-.65,.125,.90,.022],[-.40,.145,.85,.021]]);
    pod(body,seat,[[-.68,.055,.904,.012],[-.58,.14,.888,.021],[-.39,.155,.867,.022],[-.28,.10,.866,.014]]);
    tube(body,m.tail,[[-.055,.99,-.98],[0,.995,-1.024],[.055,.99,-.98]],.005);
    rounded(body,dark,[.14,.006,.10],[0,.925,.47],[-.42,0,0],.010);
    lettering(body,'N / 0',{width:.095,height:.032,pos:[0,.932,.465],rot:[-Math.PI/2+.42,0,0],color:'#74dde2'});
    const upper=bmw?[[-.18,.19,.78,.64],[.16,.25,.85,.63],[.50,.275,.89,.66],[.80,.235,.89,.75],[1.00,.145,.80,.73]]:[[-.22,.17,.77,.58],[.12,.25,.85,.57],[.47,.28,.90,.60],[.79,.24,.89,.74],[1.00,.15,.81,.73]];
    for(const s of [-1,1]) {
      const upperPoint=fairing(body,m.paint,upper,s);
      const lower=bmw?[[-.33,.16,.40,.245],[.02,.22,.43,.23],[.36,.235,.46,.28],[.48,.23,.58,.35]]:[[-.34,.16,.47,.245],[-.12,.225,.38,.22],[.21,.265,.46,.25],[.48,.265,.62,.34],[.59,.25,.69,.48]];
      const lowerPoint=fairing(body,m.paint,lower,s);
      tube(body,dark,[upperPoint(.03,-.10),upperPoint(.03,.13),upperPoint(.03,.44)],.004);
      const vent=new THREE.MeshStandardMaterial({color:0x293036,roughness:.8,side:THREE.DoubleSide});
      surface(body,vent,(u,v)=>{const p=upperPoint(.12+.28*u,.14+.25*v);p[0]+=s*.003;return p;},12,24);
      for(let k=0;k<3;k++)tube(body,dark,[upperPoint(.16+k*.09,.14),upperPoint(.16+k*.09,.39)].map(p=>[p[0]+s*.008,p[1],p[2]]),.003,true);
      const x0=.265,x1=bmw?.365:.385;
      surface(body,m.carbon,(u,v)=>{const x=s*(x0+(x1-x0)*u),z=.69-.15*v-.025*u;return [x,.72-.035*u+.008*Math.sin(v*Math.PI),z];},32,24);
      tube(body,dark,[[s*.28,.69,.58],[s*.37,.675,.58]],.006,true);
      lettering(body,bmw?'S 1000 RR':'DUCATI',{width:bmw?.26:.24,height:.040,pos:[s*.313,.735,.31],rot:[0,s*Math.PI/2,0],color:bmw?'#1a242f':'#f2f1ee'});
      lettering(body,bmw?'M / PERFORMANCE':'PANIGALE V4',{width:.22,height:.020,pos:[s*.275,.33,.03],rot:[0,s*Math.PI/2,0],color:bmw?'#dce7f0':'#eee8df'});
      if(bmw) {
        const colors=[0x296aaf,0x69c8eb,0xd22b38];
        colors.forEach((color,j)=>{const mat=new THREE.MeshPhysicalMaterial({color,metalness:.3,roughness:.28,clearcoat:1,side:THREE.DoubleSide});surface(body,mat,(u,v)=>{const z=.05+.58*v,p=upperPoint(.15+.16*j+.12*u+.12*v,z);p[0]+=s*.003;return p;},10,64);});
        for(const [j,color]of colors.entries())tube(body,new THREE.MeshStandardMaterial({color}),[[s*(.12-j*.014),.948,-.74],[s*(.07-j*.011),.997,-.94]],.007,true);
      } else panelGap(body,[lowerPoint(.93,-.20),lowerPoint(.93,.12),lowerPoint(.93,.40)],.003);
    }
    // A curved nose fairing carries the recessed lamps; its lower opening feeds the radiator.
    const nose=(u,v)=>{const q=u*2-1,x=q*(.24-.04*v);return [x,.73+.13*v+.008*Math.abs(q),1.07-.12*v-.10*Math.abs(q)+(bmw?.035*(1-Math.abs(q)):0)];};
    surface(body,m.paint,nose,64,56);
    for(const s of [-1,1]) {
      if(bmw&&s<0){
        ellipsoid(body,dark,[.064,.040,.014],[-.115,.814,1.006]);
        mesh(body,new THREE.TorusGeometry(.025,.003,10,48),m.head,[-.115,.814,1.023]);
        mesh(body,new THREE.CircleGeometry(.019,48),m.chrome,[-.115,.814,1.024]);
      } else {
        const pts=Array.from({length:25},(_,i)=>{const u=.58+i/24*.34,p=nose(s>0?u:1-u,.46+i/24*.10);p[2]+=.007;return p;});
        tube(body,dark,pts,.007);tube(body,m.head,pts.map(p=>[p[0],p[1]+.002,p[2]+.006]),.003);
      }
    }
    quad(body,dark,[-.035,.75,1.075],[.035,.75,1.075],[.025,.80,1.039],[-.025,.80,1.039]);
    const screen=(u,v)=>{const q=u*2-1;return [q*(.15-.014*v),.875+.082*v+.014*(1-q*q),.81-.17*v-.018*q*q];};
    surface(body,m.glass,screen,64,64);tube(body,dark,Array.from({length:49},(_,i)=>screen(i/48,1)),.003);
    const spring=[];for(let i=0;i<=240;i++){const t=i/240,a=t*Math.PI*20;spring.push([Math.cos(a)*.033,.41+.22*t,-.48+.07*t+Math.sin(a)*.033]);}tube(body,gold,spring,.005);
    tube(body,metal,[[0,.38,-.49],[0,.68,-.40]],.015,true);
    const chainMat=new THREE.MeshStandardMaterial({color:0x767d84,metalness:.8,roughness:.42});
    for(const y of [.24,.36])tube(body,chainMat,[[-.133,y,-.73],[-.133,y+.07,-.26]],.004,true);
    for(let k=0;k<35;k++){const z=-.73+k*.0134;rounded(body,chainMat,[.009,.005,.009],[-.136,.36+(z+.73)*.15,z],[0,0,0],.001);}
    mesh(body,new THREE.TorusGeometry(.073,.007,10,64),metal,[-.13,.30,-.74],[0,Math.PI/2,0]);
    const titanium=new THREE.MeshStandardMaterial({color:0x96918b,metalness:.82,roughness:.31});
    if(bmw){
      tube(body,titanium,[[.18,.24,-.12],[.23,.27,-.40],[.24,.38,-.58]],.027);
      const can=new THREE.Group();can.position.x=.245;body.add(can);
      pod(can,titanium,[[-.87,.045,.405,.045],[-.78,.061,.385,.055],[-.48,.060,.33,.055],[-.42,.035,.30,.025]]);
      mesh(body,new THREE.CircleGeometry(.035,48),dark,[.245,.405,-.876],[0,Math.PI,0]);
    } else {
      ellipsoid(body,titanium,[.062,.055,.145],[.235,.285,-.43]);
      for(const x of [.21,.26]){mesh(body,new THREE.CylinderGeometry(.023,.025,.075,48,1,true),titanium,[x,.285,-.555],[Math.PI/2,0,0]);mesh(body,new THREE.CircleGeometry(.020,48),dark,[x,.285,-.595],[0,Math.PI,0]);}
    }
    const stand=new THREE.Group();body.add(stand);
    tube(stand,metal,[[-.13,.32,-.74],[-.23,.26,-.79],[-.24,.05,-1.01],[.24,.05,-1.01],[.23,.26,-.79],[.13,.32,-.74]],.012,true);
    for(const s of [-1,1]){mesh(stand,new THREE.CylinderGeometry(.04,.04,.03,40),dark,[s*.25,.04,-1.01],[0,0,Math.PI/2]);rounded(stand,metal,[.075,.018,.035],[s*.13,.30,-.74],[0,0,0],.003);}
    const tag=new THREE.Group();tag.position.set(0,.79,-1.035);tag.scale.setScalar(.38);body.add(tag);plate(tag,m,-.025,0,plateKind);tube(body,dark,[[0,.96,-.96],[0,.80,-1.03]],.007,true);
    car.userData.dedicatedShowroom=true;
    return {car,body,m,wheels,flames:[],showroomInterior:true,showroomStand:true};
  });
}
