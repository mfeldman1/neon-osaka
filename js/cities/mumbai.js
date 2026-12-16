import { theme as osaka } from './osaka.js';
import musicModule from '../music/mumbai.js';
import { MumbaiGeometry } from './mumbai/geometry.js';
import { makeMumbaiAtlas, brandNames } from './mumbai/atlas.js';
import { mumbaiFrontage } from '../buildings/styles/mumbai.js';

export const theme = {
  ...osaka, id:'mumbai', label:'MUMBAI', kanji:'ムンバイ', subtitle:'QUEEN’S NECKLACE · मुंबई रात की सवारी',
  sky:{hor:[.24,.18,.12],mid:[.055,.075,.105],zen:[.008,.018,.036],cloud:[.16,.16,.17],stars:[.34,.37,.4],moonGlow:[.73,.77,.8]},
  fog:{color:0x333638,density:.00072},
  light:{hemiSky:0xc5c6bb,hemiGround:0x564332,hemiI:.95,moonColor:0xc4d6e2,moonI:.82,exposure:1.07},
  bloom:{strength:.13,radius:.12,threshold:1.55},
  buildings:{...osaka.buildings,style:'mumbai',neon:0,district:undefined,palette:[[.55,.48,.37],[.62,.54,.39],[.4,.47,.43]]},
  lamps:{head:[1,.73,.38],pool:[.95,.64,.31]},barrier:{left:[.55,.48,.31],right:[.55,.48,.31],glow:.015},
  signs:{words:['मुंबई','चहा','दादर','कुलाबा','वडापाव','MARINE DRIVE','COLABA','TAXI','CSMT','मुंबई मेरी जान','समुद्र दर्शन','BEST','चौपाटी','किराणा','महाराष्ट्र','चला मुंबई'],style:'backlit',density:0},
  ads:{region:'mumbai',density:.32,intensity:.55,featuredStart:false},landmarks:'mumbai',music:'mumbai',plate:'mumbai',
  ui:{accent:'#d59c47',secondary:'#b4c6c3',highlight:'#f5d590',deep:'#192b35'},
};
export { musicModule };
export const ads=brandNames.map((brand,i)=>({brand,product:['TATA MOTORS','The Taste of India','Original Gluco','Taste the thunder','Good Day','Digital Life','हर एक फ्रेंड','SWIFT','SCORPIO N','The King of Good Times','मुंबई मेरी जान','रात की रफ़्तार'][i],line:'मुंबई · महाराष्ट्र',url:'',kind:i===0||i===7||i===8?'car':i===3?'bottle':i===9?'beer':'package',bg:['#e9e4d6','#f5e7c7','#e6c367','#173f77','#ab342b','#2852a0','#a62f32'][i%7],accent:0===i?'#24649a':'#d23a32',ink:i===0?'#125a91':'#fff7e0'}));

const kits=new WeakMap();
function kit(api){if(!kits.has(api))kits.set(api,new MumbaiGeometry(api,makeMumbaiAtlas(api)));return kits.get(api);}
const palette=[0xb6a080,0xc7b593,0x8b9d91,0xa3937a,0xc6b59f,0x8d8c7e,0xb2a48b];
const rand=(s)=>{const n=Math.sin(s*127.1+311.7)*43758.5453;return n-Math.floor(n);};
const civic=(s,side)=>(Math.abs(s-1100)<140)||(side===1&&Math.abs(s-2000)<150);

function vehicle(g,s,side,type=0){
  const f=g.frame(s,side*17.2), yellow=0xd6a52f, black=0x242723, red=0xa6382e;
  const body=type===2?red:type===1?0x31624b:black, length=type===2?9.5:type===1?3:4.25, w=type===2?2.5:1.7;
  g.box(f,0,.85,0,w,1.05,length,body);g.box(f,0,type===2?2.4:1.65,0,w*.92,type===2?2.1:1,length*.58,type===2?red:yellow);
  g.box(f,0,type===2?3.5:1.85,length*.3,w*.8,type===2?.55:.55,.07,0x8bafb3);
  for(const x of [-w/2-.02,w/2+.02]){g.box(f,x,type===2?3.25:1.78,0,.07,type===2?.62:.48,length*.52,0x627e83);for(const z of [-length*.33,length*.33])g.sphere(f,x,.48,z,.18,.44,.44,0x171c1c);}
  g.box(f,0,1,length*.51,w*.78,.22,.12,0xe6d6a5,'lit');
  if(type===0)g.sign(f,-side*.87,1.08,0,1.3,.4,28,-side);
  if(type===2){g.box(f,0,2,0,2.58,.12,length,0xe0c697);g.sign(f,-side*1.28,1.7,-1,4.8,.8,27,-side);}
  if(type===1){g.box(f,0,2,0,1.85,.19,2,0xe2b737);g.box(f,0,.4,1.4,.32,.65,.45,black);}
}
function palm(g,f,x,z){
  g.line(f,[x,0,z],[x+1.3,10.6,z+.4],.23,0x69543b);
  for(let j=0;j<7;j++){const a=j/7*Math.PI*2,ex=x+1.3+Math.cos(a)*4,ez=z+.4+Math.sin(a)*4;g.line(f,[x+1.3,10.5,z+.4],[ex,9.3,ez],.2,0x354e33);g.line(f,[ex,9.3,ez],[ex+Math.cos(a),8.4,ez+Math.sin(a)],.12,0x3b5632);}
}

export function buildBuildings(api){
  const g=kit(api), L=api.track.length, frontage=mumbaiFrontage(api);
  // The shared skyline is deliberately replaceable through the exposed scene.
  // Mumbai's distant residential towers have muted, predominantly warm windows.
  const skyline=api.makeCanvasTexture(2048,512,c=>{
    c.clearRect(0,0,2048,512);
    for(let i=0;i<70;i++){const x=i*30,h=35+rand(i+55)*155,w=19+rand(i)*18;c.fillStyle='#263538';c.fillRect(x,512-h,w,h);c.fillStyle='#8b8565';for(let y=520-h;y<510;y+=9)for(let xx=x+3;xx<x+w-2;xx+=5)if(rand(xx+y)>.52)c.fillRect(xx,y,2,2);}
  });skyline.wrapS=api.THREE.RepeatWrapping;skyline.repeat.set(3,1);
  for(const mesh of api.scene.children){
    if(mesh.geometry?.type==='CylinderGeometry'&&mesh.geometry.parameters.radiusTop>=2000){mesh.material.map=skyline;mesh.material.color.set(0x879b9a);mesh.material.needsUpdate=true;}
    // The unmodified circuit dips below the core ground plane near the start.
    // Lower that ground locally, preserving road markings on Marine Drive.
    if(mesh.geometry?.type==='PlaneGeometry'&&mesh.geometry.parameters.width===9000)mesh.position.y=-5;
  }
  for(let s=4,i=0;s<L;s+=22,i++)for(const side of [-1,1]){
    const f=g.frame(s,side*27), deco=s<700, h=deco?21+Math.floor(rand(i)*3)*3.2:17+Math.floor(rand(i+side*3)*6)*3.1;
    // Test the four footprint corners so the frontage can sit only 7.5m off asphalt.
    const corners=[[-6.5,-10.7],[-6.5,10.7],[6.5,-10.7],[6.5,10.7]];
    if(!corners.every(([x,z])=>{const p=g.point(f,x,0,z);return api.clearOfTrack(p.x,p.z,0);}))continue;
    const plaza=civic(s,side), waterfront=deco&&side===1, height=plaza?3.1:waterfront?3.2:h, col=palette[(i+(side+1)*2)%palette.length];
    if(!waterfront)frontage.add(f,{s,side,h:height,col,deco,plaza});
    else { // Open cafe colonnade: continuous active edge with sea visible through it.
      for(const z of [-10,0,10])g.box(f,side*6,1.7,z,.42,3.4,.42,0xb1a387);
      g.box(f,0,3.4,0,13,.26,21.7,0xa69676);
      g.box(f,-side*4,.55,0,1.1,1.1,12,0x82785e);
    }
    if(!plaza)api.addBuilding({x:f.x,z:f.z,w:13,d:21.7,h:height,rot:f.r});
    const face=side*6.58;
    const awningEnds=[-10.75,10.75].map(z=>g.point(f,face+side*1.5,0,z));
    if(awningEnds.every(p=>api.clearOfTrack(p.x,p.z,0)))g.box(f,face+side*.7,3.4,0,1.6,.18,21.5,i%3===0?0x84523b:0x536d61);
    g.sign(f,face+side*.2,waterfront?2.8:3.75,0,20.1,waterfront?.8:1.05,i%3===0?Math.floor(i/3)%12:[12,22,23,24,29,31,15][i%7],side);
    if(!plaza&&height>6){
      if(i%4===0)g.sign(f,face+side*.3,Math.min(h-3,13),-3,7.8,3.8,i%12,side);
      if(!deco&&!civic(s,side)&&i%3===1){g.sign(f,face+side*.5,5.1,6,4.2,1.2,[12,22,23,24,29,31,15][i%7],side);g.sign(f,face+side*.5,8.2,-7,2.8,1.4,Math.floor(i/3)%12,side);}
    }
    // Continuous patterned pavements and black/yellow curbstones, on both sides.
    const walk=g.frame(s,side*17.6);g.box(walk,0,.1,0,7.8,.22,22.15,0x8a8270);
    for(const z of [-8,-4,0,4,8]){g.box(walk,side*3.7,.27,z,.3,.35,1.9,i%2?0xc4a550:0x33382f);g.box(walk,0,.23,z,7.2,.025,.045,0x625f53);}
    if(i%2===0){const lamp=g.frame(s,side*15.2);g.cyl(lamp,0,4.4,0,.095,8.7,0x434b43);g.box(lamp,-side*.65,8.7,0,1.5,.12,.19,0x424940);g.sphere(lamp,-side*1.1,8.6,0,.48,.16,.32,0xffc877,'glow');}
    if(i%3===0)palm(g,walk,side*.2,7);
    if(i%3===1)vehicle(g,s+6,side,i%11===1?2:i%4===1?1:0);
    // Pedestrian silhouettes, chai carts, garlands, bus-stop poles and utility wires.
    if(i%2===0){for(let k=0;k<2;k++){const z=-4+k*2.1;g.cyl(walk,side*1.2,1,z,.18,1.25,k?0x8c7656:0x394c55);g.sphere(walk,side*1.2,1.87,z,.19,.23,.19,0xa78b68);g.box(walk,side*1.2,.35,z,.25,.7,.22,0x313f40);}}
    if(i%5===0){g.box(walk,0,1.05,-5,1.2,1.5,2.4,0x7b432f);g.box(walk,0,2.6,-5,2.2,.18,3,0xa27744);g.sign(walk,-side*1.12,2.25,-5,2.7,.75,29,-side);g.cyl(walk,0,1.95,-5,.23,.35,0xc3b7a0);for(let k=0;k<9;k++)g.sphere(walk,-side*1.15,2.8-Math.sin(k/8*Math.PI)*.55,-6+k*.26,.12,.13,.12,0xe79728);}
    if(!deco&&i%3===0){g.cyl(walk,-side*2.1,5.4,-8,.1,10.8,0x48483c);for(let k=0;k<3;k++)g.line(walk,[-side*2.1,10.4-k*.22,-8],[-side*2.1,10-k*.22,14],.018,0x282d29);}
    // Rear blocks read as Mumbai density beyond the front row rather than empty lots.
    if(i%2===0&&!plaza&&!(deco&&side===1)){
      const rear=g.frame(s,side*57);
      const tower=i%10===0&&[[-14.5,-16],[-14.5,16],[14.5,-16],[14.5,16]].every(([x,z])=>{const p=g.point(rear,x,0,z);return api.clearOfTrack(p.x,p.z,0);});
      if(tower){frontage.add(rear,{s,side,h:h+19,col:0x8b9d91,deco:false,plaza:false,rear:true});api.addBuilding({x:rear.x,z:rear.z,w:29,d:32,h:h+19,rot:rear.r});}
      else{g.box(rear,0,(h+9)/2,0,29,h+9,32,0x777f75);for(let y=8;y<h+5;y+=5)g.box(rear,side*14.6,y,0,.1,.9,25,0xa4aa91,'lit');}
    }
  }
  frontage.finish();
  g.flush();
}

function landmark(g,api,name,f,y){api.registerLandmark(name,g.point(f,0,y,0));}
function dome(g,f,x,y,z,r,red=true){g.cyl(f,x,y-1,z,r*.93,2.6,0xd7c5a5);g.sphere(f,x,y+1.7,z,r,r*.9,r,red?0x923e2e:0x777d62);g.cyl(f,x,y+r*.95+2,z,.13,3.2,0xc9ad69);g.sphere(f,x,y+r*.95+3.6,z,.4,.4,.4,0xe4c87f);}
function civicWindows(g,f,side,length,levels){for(let z=-length/2+4;z<length/2;z+=5)for(let y=5.2;y<levels*4+3;y+=4){g.box(f,side*8.9,y,z,.16,2.2,2.1,0x9a895a,'lit');g.arch(f,side*9.05,y-1.1,z,2.2,2.9,.45,0xd7c4a0);}}
export function buildLandmarks(api){
  const g=kit(api);
  // Marine Drive: near-road cafe/promenade frontage, necklace lamps, seawall, tetrapods.
  for(let s=30;s<690;s+=12){const f=g.frame(s,42);g.box(f,0,-.8,0,17,.5,13,0x6d715f);g.box(f,-8,.25,0,1.2,1.4,13,0xa69e87);g.box(f,-77,-.9,0,150,.22,13,0x244951,'glow');
    if(s%24<13){g.cyl(f,7,4,0,.08,7.5,0x5b655b);g.sphere(f,7,8,0,.5,.24,.5,0xffd282,'glow');}
    const rocks=g.frame(s,56);for(let k=0;k<2;k++){g.line(rocks,[-1,-.1,k*3],[1.6,1.6,k*3+1],.7,0x70776c);g.line(rocks,[-1,1.1,k*3+2],[2,-.4,k*3-1],.65,0x777b6e);}
  }
  const marine=g.frame(280,-28);g.sign(marine,-6.7,8,0,18,2.6,26,-1);landmark(g,api,'Marine Drive · Queen’s Necklace',marine,9);
  // Gateway and Taj stand on opposite sides of the Colaba approach.
  const gate=g.frame(1100,40), sandstone=0xc5a875;gate.r+=.55;
  for(const z of [-14,14]){g.box(gate,0,11.8,z,10,23.6,7,sandstone);g.box(gate,0,24,z,11.5,1.5,8.5,0xd9bd88);dome(g,gate,0,25,z,3,false);for(const zz of [-2,2])g.cyl(gate,3.8,26,z+zz,.24,4,0xc6a873);}
  g.arch(gate,0,0,0,18,22,9,sandstone);g.box(gate,0,23,0,10,3,22,sandstone);g.box(gate,0,25,0,11,1,24,0xd8bd8b);g.sign(gate,5.08,23,0,18,1.8,17,1);g.box(gate,0,.2,0,28,.4,46,0xaa9c7d);landmark(g,api,'Gateway of India',gate,18);
  const taj=g.frame(1100,-62);taj.r-=.35;g.box(taj,0,17,0,16,34,132,0xa56f4d);g.box(taj,-8.2,17,0,.5,34,132,0xd4b58e);civicWindows(g,taj,-1,132,7);
  for(const z of [-66.15,66.15])for(let y=6;y<33;y+=4)for(const x of [-5,0,5]){g.box(taj,x,y,z,2.1,2.1,.14,0xbca578,'lit');g.box(taj,x,y-1.2,z,3,.25,.3,0xe1c7a0);}
  for(let y=4;y<36;y+=4)g.box(taj,-8.5,y,0,.7,.35,133,0xe0c7a2);
  g.box(taj,0,35,0,18,2,133,0xd5c49f);dome(g,taj,0,39,0,9);for(const z of [-58,58]){g.box(taj,0,35,z,17,5,16,0xcab593);dome(g,taj,0,39,z,5.5);}g.sign(taj,-8.7,6.5,0,28,2.6,18,-1);landmark(g,api,'Taj Mahal Palace',taj,43);
  // Chhatrapati Shivaji Maharaj Terminus: Gothic arcade, limestone banding, dome.
  const cst=g.frame(2000,51);cst.r+=.22;g.box(cst,0,15,0,17,30,144,0x8b7758);g.box(cst,0,29,0,19,2,146,0xc6b58e);
  civicWindows(g,cst,1,144,6);
  for(let z=-70;z<72;z+=9){g.arch(cst,9,0,z,6,6.8,1.4,0xcebc94);g.box(cst,8.8,18,z,.9,28,.7,0xc2af86);g.shape('cone',cst,8.8,34,z,1.2,6,1.2,0xa8a284);}
  g.box(cst,0,25,0,22,23,22,0xb69e76);g.cyl(cst,0,40,0,10,11,0xb8a781);dome(g,cst,0,47,0,10,false);
  for(const z of [-62,62]){g.box(cst,0,32,z,18,12,15,0xb09b76);g.shape('cone',cst,0,44,z,10,17,10,0x6d7765);}
  g.sign(cst,9,8.6,0,34,2.5,19,1);
  // Clock face oriented to the road.
  g.sphere(cst,11.15,32,0,.12,2.6,2.6,0xe4d7b3,'lit');g.line(cst,[11.35,32,0],[11.35,34,0],.08,0x353c35);g.line(cst,[11.35,32,0],[11.35,31,-1.6],.09,0x353c35);landmark(g,api,'Chhatrapati Shivaji Maharaj Terminus',cst,39);
  // Sea Link pylons straddle the existing road; all legs/cables remain off asphalt.
  for(const s of [2770,2980]){
    const f=g.frame(s);for(const side of [-1,1]){
      g.line(f,[-side*20,0,0],[-side*15,67,0],1.1,0xc0c2b7);g.box(f,-side*15,66,0,2.5,4,4,0xd5d3bd);
      for(let j=1;j<=9;j++){for(const dir of [-1,1]){const end=g.frame(s+dir*j*9.2,side*16.5);const p=g.point(f,-side*15,63-j*1.8,0);g.line({x:0,y:0,z:0,r:0,section:f.section},[p.x,p.y,p.z],[end.x,end.y+1.8,end.z],.065,0xc6bda1);}}
    }g.box(f,0,62,0,30,1.2,3,0xb2b9af);landmark(g,api,s===2770?'Bandra–Worli Sea Link · South pylon':'Bandra–Worli Sea Link · North pylon',f,45);
  }
  const link=g.frame(2720,-25);g.sign(link,-6.8,8,0,21,2.5,20,-1);
  // Dadar market canopy and a floral street gateway anchored in ordinary chawls.
  const market=g.frame(3570,-27);g.sign(market,-6.7,9,0,20,3,13,-1);g.sign(market,-6.7,13,0,13,3.2,10,-1);landmark(g,api,'Dadar flower market · Colaba chawls',market,10);
  for(let s=3470;s<3670;s+=18){for(const side of [-1,1]){const f=g.frame(s,side*18.5);g.box(f,0,.9,0,1.5,1.3,6,0x645943);g.box(f,0,2.8,0,2.8,.16,7.4,0x987444);for(let k=0;k<8;k++){g.sphere(f,0,1.7,-2.5+k*.7,.42,.3,.4,k%3?0xe59a31:0xe8c76b);g.sphere(f,side*1.35,2.7-Math.sin(k/7*Math.PI)*.5,-2.5+k*.7,.14,.17,.14,0xe6a22e);}}}
  // District nameplates are mounted on the street wall, never floating billboards.
  for(const [s,cell]of [[80,16],[990,14],[1880,19],[2690,20],[3440,21]]){const f=g.frame(s,-27);g.sign(f,-6.8,7,0,19,2.1,cell,-1);}
  g.flush();
}

export function buildExtras(api){
  // A local taxi cruises the service lane. Geometry stays one compact object;
  // the racing AI/physics remain owned by the game core.
  const T=api.THREE, group=new T.Group(), mat=c=>api.fogMaterial(new T.MeshStandardMaterial({color:c,roughness:.72}));
  const body=new T.Mesh(new T.BoxGeometry(1.7,1,4.2),mat(0x252b28));body.position.y=.9;group.add(body);
  const roof=new T.Mesh(new T.BoxGeometry(1.55,.8,2.4),mat(0xc8a334));roof.position.y=1.7;group.add(roof);
  const glass=new T.Mesh(new T.BoxGeometry(1.58,.45,2.1),mat(0x698689));glass.position.y=1.7;group.add(glass);
  for(const x of [-.85,.85])for(const z of [-1.35,1.35]){const wheel=new T.Mesh(new T.CylinderGeometry(.36,.36,.2,8),mat(0x202522));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.5,z);group.add(wheel);}
  api.scene.add(group);let s=3350,ticks=0;
  return{get ticks(){return ticks;},update(dt){ticks++;s=(s+dt*5)%api.track.length;group.position.copy(api.track.sample(s,-17.1));group.rotation.y=api.track.headingAt(s);}};
}
