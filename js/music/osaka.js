const IN = [62, 63, 67, 69, 70];
const deg = d => IN[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
const prog = [
  { b: 39, p: [51, 55, 58, 62], o: 1 },
  { b: 38, p: [50, 53, 57, 60], o: 0 },
  { b: 43, p: [55, 58, 62, 65], o: 2 },
  { b: 45, p: [57, 62, 67, 70], o: 3 },
];
const P1 = [[0, 5, 3], [3, 4, 1], [4, 5, 2], [6, 7, 2], [8, 8, 4, 1], [12, 7, 2], [14, 5, 2], [16, 4, 3], [19, 3, 1], [20, 4, 4], [24, 2, 2], [26, 3, 2], [28, 4, 4]];
const P2 = [[0, 5, 2], [2, 7, 2], [4, 8, 2], [6, 9, 2], [8, 10, 6, 1], [14, 9, 2], [16, 8, 2], [18, 7, 2], [20, 5, 4], [24, 7, 2], [26, 5, 2], [28, 4, 2], [30, 3, 2]];
const P4 = [[0, 4, 2], [2, 5, 2], [4, 4, 2], [6, 3, 2], [8, 2, 4], [12, 3, 4], [16, 0, 8, 1], [24, -1, 2], [26, 0, 2], [28, 2, 4]];
const S1 = [[0, 5, 12, 1], [12, 4, 4], [16, 3, 8], [24, 2, 4], [28, 0, 4]];
const S2 = [[0, 3, 6], [6, 4, 2], [8, 5, 8, 1], [16, 7, 12], [28, 5, 4]];
const RIFF = [0, null, 0, 2, null, 3, 2, null, 4, null, 3, 2, 0, null, -1, 0];
const ARP = [0, 2, 4, 5, 7, 5, 4, 2];

export default {
  bpm: 122,
  bars: 32,
  setup() {},
  step(a, t, step) {
    const spb = a.spb;
    const st = step % 16, bar = Math.floor(step / 16) % 32, sec = Math.floor(bar / 8), sb = bar % 8;
    const ch = prog[bar % 4], ph = (sb % 2) * 16 + st;
    // drums
    if (sec === 1 || sec === 2) {
      if (st % 4 === 0) { a.kick(t); a.duck(t); }
      if (st === 4 || st === 12) a.clap(t, 0.22);
      if (st % 2 === 1) a.hat(t, st % 4 === 3 ? 0.05 : 0.025);
      if (sec === 2 && st % 2 === 0) a.hat(t, 0.012);
    } else if (sec === 3) {
      if (st === 0 || st === 10) { a.kick(t); a.duck(t); }
      if (st === 8) a.clap(t, 0.2);
    }
    // taiko
    if (sec === 0 && st === 0 && sb % 2 === 0) a.taiko(t, 0.45);
    if (sec === 0 && sb === 7 && st >= 8 && st % 2 === 0) a.taiko(t, 0.18 + st * 0.02, true);
    if (sec === 2) { if (st === 0 || st === 6 && sb % 2) a.taiko(t, 0.42); if (sb % 4 === 3 && st >= 8 && st % 2 === 0) a.taiko(t, 0.3, st > 11); }
    if (sec === 3) { if ([0, 3, 6, 8, 12].includes(st)) a.taiko(t, st === 0 ? 0.5 : 0.32); if (st % 2 === 1) a.taiko(t, 0.1, true); if (sb === 7 && st >= 8) a.taiko(t, 0.22, true); }
    // bass (octave city-pop groove)
    if (sec === 1 || sec === 2) { const pat = { 0: 0, 3: 12, 6: 0, 8: 0, 10: 12, 11: 7, 14: 12 }; if (pat[st] !== undefined) a.bass(t, ch.b + pat[st], spb * (st === 0 ? 2.5 : 1.4), 0.16); }
    else if (st === 0 || sec === 3 && st === 10) a.bass(t, ch.b, spb * (sec === 3 ? 8 : 14), 0.14);
    // pad + bell
    if (st === 0) a.pad(t, ch.p, spb * 16, sec === 3 ? 0.012 : 0.02);
    if (st === 0 && sb === 0) a.bell(t, 86, 0.06);
    // koto
    if ((sec === 0 || sec === 3) && st % 2 === 0) a.pluck('koto', t, deg(ARP[st / 2] + ch.o - 2), sec === 0 ? 0.22 : 0.14, st === 8 && sb % 2 === 1);
    if (sec === 2) { const P = [P1, P2, P1, P4][Math.floor(sb / 2)]; for (const n of P) if (n[0] === ph) a.pluck('koto', t, deg(n[1]), 0.34, !!n[3]); }
    if (sec === 1 && sb % 2 === 1 && st >= 10 && st % 2 === 0) a.pluck('koto', t, deg(12 - (st - 10) / 2), 0.18);
    if (bar % 8 === 7 && st === 15) for (let k = 0; k < 6; k++) a.pluck('koto', t + k * spb / 6, deg(k + 3), 0.12);
    // shamisen
    if (sec === 1 || sec === 2 && sb % 2 === 0) { const r = RIFF[st]; if (r !== null) a.pluck('shami', t, deg(r + ch.o - 5), (st % 8 === 0 ? 0.3 : 0.2) * (sec === 2 ? 0.6 : 1)); }
    // shakuhachi
    if (sec === 3 || sec === 0 && sb >= 4) { const S = sb % 4 < 2 ? S1 : S2; for (const n of S) if (n[0] === ph) a.shaku(t, deg(n[1]) - (sec === 0 ? 12 : 0), n[2] * spb, sec === 0 ? 0.07 : 0.09, !!n[3]); }
    if (sec === 2) { const P = [P1, P2, P1, P4][Math.floor(sb / 2)]; for (const n of P) if (n[0] === ph && n[2] >= 4) a.shaku(t, deg(n[1]) - 12, n[2] * spb * 1.1, 0.05, !!n[3]); }
  },
};
