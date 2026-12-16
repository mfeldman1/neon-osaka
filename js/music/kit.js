// Shared voices for the city scores. Everything is built from a.ctx; no samples.
const caches = new WeakMap();

export function once(a, key, build) {
  let m = caches.get(a);
  if (!m) caches.set(a, m = new Map());
  if (!m.has(key)) m.set(key, build());
  return m.get(key);
}

const clampF = (a, f) => Math.min(a.ctx.sampleRate * 0.45, Math.max(20, f));

function panNode(a, pan) {
  if (!pan || !a.ctx.createStereoPanner) return null;
  const p = a.ctx.createStereoPanner(); p.pan.value = pan; return p;
}

function route(a, node, dests, pan) {
  const p = panNode(a, pan); let o = node;
  if (p) { node.connect(p); o = p; }
  for (const d of dests) if (d) o.connect(d);
}

// Tempo-synced feedback delay send; returns its input node.
export function delaySend(a, key, steps, feedback = 0.3, cutoff = 3000, pan = 0) {
  return once(a, 'delay:' + key, () => {
    const ctx = a.ctx, input = ctx.createGain(), d = ctx.createDelay(2), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = Math.min(1.9, a.spb * steps); fb.gain.value = feedback;
    lp.type = 'lowpass'; lp.frequency.value = cutoff;
    input.connect(d); d.connect(lp).connect(fb).connect(d);
    route(a, lp, [a.music], pan);
    return input;
  });
}

// Flexible subtractive voice with filter envelope, vibrato, glide, unison and pan.
export function voice(a, t, midi, dur, vol, o = {}) {
  const ctx = a.ctx;
  const {
    type = 'sawtooth', detune = 0, unison = 1, spread = 10,
    attack = 0.01, decay = 0, sustain = 1, release = 0.08,
    cutoff = 8000, cutoffEnd = 0, filterTime = 0.2, q = 0.7, ftype = 'lowpass',
    vib = 0, vibRate = 5.5, vibDelay = 0.25, glide = 0, glideTime = 0.06,
    pan = 0, dests = [a.music],
  } = o;
  const f = a.freq(midi), d = Math.max(0.03, dur), end = t + d;
  const filt = ctx.createBiquadFilter(); filt.type = ftype; filt.Q.value = q;
  filt.frequency.setValueAtTime(clampF(a, cutoff), t);
  if (cutoffEnd) filt.frequency.exponentialRampToValueAtTime(clampF(a, cutoffEnd), t + Math.min(filterTime, d));
  const g = ctx.createGain(), peak = Math.max(0.0002, vol), atk = Math.min(attack, d * 0.4);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + atk);
  let at = t + atk, level = peak;
  if (sustain < 1 && decay > 0) {
    level = Math.max(0.0002, peak * sustain);
    const de = Math.min(end - 0.005, at + decay);
    if (de > at) { g.gain.exponentialRampToValueAtTime(level, de); at = de; }
  }
  const rs = Math.max(at, end - release);
  if (rs > at) g.gain.setValueAtTime(level, rs);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  let lfo = null, lg = null;
  if (vib) {
    lfo = ctx.createOscillator(); lfo.frequency.value = vibRate; lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(0, t + Math.min(vibDelay, d * 0.5));
    lg.gain.linearRampToValueAtTime(vib, t + Math.min(vibDelay + 0.3, d)); lfo.connect(lg);
  }
  const oscs = [];
  for (let i = 0; i < unison; i++) {
    const osc = ctx.createOscillator(); osc.type = type;
    osc.detune.value = detune + (unison > 1 ? (i / (unison - 1) - 0.5) * 2 * spread : 0);
    if (glide) { osc.frequency.setValueAtTime(f * Math.pow(2, glide / 12), t); osc.frequency.exponentialRampToValueAtTime(f, t + glideTime); }
    else osc.frequency.value = f;
    if (lg) lg.connect(osc.detune);
    osc.connect(filt); oscs.push(osc);
  }
  const ug = ctx.createGain(); ug.gain.value = 1 / Math.sqrt(unison);
  filt.connect(ug).connect(g);
  route(a, g, dests, pan);
  for (const osc of oscs) { osc.start(t); osc.stop(end + 0.03); }
  if (lfo) { lfo.start(t); lfo.stop(end + 0.03); }
  return g;
}

// Looping-noise hit so long tails (cymbals, risers) never run off the shared buffer.
export function noiseHit(a, t, dur, vol, o = {}) {
  const ctx = a.ctx, { ftype = 'highpass', freq = 6000, freqEnd = 0, q = 0.7, attack = 0.001, pan = 0, dests = [a.music] } = o;
  const s = ctx.createBufferSource(); s.buffer = a.noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = ftype; f.Q.value = q;
  f.frequency.setValueAtTime(clampF(a, freq), t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(clampF(a, freqEnd), t + dur);
  const g = ctx.createGain(), peak = Math.max(0.0002, vol);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(attack, dur * 0.9));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g); route(a, g, dests, pan);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
}

// Pitched membrane: sine with a pitch envelope (kicks, toms, hand drums).
export function drum(a, t, vol, { from = 150, to = 45, sweep = 0.08, dur = 0.35, rise = 0, riseTime = 0.02, type = 'sine', pan = 0, dests = [a.music] } = {}) {
  const ctx = a.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (rise) o.frequency.linearRampToValueAtTime(rise, t + riseTime);
  o.frequency.exponentialRampToValueAtTime(to, t + riseTime * (rise ? 1 : 0) + sweep);
  g.gain.setValueAtTime(Math.max(0.0002, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); route(a, g, dests, pan); o.start(t); o.stop(t + dur + 0.03);
}

// Soft-clip waveshaper curve.
export function driveCurve(k, n = 2048) {
  const c = new Float32Array(n), norm = Math.tanh(k);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / norm; }
  return c;
}
