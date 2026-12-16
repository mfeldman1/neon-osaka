import * as THREE from 'three';

export const VALIDATE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('validate');

export class FloatBuffer {
  constructor() { this.data = new Float32Array(4096); this.length = 0; }
  reserve(count) {
    if (this.length + count > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data); this.data = next;
    }
  }
  two(x,y) { if(this.length+2>this.data.length)this.reserve(2); this.data[this.length++]=x; this.data[this.length++]=y; }
  three(x,y,z) { if(this.length+3>this.data.length)this.reserve(3); this.data[this.length++]=x; this.data[this.length++]=y; this.data[this.length++]=z; }
  finish() { return this.data.subarray(0, this.length); }
}

export class Builder {
  constructor(stats) {
    this.stats = stats;
    this.position = new FloatBuffer(); this.normal = new FloatBuffer();
    this.uv = new FloatBuffer(); this.color = new FloatBuffer(); this.light = new FloatBuffer();
    this.indices = new FloatBuffer();
  }
  place(building, origin) {
    this.b = building; this.origin = origin;
    this.c = Math.cos(building.rot); this.s = Math.sin(building.rot);
  }
  area(a,b,c,normal) {
    const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    if((nx===0 && ny===0 && nz===0) || (normal[0]===0 && normal[1]===0 && normal[2]===0)) { this.stats.droppedTriangles++;return 0; }
    if(VALIDATE) {
      const area=nx*nx+ny*ny+nz*nz,normalLength=normal[0]*normal[0]+normal[1]*normal[1]+normal[2]*normal[2];
      if (!Number.isFinite(area+normalLength) || area < 1e-14 || normalLength<0.99) { this.stats.droppedTriangles++; return 0; }
    }
    return nx*normal[0]+ny*normal[1]+nz*normal[2]<0?-1:1;
  }
  vertex(p,n,u,v,color,light) {
    this.position.three(this.b.x-this.origin.x+this.c*p[0]+this.s*p[2],p[1],this.b.z-this.origin.z-this.s*p[0]+this.c*p[2]);
    this.normal.three(this.c*n[0]+this.s*n[2],n[1],-this.s*n[0]+this.c*n[2]);
    this.uv.two(u,v);this.color.three(color[0],color[1],color[2]);this.light.three(light[0],light[1],light[2]);
  }
  triangle(a, b, c, normal, uv, color, light) {
    const sign=this.area(a,b,c,normal);if(!sign)return;
    const start=this.position.length/3;
    this.vertex(a,normal,...uv[0],color,light);this.vertex(b,normal,...uv[1],color,light);this.vertex(c,normal,...uv[2],color,light);
    this.indices.three(start,start+(sign>0?1:2),start+(sign>0?2:1));
  }
  quad(a, b, c, d, n, width, height, color = [1, 1, 1], light = [0, 0, 0]) {
    const sign=this.area(a,b,c,n), second=this.area(a,c,d,n);if(!sign||!second)return;
    const start=this.position.length/3;
    this.vertex(a,n,0,0,color,light);this.vertex(b,n,width,0,color,light);
    this.vertex(c,n,width,height,color,light);this.vertex(d,n,0,height,color,light);
    this.indices.three(start,start+(sign>0?1:2),start+(sign>0?2:1));
    this.indices.three(start,start+(second>0?2:3),start+(second>0?3:2));
  }
  box(x, y, z, w, h, d, color = [1, 1, 1], light = [0, 0, 0]) {
    if (Math.min(w, h, d) <= 0.001) return;
    const X = x + w / 2, Z = z + d / 2, Y = y + h / 2;
    x -= w / 2; z -= d / 2; y -= h / 2;
    this.quad([x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[0,0,-1],w,h,color,light);
    this.quad([X,y,Z],[x,y,Z],[x,Y,Z],[X,Y,Z],[0,0,1],w,h,color,light);
    this.quad([x,y,Z],[x,y,z],[x,Y,z],[x,Y,Z],[-1,0,0],d,h,color,light);
    this.quad([X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z],[1,0,0],d,h,color,light);
    this.quad([x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z],[0,1,0],w,d,color,light);
    this.quad([x,y,Z],[X,y,Z],[X,y,z],[x,y,z],[0,-1,0],w,d,color.map(v=>v*0.62),light);
  }
  tile(a,b,c,d,n,uv,rotate=false) {
    const start=this.uv.length;
    this.quad(a,b,c,d,n,1,1);
    if(this.uv.length===start)return;
    const [u0,v0,u1,v1]=uv;
    this.uv.data.set(rotate?[u1,v0,u1,v1,u0,v1,u0,v0]:[u0,v0,u1,v0,u1,v1,u0,v1],start);
  }
  cap(poly, y, color) {
    for (let i = 1; i < poly.length - 1; i++) {
      const points = [poly[0], poly[i], poly[i + 1]];
      this.triangle(...points.map(p => [p[0], y, p[1]]), [0,1,0], points.map(p=>[p[0],p[1]]), color, [0,0,0]);
    }
  }
  finish(material, name) {
    if (!this.position.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(new THREE.BufferAttribute(this.position.length/3>65535?new Uint32Array(this.indices.finish()):new Uint16Array(this.indices.finish()),1));
    for (const [key, buffer, size] of [['position',this.position,3],['normal',this.normal,3],['uv',this.uv,2],['color',this.color,3],['windowLight',this.light,3]]) {
      geometry.setAttribute(key, new THREE.BufferAttribute(buffer.finish(), size));
    }
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    this.stats.triangles += geometry.index.count / 3;
    const mesh = new THREE.Mesh(geometry, material); mesh.name = name; mesh.frustumCulled = true;
    return mesh;
  }
}

export function polygon(w, d, chamfer = 0, shift = 0) {
  const x = w / 2, z = d / 2, c = Math.min(chamfer, w / 5, d / 5);
  return c > 0 ? [[-x+c+shift,-z],[x-c+shift,-z],[x+shift,-z+c],[x+shift,z-c],
    [x-c+shift,z],[-x+c+shift,z],[-x+shift,z-c],[-x+shift,-z+c]]
    : [[-x+shift,-z],[x+shift,-z],[x+shift,z],[-x+shift,z]];
}

export function edge(a, b) {
  const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
  const t = [(b[0]-a[0])/length, (b[1]-a[1])/length], n = [t[1], -t[0]];
  return { length, n, a, point: (u,y,inset=0) => [a[0]+t[0]*u-n[0]*inset,y,a[1]+t[1]*u-n[1]*inset] };
}

export function panel(builder, edge, u0, u1, y0, y1, inset, color, light) {
  if(builder.panel){builder.panel(edge,u0,u1,y0,y1,inset,color,light);return;}
  builder.quad(edge.point(u0,y0,inset),edge.point(u1,y0,inset),edge.point(u1,y1,inset),edge.point(u0,y1,inset),
    [edge.n[0],0,edge.n[1]],u1-u0,y1-y0,color,light);
}
