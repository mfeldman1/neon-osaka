const instruments = new WeakMap();
const progression = [
  { root: 31, chord: [55, 59, 62, 69], sus: [55, 60, 62, 69] },
  { root: 38, chord: [54, 57, 62, 67], sus: [55, 57, 62, 69] },
  { root: 40, chord: [55, 59, 64, 66], sus: [57, 59, 64, 67] },
  { root: 36, chord: [55, 60, 64, 67], sus: [55, 60, 65, 67] },
];
const melody = [
  [74, null, 71, null, 69, null, 67, 69, null, 71, null, 74, 76, null, 74, null],
  [74, null, null, 69, 66, null, 69, null, 74, null, 76, null, 74, 69, null, 67],
  [71, null, 74, null, 76, null, null, 78, 76, null, 74, null, 71, null, 67, null],
  [72, null, 71, null, 67, null, 64, null, 67, null, 69, 71, 72, null, 74, null],
];

export default {
  bpm: 132,
  bars: 32,
  setup(a) {
    const ctx = a.ctx, guitar = ctx.createGain(), highpass = ctx.createBiquadFilter();
    guitar.gain.value = 0.9; highpass.type = 'highpass'; highpass.frequency.value = 170;
    guitar.connect(highpass).connect(a.music);
    const send = ctx.createGain(); send.gain.value = 0.18; highpass.connect(send).connect(a.verbIn);
    const chorus = ctx.createDelay(0.1), wet = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
    chorus.delayTime.value = 0.021; wet.gain.value = 0.24;
    lfo.frequency.value = 0.27; depth.gain.value = 0.0035;
    lfo.connect(depth).connect(chorus.delayTime); lfo.start();
    highpass.connect(chorus).connect(wet).connect(a.music);

    function jangle(t, note, volume, muted = false) {
      const filter = ctx.createBiquadFilter(), envelope = ctx.createGain(), pan = ctx.createStereoPanner();
      const duration = muted ? 0.28 : 1.15;
      filter.type = 'lowpass'; filter.Q.value = 0.6;
      filter.frequency.setValueAtTime(muted ? 2800 : 6500, t);
      filter.frequency.exponentialRampToValueAtTime(muted ? 700 : 1800, t + duration * 0.8);
      envelope.gain.setValueAtTime(0, t); envelope.gain.linearRampToValueAtTime(volume, t + 0.003);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      pan.pan.value = note % 2 ? -0.38 : 0.38;
      filter.connect(envelope).connect(pan).connect(guitar);
      let ended = 0;
      for (const [octave, detune, level] of [[0, -5, 0.5], [0, 5, 0.5], [12, -3, 0.24], [12, 3, 0.24]]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = octave ? 'triangle' : 'sawtooth'; osc.frequency.value = a.freq(note + octave); osc.detune.value = detune;
        gain.gain.value = level; osc.connect(gain).connect(filter);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); if (++ended === 4) { filter.disconnect(); envelope.disconnect(); pan.disconnect(); } };
        osc.start(t); osc.stop(t + duration + 0.02);
      }
    }

    function bass(t, note, duration, volume, soft = false) {
      const filter = ctx.createBiquadFilter(), envelope = ctx.createGain();
      filter.type = 'lowpass'; filter.Q.value = 0.7;
      filter.frequency.setValueAtTime(soft ? 300 : 950, t); filter.frequency.exponentialRampToValueAtTime(160, t + 0.15);
      envelope.gain.setValueAtTime(0, t); envelope.gain.linearRampToValueAtTime(volume, t + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      filter.connect(envelope).connect(a.music);
      let ended = 0;
      for (const [harmonic, level] of [[1, 1], [2, 0.3], [3, 0.12]]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.value = a.freq(note) * harmonic; gain.gain.value = level;
        osc.connect(gain).connect(filter); osc.start(t); osc.stop(t + duration + 0.02);
        osc.onended = () => { osc.disconnect(); gain.disconnect(); if (++ended === 3) { filter.disconnect(); envelope.disconnect(); } };
      }
    }
    instruments.set(a, { jangle, bass });
  },
  step(a, t, step) {
    const local = step % (32 * 16), bar = Math.floor(local / 16), st = local % 16;
    const intro = bar < 4, chorus = bar >= 12 && bar < 24, breakdown = bar >= 24 && bar < 28;
    const chordIndex = breakdown ? [3, 0, 1, 1][bar % 4] : bar % 4;
    const ch = progression[chordIndex], { jangle, bass } = instruments.get(a);
    const swung = t + (st % 2 ? a.spb * 0.19 : 0);

    if (!breakdown && (!intro || bar >= 2)) {
      if (st === 0 || st === 7 || (!intro && st === 10 && bar % 2 === 1) || (chorus && st === 14 && bar % 4 === 3)) {
        a.kick(swung); a.duck(swung);
      }
      if (st === 4 || st === 12) { a.snare(t); a.clap(t + 0.009, chorus ? 0.14 : 0.1); }
      if (st % 2 === 0 || (!intro && [3, 7, 11, 15].includes(st))) a.hat(swung, st % 4 === 2 ? 0.045 : 0.022);
      if (!intro && [6, 13].includes(st)) {
        a.synth(swung, 85, 0.045, 0.075, { type: 'square', attack: 0.001, release: 0.04, cutoff: 2500 });
        a.noise(swung, 0.035, 0.045, 'bandpass', 2100);
      }
      if (st === 14 && chorus) a.noise(t, 0.16, 0.035, 'highpass', 6500);
    } else if (intro && st % 4 === 2) a.hat(swung, 0.018);
    if (breakdown && bar >= 26 && st % 4 === 2) a.hat(swung, 0.024);
    if (bar === 27 && [12, 14, 15].includes(st)) a.clap(swung, 0.055 + (st - 12) * 0.015);

    if (intro || breakdown) {
      if (st === 0 || st === 10) bass(swung, ch.root, a.spb * 9, 0.23, true);
    } else {
      const pattern = { 0: [0, 2.7], 3: [0, 1.3], 7: [12, 1.6], 10: [0, 2.7], 14: [7, 1.4] };
      if (pattern[st]) { const [offset, length] = pattern[st]; bass(swung, ch.root + offset, a.spb * length, chorus ? 0.34 : 0.3); }
    }
    if (st === 0 && (intro || breakdown || chorus && bar % 2 === 0)) a.pad(t, ch.chord, a.spb * 16, breakdown ? 0.012 : 0.009);
    if (intro || breakdown) {
      if (st % 4 === 0) jangle(t, ch.chord[(st / 4 + bar) % 4], breakdown ? 0.1 : 0.16, breakdown);
    } else if ([0, 6, 10, 15].includes(st)) {
      const sus = st === 15 ? ch.sus : ch.chord;
      sus.forEach((n, i) => jangle(swung + i * 0.008, n, chorus ? 0.12 : 0.095, st !== 0));
    }
    if (chorus) {
      const note = melody[chordIndex][st];
      if (note !== null) jangle(swung, note + (bar >= 20 && st === 12 ? 12 : 0), 0.24);
    }
    if (!intro && !breakdown && st === 2 && bar % 2 === 0) ch.chord.slice(0, 3).forEach(n => {
      a.synth(t, n - 12, a.spb * 2.4, 0.025, { type: 'triangle', attack: 0.008, release: 0.18, cutoff: 1600, dest: a.padBus });
    });
  },
};
