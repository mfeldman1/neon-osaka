const voices = new WeakMap();
const chords = {
  Am: { bass: 45, notes: [57, 60, 64, 69] },
  F: { bass: 41, notes: [57, 60, 65, 69] },
  C: { bass: 36, notes: [55, 60, 64, 67] },
  G: { bass: 43, notes: [55, 59, 62, 67] },
  Dm: { bass: 38, notes: [57, 62, 65, 69] },
  E: { bass: 40, notes: [56, 59, 64, 68] },
};
const verse = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'E'];
const chorus = ['Dm', 'G', 'C', 'E', 'Am', 'F', 'Dm', 'E'];
const bridge = ['Dm', 'G', 'C', 'E', 'Dm', 'G', 'E', 'E'];
const melodies = {
  Am: [69, 72, 76, 76, 74, 72],
  F: [69, 72, 77, 76, 72, 69],
  C: [76, 74, 72, 71, 69, 67],
  G: [67, 69, 71, 74, 71, 67],
  Dm: [74, 72, 69, 69, 67, 65],
  E: [68, 71, 76, 74, 71, 68],
};
const melodySteps = [0, 3, 4, 8, 10, 12];
const melodyLengths = [3, 1, 4, 2, 2, 4];
const arpeggio = [0, 2, 1, 3, 2, 1, 3, 2];

export default {
  bpm: 136,
  bars: 32,
  setup(a) {
    if (voices.has(a)) return;
    const ctx = a.ctx;
    const guitarBus = ctx.createGain();
    const dry = ctx.createGain(); dry.gain.value = 0.8;
    guitarBus.connect(dry).connect(a.music);
    for (const [pan, delayTime, rate] of [[-0.8, 0.018, 0.37], [0.8, 0.025, 0.49]]) {
      const delay = ctx.createDelay(0.1); delay.delayTime.value = delayTime;
      const lfo = ctx.createOscillator(); lfo.frequency.value = rate;
      const depth = ctx.createGain(); depth.gain.value = 0.003;
      lfo.connect(depth).connect(delay.delayTime); lfo.start();
      const wet = ctx.createGain(); wet.gain.value = 0.22;
      const stereo = ctx.createStereoPanner(); stereo.pan.value = pan;
      guitarBus.connect(delay).connect(wet).connect(stereo).connect(a.music);
    }
    const room = ctx.createGain(); room.gain.value = 0.035;
    guitarBus.connect(room).connect(a.verbIn);
    const reedBus = ctx.createStereoPanner(); reedBus.pan.value = 0.08;
    reedBus.connect(a.music);
    const reedRoom = ctx.createGain(); reedRoom.gain.value = 0.045;
    reedBus.connect(reedRoom).connect(a.verbIn);
    voices.set(a, {
      guitar(t, note, volume) {
        const duration = a.spb * 4.5, filter = ctx.createBiquadFilter(), env = ctx.createGain();
        filter.type = 'lowpass'; filter.Q.value = 0.6;
        filter.frequency.setValueAtTime(4200, t); filter.frequency.exponentialRampToValueAtTime(850, t + duration);
        env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(volume, t + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        filter.connect(env).connect(guitarBus);
        for (const [type, detune, level] of [['triangle', -6, 0.7], ['sawtooth', 6, 0.3]]) {
          const osc = ctx.createOscillator(), mix = ctx.createGain();
          osc.type = type; osc.frequency.value = a.freq(note); osc.detune.value = detune;
          mix.gain.value = level; osc.connect(mix).connect(filter);
          osc.start(t); osc.stop(t + duration + 0.02);
        }
      },
      reed(t, note, duration, volume) {
        const filter = ctx.createBiquadFilter(), env = ctx.createGain();
        filter.type = 'lowpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
        env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(volume, t + 0.025);
        env.gain.setValueAtTime(volume * 0.85, t + duration * 0.65);
        env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
        filter.connect(env).connect(reedBus);
        const vibrato = ctx.createOscillator(), depth = ctx.createGain();
        vibrato.frequency.value = 5.3;
        depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(7, t + Math.min(0.18, duration * 0.6));
        vibrato.connect(depth); vibrato.start(t); vibrato.stop(t + duration + 0.02);
        for (const [type, detune, level] of [['square', -5, 0.6], ['sawtooth', 5, 0.4]]) {
          const osc = ctx.createOscillator(), mix = ctx.createGain();
          osc.type = type; osc.frequency.value = a.freq(note); osc.detune.value = detune;
          mix.gain.value = level; depth.connect(osc.detune); osc.connect(mix).connect(filter);
          osc.start(t); osc.stop(t + duration + 0.02);
        }
      },
      tom(t, note, volume) {
        const osc = ctx.createOscillator(), env = ctx.createGain(), f = a.freq(note);
        osc.frequency.setValueAtTime(f * 1.7, t); osc.frequency.exponentialRampToValueAtTime(f, t + 0.055);
        osc.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.24);
        env.gain.setValueAtTime(volume, t); env.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(env).connect(a.music); osc.start(t); osc.stop(t + 0.3);
        a.noise(t, 0.06, volume * 0.12, 'bandpass', 1400);
      },
    });
  },
  step(a, t, step) {
    const local = step % (32 * 16), bar = Math.floor(local / 16), st = local % 16;
    const section = Math.floor(bar / 8), sb = bar % 8, spb = a.spb, voice = voices.get(a);
    const name = (section === 2 ? chorus : section === 3 ? bridge : verse)[sb], chord = chords[name];
    const full = section === 1 || section === 2, rising = section === 0 && sb >= 4;
    const fill = sb === 7 && st >= 10;
    if ((full || rising) ? st % 4 === 0 : st === 0 || st === 8 && (section === 0 || sb >= 4)) {
      a.kick(t); a.duck(t);
    }
    if ((full || rising) && (st === 4 || st === 12)) {
      a.snare(t);
      a.synth(t, 50, 0.12, 0.045, { type: 'triangle', cutoff: 700 });
      if (section === 2) a.clap(t, 0.035);
    }
    if (st % 2 === 0 && (section !== 3 || sb >= 4)) a.hat(t, st % 4 === 0 ? 0.027 : 0.018);
    if (section === 2 && st % 4 === 3) a.hat(t, 0.012);
    if (fill && [10, 12, 14, 15].includes(st)) voice.tom(t, [57, 53, 48, 43][[10, 12, 14, 15].indexOf(st)], 0.14);
    if ((full || rising) ? st % 2 === 0 : st === 0 || st === 8) {
      const note = chord.bass + (full && st === 14 ? 12 : 0);
      a.bass(t, note, spb * (full || rising ? 1.6 : 6), section === 3 ? 0.06 : 0.10);
    }
    if (st === 0) a.pad(t, chord.notes, spb * 16, section === 2 ? 0.012 : section === 3 ? 0.011 : 0.007);
    if (section !== 3 && st % 2 === 0) {
      voice.guitar(t, chord.notes[arpeggio[st / 2]] + (section === 2 && st % 4 === 2 ? 12 : 0), section === 2 ? 0.13 : 0.10);
    } else if (section === 3 && st % 8 === 0) voice.guitar(t, chord.notes[st / 8], 0.065);
    if ((section === 0 || section === 3) && [0, 6, 10].includes(st)) {
      a.bell(t, chord.notes[[0, 6, 10].indexOf(st) + 1] + 12, 0.035);
    } else if (section === 2 && (st === 0 || st === 10)) a.bell(t, chord.notes[st === 0 ? 2 : 3] + 12, 0.025);
    if (full && (section === 2 || sb >= 2)) {
      const i = melodySteps.indexOf(st);
      if (i >= 0) voice.reed(t, melodies[name][i], spb * melodyLengths[i] * 0.94, section === 2 ? 0.075 : 0.055);
    }
  },
};
