import { buildFoodSigns } from './food.js';
import { JP_FONT } from '../util.js';

function text(c,words,x,y,w,size,color='#182c4b') {
  c.fillStyle=color;c.font=`900 ${size}px ${JP_FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(words,x,y,w);
}

function runner(c,x,y,w,h) {
  c.save();c.translate(x,y);c.scale(w/200,h/500);
  const sky=c.createLinearGradient(0,0,0,500);sky.addColorStop(0,'#103fa7');sky.addColorStop(1,'#49b8ee');c.fillStyle=sky;c.fillRect(0,0,200,500);
  c.fillStyle='#e32a24';c.beginPath();c.arc(100,220,87,0,Math.PI*2);c.fill();
  c.strokeStyle='#b5efff';c.lineWidth=1.6;
  for(let i=0;i<9;i++){c.beginPath();c.moveTo(100,205);c.lineTo(-160+i*65,500);c.stroke();}
  c.fillStyle='#fbfaf2';c.fillRect(0,0,200,63);text(c,'グリコ',100,32,180,43,'#db3028');
  c.lineJoin=c.lineCap='round';
  const limb=(points,width,color)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();};
  const arms=[[100,194],[68,175],[35,119],[17,87]],other=[[100,194],[133,171],[165,119],[186,91]];
  for(const points of [arms,other,[[100,283],[79,352],[64,438]],[[100,283],[137,336],[115,382]]]){limb(points,24,'#202b31');limb(points,17,'#f8f6e9');}
  c.fillStyle='#faf9ee';c.strokeStyle='#293238';c.lineWidth=3;c.beginPath();c.moveTo(78,186);c.lineTo(122,186);c.lineTo(130,291);c.lineTo(74,291);c.closePath();c.fill();c.stroke();
  c.fillStyle='#f2dfbd';c.beginPath();c.ellipse(100,159,19,27,0,0,Math.PI*2);c.fill();c.stroke();
  c.strokeStyle='#252c2d';c.lineWidth=6;c.beginPath();c.arc(99,153,18,Math.PI,Math.PI*2);c.stroke();
  text(c,'•  •',100,157,26,13,'#252c2d');text(c,'⌣',100,174,20,15,'#252c2d');
  ['グ','リ','コ'].forEach((ch,i)=>text(c,ch,102,214+i*24,28,26,'#da3029'));
  limb([[59,437],[73,440]],15,'#27343a');limb([[110,382],[123,386]],14,'#27343a');
  c.restore();
}

function wall(c) {
  c.fillStyle='#d9d9cd';c.fillRect(0,0,512,512);
  runner(c,0,0,195,448);
  const panel=(x,y,w,h,bg,words,size,color)=>{c.fillStyle='#454b50';c.fillRect(x,y,w,h);c.fillStyle=bg;c.fillRect(x+3,y+3,w-6,h-6);text(c,words,x+w/2,y+h/2,w-12,size,color);};
  panel(195,0,157,137,'#f8f7ee','日商エステム',31,'#263d8b');
  c.fillStyle='#4061aa';c.fillRect(244,16,58,56);c.strokeStyle='#b6cbd2';c.lineWidth=5;c.strokeRect(255,24,36,39);c.fillStyle='#5c9f7e';c.fillRect(257,46,32,15);
  panel(195,137,157,153,'#fff7d5','',20);
  text(c,'かぜに',236,161,73,23,'#2444a0');text(c,'改源',243,202,88,40,'#d83e26');
  c.fillStyle='#559c3b';c.beginPath();c.arc(308,198,23,0,Math.PI*2);c.fill();c.fillStyle='#f4dfb4';c.beginPath();c.arc(305,206,15,0,Math.PI*2);c.fill();
  c.fillStyle='#59a84c';c.beginPath();c.ellipse(307,242,20,25,-0.3,0,Math.PI*2);c.fill();text(c,'☺',306,207,26,22,'#2c3e28');
  const rainbow=c.createLinearGradient(195,290,352,390);rainbow.addColorStop(0,'#a735a4');rainbow.addColorStop(0.5,'#ed4964');rainbow.addColorStop(1,'#e8c543');panel(195,290,157,121,rainbow,'CHINTAI',44,'#fffdf0');
  panel(195,411,157,101,'#f2ece0','かに道楽',34,'#b62a24');
  panel(352,0,60,512,'#ed9838','',24);
  [...'オリエントホーム'].forEach((ch,i)=>text(c,ch,382,43+i*56,48,37,'#252221'));
  panel(412,0,100,213,'#f3d72f','',30);[...'プロミス'].forEach((ch,i)=>text(c,ch,462,35+i*48,85,36,'#164693'));
  panel(412,213,100,91,'#355ca3','SAMTY',28,'#fffefa');
  panel(412,304,100,105,'#ffe9a6','花ラング',27,'#9f422c');
  c.fillStyle='#dc9650';c.beginPath();c.ellipse(438,369,13,21,-0.6,0,Math.PI*2);c.ellipse(482,370,13,21,0.6,0,Math.PI*2);c.fill();
  panel(412,409,100,103,'#f4ede0','大阪王将',27,'#c23428');
  for(let i=0;i<8;i++) {
    const x=i*64,glow=c.createLinearGradient(x,461,x,512);glow.addColorStop(0,'#f5c77f');glow.addColorStop(1,'#c27b39');
    c.fillStyle=glow;c.fillRect(x+1,464,62,48);c.fillStyle=i%3===0?'#a83e2a':'#efe2bd';c.fillRect(x+1,448,62,17);
    text(c,['食堂','酒店','喫茶','寿司'][i%4],x+32,457,54,17,i%3===0?'#fff4d8':'#382b24');
    c.strokeStyle='#5b4632';c.lineWidth=2;c.strokeRect(x+2,466,60,44);c.beginPath();c.moveTo(x+32,467);c.lineTo(x+32,512);c.stroke();
  }
}

export function paintCanalAtlas(texture) {
  const canvas=texture.image,c=canvas.getContext('2d');
  const paint=()=>{
  for(const index of [0,4,5,6,7,8,10]){c.save();c.translate(index%4*512,Math.floor(index/4)*512);wall(c);c.restore();}
  const label=(index,bg,words,color)=>{c.save();c.translate(index%4*512,Math.floor(index/4)*512);c.fillStyle=bg;c.fillRect(0,0,512,512);text(c,words,256,256,480,100,color);c.restore();};
  label(14,'#ed9239','オリエントホーム','#242429');label(15,'#f1e9d9','大阪王将','#ba3026');
  texture.needsUpdate=true;
  };
  paint();
  document.fonts.load('44px "Dela Gothic One"','日商エステムかぜに改源グリコプロミスオリエントホーム花ラング大阪王将かに道楽').then(paint).catch(()=>{});
  return texture;
}

export function buildCanalExtras(city) {
  buildFoodSigns(city);
}
