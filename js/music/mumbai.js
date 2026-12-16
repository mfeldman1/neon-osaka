import { once, voice, noiseHit, drum, delaySend } from './kit.js';

// 32 bars at 128 BPM: intro 1–4, groove 5–12, chorus 13–24, break 25–32.
// Dhol's low dagga / bright tihli and tuned dayan-bayan are synthesized,
// alongside a jawari-like plucked string, harmonium reeds and dance bass.
export const bpm=128;
const scale=[62,64,66,67,69,71,72];
const note=d=>scale[((d%7)+7)%7]+12*Math.floor(d/7);
const phrases=[
  [0,null,2,3,4,null,3,2,0,2,4,5,4,null,2,0],
  [4,null,5,6,7,6,5,4,3,null,2,3,4,2,1,0],
  [7,null,7,6,5,null,4,5,7,9,8,7,5,4,3,2],
  [4,3,2,null,0,2,3,4,2,null,1,0,-1,null,0,null],
];
function dhol(a,t,v,treble=false){
  drum(a,t,v,{from:treble?330:118,to:treble?167:65,sweep:.045,dur:treble?.13:.29,pan:treble?.24:-.2});
  noiseHit(a,t,treble?.085:.055,v*.36,{ftype:'bandpass',freq:treble?2400:900,q:.7,pan:treble?.2:-.15});
}
function tabla(a,t,v,open=false){
  drum(a,t,v,{from:open?142:390,to:open?85:282,sweep:.07,dur:open?.3:.15,rise:open?170:0,riseTime:.025,pan:open?-.35:.3});
  voice(a,t,open?50:74,.13,v*.28,{type:'sine',attack:.001,release:.1,cutoff:2500,pan:.3});
  noiseHit(a,t,.035,v*.15,{ftype:'bandpass',freq:1800});
}
function sitar(a,t,midi,vol,bend=false){
  const ctx=a.ctx, buf=once(a,'mumbai-sitar-'+midi,()=>{
    const sr=ctx.sampleRate,f=a.freq(midi),N=Math.floor(sr/f),ring=new Float32Array(N),out=ctx.createBuffer(1,sr*1.8,sr),data=out.getChannelData(0);
    let seed=midi*7639;for(let i=0;i<N;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;ring[i]=(seed/4294967296*2-1)*.8;}
    let p=0;for(let i=0;i<data.length;i++){const v=ring[p],next=ring[(p+1)%N];data[i]=Math.tanh(v*1.8)*Math.exp(-i/sr*.55);ring[p]=.991*(v*.52+next*.48)+Math.max(0,v-.22)*.006;p=(p+1)%N;}return out;
  });
  const src=ctx.createBufferSource();src.buffer=buf;if(bend){src.playbackRate.setValueAtTime(.89,t);src.playbackRate.exponentialRampToValueAtTime(1,t+.1);}
  const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=260;const g=ctx.createGain();g.gain.value=vol;src.connect(hp).connect(g);g.connect(a.music);g.connect(delaySend(a,'mumbai-string',3,.22,2700,.18));src.start(t);
}
export default {bpm,bars:32,setup(){},step(a,t,step){
  const st=step%16,bar=Math.floor(step/16)%32, intro=bar<4, groove=bar>=4&&bar<12, chorus=bar>=12&&bar<24, brk=bar>=24, sp=a.spb;
  const root=[38,38,43,45][Math.floor(bar/2)%4];
  // Four-to-the-floor comes in early and returns as a lift at the end of the break.
  if((!intro&&!brk||bar>=30||intro&&st===0)&&st%4===0){a.kick(t,.45);a.duck(t);}
  if((groove||chorus||bar>=30)&&(st===4||st===12))a.clap(t,.095);
  if(!intro&&st%2===1)a.hat(t,chorus?.025:.015);
  if([0,6,8,11].includes(st))dhol(a,t,st===0?.20:.13);
  if([2,4,7,10,12,14].includes(st)&&(!intro||bar>1))dhol(a,t,st===4||st===12?.12:.075,true);
  if([0,3,6,8,10,14].includes(st))tabla(a,t,brk?.105:.065,st===0||st===8);
  if(bar%4===3&&st>=12){tabla(a,t,.075,st%2===0);if(st===15)for(let k=1;k<3;k++)dhol(a,t+k*sp/3,.055,true);}
  if((groove||chorus||bar>=30)&&[0,3,6,8,10,14].includes(st))a.bass(t,root+(st===6||st===14?12:0),sp*1.65,.105);
  else if(st===0)a.bass(t,root,sp*12,.06);
  if(st===0){ // Harmonium-style beating reeds and tonic/fifth drone.
    for(const n of [50,57,62])voice(a,t,n,sp*16,.012,{type:'sawtooth',unison:2,spread:3.3,attack:.12,release:.3,cutoff:1050,pan:-.2});
    voice(a,t,root+24,sp*14,.022,{type:'triangle',attack:.15,release:.25,cutoff:1300});
  }
  if(chorus||groove){const n=phrases[Math.floor(bar/2)%4][st];if(n!==null){sitar(a,t,note(n)+(chorus?12:0),chorus?.115:.085,st===0||st===8);if(chorus&&st%4===0)voice(a,t,note(n),sp*2.8,.027,{type:'sawtooth',cutoff:1700,attack:.05,release:.14,vib:14,glide:-1,pan:-.2});}}
  else if(st%4===0)sitar(a,t,note([0,4,7,4][st/4]),.10,st===8);
  if(brk&&st%2===0)tabla(a,t,.07,st%8===0);
}};
