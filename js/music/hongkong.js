// Harbour Radio, 1986 — original 32-bar Cantopop / city-pop instrumental.
import { voice, noiseHit, drum, delaySend } from './kit.js';

export const bpm = 124;
export const bars = 32;
export const sections = [ ['intro', 0, 4], ['groove', 4, 12], ['chorus', 12, 24], ['break', 24, 28], ['final chorus', 28, 32] ];
const CH = [
  { bass: 38, chord: [62, 65, 69, 72] }, // Dm7
  { bass: 34, chord: [62, 65, 69, 74] }, // Bbmaj7
  { bass: 36, chord: [60, 64, 67, 74] }, // C9
  { bass: 33, chord: [61, 64, 67, 70] }, // A7b9: classic dramatic Cantopop turnaround
];
// Pentatonic guzheng-like answer to the lyrical, bending bowed-string hook.
const HOOK = [[0,74,3],[3,77,1],[4,81,4],[8,79,2],[10,77,2],[12,74,4],
  [16,77,3],[19,79,1],[20,81,2],[22,84,2],[24,81,6],[30,79,2],
  [32,79,3],[35,77,1],[36,76,4],[40,74,2],[42,72,2],[44,74,4],
  [48,73,2],[50,76,2],[52,79,4],[56,76,3],[59,73,1],[60,74,4]];
function brass(a,t,notes,v) {
  for (const n of notes) voice(a,t,n,a.spb*2.7,v,{type:'sawtooth',unison:2,spread:7,
    attack:.018,decay:.12,sustain:.45,release:.07,cutoff:3200,cutoffEnd:850,filterTime:.23,q:1.2,pan:-.18});
}
function bowed(a,t,n,d,v) {
  const dests=[a.music,delaySend(a,'hk-erhu',3,.23,2600,.26)];
  voice(a,t,n,d,v,{type:'sawtooth',attack:.045,release:.1,cutoff:1800,q:1.4,
    vib:23,vibRate:5.7,vibDelay:.13,glide:-1,glideTime:.07,pan:.13,dests});
  voice(a,t,n+12,d,v*.22,{type:'triangle',attack:.035,release:.1,cutoff:3200,vib:17,dests});
}
export default {
  bpm,bars,sections,
  setup(a) { a.music.gain.value=.68; delaySend(a,'hk-erhu',3,.23,2600,.26); },
  step(a,t,step) {
    const bar=Math.floor(step/16)%32, s=step%16, ch=CH[bar%4];
    const intro=bar<4, brk=bar>=24&&bar<28, chorus=bar>=12&&!brk;
    const full=!intro&&!brk, sp=a.spb;
    // Dry kick and short, abruptly gated snare: the 80s studio sound.
    if ((full&&s%4===0)||(intro&&bar>=2&&s%8===0)||(brk&&s===0)) {
      drum(a,t,.34,{from:155,to:48,sweep:.065,dur:.26}); a.duck(t);
    }
    if (full&&(s===4||s===12)) {
      drum(a,t,.09,{from:245,to:167,sweep:.04,dur:.11,type:'triangle'});
      noiseHit(a,t,.115,.14,{ftype:'bandpass',freq:2100,q:.7});
      noiseHit(a,t+.022,.075,.06,{ftype:'highpass',freq:3200,pan:.22});
    }
    if (s%2===0) noiseHit(a,t,s%4===2?.09:.026,full?.027:.012,{freq:8500,pan:-.3});
    if ((bar===11||bar===23||bar===27||bar===31)&&s>=12) drum(a,t,.1,{from:160-(s-12)*18,to:78-(s-12)*8,dur:.14,pan:(s-13)*.15});
    // Thumb/pop octave bass, with syncopated sixteenth anticipation.
    if (full||(intro&&bar>=2)) {
      const pat=[[0,0,2],[3,0,1],[4,12,1],[6,7,2],[8,0,2],[10,12,1],[11,10,1],[14,7,1],[15,11,1]];
      for (const [at,iv,len] of pat) if(s===at) {
        voice(a,t,ch.bass+iv,sp*len,.105,{type:iv===12?'square':'sawtooth',attack:.002,decay:.09,sustain:.25,release:.025,
          cutoff:iv===12?3200:1700,cutoffEnd:300,filterTime:.12,q:2.5});
        voice(a,t,ch.bass+iv,sp*len,.075,{type:'sine',release:.04,cutoff:350});
      }
    }
    if (s===0) for(const n of ch.chord) {
      voice(a,t,n,sp*15,.018,{type:'triangle',attack:.18,release:.35,cutoff:1200,pan:.28,dests:[a.padBus]});
      voice(a,t,n+12,sp*5,.011,{type:'sine',attack:.004,decay:.25,sustain:.1,release:.15,pan:-.3});
    }
    if (!brk&&((chorus&&[0,6,10].includes(s))||(!intro&&[3,11].includes(s)))) brass(a,t,ch.chord,chorus?.021:.015);
    const phrase=step%64;
    if (chorus||brk) for(const [at,n,l] of HOOK) if(phrase===at) bowed(a,t,n+(bar>=28?12:0),sp*l,brk?.048:.063);
    // Plucked zheng tone: harmonics decay at different rates; soft pitch scoop.
    if ((intro||!chorus)&&[0,3,6,10,14].includes(s)) {
      const n=[74,77,81,84,86][[0,3,6,10,14].indexOf(s)];
      voice(a,t,n,sp*2.8,.047,{type:'triangle',attack:.002,decay:.11,sustain:.08,release:.13,cutoff:4200,cutoffEnd:650,filterTime:.18,glide:-.3,pan:.3});
      voice(a,t,n+19,.09,.009,{type:'sine',attack:.001,release:.05,pan:.3});
    }
  },
};
