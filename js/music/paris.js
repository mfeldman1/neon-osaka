// PARIS — "Nuit Haussmann": French-touch filtered house (124 BPM, A minor) with an
// accordion-musette hook. Sidechained disco octave bass, chopped saw chords
// through a sweeping low-pass, four-on-the-floor; 32 bars: intro / groove /
// chorus / break.
const BPM = 124;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = [
  [57, 60, 64, 67, 71], // Am9
  [57, 60, 62, 65, 69], // Dm9
  [55, 59, 62, 65, 69], // G13
  [55, 59, 60, 64, 67], // Cmaj7
  [53, 57, 60, 64, 67], // Fmaj7
  [53, 57, 60, 62, 65], // Dm7
  [56, 59, 62, 64, 65], // E7b9
  [56, 59, 62, 64, 68], // E7
];
const ROOTS = [33, 38, 31, 36, 29, 38, 28, 28];
// accordion hook: [step, midi, len] per bar of the 8-bar cycle (A harmonic minor with chromatic musette turns)
const HOOK = [
  [[0, 76, 2], [2, 81, 2], [4, 80, 1], [5, 81, 1], [6, 84, 2], [8, 83, 2], [10, 81, 2], [12, 76, 4]],
  [[0, 77, 2], [2, 81, 2], [4, 80, 1], [5, 81, 1], [6, 86, 2], [8, 84, 2], [10, 81, 2], [12, 77, 4]],
  [[0, 74, 2], [2, 79, 2], [4, 78, 1], [5, 79, 1], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 77, 2], [14, 74, 2]],
  [[0, 76, 3], [3, 79, 1], [4, 84, 4], [8, 83, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 81, 2], [2, 84, 2], [4, 83, 1], [5, 84, 1], [6, 81, 2], [8, 77, 2], [10, 81, 2], [12, 84, 4]],
  [[0, 86, 2], [2, 84, 2], [4, 81, 2], [6, 77, 2], [8, 76, 1], [9, 77, 1], [10, 81, 2], [12, 86, 4]],
  [[0, 83, 2], [2, 80, 2], [4, 76, 2], [6, 80, 2], [8, 83, 2], [10, 86, 2], [12, 84, 2], [14, 83, 2]],
  [[0, 80, 4], [4, 81, 1], [5, 83, 1], [6, 84, 1], [7, 86, 1], [8, 88, 6]],
];
const STABS = [0, 3, 6, 10, 12, 14];   // chopped chord rhythm (French-touch syncopation)
const BASS = [[0, 0], [2, 12], [3, 0], [4, 0], [6, 12], [8, 0], [10, 12], [11, 0], [12, 0], [14, 12], [15, 7]];

function accordion(a, t, note, dur, vol) {
  const c = a.ctx, f = mtof(note), g = c.createGain(), bp = c.createBiquadFilter(), lp = c.createBiquadFilter();
  bp.type = 'peaking'; bp.frequency.value = 1400; bp.Q.value = 1.1; bp.gain.value = 7;
  lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.4;
  const end = t + dur;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.025); g.gain.setValueAtTime(vol * 0.92, Math.max(t + 0.03, end - 0.05)); g.gain.linearRampToValueAtTime(0.0001, end + 0.07);
  // musette tuning: three reeds — one in tune, one sharp, one flat — beating against each other
  const reeds = [[0, 'sawtooth', 0.55], [15, 'sawtooth', 0.45], [-11, 'square', 0.22], [-1200, 'square', 0.18]];
  for (const [cents, type, lvl] of reeds) {
    const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; og.gain.value = lvl;
    o.connect(og).connect(bp); o.start(t); o.stop(end + 0.1);
  }
  bp.connect(lp).connect(g); g.connect(a.music); g.connect(a.verbIn);
  if (a.musicDelay) { const s = c.createGain(); s.gain.value = 0.25; g.connect(s).connect(a.musicDelay); }
}

function stab(a, t, notes, dur, vol) {
  const c = a.ctx, g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.3);
  g.connect(a.__paris.filt);
  for (const n of notes) for (const d of [-9, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = d; o.connect(g); o.start(t); o.stop(t + dur * 2 + 0.1); }
}

function discoBass(a, t, note, dur, vol) {
  const c = a.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = mtof(note); o2.frequency.value = mtof(note) * 0.5;
  f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(260, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.05);
  const g2 = c.createGain(); g2.gain.value = 0.6; o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(a.__paris.bus);
  o.start(t); o2.start(t); o.stop(t + dur + 0.08); o2.stop(t + dur + 0.08);
}

function pump(a, t, depth = 0.22) {
  const g = a.__paris.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(depth, t + 0.008); g.setTargetAtTime(1, t + 0.03, 0.085);
}

export default {
  bpm: BPM,
  bars: 32,
  setup(a) {
    const c = a.ctx, bus = c.createGain(), filt = c.createBiquadFilter();
    bus.gain.value = 1; bus.connect(a.music);
    const vs = c.createGain(); vs.gain.value = 0.35; bus.connect(vs).connect(a.verbIn);
    filt.type = 'lowpass'; filt.frequency.value = 400; filt.Q.value = 7; filt.connect(bus);
    a.__paris = { bus, filt };
  },
  step(a, t, step) {
    if (!a.__paris) this.setup(a);
    const spb = 60 / BPM / 4, bar = Math.floor(step / 16) % 32, s = step % 16, ch = bar % 8;
    const sec = Math.floor(bar / 8); // 0 intro, 1 groove, 2 chorus, 3 break
    const filt = a.__paris.filt.frequency;
    if (s === 0) {
      const tgt = sec === 0 ? 300 * Math.pow(2, bar * 0.55) : sec === 1 ? 1500 + (bar % 2) * 700 : sec === 2 ? 7500 : (bar < 28 ? 520 : 600 * Math.pow(2.2, bar - 27));
      filt.cancelScheduledValues(t); filt.setValueAtTime(Math.max(60, filt.value), t); filt.exponentialRampToValueAtTime(Math.min(9000, tgt), t + spb * 15);
    }
    const kickOn = (sec === 0 && bar >= 4) || sec === 1 || sec === 2 || (sec === 3 && bar >= 28);
    if (kickOn && s % 4 === 0) { a.kick(t); pump(a, t, sec === 2 ? 0.18 : 0.28); }
    if (sec >= 1 && sec !== 3 && (s === 4 || s === 12)) a.clap(t, 0.16);
    if (sec === 3 && bar >= 30) { if (bar === 31 || s % 2 === 0) a.snare(t); }
    if (s % 4 === 2) a.hat(t, sec === 0 ? 0.03 : 0.06);
    else if (sec >= 1 && sec !== 3 && s % 2 === 1) a.hat(t, 0.018);
    if (sec === 3 && bar === 31 && s === 0) a.noise(t, spb * 16, 0.06, 'highpass', 2500);
    // chopped filtered chords
    if (STABS.includes(s)) stab(a, t, CHORDS[ch], spb * (s === 14 ? 1.5 : 1.2), sec === 3 ? 0.03 : 0.036);
    if (sec === 3 && s === 0) stab(a, t, CHORDS[ch].map(n => n - 12), spb * 12, 0.018);
    // disco octave bass, ducked by the kick bus
    if (sec >= 1 && !(sec === 3 && bar < 28)) for (const [bs, off] of BASS) if (bs === s) discoBass(a, t, ROOTS[ch] + 12 + off, spb * 1.6, 0.17);
    if (sec === 3 && bar < 28 && s === 0) discoBass(a, t, ROOTS[ch] + 12, spb * 14, 0.13);
    // groove arpeggio (pluck through the same filter)
    if (sec === 1 && s % 2 === 0) { const n = CHORDS[ch][(s / 2) % 5] + 12; a.synth(t, n, spb * 0.8, 0.02, { type: 'square', cutoff: 2600, release: 0.06, dest: a.__paris.filt }); }
    // accordion lead: lead-in at end of intro, full hook in chorus, softer variation in the break
    const lead = (sec === 0 && bar >= 4) ? 0.05 : sec === 2 ? 0.085 : sec === 3 ? 0.065 : (sec === 1 && bar >= 12 && ch >= 4) ? 0.045 : 0;
    if (lead) for (const [ns, n, len] of HOOK[ch]) if (ns === s) accordion(a, t, n - (sec === 3 ? 12 : 0), spb * len * 0.95, lead);
  },
};
