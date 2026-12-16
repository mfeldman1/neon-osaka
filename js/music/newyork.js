const harmony = [
  { root: 33, chord: [55, 59, 60, 64, 71] },
  { root: 38, chord: [53, 57, 60, 64, 69] },
  { root: 43, chord: [53, 59, 64, 69] },
  { root: 36, chord: [52, 59, 62, 67] },
  { root: 41, chord: [52, 57, 60, 67] },
  { root: 35, chord: [57, 62, 65, 69] },
  { root: 40, chord: [56, 62, 65, 72] },
  { root: 33, chord: [55, 60, 62, 67] },
];

export default {
  bpm: 92,
  bars: 32,
  setup(a) {
    const ctx = a.ctx;
    const dust = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = dust.getChannelData(0);
    let seed = 0x4e5943, low = 0;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < data.length; i++) {
      const n = random() * 2 - 1;
      low += (n - low) * 0.2;
      data[i] = low * 0.75 + (random() > 0.9992 ? n * 0.9 : 0);
    }
    const noise = (t, duration, volume, frequency, type = 'bandpass', buffer = a.noiseBuf) => {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      source.buffer = buffer; source.loop = true;
      filter.type = type; filter.frequency.value = frequency; filter.Q.value = 0.65;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      source.connect(filter).connect(gain).connect(a.music);
      source.start(t, random() * 0.5); source.stop(t + duration + 0.01);
    };
    const tone = (t, frequency, duration, volume, end = frequency) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.setValueAtTime(frequency, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + Math.min(0.08, duration));
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(a.music); osc.start(t); osc.stop(t + duration + 0.01);
    };
    a.newyorkVoices = {
      kick(t, volume = 1) {
        tone(t, 112, 0.29, 0.85 * volume, 51);
        noise(t, 0.035, 0.1 * volume, 850, 'lowpass', dust);
      },
      snare(t, volume = 1) {
        tone(t, 185, 0.1, 0.16 * volume, 150);
        noise(t, 0.16, 0.34 * volume, 2100);
        noise(t + 0.009, 0.09, 0.17 * volume, 3600, 'highpass', dust);
      },
      hat(t, volume, open = false) { noise(t, open ? 0.19 : 0.045, volume, 6500, 'highpass'); },
      bass(t, note, duration) {
        const f = a.freq(note);
        for (const [partial, volume, decay] of [[1, 0.32, 1], [2, 0.09, 0.65], [3, 0.035, 0.35]]) tone(t, f * partial, duration * decay, volume);
        noise(t, 0.025, 0.025, 900, 'lowpass', dust);
      },
      rhodes(t, notes, duration, volume = 1) {
        for (let i = 0; i < notes.length; i++) {
          const start = t + i * 0.004, f = a.freq(notes[i]);
          const carrier = ctx.createOscillator(), mod = ctx.createOscillator();
          const depth = ctx.createGain(), gain = ctx.createGain(), pan = ctx.createStereoPanner();
          carrier.frequency.value = f; mod.frequency.value = f * 2;
          depth.gain.setValueAtTime(f * 1.1, start);
          depth.gain.exponentialRampToValueAtTime(f * 0.025, start + 0.32);
          mod.connect(depth).connect(carrier.frequency);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.linearRampToValueAtTime(0.075 * volume, start + 0.009);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
          pan.pan.value = (i / Math.max(1, notes.length - 1) - 0.5) * 0.65;
          carrier.connect(gain).connect(pan); pan.connect(a.music); pan.connect(a.verbIn);
          carrier.start(start); mod.start(start);
          carrier.stop(start + duration + 0.02); mod.stop(start + duration + 0.02);
        }
      },
      horns(t, notes, duration) {
        for (const note of notes) for (const detune of [-6, 6]) a.synth(t, note, duration, 0.028, {
          type: 'sawtooth', attack: 0.025, release: 0.09, cutoff: 1900, q: 0.6, detune,
        });
      },
      dust(t) { noise(t, a.spb * 4.5, 0.012, 3400, 'lowpass', dust); },
    };
  },
  step(a, t, step) {
    const position = step % (32 * 16), bar = Math.floor(position / 16), s = position % 16;
    const intro = bar < 4, breakdown = bar >= 20 && bar < 24;
    const chorus = (bar >= 8 && bar < 20) || bar >= 28;
    const h = harmony[bar % harmony.length], v = a.newyorkVoices, beat = a.spb * 4;
    const swung = t + (s % 2 ? a.spb * 0.2 : 0);
    if (s % 4 === 0) v.dust(t);
    if (s === 0 || (!intro && !breakdown && [6, 10].includes(s)) || (bar % 2 === 1 && !breakdown && s === 14)) v.kick(swung, s === 0 ? 1 : 0.8);
    if ([4, 12].includes(s) && (!intro || bar >= 2) && (!breakdown || s === 12)) v.snare(t + 0.012);
    if (!intro && !breakdown && bar % 2 === 1 && s === 15) v.snare(swung, 0.18);
    if ((!breakdown && (!intro || s % 2 === 0)) || s % 4 === 2) v.hat(swung, s % 2 ? 0.035 : 0.06, !intro && s === 14);
    if (s % 4 === 0 && (!intro || s === 0) && (!breakdown || s % 8 === 0)) {
      const next = harmony[(bar + 1) % harmony.length].root;
      const walk = [h.root, h.root + 7, h.root + (bar === 6 ? 4 : 3), next - 1];
      v.bass(t, walk[s / 4], beat * 0.85);
    }
    if (s === 0 || (s === 10 && !intro) || (s === 14 && bar % 2 === 1 && !breakdown)) v.rhodes(swung, h.chord, beat * (s === 0 ? 2.5 : 1.2), breakdown ? 0.85 : 1);
    if (chorus && [2, 7, 10].includes(s)) {
      const top = h.chord.slice(-3).map(n => n + (bar % 4 === 3 ? 12 : 0));
      v.horns(swung, top, a.spb * (s === 10 ? 3 : 1.4));
    }
    if (bar % 8 === 7 && !breakdown && [13, 15].includes(s)) v.hat(swung, 0.08);
  },
};
