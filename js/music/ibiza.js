// Ibiza — Balearic deep / progressive house, 124 BPM, 48 bars.
// Andalusian cadence (Am–G–F–E), four-on-the-floor, rolling offbeat bass, airy pads,
// a nylon-guitar arpeggio motif, filtered breakdown with a noise riser and snare-roll build.
const CH = [
  { b: 45, p: [57, 60, 64, 69], arp: [57, 64, 69, 72, 76, 72, 69, 64], hook: [76, 74, 72, 71] },
  { b: 43, p: [55, 59, 62, 67], arp: [55, 62, 67, 71, 74, 71, 67, 62], hook: [74, 71, 67, 71] },
  { b: 41, p: [53, 57, 60, 65], arp: [53, 60, 65, 69, 72, 69, 65, 60], hook: [72, 69, 65, 69] },
  { b: 40, p: [52, 56, 59, 64], arp: [52, 59, 64, 68, 71, 68, 64, 59], hook: [71, 68, 64, 68] },
];
const HOOK = [[0, 0, 3], [3, 0, 2], [6, 1, 4], [12, 2, 2], [14, 1, 2], [16, 3, 6], [24, 2, 4], [28, 1, 4]];
const BASS = { 2: 0, 3: 0, 6: 12, 7: 0, 10: 0, 11: 7, 14: 12, 15: 0 };
const SOLO = [[0, 76, 2], [2, 77, 2], [4, 76, 2], [6, 74, 2], [8, 72, 4], [12, 71, 2], [14, 72, 2], [16, 71, 6], [22, 69, 2], [24, 68, 6], [30, 71, 2]];
// sections (8 bars each): intro, groove, chorus, break, groove 2, chorus 2
const SECTIONS = ['intro', 'groove', 'chorus', 'break', 'groove', 'chorus'];

function riser(a, t, dur) {
  const ctx = a.ctx, src = ctx.createBufferSource(); src.buffer = a.noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6;
  f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + dur * 0.95); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g); g.connect(a.music); g.connect(a.verbIn);
  src.start(t); src.stop(t + dur + 0.05);
}

export default {
  bpm: 124,
  bars: 48,
  setup() {},
  step(a, t, step) {
    const spb = a.spb, st = step % 16, bar = Math.floor(step / 16) % 48, sb = bar % 8;
    const sec = SECTIONS[Math.floor(bar / 8)], ch = CH[Math.floor(bar / 2) % 4], ph = (bar % 2) * 16 + st;
    const full = sec === 'groove' || sec === 'chorus';
    // drums: four-on-the-floor everywhere except the breakdown
    if (sec !== 'break' && (sec !== 'intro' || sb >= 2)) {
      if (st % 4 === 0) { a.kick(t); a.duck(t); }
      if (st % 4 === 2) a.hat(t, sec === 'intro' ? 0.03 : 0.05);
      if (full && (st === 4 || st === 12)) a.clap(t, 0.17);
      if (sec === 'chorus' || (sec === 'groove' && sb >= 4)) a.hat(t, st % 2 ? 0.01 : 0.016);
      if (sec === 'intro' && sb === 7 && st >= 8) a.noise(t, 0.08, 0.04 + st * 0.006, 'bandpass', 1800);
    }
    if (sec === 'break') {
      if (sb === 4 && st === 0) riser(a, t, spb * 64);
      if (sb === 6 && st % 4 === 0) a.noise(t, 0.1, 0.06, 'bandpass', 1800);
      if (sb === 7) { if (st % 2 === 0 || st >= 8) a.noise(t, 0.08, 0.05 + st * 0.008, 'bandpass', 1900); }
      if (sb >= 6 && st % 4 === 0) a.kick(t);
    }
    // rolling offbeat bass
    if (full) { const n = BASS[st]; if (n !== undefined) a.bass(t, ch.b + n, spb * (st % 4 === 2 ? 1.6 : 1.0), st % 4 === 2 ? 0.15 : 0.1); }
    else if (sec === 'intro' && sb >= 4 && st === 2) a.bass(t, ch.b, spb * 6, 0.08);
    // airy pads + high shimmer
    if (ph === 0) {
      a.pad(t, ch.p, spb * 32, sec === 'break' ? 0.03 : sec === 'intro' ? 0.022 : 0.018);
      a.synth(t, ch.p[2] + 12, spb * 30, sec === 'break' ? 0.02 : 0.012, { type: 'sine', attack: spb * 8, release: spb * 10, cutoff: 6000, dest: a.verbIn });
    }
    // nylon-guitar arpeggio motif (8ths, flamenco accent on the "and" of 2)
    if (sec !== 'break' && st % 2 === 0) {
      const k = (st / 2 + (bar % 2) * 3) % 8;
      a.pluck('koto', t, ch.arp[k], (st === 6 || st === 0 ? 0.2 : 0.14) * (sec === 'chorus' ? 0.75 : 1));
    }
    // rasgueado strum on chord changes in the chorus
    if (sec === 'chorus' && ph === 0) ch.p.forEach((n, i) => a.pluck('koto', t + i * 0.018, n, 0.12));
    // chorus hook: descending Andalusian line, triangle lead with tempo echo
    if (sec === 'chorus') for (const [s0, i, len] of HOOK) if (s0 === ph) {
      const note = ch.hook[i];
      a.synth(t, note, spb * len, 0.06, { type: 'triangle', attack: 0.01, release: 0.25, cutoff: 3400, q: 0.8 });
      a.synth(t, note, spb * len, 0.025, { type: 'triangle', attack: 0.01, release: 0.25, cutoff: 2400, dest: a.musicDelay });
    }
    // breakdown: Phrygian guitar solo over the pads
    if (sec === 'break' && sb < 6) for (const [s0, n, len] of SOLO) if (s0 === ph) a.pluck('koto', t, n - (ch === CH[3] && n === 72 ? 0 : 0), 0.22, len >= 4);
    // groove 2: filtered chord stabs opening up over 8 bars
    if (sec === 'groove' && bar >= 32 && (st === 3 || st === 10)) {
      const cut = 500 * Math.pow(8, sb / 7);
      ch.p.slice(1).forEach(n => a.synth(t, n, spb * 1.5, 0.03, { type: 'sawtooth', attack: 0.005, release: 0.1, cutoff: cut, q: 3 }));
    }
  },
};
