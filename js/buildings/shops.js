import * as THREE from 'three';
import { panel } from './geometry.js';
import { JP_FONT } from '../util.js';

const WORDS=['浪花食堂','珈琲と本','大衆酒場','らーめん','丸福寿司','花屋つばき'];

export function shopMaterials(city) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  const paint=()=>{
    for(let i=0;i<6;i++) {
      const x=i%4*256,y=Math.floor(i/4)*256;c.save();c.translate(x,y);
      const glow=c.createRadialGradient(128,84,4,128,128,200);glow.addColorStop(0,'#fff3bc');glow.addColorStop(0.65,'#d39c54');glow.addColorStop(1,'#654530');c.fillStyle=glow;c.fillRect(0,0,256,256);
      c.fillStyle=['#563a2c','#463c30','#80422c'][i%3];c.fillRect(20,92,216,12);c.fillRect(20,173,216,11);
      for(let shelf=0;shelf<2;shelf++)for(let j=0;j<12;j++) {
        c.fillStyle=['#86996a','#c98949','#f6e4b0','#974c35','#e0b974'][(i+j)%5];c.fillRect(25+j*17,64+shelf*82,10,28);c.fillStyle='#fff1cb';c.fillRect(27+j*17,75+shelf*82,6,8);
      }
      c.fillStyle='#513324';c.beginPath();c.moveTo(0,217);c.lineTo(256,217);c.lineTo(256,256);c.lineTo(0,256);c.fill();
      c.strokeStyle='#8c6440';c.lineWidth=3;for(let j=0;j<9;j++){c.beginPath();c.moveTo(128,185);c.lineTo(j*40-32,256);c.stroke();}
      c.fillStyle='#ffecad';for(let j=0;j<3;j++){c.fillRect(49+j*64,13,30,7);c.fillRect(57+j*64,20,14,9);}
      c.fillStyle='#382c23';c.fillRect(49,36,158,26);c.fillStyle='#ffedc4';c.font=`20px ${JP_FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(WORDS[i],128,49,150);
      c.fillStyle='#a56338';c.fillRect(25,193,206,13);c.fillStyle='#4a3427';for(let j=0;j<4;j++){c.fillRect(42+j*48,215,25,7);c.fillRect(45+j*48,222,4,25);c.fillRect(59+j*48,222,4,25);}
      c.restore();
    }
    c.save();c.translate(512,256);c.fillStyle='#ecece2';c.fillRect(0,0,256,256);c.fillStyle='#ba382c';c.fillRect(8,8,240,39);c.fillStyle='#fff7df';c.font=`22px ${JP_FONT}`;c.textAlign='center';c.fillText('なにわ飲料',128,35);
    c.fillStyle='#bad6db';c.fillRect(18,57,170,140);for(let row=0;row<3;row++)for(let j=0;j<5;j++){c.fillStyle=['#dc4f39','#ffec9a','#4b96bb','#79a16a'][(row+j)%4];c.fillRect(27+j*31,64+row*43,20,30);c.fillStyle='#fff';c.fillRect(30+j*31,74+row*43,14,5);}
    c.fillStyle='#333f42';c.fillRect(201,69,33,21);c.fillRect(205,110,24,30);c.fillRect(26,211,157,25);c.fillStyle='#3685ac';c.fillRect(13,190,228,9);c.restore();
    c.save();c.translate(768,256);c.fillStyle='#372e24';c.fillRect(0,0,256,256);c.fillStyle='#122a29';c.fillRect(11,11,234,234);c.fillStyle='#faf1cf';c.font=`27px ${JP_FONT}`;c.textAlign='center';c.fillText('お品書き',128,49);
    c.font=`20px ${JP_FONT}`;for(const [j,word]of ['らーめん 700円','焼き鳥 500円','定食 850円','珈琲 450円'].entries())c.fillText(word,128,94+j*39,218);c.restore();
  };
  paint();const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  document.fonts.load('26px "Dela Gothic One"',WORDS.join('')+'なにわ飲料お品書き焼鳥定食珈琲円').then(()=>{paint();map.needsUpdate=true;}).catch(()=>{});
  return [city.fogMaterial(new THREE.MeshBasicMaterial({map,color:new THREE.Color(1.55,1.25,0.9),vertexColors:true,side:THREE.DoubleSide})),city.fogMaterial(new THREE.MeshStandardMaterial({color:0x8ab5c4,roughness:0.12,metalness:0.35,envMapIntensity:1.4,transparent:true,opacity:0.16,depthWrite:false,side:THREE.DoubleSide}))];
}

function uv(i){const x=i%4/4,y=Math.floor(i/4)/2;return[x+0.002,1-y-0.5+0.002,x+0.25-0.002,1-y-0.002];}

export function shopfront(builders,e,left,right,sill,head,variant,clear) {
  const atlas=builders[7],metal=builders[2],width=right-left,back=1.7;
  atlas.tile(e.point(left,sill,back),e.point(right,sill,back),e.point(right,head,back),e.point(left,head,back),[e.n[0],0,e.n[1]],uv(variant%6));
  if(variant%10<7)panel(builders[8],e,left,right,sill,head,0.13,[0.8,0.9,0.94]);
  else for(let j=0;j<4;j++)panel(builders[0],e,left+j*width/4+0.025,left+(j+1)*width/4-0.025,head-0.85,head-0.1,0.08,variant%2?[0.2,0.29,0.37]:[0.46,0.2,0.14]);
  panel(metal,e,left,left+0.075,sill,head,0.08,[0.66,0.67,0.61]);panel(metal,e,right-0.075,right,sill,head,0.08,[0.66,0.67,0.61]);
  panel(metal,e,left+width*0.53,left+width*0.53+0.055,sill,head,0.1,[0.54,0.58,0.56]);
  const floor=sill-0.28;
  if(width>2 && variant%3===0 && clear(e.point(left+0.45,floor+0.8,0.08),0.48)) {
    const a=left+0.18,b=a+0.62;atlas.tile(e.point(a,floor+0.15,0.04),e.point(b,floor+0.15,0.04),e.point(b,floor+1.45,0.04),e.point(a,floor+1.45,0.04),[e.n[0],0,e.n[1]],uv(7));
    for(const u of[a,b])metal.box(...e.point(u,floor+0.7,0.12),0.04,1.4,0.04,[0.3,0.26,0.2]);
  }
  if(width>2.25 && variant%7===1 && clear(e.point(right-0.5,floor+0.95,0.45),0.62)) {
    const x=right-0.95,z=right-0.08,alongX=Math.abs(e.n[0])<0.5,p=e.point((x+z)/2,floor+0.95,0.48);
    metal.box(...p,alongX?0.92:0.75,1.9,alongX?0.75:0.92,[0.85,0.85,0.78]);
    atlas.tile(e.point(x,floor+0.05,0.09),e.point(z,floor+0.05,0.09),e.point(z,floor+1.85,0.09),e.point(x,floor+1.85,0.09),[e.n[0],0,e.n[1]],uv(6));
  }
}
