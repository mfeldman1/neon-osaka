const voices = new WeakMap();
const HICAZ = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81];
const RIFF = [62, null, 62, 63, 66, null, 67, 66, 63, null, 62, 57, 60, 63, 62, null];
const MELODY = [
  [74, null, 75, 78, 79, null, 78, 75, 74, null, 72, 70, 69, 70, 72, null],
  [69, null, 70, 72, 74, null, 72, 70, 69, null, 67, 66, 63, 66, 67, null],
  [78, null, 79, 81, 79, 78, 75, null, 74, null, 75, 78, 79, null, 78, 75],
  [74, null, 72, 70, 69, null, 67, 66, 63, 66, 63, null, 62, null, null, null],
];

function stringSample(a, state, note) {
  if (state.strings.has(note)) return state.strings.get(note);
  const sr = a.ctx.sampleRate, frequency = a.freq(note);
  const period = Math.max(3, Math.floor(sr / frequency - 0.28));
  const excitation = new Float32Array(period), ring = new Float32Array(period);
  for (let i = 0; i < period; i++) excitation[i] = Math.random() * 2 - 1;
  const pick = Math.max(1, Math.floor(period * 0.19));
  for (let i = 0; i < period; i++) ring[i] = (excitation[i] - excitation[(i + pick) % period]) * 0.5;
  const buffer = a.ctx.createBuffer(1, Math.ceil(sr * 2.2), sr), data = buffer.getChannelData(0);
  let index = 0, peak = 0;
  for (let i = 0; i < data.length; i++) {
    const value = ring[index];
    data[i] = Math.tanh(value * 1.7);
    ring[index] = 0.996 * (value * 0.72 + ring[(index + 1) % period] * 0.28);
    index = (index + 1) % period;
    peak = Math.max(peak, Math.abs(data[i]));
  }
  for (let i = 0; i < data.length; i++) data[i] *= 0.75 / Math.max(peak, 0.001);
  const sample = { buffer, rate: frequency / (sr / (period + 0.28)) };
  state.strings.set(note, sample);
  return sample;
}

function saz(a, t, note, volume, duration, slide = false) {
  const state = voices.get(a), ctx = a.ctx, sample = stringSample(a, state, note);
  for (const [cents, pan] of [[-6, -0.23], [6, 0.23]]) {
    const source = ctx.createBufferSource(), gain = ctx.createGain(), panner = ctx.createStereoPanner();
    source.buffer = sample.buffer;
    const rate = sample.rate * Math.pow(2, cents / 1200);
    source.playbackRate.setValueAtTime(rate * (slide ? Math.pow(2, -1 / 12) : 1), t);
    if (slide) source.playbackRate.exponentialRampToValueAtTime(rate, t + 0.045);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume * 0.6, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(volume * 0.2, t + Math.min(duration * 0.65, 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    panner.pan.value = pan;
    source.connect(gain).connect(panner).connect(state.lead);
    source.start(t, cents > 0 ? 0.002 : 0); source.stop(t + duration + 0.03);
  }
}

function bass(a, t, note, duration, volume) {
  const ctx = a.ctx, state = voices.get(a), osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(a.freq(note) * 0.97, t);
  osc.frequency.exponentialRampToValueAtTime(a.freq(note), t + 0.025);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(volume, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(volume * 0.7, t + duration * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(state.fuzz); osc.start(t); osc.stop(t + duration + 0.02);
}

function darbuka(a, t, hit, volume) {
  const ctx = a.ctx, state = voices.get(a), osc = ctx.createOscillator(), gain = ctx.createGain();
  const doum = hit === 'd', tek = hit === 't', decay = doum ? 0.25 : tek ? 0.095 : 0.055;
  osc.frequency.setValueAtTime(doum ? 185 : tek ? 690 : 1100, t);
  osc.frequency.exponentialRampToValueAtTime(doum ? 78 : tek ? 350 : 630, t + decay * 0.5);
  gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(gain).connect(state.drum); osc.start(t); osc.stop(t + decay + 0.02);
  a.noise(t, doum ? 0.035 : decay * 0.75, volume * (doum ? 0.3 : 0.75), 'bandpass', doum ? 1100 : tek ? 2800 : 4400, state.drum);
}

function organ(a, t, notes, duration, volume) {
  const ctx = a.ctx, state = voices.get(a), gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(volume, t + 0.035);
  gain.gain.setValueAtTime(volume * 0.8, t + duration - 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  gain.connect(state.organ);
  for (const note of notes) {
    const osc = ctx.createOscillator(); osc.setPeriodicWave(state.reeds); osc.frequency.value = a.freq(note);
    osc.detune.value = note % 2 ? -3 : 3;
    osc.connect(gain); osc.start(t); osc.stop(t + duration + 0.03);
  }
}

export default {
  bpm: 124,
  bars: 32,
  setup(a) {
    const ctx = a.ctx;
    const lead = ctx.createBiquadFilter(); lead.type = 'peaking'; lead.frequency.value = 2400; lead.Q.value = 0.7; lead.gain.value = 4;
    const treble = ctx.createBiquadFilter(); treble.type = 'lowpass'; treble.frequency.value = 6400;
    const send = ctx.createGain(); send.gain.value = 0.17;
    lead.connect(treble).connect(a.music); treble.connect(send); send.connect(a.verbIn); send.connect(a.musicDelay);
    const fuzz = ctx.createWaveShaper(), curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(5 * (i * 2 / (curve.length - 1) - 1)) * 0.45;
    fuzz.curve = curve; fuzz.oversample = '2x';
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 1150; low.Q.value = 0.6;
    const bassLevel = ctx.createGain(); bassLevel.gain.value = 0.72;
    fuzz.connect(low).connect(bassLevel).connect(a.music);
    const drum = ctx.createGain(); drum.gain.value = 0.9; drum.connect(a.music);
    const organBus = ctx.createBiquadFilter(); organBus.type = 'lowpass'; organBus.frequency.value = 2900; organBus.connect(a.padBus);
    const reeds = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.45, 0.32, 0.12, 0.18, 0.08, 0.07, 0.03]));
    voices.set(a, { lead, fuzz, drum, organ: organBus, reeds, strings: new Map() });
  },
  step(a, t, step) {
    const s = ((step % 512) + 512) % 512, bar = Math.floor(s / 16), beat = s % 16;
    const intro = bar < 4, solo = bar >= 20 && bar < 24, chorus = bar >= 12 && bar < 20 || bar >= 28;
    const sixteenth = a.spb;
    if (solo) {
      const cross = s % 18;
      if ([0, 4, 10].includes(cross)) darbuka(a, t, 'd', 0.28);
      if ([2, 6, 8, 12, 15, 17].includes(cross)) darbuka(a, t, cross % 3 ? 'k' : 't', 0.17);
      if (beat === 0 && bar % 2 === 0) {
        organ(a, t, [50, 57, 62], sixteenth * 31, 0.025);
        saz(a, t, 62, 0.35, 1.6, true);
      }
      if (bar === 23 && beat >= 12) darbuka(a, t, beat % 2 ? 'k' : 't', 0.2);
      return;
    }
    const percussion = { 0: 'd', 3: 'k', 6: 't', 8: 'd', 10: 't', 13: 'k', 15: 't' };
    if (percussion[beat]) darbuka(a, t, percussion[beat], beat % 8 === 0 ? 0.25 : 0.13);
    if (!intro) {
      if ([0, 6, 8].includes(beat) || chorus && beat === 14) { a.kick(t); a.duck(t); }
      if (beat === 4 || beat === 12) a.snare(t);
      if (beat % 2 === 0 || chorus && beat === 15) a.hat(t, beat % 4 === 0 ? 0.065 : 0.04);
      if (bar % 4 === 3 && beat >= 14) darbuka(a, t + sixteenth * 0.5, 'k', 0.12);
      const bassNotes = [38, null, 38, 50, null, null, 45, null, 38, null, 39, null, 42, null, 39, null];
      if (bassNotes[beat] != null) bass(a, t, bassNotes[beat], sixteenth * (beat % 4 === 0 ? 1.8 : 0.85), 0.19);
      if (beat === 0) organ(a, t, bar % 4 === 3 ? [55, 60, 63] : [50, 57, 66], sixteenth * 13, chorus ? 0.047 : 0.03);
    }
    const phrase = chorus ? MELODY[(bar - 12 + 16) % 4] : RIFF;
    const note = phrase[beat];
    if (note != null && (!intro || beat % 2 === 0 || bar >= 2)) {
      const duration = sixteenth * (phrase[(beat + 1) % 16] == null ? 2.8 : 1.4);
      saz(a, t, note, chorus ? 0.58 : 0.46, duration, beat === 0 || beat === 6);
      if (beat === 6 && bar % 2 === 1) {
        const next = HICAZ[Math.min(HICAZ.length - 1, HICAZ.indexOf(note) + 1)];
        saz(a, t + sixteenth * 0.45, next, 0.32, sixteenth * 0.55);
        saz(a, t + sixteenth * 0.8, note, 0.28, sixteenth);
      }
    }
  },
};
