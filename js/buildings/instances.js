import * as THREE from 'three';
import { Builder, FloatBuffer, VALIDATE } from './geometry.js';

let plane,cube;
function template(box) {
  if(!plane) {
    plane=new THREE.BufferGeometry();plane.setIndex([0,1,2,0,2,3]);
    plane.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));
    plane.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
    plane.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    plane.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));
    cube=new THREE.BoxGeometry(1,1,1);
    const colors=new Float32Array(cube.attributes.position.count*3);
    for(let i=0;i<cube.attributes.position.count;i++){const shade=cube.attributes.normal.getY(i)<-0.5?0.62:1;colors.fill(shade,i*3,i*3+3);}
    cube.setAttribute('color',new THREE.BufferAttribute(colors,3));
    for(const geometry of[plane,cube]){geometry.computeBoundingBox();geometry.computeBoundingSphere();}
  }
  return box?cube:plane;
}

class Modules {
  constructor(box) {
    this.box=box;this.matrix=new FloatBuffer();this.color=new FloatBuffer();this.light=new FloatBuffer();this.uv=new FloatBuffer();this.swap=new FloatBuffer();
    this.minX=this.minY=this.minZ=Infinity;this.maxX=this.maxY=this.maxZ=-Infinity;
  }
  bounds(x,y,z) {
    if(x<this.minX)this.minX=x;if(x>this.maxX)this.maxX=x;
    if(y<this.minY)this.minY=y;if(y>this.maxY)this.maxY=y;
    if(z<this.minZ)this.minZ=z;if(z>this.maxZ)this.maxZ=z;
  }
  add(ex,ey,ez,fx,fy,fz,nx,ny,nz,x,y,z,color,light,u,v,depth,swap) {
    if(this.matrix.length+16>this.matrix.data.length)this.matrix.reserve(16);
    const data=this.matrix.data,i=this.matrix.length;
    data[i]=ex;data[i+1]=ey;data[i+2]=ez;data[i+3]=0;
    data[i+4]=fx;data[i+5]=fy;data[i+6]=fz;data[i+7]=0;
    data[i+8]=nx;data[i+9]=ny;data[i+10]=nz;data[i+11]=0;
    data[i+12]=x;data[i+13]=y;data[i+14]=z;data[i+15]=1;this.matrix.length+=16;
    this.color.three(color[0],color[1],color[2]);this.light.three(light[0],light[1],light[2]);this.uv.three(u,v,depth);
    if(this.swap.length===this.swap.data.length)this.swap.reserve(1);
    this.swap.data[this.swap.length++]=swap;
  }
  finish(material,name,stats) {
    const base=template(this.box),geometry=new THREE.BufferGeometry();geometry.setIndex(base.index);
    for(const[key,attribute]of Object.entries(base.attributes))geometry.setAttribute(key,attribute);
    geometry.setAttribute('windowLight',new THREE.InstancedBufferAttribute(this.light.finish(),3));
    geometry.setAttribute('moduleUV',new THREE.InstancedBufferAttribute(this.uv.finish(),3));
    geometry.setAttribute('moduleSwap',new THREE.InstancedBufferAttribute(this.swap.finish(),1));
    geometry.boundingBox=base.boundingBox;geometry.boundingSphere=base.boundingSphere;
    const count=this.matrix.length/16,mesh=new THREE.InstancedMesh(geometry,material,0);mesh.count=count;
    mesh.instanceMatrix=new THREE.InstancedBufferAttribute(this.matrix.finish(),16);mesh.instanceColor=new THREE.InstancedBufferAttribute(this.color.finish(),3);
    mesh.boundingBox=new THREE.Box3(new THREE.Vector3(this.minX-0.02,this.minY-0.02,this.minZ-0.02),new THREE.Vector3(this.maxX+0.02,this.maxY+0.02,this.maxZ+0.02));
    mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new THREE.Sphere());mesh.frustumCulled=true;mesh.name=name;
    stats.triangles+=count*(this.box?12:2);stats.instances=(stats.instances||0)+count;
    return mesh;
  }
}

export class PanelBuilder {
  constructor(stats){this.stats=stats;}
  place(b,origin){this.b=b;this.origin=origin;this.c=Math.cos(b.rot);this.s=Math.sin(b.rot);this.fallback?.place(b,origin);}
  merged(){if(!this.fallback){this.fallback=new Builder(this.stats);this.fallback.place(this.b,this.origin);}return this.fallback;}
  triangle(...args){this.merged().triangle(...args);}
  cap(...args){Builder.prototype.cap.call(this,...args);}
  panel(e,u0,u1,y0,y1,inset,color=[1,1,1],light=[0,0,0]) {
    const width=u1-u0,height=y1-y0,nx=e.n[0],nz=e.n[1];
    if(width===0 || height===0){this.stats.droppedTriangles++;return;}
    if(VALIDATE && (!Number.isFinite(width+height+u0+y0+inset+nx+nz+e.a[0]+e.a[1]) || width*width*height*height<1e-14 || nx*nx+nz*nz<0.99)){this.stats.droppedTriangles++;return;}
    if(width<0 || height<0){this.quad(e.point(u0,y0,inset),e.point(u1,y0,inset),e.point(u1,y1,inset),e.point(u0,y1,inset),[nx,0,nz],width,height,color,light);return;}
    const ax=e.a[0]-nz*u0-nx*inset,az=e.a[1]+nx*u0-nz*inset,C=this.c,S=this.s;
    const x=this.b.x-this.origin.x+C*ax+S*az,z=this.b.z-this.origin.z-S*ax+C*az;
    const E=(-C*nz+S*nx)*width,F=(S*nz+C*nx)*width;
    const modules=this.panels||(this.panels=new Modules(false));
    modules.add(0,height,0,E,0,F,C*nx+S*nz,0,-S*nx+C*nz,x,y0,z,color,light,width,height,0,1);
    modules.bounds(x,y0,z);modules.bounds(x+E,y1,z+F);
  }
  quad(a,b,c,d,n,width,height,color=[1,1,1],light=[0,0,0]) {
    if(Math.abs(c[0]-b[0]-d[0]+a[0])+Math.abs(c[1]-b[1]-d[1]+a[1])+Math.abs(c[2]-b[2]-d[2]+a[2])>1e-6) {
      this.merged().quad(a,b,c,d,n,width,height,color,light);return;
    }
    const sign=Builder.prototype.area.call(this,a,b,c,n);if(!sign)return;
    if(VALIDATE && !Builder.prototype.area.call(this,a,c,d,n))return;
    const first=sign>0?b:d,second=sign>0?d:b;
    const ex=first[0]-a[0],ey=first[1]-a[1],ez=first[2]-a[2],fx=second[0]-a[0],fy=second[1]-a[1],fz=second[2]-a[2];
    const ox=this.b.x-this.origin.x,oz=this.b.z-this.origin.z,C=this.c,S=this.s;
    const x=ox+C*a[0]+S*a[2],y=a[1],z=oz-S*a[0]+C*a[2];
    const E=C*ex+S*ez,F=-S*ex+C*ez,G=C*fx+S*fz,H=-S*fx+C*fz;
    const modules=this.panels||(this.panels=new Modules(false));
    modules.add(E,ey,F,G,fy,H,C*n[0]+S*n[2],n[1],-S*n[0]+C*n[2],x,y,z,color,light,width,height,0,sign<0?1:0);
    modules.bounds(x,y,z);modules.bounds(x+E,y+ey,z+F);modules.bounds(x+G,y+fy,z+H);modules.bounds(x+E+G,y+ey+fy,z+F+H);
  }
  box(x,y,z,w,h,d,color=[1,1,1],light=[0,0,0]) {
    if(!(w>0.001 && h>0.001 && d>0.001))return;
    const C=this.c,S=this.s,X=this.b.x-this.origin.x+C*x+S*z,Z=this.b.z-this.origin.z-S*x+C*z;
    const modules=this.boxes||(this.boxes=new Modules(true));
    modules.add(C*w,0,-S*w,0,h,0,S*d,0,C*d,X,y,Z,color,light,w,h,d,0);
    const hx=(Math.abs(C)*w+Math.abs(S)*d)/2,hz=(Math.abs(S)*w+Math.abs(C)*d)/2;
    modules.bounds(X-hx,y-h/2,Z-hz);modules.bounds(X+hx,y+h/2,Z+hz);
  }
  finish(material,name) {
    const group=new THREE.Group();group.name=name;
    const merged=this.fallback?.finish(material,name+'-caps');if(merged)group.add(merged);
    if(this.panels)group.add(this.panels.finish(material,name+'-panels',this.stats));
    if(this.boxes)group.add(this.boxes.finish(material,name+'-modules',this.stats));
    return group.children.length?group:null;
  }
}

export function panelMaterial(material) {
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      #ifdef USE_INSTANCING
        attribute vec3 moduleUV; attribute float moduleSwap;
      #endif`);
    const uvChunk=THREE.ShaderChunk.uv_vertex.replace(/\b[A-Z0-9_]+_UV\b|\buv\b/g,'detailUV');
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      vec2 detailUV=uv;
      #ifdef USE_INSTANCING
        detailUV=(moduleSwap>0.5?uv.yx:uv)*moduleUV.xy;
        if(moduleUV.z>0.0)detailUV=uv*(abs(normal.x)>0.5?moduleUV.zy:abs(normal.y)>0.5?moduleUV.xz:moduleUV.xy);
      #endif
      ${uvChunk}`).replace('vWindowUV=uv','vWindowUV=detailUV').replace('vFacadeUV=uv','vFacadeUV=detailUV');
  };
  material.customProgramCacheKey=()=>key+'-shared-modules';return material;
}
