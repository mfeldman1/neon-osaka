// ST PETERSBURG — cold river light, picked strings and a drum machine.
import { once, voice, noiseHit, drum, delaySend } from './kit.js';

const FORM = 'IIIIVVVVVVVVCCCCCCCCBBBBFFFFFFFF';
// Am–F–C–G: i–VI–III–VII, with close guitar voicings.
const CHORDS = [
  { bass: 33, strings: [57, 60, 64, 69], hook: [76, 76, 74, 72] },
  { bass: 29, strings: [57, 60, 65, 69], hook: [72, 72, 69, 72] },
  { bass: 36, strings: [55, 60, 64, 67], hook: [76, 79, 76, 74] },
  { bass: 31, strings: [55, 59, 62, 67], hook: [74, 71, 69, 71] },
];
const PICK = [0, 2, 1, 3, 2, 1, 3, 2];

function guitarBus(a) {
  return once(a, 'spb-guitar', () => {
    const ctx = a.ctx, input = ctx.createGain(), hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 240;
    input.connect(hp); hp.connect(a.music);
    const room = ctx.createGain(); room.gain.value = 0.3;
    hp.connect(room); room.connect(a.verbIn);
    room.connect(delaySend(a, 'spb-pick', 3, 0.26, 2900, 0.35));
    for (const [pan, rate, phase] of [[-0.7, 0.71, 0.018], [0.7, 0.93, 0.025]]) {
      const d = ctx.createDelay(0.1), lfo = ctx.createOscillator(), depth = ctx.createGain();
      const wet = ctx.createGain(), p = ctx.createStereoPanner();
      d.delayTime.value = phase; lfo.frequency.value = rate; depth.gain.value = 0.003;
      lfo.connect(depth).connect(d.delayTime); wet.gain.value = 0.38; p.pan.value = pan;
      hp.connect(d).connect(wet).connect(p).connect(a.music); lfo.start();
    }
    return input;
  });
}

function guitar(a, t, note, vol) {
  const { buf, rate } = a.ks('koto', note);
  const s = a.ctx.createBufferSource(), lp = a.ctx.createBiquadFilter(), g = a.ctx.createGain();
  s.buffer = buf; s.playbackRate.value = rate;
  lp.type = 'lowpass'; lp.frequency.value = 4100;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a.spb * 5);
  s.connect(lp).connect(g).connect(guitarBus(a)); s.start(t); s.stop(t + a.spb * 5.1);
}

function bass(a, t, note, length, accent) {
  voice(a, t, note, length, accent ? 0.21 : 0.16, {
    type: 'sawtooth', attack: 0.003, decay: 0.09, sustain: 0.55, release: 0.035,
    cutoff: accent ? 1700 : 1050, cutoffEnd: 260, filterTime: 0.14, q: 1.7,
  });
  voice(a, t, note, length, 0.09, { type: 'triangle', attack: 0.004, release: 0.04, cutoff: 550 });
}

function snare(a, t, vol) {
  drum(a, t, vol * 0.52, { from: 245, to: 170, sweep: 0.035, dur: 0.105, type: 'triangle' });
  noiseHit(a, t, 0.13, vol, { ftype: 'bandpass', freq: 2300, q: 0.65 });
  for (let i = 0; i < 3; i++) noiseHit(a, t + i * 0.009, 0.055, vol * 0.23, { ftype: 'bandpass', freq: 1350 });
}

function balalaika(a, t, note, vol, pan) {
  const dests = [a.music, delaySend(a, 'spb-tremolo', 3, 0.2, 3700, -0.35)];
  voice(a, t, note, a.spb * 0.85, vol, {
    type: 'triangle', unison: 2, spread: 5, attack: 0.001, decay: 0.035,
    sustain: 0.15, release: 0.045, cutoff: 6800, pan, dests,
  });
  voice(a, t, note + 12, 0.055, vol * 0.25, {
    type: 'sawtooth', attack: 0.001, release: 0.045, cutoff: 4300, cutoffEnd: 900, filterTime: 0.05, pan, dests,
  });
}

function bayan(a, t, notes, length, vol) {
  for (const note of notes) {
    for (const [type, detune, pan] of [['square', -6, -0.3], ['sawtooth', 6, 0.3]]) {
      voice(a, t, note, length, vol, {
        type, detune, attack: 0.06, release: 0.14, ftype: 'bandpass', cutoff: 1250, q: 0.8,
        vib: 7, vibRate: 4.8, vibDelay: 0.1, pan, dests: [a.padBus],
      });
    }
  }
}

export default {
  bpm: 128,
  bars: 32,
  setup(a) { guitarBus(a); delaySend(a, 'spb-tremolo', 3, 0.2, 3700, -0.35); },
  step(a, t, step) {
    const st = step % 16, bar = Math.floor(step / 16) % 32, sec = FORM[bar];
    const ch = CHORDS[bar % 4], chorus = sec === 'C' || sec === 'F', intro = sec === 'I', brk = sec === 'B';
    const spb = a.spb, fill = [3, 11, 19, 23, 31].includes(bar);

    // A dry, gated backbeat stays in front of the wet guitar.
    if ((brk ? st === 0 : intro && bar < 2 ? st % 8 === 0 : st % 4 === 0)) {
      drum(a, t, 0.64, { from: 165, to: 47, sweep: 0.055, dur: 0.26 });
      noiseHit(a, t, 0.012, 0.07, { ftype: 'highpass', freq: 3100 });
      a.duck(t);
    }
    if ((!intro || bar >= 2) && (brk ? st === 8 : st === 4 || st === 12)) snare(a, t, chorus ? 0.29 : 0.23);
    if (!brk || st % 2 === 0) noiseHit(a, t, st === 14 && !intro ? 0.13 : 0.035,
      st % 4 === 2 ? 0.045 : st % 2 ? 0.018 : 0.028,
      { ftype: 'highpass', freq: 8200, pan: 0.25 });
    if (fill && st >= 14) snare(a, t, 0.1 + (st - 14) * 0.055);
    if (chorus && st === 0 && bar % 4 === 0) noiseHit(a, t, 0.7, 0.065, { ftype: 'highpass', freq: 5400, pan: -0.3 });

    if (st % 2 === 0 && (!brk || st % 4 === 0)) {
      const n = ch.strings[PICK[st / 2]] + 12;
      guitar(a, t, n, chorus ? 0.29 : 0.25);
      if (chorus && st % 4 === 0) guitar(a, t + 0.008, ch.strings[1] + 12, 0.14);
    }
    if (brk && st === 0) bayan(a, t, ch.strings, spb * 15.5, 0.022);
    if (chorus && (st === 0 || st === 8)) bayan(a, t, ch.strings, spb * 7.4, 0.021);

    if (brk) {
      if (st === 0 || st === 10) bass(a, t, ch.bass, spb * (st ? 5 : 8), true);
    } else if ((!intro || bar >= 2) && (st % 2 === 0 || (chorus && st === 15))) {
      const note = st === 14 ? ch.bass + 7 : st === 15 ? CHORDS[(bar + 1) % 4].bass : ch.bass;
      bass(a, t, note, spb * (st === 15 ? 0.8 : 1.65), st % 4 === 0);
    }

    if (chorus) {
      const note = ch.hook[Math.floor(st / 4)];
      balalaika(a, t, note, st % 4 === 0 ? 0.07 : 0.046, -0.2);
      if (sec === 'F' && st >= 8) balalaika(a, t + spb * 0.5, note, 0.027, 0.3);
    } else if ((sec === 'V' && bar % 4 === 3 && st >= 8) || (brk && st % 4 === 0)) {
      balalaika(a, t, ch.hook[Math.floor(st / 4)], 0.04, -0.2);
    }
  },
};
