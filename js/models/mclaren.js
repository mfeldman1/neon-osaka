import * as THREE from 'three';
import { createModel, finishModel, hull, loft, box, ellipsoid, panel, tube, mesh, glare } from './common.js';

export function buildMclaren(def,plateKind) {
  const model=createModel({...def,wheelR:.36},{axles:[1.29,-1.38],track:.85,rearWidth:.33}),{body,m}=model;
  hull(body,m.paint,[[2.27,.66,.35,.43],[2.04,.85,.49,.53],[1.5,.94,.66,.64],[1.29,.96,.71,.67],[.69,.85,.65,.65],[-.12,.78,.56,.59],[-.85,.96,.68,.67],[-1.38,.98,.76,.69],[-1.94,.92,.65,.67],[-2.27,.78,.51,.62]],[1.29,-1.38],.36);
  // Open spider cockpit: separate windscreen, exposed seats, no overhead roof geometry.
  const screen=[];
  for(let j=0;j<=14;j++){
    const t=j/14,ring=[];
    for(let i=0;i<=24;i++){const u=i/12-1;ring.push([u*(.72-.14*t),.70+.39*t+.035*(1-u*u),.91-.72*t-.13*u*u]);}
    screen.push(ring);
  }
  mesh(body,loft(screen,false),m.glass);
  tube(body,m.paint,[[-.58,1.095,.06],[0,1.13,.19],[.58,1.095,.06]],.012);
  box(body,m.black,[1.27,.12,.28],[0,.72,.54]);
  box(body,m.black,[1.30,.025,1.12],[0,.682,-.17]);
  for(const s of [-1,1]) {
    // Deep eye-socket headlamp intakes, with a single curved LED eyebrow.
    // The socket wraps down the nose into the cooling duct, rather than sitting on the bonnet.
    const socket=[[s*.40,.51,2.15],[s*.56,.59,1.99],[s*.80,.55,2.02],[s*.85,.42,2.12],[s*.72,.29,2.25],[s*.54,.32,2.30]];
    panel(body,m.black,socket);
    tube(body,m.paint,[socket[0],socket[1],socket[2],socket[3]],.021);
    tube(body,m.head,[[s*.46,.50,2.19],[s*.60,.54,2.15],[s*.75,.50,2.18],[s*.78,.41,2.22]],.010);
    glare(body,m,s*.64,.56,2.13,.16);
    panel(body,m.black,[[s*.866,.65,.39],[s*.96,.70,-.69],[s*.958,.36,-.94],[s*.82,.29,-.30],[s*.795,.45,.08]]);
    panel(body,m.paint,[[s*.87,.66,.45],[s*.96,.74,-.75],[s*.84,.53,-.51],[s*.79,.48,.12]]);
    tube(body,m.paint,[[s*.86,.67,.47],[s*.86,.62,-.1],[s*.97,.75,-.95]],.032);
    box(body,m.black,[.06,.06,1.8],[s*.89,.21,-.02]);
    box(body,m.black,[.45,.18,.44],[s*.35,.74,-.17]);
    ellipsoid(body,m.black,[.21,.25,.09],[s*.35,.85,-.46]);
    ellipsoid(body,m.black,[.125,.14,.08],[s*.35,1.04,-.49]);
    panel(body,m.paint,[[s*.46,1.075,-.65],[s*.70,.76,-1.85],[s*.79,.74,-1.88],[s*.62,1.07,-.65]]);
    panel(body,m.paint,[[s*.62,1.07,-.65],[s*.79,.74,-1.88],[s*.76,.69,-1.88],[s*.62,.96,-.65]]);
    panel(body,m.paint,[[s*.46,1.075,-.65],[s*.49,.96,-.65],[s*.73,.69,-1.88],[s*.70,.76,-1.85]]);
    panel(body,m.paint,[[s*.46,1.075,-.65],[s*.62,1.07,-.65],[s*.62,.96,-.65],[s*.49,.96,-.65]]);
    tube(body,m.paint,[[s*.72,.70,.78],[s*.65,.92,.44],[s*.58,1.095,.06]],.018);
    panel(body,m.glass,[[s*.59,1.04,.08],[s*.73,.73,.70],[s*.76,.71,-.37],[s*.66,.86,-.48]]);
    tube(body,m.black,[[s*.862,.65,.57],[s*.87,.31,.39],[s*.89,.25,-.32]],.009);
    tube(body,m.tail,[[s*.38,.48,-2.29],[s*.66,.48,-2.27],[s*.82,.54,-2.17],[s*.82,.66,-2.16],[s*.56,.68,-2.285],[s*.16,.66,-2.30]],.013);
  }
  box(body,m.black,[1.65,.07,.24],[0,.2,2.14]);
  panel(body,m.black,[[-.55,.29,2.275],[.55,.29,2.275],[.39,.42,2.287],[-.39,.42,2.287]]);
  box(body,m.black,[1.57,.25,.08],[0,.46,-2.245]);
  for(let j=0;j<5;j++)for(let i=-17;i<=17;i++)box(body,m.chrome,[.018,.008,.01],[i*.041+(j%2)*.019,.37+j*.04,-2.295],[0,0,.55]);
  for(let i=-3;i<=3;i++)box(body,m.black,[.025,.13,.37],[i*.2,.23,-2.14]);
  box(body,m.paint,[1.57,.035,.28],[0,.75,-1.98],[-.12,0,0]);
  for(const s of [-1,1])box(body,m.black,[.045,.08,.1],[s*.50,.70,-1.96]);
  for(let k=0;k<6;k++)box(body,m.black,[.52,.018,.035],[0,.70,-1.07-k*.11]);
  mesh(body,new THREE.TorusGeometry(.13,.022,8,24),m.black,[.35,.89,.40],[.6,0,0]);
  return finishModel(model,def,plateKind,{exhaust:.16,exhaustY:.61});
}
