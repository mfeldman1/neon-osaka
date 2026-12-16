// TOKYO — Shibuya at 2 a.m. Future-funk / city-pop on the J-pop "royal road"
// progression (IV–V–iii–vi in F): slap bass, four-on-the-floor, chord stabs, bright lead.
import { once, voice, noiseHit, drum, delaySend } from './kit.js';

// I intro, G groove, C chorus, R break, D final chorus
const FORM = 'IIIIGGGGGGGGCCCCCCCCRRRRDDDDDDDD';
const CH = [
  { b: 34, p: [58, 62, 65, 69] }, // Bbmaj7
  { b: 36, p: [58, 62, 65, 67] }, // C9sus
  { b: 33, p: [57, 60, 64, 67] }, // Am7
  { b: 38, p: [60, 64, 65, 69] }, // Dm9
];
const BREAK_CH = [
  { b: 31, p: [58, 62, 65, 69] }, // Gm9
  { b: 33, p: [55, 60, 64, 67] }, // Am7
  { b: 34, p: [57, 62, 65, 69] }, // Bbmaj7
  { b: 36, p: [58, 62, 64, 67] }, // C7
];

// slap bass: [step, 'T' thumb | 'P' pop | 'g' ghost, interval, length]
const BASS = [[0, 'T', 0, 3], [3, 'T', 0, 1], [4, 'P', 12, 1], [6, 'T', 0, 1], [7, 'g'], [8, 'T', 7, 2], [10, 'P', 12, 1], [11, 'T', 0, 1], [12, 'T', 10, 1], [14, 'P', 12, 1], [15, 'A']];
const STAB_G = [[3, 1], [6, 2], [11, 1], [14, 2]];
const STAB_C = [[0, 2], [3, 1], [6, 2], [10, 1], [12, 2]];

// chorus melody, 4 bars = 64 steps: [pos, midi, len]
const MEL = [
  [0, 77, 3], [3, 74, 3], [6, 77, 2], [8, 81, 4], [12, 79, 2], [14, 77, 2],
  [16, 79, 3], [19, 77, 3], [22, 74, 2], [24, 72, 4], [28, 74, 2], [30, 77, 2],
  [32, 76, 3], [35, 77, 3], [38, 79, 2], [40, 84, 6], [46, 81, 2],
];
const END1 = [[48, 79, 2], [50, 77, 2], [52, 76, 2], [54, 74, 2], [56, 77, 8]];
const END2 = [[48, 81, 2], [50, 79, 2], [52, 81, 2], [54, 84, 2], [56, 86, 8]];
const HOOK = [[8, 84, 1], [10, 81, 1], [11, 79, 1], [12, 77, 2], [14, 79, 1], [15, 81, 1]];

const kick = (a, t) => {
  drum(a, t, 0.62, { from: 190, to: 48, sweep: 0.06, dur: 0.32 });
  noiseHit(a, t, 0.012, 0.12, { ftype: 'highpass', freq: 3500 });
};
const snare = (a, t, v) => {
  drum(a, t, v * 0.6, { from: 260, to: 180, sweep: 0.05, dur: 0.12, type: 'triangle' });
  noiseHit(a, t, 0.16, v, { ftype: 'highpass', freq: 1800, dests: [a.music, a.verbIn] });
};
const hat = (a, t, v, open) => noiseHit(a, t, open ? 0.16 : 0.035, v, { ftype: 'highpass', freq: open ? 7500 : 9500, pan: -0.2 });

function slap(a, t, midi, dur, vol, pop) {
  if (pop) {
    voice(a, t, midi, dur, vol, { type: 'square', attack: 0.002, decay: 0.08, sustain: 0.3, release: 0.04, cutoff: 4200, cutoffEnd: 900, filterTime: 0.09, q: 3 });
  } else {
    voice(a, t, midi, dur, vol, { type: 'sawtooth', attack: 0.002, decay: 0.15, sustain: 0.45, release: 0.05, cutoff: 2600, cutoffEnd: 320, filterTime: 0.12, q: 5 });
    voice(a, t, midi, dur, vol * 0.7, { type: 'sine', attack: 0.003, release: 0.06, cutoff: 500 });
  }
  noiseHit(a, t, 0.015, vol * (pop ? 0.5 : 0.35), { ftype: 'bandpass', freq: pop ? 2600 : 1200, q: 1 });
}

function stab(a, t, notes, dur, vol, cutoff) {
  const dests = [a.music, a.verbIn, delaySend(a, 'tokyo-stab', 3, 0.28, 2600, 0.35)];
  for (const n of notes) voice(a, t, n, dur, vol, { type: 'sawtooth', unison: 2, spread: 12, attack: 0.003, decay: 0.12, sustain: 0.4, release: 0.05, cutoff, cutoffEnd: cutoff * 0.3, filterTime: 0.14, q: 2, dests });
}

function ep(a, t, notes, dur, vol) { // FM-free Rhodes-ish: sine body + short tine
  for (const n of notes) {
    voice(a, t, n, dur, vol, { type: 'sine', attack: 0.004, decay: dur * 0.7, sustain: 0.25, release: 0.2, pan: -0.25, dests: [a.music, a.verbIn] });
    voice(a, t, n + 24, 0.25, vol * 0.25, { type: 'triangle', attack: 0.002, decay: 0.12, sustain: 0.05, release: 0.05, pan: 0.25 });
  }
}

function lead(a, t, midi, dur, vol, prev) {
  const dests = [a.music, a.verbIn, delaySend(a, 'tokyo-lead', 3, 0.38, 3600, -0.3)];
  const glide = prev ? Math.max(-5, Math.min(5, prev - midi)) : 0;
  voice(a, t, midi, dur, vol, { type: 'sawtooth', unison: 3, spread: 14, attack: 0.01, release: 0.08, cutoff: 5200, q: 1, vib: 18, vibDelay: 0.18, glide, glideTime: 0.05, dests });
  voice(a, t, midi + 12, dur, vol * 0.3, { type: 'square', attack: 0.01, release: 0.08, cutoff: 6000, vib: 12, dests });
}

export default {
  bpm: 128,
  bars: 32,
  setup(a) { delaySend(a, 'tokyo-stab', 3, 0.28, 2600, 0.35); delaySend(a, 'tokyo-lead', 3, 0.38, 3600, -0.3); },
  step(a, t, step) {
    const spb = a.spb, st = step % 16, bar = Math.floor(step / 16) % 32, sec = FORM[bar];
    const sb = bar - FORM.indexOf(sec), secLen = FORM.lastIndexOf(sec) - FORM.indexOf(sec) + 1;
    const ch = sec === 'R' ? BREAK_CH[sb % 4] : CH[bar % 4];
    const next = sec === 'R' ? BREAK_CH[(sb + 1) % 4] : CH[(bar + 1) % 4];
    const chorus = sec === 'C' || sec === 'D';
    const lastBar = sb === secLen - 1;

    // --- drums
    const four = sec === 'G' || chorus || (sec === 'I' && sb >= 2);
    if (four && st % 4 === 0) { kick(a, t); a.duck(t); }
    if (sec === 'G' || chorus) {
      if (st === 4 || st === 12) { a.clap(t, 0.2); snare(a, t, 0.12); }
      hat(a, t, st % 4 === 2 ? 0.05 : st % 2 ? 0.022 : 0.012, st % 4 === 2);
      if (chorus && (st === 7 || st === 15) && sb % 2 === 1) snare(a, t, 0.05);
      if (st === 0 && sb % 4 === 0) noiseHit(a, t, 1.2, 0.07, { ftype: 'highpass', freq: 5000, dests: [a.music, a.verbIn] });
    } else if (sec === 'I') {
      if (st % 2 === 0) hat(a, t, sb >= 2 ? 0.03 : 0.015, st % 4 === 2 && sb >= 2);
      if (sb === 3 && st >= 8) snare(a, t, 0.03 + (st - 8) * 0.012);
    } else if (sec === 'R') {
      if (st % 4 === 2) hat(a, t, 0.03, true);
      if (st === 0 && sb % 2 === 0) kick(a, t);
      if (sb === 3 && st >= 4) snare(a, t, 0.02 + (st - 4) * 0.01);
    }
    if (lastBar && st === 0 && sec !== 'D') noiseHit(a, t, spb * 16, 0.05, { ftype: 'bandpass', freq: 500, freqEnd: 9000, q: 2, attack: spb * 14, dests: [a.music, a.verbIn] });

    // --- slap bass
    if (sec === 'G' || chorus || (sec === 'I' && sb >= 2)) {
      for (const n of BASS) if (n[0] === st) {
        if (n[1] === 'g') noiseHit(a, t, 0.03, 0.06, { ftype: 'bandpass', freq: 700, q: 2 });
        else if (n[1] === 'A') slap(a, t, next.b - 1, spb * 0.9, 0.12, false);
        else slap(a, t, ch.b + n[2], spb * n[3] * 0.9, n[1] === 'P' ? 0.13 : 0.17, n[1] === 'P');
      }
    } else if (sec === 'R' && (st === 0 || st === 10)) slap(a, t, ch.b + (st ? 12 : 0), spb * (st ? 5 : 9), 0.13, false);

    // --- harmony
    if (st === 0 && sec !== 'G') a.pad(t, ch.p, spb * 16, sec === 'R' ? 0.02 : 0.012);
    if (sec === 'I') { for (const [p, l] of STAB_G) if (p === st) stab(a, t, ch.p, spb * l, 0.03, 900 + bar * 700); }
    if (sec === 'G') { for (const [p, l] of STAB_G) if (p === st) stab(a, t, ch.p, spb * l, 0.04, 3600); }
    if (chorus) { for (const [p, l] of STAB_C) if (p === st) stab(a, t, ch.p.map(n => n + 12), spb * l, 0.024, 4200); }
    if ((sec === 'G' && sb % 2 === 0 && st === 0) || (sec === 'R' && (st === 0 || st === 10))) ep(a, t, ch.p, spb * (sec === 'R' ? 10 : 8), 0.035);

    // --- arps (chorus) + sparkle bells (break)
    if (chorus) {
      const tones = ch.p.map(n => n + 12), n = tones[[0, 1, 2, 3, 2, 1, 3, 2][st % 8]] + (st >= 8 && sec === 'D' ? 12 : 0);
      voice(a, t, n, spb * 0.9, 0.018, { type: 'square', attack: 0.002, decay: 0.08, sustain: 0.2, release: 0.03, cutoff: 3200, pan: st % 2 ? 0.45 : -0.45, dests: [a.music, a.verbIn] });
    }
    if (sec === 'R' && st % 4 === 0) a.bell(t, ch.p[(st / 4 + sb) % 4] + 24, 0.025);

    // --- lead
    if (chorus) {
      const half = Math.floor(sb / 4), ph = (sb % 4) * 16 + st;
      const M = MEL.concat(half ? END2 : END1), shift = sec === 'D' && half ? 12 : 0;
      const i = M.findIndex(n => n[0] === ph);
      if (i >= 0) lead(a, t, M[i][1] + shift, M[i][2] * spb * 0.95, 0.06, i ? M[i - 1][1] + shift : 0);
    }
    if (sec === 'G' && sb % 2 === 1) {
      const i = HOOK.findIndex(n => n[0] === st);
      if (i >= 0) voice(a, t, HOOK[i][1], HOOK[i][2] * spb, 0.05, { type: 'square', attack: 0.003, decay: 0.1, sustain: 0.3, release: 0.05, cutoff: 3800, dests: [a.music, a.verbIn, delaySend(a, 'tokyo-lead', 3, 0.38, 3600, -0.3)] });
    }
  },
};
