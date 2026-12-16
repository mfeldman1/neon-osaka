import osakaMusic from './music/osaka.js';
import { getMusicModule } from './themes.js';
import { EngineSound } from './engine-sound.js';

export class Audio {
  constructor(musicId = 'osaka') { this.ctx = null; this.muted = false; this.musicId = musicId; this.engineId = 'v8'; this.thrusterLevel = 0; }
  async loadMusicModule() {
    const module = getMusicModule(this.musicId);
    return module && typeof module.step === 'function' ? module : osakaMusic;
  }
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = 0.55; this.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.connect(this.master); this.out = comp;
    // engine: procedural synthesis in engine-sound.js (AudioWorklet, native-node fallback)
    this.engine = new EngineSound(ctx, this.out, { profile: this.engineId });
    this.engine.ready.catch(e => console.warn('engine sound unavailable', e));
    this.engine.setThruster(this.thrusterLevel);
    // noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    // wind / boost hiss
    this.wind = ctx.createBufferSource(); this.wind.buffer = nb; this.wind.loop = true;
    this.windF = ctx.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 900; this.windF.Q.value = 0.7;
    this.windG = ctx.createGain(); this.windG.gain.value = 0;
    this.wind.connect(this.windF).connect(this.windG).connect(this.out); this.wind.start();
    // drift screech
    this.scr = ctx.createBufferSource(); this.scr.buffer = nb; this.scr.loop = true;
    this.scrF = ctx.createBiquadFilter(); this.scrF.type = 'bandpass'; this.scrF.frequency.value = 2400; this.scrF.Q.value = 8;
    this.scrG = ctx.createGain(); this.scrG.gain.value = 0;
    this.scr.connect(this.scrF).connect(this.scrG).connect(this.out); this.scr.start();
    // music bus: dry + tempo delay + hall reverb, pads on a sidechained sub-bus
    this.music = ctx.createGain(); this.music.gain.value = 0.42; this.music.connect(this.out);
    this.bpm = 122; this.spb = 60 / this.bpm / 4;
    const delay = ctx.createDelay(); delay.delayTime.value = this.spb * 3; const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3200;
    this.musicDelay = delay; delay.connect(dlp).connect(fb).connect(delay); dlp.connect(this.music);
    this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(3.2, 2.6);
    this.verbIn = ctx.createGain(); this.verbIn.gain.value = 0.55; this.verbIn.connect(this.verb).connect(this.music);
    this.padBus = ctx.createGain(); this.padBus.gain.value = 1; this.padBus.connect(this.music); this.padBus.connect(this.verbIn);
    this.ksCache = new Map();
    { const notes = []; for (let d = -8; d <= 13; d++) notes.push(['koto', [62, 63, 67, 69, 70][((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)]); for (let d = -9; d <= 0; d++) notes.push(['shami', [62, 63, 67, 69, 70][((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)]);
      const warm = () => { const n = notes.shift(); if (n) { this.ks(n[0], n[1]); setTimeout(warm, 0); } }; warm(); }
    this.musicModuleReady = this.loadMusicModule().then(module => {
      this.musicModule = module;
      this.bpm = module.bpm || 122;
      this.spb = 60 / this.bpm / 4;
      this.musicDelay.delayTime.value = this.spb * 3;
      module.setup?.(this);
      this.step = 0; this.nextT = ctx.currentTime + 0.15;
      this.timer = setInterval(() => this.schedule(), 25);
    });
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.55; return this.muted; }
  impulse(sec, decay) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  // Karplus-Strong plucked string, cached per instrument+note
  ks(kind, note) {
    const key = kind + note; if (this.ksCache.has(key)) return this.ksCache.get(key);
    const ctx = this.ctx, sr = ctx.sampleRate, f = this.freq(note);
    const koto = kind === 'koto', dur = koto ? 2.6 : 0.9;
    const N = Math.max(2, Math.floor(sr / f - 0.5)), ring = new Float32Array(N);
    let lp = 0; for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; lp += (r - lp) * (koto ? 0.55 : 0.9); ring[i] = lp; }
    const len = Math.floor(sr * dur), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const damp = koto ? 0.9965 : 0.985; let idx = 0;
    for (let i = 0; i < len; i++) {
      const y = ring[idx], nx = ring[(idx + 1) % N]; d[i] = y;
      ring[idx] = damp * (koto ? 0.5 * (y + nx) : 0.62 * y + 0.38 * nx); idx = (idx + 1) % N;
    }
    if (!koto) for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * 2.2) * 0.7; // sawari buzz
    const out = { buf, rate: f / (sr / (N + 0.5)) }; this.ksCache.set(key, out); return out;
  }
  pluck(kind, t, note, vol, bend = false) {
    const ctx = this.ctx, { buf, rate } = this.ks(kind, note);
    const s = ctx.createBufferSource(); s.buffer = buf;
    if (bend) { s.playbackRate.setValueAtTime(rate * 0.944, t); s.playbackRate.linearRampToValueAtTime(rate, t + 0.09); } else s.playbackRate.value = rate;
    const f = ctx.createBiquadFilter(); f.type = kind === 'koto' ? 'peaking' : 'bandpass'; f.frequency.value = kind === 'koto' ? 2600 : 1400; f.Q.value = kind === 'koto' ? 1 : 0.8; if (kind === 'koto') f.gain.value = 4;
    const g = ctx.createGain(); g.gain.value = vol;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    s.connect(f).connect(g); let o = g; if (p) { p.pan.value = kind === 'koto' ? 0.25 : -0.3; g.connect(p); o = p; }
    o.connect(this.music); o.connect(this.verbIn); if (kind === 'koto') o.connect(this.musicDelay);
    s.start(t);
  }
  // breathy bamboo flute: glide-in from below, delayed vibrato, band-passed breath noise
  shaku(t, note, dur, vol, bend) {
    const ctx = this.ctx, f = this.freq(note);
    const o = ctx.createOscillator(); o.type = 'triangle';
    const o2 = ctx.createOscillator(); o2.type = 'sine'; const g2 = ctx.createGain(); g2.gain.value = 0.5;
    const from = bend ? f * 0.89 : f * 0.985;
    for (const [osc, m] of [[o, 1], [o2, 2]]) { osc.frequency.setValueAtTime(from * m, t); osc.frequency.exponentialRampToValueAtTime(f * m, t + (bend ? 0.35 : 0.06)); }
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2; const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.018, t + Math.min(dur * 0.6, 0.9));
    lfo.connect(lg); lg.connect(o.frequency);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.12);
    g.gain.setValueAtTime(vol, t + dur * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g);
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 2.5;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(vol * 0.9, t); ng.gain.exponentialRampToValueAtTime(vol * 0.18, t + 0.25); ng.gain.linearRampToValueAtTime(0.0001, t + dur);
    n.connect(nf).connect(ng).connect(g);
    g.connect(this.music); g.connect(this.verbIn); g.connect(this.musicDelay);
    [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.05); }); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  }
  taiko(t, vol, rim = false) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    const small = rim;
    const f0 = small ? 340 : 120, f1 = small ? 210 : 52, dec = small ? 0.18 : 0.9;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.35);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
    o.connect(g); g.connect(this.music); g.connect(this.verbIn); o.start(t); o.stop(t + dec + 0.05);
    this.noise(t, small ? 0.05 : 0.12, vol * (small ? 0.6 : 0.5), small ? 'bandpass' : 'lowpass', small ? 2500 : 500);
  }
  bass(t, note, dur, vol) {
    const ctx = this.ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(); o.type = 'sawtooth'; o2.type = 'square';
    o.frequency.value = this.freq(note); o2.frequency.value = this.freq(note) * 0.5;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.18);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.5;
    o.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(this.music);
    [o, o2].forEach(x => { x.start(t); x.stop(t + dur + 0.05); });
  }
  pad(t, notes, dur, vol) {
    const ctx = this.ctx, f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.4); g.gain.setValueAtTime(vol, t + dur - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(this.padBus);
    notes.forEach(n => [-7, 7].forEach(dt => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.freq(n); o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }));
  }
  bell(t, note, vol) {
    const ctx = this.ctx, c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    c.frequency.value = this.freq(note); m.frequency.value = this.freq(note) * 3.5; mg.gain.setValueAtTime(this.freq(note) * 2, t); mg.gain.exponentialRampToValueAtTime(1, t + 1.5);
    m.connect(mg).connect(c.frequency); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 2.5);
    c.connect(g); g.connect(this.verbIn); g.connect(this.music); [c, m].forEach(x => { x.start(t); x.stop(t + 2.6); });
  }
  clap(t, v) { for (let i = 0; i < 3; i++) this.noise(t + i * 0.011, 0.09 + i * 0.03, v, 'bandpass', 1300); this.noise(t, 0.3, v * 0.5, 'bandpass', 1500, this.verbIn); }
  duck(t) { const p = this.padBus.gain; p.cancelScheduledValues(t); p.setValueAtTime(0.25, t); p.linearRampToValueAtTime(1, t + this.spb * 3.5); }
  synth(t, note, dur, vol, { type = 'sawtooth', attack = 0.015, release = 0.12, cutoff = 12000, q = 0.7, detune = 0, dest = this.music } = {}) {
    const ctx = this.ctx, duration = Math.max(0.01, dur), peak = Math.max(0.0001, vol);
    const attackEnd = Math.min(duration * 0.5, Math.max(0.001, attack));
    const releaseStart = Math.max(attackEnd, duration - Math.max(0.001, release));
    const oscillator = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    oscillator.type = type; oscillator.frequency.value = this.freq(note); oscillator.detune.value = detune;
    filter.type = 'lowpass'; filter.frequency.value = Math.min(ctx.sampleRate * 0.45, Math.max(20, cutoff)); filter.Q.value = Math.max(0, q);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(peak, t + attackEnd);
    gain.gain.setValueAtTime(peak, t + releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(filter).connect(gain).connect(dest || this.music);
    oscillator.start(t); oscillator.stop(t + duration + 0.02);
  }
  schedule() {
    if (!this.musicModule) return;
    while (this.nextT < this.ctx.currentTime + 0.15) {
      const t = this.nextT;
      this.musicModule.step(this, t, this.step);
      this.step++; this.nextT += this.spb;
    }
  }
  freq(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  // engine profile: 'v12' | 'flat6' | 'v8' | 'ev' | 'v6van' | 'v4bike' | 'i4bike' | 'evsemi' | 'evroadster' (default 'v8')
  setEngine(id) { this.engineId = id; this.engine?.setEngine(id); }
  setThruster(level) { this.thrusterLevel = level; this.engine?.setThruster(level); }
  kick(t) { const ctx = this.ctx; const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g).connect(this.music); o.start(t); o.stop(t + 0.32); }
  noise(t, dur, vol, ftype, freq, dest) { const ctx = this.ctx; const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(dest || this.music); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  snare(t) { this.noise(t, 0.18, 0.25, 'bandpass', 1800); }
  hat(t, v) { this.noise(t, 0.05, v, 'highpass', 8000); }
  pickup() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.blip(t, 920, 0.12, 0.08);
    this.blip(t + 0.045, 1240, 0.09, 0.055);
  }
  boostWhoosh() {
    if (!this.ctx || !this.noiseBuf || !this.out) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const source = ctx.createBufferSource(); source.buffer = this.noiseBuf;
    source.playbackRate.setValueAtTime(0.82, t);
    source.playbackRate.linearRampToValueAtTime(1.38, t + 0.28);
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.Q.value = 0.65;
    filter.frequency.setValueAtTime(520, t);
    filter.frequency.exponentialRampToValueAtTime(2600, t + 0.18);
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.48);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(t, Math.random()); source.stop(t + 0.5);
  }
  sfx(name) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    if (name === 'beep') this.blip(t, 660, 0.25, 0.3);
    if (name === 'go') this.blip(t, 1320, 0.6, 0.35);
    if (name === 'wall') this.noise(t, 0.25, 0.5, 'lowpass', 600, this.out);
    if (name === 'bump') this.noise(t, 0.15, 0.4, 'lowpass', 400, this.out);
    if (name === 'boost' || name === 'pad') { this.noise(t, 0.6, 0.35, 'bandpass', 1200, this.out); this.blip(t, 880, 0.2, 0.12); }
    if (name.startsWith('mini')) { const k = +name[4]; this.blip(t, 600 + k * 300, 0.25, 0.15); this.noise(t, 0.4, 0.3, 'bandpass', 1500, this.out); }
    if (name === 'lap') { this.blip(t, 880, 0.15, 0.2); this.blip(t + 0.15, 1175, 0.3, 0.2); }
  }
  blip(t, f, dur, vol) { const o = this.ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur + 0.02); }
  update(speed, throttle, boosting, drifting, active, carGear, carRpm, brake) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.update({ speed, throttle, boosting, active, gear: carGear, rpm: carRpm, brake });
    this.windG.gain.setTargetAtTime(active ? Math.min(0.25, Math.abs(speed) / 500 + (boosting ? 0.12 : 0)) : 0, t, 0.1);
    this.windF.frequency.setTargetAtTime(600 + Math.abs(speed) * 12, t, 0.1);
    this.scrG.gain.setTargetAtTime(drifting && active ? 0.08 : 0, t, 0.05);
  }
}
