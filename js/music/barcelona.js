import { once, voice, noiseHit, drum, delaySend } from './kit.js';

export const bpm = 120;
const FORM = 'IIIIGGGGGGGGCCCCCCCCBBBBCCCCCCCC';
const CHORDS = [[45, 52, 57, 60, 64, 69], [43, 50, 55, 59, 62, 67], [41, 48, 53, 57, 60, 65], [40, 47, 52, 56, 59, 64]];
const FALSETAS = [
  [[0, 76, 2], [3, 72, 1], [4, 71, 2], [7, 69, 3], [12, 72, 1], [14, 76, 2]],
  [[0, 74, 3], [4, 71, 2], [7, 67, 3], [12, 69, 1], [14, 71, 2]],
  [[0, 72, 3], [4, 69, 2], [7, 65, 3], [11, 67, 1], [12, 69, 1], [14, 72, 2]],
  [[0, 71, 2], [3, 68, 1], [4, 64, 3], [8, 65, 1], [10, 64, 1], [12, 68, 1], [14, 71, 2]],
];

function string(a, note) {
  return once(a, 'barcelona-nylon-' + note, () => {
    const sr = a.ctx.sampleRate, f = a.freq(note), size = Math.max(2, Math.floor(sr / f - 0.5));
    const ring = new Float32Array(size), buffer = a.ctx.createBuffer(1, Math.ceil(sr * 1.6), sr);
    let seed = note * 7919 + 17, smooth = 0;
    for (let i = 0; i < size; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      smooth += (seed / 2147483648 - 1 - smooth) * 0.72;
      ring[i] = smooth;
    }
    const samples = buffer.getChannelData(0);
    let cursor = 0;
    for (let i = 0; i < samples.length; i++) {
      const value = ring[cursor];
      samples[i] = value * Math.min(1, i / 24) * Math.exp(-i / (sr * 0.72));
      ring[cursor] = 0.996 * (value + ring[(cursor + 1) % size]) * 0.5;
      cursor = (cursor + 1) % size;
    }
    return { buffer, rate: f * (size + 0.5) / sr };
  });
}

function nylon(a, t, note, length, gain, pan, lead = false) {
  const ctx = a.ctx, cached = string(a, note), source = ctx.createBufferSource();
  source.buffer = cached.buffer; source.playbackRate.value = cached.rate;
  const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 210; body.Q.value = 0.8; body.gain.value = 3;
  const air = ctx.createBiquadFilter(); air.type = 'lowpass'; air.frequency.value = lead ? 6200 : 4400;
  const envelope = ctx.createGain(), stereo = ctx.createStereoPanner(); stereo.pan.value = pan;
  envelope.gain.setValueAtTime(gain, t);
  envelope.gain.setValueAtTime(gain, t + Math.max(0.012, length - 0.04));
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + length + 0.06);
  source.connect(body).connect(air).connect(envelope).connect(stereo);
  stereo.connect(a.music);
  const send = ctx.createGain(); send.gain.value = lead ? 0.12 : 0.065;
  stereo.connect(send); send.connect(a.verbIn);
  if (lead) send.connect(delaySend(a, 'barcelona-falseta', 3, 0.22, 2400, 0.25));
  source.start(t); source.stop(t + Math.min(1.6, length + 0.08));
}

function strum(a, t, chord, up, accent, muted = false) {
  const strings = up ? chord.slice().reverse() : chord;
  strings.forEach((note, i) => nylon(a, t + i * 0.004, note, muted ? 0.072 : 0.53, accent * (0.92 + i * 0.025), up ? 0.24 : -0.2));
  noiseHit(a, t, muted ? 0.038 : 0.016, muted ? 0.065 : 0.014, { ftype: 'bandpass', freq: muted ? 950 : 2300, pan: -0.2 });
}

function palmas(a, t, gain, pan) {
  for (let i = 0; i < 3; i++) noiseHit(a, t + i * 0.009, 0.045 + i * 0.01, gain * (1 - i * 0.18), { ftype: 'bandpass', freq: 1450 + i * 390, q: 0.8, pan });
  noiseHit(a, t + 0.014, 0.09, gain * 0.25, { ftype: 'highpass', freq: 3400, pan, dests: [a.music, a.verbIn] });
}

function cajon(a, t, slap, gain) {
  drum(a, t, gain, slap ? { from: 205, to: 135, sweep: 0.025, dur: 0.105 } : { from: 135, to: 57, sweep: 0.04, dur: 0.23 });
  noiseHit(a, t, slap ? 0.095 : 0.027, gain * (slap ? 0.65 : 0.18), { ftype: 'bandpass', freq: slap ? 1900 : 620, q: 0.9, pan: 0.06 });
}

export default {
  bpm,
  bars: FORM.length,
  setup(a) {
    for (const note of new Set(CHORDS.flat().concat(FALSETAS.flatMap(phrase => phrase.map(n => n[1]))))) string(a, note);
    delaySend(a, 'barcelona-falseta', 3, 0.22, 2400, 0.25);
  },
  step(a, t, step) {
    const bar = Math.floor(step / 16) % FORM.length, st = step % 16, section = FORM[bar];
    const chord = CHORDS[bar % 4], chorus = section === 'C', intro = section === 'I', rest = section === 'B';
    const sparse = intro || rest;
    const pattern = sparse ? [[0, false, 0.27], [6, true, 0.2], [10, false, 0.19, true], [14, true, 0.23]]
      : [[0, false, 0.3], [3, true, 0.21], [4, false, 0.25, true], [6, true, 0.25], [8, false, 0.29], [10, false, 0.22, true], [11, true, 0.18], [14, true, 0.24], [15, false, 0.15]];
    for (const [position, up, gain, muted] of pattern) if (st === position) strum(a, t, chord, up, gain * (chorus ? 1.1 : 1), muted);
    if (st === 0 || (!sparse && st === 8) || (chorus && st === 7)) cajon(a, t, false, chorus ? 0.43 : 0.34);
    if ((!intro && st === 4) || (!sparse && st === 12)) cajon(a, t, true, 0.22);
    if (!sparse && (st === 3 || st === 10)) cajon(a, t, true, 0.065);
    if ([2, 6, 10, 14].includes(st) && (!intro || bar >= 2)) palmas(a, t, rest ? 0.055 : chorus ? 0.105 : 0.085, st % 8 < 4 ? -0.3 : 0.3);
    if (!sparse && bar % 4 === 3 && [13, 15].includes(st)) palmas(a, t, 0.05, -0.1);
    if (st === 0 || (!sparse && [6, 8, 14].includes(st))) {
      const note = chord[0] - 12 + (st === 6 ? 7 : st === 14 ? 12 : 0);
      voice(a, t, note, a.spb * (st === 0 ? 4.8 : 1.6), 0.2, { type: 'triangle', attack: 0.004, decay: 0.13, sustain: 0.3, release: 0.07, cutoff: 760, cutoffEnd: 260, filterTime: 0.16 });
    }
    if ((chorus && bar % 4 >= 2) || (rest && bar % 2 === 1)) {
      for (const [position, note, duration] of FALSETAS[bar % 4]) if (position === st) nylon(a, t, note, duration * a.spb * 0.95, 0.42, 0.1, true);
    }
    if (chorus) {
      if (st === 0) for (const note of chord.slice(2, 5)) voice(a, t, note + 12, a.spb * 16.5, 0.013, { type: 'triangle', unison: 2, spread: 6, attack: 0.27, release: 0.5, cutoff: 1200, pan: -0.35, dests: [a.padBus] });
      if (st % 4 === 2) voice(a, t, chord[2 + (st / 4 | 0) % 4] + 12, a.spb * 1.3, 0.028, { type: 'sine', attack: 0.006, decay: 0.1, sustain: 0.15, release: 0.05, cutoff: 2800, pan: 0.4, dests: [a.music, a.musicDelay] });
    }
    if ((bar === 11 || bar === 23 || bar === 31) && st >= 12 && st % 2 === 0) cajon(a, t, true, 0.13 + (st - 12) * 0.015);
  },
};
