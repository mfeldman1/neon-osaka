// Small, city-local batching kit. Every visible object is procedural.
export class MumbaiGeometry {
  constructor(api, atlas) {
    this.api = api; this.T = api.THREE; this.batches = new Map(); this.quads = new Map(); this.atlas = atlas;
    const T = this.T;
    this.geos = { box: new T.BoxGeometry(1,1,1), cylinder: new T.CylinderGeometry(1,1,1,6), sphere: new T.IcosahedronGeometry(1,0), dome: new T.SphereGeometry(1,12,8), cone: new T.ConeGeometry(1,1,6), panelx:new T.PlaneGeometry(1,1).rotateY(Math.PI/2), panelz:new T.PlaneGeometry(1,1) };
    this.geos.body=this.geos.box;
    this.mats = {
      stone: api.fogMaterial(new T.MeshStandardMaterial({color:0xffffff, roughness:.88})),
      lit: api.fogMaterial(new T.MeshStandardMaterial({color:0xffffff, emissive:0xffba65, emissiveIntensity:.38, roughness:.7})),
      glow: api.fogMaterial(new T.MeshBasicMaterial({color:0xffffff})),
    };
    this.qmat = api.fogMaterial(new T.MeshStandardMaterial({map:atlas, emissiveMap:atlas, emissive:0xffffff, emissiveIntensity:.36, roughness:.85}));
    for(const name of ['stone','lit','glow']){this.mats['panel-'+name]=this.mats[name].clone();this.mats['panel-'+name].side=T.DoubleSide;api.fogMaterial(this.mats['panel-'+name]);}
  }
  frame(s, off=0) { const p=this.api.track.sample(s,off); return {x:p.x,y:p.y,z:p.z,r:this.api.track.headingAt(s),section:Math.floor(s/125)}; }
  point(f,x,y,z) { return new this.T.Vector3(f.x+x*Math.cos(f.r)+z*Math.sin(f.r), f.y+y, f.z-x*Math.sin(f.r)+z*Math.cos(f.r)); }
  shape(kind,f,x,y,z,sx,sy,sz,color=0xc7ad86,mat='stone',rotation=null) {
    if(kind==='sphere'&&Math.max(sx,sy,sz)>3)kind='dome';
    if(kind==='box'&&Math.min(sx,sy,sz)>3)kind='body';
    else if(kind==='box'&&sx<=.18&&sy>.3&&sz>.3){kind='panelx';mat='panel-'+mat;}
    else if(kind==='box'&&sz<=.18&&sx>.3&&sy>.3){kind='panelz';mat='panel-'+mat;}
    const T=this.T, p=this.point(f,x,y,z), q=rotation || new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),f.r);
    const key=`${f.section}:${kind}:${mat}`;
    if(!this.batches.has(key))this.batches.set(key,{kind,mat,items:[]});
    this.batches.get(key).items.push({p,q,scale:new T.Vector3(sx,sy,sz),color:new T.Color(color)});
  }
  box(f,x,y,z,w,h,d,c,m='stone'){this.shape('box',f,x,y,z,w,h,d,c,m);}
  cyl(f,x,y,z,r,h,c,m='stone'){this.shape('cylinder',f,x,y,z,r,h,r,c,m);}
  sphere(f,x,y,z,rx,ry,rz,c,m='stone'){this.shape('sphere',f,x,y,z,rx,ry,rz,c,m);}
  line(f,a,b,r,c,m='stone') {
    const T=this.T, p=this.point(f,...a), end=this.point(f,...b), delta=end.clone().sub(p);
    const center=p.clone().add(end).multiplyScalar(.5), q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
    const world={x:center.x,y:0,z:center.z,r:0,section:f.section};
    this.shape('cylinder',world,0,center.y,0,r,delta.length(),r,c,m,q);
  }
  sign(f,x,y,z,w,h,cell,side=1) {
    // Plane's +Z normal faces the road. UVs are never flipped for opposite sides.
    const T=this.T, a=f.r+side*Math.PI/2, center=this.point(f,x,y,z), right=new T.Vector3(Math.cos(a),0,-Math.sin(a));
    if(!this.quads.has(f.section))this.quads.set(f.section,{p:[],uv:[],idx:[]});
    const b=this.quads.get(f.section), n=b.p.length/3;
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {const p=center.clone().addScaledVector(right,dx*w/2); p.y+=dy*h/2;b.p.push(p.x,p.y,p.z);}
    const u=(cell%4)/4, v=1-(Math.floor(cell/4)+1)/8;
    b.uv.push(u+.002,v+.002,u+.248,v+.002,u+.248,v+.123,u+.002,v+.123); b.idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  arch(f,x,y,z,width,height,depth,c,side=1) {
    // Open arch, built from radial voussoirs; no black rectangle masking a solid wall.
    const rad=width/2, spring=height-rad;
    for(const zz of [-rad-.35,rad+.35])this.box(f,x,y+spring/2,z+zz,depth,spring,.7,c);
    for(let i=0;i<10;i++) {
      const a=(i+.5)/10*Math.PI;
      const T=this.T, q=new T.Quaternion().setFromEuler(new T.Euler(0,f.r,0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-a));
      this.shape('box',f,x,y+spring+Math.sin(a)*rad,z+Math.cos(a)*rad,depth,.7,rad*.34,c,'stone',q);
    }
  }
  flush() {
    const T=this.T;
    for(const [name,b] of this.batches){const mesh=new T.InstancedMesh(this.geos[b.kind],this.mats[b.mat],b.items.length),m=new T.Matrix4();b.items.forEach((o,i)=>{m.compose(o.p,o.q,o.scale);mesh.setMatrixAt(i,m);mesh.setColorAt(i,o.color);});mesh.name='mumbai-'+name;mesh.computeBoundingSphere();
      // Fine detail stays within 300m of each rendering camera (including mirrors).
      // Building masses stay to 1.4km, so distant road frontage never opens up.
      const count=b.items.length, center=mesh.boundingSphere.center.clone(), limit=(b.kind==='body'?1400:b.kind==='dome'?950:300)+mesh.boundingSphere.radius, cameraPos=new T.Vector3();
      mesh.onBeforeRender=(renderer,scene,camera)=>{camera.getWorldPosition(cameraPos);mesh.count=Math.hypot(cameraPos.x-center.x,cameraPos.z-center.z)<limit?count:0;};
      this.api.scene.add(mesh);}
    for(const [sec,b] of this.quads){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);g.computeVertexNormals();const mesh=new T.Mesh(g,this.qmat);mesh.name='mumbai-signs-'+sec;this.api.scene.add(mesh);}
    this.batches.clear();this.quads.clear();
  }
}
