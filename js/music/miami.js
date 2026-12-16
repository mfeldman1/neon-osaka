import { once, voice, noiseHit, drum, delaySend, driveCurve } from './kit.js';

export const bpm = 118;

const ROOTS = [34, 29, 30, 32];
const CHORDS = [[58, 61, 65, 68], [53, 56, 60, 63], [54, 58, 61, 65], [56, 60, 63, 67]];
const CLAVE = [0, 6, 12, 20, 24];
const HOOK = [
  [0, 77, 3], [3, 80, 1], [6, 82, 4], [12, 80, 2],
  [16, 77, 4], [22, 73, 2], [24, 72, 4], [30, 73, 2],
  [32, 70, 3], [36, 73, 2], [38, 77, 2], [42, 78, 4],
  [48, 77, 3], [52, 75, 2], [54, 73, 2], [58, 72, 2], [60, 70, 4],
];

function mix(a) {
  return once(a, 'miami-mix', () => {
    const c = a.ctx, dry = c.createGain(), filter = c.createBiquadFilter(), hp = c.createBiquadFilter();
    dry.gain.value = 0.58;
    filter.type = 'lowpass'; filter.frequency.value = 1100; filter.Q.value = 0.6;
    hp.type = 'highpass'; hp.frequency.value = 29; hp.Q.value = 0.5;
    dry.connect(filter).connect(hp).connect(a.music);
    const bass = c.createGain(), drive = c.createWaveShaper(), low = c.createBiquadFilter();
    drive.curve = driveCurve(1.25); drive.oversample = '2x';
    low.type = 'lowpass'; low.frequency.value = 240; low.Q.value = 0.6;
    bass.connect(drive).connect(low).connect(dry);
    const echo = delaySend(a, 'miami-freestyle', 3, 0.23, 2700, -0.25); echo.gain.value = 0.11;
    return { dry, bass, filter, echo };
  });
}

function kick(a, t, v) {
  const m = mix(a), dests = [m.dry];
  drum(a, t, v, { from: 148, to: 47, sweep: 0.055, dur: 0.48, dests });
  noiseHit(a, t, 0.016, v * 0.045, { ftype: 'lowpass', freq: 2500, dests });
  m.bass.gain.setValueAtTime(0.58, t); m.bass.gain.linearRampToValueAtTime(1, t + 0.11);
  a.duck(t);
}

function sub(a, t, note, length, vol, slide) {
  voice(a, t, note, length * a.spb, vol, {
    type: 'sine', attack: 0.008, decay: 0.3, sustain: 0.35, release: 0.18,
    cutoff: 500, glide: slide, glideTime: 0.085, dests: [mix(a).bass],
  });
}

function rim(a, t, v) {
  const dests = [mix(a).dry];
  drum(a, t, v, { from: 880, to: 720, sweep: 0.015, dur: 0.075, type: 'triangle', pan: -0.12, dests });
  noiseHit(a, t, 0.065, v * 0.6, { ftype: 'bandpass', freq: 1900, q: 1.2, dests });
}

function clap(a, t, v) {
  for (let i = 0; i < 3; i++) noiseHit(a, t + i * 0.009, 0.09, v, { ftype: 'bandpass', freq: 1500, q: 0.7, dests: [mix(a).dry] });
}

function timbale(a, t, high, v) {
  const dests = [mix(a).dry];
  drum(a, t, v, { from: high ? 520 : 380, to: high ? 340 : 235, sweep: 0.035, dur: 0.18, type: 'triangle', pan: high ? 0.35 : -0.35, dests });
  noiseHit(a, t, 0.07, v * 0.18, { ftype: 'bandpass', freq: 2300, q: 1.5, dests });
}

function brass(a, t, chord, vol, intro) {
  chord.forEach((note, i) => voice(a, t + i * 0.004, note, a.spb * 2.8, vol, {
    type: 'sawtooth', unison: 2, spread: 6, attack: 0.022, decay: 0.13, sustain: 0.5, release: 0.1,
    cutoff: intro ? 900 : 2900, cutoffEnd: intro ? 500 : 1200, filterTime: 0.24, q: 0.6,
    pan: (i - 1.5) * 0.17, dests: [mix(a).dry, mix(a).echo],
  }));
}

export default {
  bpm,
  bars: 32,
  setup(a) { mix(a); },
  step(a, t, step) {
    const bar = Math.floor(step / 16) % 32, s = step % 16, section = Math.floor(bar / 8);
    const intro = section === 0, chorus = section === 2, broken = section === 3;
    const chord = Math.floor(bar / 2) % 4, root = ROOTS[chord], m = mix(a), dests = [m.dry];
    if (s === 0) m.filter.frequency.setTargetAtTime(intro ? 650 + bar * 180 : broken ? 3800 : 6500, t, 0.12);
    if (s === 0 || (s === 8 && (!broken || bar < 28))) kick(a, t, intro ? 0.46 : 0.72);
    if (chorus && (s === 4 || s === 12)) kick(a, t, 0.24);
    if (s === 6 || s === 14) {
      rim(a, t, intro ? 0.07 : 0.12);
      if (!intro && (!broken || bar % 2 === 0)) clap(a, t, chorus ? 0.055 : 0.04);
    }
    if (chorus && (s === 4 || s === 12)) clap(a, t, 0.028);
    if (s % 2 === 0 && (!broken || s % 4 === 2)) noiseHit(a, t, 0.045, intro ? 0.022 : 0.035, { ftype: 'highpass', freq: 5800, pan: s % 4 ? 0.35 : -0.3, dests });
    if (CLAVE.includes(step % 32)) drum(a, t, intro ? 0.025 : 0.045, { from: 1750, to: 1500, sweep: 0.005, dur: 0.035, type: 'triangle', pan: 0.3, dests });
    if (!intro && !broken && [2, 7, 10, 15].includes(s)) {
      drum(a, t, 0.045, { from: 570, to: 540, sweep: 0.01, dur: 0.11, type: 'square', pan: -0.25, dests });
      drum(a, t, 0.024, { from: 850, to: 800, sweep: 0.01, dur: 0.1, type: 'square', pan: -0.25, dests });
    }
    if ([3, 10, 13].includes(s) && (!broken || s === 10)) drum(a, t, intro ? 0.035 : 0.075, { from: s === 10 ? 320 : 400, to: s === 10 ? 155 : 205, sweep: 0.04, dur: 0.19, pan: -0.3, dests });
    if (s === 0) sub(a, t, root, intro ? 7.5 : 6.8, intro ? 0.26 : 0.43, ROOTS[(chord + 3) % 4] - root);
    if (!intro && !broken && [7, 10, 14].includes(s)) sub(a, t, root + (s === 7 ? 7 : s === 14 ? 12 : 0), s === 7 ? 2.6 : s === 10 ? 3.6 : 1.8, 0.32, s === 14 ? -12 : s === 10 ? 7 : -7);
    if (intro && s === 10) sub(a, t, root, 5.5, 0.18, 0);
    if (s === 0 && bar % 2 === 0) CHORDS[chord].forEach((n, i) => voice(a, t, n, a.spb * 31, 0.018, {
      type: 'triangle', unison: 2, spread: 9, attack: 0.4, release: 0.65, cutoff: intro ? 600 : 1100,
      pan: (i - 1.5) * 0.28, dests: [a.padBus],
    }));
    if ((intro && bar >= 4 && s === 10) || (!intro && !broken && [2, 6, 11, 14].includes(s)) || (broken && s === 2 && bar % 2 === 0)) brass(a, t, CHORDS[chord], intro ? 0.024 : chorus ? 0.055 : 0.04, intro);
    if (chorus) for (const [pos, n, length] of HOOK) if (step % 64 === pos) voice(a, t, n, a.spb * length * 0.92, 0.065, {
      type: 'sawtooth', unison: 2, spread: 7, attack: 0.012, release: 0.09, cutoff: 3200, cutoffEnd: 1500,
      vib: 6, vibDelay: 0.12, pan: 0.16, dests: [m.dry, m.echo],
    });
    if ((bar % 4 === 3 && s >= 12) || (bar === 31 && s >= 4)) {
      const v = bar === 31 ? 0.055 + s * 0.004 : 0.075;
      timbale(a, t, s % 2 === 0, v);
      if (bar === 31 && s >= 12) timbale(a, t + a.spb / 2, s % 2 !== 0, v * 0.7);
    }
    if (bar === 31 && s === 0) noiseHit(a, t, a.spb * 15.5, 0.065, { ftype: 'bandpass', freq: 450, freqEnd: 4500, q: 0.6, attack: a.spb * 14, dests });
  },
};
