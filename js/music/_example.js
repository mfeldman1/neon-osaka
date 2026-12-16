export default {
  bpm: 96,
  bars: 2,
  setup() {},
  step(a, t, step) {
    if (step % 16 === 0) a.synth(t, 43 + (Math.floor(step / 16) % 3) * 5, 0.38, 0.035, {
      type: 'triangle', attack: 0.04, release: 0.16, cutoff: 900, q: 0.6,
    });
    if (step % 4 === 2) a.hat(t, 0.012);
  },
};
