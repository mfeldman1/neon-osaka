import { theme as osaka } from './osaka.js';
import musicModule from '../music/hongkong.js';
import { buildHongKongDetail } from '../buildings/styles/hongkong.js';
export { musicModule };

export const theme = {
  ...osaka, id:'hongkong', label:'HONG KONG', kanji:'香港',
  subtitle:'HARBOUR RADIO · 九龍深夜快線', music:'hongkong', landmarks:'hongkong',
  sky:{hor:[.19,.22,.24],mid:[.035,.065,.105],zen:[.008,.018,.035],cloud:[.22,.25,.28],stars:[.32,.36,.4],moonGlow:[.7,.78,.85]},
  fog:{color:0x35444e,density:.00065},
  light:{hemiSky:0xb4c7d2,hemiGround:0x655950,hemiI:.85,moonColor:0xd9e2ea,moonI:.95,exposure:1.06},
  bloom:{strength:.16,radius:.12,threshold:1.45},
  buildings:{palette:[[.5,.48,.42],[.43,.51,.49],[.56,.46,.4]],neon:.06,style:'hongkong'},
  lamps:{head:[1,.84,.62],pool:[.82,.7,.52]},
  signs:{words:['旺角','彌敦道','香港','茶餐廳','中環','北角','九龍','藥房','港鐵','灣仔','佐敦','深水埗','天星碼頭','銅鑼灣','鰂魚涌','押'],style:'backlit',density:.01},
  ads:{region:'hongkong',density:.3,intensity:.75,featuredStart:false},
  barrier:{left:[.65,.61,.48],right:[.64,.68,.67],glow:.035},
  ui:{accent:'#cd4a3b',secondary:'#bdc9c7',highlight:'#f4db96',deep:'#152a31'},
};
export const ads = [
  {brand:'國泰航空',product:'CATHAY PACIFIC',line:'志在飛躍 · Move beyond',url:'cathaypacific.com',kind:'car',bg:'#075553',accent:'#d9ece4',ink:'#ffffff'},
  {brand:'滙豐 HSBC',product:'香港 · HONG KONG',line:'Together we thrive',url:'hsbc.com.hk',kind:'package',bg:'#f2eee7',accent:'#d82a2c',ink:'#232728'},
  {brand:'維他奶 VITASOY',product:'經典原味豆奶',line:'維他奶 · 點止汽水咁簡單',url:'vitasoy.com',kind:'bottle',bg:'#f6d232',accent:'#c02a28',ink:'#aa2025'},
  {brand:'屈臣氏 Watsons',product:'LOOK GOOD · FEEL GREAT',line:'您的個人護理專家',url:'watsons.com.hk',kind:'bottle',bg:'#007b7b',accent:'#f6f0dd',ink:'#ffffff'},
  {brand:'萬寧 mannings',product:'健 · 康 · 美',line:'守護香港每一天',url:'mannings.com.hk',kind:'package',bg:'#ec8b24',accent:'#ffffff',ink:'#ffffff'},
  {brand:'周大福',product:'CHOW TAI FOOK',line:'傳承 · 真誠永恆',url:'chowtaifook.com',kind:'package',bg:'#991f28',accent:'#d3ad63',ink:'#f5e0a5'},
  {brand:'八達通 Octopus',product:'一嘟就得',line:'日日好輕鬆',url:'octopus.com.hk',kind:'package',bg:'#e8ddd1',accent:'#eb7d22',ink:'#237d74'},
  {brand:'虎標萬金油',product:'TIGER BALM',line:'家傳戶曉 · 香港',url:'tigerbalm.com',kind:'package',bg:'#f5e4bf',accent:'#c42d28',ink:'#973224'},
  {brand:'李錦記',product:'LEE KUM KEE',line:'百年滋味 · 香港情懷',url:'lkk.com',kind:'bottle',bg:'#ae2026',accent:'#efd690',ink:'#fff2d1'},
  {brand:'港鐵 MTR',product:'連繫生活每一程',line:'Next stop · Hong Kong',url:'mtr.com.hk',kind:'package',bg:'#a12d32',accent:'#e7dccc',ink:'#ffffff'},
  {brand:'7-ELEVEN',product:'梗有一間喺左近',line:'OPEN 24 HOURS · 七仔',url:'7-eleven.com.hk',kind:'bottle',bg:'#f4eddf',accent:'#168b60',ink:'#c64b2c'},
  {brand:'青島啤酒',product:'TSINGTAO',line:'醇厚滋味 · 百年經典',url:'tsingtao.com.cn',kind:'bottle',bg:'#145f44',accent:'#d0ab58',ink:'#f9efd4'},
];

// All furniture is collected into material batches. The built-in generic city
// generator is replaced completely; this module never edits shared scene nodes.
const states=new WeakMap();
function state(api) {
  if(states.has(api)) return states.get(api);
  const T=api.THREE, batches=new Map(), quads=[], mats={};
  const mat=(id,color,glow=0)=>mats[id]||(mats[id]=api.fogMaterial(new T.MeshStandardMaterial({
    color,roughness:.83,metalness:id==='metal'?.45:.06,emissive:color,emissiveIntensity:glow})));
  const box=(id,p,w,h,d,rot=0,color=0x777777,glow=0)=>{
    const key=id+'-'+color.toString(16);
    if(!batches.has(key)) batches.set(key,{mat:mat(key,color,glow),entries:[]});
    batches.get(key).entries.push({x:p.x,z:p.z,position:[0,p.y,0],rot,scale:[w,h,d]});
  };
  const pt=(s,d,y=0)=>{const p=api.track.sample(s,d);p.y+=y;return p;};
  const at=(id,s,d,y,w,h,depth,color,glow=0)=>box(id,pt(s,d,y),depth,h,w,api.track.headingAt(s),color,glow);
  const line=(id,a,b,width,color)=>{
    // Arbitrarily oriented beams are merged separately, at flush time.
    if(!batches.has(id)) batches.set(id,{mat:mat(id,color),entries:[],beams:[]});
    const bch=batches.get(id); if(!bch.beams)bch.beams=[];
    bch.beams.push({a,b,width});
  };
  const atlas=api.makeCanvasTexture(2048,4096,ctx=>{
    const labels=[
      ['彌敦道','NATHAN ROAD','#e9ddbe','#274338'],['旺角','MONG KOK','#b33127','#f9e6b8'],
      ['押','PAWN','#9a2927','#efcb7c'],['百草堂','HERBAL MEDICINE','#e9dfbd','#183e30'],
      ['麻雀館','MAHJONG CLUB','#164b44','#f2dda5'],['茶餐廳','HONG KONG CAFE','#e4c692','#9a2825'],
      ['天星碼頭','STAR FERRY','#204b42','#eee4c9'],['維多利亞港','VICTORIA HARBOUR','#294858','#efe5d0'],
      ['鰂魚涌','QUARRY BAY','#f0e8cd','#2b463b'],['益昌大廈','YICK CHEONG BUILDING','#316a67','#e8dabd'],
      ['青馬大橋','TSING MA BRIDGE','#2d594e','#f3edda'],['港鐵','MTR  旺角站','#a32d32','#ffffff'],
      ['的士 TAXI','5 SEATS · 五座位','#eee8d8','#c12f27'],['天星小輪','STAR FERRY','#205e4c','#eee8d8'],
      ['大排檔','DAI PAI DONG','#36674c','#f6e7b9'],['叮叮','HONG KONG TRAMWAYS','#194d46','#f1deaa'],
      ...ads.map(a=>[a.brand,a.product,a.bg,a.ink]),
      ['出口 EXIT','A1  彌敦道','#0b5741','#fff9e7'],['九龍冰室','KOWLOON CAFE','#e2d4aa','#204d47'],
      ['上海理髮','SHANGHAI BARBER','#8d3029','#fff0d7'],['海味參茸','DRIED SEAFOOD','#663627','#edd09a'],
    ];
    labels.forEach(([cn,en,bg,ink],i)=>{
      const x=(i%8)*256,y=Math.floor(i/8)*512;
      ctx.fillStyle=bg;ctx.fillRect(x,y,256,512);
      ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(x+7,y+8,242,496);
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
      const chars=[...cn];
      if(chars.length<=5) {
        ctx.font=`900 ${chars.length===1?160:chars.length<=3?84:67}px "PingFang TC","Noto Sans CJK TC",sans-serif`;
        chars.forEach((c,j)=>ctx.fillText(c,x+128,y+65+j*295/Math.max(1,chars.length-1),226));
      } else {
        ctx.font='bold 42px "PingFang TC","Noto Sans CJK TC",sans-serif';
        const half=Math.ceil(chars.length/2);
        ctx.fillText(chars.slice(0,half).join(''),x+128,y+145,231);ctx.fillText(chars.slice(half).join(''),x+128,y+235,231);
      }
      ctx.fillStyle=ink;ctx.fillRect(x+20,y+403,216,3);
      ctx.font='bold 23px Arial,sans-serif';
      const words=en.split(' ');let rows=[''];for(const word of words){let k=rows.length-1;if((rows[k]+word).length>16)rows.push(word+' ');else rows[k]+=word+' ';}
      rows.slice(0,3).forEach((r,j)=>ctx.fillText(r.trim(),x+128,y+436+j*25,230));
    });
    // Separate horizontal artwork: using a vertical lightbox on a shop fascia
    // crushes Chinese strokes. Both aspect ratios share this one atlas/material.
    labels.forEach(([cn,en,bg,ink],i)=>{
      ctx.save();ctx.translate((i%8)*256,2048+Math.floor(i/8)*512);ctx.scale(.25,2);
      ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256);ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.strokeRect(8,8,1008,240);
      ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='900 110px "PingFang TC","Noto Sans CJK TC",sans-serif';ctx.fillText(cn,512,102,948);
      ctx.font='bold 37px Arial,sans-serif';ctx.fillText(en,512,201,940);ctx.restore();
    });
  });
  function sign(index,p,right,w,h) {
    // Explicit front-facing quads; opposite faces get their own reversed basis,
    // so text is never viewed through a mirrored DoubleSide texture.
    const up=new T.Vector3(0,h/2,0),r=right.clone().multiplyScalar(w/2);
    const points=[p.clone().sub(r).sub(up),p.clone().add(r).sub(up),p.clone().add(r).add(up),p.clone().sub(r).add(up)];
    quads.push({points,index:index+(w/h>1.25?32:0)});
  }
  function board(index,s,d,y,w,h,forward=true,side=1) {
    const p=pt(s,d,y),i=Math.floor((((s%api.track.length)+api.track.length)%api.track.length)/api.track.seg);
    const right=forward?api.track.right[i].clone():api.track.tan[i].clone().multiplyScalar(-side);
    right.y=0;right.normalize();sign(index,p,right,w,h);
  }
  function facade(kind) {
    const tex=api.makeCanvasTexture(512,1024,ctx=>{
      ctx.fillStyle=['#c6bda0','#95aaa0','#bda69b','#718d92'][kind];ctx.fillRect(0,0,512,1024);
      for(let r=0;r<14;r++)for(let c=0;c<5;c++) {
        const x=10+c*102,y=14+r*72;
        ctx.fillStyle='rgba(38,42,37,.16)';ctx.fillRect(x+3,y+40,88,30);
        ctx.fillStyle='#5d655d';ctx.fillRect(x,y,84,52);
        ctx.fillStyle=(r*7+c*13+kind)%5<2?'#c1a467':'#263d42';ctx.fillRect(x+4,y+4,76,44);
        ctx.fillStyle='#84918a';ctx.fillRect(x+39,y+4,3,44);ctx.fillRect(x+4,y+24,76,3);
        if((r+c)%3===0){ctx.fillStyle='#b6b7a6';ctx.fillRect(x+50,y+42,36,16);ctx.fillStyle='#50574f';for(let k=0;k<5;k++)ctx.fillRect(x+53,y+44+k*2,29,1);}
        if((r+c)%4===0){ctx.fillStyle='#32372f';ctx.fillRect(x-3,y+51,91,3);for(let k=0;k<7;k++)ctx.fillRect(x+k*14,y+42,2,12);}
      }
      for(let i=0;i<85;i++){ctx.fillStyle='rgba(30,40,28,.07)';ctx.fillRect((i*71)%512,(i*131)%1024,5+(i%11),28);}
    });
    return api.fogMaterial(new T.MeshStandardMaterial({map:tex,color:0xd6d5c9,roughness:.91,emissiveMap:tex,emissive:0xa6b2a3,emissiveIntensity:.17}));
  }
  const out={T,api,box,at,pt,line,board,sign,batches,atlas,quads,facade,
    flush(){
      // Colour is an instance attribute: untextured, non-emissive street
      // furniture can share one draw even when its paint colours differ.
      const painted=[],unitBox=new T.BoxGeometry(1,1,1);
      for(const [id,b] of batches) {
        if(b.entries.length){
          if(b.mat.isMeshStandardMaterial&&!b.mat.map&&b.mat.emissiveIntensity===0)
            for(const entry of b.entries)painted.push({...entry,color:b.mat.color});
          else api.addOrientedInstances(unitBox,b.mat,b.entries,'hk-'+id);
        }
        if(b.beams?.length){
          const pos=[],norm=[];
          for(const {a,b:end,width} of b.beams){
            const dir=end.clone().sub(a),g=new T.BoxGeometry(width,dir.length(),width);
            g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
            g.translate((a.x+end.x)/2,(a.y+end.y)/2,(a.z+end.z)/2);
            const ng=g.toNonIndexed();pos.push(...ng.attributes.position.array);norm.push(...ng.attributes.normal.array);g.dispose();ng.dispose();
          }
          const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
          const mesh=new T.Mesh(geo,b.mat);mesh.name='hk-'+id+'-beams';api.scene.add(mesh);
        }
      }
      if(painted.length)api.addOrientedInstances(unitBox,api.fogMaterial(new T.MeshStandardMaterial({color:0xffffff,roughness:.83,metalness:.06})),painted,'hk-colour-instanced-street-furniture');
      const pos=[],uv=[];
      for(const q of quads){const i=q.index,x=(i%8)/8,y=1-Math.floor(i/8)/8;
        const uvs=[[x+.002,y-.125+.001],[x+.125-.002,y-.125+.001],[x+.125-.002,y-.001],[x+.002,y-.001]];
        for(const j of [0,1,2,0,2,3]){pos.push(...q.points[j].toArray());uv.push(...uvs[j]);}}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const mesh=new T.Mesh(geo,api.fogMaterial(new T.MeshBasicMaterial({map:atlas,color:0xe9e3d5,side:T.FrontSide})));
      mesh.name='hk-readable-local-sign-atlas';api.scene.add(mesh);
    },
  };
  states.set(api,out);return out;
}

export function buildBuildings(api) {
  const a=state(api),{at,pt,box,board}=a,L=api.track.length;
  // The API has no sky hook. Replace only the two built-in distant skyline
  // cylinder textures, whose default artwork uses purple/pink neon windows.
  const distant=api.makeCanvasTexture(2048,512,c=>{
    c.clearRect(0,0,2048,512);c.fillStyle='#34494b';c.beginPath();c.moveTo(0,512);
    for(let x=0;x<=2048;x+=32)c.lineTo(x,260-70*Math.sin(x*.004)-24*Math.sin(x*.017));
    c.lineTo(2048,512);c.fill();
    for(let k=0;k<72;k++){
      const x=k*29,w=16+(k*7%16),h=25+(k*17%111),y=512-h;
      c.fillStyle='#304047';c.fillRect(x,y,w,h);
      for(let yy=y+8;yy<510;yy+=10)for(let xx=x+3;xx<x+w-2;xx+=7)if((xx+yy+k)%5<2){c.fillStyle='#829085';c.fillRect(xx,yy,2,3);}
    }
  });
  for(const node of api.scene.children)if(node.geometry?.type==='CylinderGeometry'&&node.geometry.parameters.radiusTop>2000){node.material.map=distant;node.material.color.set(0x9ba9a3);}
  const facades=[0,1,2,3].map(i=>({mat:a.facade(i),entries:[]})),records=[];
  // Continuous tong-lau street walls on BOTH sides. Waterfront gets low ferry
  // arcades and cafes on the seaward side to retain street scale and water views.
  for(let s=0,n=0;s<L;s+=18,n++)for(const side of [-1,1]) {
    const harbour=s>1090&&s<2150,quarry=s>2320&&s<3420,port=s>3450&&s<3970;
    const arcade=harbour&&side===1;
    const ferryPier=arcade&&s>1410&&s<1545;
    const low=arcade||(s>2660&&s<2830&&side===1);
    const w=17.5,depth=14,h=low?7.5:port?17+(n%4)*3:quarry?68+(n%5)*5:34+(n*7%11)*3.5;
    let d=side*(api.HALF_W+7+depth/2);
    let p=pt(s,d);
    // clearOfTrack accounts for other parts of the lap as well as this street.
    if(!api.clearOfTrack(p.x,p.z,7.4)){d+=side*5;p=pt(s,d);if(!api.clearOfTrack(p.x,p.z,7.4))continue;}
    const rot=api.track.headingAt(s),f=facades[low?2:quarry?(n%2):n%3];
    let rec;
    if(!arcade) {
      const entry={x:p.x,z:p.z,position:[0,p.y+h/2,0],rot,scale:[depth,h,w]};
      f.entries.push(entry);
      rec={s,side,n,kind:port?'port':quarry?'slab':h>40&&n%7===0?'glass':'tonglau',
        x:p.x,z:p.z,y:p.y,rot,depth,w,h,ex:[{z0:-7.3,z1:7.3,y0:4.6,y1:7.2}],
        piers:[-5.6,0,5.6],tank:null,protrude:!low,entry};
      records.push(rec);
    }
    api.addBuilding({x:p.x,z:p.z,w:depth,d:w,h,rot});
    if(arcade)at('roof',s,d,(ferryPier?2.4:h)+.25,ferryPier?5:w+.2,.5,depth+.2,0x5f6762);
    if(!low&&n%4===0){
      at('watertank',s-4,d+side*2,h+1.8,2.6,3.1,2.4,0x75898b);at('tankcap',s-4,d+side*2,h+3.4,2.8,.2,2.6,0xb9b8a3);
      const tank=pt(s-4,d+side*2).sub(p),c=Math.cos(rot),sn=Math.sin(rot);
      rec.tank=[c*tank.x-sn*tank.z,sn*tank.x+c*tank.z];
    }
    if(arcade&&n%3===0)at('shopglass',s,d-side*7.16,ferryPier?1.2:2.3,5.4,ferryPier?2.2:3.7,.18,0x726747,.27);
    if(arcade)at('promenadedeck',s,d,0,18,.22,14,0x82857a);
    for(let k=-1;k<=1;k++) at('piers',s+k*(ferryPier?2.2:5.6),d-side*7.5,ferryPier?1.2:arcade?3.8:2.4,.4,ferryPier?2.4:arcade?7.6:4.8,.65,0x8a8980);
    at('awning',s,d-side*8.2,ferryPier?2.5:4.7,ferryPier?5:17.7,.35,2.5,(n+side)%3===0?0x7b392c:0x355b4e);
    const front=d-side*7.35;
    board(ferryPier?6:n%4===0?16+(n%12):[5,27,28,29,3,14][n%6],s,front,ferryPier?2.1:arcade?6.3:5.9,ferryPier?3:arcade?7:14,ferryPier?.8:arcade?1.4:2.2,false,side);
    if(!low&&n%2===0) {
      // Proud projecting lightboxes facing traffic, with dark support brackets.
      const si=(n%9===0)?2:[1,3,4,16+(n%12)][n%4];
      board(si,s+1,side*19,10.8+(n%3)*2,3.5,8.4,true);
      at('metal',s+1,side*22,15.2+(n%3)*2,.16,.16,9,0x3e4541);
      rec?.ex.push({z0:-1,z1:3,y0:6.4+(n%3)*2,y1:15.4+(n%3)*2});
    }
    if(!low)for(let floor=1;floor<5&&6+floor*6<h-2;floor++) {
      if(!rec) {
        at('aircon',s+((floor%2)*2-1)*5,front-side*.5,6+floor*6,1.5,.8,1.0,0x9a9e91);
        at('acgrille',s+((floor%2)*2-1)*5,front-side*1.04,6+floor*6,1.15,.5,.06,0x4d554d);
      }
      rec?.ex.push({z0:((floor%2)*2-1)*5-1,z1:((floor%2)*2-1)*5+1,y0:5.4+floor*6,y1:6.6+floor*6});
      if((n+floor)%3===0){
        at('laundrypole',s+3,front-side*1.2,8+floor*5,.1,.1,2.9,0x756655);
        at('laundry',s+3,front-side*2.4,7.7+floor*5,1.4,.9,.06,0xbab6a2);
        rec?.ex.push({z0:2.1,z1:3.9,y0:7.1+floor*5,y1:8.4+floor*5});
      }
    }
    if(!low&&n%17===0) {
      rec?.ex.push({z0:-8.75,z1:8.75,y0:0,y1:h});
      for(let u=-7;u<=7;u+=3.5)at('bamboo',s+u,front-side*.8,h/2,.12,h,.12,0x9b8f56);
      for(let y=5;y<h;y+=5)at('bamboo',s,front-side*.8,y,17,.12,.12,0x9b8f56);
    }
    // Sidewalk tiles, drainage, kerbs, shutters, refuse bins, benches and people.
    at('paving',s,side*19.2,-.02,18,.18,8,0x89877c);
    at('kerb',s,side*15.3,.16,17.4,.33,.3,0xc0b9a3);
    for(let k=-6;k<=6;k+=6)at('paveseam',s+k,side*19.1,.08,.07,.025,7.4,0x575e58);
    if(n%3===0) {
      at('bin',s+5,side*18,1,.7,1.8,.7,0x9f672d);
      at('head',s-4,side*19,1.7,.35,.38,.35,0xaf987b);
      at('person',s-4,side*19,1,.48,1.15,.4,n%2?0x48545e:0x72674d);
      for(const k of [-.14,.14])at('legs',s-4+k,side*19,.35,.12,.7,.18,0x343d3f);
    }
    if(n%7===0) {
      at('bench',s+3,side*20,.7,2.5,.25,.7,0x6d5b43);
      at('treebark',s-4,side*21,3,.5,6,.5,0x5d5b48);
      at('treecanopy',s-4,side*21,6.5,4.2,3.4,3.6,0x3a5345);
    }
  }
  const shopTexture=api.makeCanvasTexture(1024,256,c=>{
    c.fillStyle='#2b3430';c.fillRect(0,0,1024,256);
    for(let shop=0;shop<4;shop++){
      const x=shop*256;c.fillStyle=shop%2?'#8c8260':'#a79b71';c.fillRect(x+8,12,240,236);
      c.fillStyle='#223b3c';c.fillRect(x+174,24,65,221);
      c.fillStyle='#bfb995';c.fillRect(x+205,137,4,20);
      for(let row=0;row<3;row++){
        const y=65+row*59;c.fillStyle='#373c2d';c.fillRect(x+15,y,150,5);
        for(let k=0;k<9;k++){c.fillStyle=['#b58b4e','#d4c58f','#8d4837','#697e53'][(k+row+shop)%4];c.fillRect(x+18+k*16,y-32-(k%3)*4,10,28+(k%3)*4);}
      }
      c.fillStyle='#8f9482';c.fillRect(x,0,7,256);c.fillRect(x+247,0,9,256);
    }
  });
  for(const [key,b] of a.batches)if(key.startsWith('shopglass-'))b.mat=api.fogMaterial(new a.T.MeshStandardMaterial({map:shopTexture,emissiveMap:shopTexture,emissive:0xaaa184,emissiveIntensity:.55,color:0xddd2b2,roughness:.7}));
  buildHongKongDetail(api,records,{shopTexture});
  for(const rec of records) {
    const b=rec.proxy;
    rec.entry.position=[b.x,rec.y+b.h/2,b.z];
    rec.entry.scale=[b.w,b.h,b.d];
  }
  facades.forEach((f,i)=>api.addOrientedInstances(new a.T.BoxGeometry(1,1,1),f.mat,f.entries,'hk-tonglau-facades-'+i));
}

export function buildLandmarks(api) {
  const a=state(api),{T,at,pt,box,board,line}=a;
  // NATHAN ROAD: the pawnshop crown and signboards define an entire canyon.
  board(0,285,0,17,19,3.9,true);
  for(const side of [-1,1]){
    board(1,340,side*17.7,13,5.6,12,true);
    board(2,410,side*17.5,15,5.5,11,true);
    board(4,455,side*18.3,10,5.8,8,true);
    at('signframe',285,side*16.3,15.4,.25,8,.25,0x5d655b);
  }
  api.registerLandmark('Nathan Road / Mong Kok · 彌敦道旺角',pt(350,0,14));
  // Local metro entrance: red roundel, stairwell, parapets and exit totems.
  board(11,535,-18,3.7,2.5,4.5,true);board(28,541,-22,2.8,4.4,1.8,true);
  at('metrostone',539,-23,.8,9,1.5,6,0x989b91);
  for(let k=0;k<6;k++)at('metrostair',536+k*.8,-21.6,.25-k*.2,.75,.2,3,0x525e59);

  // VICTORIA HARBOUR. Sea level follows the promenade below its retaining wall.
  const positions=[],waterUV=[];
  for(let s=1110;s<2130;s+=18){
    const corners=[pt(s,31,-.14),pt(s,265,-.14),pt(s+18,265,-.14),pt(s+18,31,-.14)];
    for(const j of [0,1,2,0,2,3]){positions.push(...corners[j].toArray());waterUV.push(corners[j].x*.02,corners[j].z*.02);}
    at('seawall',s,29.5,-.4,18,2,1.2,0x737c72);
    at('searail',s,28.7,1.2,18,.12,.12,0x999c88);
    at('searailpost',s,28.7,.7,.1,1.2,.1,0x999c88);
  }
  const water=new T.BufferGeometry();water.setAttribute('position',new T.Float32BufferAttribute(positions,3));water.computeVertexNormals();
  // A restrained base plus instanced ripples is stable in WKWebView and avoids
  // the global environment probe turning this long strip into a white mirror.
  const wm=api.fogMaterial(new T.MeshBasicMaterial({color:0x1c4146,side:T.DoubleSide}));
  const sea=new T.Mesh(water,wm);sea.name='hk-victoria-harbour';api.scene.add(sea);
  for(let k=0;k<135;k++) at(k%3?'ripple':'reflection',1150+(k*43)%880,45+(k*17)%190,-.08,.4+(k%4),.025,4+(k%8),k%3?0x3b6164:0x71806a,.18);
  // Towers across water. All use the same axes, so the skyline reads as a group.
  const base=pt(1610,150),rot=api.track.headingAt(1610),right=api.track.right[Math.floor(1610/api.track.seg)].clone();
  const center=(offset,y,z=0)=>base.clone().addScaledVector(right,offset).add(new T.Vector3(Math.sin(rot)*z,y,Math.cos(rot)*z));
  function tower(id,offset,h,w,d,col) {
    const p=center(offset,h/2);box(id,p,w,h,d,rot,col,.14);
    for(let y=8;y<h;y+=4)box('towerbands',center(offset,y),w+.2,.22,d+.2,rot,0x98b1a9,.3);
    return p;
  }
  tower('ifc',-55,162,24,25,0x72949b);
  for(let k=0;k<5;k++)box('ifccrown',center(-55,164+k*2.8),23-k*3.5,3,24-k*3.3,rot,0x9fb0b1,.2);
  tower('boc',0,133,24,24,0x3c6476);
  const B=(x,y,z)=>center(x,y,z);
  for(const z of [-12.2,12.2])for(let j=0;j<3;j++){
    line('bocdiagonal',B(-12,j*43,z),B(12,(j+1)*43,z),.7,0xd4ded1);
    line('bocdiagonal',B(12,j*43,z),B(-12,(j+1)*43,z),.7,0xd4ded1);
  }
  for(const x of [-12,12])line('bocdiagonal',B(x,0,-12),B(x,132,-12),.65,0xd4ded1);
  box('spire',B(-8,146,0),.6,32,.6,rot,0xc7d6ca);
  box('spire',B(8,144,0),.6,28,.6,rot,0xc7d6ca);
  tower('centralplaza',56,123,24,24,0x888878);
  const cone=new T.Mesh(new T.ConeGeometry(16,24,3),api.fogMaterial(new T.MeshStandardMaterial({color:0xb19b69,emissive:0x95764c,emissiveIntensity:.25})));
  cone.position.copy(center(56,135));cone.rotation.y=rot;api.scene.add(cone);
  box('spire',center(56,159),.6,29,.6,rot,0xd4c598);
  for(let k=0;k<10;k++)tower('harbour-office',-130+k*28,45+(k*17%46),16,20,0x46626c);
  // Star Ferry, low green hull and white double deck, moored beside the arcade.
  const ferryS=1475,ferryD=47,fi=Math.floor(ferryS/api.track.seg),fb=pt(ferryS,ferryD),ff=api.track.right[fi].clone(),fr=api.track.tan[fi].clone();
  fr.y=0;fr.normalize();
  const ferry=(id,along,y,len,height,width,col)=>{
    const p=fb.clone().addScaledVector(ff,along);p.y+=y;
    box(id,p,width,height,len,Math.atan2(ff.x,ff.z),col);
  };
  ferry('ferryhull',0,1.4,28,2.4,8,0x205e4c);
  ferry('ferrywhite',0,4,25,2.8,7,0xcac8b6);
  ferry('ferryglass',0,4.2,24,1.35,7.1,0x254c4e);
  ferry('ferryroof',0,5.75,28,.35,8.5,0xb8baaa);
  for(let i=-10;i<=10;i+=2.5)ferry('ferrypillar',i,4,.14,2.7,7.2,0xbac1b1);
  ferry('ferrychimney',-5,7.1,1.3,2.5,1.4,0x536355);
  board(13,ferryS-4.5,ferryD,5.8,14,1.6,true);
  board(6,1325,19,8,8,5,true);board(7,1540,-21,10,13,4,true);
  api.registerLandmark('Victoria Harbour / Central skyline · 維多利亞港',center(0,70));
  api.registerLandmark('Star Ferry · 天星小輪',pt(ferryS,ferryD,5));

  // QUARRY BAY: two facing slabs plus a deep set-back joining wing make the
  // familiar U courtyard, not a solitary monument in an empty field.
  for(const side of [-1,1])for(let s=2510;s<=2870;s+=18){
    if(side===1&&s>2660&&s<2830)continue;
    at('quarry-balcony',s,side*23.4,37,16,.8,2.7,0x687c70);
    for(let y=10;y<=70;y+=8){
      at('quarry-balcony',s,side*23.4,y,16,.22,2.7,0x687c70);
      at('quarry-rail',s,side*22,y+.65,16,1,.09,0x929b84);
    }
  }
  board(8,2470,0,17,18,3.5,true);board(9,2670,18,15,5,11,true);
  // The outside of this bend lies DOWN the approaching street axis. Placing
  // the court on the inside would hide it behind the driver's left shoulder.
  const courtyardMat=a.facade(1),court=[],ci=Math.floor(2740/api.track.seg),cb=pt(2740,0),ct=api.track.tan[ci].clone(),cr=api.track.right[ci].clone(),courtRot=api.track.headingAt(2740);
  ct.y=0;ct.normalize();
  const CP=(along,d,y=0)=>cb.clone().addScaledVector(ct,along).addScaledVector(cr,d).add(new T.Vector3(0,y,0));
  const modules=[];
  for(let along=-56;along<=56;along+=14)modules.push([along,96]);
  for(const along of [-63,63])for(let d=33;d<96;d+=14)modules.push([along,d]);
  for(const [along,d] of modules){
    const p=CP(along,d),h=78;
    court.push({x:p.x,z:p.z,position:[0,p.y+h/2,0],rot:courtRot,scale:[14,h,14]});
    api.addBuilding({x:p.x,z:p.z,w:14,d:14,h,rot:courtRot});
    for(let y=9;y<78;y+=4.7){
      box('courtyardbalcony',CP(along,d-7.4,y),1.6,.25,13.8,courtRot,0x8d9e87);
      for(const k of [-4,4])box('courtac',CP(along+k,d-8,y+1.6),.8,.7,1,courtRot,0xb2b69e);
    }
  }
  api.addOrientedInstances(new T.BoxGeometry(1,1,1),courtyardMat,court,'hk-monster-building-courtyard-wings');
  // Courtyard entrance opens behind the street wall, framed by a pale lintel.
  board(9,2700,21.4,8,9,3,false,1);
  api.registerLandmark('Quarry Bay / Monster Building · 益昌大廈',CP(0,96,45));

  // TSING MA bridge is seen beyond its roadside shops, suspended on cables.
  const bridgeS=Math.min(api.track.length-260,3760),bridgeD=135;
  const bi=Math.floor(bridgeS/api.track.seg),bp=pt(bridgeS,bridgeD),bt=api.track.tan[bi].clone(),br=api.track.right[bi].clone(),bRot=api.track.headingAt(bridgeS);
  bt.y=0;bt.normalize();
  const BP=(along,d,y)=>bp.clone().addScaledVector(bt,along).addScaledVector(br,d).add(new T.Vector3(0,y,0));
  for(const along of [-105,105]){
    for(const d of [-15,15]){
      box('bridgetower',BP(along,d,48),5,96,5,bRot,0x9da49e);
      box('bridgelight',BP(along,d,97),.6,.6,.6,bRot,0xc64e3b,.6);
    }
    for(const y of [29,69,91])box('bridgetower',BP(along,0,y),35,3.5,5,bRot,0x9da49e);
  }
  box('bridgedeck',BP(0,0,26),33,3,365,bRot,0x697d81);
  for(const side of [-1,1]) {
    const d=side*15;
    for(let k=0;k<36;k++) {
      const along=-174+k*10,along2=along+10;
      const cableHeight=x=>Math.abs(x)<=105?30+62*Math.pow(Math.abs(x)/105,2):92-(Math.abs(x)-105)*.8;
      const y=cableHeight(along),y2=cableHeight(along2);
      line('bridgecable',BP(along,d,y),BP(along2,d,y2),.34,0xb1bcb8);
      line('bridgehanger',BP(along,d,28),BP(along,d,y),.13,0x94a6a5);
    }
  }
  board(10,bridgeS-170,19,9,8,5,true);
  api.registerLandmark('Tsing Ma Bridge · 青馬大橋',pt(bridgeS,bridgeD,65));
}

export function buildExtras(api) {
  const a=state(api),{T,at,pt,board}=a,L=api.track.length,wheels=[];
  // Parked Crown-style red/silver taxis, public-light minibuses, buses and
  // narrow double-decker ding dings: they populate ordinary streets all lap.
  function vehicle(s,side,type) {
    const d=side*17.8;
    if(type===0){
      at('taxired',s,d,.9,4.7,1.05,1.9,0xb7352b);
      at('taxiroof',s-.15,d,1.65,2.5,.8,1.75,0xb8bdb4);
      at('taxiglass',s-.1,d,1.7,2.1,.49,1.8,0x243d42);
      at('taxicrown',s-.1,d,2.18,.7,.2,.45,0xefe0b3,.35);
      board(12,s-1.8,d,1.22,1.5,.45,true);
    }else{
      const tram=type===1,bus=type===2,len=tram?10:bus?11:6.6,height=tram?4.8:bus?4.4:2.7;
      at(tram?'tramgreen':bus?'busgold':'minibus',s,d,height/2+.25,len,height,2.2,tram?0x28594b:bus?0xb69d65:0xc2bfa4);
      for(let y=1.7;y<height;y+=1.9)at('transitglass',s,d,y,len-.5,1.15,2.23,0x24414a);
      for(let k=-len/2+.5;k<len/2;k+=1.4)at('transitframes',s+k,d,height/2+.3,.1,height-.4,2.25,0xaaa88a);
      at('transitroof',s,d,height+.32,len+.15,.2,2.4,0xb6b7a2);
      board(tram?15:tram===false&&bus?16:22,s-len/2-.05,d,height-.8,1.9,1.2,true);
      if(tram){
        // Cream upper saloon, two glazed end decks and a projecting boarding
        // step distinguish a narrow ding ding from a bus or a street kiosk.
        at('tramcream',s,d,3.7,len,2.3,2.215,0xd1cbb3);
        for(const end of [-1,1]){
          const nose=s+end*(len/2+.06);
          at('tramend',nose,d,2.65,.14,4.5,2.22,0xd1cbb3);
          for(const y of [1.7,3.6])at('tramendglass',nose+end*.09,d,y,.055,1.1,1.91,0x24414a);
          at('tramwindscreenbar',nose+end*.13,d,2.65,.06,3.6,.08,0xd1cbb3);
          at('tramstep',nose+end*.22,d,.35,.55,.22,1.8,0x3c4844);
          for(const side of [-1,1])at('tramheadlamp',nose+end*.14,d+side*.7,.9,.06,.22,.25,0xedd7a3,.3);
        }
        board(15,s-len/2-.16,d,4.6,1.9,.5,true);
        a.line('trolleypole',pt(s+2,d,height+.4),pt(s-1.3,d,8.3),.09,0x49534c);
        at('trolleycontact',s-1.3,d,8.3,.13,.1,1.1,0x49534c);
      }
    }
    const axle=type===0?1.6:type===1?3.2:type===2?3.7:2.1;
    for(const v of [-axle,axle])for(const dd of [-1.13,1.13]){
      const p=pt(s+v,d+dd,.43);
      wheels.push({x:p.x,z:p.z,position:[0,p.y,0],rot:api.track.headingAt(s),scale:[1,1,1]});
    }
  }
  for(let s=85,n=0;s<L;s+=122,n++)vehicle(s,s>1370&&s<1550?-1:n%2?1:-1,n%8===3?(s>2200&&s<3420?1:2):n%8===5?2:n%8===7?3:0);
  const tyreGeometry=new T.CylinderGeometry(.39,.39,.22,10);tyreGeometry.rotateZ(Math.PI/2);
  api.addOrientedInstances(tyreGeometry,api.fogMaterial(new T.MeshStandardMaterial({color:0x252a28,roughness:.95})),wheels,'hk-round-vehicle-wheels');
  // Dai pai dong canopies, food counters, red stools and warm paper menus.
  for(let s=155,n=0;s<L;s+=275,n++) {
    const side=n%2?1:-1,d=side*22;
    at('stallroof',s,d,3.25,6,.25,3.7,0x315e47);
    at('stallcounter',s,d,1.05,5,1.8,1.2,0x9c9d83);
    for(const x of [-2.8,2.8])at('stallpost',s+x,d,1.8,.12,3.3,.12,0x72766b);
    for(let k=-2;k<=2;k+=2)at('stool',s+k,d-side*2,.5,.65,.8,.65,0x9f382c);
    board(14,s-3,d-side*.5,3.2,2.3,3.4,true);
    if(n%2===0)board(11,s+8,side*18.7,3.4,1.7,3.3,true);
  }
  // Tram rails, overhead wiring and cable supports lend the island streets a
  // distinct texture without changing the shared road shader or traffic code.
  for(let s=2200;s<3420;s+=20) {
    for(const d of [-1.15,1.15])at('rail',s,d,.17,20,.025,.065,0x8a9691);
    const p=pt(s,0,8.4),q=pt(s+20,0,8.4);a.line('tramwire',p,q,.035,0x49534c);
  }
  a.flush();
  return {update(){}};
}
