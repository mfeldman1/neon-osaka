// Procedural engine sound for NEON OSAKA.
// Combustion engines: firing-pulse synthesis (gamma-shaped exhaust pulses at rpm*cyl/120, real firing angles,
// per-bank exhaust delay, jitter), exhaust pipe comb + drive + muffler, sub/body layer, intake, turbo, pops.
// EVs: motor whine orders tracking speed, inverter tone, synthetic hum, road/wind. Shared rocket thruster.
// Backends: AudioWorklet (Blob URL) with automatic fallback to native nodes.

const cyc = (n, step) => Array.from({ length: n }, (_, i) => i * step);
const alt = n => Array.from({ length: n }, (_, i) => i % 2);

export const ENGINE_PROFILES = {
  // 1984 Countach LP5000 QV: 60° V12, even 60° firing, six downdraught Webers -> loud intake howl
  v12: { type: 'ice', name: 'V12', cyl: 12, idle: 950, redline: 7500, fire: cyc(12, 60), bank: alt(12), bankAmp: [1, 0.93], bankDelay: [0, 0.35],
    pulseMs: 0.55, jitterA: 0.05, jitterMs: 0.08, wobble: 0.004, pipeHz: 150, pipeFb: 0.55, header: [420, 4], exLP: [650, 4200], drive: 2.0, bias: 0.15,
    sub: 0.55, subHz: 95, order: [3, 0.06], intake: 0.5, intakeHz: [380, 1900], airbox: 260, mech: 0.035, ovAmp: 0.22, misfire: 0.15,
    pops: 0.55, shiftPop: 0.25, bark: 0.5, turbo: null, road: 0.22, wind: 0.12, gain: 1.0 },
  // 911 Turbo S (992): boxer six, even 120° firing alternating banks, twin VTG turbos
  flat6: { type: 'ice', name: 'Flat-6 TT', cyl: 6, idle: 850, redline: 7200, fire: cyc(6, 120), bank: alt(6), bankAmp: [1, 0.88], bankDelay: [0, 0.55],
    pulseMs: 0.8, jitterA: 0.07, jitterMs: 0.14, wobble: 0.006, pipeHz: 118, pipeFb: 0.6, header: [520, 5], exLP: [480, 3000], drive: 2.6, bias: 0.2,
    sub: 0.75, subHz: 90, order: [1.5, 0.1], intake: 0.22, intakeHz: [300, 1400], airbox: 210, mech: 0.05, ovAmp: 0.2, misfire: 0.25,
    pops: 0.5, shiftPop: 0.6, bark: 0.6, turbo: { gain: 0.05, lo: 1700, hi: 7200, spool: 0.75, blow: 0.5, flutter: 0 }, road: 0.24, wind: 0.12, gain: 1.0 },
  // McLaren 720S M840T: flat-plane crank V8 (even 90°, alternating banks), twin turbo, SSG gearbox crack on upshift
  v8: { type: 'ice', name: 'V8 TT flat-plane', cyl: 8, idle: 850, redline: 8500, fire: cyc(8, 90), bank: alt(8), bankAmp: [1, 0.9], bankDelay: [0, 0.4],
    pulseMs: 0.65, jitterA: 0.07, jitterMs: 0.14, wobble: 0.006, pipeHz: 135, pipeFb: 0.6, header: [480, 5], exLP: [560, 3800], drive: 3.0, bias: 0.2,
    sub: 0.8, subHz: 95, order: [2, 0.16], intake: 0.28, intakeHz: [320, 1600], airbox: 230, mech: 0.04, ovAmp: 0.2, misfire: 0.3,
    pops: 1.0, shiftPop: 1.0, bark: 0.8, turbo: { gain: 0.045, lo: 2100, hi: 8200, spool: 0.55, blow: 0.6, flutter: 0.4 }, road: 0.22, wind: 0.12, gain: 1.0 },
  // extra (not a selectable vehicle): cross-plane V8, firing 1-8-4-3-6-5-7-2 -> L R R L R L L R per-bank burble
  v8cross: { type: 'ice', name: 'V8 cross-plane', cyl: 8, idle: 700, redline: 7000, fire: cyc(8, 90), bank: [0, 1, 1, 0, 1, 0, 0, 1], bankAmp: [1, 0.86], bankDelay: [0, 1.3],
    pulseMs: 0.85, jitterA: 0.08, jitterMs: 0.18, wobble: 0.008, pipeHz: 100, pipeFb: 0.62, header: [380, 4], exLP: [420, 2600], drive: 2.8, bias: 0.25,
    sub: 0.9, subHz: 85, order: [1, 0.12], intake: 0.22, intakeHz: [280, 1200], airbox: 190, mech: 0.04, ovAmp: 0.22, misfire: 0.3,
    pops: 0.8, shiftPop: 0.3, bark: 0.7, turbo: null, road: 0.22, wind: 0.12, gain: 1.0 },
  // Grand Caravan 3.6 Pentastar: 60° V6, even 120°, heavy muffling, mild everything
  v6van: { type: 'ice', name: 'V6 van', cyl: 6, idle: 650, redline: 6400, fire: cyc(6, 120), bank: alt(6), bankAmp: [1, 0.95], bankDelay: [0, 0.25],
    pulseMs: 1.1, jitterA: 0.03, jitterMs: 0.08, wobble: 0.003, pipeHz: 85, pipeFb: 0.5, header: [300, 3], exLP: [260, 1300], drive: 1.4, bias: 0.1,
    sub: 0.6, subHz: 80, order: [1.5, 0.08], intake: 0.12, intakeHz: [250, 900], airbox: 170, mech: 0.06, ovAmp: 0.3, misfire: 0.02,
    pops: 0.04, shiftPop: 0, bark: 0.15, turbo: null, road: 0.32, wind: 0.14, gain: 1.0 },
  // Panigale V4 Desmosedici Stradale: 90° V4, 70° offset crankpins "twin pulse" -> fires at 0/90/290/380°
  v4bike: { type: 'ice', name: 'V4 twin-pulse', cyl: 4, idle: 1300, redline: 14500, fire: [0, 90, 290, 380], bank: [0, 1, 0, 1], bankAmp: [1, 0.9], bankDelay: [0, 0.3],
    pulseMs: 0.6, jitterA: 0.12, jitterMs: 0.25, wobble: 0.012, pipeHz: 185, pipeFb: 0.55, header: [600, 5], exLP: [650, 5200], drive: 3.2, bias: 0.25,
    sub: 0.75, subHz: 100, order: [0.5, 0.18], intake: 0.6, intakeHz: [420, 2400], airbox: 300, mech: 0.07, ovAmp: 0.2, misfire: 0.35,
    pops: 1.0, shiftPop: 0.8, bark: 0.8, turbo: null, road: 0.12, wind: 0.3, gain: 1.0 },
  // S 1000 RR: inline-4, 180° flat crank, even 180° firing into a 4-2-1 -> smooth shriek, huge airbox roar
  i4bike: { type: 'ice', name: 'I4 superbike', cyl: 4, idle: 1250, redline: 14600, fire: cyc(4, 180), bank: [0, 1, 1, 0], bankAmp: [1, 0.96], bankDelay: [0, 0.2],
    pulseMs: 0.5, jitterA: 0.06, jitterMs: 0.12, wobble: 0.007, pipeHz: 210, pipeFb: 0.5, header: [700, 5], exLP: [750, 6000], drive: 2.6, bias: 0.2,
    sub: 0.5, subHz: 105, order: [2, 0.2], intake: 0.7, intakeHz: [450, 2800], airbox: 330, mech: 0.07, ovAmp: 0.2, misfire: 0.3,
    pops: 0.9, shiftPop: 0.8, bark: 0.7, turbo: null, road: 0.12, wind: 0.3, gain: 1.0 },
  // EVs: f0 = hzPerMs * speed (rotor mechanical frequency); whine = orders of f0
  ev: { type: 'ev', name: 'Tri-motor EV', hzPerMs: 4.6, orders: [[3, 0.5], [6, 0.24], [2, 0.14], [9, 0.1], [13.4, 0.06], [26.8, 0.025]], detune: [1, 1.0035],
    whine: 0.26, invHz: 2600, inv: 0.012, humHz: 44, hum: 0.16, road: 0.55, wind: 0.32, air: 0, gain: 1.4 },
  evsemi: { type: 'ev', name: 'EV semi', hzPerMs: 3.1, orders: [[2, 0.42], [3, 0.5], [4, 0.2], [6, 0.12], [11.2, 0.06]], detune: [1, 1.004, 0.9965],
    whine: 0.22, invHz: 1500, inv: 0.014, humHz: 31, hum: 0.24, road: 0.75, wind: 0.36, air: 0.4, gain: 1.4 },
  evroadster: { type: 'ev', name: 'EV roadster', hzPerMs: 5.6, orders: [[3, 0.45], [6, 0.36], [9, 0.22], [12, 0.16], [15.5, 0.1], [24, 0.05]], detune: [1, 1.0025],
    whine: 0.3, invHz: 3400, inv: 0.014, humHz: 52, hum: 0.14, road: 0.5, wind: 0.34, air: 0, gain: 1.4 },
};
export const ENGINE_IDS = Object.keys(ENGINE_PROFILES);
const DEFAULT_ID = 'v8';
const IDLE_N = 0.12; // normalised idle rpm from the physics (PHYS.IDLE_RPM)
const SHIFT_CUT = 0.15; // physics torque cut on upshift (PHYS.SHIFT_CUT)
const PARAMS = ['profile', 'rpm', 'load', 'boost', 'speed', 'level', 'limiter', 'popRate', 'regen', 'brake', 'thruster',
  'shiftN', 'shiftAmp', 'barkN', 'blowN', 'blowAmp', 'airN', 'airAmp'];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const OUT_GAIN = 0.3; // engine bus level into the shared compressor (balanced against music bus 0.42)

// ---------------- DSP (runs inside the AudioWorklet; also stringified, so keep it self-contained) ----------------
function engineProcessorMain() {
  const TAU = Math.PI * 2;
  class Rng {
    constructor(s) { this.s = (s >>> 0) || 1; }
    next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 4294967296; }
    bi() { return this.next() * 2 - 1; }
    gauss() { return (this.next() + this.next() + this.next() - 1.5) * 1.41; }
  }
  class Biquad {
    constructor() { this.b0 = 1; this.b1 = 0; this.b2 = 0; this.a1 = 0; this.a2 = 0; this.z1 = 0; this.z2 = 0; }
    set(type, f, q, db, sr) {
      const w = TAU * Math.min(Math.max(f, 10), sr * 0.45) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
      let b0, b1, b2, a0, a1 = -2 * cs, a2;
      if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = b0; a0 = 1 + al; a2 = 1 - al; }
      else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a2 = 1 - al; }
      else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a2 = 1 - al; }
      else { const A = Math.pow(10, db / 40); b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
      this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
      return this;
    }
    run(x) { const y = this.b0 * x + this.z1; this.z1 = this.b1 * x - this.a1 * y + this.z2; this.z2 = this.b2 * x - this.a2 * y; return y; }
  }
  // parameter smoother: per block target, linear per-sample ramp
  class Sm {
    constructor(v, tc) { this.v = v; this.tc = tc; this.d = 0; }
    block(t, n, sr, tcUp, tcDown) {
      const tc = t > this.v ? (tcUp ?? this.tc) : (tcDown ?? this.tc);
      const e = this.v + (t - this.v) * (1 - Math.exp(-n / (Math.max(tc, 1e-4) * sr)));
      this.d = (e - this.v) / n; return this.v;
    }
    tick() { this.v += this.d; return this.v; }
  }

  class IceVoice {
    constructor(p, sr, seed) {
      this.p = p; this.sr = sr; this.rng = new Rng(seed);
      const ev = p.fire.map((a, i) => ({ ph: a / 720, bank: p.bank[i] })).sort((a, b) => a.ph - b.ph);
      // fixed cylinder-to-cylinder spread (amplitude, timing): puts energy on every cycle order (rpm/120 multiples)
      for (const e of ev) { e.a = 1 + (p.cylVar ?? 0.08) * this.rng.gauss(); e.d = (p.cylVar ?? 0.08) * 1.2 * this.rng.gauss(); }
      this.ev = ev; this.next = 0; this.base = 0; this.theta = 0; this.tNext = ev[0].ph;
      this.exc = new Float32Array(4096); this.pos = 0; this.L = 96;
      this.g1 = 0; this.g2 = 0; this.dcx = 0; this.dcy = 0;
      this.comb = new Float32Array(2048); this.cpos = 0; this.clp = 0; this.D = Math.min(2000, Math.round(sr / p.pipeHz));
      this.header = new Biquad().set('pk', p.header[0], 1.4, p.header[1], sr);
      this.muf1 = new Biquad(); this.muf2 = new Biquad();
      this.subLp = new Biquad().set('lp', p.subHz, 0.9, 0, sr); this.subLp2 = new Biquad().set('lp', 150, 0.7, 0, sr); this.subEnv = 0.01;
      this.inBp = new Biquad(); this.airbox = new Biquad().set('bp', p.airbox, 2.2, 0, sr);
      this.mechHp = new Biquad().set('hp', 2800, 0.7, 0, sr);
      this.popBp = new Biquad().set('bp', 1200, 1.2, 0, sr); this.popLp = new Biquad().set('lp', 160, 1.6, 0, sr);
      this.hissBp = new Biquad().set('bp', 5200, 0.8, 0, sr); this.blowBp = new Biquad();
      this.rpm = new Sm(p.idle, 0.03); this.load = new Sm(0, 0.03); this.boost = new Sm(0, 0.05);
      this.wob = 0; this.wobT = 0; this.env = 0; this.popEnv = 0; this.popAmp = 0; this.popDec = 0.995; this.barkEnv = 0;
      this.blowEnv = 0; this.blowAmp = 0; this.limPh = 0; this.limCut = 0; this.ordPh = 0; this.tPh = 0; this.t2Ph = 0; this.t = 0;
      this.flutPh = 0;
    }
    fire(e, frac, load, lim, popRate, fireHz) {
      const p = this.p, r = this.rng;
      const lo = 1 - this.rn, base = p.ovAmp + ((p.idleAmp ?? 0.5) - p.ovAmp) * lo * lo;
      let amp = (base + (1 - base) * load) * p.bankAmp[e.bank] * e.a * (1 + p.jitterA * (1.5 - load) * r.gauss());
      amp *= 1 - 0.9 * lim * this.limCut;
      amp *= 1 + p.bark * this.barkEnv;
      if (load < 0.35 && r.next() < p.misfire * (1 - load) * 0.5) amp *= 0.2 + 0.3 * r.next();
      if (popRate > 0 && r.next() < Math.min(0.6, popRate / fireHz)) this.pop(0.35 + 0.65 * r.next());
      const d = this.L - frac + (p.bankDelay[e.bank] + e.d + p.jitterMs * r.gauss()) * this.sr / 1000;
      const di = Math.floor(d), fr = d - di, k = this.tauNorm * amp, m = 4095;
      this.exc[(this.pos + di) & m] += k * (1 - fr); this.exc[(this.pos + di + 1) & m] += k * fr;
    }
    pop(a) {
      const r = this.rng; this.popEnv = 1; this.popAmp = Math.max(this.popAmp * this.popEnv, a);
      this.popBp.set('bp', 500 + 2200 * r.next(), 0.9 + r.next(), 0, this.sr);
      this.popDec = Math.exp(-1 / ((0.006 + 0.022 * r.next()) * this.sr));
    }
    trigger(name, amp) {
      if (name === 'shift' && this.p.shiftPop > 0) this.pop(this.p.shiftPop * amp * 1.4);
      if (name === 'bark') this.barkEnv = 1;
      if (name === 'blow' && this.p.turbo) { this.blowEnv = 1; this.blowAmp = amp; }
    }
    block(out, n, P) {
      const p = this.p, sr = this.sr, r = this.rng;
      const rpm0 = this.rpm.block(P.rpm, n, sr), load0 = this.load.block(P.load, n, sr, 0.03, 0.05), boost0 = this.boost.block(P.boost, n, sr);
      const rn = this.rn = clamp01((rpm0 - p.idle) / (p.redline - p.idle));
      const tau = p.pulseMs * (1.2 - 0.4 * load0) / 1000;
      this.cA = Math.exp(-1 / (tau * sr)); this.tauNorm = Math.E * tau * sr;
      const fc = p.exLP[0] + (p.exLP[1] - p.exLP[0]) * Math.min(1, 0.25 * rn + 0.75 * load0 * Math.sqrt(rn) + 0.1 * load0);
      this.muf1.set('lp', fc, 0.75, 0, sr); this.muf2.set('lp', fc * 1.6, 0.6, 0, sr);
      this.inBp.set('bp', p.intakeHz[0] + (p.intakeHz[1] - p.intakeHz[0]) * rn, 1.3, 0, sr);
      if (p.turbo) this.blowBp.set('bp', 900 + 1500 * this.blowEnv, 1.1, 0, sr);
      const drive = p.drive * (0.55 + 0.75 * load0 + 0.3 * this.barkEnv);
      const dn = 1 / Math.tanh(drive), bias = p.bias, tb = Math.tanh(bias);
      const fb = p.pipeFb, D = this.D, cA = this.cA, cB = 1 - cA;
      const wobK = Math.exp(-1 / (0.03 * sr)), envK = Math.exp(-1 / (0.004 * sr)), limK = Math.exp(-1 / (0.012 * sr));
      const barkK = Math.exp(-1 / (0.07 * sr)), blowK = Math.exp(-1 / (0.28 * sr)), subK = Math.exp(-1 / (0.15 * sr));
      const tg = p.turbo ? p.turbo.gain : 0, lim = P.limiter, popRate = P.popRate;
      const ordO = p.order[0], ordG = p.order[1], subG = p.sub, inG = p.intake, mechG = p.mech;
      for (let i = 0; i < n; i++) {
        const load = this.load.tick(), boost = this.boost.tick();
        // rev limiter: ~16 Hz ignition cut, rpm dips while cut
        this.limPh += 16 / sr; if (this.limPh >= 1) this.limPh -= 1;
        this.limCut = limK * this.limCut + (1 - limK) * (lim > 0.5 && this.limPh < 0.42 ? 1 : 0);
        if (--this.wobT <= 0) { this.wobT = 200; this.wobTarget = r.gauss(); }
        this.wob = wobK * this.wob + (1 - wobK) * (this.wobTarget || 0);
        const rpm = this.rpm.tick() * (1 - 0.045 * this.limCut * lim) * (1 + p.wobble * (1.6 - rn) * this.wob);
        const cycHz = rpm / 120, inc = cycHz / sr, fireHz = cycHz * p.cyl;
        this.theta += inc;
        while (this.theta >= this.tNext) {
          const e = this.ev[this.next];
          this.fire(e, (this.theta - this.tNext) / inc, load, lim, popRate, fireHz);
          if (++this.next >= this.ev.length) { this.next = 0; this.base += 1; }
          this.tNext = this.base + this.ev[this.next].ph;
        }
        if (this.base > 1e6) { this.base -= 1e6; this.theta -= 1e6; this.tNext -= 1e6; }
        // gamma-2 pulse shaping (two cascaded one-poles) of the excitation train
        const ex = this.exc[this.pos]; this.exc[this.pos] = 0; this.pos = (this.pos + 1) & 4095;
        this.g1 = cA * this.g1 + cB * ex; this.g2 = cA * this.g2 + cB * this.g1;
        let x = this.g2;
        const y0 = x - this.dcx + 0.9985 * this.dcy; this.dcx = x; this.dcy = y0; x = y0;
        this.env = envK * this.env + (1 - envK) * Math.abs(x);
        // exhaust pipe: damped feedback comb + header resonance, drive, muffler
        const dl = this.comb[(this.cpos - D + 2048) & 2047];
        this.clp = 0.55 * this.clp + 0.45 * dl;
        const c = x + fb * this.clp; this.comb[this.cpos] = c; this.cpos = (this.cpos + 1) & 2047;
        let ex2 = this.header.run(c) * 0.5;
        ex2 = (Math.tanh(drive * ex2 + bias) - tb) * dn;
        ex2 = this.muf2.run(this.muf1.run(ex2));
        // body / sub: everything below ~150 Hz of the pulse train (firing fundamental at low rpm, cycle orders from
        // uneven firing / cylinder spread at high rpm), levelled so the low end stays full across the rev range
        let sub = this.subLp2.run(this.subLp.run(x));
        this.subEnv = subK * this.subEnv + (1 - subK) * Math.abs(sub);
        sub = Math.tanh(sub * Math.min(60, 0.35 / (this.subEnv + 1e-4))) * subG * 3.5 * (0.45 + 0.55 * load) * (0.75 + 0.25 * rn);
        this.ordPh += ordO * rpm / 60 / sr; if (this.ordPh >= 1) this.ordPh -= 1;
        const ord = Math.sin(TAU * this.ordPh) * ordG * (0.35 + 0.65 * load) * (0.3 + rn);
        // intake: induction noise gated by the pulse envelope + airbox honk, mostly on throttle
        const nz = r.bi();
        const intake = (this.inBp.run(nz) * this.env * 3 + this.airbox.run(x) * 0.6) * inG * (0.12 + 0.88 * load * load);
        const mech = this.mechHp.run(r.bi()) * mechG * 0.5 * (0.25 + rn) * (0.5 + this.env);
        // pops / crackle
        let pop = 0;
        if (this.popEnv > 1e-4) {
          this.popEnv *= this.popDec; const pe = this.popEnv * this.popAmp;
          pop = this.popBp.run(nz) * pe * 2.2 + this.popLp.run(nz * pe) * 3.5;
        }
        // turbo whistle + hiss + blow-off
        let turbo = 0;
        if (tg > 0) {
          const tf = p.turbo.lo + (p.turbo.hi - p.turbo.lo) * Math.pow(boost, 0.8);
          this.tPh += tf / sr; if (this.tPh >= 1) this.tPh -= 1; this.t2Ph += tf * 2.03 / sr; if (this.t2Ph >= 1) this.t2Ph -= 1;
          turbo = (Math.sin(TAU * this.tPh) + 0.3 * Math.sin(TAU * this.t2Ph)) * tg * boost * (0.3 + 0.7 * load)
            + this.hissBp.run(nz) * tg * 0.9 * boost * load;
          if (this.blowEnv > 1e-4) {
            this.blowEnv *= blowK; this.flutPh += 23 / sr; if (this.flutPh >= 1) this.flutPh -= 1;
            const fl = 1 - p.turbo.flutter * 0.5 * (1 + Math.sin(TAU * this.flutPh));
            turbo += this.blowBp.run(nz) * this.blowEnv * this.blowAmp * p.turbo.blow * fl * Math.min(1, (1 - this.blowEnv) * 40);
          }
        }
        this.barkEnv *= barkK;
        out[i] += (ex2 * 0.55 + sub + ord + intake + mech + pop + turbo) * p.gain;
      }
    }
  }

  class EvVoice {
    constructor(p, sr, seed) {
      this.p = p; this.sr = sr; this.rng = new Rng(seed);
      this.parts = []; for (const [o, g] of p.orders) for (let k = 0; k < p.detune.length; k++) this.parts.push({ o: o * p.detune[k], g: g / Math.sqrt(p.detune.length), ph: this.rng.next() });
      this.speed = new Sm(0, 0.05); this.load = new Sm(0, 0.06); this.regen = new Sm(0, 0.08);
      this.invPh = 0; this.elPh = 0; this.humPh = 0; this.jit = 0;
      this.airEnv = 0; this.airAmp = 0; this.airHp = new Biquad().set('hp', 2400, 0.7, 0, sr); this.airBp = new Biquad().set('bp', 4800, 0.8, 0, sr);
    }
    trigger(name, amp) { if (name === 'air' && this.p.air > 0) { this.airEnv = 1; this.airAmp = amp; } }
    block(out, n, P) {
      const p = this.p, sr = this.sr, r = this.rng;
      this.speed.block(P.speed, n, sr); this.load.block(P.load, n, sr); this.regen.block(P.regen, n, sr);
      const airK = Math.exp(-1 / (0.32 * sr)), jK = Math.exp(-1 / (0.02 * sr)), ny = sr * 0.42;
      for (let i = 0; i < n; i++) {
        const sp = this.speed.tick(), load = this.load.tick(), regen = this.regen.tick();
        const sn = Math.min(1.3, sp / 90), f0 = p.hzPerMs * sp;
        this.jit = jK * this.jit + (1 - jK) * r.bi();
        const torque = load * (1 - 0.45 * Math.min(1, sn)), fadeIn = Math.min(1, sp / 3);
        const wAmp = p.whine * fadeIn * (Math.pow(torque, 0.7) * (0.4 + 0.6 * sn) + regen * 0.55 + 0.04 * sn);
        let w = 0;
        if (wAmp > 1e-5) for (const q of this.parts) {
          const f = f0 * q.o * (1 + 0.0015 * this.jit);
          if (f > ny) continue;
          q.ph += f / sr; if (q.ph >= 1) q.ph -= 1;
          w += Math.sin(TAU * q.ph) * q.g * (f < 80 ? f / 80 : 1);
        }
        // inverter: carrier with sidebands at the electrical frequency, loudest at low speed under load
        this.elPh += f0 * 3 / sr; if (this.elPh >= 1) this.elPh -= 1;
        this.invPh += (p.invHz + 120 * Math.sin(TAU * this.elPh)) / sr; if (this.invPh >= 1) this.invPh -= 1;
        const inv = Math.sin(TAU * this.invPh) * (0.6 + 0.4 * Math.sin(TAU * this.elPh)) * p.inv * (torque + regen * 0.6) * (1.2 - Math.min(1, sp / 30));
        // low synthetic hum (drive unit / cabin), rises gently with speed
        this.humPh += p.humHz * (1 + 0.5 * sn) / sr; if (this.humPh >= 1) this.humPh -= 1;
        const hp = TAU * this.humPh;
        const hum = Math.tanh(1.5 * (Math.sin(hp) + 0.35 * Math.sin(2 * hp) + 0.12 * Math.sin(3 * hp))) * p.hum * (0.45 + 0.4 * torque + 0.25 * regen + 0.3 * sn);
        let air = 0;
        if (this.airEnv > 1e-4) { this.airEnv *= airK; air = this.airBp.run(this.airHp.run(r.bi())) * this.airEnv * this.airAmp * p.air * Math.min(1, (1 - this.airEnv) * 60); }
        out[i] += (w * wAmp + inv + hum + air) * p.gain;
      }
    }
  }

  // speed-driven road (tyre roar + surface rumble) and wind, profile-scaled
  class Road {
    constructor(sr, seed) { this.sr = sr; this.rng = new Rng(seed); this.tyre = new Biquad(); this.rum = new Biquad().set('lp', 85, 0.8, 0, sr); this.wind = new Biquad(); this.speed = new Sm(0, 0.1); }
    block(out, n, P, road, wind) {
      const sr = this.sr, s = this.speed.block(P.speed, n, sr), sn = Math.min(1.3, s / 90);
      this.tyre.set('bp', 380 + 380 * sn, 0.6, 0, sr); this.wind.set('bp', 900 + 900 * sn, 0.5, 0, sr);
      const gt = road * Math.pow(sn, 1.2) * 0.22, gr = road * sn * 0.6, gw = wind * sn * sn * 0.18;
      if (gt + gr + gw < 1e-5) return;
      for (let i = 0; i < n; i++) { const z = this.rng.bi(); out[i] += this.tyre.run(z) * gt + this.rum.run(z) * gr + this.wind.run(this.rng.bi()) * gw; }
    }
  }

  // rocket thruster: band-limited roar + distorted low rumble + crackle
  class Thruster {
    constructor(sr) { this.sr = sr; this.rng = new Rng(777); this.lp = new Biquad(); this.rum = new Biquad().set('lp', 70, 0.9, 0, sr); this.rum2 = new Biquad().set('lp', 140, 0.7, 0, sr); this.cr = new Biquad().set('bp', 2600, 2.5, 0, sr); this.lv = new Sm(0, 0.08); this.ph = 0; }
    block(out, n, P) {
      const sr = this.sr, l0 = this.lv.block(P.thruster, n, sr, 0.08, 0.3);
      if (l0 < 1e-4 && P.thruster < 1e-4) return;
      this.lp.set('lp', 500 + 3200 * l0, 0.6, 0, sr);
      const cp = 260 * l0 / sr, r = this.rng;
      for (let i = 0; i < n; i++) {
        const l = this.lv.tick(), z = r.bi();
        this.ph += 38 / sr; if (this.ph >= 1) this.ph -= 1;
        const rum = Math.tanh(3 * this.rum2.run(this.rum.run(z) * 6)) * (0.7 + 0.3 * Math.sin(TAU * this.ph));
        const crk = this.cr.run(r.next() < cp ? r.bi() * 8 : 0);
        out[i] += (this.lp.run(z) * 0.55 + rum * 0.35 + crk * 0.25) * l * 0.5;
      }
    }
  }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  class EngineProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() { return PARAM_NAMES.map(name => ({ name, defaultValue: 0, automationRate: 'k-rate' })); }
    constructor(opts) {
      super();
      this.profiles = opts.processorOptions.profiles; this.seed = 1234; this.sr = sampleRate;
      this.idx = -1; this.cur = null; this.old = null; this.x = 1; this.alive = true;
      this.counts = {}; this.road = new Road(sampleRate, 99); this.thr = new Thruster(sampleRate);
      this.lvl = 0; this.buf = new Float32Array(128); this.buf2 = new Float32Array(128); this.rl = 0; this.wl = 0;
      this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; };
    }
    voice(i) { const p = this.profiles[i]; this.seed = (this.seed * 1103515245 + 12345) >>> 0; return p.type === 'ev' ? new EvVoice(p, this.sr, this.seed) : new IceVoice(p, this.sr, this.seed); }
    process(inputs, outputs, params) {
      const out = outputs[0][0]; if (!out) return this.alive;
      const n = out.length, P = {};
      for (const k of PARAM_NAMES) P[k] = params[k][0];
      const idx = Math.max(0, Math.min(this.profiles.length - 1, Math.round(P.profile)));
      if (idx !== this.idx) { if (this.cur) { this.old = this.cur; this.x = 0; } this.cur = this.voice(idx); this.idx = idx; }
      for (const [k, name, amp] of [['shiftN', 'shift', 'shiftAmp'], ['barkN', 'bark', null], ['blowN', 'blow', 'blowAmp'], ['airN', 'air', 'airAmp']]) {
        if (this.counts[k] === undefined) this.counts[k] = P[k];
        if (P[k] !== this.counts[k]) { this.counts[k] = P[k]; this.cur.trigger(name, amp ? P[amp] : 1); }
      }
      const a = this.buf; a.fill(0); this.cur.block(a, n, P);
      if (!Number.isFinite(a[n - 1])) { this.cur = this.voice(idx); a.fill(0); }
      const xs = 1 / (0.25 * this.sr);
      if (this.old) { const b = this.buf2; b.fill(0); this.old.block(b, n, P); for (let i = 0; i < n; i++) { this.x = Math.min(1, this.x + xs); a[i] = a[i] * this.x + b[i] * (1 - this.x); } if (this.x >= 1) this.old = null; }
      const cp = this.profiles[idx];
      this.rl += ((cp.road || 0) - this.rl) * 0.02; this.wl += ((cp.wind || 0) - this.wl) * 0.02;
      this.road.block(a, n, P, this.rl, this.wl); this.thr.block(a, n, P);
      const lk = 1 - Math.exp(-n / (0.08 * this.sr)), l0 = this.lvl; this.lvl += (P.level - this.lvl) * lk; const dl = (this.lvl - l0) / n;
      for (let i = 0; i < n; i++) { const g = l0 + dl * i, v = a[i] * g; out[i] = Number.isFinite(v) ? Math.tanh(v) : 0; }
      for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
      return this.alive;
    }
  }
  registerProcessor('neon-engine', EngineProcessor);
}

let blobURL = null;
function processorURL() {
  if (!blobURL) {
    const src = `const PARAM_NAMES = ${JSON.stringify(PARAMS)};\n(${engineProcessorMain.toString()})();\n`;
    blobURL = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
  }
  return blobURL;
}
const loadedCtx = new WeakMap();

class WorkletBackend {
  static async create(ctx, dest, id) {
    if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') throw new Error('no AudioWorklet');
    if (!loadedCtx.has(ctx)) loadedCtx.set(ctx, ctx.audioWorklet.addModule(processorURL()));
    await Promise.race([loadedCtx.get(ctx), new Promise((_, rej) => setTimeout(() => rej(new Error('worklet load timeout')), 3000))]);
    return new WorkletBackend(ctx, dest, id);
  }
  constructor(ctx, dest, id) {
    this.ctx = ctx; this.kind = 'worklet';
    this.node = new AudioWorkletNode(ctx, 'neon-engine', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1],
      processorOptions: { profiles: ENGINE_IDS.map(id => ENGINE_PROFILES[id]) } });
    this.node.connect(dest);
    this.p = {}; for (const k of PARAMS) this.p[k] = this.node.parameters.get(k);
    this.p.profile.value = Math.max(0, ENGINE_IDS.indexOf(id));
    this.failed = false; this.node.onprocessorerror = () => { this.failed = true; this.onfail?.(); };
  }
  set(v, t) { for (const k in v) { const prm = this.p[k]; if (prm) { if (k === 'profile') v[k] = ENGINE_IDS.indexOf(v[k]); prm.setValueAtTime(v[k], t); } } }
  dispose() { try { this.node.port.postMessage('stop'); this.node.disconnect(); } catch (e) { /* already gone */ } }
}

// ---------------- native-node fallback ----------------
function noiseBuffer(ctx, sec, seed) {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0); let s = seed >>> 0 || 1;
  for (let i = 0; i < d.length; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; d[i] = s / 2147483648 - 1; }
  return b;
}
// one engine cycle of gamma pulses at the profile's firing angles, as a PeriodicWave over the cycle frequency (rpm/120)
function cycleWave(ctx, p, sharp, seed) {
  const H = 160, re = new Float32Array(H + 1), im = new Float32Array(H + 1), mid = (p.idle + p.redline) / 2, cycMs = 120000 / mid;
  const w = p.pulseMs * (sharp ? 0.85 : 1.25) / cycMs; let s = seed;
  for (let k = 0; k < p.fire.length; k++) {
    s = (s * 1103515245 + 12345) >>> 0; const ja = 1 + p.jitterA * (s / 4294967296 - 0.5) * 2;
    const a = p.bankAmp[p.bank[k]] * ja, ph = p.fire[k] / 720 + p.bankDelay[p.bank[k]] / cycMs;
    for (let h = 1; h <= H; h++) {
      const x = 2 * Math.PI * h * w, den = (1 + x * x) * (1 + x * x), cr = (1 - x * x) / den, ci = -2 * x / den; // 1/(1+jx)^2
      const th = -2 * Math.PI * h * ph, c = Math.cos(th), sn = Math.sin(th);
      re[h] += 2 * a * w * (cr * c - ci * sn); im[h] -= 2 * a * w * (cr * sn + ci * c);
    }
  }
  return ctx.createPeriodicWave(re, im);
}
// low-order cycle wave for the native sub layer: firing order + its harmonics + weaker cycle orders (cylinder spread)
function subWave(ctx, p) {
  const H = p.cyl * 2, fo = p.cyl / 2, re = new Float32Array(H + 1), im = new Float32Array(H + 1), a = new Float32Array(H + 1);
  for (let k = 1; k <= H; k++) { a[k] = k % fo === 0 ? 1 / (k / fo) : 0.22 + (p.wobble || 0) * 2; im[k] = a[k] * Math.sin(k * 2.399); re[k] = a[k] * Math.cos(k * 2.399); }
  return { wave: ctx.createPeriodicWave(re, im, { disableNormalization: true }), amps: a };
}
function tanhCurve(drive, bias) { const n = 2048, c = new Float32Array(n), tb = Math.tanh(bias), dn = 1 / Math.tanh(drive); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (Math.tanh(drive * x + bias) - tb) * dn; } return c; }

class NativeVoice {
  constructor(ctx, p, out, shared) {
    this.ctx = ctx; this.p = p; this.sh = shared; this.nodes = []; this.rng = 0x9e3779b9;
    const g = this.out = ctx.createGain(); g.gain.value = 0; g.connect(out);
    const N = n => { this.nodes.push(n); return n; };
    const gain = v => { const x = N(ctx.createGain()); x.gain.value = v; return x; };
    const biq = (type, f, q, db = 0) => { const b = N(ctx.createBiquadFilter()); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; };
    const osc = (type, f) => { const o = N(ctx.createOscillator()); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.start(); return o; };
    const noise = () => { const s = N(ctx.createBufferSource()); s.buffer = shared.noise; s.loop = true; s.start(0, Math.random() * 2); return s; };
    this.gain = gain; this.biq = biq; this.osc = osc; this.noise = noise;
    if (p.type === 'ice') {
      const f0 = p.idle / 120;
      this.oOn = osc(cycleWave(ctx, p, true, 11), f0); this.oOff = osc(cycleWave(ctx, p, false, 23), f0);
      this.gOn = gain(0); this.gOff = gain(1); this.oOn.connect(this.gOn); this.oOff.connect(this.gOff);
      const sum = gain(1); this.gOn.connect(sum); this.gOff.connect(sum);
      const jit = noise(), jlp = biq('lowpass', 12, 0.7); this.jitG = gain(p.wobble * 1731 * 4); jit.connect(jlp).connect(this.jitG);
      this.jitG.connect(this.oOn.detune); this.jitG.connect(this.oOff.detune);
      this.pre = gain(0.5); this.shaper = N(ctx.createWaveShaper()); this.shaper.curve = tanhCurve(p.drive, p.bias); this.shaper.oversample = '2x';
      const pipe = biq('peaking', p.pipeHz, 2.5, 7), pipe2 = biq('peaking', p.pipeHz * 3, 3, 4), head = biq('peaking', p.header[0], 1.4, p.header[1]);
      this.muf1 = biq('lowpass', p.exLP[0], 0.75); this.muf2 = biq('lowpass', p.exLP[0] * 1.6, 0.6);
      this.exG = gain(0.4);
      sum.connect(pipe).connect(pipe2).connect(head).connect(this.pre).connect(this.shaper).connect(this.muf1).connect(this.muf2).connect(this.exG).connect(g);
      const sw = subWave(ctx, p); this.subAmps = sw.amps; this.subO = osc(sw.wave, f0); this.jitG.connect(this.subO.detune);
      const sl = biq('lowpass', 150, 0.7), sl2 = biq('lowpass', 150, 0.7), ss = N(ctx.createWaveShaper()); ss.curve = tanhCurve(1.2, 0);
      this.subG = gain(0); this.subO.connect(sl).connect(sl2).connect(ss).connect(this.subG).connect(g);
      this.ord = osc('sine', p.order[0] * p.idle / 60); this.ordG = gain(0); this.ord.connect(this.ordG).connect(g);
      // intake: noise band-pass amplitude-modulated at the firing frequency
      this.inBp = biq('bandpass', p.intakeHz[0], 1.3); this.inVca = gain(0.5); this.inG = gain(0);
      this.am = osc('sine', p.idle * p.cyl / 120); const amG = gain(0.5); this.am.connect(amG).connect(this.inVca.gain);
      noise().connect(this.inBp).connect(this.inVca).connect(this.inG).connect(g);
      const ab = biq('bandpass', p.airbox, 2.2); this.abG = gain(0); sum.connect(ab).connect(this.abG).connect(g);
      // limiter: square LFO gates the exhaust and dips pitch
      this.lfo = osc('square', 16); this.limG = gain(0); this.limP = gain(0); this.lfo.connect(this.limG).connect(this.exG.gain); this.lfo.connect(this.limP);
      this.limP.connect(this.oOn.detune); this.limP.connect(this.oOff.detune);
      if (p.turbo) {
        this.tw = osc('sine', p.turbo.lo); this.twG = gain(0); this.tw.connect(this.twG).connect(g);
        this.hiss = biq('bandpass', 5200, 0.8); this.hissG = gain(0); noise().connect(this.hiss).connect(this.hissG).connect(g);
      }
    } else {
      this.parts = [];
      for (const [o, a] of p.orders) for (const dt of p.detune) { const og = gain(0), x = osc('sine', 1); x.connect(og).connect(g); this.parts.push({ o: o * dt, a: a / Math.sqrt(p.detune.length), osc: x, g: og }); }
      this.inv = osc('sine', p.invHz); this.invFm = osc('sine', 1); const fmG = gain(120); this.invFm.connect(fmG).connect(this.inv.frequency);
      this.invG = gain(0); this.inv.connect(this.invG).connect(g);
      this.hum = osc('sine', p.humHz); this.hum2 = osc('sine', p.humHz * 2); const h2 = gain(0.35); this.hum2.connect(h2);
      const hs = N(ctx.createWaveShaper()); hs.curve = tanhCurve(1.5, 0); this.humG = gain(0); this.hum.connect(hs); h2.connect(hs); hs.connect(this.humG).connect(g);
    }
    this.tyre = biq('bandpass', 400, 0.6); this.rum = biq('lowpass', 85, 0.8); this.wind = biq('bandpass', 900, 0.5);
    this.tyreG = gain(0); this.rumG = gain(0); this.windG = gain(0);
    const rn = noise(); rn.connect(this.tyre).connect(this.tyreG).connect(g); rn.connect(this.rum).connect(this.rumG).connect(g); noise().connect(this.wind).connect(this.windG).connect(g);
  }
  rand() { let x = this.rng; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.rng = x; return x / 4294967296; }
  burst(t, f, q, dur, amp, attack = 0.001) {
    const ctx = this.ctx, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), e = ctx.createGain();
    s.buffer = this.sh.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + attack); e.gain.setTargetAtTime(0, t + attack, dur / 3);
    s.connect(b).connect(e).connect(this.out); s.start(t, this.rand() * 1.5); s.stop(t + attack + dur * 2.5);
    return b;
  }
  pop(t, a) {
    this.burst(t, 500 + 2200 * this.rand(), 1 + this.rand(), 0.006 + 0.02 * this.rand(), a * 0.9);
    this.burst(t, 140, 1.5, 0.03, a * 1.4);
  }
  set(v, t, dt) {
    const p = this.p, T = (prm, x, tc = 0.03) => prm.setTargetAtTime(x, t, tc), sn = Math.min(1.3, v.speed / 90);
    T(this.tyreG.gain, p.road * Math.pow(sn, 1.2) * 0.22, 0.1); T(this.rumG.gain, p.road * sn * 0.6, 0.1); T(this.windG.gain, p.wind * sn * sn * 0.18, 0.1);
    T(this.tyre.frequency, 380 + 380 * sn, 0.1); T(this.wind.frequency, 900 + 900 * sn, 0.1);
    if (p.type === 'ice') {
      const rn = clamp((v.rpm - p.idle) / (p.redline - p.idle), 0, 1), f = v.rpm / 120, L = v.load;
      for (const o of [this.oOn, this.oOff]) T(o.frequency, f);
      T(this.gOn.gain, L); T(this.gOff.gain, p.ovAmp + (1 - L) * 0.2);
      T(this.pre.gain, 0.5 * (0.55 + 0.75 * L));
      const fc = p.exLP[0] + (p.exLP[1] - p.exLP[0]) * Math.min(1, 0.25 * rn + 0.75 * L * Math.sqrt(rn) + 0.1 * L);
      T(this.muf1.frequency, fc, 0.05); T(this.muf2.frequency, fc * 1.6, 0.05);
      let E = 0; for (let k = 1; k < this.subAmps.length; k++) { const r = k * f / 150; E += this.subAmps[k] * this.subAmps[k] / (1 + r * r * r * r * r * r * r * r); }
      T(this.subO.frequency, f); T(this.subG.gain, p.sub * 1.75 * (0.45 + 0.55 * L) * (0.75 + 0.25 * rn) * (1 + 2.5 * (1 - rn) * (1 - rn)) * Math.min(6, 0.6 / Math.sqrt(E + 1e-6))); T(this.ord.frequency, p.order[0] * v.rpm / 60); T(this.ordG.gain, p.order[1] * (0.35 + 0.65 * L) * (0.3 + rn));
      T(this.am.frequency, f * p.cyl); T(this.inBp.frequency, p.intakeHz[0] + (p.intakeHz[1] - p.intakeHz[0]) * rn, 0.05);
      T(this.inG.gain, p.intake * 0.25 * (0.12 + 0.88 * L * L)); T(this.abG.gain, p.intake * 0.5 * (0.12 + 0.88 * L * L));
      T(this.limG.gain, v.limiter ? 0.35 : 0, 0.01); T(this.limP.gain, v.limiter ? 35 : 0, 0.01);
      if (p.turbo) { T(this.tw.frequency, p.turbo.lo + (p.turbo.hi - p.turbo.lo) * Math.pow(v.boost, 0.8), 0.05); T(this.twG.gain, p.turbo.gain * 0.7 * v.boost * (0.3 + 0.7 * L), 0.05); T(this.hissG.gain, p.turbo.gain * 2 * v.boost * L, 0.05); }
      const n = v.popRate * dt; let k = Math.floor(n) + (this.rand() < n % 1 ? 1 : 0);
      while (k-- > 0) this.pop(t + this.rand() * dt, 0.35 + 0.65 * this.rand());
    } else {
      const torque = v.load * (1 - 0.45 * Math.min(1, sn)), f0 = p.hzPerMs * v.speed, fadeIn = Math.min(1, v.speed / 3), ny = this.ctx.sampleRate * 0.42;
      const wAmp = p.whine * fadeIn * (Math.pow(torque, 0.7) * (0.4 + 0.6 * sn) + v.regen * 0.55 + 0.04 * sn);
      for (const q of this.parts) { const fq = f0 * q.o; T(q.osc.frequency, Math.min(fq, ny)); T(q.g.gain, fq > ny ? 0 : wAmp * q.a * (fq < 80 ? fq / 80 : 1)); }
      T(this.invFm.frequency, Math.max(0.1, f0 * 3)); T(this.invG.gain, p.inv * (torque + v.regen * 0.6) * (1.2 - Math.min(1, v.speed / 30)) * 0.8);
      T(this.hum.frequency, p.humHz * (1 + 0.5 * sn), 0.1); T(this.hum2.frequency, 2 * p.humHz * (1 + 0.5 * sn), 0.1);
      T(this.humG.gain, p.hum * (0.45 + 0.4 * torque + 0.25 * v.regen + 0.3 * sn));
    }
  }
  trigger(name, amp, t) {
    const p = this.p;
    if (name === 'shift' && p.shiftPop > 0) this.pop(t, p.shiftPop * amp * 1.4);
    if (name === 'bark' && p.type === 'ice') { this.pre.gain.setValueAtTime(0.5 * (1.3 + p.bark), t); this.pop(t + 0.01, p.bark * 0.4); }
    if (name === 'blow' && p.turbo) { const b = this.burst(t, 2400, 1.1, 0.28, amp * p.turbo.blow * 0.9, 0.025); b.frequency.setTargetAtTime(900, t, 0.25); }
    if (name === 'air' && p.air) this.burst(t, 4800, 0.8, 0.32 * (amp < 0.6 ? 0.5 : 1), amp * p.air * 1.4, 0.015);
  }
  fade(to, t, tc) { this.out.gain.setTargetAtTime(to * this.p.gain, t, tc); }
  dispose() { for (const n of this.nodes) { try { n.stop?.(); } catch (e) { /* not started */ } try { n.disconnect(); } catch (e) { /* ok */ } } this.out.disconnect(); }
}

class NativeBackend {
  constructor(ctx, dest) {
    this.ctx = ctx; this.kind = 'native';
    this.bus = ctx.createGain(); this.bus.gain.value = 0;
    // safety soft clip: input * 0.5 into a tanh(2x) curve == tanh(x) for |x| <= 2
    this.clip = ctx.createWaveShaper(); const cc = new Float32Array(2048); for (let i = 0; i < 2048; i++) cc[i] = Math.tanh(2 * (i / 2047 * 2 - 1)); this.clip.curve = cc;
    this.pre = ctx.createGain(); this.pre.gain.value = 0.5;
    this.bus.connect(this.pre).connect(this.clip).connect(dest);
    this.shared = { noise: noiseBuffer(ctx, 3, 4242) };
    this.voice = null; this.idx = null; this.counts = {}; this.lastT = null;
    // thruster
    const thrN = ctx.createBufferSource(); thrN.buffer = this.shared.noise; thrN.loop = true; thrN.start();
    this.thrLp = ctx.createBiquadFilter(); this.thrLp.type = 'lowpass'; this.thrLp.frequency.value = 500; this.thrLp.Q.value = 0.6;
    const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 80; const rs = ctx.createWaveShaper(); rs.curve = tanhCurve(3, 0); const rg = ctx.createGain(); rg.gain.value = 0.35;
    this.thrG = ctx.createGain(); this.thrG.gain.value = 0;
    thrN.connect(this.thrLp).connect(this.thrG); thrN.connect(rl).connect(rs).connect(rg).connect(this.thrG); this.thrG.connect(this.bus);
    this.thrNodes = [thrN];
  }
  set(v, t) {
    const dt = this.lastT === null ? 1 / 60 : clamp(t - this.lastT, 1 / 240, 0.1); this.lastT = t;
    if (v.profile !== this.idx) {
      const old = this.voice; this.idx = v.profile;
      this.voice = new NativeVoice(this.ctx, ENGINE_PROFILES[v.profile], this.bus, this.shared); this.voice.fade(1, t, 0.08);
      if (old) { old.fade(0, t, 0.08); setTimeout(() => old.dispose(), 800); }
      this.counts = { shiftN: v.shiftN, barkN: v.barkN, blowN: v.blowN, airN: v.airN };
    }
    this.voice.set(v, t, dt);
    for (const [k, name, a] of [['shiftN', 'shift', 'shiftAmp'], ['barkN', 'bark', null], ['blowN', 'blow', 'blowAmp'], ['airN', 'air', 'airAmp']])
      if (v[k] !== this.counts[k]) { this.counts[k] = v[k]; this.voice.trigger(name, a ? v[a] : 1, t); }
    this.bus.gain.setTargetAtTime(v.level, t, 0.08);
    this.thrG.gain.setTargetAtTime(v.thruster * 0.32, t, v.thruster > this.thrLast ? 0.08 : 0.3); this.thrLast = v.thruster;
    this.thrLp.frequency.setTargetAtTime(500 + 3200 * v.thruster, t, 0.08);
  }
  dispose() { this.voice?.dispose(); this.thrNodes.forEach(n => { try { n.stop(); } catch (e) { /* ok */ } }); this.bus.disconnect(); this.pre.disconnect(); this.clip.disconnect(); }
}

// ---------------- control layer (main thread, shared by both backends) ----------------
export class EngineSound {
  // mode: 'auto' (worklet, fall back to native), 'worklet', 'native'
  constructor(ctx, dest, { profile = DEFAULT_ID, mode = 'auto' } = {}) {
    this.ctx = ctx; this.id = ENGINE_PROFILES[profile] ? profile : DEFAULT_ID; this.thruster = 0;
    this.out = ctx.createGain(); this.out.gain.value = OUT_GAIN; this.out.connect(dest);
    this.s = { lastT: null, prevAs: 0, acc: 0, free: IDLE_N, load: 0, loadT: 0, boost: 0, lift: 0, gear: 1, cutUntil: -1, bark: false, blipUntil: -1,
      shiftN: 0, barkN: 0, blowN: 0, airN: 0, shiftAmp: 1, blowAmp: 0, airAmp: 0, airOn: false };
    this.backend = null; this.mode = 'pending';
    const native = () => { if (this.backend) this.backend.dispose(); this.backend = new NativeBackend(ctx, this.out); this.mode = 'native'; };
    this.ready = (mode === 'native' ? Promise.reject(new Error('native requested')) : WorkletBackend.create(ctx, this.out, this.id))
      .then(b => { this.backend = b; this.mode = 'worklet'; b.onfail = () => { console.warn('engine worklet failed, using native nodes'); native(); }; })
      .catch(e => {
        if (mode === 'worklet') throw e;
        this.fallbackReason = String(e && e.message || e); if (mode === 'auto') console.info('engine: native-node fallback (' + this.fallbackReason + ')');
        native();
        // slow worklet load (busy main thread): keep native nodes meanwhile, upgrade once the module is in
        if (mode === 'auto' && loadedCtx.has(ctx)) loadedCtx.get(ctx).then(() => {
          if (this.disposed || this.mode !== 'native') return;
          const old = this.backend, t = ctx.currentTime;
          this.backend = new WorkletBackend(ctx, this.out, this.id); this.mode = 'worklet'; this.upgraded = true;
          this.backend.onfail = () => { console.warn('engine worklet failed, using native nodes'); native(); };
          old.bus.gain.cancelScheduledValues(t); old.bus.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => old.dispose(), 400);
        }, () => {});
      })
      .then(() => this.mode);
  }
  setEngine(id) { if (ENGINE_PROFILES[id]) this.id = id; }
  setThruster(level) { this.thruster = clamp(+level || 0, 0, 1); }
  // speed m/s (signed), throttle bool|0..1, gear 1..6, rpm 0..1 normalised (idle 0.12); brake 0..1 optional (inferred from deceleration)
  update({ speed = 0, throttle = 0, boosting = false, active = false, gear = 1, rpm = null, brake = null } = {}) {
    if (!this.backend) return;
    const S = this.s, p = ENGINE_PROFILES[this.id], t = this.ctx.currentTime;
    let dt = S.lastT === null ? 1 / 60 : t - S.lastT; if (!(dt > 0) || dt > 0.25) dt = 1 / 60; S.lastT = t;
    const k = tc => 1 - Math.exp(-dt / tc);
    const as = Math.abs(speed) || 0, acc = (as - S.prevAs) / dt; S.prevAs = as;
    S.acc += (clamp(acc, -60, 60) - S.acc) * k(0.12);
    const drag = 0.6 + 0.00045 * as * as;
    let thr = typeof throttle === 'number' ? clamp(throttle, 0, 1) : throttle ? 1 : 0;
    // autodrive / bots don't report throttle: infer it from acceleration (or a held cruise)
    if (active && as > 2 && thr === 0) thr = S.acc > 0.8 ? clamp(0.45 + (S.acc - 0.8) / 6, 0, 1) : S.acc > -0.4 * drag ? 0.35 : 0;
    const brk = brake !== null && brake !== undefined ? clamp(+brake, 0, 1) : (thr < 0.1 && as > 1 ? clamp((-S.acc - drag - 2.5) / 9, 0, 1) : 0);
    // normalised rpm: physics when moving; free-rev model when stationary / in menus
    const moving = active && as > 0.5;
    const freeT = active ? IDLE_N + thr * 0.9 : IDLE_N;
    S.free += (freeT - S.free) * k(freeT > S.free ? 0.2 : 0.38);
    let rn = moving && rpm !== null && rpm !== undefined && isFinite(rpm) ? rpm : moving ? clamp(IDLE_N + as / 90, IDLE_N, 1) : S.free;
    if (moving) S.free = Math.max(IDLE_N, rn);
    rn = clamp(rn, IDLE_N, 1);
    const ice = p.type === 'ice', g = gear | 0 || 1;
    if (ice && moving && g > S.gear) { S.cutUntil = t + SHIFT_CUT; S.bark = true; S.shiftN++; S.shiftAmp = clamp(0.5 + S.load, 0, 1.3); if (p.turbo && S.boost > 0.3) { S.blowN++; S.blowAmp = S.boost * 0.45; } }
    if (ice && moving && g < S.gear && thr < 0.1) { S.blipUntil = t + 0.12; S.lift = Math.max(S.lift, 0.6); }
    S.gear = g;
    let loadT = active ? thr : 0;
    if (t < S.cutUntil) loadT = 0; else if (S.bark) { S.bark = false; S.barkN++; }
    if (t < S.blipUntil) loadT = Math.max(loadT, 0.65);
    if (S.loadT > 0.6 && loadT < 0.2 && rn > 0.3 && t >= S.cutUntil) { S.lift = 1; if (p.turbo && S.boost > 0.3) { S.blowN++; S.blowAmp = S.boost; } }
    S.loadT = loadT; S.lift *= 1 - k(0.9);
    S.load += (loadT - S.load) * k(loadT > S.load ? 0.035 : 0.05);
    const boostT = p.turbo ? S.load * clamp((rn - 0.15) / 0.45, 0, 1) : 0;
    S.boost += (boostT - S.boost) * k(boostT > S.boost ? p.turbo?.spool || 0.5 : 0.3);
    const limiter = ice && rn >= 0.985 && S.load > 0.5 ? 1 : 0;
    const popRate = ice && active ? p.pops * (S.lift * 14 + (1 - S.load) * clamp((rn - 0.3) / 0.5, 0, 1) * 2.5) : 0;
    const regen = (1 - S.load) * clamp(as / 8, 0, 1) * (0.3 + 0.7 * brk);
    if (p.air) {
      if (!S.airOn && brk > 0.45 && as > 4) { S.airOn = true; S.airN++; S.airAmp = 1; }
      else if (S.airOn && brk < 0.08) { S.airOn = false; S.airN++; S.airAmp = 0.45; }
    }
    const realRpm = ice ? p.idle + (rn - IDLE_N) / (1 - IDLE_N) * (p.redline - p.idle) : 0;
    this.state = { rpm: realRpm, rn, load: S.load, boost: S.boost, brake: brk, limiter, popRate, gear: g };
    this.backend.set({ profile: this.id, rpm: realRpm, load: S.load, boost: S.boost, speed: as, level: active ? 1 : 0.4, limiter, popRate,
      regen: ice ? 0 : regen, brake: brk, thruster: this.thruster, shiftN: S.shiftN, shiftAmp: S.shiftAmp, barkN: S.barkN,
      blowN: S.blowN, blowAmp: S.blowAmp, airN: S.airN, airAmp: S.airAmp }, t);
  }
  dispose() { this.disposed = true; this.backend?.dispose(); this.out.disconnect(); }
}

// ---------------- offline demo: idle -> blip to limiter -> full throttle through the gears -> lift-off -> braking ----------------
// gearbox mirrors js/vehicles.js (PHYS.GEAR_TOP / SHIFT_UP / SHIFT_DOWN / IDLE_RPM, torque curve)
const GEAR_TOP = [0.24, 0.39, 0.54, 0.69, 0.84, 1.0], GEAR_PULL = [0.66, 0.84, 0.99, 1.1, 1.17, 1.21];
export function demoScript(seconds = 20, { vmax = 88, accel = 34 } = {}) {
  const fps = 60, frames = [], torque = r => clamp(0.68 + 0.95 * r - 0.68 * r * r, 0, 1.05);
  let v = 0, gear = 1, cut = 0, thrust = 0;
  const rpmAt = (g, s) => clamp(s / (GEAR_TOP[g - 1] * vmax), IDLE_N, 1);
  const T = x => x * seconds / 20;
  for (let i = 0; i < seconds * fps; i++) {
    const t = i / fps, dt = 1 / fps;
    let throttle = false, brake = 0;
    if (t >= T(2) && t < T(2.8)) throttle = true;           // stationary blip to the limiter
    if (t >= T(4) && t < T(13.5)) throttle = true;          // launch + full throttle through the gears
    if (t >= T(17)) brake = 1;                              // hard braking to a stop
    thrust = t >= T(9) && t < T(12.5) ? 1 : 0;              // thruster burst (heard on evroadster demo only)
    cut = Math.max(0, cut - dt);
    if (gear < 6 && rpmAt(gear, v) > 0.92) { gear++; cut = SHIFT_CUT; } else if (gear > 1 && rpmAt(gear, v) < 0.45) gear--;
    const rpm = rpmAt(gear, v), drag = 0.6 + 0.00045 * v * v;
    let ax = throttle && t >= T(4) ? (cut > 0 ? 0 : accel * GEAR_PULL[gear - 1] * torque(rpm)) * (1 - Math.pow(v / vmax, 2)) : -Math.sign(v) * drag;
    if (brake) ax -= v > 1 ? 12 + 0.0025 * v * v : 0;
    v = Math.max(0, v + ax * dt);
    frames.push({ t, speed: v, throttle, gear, rpm, thrust, active: true });
  }
  return frames;
}
export async function renderEngineDemo(id = DEFAULT_ID, { seconds = 20, sampleRate = 48000, mode = 'auto', thruster = id === 'evroadster', chain = true } = {}) {
  const ctx = new OfflineAudioContext(1, Math.round(seconds * sampleRate), sampleRate);
  let dest = ctx.destination;
  if (chain) { // same bus as the game: engine -> DynamicsCompressor -> master 0.55
    const master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.connect(master); dest = comp;
  }
  const eng = new EngineSound(ctx, dest, { profile: id, mode }); const usedMode = await eng.ready;
  const frames = demoScript(seconds), trace = [];
  frames.forEach((f, i) => ctx.suspend(i / 60).then(() => {
    eng.setThruster(thruster ? f.thrust : 0);
    eng.update({ speed: f.speed, throttle: f.throttle, active: f.active, gear: f.gear, rpm: f.rpm });
    if (i % 6 === 0) trace.push({ t: f.t, kmh: f.speed * 3.6, gear: f.gear, ...eng.state });
    ctx.resume();
  }));
  const t0 = performance.now(); const buffer = await ctx.startRendering(); const ms = performance.now() - t0;
  eng.dispose();
  return { buffer, mode: usedMode, renderMs: ms, trace };
}
if (typeof window !== 'undefined') window.__engineDemo = renderEngineDemo;
