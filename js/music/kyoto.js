// KYOTO — night procession through Gion. Miyako-bushi (in) scale on E,
// koto ostinato + shakuhachi lead, shamisen, kotsuzumi/taiko groove, sparse pads.
import { once, voice, noiseHit, drum } from './kit.js';

const IN = [64, 65, 69, 71, 72]; // E F A B C
const deg = d => IN[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);

// I intro, A groove, B chorus, R break, C final chorus, O turnaround
const FORM = 'IIAAAAAAAABBBBBBBBRRRRCCCCCCCCOO';
const CH = [
  { b: 45, o: 2, p: [57, 60, 64, 69] },       // Am
  { b: 41, o: 1, p: [53, 57, 60, 64] },       // Fmaj7
  { b: 38, o: 1, p: [50, 57, 62, 65] },       // Dm(add9)
  { b: 40, o: 0, p: [52, 57, 59, 64] },       // Esus4 — the miyako-bushi cadence
];
const BREAK_CH = [CH[1], CH[0], CH[1], CH[3]];

// koto ostinato: 3+3+2 syncopation, degrees relative to the chord
const KOTO_A = { 0: 0, 3: 2, 6: 4, 8: 5, 10: 4, 12: 2, 14: 1 };
const KOTO_B = { 0: 5, 2: 4, 3: 2, 6: 4, 8: 0, 10: 2, 11: 4, 12: 5, 14: 7 };
const SHAMI = { 0: 0, 2: 0, 4: -1, 6: 0, 8: 2, 10: 1, 11: 0, 12: -1, 14: -2 };

// shakuhachi phrases (2 bars = 32 steps): [pos, degree, length, bend]
const M1 = [[0, 7, 6, 1], [6, 6, 2], [8, 5, 4], [12, 6, 4], [16, 4, 8, 1], [24, 3, 4], [28, 5, 4]];
const M2 = [[0, 8, 4, 1], [4, 7, 4], [8, 6, 2], [10, 5, 2], [12, 7, 4], [16, 5, 12, 1], [28, 4, 4]];
const M3 = [[0, 4, 4], [4, 5, 4], [8, 7, 8, 1], [16, 6, 4], [20, 5, 4], [24, 3, 4], [28, 2, 4]];
const A_CALL = [[8, 5, 8, 1], [16, 4, 4], [20, 3, 12, 1]];
const INTRO = [[4, 5, 12, 1], [16, 4, 4], [20, 3, 4], [24, 2, 8, 1]];
const BREAK = [[0, 3, 12, 1], [12, 4, 4], [16, 5, 16, 1]];

// kotsuzumi: "pon" (open, pitch lifts then sags) and "ta" (tight, dry crack)
function pon(a, t, vol) {
  drum(a, t, vol, { from: 300, rise: 430, riseTime: 0.025, to: 250, sweep: 0.22, dur: 0.38, pan: 0.3, dests: [a.music, a.verbIn] });
  noiseHit(a, t, 0.03, vol * 0.5, { ftype: 'bandpass', freq: 1900, q: 1.5, pan: 0.3 });
}
function ta(a, t, vol) {
  drum(a, t, vol, { from: 950, to: 620, sweep: 0.03, dur: 0.07, type: 'triangle', pan: -0.25, dests: [a.music, a.verbIn] });
  noiseHit(a, t, 0.045, vol * 0.8, { ftype: 'bandpass', freq: 3400, q: 1.2, pan: -0.25 });
}
function shaker(a, t, vol) { noiseHit(a, t, 0.06, vol, { ftype: 'highpass', freq: 6500, attack: 0.012, pan: 0.15 }); }
function lowBass(a, t, midi, dur, vol) {
  voice(a, t, midi, dur, vol, { type: 'triangle', attack: 0.02, decay: dur * 0.6, sustain: 0.5, release: 0.15, cutoff: 700 });
  voice(a, t, midi - 12, dur, vol * 0.6, { type: 'sine', attack: 0.02, release: 0.2, cutoff: 400 });
}

function phrase(a, t, P, ph, shift, vol) {
  for (const n of P) if (n[0] === ph) a.shaku(t, deg(n[1]) + shift, n[2] * a.spb, vol, !!n[3]);
}

export default {
  bpm: 88,
  bars: 32,
  setup(a) {
    once(a, 'kyoto-warm', () => {
      const notes = [];
      for (let d = -6; d <= 9; d++) notes.push(['koto', deg(d)]);
      for (let d = -8; d <= 2; d++) notes.push(['shami', deg(d)]);
      const warm = () => { const n = notes.shift(); if (n) { a.ks(n[0], n[1]); setTimeout(warm, 0); } };
      warm();
      return true;
    });
  },
  step(a, t, step) {
    const spb = a.spb, st = step % 16, bar = Math.floor(step / 16) % 32, sec = FORM[bar];
    const sb = bar - FORM.indexOf(sec), ph = (sb % 2) * 16 + st;
    const ch = sec === 'R' ? BREAK_CH[sb % 4] : CH[bar % 4];
    const full = sec === 'B' || sec === 'C';

    // --- percussion
    if (sec === 'I') {
      if (st === 0) a.taiko(t, bar === 0 ? 0.35 : 0.22);
      if (bar === 1 && (st === 8 || st === 12 || st === 14)) pon(a, t, 0.18);
    } else if (sec === 'A' || sec === 'O') {
      if (st === 0) a.taiko(t, 0.32);
      if (st === 10 && sb % 2 === 1) a.taiko(t, 0.18);
      if (st === 6 || st === 14) pon(a, t, 0.2);
      if (st === 12) ta(a, t, 0.16);
      if (st % 2 === 0) shaker(a, t, st % 4 === 2 ? 0.035 : 0.018);
      if (sec === 'O' && bar === 31 && st >= 8) a.taiko(t, 0.12 + (st - 8) * 0.03, st % 2 === 1);
    } else if (full) {
      if (st === 0) a.taiko(t, 0.36);
      if (st === 7 || st === 10) a.taiko(t, 0.2);
      if (st === 3 || st === 6 || st === 14) pon(a, t, 0.2);
      if (st === 4 || st === 12) ta(a, t, 0.18);
      if (st % 2 === 1) a.taiko(t, 0.05, true);
      shaker(a, t, st % 4 === 2 ? 0.04 : 0.015);
      if (sb === 7 && st >= 12) a.taiko(t, 0.18 + (st - 12) * 0.04);
    } else if (sec === 'R') {
      if (st === 0 && sb % 2 === 0) a.taiko(t, 0.3);
      if (st === 8) pon(a, t, 0.14);
      if (sb === 3 && st >= 8 && st % 2 === 0) ta(a, t, 0.06 + (st - 8) * 0.015);
    }

    // --- bass + pad
    if (sec !== 'I') {
      if (sec === 'R') { if (st === 0) lowBass(a, t, ch.b, spb * 15, 0.16); }
      else {
        if (st === 0) lowBass(a, t, ch.b, spb * 6, 0.2);
        if (st === 7) lowBass(a, t, ch.b + 7, spb * 2, 0.12);
        if (st === 10) lowBass(a, t, ch.b + 12, spb * 4, 0.13);
      }
    }
    if (st === 0 && (full || sec === 'R')) a.pad(t, ch.p, spb * 16, sec === 'R' ? 0.016 : 0.01);
    if (st === 0 && (full || sec === 'R') && sb % 2 === 0) a.duck(t);
    if (st === 0 && (bar === 0 || (sec === 'R' && sb === 0))) a.bell(t, 52, 0.05);

    // --- koto
    if (sec === 'I') {
      if (bar === 0 && st < 12 && st % 2 === 0) a.pluck('koto', t, deg(9 - st / 2), 0.16);
      if (bar === 1 && st % 4 === 0) a.pluck('koto', t, deg(ch.o + [0, 2, 4, 2][st / 4]), 0.14);
    } else if (sec === 'A' || sec === 'O') {
      const v = KOTO_A[st];
      if (v !== undefined) a.pluck('koto', t, deg(ch.o + v), st === 0 ? 0.3 : 0.22, st === 8 && sb % 2 === 1);
      if (sb % 4 === 3 && st === 15) for (let k = 0; k < 5; k++) a.pluck('koto', t + k * spb / 5, deg(8 - k), 0.12);
    } else if (full) {
      const v = KOTO_B[st];
      if (v !== undefined) a.pluck('koto', t, deg(ch.o + v - 5), 0.16);
      if (sec === 'C') { const P = [M1, M2, M1, M3][Math.floor(sb / 2)]; for (const n of P) if (n[0] === ph) a.pluck('koto', t, deg(n[1]), 0.2, !!n[3]); }
      if (sb === 7 && st === 8) for (let k = 0; k < 8; k++) a.pluck('koto', t + k * spb / 2, deg(10 - k), 0.12);
    } else if (sec === 'R') {
      if (st % 4 === 0) a.pluck('koto', t, deg(ch.o + [5, 4, 2, 4][st / 4]), 0.14);
      if (st % 4 === 0) a.pluck('koto', t + spb * 0.25, deg(ch.o + [5, 4, 2, 4][st / 4]), 0.06); // tremolo grace
    }

    // --- shamisen
    if (sec === 'A' && sb >= 2 || full || sec === 'O') {
      const r = SHAMI[st];
      if (r !== undefined) a.pluck('shami', t, deg(ch.o + r - 5), (st % 8 === 0 ? 0.24 : 0.15) * (full ? 0.75 : 1));
    }

    // --- shakuhachi
    if (sec === 'I') phrase(a, t, INTRO, ph, 0, 0.07);
    if (sec === 'A' && sb >= 4 && sb % 2 === 0) phrase(a, t, A_CALL, ph, 0, 0.06);
    if (full) phrase(a, t, [M1, M2, M1, M3][Math.floor(sb / 2)], ph, 0, sec === 'C' ? 0.1 : 0.09);
    if (sec === 'R') phrase(a, t, BREAK, ph, 0, 0.08);
  },
};
