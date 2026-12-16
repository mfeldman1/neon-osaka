import { createModel, finishModel, hull, box, panel, tube, glare } from './common.js';

export function buildCountach(def, plateKind) {
  const model=createModel(def,{axles:[1.18,-1.27],track:.86,rearTrack:.81,rearWidth:.36,style:'dial'}),{body,m}=model;
  hull(body,m.paint,[[2.07,.79,.225,.245],[1.85,.94,.34,.36],[1.18,.96,.60,.64],[.92,.90,.66,.71],[.10,.90,.66,.70],[-.5,.93,.69,.70],[-1.27,.995,.71,.72],[-1.9,.96,.65,.72],[-2.07,.87,.56,.66]],[1.18,-1.27],.34,true);
  panel(body,m.glass,[[-.77,.72,.92],[.77,.72,.92],[.59,1.045,-.14],[-.59,1.045,-.14]]);
  panel(body,m.paint,[[-.59,1.052,-.14],[.59,1.052,-.14],[.58,1.05,-.49],[-.58,1.05,-.49]]);
  panel(body,m.glass,[[-.58,1.04,-.49],[.58,1.04,-.49],[.66,.74,-.80],[-.66,.74,-.80]]);
  for(const s of [-1,1]) {
    panel(body,m.glass,[[s*.78,.72,.84],[s*.61,1.035,-.14],[s*.6,1.035,-.49],[s*.78,.73,-.79]]);
    tube(body,m.paint,[[s*.78,.72,.92],[s*.6,1.05,-.14],[s*.59,1.05,-.49],[s*.79,.73,-.82]],.018,true);
    tube(body,m.black,[[s*.75,.79,.57],[s*.75,.79,-.70]],.009,true);
    tube(body,m.black,[[s*.69,.88,-.33],[s*.77,.735,-.34]],.010,true);
    // Recessed tapered NACA door duct and square rear shoulder intake.
    panel(body,m.black,[[s*.939,.56,.23],[s*.948,.39,-.42],[s*.95,.4,-.69],[s*.949,.61,-.64]]);
    box(body,m.paint,[.24,.27,.49],[s*.86,.82,-.91]);
    box(body,m.black,[.19,.20,.025],[s*.86,.83,-.65]);
    for(let k=0;k<4;k++)box(body,m.black,[.22,.018,.055],[s*.85,.735,-1.27-k*.12]);
    box(body,m.black,[.045,.065,1.5],[s*.91,.22,0]);
    // Closed pop-up lids sit flush with the long wedge bonnet.
    box(body,m.black,[.49,.012,.38],[s*.55,.556,1.49],[.30,0,0]);
    box(body,m.paint,[.465,.014,.355],[s*.55,.566,1.49],[.30,0,0]);
    box(body,m.head,[.35,.018,.025],[s*.56,.25,2.079]);
    box(body,m.amber,[.12,.018,.027],[s*.72,.25,2.055]);
    glare(body,m,s*.56,.25,2.1,.14);
    box(body,m.tail,[.37,.10,.025],[s*.56,.56,-2.075]);
    box(body,m.paint,[.055,.16,.12],[s*.59,.80,-1.72],[.13,0,s*.35]);
    box(body,m.paint,[.91,.035,.25],[s*.44,.895,-1.78],[.08,s*.13,s*.018]);
    tube(body,m.black,[[s*.913,.67,.52],[s*.92,.33,.4],[s*.93,.29,-.55]],.009);
  }
  box(body,m.black,[1.65,.025,.15],[0,.19,2.015]);
  box(body,m.black,[1.60,.16,.12],[0,.32,-2.03]);
  for(let k=0;k<7;k++)box(body,m.black,[.96,.015,.045],[0,.74,-.95-k*.115]);
  return finishModel(model,def,plateKind);
}
