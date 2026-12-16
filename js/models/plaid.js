import { createModel, finishModel, hull, roundedNose, glassCanopy, canopyFrame, box, tube, glare } from './common.js';

export function buildPlaid(def,plateKind) {
  const model=createModel(def,{axles:[1.45,-1.51],track:.85,rearTrack:.87,rearWidth:.30,style:'turbine',rimColor:0x343a42}),{body,m}=model;
  m.paint.metalness=.35;m.paint.roughness=.24;
  hull(body,m.paint,[[1.88,.97,.70,.73],[1.45,.99,.79,.79],[.88,.94,.81,.82],[0,.95,.83,.83],[-1.0,.99,.85,.86],[-1.60,.99,.85,.86],[-2.1,.94,.74,.79],[-2.485,.80,.61,.73]],[1.45,-1.51],.36);
  roundedNose(body,m.paint,{tip:2.485,join:1.88,width:.97,top:.73,shoulder:.70,tipY:.38});
  const canopy=glassCanopy(body,m,[[1.03,.81,.83],[.42,.78,1.26],[-.15,.77,1.43],[-.78,.75,1.40],[-1.31,.71,1.20],[-1.93,.63,.85]],.82);
  for(const t of [.07,.44,.77])canopyFrame(body,m.black,canopy,t,.82,.018);
  for(const s of [-1,1]){
    tube(body,m.black,[[s*.48,.57,2.37],[s*.64,.61,2.28],[s*.79,.63,2.16]],.025);
    tube(body,m.head,[[s*.48,.58,2.39],[s*.64,.62,2.30],[s*.79,.64,2.18]],.009);
    glare(body,m,s*.64,.62,2.30,.17);
    box(body,m.chrome,[.014,.025,.18],[s*.955,.78,.39]);
    box(body,m.chrome,[.014,.025,.18],[s*.982,.78,-.64]);
    tube(body,m.black,[[s*.945,.81,.82],[s*.946,.37,.77],[s*.948,.32,.70],[s*.964,.32,-.25],[s*.964,.82,-.25]],.005,true);
    tube(body,m.black,[[s*.964,.32,-.25],[s*.994,.32,-.98],[s*.995,.42,-1.12],[s*.995,.82,-1.12]],.005,true);
    box(body,m.black,[.035,.065,2.0],[s*.95,.23,-.10]);
    tube(body,m.tail,[[s*.15,.69,-2.50],[s*.61,.69,-2.48],[s*.84,.71,-2.31],[s*.93,.73,-2.18]],.022);
  }
  box(body,m.black,[1.5,.12,.19],[0,.25,-2.38]);
  tube(body,m.black,[[-.88,.78,-2.21],[0,.77,-2.43],[.88,.78,-2.21]],.025);
  return finishModel(model,def,plateKind,{exhaust:false,mirrorY:.97,mirrorZ:.84});
}
