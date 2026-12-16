export function buildShore(api) {
  const T = api.THREE;
  const water = [], quay = [];
  const tile = (a, x, z, size, y) => a.push(x,y,z, x,y,z+size, x+size,y,z, x+size,y,z, x,y,z+size, x+size,y,z+size);
  for (let x = -1300; x < 1600; x += 20) for (let z = -1500; z < 1100; z += 20) {
    if (!api.clearOfTrack(x + 10, z + 10, 15)) continue;
    const wet = z > 20 && x > -650 && x < 1350;
    if(wet) tile(water, x, z, 20, 0.04);
    if (wet && !api.clearOfTrack(x + 10, z + 10, 33)) quay.push({ x:x+10,z:z+10,position:[0,0.4,0],scale:[20,0.8,20] });
  }
  const embankment = [];
  for (let s = 0; s < 1350; s += 7) {
    const end = Math.min(s + 7, 1350);
    const a = api.track.sample(s, 28), b = api.track.sample(end, 28);
    embankment.push(a.x,0.03,a.z, b.x,0.03,b.z, b.x,b.y+0.15,b.z, a.x,0.03,a.z, b.x,b.y+0.15,b.z, a.x,a.y+0.15,a.z);
    for (let d = 28; d < 128; d += 20) {
      const q = [api.track.sample(s,d),api.track.sample(end,d),api.track.sample(end,d+20),api.track.sample(s,d+20)];
      if (q.every(p=>p.z>20)) continue;
      if (!q.every(p=>api.clearOfTrack(p.x,p.z,0))) continue;
      for (const i of [0,2,1,0,3,2]) water.push(q[i].x,0.04,q[i].z);
    }
  }
  const mesh = (positions, material) => {
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(positions,3)); g.computeVertexNormals();
    const m = new T.Mesh(g,api.fogMaterial(material)); api.scene.add(m); return m;
  };
  const ground=new T.Mesh(new T.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),api.fogMaterial(new T.MeshStandardMaterial({color:0x252d29,roughness:1})));
  api.scene.traverse(m=>{if(m.geometry?.type==='PlaneGeometry'&&m.material?.uniforms?.uTrafficIntensity)m.visible=false;});
  ground.position.y=-.3;api.scene.add(ground);
  const waterMat = new T.ShaderMaterial({
    uniforms:{uTime:api.time,uHue:{value:0.6}},
    vertexShader:`varying vec3 vWater; void main(){vec4 w=modelMatrix*vec4(position,1.);vWater=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float uTime; uniform float uHue; varying vec3 vWater;
      void main(){vec2 p=vWater.xz; float ripple=sin(p.x*1.2+sin(p.y*.31+uTime*.7)*2.)*sin(p.y*1.7-uTime);
      vec3 col=vec3(.009,.027,.043)+vec3(.006,.009,.012)*ripple;
      float broken=.35+.65*pow(.5+.5*sin(p.y*2.7+sin(p.x*.7+uTime)*2.),5.);
      float shore=exp(-abs(p.y-105.)*.009);
      float streak=pow(.5+.5*sin(p.x*.091+sin(p.y*.07+uTime*.3)*.7),26.)*shore*broken;
      vec3 led=.5+.5*cos(vec3(0.,2.,4.)+uHue*6.283);
      col+=mix(vec3(.35,.19,.065),led*.22,step(0.,sin(p.x*.02)))*streak;
      gl_FragColor=vec4(col,1.);}`,
  });
  mesh(water,waterMat);
  mesh(embankment,new T.MeshStandardMaterial({color:0x6b7169,roughness:1,side:T.DoubleSide}));
  api.addOrientedInstances(new T.BoxGeometry(1,1,1),api.fogMaterial(new T.MeshStandardMaterial({color:0x777368,roughness:1})),quay,'istanbul-quay');
  return waterMat;
}

export function featuredAds(api) {
  const T=api.THREE;
  for (const [s,brand,bg,ink] of [[140,'Turkcell','#132c50','#ffd224'],[550,'Ülker','#ac1d2c','#fff0cf']]) {
    const p=api.track.sample(s,-26), rot=api.track.headingAt(s)+Math.PI;
    const map=api.makeCanvasTexture(1024,384,ctx=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,1024,384);ctx.strokeStyle=ink;ctx.lineWidth=12;ctx.strokeRect(18,18,988,348);
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 160px Arial, sans-serif';ctx.fillText(brand,512,165,920);
      ctx.font='bold 42px Arial, sans-serif';ctx.fillText(brand==='Ülker'?'MUTLU BİR AN':'HAYAT PAYLAŞINCA GÜZEL',512,292,920);
    });
    const board=new T.Mesh(new T.PlaneGeometry(17,6.4),api.fogMaterial(new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.5,roughness:1})));
    board.position.set(p.x,p.y+9,p.z);board.rotation.y=rot;api.scene.add(board);
    const legs=[];
    for (const dz of [-5,5]) {const q=new T.Vector3(dz,0,0).applyAxisAngle(new T.Vector3(0,1,0),rot);legs.push({x:p.x+q.x,z:p.z+q.z,position:[0,p.y+4,0],scale:[.3,8,.3]});}
    api.addOrientedInstances(new T.BoxGeometry(1,1,1),api.fogMaterial(new T.MeshStandardMaterial({color:0x414c52})),legs,'featured-ad-poles');
  }
}
