import { createModel, finishModel, hull, loft, mesh, box, panel, tube, plate } from './common.js';

export function buildCaravan(def,plateKind) {
  const model=createModel(def,{axles:[1.51,-1.57],track:.84,rearTrack:.84,rearWidth:.24,style:'cover'}),{body,m}=model;
  m.paint.metalness=.4;m.paint.roughness=.34;
  hull(body,m.paint,[[2.575,.73,.49,.62],[2.42,.94,.68,.76],[1.82,.99,.85,.91],[1.2,.99,.91,.97],[.4,1,.94,.96],[-1.4,1,.95,.96],[-2.40,.98,.91,.94],[-2.575,.89,.71,.83]],[1.51,-1.57],.34);
  const sections=[[1.48,.90,.94,.96],[.63,.85,.95,1.62],[.20,.85,.95,1.69],[-1.65,.85,.95,1.69],[-2.34,.84,.95,1.63],[-2.46,.89,.95,1.01]],rings=[];
  for(const [z,w,b,t] of sections)rings.push([[-w,b,z],[-w*.99,t-.10,z],[-w*.86,t,z],[w*.86,t,z],[w*.99,t-.10,z],[w,b,z],[-w,b,z]]);
  mesh(body,loft(rings),m.paint);
  panel(body,m.glass,[[-.81,1.005,1.465],[.81,1.005,1.465],[.73,1.635,.655],[-.73,1.635,.655]]);
  for(const s of [-1,1]){
    panel(body,m.glass,[[s*.908,1.00,1.32],[s*.85,1.57,.58],[s*.85,1.58,-2.23],[s*.906,1.03,-2.33]]);
    for(const z of [.06,-1.14,-2.20])box(body,m.black,[.027,.58,.085],[s*.878,1.29,z],[0,0,s*.08]);
    tube(body,m.black,[[s*.92,1.0,1.30],[s*.92,1.0,-2.35]],.014,true);
    tube(body,m.black,[[s*1.006,.87,-.40],[s*1.006,.87,-2.34]],.012,true);
    for(const z of [.31,-.39])box(body,m.chrome,[.04,.045,.19],[s*1.005,.91,z]);
    for(const z of [.08,-1.57])tube(body,m.black,[[s*1.003,.94,z],[s*1.005,.34,z]],.006,true);
    tube(body,m.black,[[s*.73,1.715,.12],[s*.73,1.73,-1.92]],.022,true);
    for(const z of [.0,-1.82])box(body,m.black,[.045,.07,.10],[s*.73,1.69,z]);
    box(body,m.head,[.40,.11,.055],[s*.65,.68,2.49],[0,s*.12,0]);
    box(body,m.amber,[.045,.11,.06],[s*.86,.68,2.46]);
    tube(body,m.tail,[[s*.90,.88,-2.46],[s*.875,1.17,-2.39],[s*.81,1.56,-2.29]],.042,true);
    box(body,m.black,[.035,.07,2.1],[s*1.002,.28,-.20]);
  }
  panel(body,m.glass,[[-.76,1.02,-2.485],[.76,1.02,-2.485],[.72,1.61,-2.363],[-.72,1.61,-2.363]]);
  tube(body,m.chrome,[[-.48,.51,2.59],[-.52,.79,2.53],[.52,.79,2.53],[.48,.51,2.59],[-.48,.51,2.59]],.025,true);
  box(body,m.black,[.96,.24,.04],[0,.65,2.566]);
  box(body,m.chrome,[.035,.25,.03],[0,.65,2.597]);box(body,m.chrome,[.96,.035,.03],[0,.65,2.599]);
  box(body,m.black,[1.38,.12,.04],[0,.34,2.55]);box(body,m.black,[1.65,.12,.10],[0,.31,-2.54]);
  plate(body,m,2.59,.40,plateKind);
  return finishModel(model,def,plateKind,{exhaust:.71,mirrorY:1.14,mirrorZ:1.13});
}
