import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { materials, mesh, wheel, tube, ellipsoid, lettering, interior, panelGap } from './common.js';

export function surface(parent,material,fn,nu=48,nv=96) {
  const positions=[],uv=[],indices=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){positions.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,material);
}
export function quad(parent,material,a,b,c,d,bulge=0) {
  return surface(parent,material,(u,v)=>a.map((n,k)=>(n*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v+(k===1?Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*bulge:0)),24,32);
}
export function rounded(parent,mat,size,pos,rot=[0,0,0],radius=.008) {
  return mesh(parent,new RoundedBoxGeometry(...size,3,Math.min(radius,...size.map(n=>n*.35))),mat,pos,rot);
}
export function profile(sections,z) {
  let i=0;while(i<sections.length-2&&z>sections[i+1][0])i++;
  const t=THREE.MathUtils.clamp((z-sections[i][0])/(sections[i+1][0]-sections[i][0]),0,1),p=sections[Math.max(0,i-1)],a=sections[i],b=sections[i+1],q=sections[Math.min(sections.length-1,i+2)];
  return a.map((n,k)=>{const v0=(b[k]-p[k])*.5,v1=(q[k]-n)*.5;return k===0?z:(2*n-2*b[k]+v0+v1)*t*t*t+(-3*n+3*b[k]-2*v0-v1)*t*t+v0*t+n;});
}
export function chassis(def,{axles,track,rearTrack=track,rearWidth=.30,spokes=10,rimColor=0xc8ced5}) {
  const car=new THREE.Group(),body=new THREE.Group(),m=materials(def.color),wheels=[];car.add(body);
  m.glass.color.setHex(0x14232b);m.glass.opacity=.80;m.glass.metalness=.25;m.glass.roughness=.07;m.glass.envMapIntensity=1.6;
  m.paint.envMapIntensity=1.25;m.paint.roughness=.24;
  m.rim=new THREE.MeshStandardMaterial({color:rimColor,metalness:.75,roughness:.22,side:THREE.DoubleSide,envMapIntensity:1.6});
  const liner=new THREE.MeshStandardMaterial({color:0x111419,roughness:.88,side:THREE.DoubleSide});
  for(const [index,z] of axles.entries())for(const s of [-1,1]) {
    const width=index?rearWidth:.25,r=.36,rim=r*.76,w=wheel(m,{radius:r,width,style:'spoke',side:s}),face=s*(width*.5+.005);
    for(const part of [...w.children])if(part.geometry?.type==='ExtrudeGeometry'||part.material?.color?.getHex()===0xd6a13b||part.geometry?.parameters?.height===.028){w.remove(part);part.geometry.dispose();}
    for(let k=0;k<spokes;k++) {
      const shape=new THREE.Shape();shape.moveTo(-.020,rim*.18);shape.bezierCurveTo(-.018,rim*.48,-.026,rim*.75,-.018,rim*.98);shape.lineTo(.020,rim*.98);shape.bezierCurveTo(.040,rim*.70,.020,rim*.36,.016,rim*.18);shape.closePath();
      const part=mesh(w,new THREE.ExtrudeGeometry(shape,{depth:.036,bevelEnabled:true,bevelSegments:3,bevelSize:.004,bevelThickness:.005,curveSegments:16}),m.rim,[face,0,0]);part.rotation.set(0,s*Math.PI/2,k/spokes*Math.PI*2);
    }
    mesh(w,new THREE.RingGeometry(rim*.94,rim*1.025,128),m.rim,[face+s*.005,0,0],[0,s*Math.PI/2,0]);
    mesh(w,new THREE.CylinderGeometry(.042,.042,.025,48),m.rim,[face+s*.05,0,0],[0,0,Math.PI/2]);
    mesh(w,new THREE.CylinderGeometry(.024,.024,.028,12),m.chrome,[face+s*.065,0,0],[0,0,Math.PI/2]);
    const caliper=new THREE.MeshStandardMaterial({color:0xe5b942,metalness:.35,roughness:.3});
    rounded(w,caliper,[.065,.15,.073],[face-s*.075,0,rim*.82],[0,0,0],.018);
    lettering(w,'CERAMIC',{width:.095,height:.018,pos:[face-s*.038,0,rim*.83],rot:[0,s*Math.PI/2,Math.PI/2],color:'#28272b'});
    w.position.set(s*(index?rearTrack:track),r,z);car.add(w);wheels.push(w);
  }
  rounded(body,liner,[1.30,.026,3.95],[0,.17,0]);
  interior(body,m,{pos:[0,.20,-.10],scale:.88,width:1.43});
  car.userData.dedicatedShowroom=true;
  return {car,body,m,wheels,liner,flames:[],showroomInterior:true};
}
// Sections: z, half-width, centre deck height, shoulder height.
export function shell(model,sections,{axles,opening=[-1.4,.85],cabinWidth=.66,radius=.425,rake=0,frontRound=0,rearRound=0,scallop=0,noseRadius=0}) {
  const {body,m,liner}=model,front=sections.at(-1)[0],rear=sections[0][0];
  const frontJoin=front-noseRadius;
  const position=(x,y,z)=>{const t=Math.abs(x)/profile(sections,z)[1];return [x,y,z-rake*THREE.MathUtils.smoothstep(z,front-.35,front)*(1-THREE.MathUtils.clamp((y-.18)/.35,0,1))-frontRound*t*t*THREE.MathUtils.smoothstep(z,front-.55,front)+rearRound*t*t*THREE.MathUtils.smoothstep(-z,-rear-.55,-rear)];};
  const cut=z=>{let y=.18;for(const axle of axles){const d=(z-axle)/radius;if(Math.abs(d)<1)y=Math.max(y,.18+.60*Math.sqrt(1-d*d));}return y;};
  const edge=z=>Math.max(profile(sections,z)[3],cut(z)+.025);
  const top=(x,z)=>{const [,w,deck]=profile(sections,z),u=Math.abs(x)/w;return deck+(edge(z)-deck)*Math.pow(Math.sin(Math.min(1,u)*Math.PI/2),6)+.012*(1-u*u);};
  const side=(y,z)=>{const [,w]=profile(sections,z),t=THREE.MathUtils.clamp((y-cut(z))/(edge(z)-cut(z)),0,1);return w-.045*(1-t)-.016*Math.sin(t*Math.PI)-scallop*Math.sin(t*Math.PI)*Math.exp(-(((z+.25)/.70)**2));};
  const point=(s,axle,t)=>{const z=axle-radius+2*radius*t;return [s*(profile(sections,z)[1]+.002),cut(z)+.002,z];};
  for(const s of [-1,1]) {
    surface(body,m.paint,(u,v)=>{const z=rear+(frontJoin-rear)*v,y=cut(z)+(edge(z)-cut(z))*u;return position(s*side(y,z),y,z);},36,320);
    surface(body,m.paint,(u,v)=>{const z=opening[0]+(opening[1]-opening[0])*v,x=s*(cabinWidth+(profile(sections,z)[1]-cabinWidth)*u);return [x,top(x,z),z];},36,160);
    for(const axle of axles){
      tube(body,m.paint,Array.from({length:97},(_,i)=>point(s,axle,i/96)),.007);
      surface(body,liner,(u,v)=>{const p=point(s,axle,v),x=s*(.64+(Math.abs(p[0])-.64)*u);return [x,Math.min(p[1]-.012,top(x,p[2])-.014),p[2]];},16,96);
    }
  }
  for(const [z0,z1]of [[rear,opening[0]],[opening[1],frontJoin]])surface(body,m.paint,(u,v)=>{const z=z0+(z1-z0)*v,x=(2*u-1)*profile(sections,z)[1];return position(x,top(x,z),z);},112,100);
  for(const z of noseRadius?[rear]:[rear,front])surface(body,m.paint,(u,v)=>{const x=(2*u-1)*profile(sections,z)[1];return position(x,.18+(top(x,z)-.18)*v,z+(z>0?1:-1)*.012*Math.sin(v*Math.PI));},80,32);
  if(noseRadius){
    const nose=(u,v)=>{const a=v*Math.PI/2,w=THREE.MathUtils.lerp(profile(sections,front)[1],profile(sections,frontJoin)[1],Math.sin(a)),x=(2*u-1)*w,k=(top(x,frontJoin+.002)-top(x,frontJoin-.002))/.004*noseRadius;return position(x,.18+(top(x,frontJoin)-.18)*Math.sin(a)+k*Math.sin(a)*Math.cos(a),frontJoin+noseRadius*Math.cos(a));};
    surface(body,m.paint,(u,v)=>nose(1-u,v),96,64);
    for(const s of [-1,1])surface(body,m.paint,(u,v)=>{if(s>0)u=1-u;const p=nose(s>0?1:0,v),y=.18+(edge(frontJoin)-.18)*Math.sin(v*Math.PI/2),q=position(s*side(y,frontJoin),y,frontJoin);return p.map((n,k)=>n*(1-u)+q[k]*u);},16,64);
  }
  return {top,side,edge,sections,position};
}
export function canopy(model,sections,{roof=[-.65,.24],base=.73,roofWidth=[.24,.76],crown=.7}={}) {
  const {body,m}=model,rear=sections[0][0],front=sections.at(-1)[0];
  const point=(u,z,offset=0)=>{const [,w,height]=profile(sections,z),a=u*Math.PI;return [-Math.cos(a)*w,base+Math.pow(Math.sin(a),crown)*(height-base)+offset,z];};
  surface(body,m.glass,(u,v)=>point(u,rear+(front-rear)*v),80,120);
  surface(body,m.paint,(u,v)=>point(roofWidth[0]+(roofWidth[1]-roofWidth[0])*u,roof[0]+(roof[1]-roof[0])*v,.008),56,64);
  for(const s of [-1,1]) {
    const u=s<0?0:1,upper=s<0?roofWidth[0]:roofWidth[1];
    tube(body,m.paint,Array.from({length:81},(_,i)=>point(upper,rear+(front-rear)*i/80,.012)),.019);
    tube(body,m.paint,Array.from({length:81},(_,i)=>point(u,rear+(front-rear)*i/80,.008)),.018);
    tube(body,m.paint,Array.from({length:31},(_,i)=>point(u+(upper-u)*i/30,roof[1],.012)),.027);
    tube(body,m.black,Array.from({length:25},(_,i)=>point(u+(upper-u)*i/24,roof[0]+.10,.014)),.020);
    surface(body,m.paint,(a,v)=>point(u+(upper-u)*a,rear+(roof[0]-rear)*v,.009),24,40);
  }
  return point;
}
export function mirror(model,s,{y=.87,z=.52,x=1.015}={}) {
  const {body,m}=model;tube(body,m.black,[[s*.75,y-.05,z],[s*x,y-.015,z-.035]],.012);
  ellipsoid(body,m.paint,[.078,.035,.102],[s*x,y,z]);
  rounded(body,m.chrome,[.122,.043,.005],[s*x,y-.002,z-.088],[0,0,0],.010);
}
export function grille(parent,mat,{width,height,pos,rot=[0,0,0],step=.027}) {
  const group=new THREE.Group();group.position.set(...pos);group.rotation.set(...rot);parent.add(group);
  const dark=new THREE.MeshStandardMaterial({color:0x070b0f,roughness:.8});rounded(group,dark,[width,height,.012],[0,0,-.015],[0,0,0],.014);
  const vertices=[];
  for(let x=-width/2;x<=width/2;x+=step)for(let y=-height/2;y<=height/2;y+=step){const xx=x+(Math.round(y/step)%2)*step*.5,rr=step*.45;for(let i=0;i<6;i++){const a=i/6*Math.PI*2,b=(i+1)/6*Math.PI*2;vertices.push(xx+Math.cos(a)*rr,y+Math.sin(a)*rr,0,xx+Math.cos(b)*rr,y+Math.sin(b)*rr,0);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));group.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:mat.color??0x454b53})));return group;
}
export function exhaust(model,x,y,z,{rectangular=false}={}) {
  const {body,m,liner}=model;
  if(rectangular){rounded(body,m.chrome,[.14,.085,.14],[x,y,z],[0,0,0],.017);rounded(body,liner,[.111,.058,.006],[x,y,z-.073],[0,0,0],.012);}
  else {mesh(body,new THREE.CylinderGeometry(.054,.058,.14,64,1,true),m.chrome,[x,y,z],[Math.PI/2,0,0]);mesh(body,new THREE.CircleGeometry(.048,64),liner,[x,y,z-.071],[0,Math.PI,0]);}
}
export function wipers(model,{y=.76,z=.76}={}) {
  for(const s of [-1,1]){const p=[[s*.57,y,z],[s*.30,y+.07,z-.12],[s*.08,y+.095,z-.16]];tube(model.body,model.m.black,p,.0045,true);}
}
export function doorGap(model,s,points,shape) {
  panelGap(model.body,points.map(([y,z])=>[s*(shape.side(y,z)+.003),y,z]),.003);
}
