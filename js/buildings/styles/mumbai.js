import { Builder, polygon, edge, panel } from '../geometry.js';

const cream = [0.78, 0.70, 0.55], dark = [0.16, 0.21, 0.20];
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function mumbaiFrontage(api) {
  const T = api.THREE, chunks = new Map();
  const stats = { buildings: 0, chunks: 0, triangles: 0, droppedTriangles: 0, styles: {} };
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 windowLight; varying vec3 vMumbaiLight;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMumbaiLight=windowLight;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMumbaiLight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vMumbaiLight;');
  };
  material.customProgramCacheKey = () => 'mumbai-frontage-warm-v1';
  api.fogMaterial(material);

  function add(f, { s, side, h, col, deco, plaza, rear = false }) {
    const gothic = !deco && (Math.abs(s - 1100) < 300 || Math.floor(s / 22) % 13 === 0);
    const style = rear ? 'modern' : deco ? 'deco' : gothic ? 'gothic' : 'chawl';
    stats.styles[style] = (stats.styles[style] || 0) + 1;
    stats.buildings++;
    const bin = Math.floor(s / 250);
    if (!chunks.has(bin)) chunks.set(bin, { origin: api.track.sample(bin * 250 + 125).setY(0), builders: [new Builder(stats), new Builder(stats)] });
    const chunk = chunks.get(bin), tint = new T.Color(col).toArray();
    const width = rear ? 29 : 13, depth = rear ? 32 : 21.7;
    const floors = deco ? 6 : 3 + Math.floor(hash(s + side) * 3);
    const top = plaza ? h : rear ? h : deco ? h : gothic ? h : 4.7 + floors * 3.2;
    const bspec = { x: f.x, z: f.z, rot: f.r };
    const y0 = f.y;
    for (let level = 0; level < 2; level++) {
      const b = chunk.builders[level]; b.place(bspec, chunk.origin);
      const box = (x,y,z,w,h,d,c=tint,light=[0,0,0]) => b.box(x,y+y0,z,w,h,d,c,light);
      const cylinder = (x,y,z,r,height,color) => {
        const poly=[];
        for(let k=0;k<12;k++)poly.push([x+Math.cos(k*Math.PI/6)*r,z+Math.sin(k*Math.PI/6)*r]);
        for(let k=0;k<12;k++) {
          const a=poly[k],c=poly[(k+1)%12],angle=(k+.5)*Math.PI/6;
          b.quad([a[0],y+y0,a[1]],[c[0],y+y0,c[1]],[c[0],y+height+y0,c[1]],[a[0],y+height+y0,a[1]],[Math.cos(angle),0,Math.sin(angle)],r,height,color);
        }
        b.cap(poly,y+height+y0,color);
      };
      function shell(w, d, bottom, roof, chamfer, color) {
        const poly = polygon(w, d, chamfer);
        for (let i=0;i<poly.length;i++) panel(b,edge(poly[i],poly[(i+1)%poly.length]),0,edge(poly[i],poly[(i+1)%poly.length]).length,bottom+y0,roof+y0,0,color);
        b.cap(poly,roof+y0,color);
      }
      // The street wall remains at +/-6.58; window bays are open recesses, not decals on a solid face.
      shell(width - .9, depth, 0, top, deco ? 1.2 : .55, tint.map(v=>v*.72));
      if (level) {
        box(0,top-.25,0,width,.5,depth,cream);
        for (let y=6;y<top-1;y+=3.2) box(side*(width/2+.08),y,0,.12,1.4,depth-2,dark,[.13,.09,.045]);
        continue;
      }
      const face = side * (width/2+.08);
      const street = (z, projection) => {
        const x = face + side*projection;
        const p = new T.Vector3(f.x+x*Math.cos(f.r)+z*Math.sin(f.r),0,f.z-x*Math.sin(f.r)+z*Math.cos(f.r));
        return api.clearOfTrack(p.x,p.z,.15);
      };
      const projection = [-depth/2,0,depth/2].every(z=>street(z,1.65)) ? 1.45 : .25;
      const frontBox = (z,y,w,h,d,c=tint,offset=0,light=[0,0,0]) => {
        const x=face+side*(offset+d/2), back=x-side*d, low=y+y0-h/2, high=y+y0+h/2, left=z-w/2, right=z+w/2;
        b.quad([x,low,left],[x,low,right],[x,high,right],[x,high,left],[side,0,0],w,h,c,light);
        if(d<=.2)return;
        b.quad([back,high,left],[x,high,left],[x,high,right],[back,high,right],[0,1,0],d,w,c);
        for(const [end,n] of [[left,-1],[right,1]])b.quad([back,low,end],[x,low,end],[x,high,end],[back,high,end],[0,0,n],d,h,c);
      };
      const bay = rear ? 3.6 : 3.5, bays = Math.floor((depth-1)/bay), span = depth/bays;
      for (let floor=0;floor<(plaza?1:Math.ceil((top-1)/3.2));floor++) {
        const bottom = floor===0 ? 0 : 4.5+(floor-1)*3.2;
        const ceiling = Math.min(top,bottom+(floor===0?4.5:3.2));
        if (ceiling-bottom<1) continue;
        const windowBottom = bottom+(floor===0?.55:.65), windowTop=ceiling-.65;
        for (let k=0;k<bays;k++) {
          const z=-depth/2+(k+.5)*span, lit=hash(s+k*17+floor*31)>.38;
          const light=lit?[.35,.235,.105]:[.012,.02,.018];
          frontBox(z,(windowBottom+windowTop)/2,span-.48,windowTop-windowBottom,.09,dark,-.34,light);
          frontBox(z,bottom+(windowBottom-bottom)/2,span,windowBottom-bottom,.2,tint);
          frontBox(z,(windowTop+ceiling)/2,span,ceiling-windowTop,.2,tint);
          for (const dz of [-span/2+.12,span/2-.12]) frontBox(z+dz,(bottom+ceiling)/2,.24,ceiling-bottom,.38,cream);
          frontBox(z,(windowBottom+windowTop)/2,.07,windowTop-windowBottom,.18,cream,-.08);
          frontBox(z,windowBottom+.8,span-.4,.075,.2,cream,-.08);
          // Sills, deep reveals and horizontal Deco eyebrows.
          for(const dz of [-span/2+.26,span/2-.26]) frontBox(z+dz,(windowBottom+windowTop)/2,.08,windowTop-windowBottom,.42,tint,-.18);
          frontBox(z,windowBottom-.06,span-.4,.13,.6,cream,.06);
          if (deco) frontBox(z,windowTop+.16,span+.12,.28,projection>.3?1.5:.45,cream,.18);
          if (gothic && floor>0) {
            const rise=1.05, half=(span-.55)/2, archX=face+side*.68;
            b.triangle([face+side*.24,windowTop-.35+y0,z-half],[face+side*.24,windowTop-.35+y0,z+half],[face+side*.24,windowTop+rise+y0,z],[side,0,0],[[0,0],[1,0],[.5,1]],dark,[.045,.03,.012]);
            for(const sign of [-1,1]) {
              const a=[archX,windowTop-.25+y0,z+sign*half], c=[archX,windowTop+rise+y0,z];
              const dx=c[2]-a[2], dy=c[1]-a[1], len=Math.hypot(dx,dy), ny=dx/len*.18,nz=-dy/len*.18;
              b.quad([a[0],a[1]+ny,a[2]+nz],[c[0],c[1]+ny,c[2]+nz],[c[0],c[1]-ny,c[2]-nz],[a[0],a[1]-ny,a[2]-nz],[side,0,0],len,.36,cream);
              b.quad([archX, a[1]-ny,a[2]-nz],[archX,c[1]-ny,c[2]-nz],[archX-side*.5,c[1]-ny,c[2]-nz],[archX-side*.5,a[1]-ny,a[2]-nz],[0,-Math.abs(dx)/len,sign*Math.abs(dy)/len],len,.5,[.38,.34,.27]);
            }
          }
        }
        if (floor>0 && style==='chawl') {
          frontBox(0,bottom-.08,depth,.2,projection+.4,cream,projection/2);
          for(const y of [bottom+.38,bottom+1.05]) frontBox(0,y,depth,.065,.07,dark,projection);
          for(let z=-depth/2+.4;z<depth/2;z+=1.25) frontBox(z,bottom+.58,.055,1.05,.06,dark,projection);
          if(floor%2===0) {
            frontBox(0,bottom+2,depth-2,.035,.04,dark,projection-.12);
            for(let k=0;k<10;k++) frontBox(-8+k*1.7,bottom+1.5+(k%2)*.16,1.1,.95+(k%3)*.14,.035,[[.63,.19,.12],[.82,.66,.26],[.19,.39,.48],[.54,.27,.43],[.74,.73,.62]][k%5],projection-.15);
          }
          if(floor%2===1) frontBox(7,bottom+1.8,1.1,.65,.65,[.48,.51,.45],.35);
        }
        if (!rear) frontBox(0,ceiling-.1,depth,deco?.4:.22,deco?1.05:.35,deco?[.47,.59,.54]:gothic?[.23,.27,.26]:cream,.08);
        if(deco && floor>0) {
          for(const end of [-1,1]) {
            const centerZ=end*(depth/2-1.7), cx=face-side*.15;
            for(let k=0;k<8;k++) {
              const a=-Math.PI/2+k*Math.PI/8, c=a+Math.PI/8;
              const p=t=>[cx+side*Math.cos(t)*1.2,centerZ+Math.sin(t)*1.2];
              const u=p(a),v=p(c), normal=[side*Math.cos((a+c)/2),0,Math.sin((a+c)/2)];
              b.quad([u[0],bottom+.2+y0,u[1]],[v[0],bottom+.2+y0,v[1]],[v[0],ceiling-.35+y0,v[1]],[u[0],ceiling-.35+y0,u[1]],normal,1,2.5,k%3===0?cream:[.22,.34,.32],k%3===0?[0,0,0]:[.12,.085,.04]);
              b.quad([u[0],bottom+y0,u[1]],[v[0],bottom+y0,v[1]],[v[0],bottom+.2+y0,v[1]],[u[0],bottom+.2+y0,u[1]],normal,1,.2,cream);
              b.quad([u[0],bottom+.9+y0,u[1]],[v[0],bottom+.9+y0,v[1]],[v[0],bottom+1.1+y0,v[1]],[u[0],bottom+1.1+y0,u[1]],normal,1,.2,cream);
            }
          }
        }
      }
      if(plaza) {
        const spring=1.55,radius=1.05,archFace=face+side*.7;
        for(let k=0;k<bays;k++) {
          const z=-depth/2+(k+.5)*span;
          for(const sign of [-1,1])frontBox(z+sign*(radius+.15),spring/2,.32,spring,.85,cream,.25);
          for(let j=0;j<10;j++) {
            const a=j*Math.PI/10,c=(j+1)*Math.PI/10;
            const p=(angle,r,x)=>[x,spring+Math.sin(angle)*r+y0,z+Math.cos(angle)*r];
            b.quad(p(a,radius,archFace),p(c,radius,archFace),p(c,radius+.3,archFace),p(a,radius+.3,archFace),[side,0,0],.4,.3,j%2?cream:[.62,.53,.4]);
            b.quad(p(a,radius,archFace),p(a,radius,archFace-side*.8),p(c,radius,archFace-side*.8),p(c,radius,archFace),[0,-Math.sin((a+c)/2),-Math.cos((a+c)/2)],.8,.4,[.4,.37,.29]);
          }
        }
        frontBox(0,top-.15,depth+.5,.3,1,cream,.2);
        for(const y of [top+.1,top+.65])frontBox(0,y,depth+.35,.12,.45,cream,.1);
        for(let z=-depth/2;z<=depth/2;z+=.75)frontBox(z,top+.38,.13,.48,.28,cream,.12);
      }
      // Chamfered wraparound ledges, parapets and stepped crowns.
      for(const y of [top+.15,top+.55]) {
        const poly=polygon(width+.35,depth+.35,deco?1.5:.6);
        for(let i=0;i<poly.length;i++) {
          const e=edge(poly[i],poly[(i+1)%poly.length]);
          panel(b,e,0,e.length,y+y0,y+.18+y0,0,cream);
        }
      }
      if (deco || rear) {
        shell(width-2,depth-3,top,top+1.6,1.1,[.47,.59,.54]);
        shell(width-4,depth-7,top+1.6,top+3,.8,cream);
        box(side*3,top+4.2,0,3.2,3,5,cream);
        box(side*3,top+5.8,0,3.65,.28,5.5,[.47,.59,.54]);
        box(side*3,top+8,0,.075,4.5,.075,dark);
        box(side*3,top+9,0,.09,.8,1.7,[.64,.32,.15]);
        if(deco) for(let k=0;k<16;k++) {
          const a=k*Math.PI/8,c=(k+1)*Math.PI/8,x=side*4.62,y=top+4.3+y0;
          b.quad([x,y+Math.sin(a)*.65,Math.cos(a)*.65],[x,y+Math.sin(c)*.65,Math.cos(c)*.65],[x,y+Math.sin(c)*.44,Math.cos(c)*.44],[x,y+Math.sin(a)*.44,Math.cos(a)*.44],[side,0,0],.3,.2,cream);
        }
        for(const z of [-depth/2+1,0,depth/2-1]) frontBox(z,top*.55,.5,top*.9,1.15,cream,.25);
      }
      if(gothic && !plaza) {
        const ridge=top+3.2, w=width/2, d=depth/2;
        const roof=[.31,.32,.29];
        for(const sign of [-1,1]) {
          const n=[sign*3.2, w,0], len=Math.hypot(...n);
          b.quad([sign*w,top+y0,-d],[sign*w,top+y0,d],[0,ridge+y0,d],[0,ridge+y0,-d],n.map(v=>v/len),depth,w,roof);
        }
        for(const z of [-d,d]) b.triangle([-w,top+y0,z],[w,top+y0,z],[0,ridge+y0,z],[0,0,Math.sign(z)],[[0,0],[width,0],[w,3.2]],cream,[0,0,0]);
        for(const z of [-d+1,d-1]) {
          cylinder(face-side*.5,top,z,1.2,3.2,cream);
          const peak=[face-side*.5,top+5.7+y0,z];
          for(let k=0;k<8;k++) {
            const a=k*Math.PI/4,c=(k+1)*Math.PI/4;
            const u=[peak[0]+Math.cos(a)*1.5,top+3.2+y0,z+Math.sin(a)*1.5],v=[peak[0]+Math.cos(c)*1.5,top+3.2+y0,z+Math.sin(c)*1.5];
            const normal=new T.Vector3().subVectors(new T.Vector3(...v),new T.Vector3(...u)).cross(new T.Vector3().subVectors(new T.Vector3(...peak),new T.Vector3(...u))).normalize().toArray();
            b.triangle(u,v,peak,normal,[[0,0],[1,0],[.5,1]],dark,[0,0,0]);
          }
        }
      }
      if(!plaza) {
        const tankX=face-side*2;
        cylinder(tankX,top+.4,-5,1.25,2.5,dark);
        cylinder(tankX,top+2.9,-5,1.35,.18,[.38,.4,.34]);
        if(style==='chawl')cylinder(tankX,top+.4,5,1.1,2,dark);
        box(-side*2,top+1.4,0,3.2,2.8,4,tint);
        box(-side*2,top+2.9,0,3.6,.2,4.4,cream);
        box(2,top+.5,4,2.4,.9,1.8,[.48,.51,.45]);
        for(let z=3.4;z<4.8;z+=.3) box(2,top+.6,z,2.45,.06,.06,dark);
        for(const y of [top+.35,top+1.1])frontBox(0,y,depth,.065,.07,dark,-.25);
        for(let z=-depth/2+.3;z<depth/2;z+=1.4)frontBox(z,top+.7,.055,.85,.06,dark,-.25);
        box(side*3,top+3.5,7,.065,7,.065,dark);
        for(const y of [top+5,top+6])box(side*3,y,7,2.7,.055,.055,dark);
      }
    }
  }

  function finish() {
    for(const [bin,chunk] of chunks) {
      const lod=new T.LOD(); lod.name=`mumbai-frontage-${bin}`; lod.position.copy(chunk.origin);
      chunk.builders.forEach((b,i)=>{const mesh=b.finish(material,`mumbai-detail-${bin}-${i}`); if(mesh) {mesh.userData.mumbaiDetail=true;lod.addLevel(mesh,i?420:0);}});
      api.scene.add(lod); stats.chunks++;
    }
    api.scene.userData.mumbaiBuildingStats=stats;
  }
  return { add, finish };
}
