// BOSTON — Storrow Drive after the show. Driving classic-rock / indie-punk in D:
// double-tracked distorted power chords (own saw/square → waveshaper → cab), picked bass,
// rock kit with fills, a melodic indie lead and a clean arpeggio guitar.
import { once, voice, noiseHit, drum, delaySend, driveCurve } from './kit.js';

// I intro, V verse, C chorus, B half-time break, P punk-beat final chorus
const FORM = 'IIIIVVVVVVVVCCCCCCCCBBBBPPPPPPPP';
const VERSE = [38, 45, 47, 43];  // D  A  Bm G   (I–V–vi–IV)
const CHORUS = [43, 45, 47, 45]; // G  A  Bm A
const BREAK = [47, 43, 38, 45];  // Bm G  D  A
const BASS_OFF = { 38: 0, 45: -12, 47: -12, 43: -12 };

// chorus lead, 4 bars = 64 steps: [pos, midi, len]
const MEL = [
  [0, 74, 4], [4, 76, 4], [8, 78, 6], [14, 76, 2],
  [16, 74, 4], [20, 73, 2], [22, 74, 2], [24, 76, 8],
  [32, 78, 4], [36, 81, 4], [40, 83, 6], [46, 81, 2],
];
const END1 = [[48, 78, 4], [52, 76, 4], [56, 73, 8]];
const END2 = [[48, 81, 4], [52, 83, 4], [56, 86, 8]];
// clean indie arpeggio (8ths), intervals over the chord root + 24
const ARP = [12, 7, 4, 7, 12, 7, 16, 14];

function amp(a) {
  return once(a, 'boston-amp', () => {
    const ctx = a.ctx, sides = [];
    for (const pan of [-0.6, 0.6]) {
      const input = ctx.createGain(), hp = ctx.createBiquadFilter(), pre = ctx.createGain(), sh = ctx.createWaveShaper();
      const mid = ctx.createBiquadFilter(), cab = ctx.createBiquadFilter(), pres = ctx.createBiquadFilter(), out = ctx.createGain();
      hp.type = 'highpass'; hp.frequency.value = 90;
      pre.gain.value = 5;
      sh.curve = driveCurve(3.2); sh.oversample = '4x';
      mid.type = 'peaking'; mid.frequency.value = 650; mid.Q.value = 0.8; mid.gain.value = -4;
      cab.type = 'lowpass'; cab.frequency.value = 4800; cab.Q.value = 0.9;
      pres.type = 'peaking'; pres.frequency.value = 1900; pres.Q.value = 1; pres.gain.value = 4;
      out.gain.value = 0.05;
      input.connect(hp).connect(pre).connect(sh).connect(mid).connect(cab).connect(pres).connect(out);
      const p = ctx.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(a.music);
      const send = ctx.createGain(); send.gain.value = 0.25; out.connect(send).connect(a.verbIn);
      sides.push(input);
    }
    const lead = ctx.createGain(), lsh = ctx.createWaveShaper(), lcab = ctx.createBiquadFilter(), lout = ctx.createGain();
    lsh.curve = driveCurve(1.8); lsh.oversample = '4x';
    lcab.type = 'lowpass'; lcab.frequency.value = 4200; lout.gain.value = 0.5;
    lead.connect(lsh).connect(lcab).connect(lout);
    lout.connect(a.music); lout.connect(a.verbIn); lout.connect(delaySend(a, 'boston-lead', 3, 0.3, 3000, 0.2));
    return { sides, lead };
  });
}

// power chord: root + fifth + octave, played on both double-tracked amps
function power(a, t, root, dur, vol, mute) {
  const { sides } = amp(a);
  sides.forEach((dest, i) => {
    const tt = t + i * 0.007, det = i ? 7 : -5;
    for (const iv of [0, 7, 12]) {
      voice(a, tt, root + iv, dur, vol, mute
        ? { type: i ? 'square' : 'sawtooth', detune: det, attack: 0.002, decay: 0.08, sustain: 0.25, release: 0.03, cutoff: 1400, cutoffEnd: 500, filterTime: 0.08, dests: [dest] }
        : { type: i ? 'square' : 'sawtooth', detune: det, unison: 2, spread: 6, attack: 0.004, decay: dur * 0.8, sustain: 0.55, release: 0.06, cutoff: 5000, dests: [dest] });
    }
  });
}

function bass(a, t, midi, dur, vol) {
  voice(a, t, midi, dur, vol, { type: 'sawtooth', attack: 0.002, decay: 0.12, sustain: 0.55, release: 0.04, cutoff: 1800, cutoffEnd: 420, filterTime: 0.1, q: 2 });
  voice(a, t, midi, dur, vol * 0.8, { type: 'triangle', attack: 0.003, release: 0.04, cutoff: 600 });
  noiseHit(a, t, 0.012, vol * 0.25, { ftype: 'bandpass', freq: 2200, q: 1 });
}

const kick = (a, t, v = 0.75) => { drum(a, t, v, { from: 140, to: 50, sweep: 0.05, dur: 0.28 }); noiseHit(a, t, 0.01, v * 0.25, { ftype: 'highpass', freq: 2500 }); };
const snare = (a, t, v = 0.3) => {
  drum(a, t, v * 0.7, { from: 240, to: 175, sweep: 0.04, dur: 0.11, type: 'triangle' });
  noiseHit(a, t, 0.2, v, { ftype: 'bandpass', freq: 2600, q: 0.6, dests: [a.music] });
  noiseHit(a, t, 0.35, v * 0.3, { ftype: 'highpass', freq: 1500, dests: [a.verbIn] });
};
const hat = (a, t, v, open) => noiseHit(a, t, open ? 0.22 : 0.04, v, { ftype: 'highpass', freq: 8000, pan: 0.25 });
const crash = (a, t, v = 0.1) => noiseHit(a, t, 1.8, v, { ftype: 'highpass', freq: 4500, pan: -0.3, dests: [a.music, a.verbIn] });
const ride = (a, t, v) => { noiseHit(a, t, 0.4, v, { ftype: 'bandpass', freq: 7000, q: 1.5, pan: -0.3 }); drum(a, t, v * 0.25, { from: 5200, to: 5000, sweep: 0.2, dur: 0.3, type: 'triangle', pan: -0.3 }); };
const tom = (a, t, f, v = 0.35) => drum(a, t, v, { from: f * 1.5, to: f, sweep: 0.06, dur: 0.38, pan: (f - 120) / 200, dests: [a.music, a.verbIn] });

export default {
  bpm: 146,
  bars: 32,
  setup(a) { amp(a); },
  step(a, t, step) {
    const spb = a.spb, st = step % 16, bar = Math.floor(step / 16) % 32, sec = FORM[bar];
    const sb = bar - FORM.indexOf(sec);
    const roots = sec === 'C' || sec === 'P' ? CHORUS : sec === 'B' ? BREAK : VERSE;
    const root = roots[sb % 4], bRoot = root + BASS_OFF[root];
    const fill = (sec === 'V' || sec === 'C') && sb === 7 || bar === 3 || bar === 23 || bar === 31;

    // --- drums
    if (st === 0 && (bar === 4 || bar === 12 || bar === 24 || (sec !== 'B' && sec !== 'I' && sb % 4 === 0))) crash(a, t, 0.11);
    if (fill && st >= 8) {
      if (st % 2 === 0 || bar === 31) tom(a, t, [210, 210, 160, 160, 120, 120, 90, 90][st - 8], 0.3);
      if (st === 8) kick(a, t);
      if (bar === 23 || bar === 3) snare(a, t, 0.1 + (st - 8) * 0.03);
    } else if (sec === 'I') {
      if (bar <= 1 && st % 4 === 0) hat(a, t, 0.05);
      if (bar === 2) { if (st === 0 || st === 8 || st === 10) kick(a, t); if (st === 4 || st === 12) snare(a, t, 0.22); if (st % 2 === 0) hat(a, t, 0.04); }
    } else if (sec === 'V') {
      if (st === 0 || st === 8 || st === 10) kick(a, t);
      if (st === 4 || st === 12) snare(a, t);
      if (st % 2 === 0) hat(a, t, st % 4 === 0 ? 0.06 : 0.035);
    } else if (sec === 'C') {
      if (st === 0 || st === 6 || st === 8 || st === 10) kick(a, t);
      if (st === 4 || st === 12) snare(a, t, 0.34);
      if (st % 2 === 0) hat(a, t, 0.045, st % 4 === 2);
    } else if (sec === 'B') {
      if (st === 0 || (st === 10 && sb % 2)) kick(a, t, 0.7);
      if (st === 8) snare(a, t, 0.32);
      if (st % 2 === 0) ride(a, t, st % 4 === 0 ? 0.05 : 0.03);
    } else if (sec === 'P') {
      if (st % 4 === 0) kick(a, t, 0.7);
      if (st % 4 === 2) snare(a, t, st % 8 === 6 ? 0.32 : 0.24);
      if (st % 2 === 0) ride(a, t, 0.04);
    }

    // --- guitars
    if (sec === 'I' || sec === 'V') {
      if (st % 2 === 0) {
        const open = st === 0 || (st === 10 && sec === 'V');
        power(a, t, root, spb * (open ? 2 : 1.4), open ? 0.12 : 0.1, !open);
      }
    } else if (sec === 'C' || sec === 'P') {
      if (st === 0) power(a, t, root, spb * 4, 0.12, false);
      else if (st % 2 === 0) power(a, t, root, spb * 2.05, st === 6 || st === 10 ? 0.12 : 0.09, false);
      if (sec === 'C' && sb === 7 && st === 14) power(a, t, roots[0] + 2, spb * 2, 0.1, false);
    } else if (sec === 'B') {
      if (st === 0) power(a, t, root, spb * (sb === 3 ? 8 : 15.5), 0.11, false);
      if (sb === 3 && st >= 8 && st % 2 === 0) power(a, t, root, spb * 1.4, 0.08 + (st - 8) * 0.006, true);
    }

    // --- bass (picked 8ths, driving)
    if (sec !== 'I' || bar >= 2) {
      if (sec === 'B') { if (st === 0) bass(a, t, bRoot, spb * 7, 0.18); if (st === 8 || st === 12) bass(a, t, bRoot + 12 * (st === 8 ? 0 : 1), spb * 3.5, 0.13); }
      else if (st % 2 === 0) bass(a, t, bRoot + (st === 14 && sec !== 'P' ? 7 : 0), spb * 1.8, st % 4 === 0 ? 0.2 : 0.15);
    }

    // --- clean arpeggio guitar (verse 2nd half, break)
    if ((sec === 'V' && sb >= 4) || sec === 'B') {
      if (st % 2 === 0) voice(a, t, root + 24 + ARP[st / 2], spb * 3, 0.035, {
        type: 'triangle', attack: 0.002, decay: 0.25, sustain: 0.3, release: 0.1, cutoff: 3500, pan: 0.35,
        dests: [a.music, a.verbIn, delaySend(a, 'boston-clean', 3, 0.35, 2800, -0.4)],
      });
    }

    // --- lead
    if (sec === 'C' || sec === 'P' || (sec === 'B' && sb >= 2)) {
      const ph = (sb % 4) * 16 + st, half = Math.floor(sb / 4) || (sec === 'B' ? 1 : 0);
      const M = sec === 'B' ? [[0, 78, 12], [12, 81, 4], [16, 83, 16]] : MEL.concat(half ? END2 : END1);
      const shift = sec === 'P' && sb >= 4 ? 12 : 0, i = M.findIndex(n => n[0] === (sec === 'B' ? ph - 32 : ph));
      if (i >= 0) {
        const n = M[i][1] + shift, prev = i ? M[i - 1][1] + shift : n;
        const { lead } = amp(a);
        voice(a, t, n, M[i][2] * spb * 0.95, 0.09, { type: 'sawtooth', attack: 0.006, release: 0.07, cutoff: 3800, q: 1.2, vib: 22, vibRate: 5.8, vibDelay: 0.2, glide: Math.max(-4, Math.min(4, prev - n)), glideTime: 0.05, dests: [lead] });
        voice(a, t, n, M[i][2] * spb * 0.95, 0.05, { type: 'square', detune: 6, attack: 0.006, release: 0.07, cutoff: 2600, dests: [lead] });
      }
    }
  },
};
