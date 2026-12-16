import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { contactShadowTexture } from '../fx.js';

let detail = 'race';
export function withDetail(level, build) {
  const previous = detail; detail = level;
  try { return build(); } finally { detail = previous; }
}
export function showroomDetail() { return detail === 'showroom'; }

function removeDegenerateFaces(g) {
  const p=g.attributes.position, ids=g.index?.array, keep=[];
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  const groups=g.groups.map(group=>({...group}));g.clearGroups();
  for(const group of groups.length?groups:[{start:0,count:ids?.length??p.count}]) {
    const start=keep.length;
    for(let i=group.start;i<group.start+group.count;i+=3){
      const x=ids?ids[i]:i,y=ids?ids[i+1]:i+1,z=ids?ids[i+2]:i+2;
      a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y).sub(a);c.fromBufferAttribute(p,z).sub(a);
      if(b.cross(c).lengthSq()>1e-18)keep.push(x,y,z);
    }
    if(groups.length)g.addGroup(start,keep.length-start,group.materialIndex);
  }
  g.setIndex(keep);
  return g;
}

function roundedRings(rings) {
  const closed=new THREE.Vector3(...rings[0][0]).distanceTo(new THREE.Vector3(...rings[0].at(-1)))<1e-6;
  const result=rings.map(r=>{
    const points=(closed?r.slice(0,-1):r).map(p=>new THREE.Vector3(...p)), out=[];
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(!closed&&(i===0||i===points.length-1)){out.push(p.toArray());continue;}
      const a=p.clone().lerp(points[(i+points.length-1)%points.length],.10),b=p.clone().lerp(points[(i+1)%points.length],.10);
      for(let j=0;j<=3;j++){const t=j/3;out.push(a.clone().multiplyScalar((1-t)**2).addScaledVector(p,2*t*(1-t)).addScaledVector(b,t*t).toArray());}
    }
    if(closed)out.push([...out[0]]);return out;
  });
  const dense=[];
  result.forEach((r,i)=>{dense.push(r);if(i<result.length-1)dense.push(r.map((p,k)=>p.map((v,c)=>(v+result[i+1][k][c])/2)));});
  return dense;
}

export function lettering(parent,text,{width=.3,height=.06,pos=[0,0,0],rot=[0,0,0],color='#e2e8f2',background='transparent'}={}) {
  const texture=canvasTexture(1024,192,(c,w,h)=>{if(background!=='transparent'){c.fillStyle=background;c.fillRect(0,0,w,h);}c.fillStyle=color;c.font='italic bold 100px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h/2,w*.94);});
  return mesh(parent,new THREE.PlaneGeometry(width,height),new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:.35,metalness:.4,polygonOffset:true,polygonOffsetFactor:-1}),pos,rot);
}
export function panelGap(parent,points,r=.004) {
  return tube(parent,new THREE.MeshStandardMaterial({color:0x080a10,roughness:.8}),points,r);
}

export function interior(parent,m,{pos=[0,.28,0],scale=1,width=1.3}={}) {
  if(!showroomDetail())return;
  const group=new THREE.Group();group.position.set(...pos);group.scale.setScalar(scale);parent.add(group);
  const leather=new THREE.MeshStandardMaterial({color:0x20232c,roughness:.83}),stitch=new THREE.MeshStandardMaterial({color:0xbf6c65,roughness:.7});
  for(const s of [-1,1]) {
    const x=s*width*.28;
    ellipsoid(group,leather,[.24,.09,.29],[x,.13,-.22]);
    ellipsoid(group,leather,[.23,.33,.085],[x,.42,-.48]);
    ellipsoid(group,leather,[.15,.11,.07],[x,.78,-.51]);
    for(const side of [-1,1]){ellipsoid(group,leather,[.06,.26,.12],[x+side*.20,.41,-.40]);tube(group,stitch,[[x+side*.16,.15,.01],[x+side*.17,.23,-.31],[x+side*.17,.62,-.40]],.003);}
  }
  box(group,m.black,[width,.18,.30],[0,.47,.52]);
  box(group,m.carbon??m.black,[.22,.17,.70],[0,.12,.02]);
  const screen=mesh(group,new THREE.PlaneGeometry(.29,.12),new THREE.MeshBasicMaterial({color:0x3bbccb}),[0,.56,.36],[-.25,0,0]);
  lettering(group,'N / 00',{width:.23,height:.07,pos:[0,.56,.363],rot:screen.rotation.toArray().slice(0,3),color:'#d9ffff'});
  mesh(group,new THREE.TorusGeometry(.145,.018,12,48),leather,[-width*.28,.50,.25],[-.4,0,0]);
  for(const a of [0,2.1,4.2])box(group,m.chrome,[.018,.13,.018],[-width*.28+Math.sin(a)*.065,.5+Math.cos(a)*.065,.25],[0,0,-a]);
  ellipsoid(group,m.black,[.055,.05,.026],[-width*.28,.50,.25]);
  return group;
}

function detailedWheel(m,{radius:r,width,style,side}) {
  const w=new THREE.Group(),alloy=m.rim??m.chrome,rim=r*(style==='truck'?.64:.76),face=side*(width*.5+.005);
  const tread=canvasTexture(256,256,(c,s)=>{c.fillStyle='#777';c.fillRect(0,0,s,s);c.strokeStyle='#222';c.lineWidth=5;for(let y=0;y<=s;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(s*.4,y+20);c.moveTo(s,y);c.lineTo(s*.6,y+20);c.stroke();}for(const x of [96,160]){c.fillStyle='#333';c.fillRect(x,0,4,s);}});
  tread.colorSpace=THREE.NoColorSpace;tread.wrapS=tread.wrapT=THREE.RepeatWrapping;tread.repeat.set(1,8);
  const rubber=new THREE.MeshStandardMaterial({color:0x24262a,roughness:.88,bumpMap:tread,bumpScale:.003});
  const profile=[[rim*.99,-.47],[r*.85,-.51],[r*.94,-.47],[r*.99,-.32],[r,-.16],[r,.16],[r*.99,.32],[r*.94,.47],[r*.85,.51],[rim*.99,.47]];
  const tyre=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,width*y)),128);tyre.rotateZ(Math.PI/2);mesh(w,tyre,rubber);
  const letters=canvasTexture(512,512,(c,s)=>{c.clearRect(0,0,s,s);c.fillStyle='#9b9da3';c.textAlign='center';c.font='bold 22px sans-serif';const text='NEON RACING  ·  R-SPEC  ·  245/35 ZR19  ·  ';for(let i=0;i<text.length;i++){const a=i/text.length*Math.PI*2;c.save();c.translate(256+Math.sin(a)*222,256-Math.cos(a)*222);c.rotate(a);c.fillText(text[i],0,0);c.restore();}});
  const letteringMat=new THREE.MeshStandardMaterial({map:letters,transparent:true,depthWrite:false,roughness:.85,side:THREE.DoubleSide});
  for(const s of [-1,1])mesh(w,new THREE.PlaneGeometry(r*2,r*2),letteringMat,[s*width*.515,0,0],[0,s*Math.PI/2,0]);
  for(const s of [-1,1])mesh(w,new THREE.TorusGeometry(rim,.012,12,96),alloy,[s*width*.47,0,0],[0,Math.PI/2,0]);
  const barrel=new THREE.CylinderGeometry(rim*.98,rim*.98,width*.8,96,1,true);mesh(w,barrel,alloy,[0,0,0],[0,0,Math.PI/2]);
  const discMap=canvasTexture(512,512,(c,s)=>{c.fillStyle='#b9bbc0';c.fillRect(0,0,s,s);c.strokeStyle='#92949b';for(let r=110;r<250;r+=5){c.beginPath();c.arc(256,256,r,0,Math.PI*2);c.stroke();}c.fillStyle='#25282e';for(let k=0;k<48;k++)for(const rad of [165,205]){const a=k/48*Math.PI*2+rad*.005;c.beginPath();c.arc(256+Math.cos(a)*rad,256+Math.sin(a)*rad,4,0,Math.PI*2);c.fill();}});
  const discMat=new THREE.MeshStandardMaterial({map:discMap,metalness:.8,roughness:.4,side:THREE.DoubleSide});
  mesh(w,new THREE.CircleGeometry(rim*.88,96),discMat,[face-side*.065,0,0],[0,side*Math.PI/2,0]);
  mesh(w,new THREE.CylinderGeometry(rim*.38,rim*.38,.04,48),m.brake,[face-side*.08,0,0],[0,0,Math.PI/2]);
  const count={tri:3,dial:5,truck:10,turbine:10,cover:7,spoke:10}[style]??10;
  if(style==='dial'||style==='truck'||style==='cover') {
    const shape=new THREE.Shape();shape.absarc(0,0,rim*.90,0,Math.PI*2,false);
    for(let k=0;k<count;k++){
      const a=k/count*Math.PI*2,hole=new THREE.Path();hole.absarc(Math.cos(a)*rim*.61,Math.sin(a)*rim*.61,rim*(style==='dial'?.17:.10),0,Math.PI*2,true);shape.holes.push(hole);
    }
    const faceGeometry=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelSegments:2,bevelSize:.004,bevelThickness:.004,curveSegments:32});
    mesh(w,faceGeometry,alloy,[face,0,0],[0,side*Math.PI/2,0]);
  }
  for(let k=0;k<count;k++) {
    if(style==='dial'||style==='truck'||style==='cover')continue;
    const a=k/count*Math.PI*2;
    for(const split of style==='spoke'?[-.055,.055]:[0]) {
      const angle=a+split,shape=new THREE.Shape();
      shape.moveTo(-.016,rim*.20);shape.lineTo(-.028,rim*.92);shape.lineTo(style==='turbine'?.075:.025,rim*.96);shape.lineTo(.026,rim*.2);shape.closePath();
      const g=new THREE.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.006,bevelThickness:.006});
      const spoke=mesh(w,g,alloy,[face,0,0]);spoke.rotation.set(0,side*Math.PI/2,angle);
    }
  }
  mesh(w,new THREE.CylinderGeometry(rim*.22,rim*.22,.05,48),alloy,[face+side*.02,0,0],[0,0,Math.PI/2]);
  for(let k=0;k<(style==='truck'?10:5);k++){const a=k/(style==='truck'?10:5)*Math.PI*2;mesh(w,new THREE.CylinderGeometry(.012,.012,.018,6),m.chrome,[face+side*.055,Math.sin(a)*rim*.30,Math.cos(a)*rim*.30],[0,0,Math.PI/2]);}
  lettering(w,'N',{width:rim*.26,height:rim*.22,pos:[face+side*.052,0,0],rot:[0,side*Math.PI/2,0],color:'#c69c58',background:'#141a23'});
  const caliper=new THREE.MeshStandardMaterial({color:0xd6a13b,metalness:.35,roughness:.28});
  ellipsoid(w,caliper,[.045,rim*.34,.065],[face-side*.055,0,rim*.70]);
  lettering(w,'NEON',{width:rim*.43,height:.028,pos:[face+side*.002,0,rim*.70],rot:[0,side*Math.PI/2,Math.PI/2],color:'#242830'});
  w.userData.dynamic=true;return w;
}

function noiseTexture(carbon = false) {
  const texture = canvasTexture(128,128,(c,w,h) => {
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
      const n=carbon ? (((x+y)%16<8) ? 35+((x%4)*5) : 13+((y%4)*5)) : 115+((x*73+y*151+x*y*19)%27);
      c.fillStyle=`rgb(${n},${n},${n})`;c.fillRect(x,y,1,1);
    }
  });
  texture.colorSpace=THREE.NoColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(carbon?6:28,carbon?6:28);return texture;
}

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export const glowTexture = canvasTexture(64, 64, (c) => {
  const g = c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#fff'); g.addColorStop(0.15,'#ffffff90'); g.addColorStop(1,'#ffffff00');
  c.fillStyle=g; c.fillRect(0,0,64,64);
});

export function materials(color) {
  if(showroomDetail()) {
    const flake=noiseTexture(),carbon=noiseTexture(true);
    const lens=canvasTexture(64,64,c=>{c.fillStyle='#aaa';c.fillRect(0,0,64,64);c.strokeStyle='#eee';for(let x=0;x<64;x+=4){c.beginPath();c.moveTo(x,0);c.lineTo(x,64);c.stroke();}});lens.colorSpace=THREE.NoColorSpace;
    return {
      paint:new THREE.MeshPhysicalMaterial({color,metalness:.65,roughness:.23,clearcoat:1,clearcoatRoughness:.08,bumpMap:flake,bumpScale:.0012,envMapIntensity:1.5,side:THREE.DoubleSide}),
      glass:new THREE.MeshPhysicalMaterial({color:0x91b4c4,metalness:0,roughness:.08,transparent:true,opacity:.34,depthWrite:false,clearcoat:1,envMapIntensity:1.8,side:THREE.DoubleSide}),
      black:new THREE.MeshStandardMaterial({color:0x171b23,roughness:.65,metalness:.05,side:THREE.DoubleSide}),
      carbon:new THREE.MeshPhysicalMaterial({color:0x777777,map:carbon,roughness:.28,clearcoat:1,metalness:.3}),
      chrome:new THREE.MeshStandardMaterial({color:0xd6dfec,metalness:1,roughness:.16,envMapIntensity:1.8}),
      brake:new THREE.MeshStandardMaterial({color:0x999ca5,metalness:.85,roughness:.38}),
      head:new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xcce8ff,emissiveIntensity:2,bumpMap:lens,bumpScale:.008,roughness:.14}),
      tail:new THREE.MeshStandardMaterial({color:0x9d1021,emissive:0xff1638,emissiveIntensity:1.6,bumpMap:lens,bumpScale:.006,roughness:.2}),
      amber:new THREE.MeshStandardMaterial({color:0xffa835,emissive:0xff6a10,emissiveIntensity:1.5,roughness:.2}),
    };
  }
  return {
    paint: new THREE.MeshPhysicalMaterial({color,metalness:0.58,roughness:0.26,clearcoat:1,clearcoatRoughness:0.04,envMapIntensity:1.2,side:THREE.DoubleSide}),
    glass: new THREE.MeshPhysicalMaterial({color:0x13212b,metalness:0.35,roughness:0.075,clearcoat:1,envMapIntensity:1.8,side:THREE.DoubleSide}),
    black: new THREE.MeshStandardMaterial({color:0x080b10,roughness:0.62,metalness:0.18,side:THREE.DoubleSide}),
    chrome: new THREE.MeshStandardMaterial({color:0xe5e9ef,metalness:0.92,roughness:0.25,envMapIntensity:1.8}),
    brake: new THREE.MeshStandardMaterial({color:0x51565e,metalness:.75,roughness:.48}),
    head: new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.4,3.7)}),
    tail: new THREE.MeshBasicMaterial({color:new THREE.Color(3.5,0.035,0.055)}),
    amber: new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,0.65,0.04)}),
  };
}
export function mesh(parent, geometry, material, pos=[0,0,0], rot=[0,0,0]) {
  if(showroomDetail()) removeDegenerateFaces(geometry);
  const m = new THREE.Mesh(geometry, material); m.position.set(...pos); m.rotation.set(...rot); parent.add(m); return m;
}
export function box(parent, mat, size, pos, rot) { return mesh(parent,new THREE.BoxGeometry(...size),mat,pos,rot); }
export function ellipsoid(parent, mat, size, pos) { const m=mesh(parent,new THREE.SphereGeometry(1,showroomDetail()?48:24,showroomDetail()?32:16),mat,pos); m.scale.set(...size); return m; }
export function roundedNose(parent,mat,{tip,join,width,top,shoulder=top-.04,low=.19,tipY=.36}) {
  const rings=[],profile=[[-.84,low],[-1,low],[-1,shoulder],[-.76,top],[0,top+.015],[.76,top],[1,shoulder],[1,low],[.84,low]];
  const curve=new THREE.CatmullRomCurve3(profile.map(([x,y])=>new THREE.Vector3(x,y,0)),true,'centripetal');
  for(let j=0;j<=48;j++){
    const a=j/48*Math.PI/2,t=Math.sin(a),spread=Math.max(.001,Math.cos(a)),ring=[];
    const center=(low+top)/2,cy=center*(1-t)+tipY*t;
    for(let i=0;i<=72;i++){
      const f=i/72*9,k=Math.min(8,Math.floor(f)),u=f-k,p=profile[k],q=profile[(k+1)%9],smooth=curve.getPoint(i/72),blend=t*.8;
      const x=(p[0]+(q[0]-p[0])*u)*(1-blend)+smooth.x*blend,y=(p[1]+(q[1]-p[1])*u)*(1-blend)+smooth.y*blend;
      ring.push([width*spread*x,cy+(y-center)*spread,join+(tip-join)*t]);
    }
    rings.push(ring);
  }
  return mesh(parent,loft(rings,false),mat);
}
export function panel(parent, mat, points) {
  const p=[], ids=[]; points.forEach(v=>p.push(...v));
  for(let i=1;i<points.length-1;i++) ids.push(0,i,i+1);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(ids);g.computeVertexNormals();
  return mesh(parent,g,mat);
}
export function tube(parent,mat,points,r=0.015,straight=false) {
  const vectors=points.map(p=>new THREE.Vector3(...p));
  const curve=straight?new THREE.CurvePath():new THREE.CatmullRomCurve3(vectors);
  if(straight)for(let i=1;i<vectors.length;i++)curve.add(new THREE.LineCurve3(vectors[i-1],vectors[i]));
  return mesh(parent,new THREE.TubeGeometry(curve,Math.max(8,points.length*(showroomDetail()?10:5)),r,showroomDetail()?12:6,false),mat);
}
export function loft(rings, caps=true) {
  if(showroomDetail()) rings=roundedRings(rings);
  const p=[], indices=[], n=rings[0].length;
  rings.forEach(r=>r.forEach(v=>p.push(...v)));
  for(let j=0;j<rings.length-1;j++) for(let i=0;i<n-1;i++) {
    const a=j*n+i,b=a+n; indices.push(a,a+1,b,a+1,b+1,b);
  }
  if(caps) for(const [j,flip] of [[0,false],[rings.length-1,true]]) {
    const r=rings[j], k=p.length/3; p.push(r.reduce((s,v)=>s+v[0],0)/n,r.reduce((s,v)=>s+v[1],0)/n,r[0][2]);
    const start=p.length/3;r.forEach(v=>p.push(...v));
    for(let i=0;i<n-1;i++) flip ? indices.push(k,start+i+1,start+i) : indices.push(k,start+i,start+i+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function interpolate(sections,z) {
  for(let i=1;i<sections.length;i++) if(z>=sections[i][0]) {
    const a=sections[i-1],b=sections[i],t=(a[0]-z)/(a[0]-b[0]);return a.map((v,k)=>v+(b[k]-v)*t);
  }
  return sections[sections.length-1];
}
// Sections: [z, half-width, shoulder height, crown height]. Wheel cut-outs follow the axle positions.
export function hull(parent,mat,sections,axles,radius,faceted=false) {
  const rings=[],front=sections[0][0],rear=sections.at(-1)[0];
  for(let j=0;j<=120;j++) {
    const z=front+(rear-front)*j/120, [,w,y,top]=interpolate(sections,z);
    let bottom=0.19;
    for(const a of axles) if(Math.abs(z-a)<radius+0.045) {
      const dz=Math.abs(z-a),r=radius+.045;
      bottom=Math.max(bottom,faceted ? radius+r*Math.min(1,(r-dz)/(r*.36)) : radius+Math.sqrt(Math.max(0,r*r-dz*dz)));
    }
    const edge=Math.max(y,bottom+0.025);
    rings.push([[-w*.84,.19,z],[-w,bottom,z],[-w,edge,z],[-w*.76,top,z],[0,top+.015,z],[w*.76,top,z],[w,edge,z],[w,bottom,z],[w*.84,.19,z],[-w*.84,.19,z]]);
  }
  let g=loft(rings); if(faceted&&!showroomDetail()){g=g.toNonIndexed();g.computeVertexNormals();}
  return mesh(parent,g,mat);
}
// Upper half-rings form the windscreen, side glass and backlight; optional roof strip is painted.
export function greenhouse(parent,m,sections,{roof=true,faceted=false}={}) {
  const rings=[],paintRings=[];
  const front=sections[0][0],rear=sections.at(-1)[0];
  const steps=showroomDetail()?80:faceted?sections.length-1:40;
  for(let j=0;j<=steps;j++) {
    const z=faceted&&!showroomDetail()?sections[j][0]:front+(rear-front)*j/steps;
    const [,w,base,top]=interpolate(sections,z),ring=[];
    const count=showroomDetail()?48:faceted?4:24;
    for(let i=0;i<=count;i++){const a=i/count*Math.PI;ring.push([-Math.cos(a)*w,base+Math.sin(a)*(top-base),z]);}
    rings.push(ring);
    if(roof && z<front-.43 && z>rear+.48) paintRings.push(ring.slice(Math.round(count*.28),Math.round(count*.72)+1).map(p=>[p[0],p[1]+.008,p[2]]));
  }
  mesh(parent,loft(rings,false),m.glass);
  if(paintRings.length>1)mesh(parent,loft(paintRings,false),m.paint);
  for(const side of [-1,1]) {
    tube(parent,m.paint,sections.map(([z,w,b])=>[side*w,b+.012,z]),.025);
    const a=sections[0],b=sections[1];tube(parent,m.paint,[[side*a[1],a[2],a[0]],[side*b[1]*.7,b[3]-.06,b[0]]],.032);
  }
}

export function glassCanopy(parent,m,sections,base=.78) {
  const curve=new THREE.CatmullRomCurve3(sections.map(([z,w,y])=>new THREE.Vector3(z,y,w))),rings=[],edges=[[],[]];
  for(let j=0;j<=72;j++){
    const p=curve.getPoint(j/72),ring=[];
    for(let i=0;i<=32;i++){const a=i/32*Math.PI;ring.push([-Math.cos(a)*p.z,base+Math.pow(Math.sin(a),.65)*Math.max(0,p.y-base),p.x]);}
    rings.push(ring);
    for(const [i,s] of [-1,1].entries())edges[i].push([s*p.z*.77,base+(p.y-base)*Math.pow(Math.sqrt(1-.77**2),.65)+.008,p.x]);
  }
  mesh(parent,loft(rings,false),m.glass);
  edges.forEach(points=>tube(parent,m.paint,points,.021));
  return curve;
}

export function canopyFrame(parent,mat,curve,t,base,r=.018) {
  const p=curve.getPoint(t),points=[];
  for(let i=0;i<=32;i++){const a=i/32*Math.PI;points.push([-Math.cos(a)*(p.z+.006),base+Math.pow(Math.sin(a),.65)*(p.y-base)+.006,p.x]);}
  return tube(parent,mat,points,r);
}

// Preserve moving groups and transparent effects; merge only static geometry within this coordinate frame.
export function finalize(group) {
  const buckets=new Map(),remove=[];group.updateMatrixWorld(true);
  const inverse=group.matrixWorld.clone().invert();
  group.traverse(o=>{
    if(!o.isMesh || o.userData.dynamic || Array.isArray(o.material))return;
    for(let p=o.parent;p && p!==group;p=p.parent)if(p.userData.dynamic)return;
    let g=o.geometry.clone();if(g.index)g=g.toNonIndexed();
    for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);
    if(!g.getAttribute('normal'))g.computeVertexNormals();
    if(!g.getAttribute('uv'))g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count*2),2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
    if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(g);remove.push(o);
  });
  remove.forEach(o=>o.removeFromParent());
  for(const [mat,geometries] of buckets){mesh(group,mergeGeometries(geometries,false),mat);geometries.forEach(g=>g.dispose());}
  return group;
}
export function wheel(m,{radius=.34,width=.26,style='spoke',side=1}={}) {
  if(showroomDetail()) return detailedWheel(m,{radius,width,style,side});
  const w=new THREE.Group();
  const rim=radius*(style==='dial'||style==='truck'?.58:style==='cover'?.66:.83),alloy=m.rim??m.chrome;
  const tyre=new THREE.LatheGeometry([[rim/radius,-.49],[.87,-.51],[.96,-.43],[1,-.27],[1,.27],[.96,.43],[.87,.51],[rim/radius,.49]].map(([r,x])=>new THREE.Vector2(radius*r,width*x)),64);
  tyre.rotateZ(Math.PI/2);mesh(w,tyre,m.black);
  const face=side*(width/2+.002);
  mesh(w,new THREE.TorusGeometry(rim*.94,rim*.055,8,64),alloy,[face,0,0],[0,Math.PI/2,0]);
  mesh(w,new THREE.CylinderGeometry(rim*.77,rim*.77,.015,48),style==='dial'||style==='truck'?m.chrome:m.brake,[face-side*.045,0,0],[0,0,Math.PI/2]);
  for(let k=0;k<24;k++){const a=k*Math.PI/12;mesh(w,new THREE.CircleGeometry(.009,6),m.black,[face-side*.035,Math.sin(a)*rim*.65,Math.cos(a)*rim*.65],[0,side*Math.PI/2,0]);}
  if(style==='dial'||style==='truck') {
    mesh(w,new THREE.CylinderGeometry(rim*.83,rim*.83,.035,48),m.chrome,[face+side*.035,0,0],[0,0,Math.PI/2]);
    for(let k=0;k<(style==='truck'?10:5);k++){const a=k*Math.PI*2/(style==='truck'?10:5);mesh(w,new THREE.CylinderGeometry(rim*(style==='truck'?.11:.22),rim*(style==='truck'?.11:.22),.01,16),m.black,[face+side*.06,Math.sin(a)*rim*.57,Math.cos(a)*rim*.57],[0,0,Math.PI/2]);}
  } else if(style==='turbine')for(let k=0;k<10;k++){
    const a=k*Math.PI/5,pts=[[.15,0],[.94,.16],[.86,.33],[.39,.18]].map(([r,t])=>[face+side*.028,Math.sin(a+t)*rim*r,Math.cos(a+t)*rim*r]);panel(w,alloy,pts);
  } else for(let k=0;k<(style==='tri'?3:style==='cover'?5:10);k++) {
    const a=k*Math.PI*2/(style==='tri'?3:style==='cover'?5:10);box(w,alloy,[.04,style==='cover'||style==='tri'?.07:.035,rim*.95],[face+side*.04,Math.sin(a)*rim*.4,Math.cos(a)*rim*.4],[-a,0,0]);
  }
  mesh(w,new THREE.CylinderGeometry(rim*.19,rim*.19,.055,20),alloy,[face+side*.05,0,0],[0,0,Math.PI/2]);
  finalize(w);w.userData.dynamic=true;return w;
}
export function plate(parent,m,z,y,plateKind='naniwa') {
  const texture=canvasTexture(256,128,(c,w,h)=>{c.fillStyle='#e4e4d4';c.fillRect(0,0,w,h);c.fillStyle='#163a30';c.textAlign='center';c.font='21px sans-serif';c.fillText(plateKind.toUpperCase()+' 330',w/2,34);c.font='bold 49px monospace';c.fillText('19-84',w/2,92);});
  const mat=new THREE.MeshStandardMaterial({map:texture,roughness:.45});
  mesh(parent,new THREE.PlaneGeometry(.34,.17),mat,[0,y,z],[0,z<0?Math.PI:0,0]);
}
export function glare(parent,m,x,y,z,scale=.3) {
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:m.head.color,transparent:true,opacity:.23,depthWrite:false,blending:THREE.AdditiveBlending}));
  s.position.set(x,y,z);s.scale.set(scale,scale,1);parent.add(s);return s;
}
export function flame(parent,x,y,z) {
  const g=new THREE.ConeGeometry(.065,.8,12,1,true);g.rotateX(-Math.PI/2);g.translate(0,0,-.4);
  const f=mesh(parent,g,new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1.3,3),transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}),[x,y,z]);
  f.visible=false;f.userData.dynamic=true;return f;
}
export function createModel(def,{axles=[1.25,-1.25],track=.85,rearTrack=track,rearWidth=.30,style='spoke',rimColor}={}) {
  const car=new THREE.Group(),body=new THREE.Group(),m=materials(def.color);car.add(body);
  if(rimColor!==undefined)m.rim=new THREE.MeshStandardMaterial({color:rimColor,metalness:.9,roughness:.25,side:THREE.DoubleSide,envMapIntensity:1.6});
  const wheels=[];
  for(const [i,z] of axles.entries())for(const side of [-1,1]) {
    const x=side*(i?rearTrack:track),width=i?rearWidth:.25;
    const w=wheel(m,{radius:def.wheelR,width,side,style});w.position.set(x,def.wheelR,z);car.add(w);wheels.push(w);
    box(body,m.paint,[.07,.15,.09],[x+side*(width/2-.055),def.wheelR,z+def.wheelR*.47]);
  }
  const shadow=mesh(car,new THREE.PlaneGeometry(def.width*1.5,def.len*1.12),new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.65,depthWrite:false}),[0,.012,0],[-Math.PI/2,0,0]);shadow.userData.dynamic=true;
  return {car,body,wheels,flames:[],paint:m.paint,m};
}
export function finishModel(model,def,plateKind,{exhaust=.55,exhaustY=.3,addPlate=true,mirrorY=.87,mirrorZ=.56}={}) {
  const {body,m,flames}=model,z=-def.len/2;
  if(addPlate)plate(body,m,z-.025,.43,plateKind);
  for(const side of [-1,1]) {
    if(exhaust!==false){mesh(body,new THREE.CylinderGeometry(.055,.055,.13,16,1,true),m.chrome,[side*exhaust,exhaustY,z],[Math.PI/2,0,0]);flames.push(flame(body,side*exhaust,exhaustY,z-.09));}
    box(body,m.black,[.08,.035,.14],[side*(def.width/2+.015),mirrorY-.04,mirrorZ]);
    ellipsoid(body,m.paint,[.12,.055,.085],[side*(def.width/2+.08),mirrorY,mirrorZ]);
  }
  finalize(body);return model;
}
