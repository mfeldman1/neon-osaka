// Tel Aviv: Mizrahi pop-dance in maqam Hijaz on D — darbuka, oud/bouzouki, four-on-the-floor.
const HIJAZ = [0, 1, 4, 5, 7, 8, 10];
const deg = (d, root = 62) => root + HIJAZ[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
// Four-bar cycle: I (D) – bII (Eb) – vii (Cm) – I (D)
const CHORDS = [
  { b: 38, p: [54, 57, 62], o: 0 },
  { b: 39, p: [55, 58, 63], o: 1 },
  { b: 36, p: [55, 60, 63], o: -1 },
  { b: 38, p: [54, 57, 62, 66], o: 0 },
];
// [step-in-two-bars, scale degree, length in steps, ornament]
const HOOK_A = [[0, 4, 2], [2, 5, 2], [4, 4, 2], [6, 3, 1], [7, 4, 1], [8, 2, 4, 1], [12, 1, 2], [14, 2, 2], [16, 1, 2], [18, 0, 2], [20, 1, 4, 1], [24, 2, 2], [26, 3, 2], [28, 4, 4]];
const HOOK_B = [[0, 4, 2], [2, 5, 2], [4, 6, 2], [6, 7, 2], [8, 6, 3, 1], [11, 5, 1], [12, 4, 4], [16, 5, 2], [18, 4, 2], [20, 3, 2], [22, 2, 2], [24, 1, 4, 1], [28, 0, 4]];
const CALL = [[0, 7, 2], [2, 6, 1], [3, 5, 1], [4, 4, 4, 1], [16, 4, 2], [18, 5, 1], [19, 4, 1], [20, 2, 4, 1]];
const NEY = [[0, 4, 12, 1], [12, 5, 4], [16, 4, 8], [24, 2, 8, 1]];
const NEY2 = [[0, 1, 8, 1], [8, 2, 4], [12, 1, 4], [16, 0, 16, 1]];
const RIFF = [0, null, 0, 1, null, 2, 1, 0, 4, null, 3, 2, 1, null, 0, null];
const ARP = [0, 2, 4, 7, 4, 2, 1, 0];
// Maqsum (D T - T D - T -) and malfuf, in sixteenths: 1 = doum, 2 = tek, 3 = ka
const MAQSUM = { 0: 1, 2: 2, 6: 2, 8: 1, 12: 2 };
const MAQSUM_FULL = { 0: 1, 2: 2, 3: 3, 5: 3, 6: 2, 8: 1, 10: 3, 11: 3, 12: 2, 14: 3, 15: 3 };
const MALFUF = { 0: 1, 6: 2, 12: 2 };

let ksCache = null, leadPrev = null;

function ksBuffer(ctx, midi, bright, seconds) {
  const key = `${midi}:${bright}`;
  if (ksCache.has(key)) return ksCache.get(key);
  const sr = ctx.sampleRate, f = 440 * Math.pow(2, (midi - 69) / 12);
  const N = Math.max(2, Math.floor(sr / f - 0.5)), len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0), ring = new Float32Array(N);
  let seed = (midi * 7919 + 17) >>> 0;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  for (let i = 0; i < N; i++) ring[i] = rnd();
  for (let i = 1; i < N; i++) ring[i] = ring[i] * bright + ring[i - 1] * (1 - bright);
  let peak = 1e-6;
  for (let i = 0; i < len; i++) {
    const j = i % N, v = ring[j];
    out[i] = v; peak = Math.max(peak, Math.abs(v));
    ring[j] = 0.997 * (bright * 0.5 * (v + ring[(j + 1) % N]) + (1 - bright) * 0.333 * (v + ring[(j + 1) % N] + ring[(j + 2) % N]));
  }
  for (let i = 0; i < len; i++) out[i] /= peak;
  const rec = { buf, rate: f * (N + 0.5) / sr };
  ksCache.set(key, rec);
  return rec;
}

function pluck(a, t, midi, vol, { bright = 0.55, dur = 1.1, body = 240, cutoff = 3600, delay = false, detune = 0 } = {}) {
  const ctx = a.ctx, { buf, rate } = ksBuffer(ctx, midi, bright, 1.4);
  const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; src.detune.value = detune;
  const peq = ctx.createBiquadFilter(); peq.type = 'peaking'; peq.frequency.value = body; peq.Q.value = 1.2; peq.gain.value = 5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  src.connect(peq).connect(lp).connect(g);
  g.connect(a.music); g.connect(a.verbIn); if (delay) g.connect(a.musicDelay);
  src.start(t); src.stop(t + dur + 0.05);
}
const oud = (a, t, midi, vol, dur = 0.9) => pluck(a, t, midi, vol, { bright: 0.45, dur, body: 200, cutoff: 2800 });
function bouzouki(a, t, midi, vol, dur) {
  // metallic double course; tremolo-picked on long notes
  const hits = dur > a.spb * 1.5 ? Math.round(dur / (a.spb / 2)) : 1;
  for (let k = 0; k < hits; k++) {
    const v = vol * (k ? 0.62 : 1);
    pluck(a, t + k * a.spb / 2, midi, v, { bright: 0.85, dur: 0.35, body: 900, cutoff: 6000, delay: k === 0 });
    pluck(a, t + k * a.spb / 2 + 0.004, midi + 12, v * 0.5, { bright: 0.9, dur: 0.3, body: 1200, cutoff: 7000, detune: 6 });
  }
}

function lead(a, t, midi, dur, vol, { orn = false, type = 'sawtooth', cutoff = 2600, breath = 0 } = {}) {
  const ctx = a.ctx, f = a.freq(midi);
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = type; o2.type = type === 'sawtooth' ? 'square' : 'sine';
  o2.detune.value = 8;
  const from = leadPrev && leadPrev.t > t - 0.6 ? leadPrev.f : f;
  for (const o of [o1, o2]) {
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.045);
    if (orn && dur > 0.25) { // quick upper-neighbour turn, maqam style
      const up = f * Math.pow(2, 1 / 12);
      o.frequency.setValueAtTime(f, t + 0.06); o.frequency.setValueAtTime(up, t + 0.09); o.frequency.setValueAtTime(f, t + 0.13);
    }
  }
  leadPrev = { f, t: t + dur };
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.6;
  lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(dur, 0.5));
  lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
  const mix = ctx.createGain(); mix.gain.value = 0.5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; lp.Q.value = 2.2;
  const g = ctx.createGain(); const end = t + dur;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol * 0.85, Math.max(t + 0.03, end - 0.06)); g.gain.exponentialRampToValueAtTime(0.0003, end + 0.12);
  o1.connect(mix); o2.connect(mix); mix.connect(lp).connect(g);
  g.connect(a.music); g.connect(a.verbIn); g.connect(a.musicDelay);
  for (const o of [o1, o2, lfo]) { o.start(t); o.stop(end + 0.15); }
  if (breath) a.noise(t, dur, breath, 'bandpass', f * 2, a.verbIn);
}

function doum(a, t, v) {
  const ctx = a.ctx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(78, t + 0.09);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
  o.connect(g); g.connect(a.music); o.start(t); o.stop(t + 0.35);
  a.noise(t, 0.05, v * 0.25, 'lowpass', 500);
}
function tek(a, t, v) {
  const ctx = a.ctx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(820, t + 0.03);
  g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  o.connect(g); g.connect(a.music); g.connect(a.verbIn); o.start(t); o.stop(t + 0.08);
  a.noise(t, 0.045, v, 'bandpass', 4200);
}
const ka = (a, t, v) => a.noise(t, 0.03, v, 'bandpass', 3000);
const riq = (a, t, v) => { a.noise(t, 0.09, v, 'highpass', 9000); a.noise(t + 0.012, 0.06, v * 0.6, 'highpass', 7000); };
function darbuka(a, t, pattern, st, v) {
  const h = pattern[st];
  if (h === 1) doum(a, t, 0.42 * v); else if (h === 2) tek(a, t, 0.2 * v); else if (h === 3) ka(a, t, 0.1 * v);
}

export default {
  bpm: 126,
  bars: 48,
  setup(a) { ksCache = new Map(); leadPrev = null; for (let d = -7; d <= 9; d++) { ksBuffer(a.ctx, deg(d, 50), 0.45, 1.4); } },
  step(a, t, step) {
    if (!ksCache) this.setup(a);
    const spb = a.spb, st = step % 16, bar = Math.floor(step / 16) % 48, sb = bar % 8;
    // sections: intro | groove | chorus | break | groove 2 | chorus 2
    const sec = ['intro', 'groove', 'chorus', 'break', 'groove', 'chorus'][Math.floor(bar / 8)];
    const second = bar >= 32, ch = CHORDS[bar % 4], ph = (sb % 2) * 16 + st;
    const full = sec === 'groove' || sec === 'chorus';

    // kick / clap / hats
    if (full || (sec === 'intro' && sb >= 6)) {
      if (st % 4 === 0 && !(sec === 'intro' && sb === 7 && st === 12)) { a.kick(t); a.duck(t); }
    }
    if (full) {
      if (st === 4 || st === 12) a.clap(t, 0.17);
      if (st % 4 === 2) a.hat(t, sec === 'chorus' ? 0.06 : 0.045);
      if (sec === 'chorus' && st % 2 === 1) a.hat(t, 0.016);
    }
    if (sec === 'break' && sb >= 4 && st === 0) { a.kick(t); a.duck(t); }

    // darbuka + riq
    if (sec === 'intro' && sb >= 2) darbuka(a, t, sb < 4 ? MALFUF : MAQSUM, st, 0.8);
    if (sec === 'groove') darbuka(a, t, sb % 4 === 3 ? MAQSUM_FULL : MAQSUM, st, 1);
    if (sec === 'chorus') { darbuka(a, t, MAQSUM_FULL, st, 1); if (st % 4 === 2) riq(a, t, 0.05); }
    if (sec === 'break') darbuka(a, t, MALFUF, st, 0.9);
    if (sb === 7 && st >= 8 && sec !== 'intro') { // tek roll into the next section
      tek(a, t, 0.08 + (st - 8) * 0.018); ka(a, t + spb / 2, 0.06 + (st - 8) * 0.01);
    }
    if (bar % 8 === 7 && st === 0 && bar !== 47) a.noise(t, spb * 16, 0.035, 'bandpass', 2400, a.verbIn);

    // bass: off-beat pump with octave hops
    if (full) {
      const pat = { 0: 0, 2: 12, 6: 12, 7: 0, 10: 12, 14: 12, 15: 7 };
      if (pat[st] !== undefined) a.bass(t, ch.b + pat[st], spb * (st === 0 ? 2 : 1.3), st === 0 ? 0.15 : 0.12);
    } else if (st === 0 && (sec !== 'intro' || sb >= 4)) a.bass(t, ch.b, spb * 15, 0.12);

    // pads
    if (st === 0) a.pad(t, ch.p, spb * 16, sec === 'break' ? 0.022 : sec === 'intro' ? 0.018 : 0.014);

    // oud: arpeggios in intro/break, riff in grooves
    if (sec === 'intro' || sec === 'break') {
      if (st % 2 === 0) oud(a, t, deg(ARP[st / 2] + ch.o, 50), sec === 'intro' ? 0.34 : 0.22, 0.9);
      if (sb % 2 === 1 && st === 14) for (let k = 0; k < 4; k++) oud(a, t + k * spb / 2, deg(7 - k + ch.o, 50), 0.2, 0.4);
    }
    if (sec === 'groove' || (sec === 'chorus' && second)) {
      const r = RIFF[st];
      if (r !== null) oud(a, t, deg(r + ch.o, 50), (st % 8 === 0 ? 0.36 : 0.26) * (sec === 'chorus' ? 0.6 : 1), 0.5);
    }

    // lead: call-and-response in grooves, hook in chorus, ney-like line in break
    if (sec === 'groove' && (sb >= 4 || second)) {
      for (const n of CALL) if (n[0] === ph) lead(a, t, deg(n[1]), n[2] * spb, 0.065, { orn: !!n[3] });
    }
    if (sec === 'chorus') {
      const H = sb % 4 < 2 ? HOOK_A : HOOK_B;
      for (const n of H) if (n[0] === ph) {
        const m = deg(n[1]) + (second && sb >= 4 ? 12 : 0);
        lead(a, t, m, n[2] * spb, 0.075, { orn: !!n[3] });
        bouzouki(a, t, m - 12, 0.13, n[2] * spb);
      }
    }
    if (sec === 'break' && sb >= 2) {
      const L = sb % 4 < 2 ? NEY : NEY2;
      for (const n of L) if (n[0] === ph) lead(a, t, deg(n[1]), n[2] * spb, 0.06, { orn: !!n[3], type: 'triangle', cutoff: 1500, breath: 0.012 });
    }
    if (bar === 0 && st === 0) a.bell(t, 86, 0.05);
  },
};
