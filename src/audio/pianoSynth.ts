let ctx: AudioContext, dry: GainNode;
export function unlock() {
  if (!ctx) {
    ctx = new AudioContext();
    dry = ctx.createGain();
    dry.gain.value = 0.21;
    const limiter = ctx.createDynamicsCompressor();
    dry.connect(limiter).connect(ctx.destination);
    const room = ctx.createConvolver(),
      wet = ctx.createGain();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 1.4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = 0; i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
    }
    room.buffer = impulse;
    wet.gain.value = 0.16;
    dry.connect(room).connect(wet).connect(limiter);
  }
  void ctx.resume();
}
export function strike(n: number, v = 0.75) {
  unlock();
  const t = ctx.currentTime,
    f = 440 * 2 ** ((n - 69) / 12);
  const env = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1500 + v * 6000, t);
  filter.frequency.exponentialRampToValueAtTime(f * 2 + 400, t + 0.45);
  filter.connect(env).connect(dry);
  env.gain
    .setValueAtTime(0, t)
    .linearRampToValueAtTime(v, t + 0.006)
    .exponentialRampToValueAtTime(v * 0.42, t + 0.42)
    .exponentialRampToValueAtTime(0.0001, t + 8);
  const voices = [1, 0.48, 0.23, 0.12, 0.07, 0.04, 0.19].map((amp, i) => {
    const o = ctx.createOscillator(),
      gain = ctx.createGain();
    o.frequency.value = f * (i === 6 ? 1.002 : (i + 1) * (1 + 0.00016 * i * i));
    gain.gain.value = amp;
    o.connect(gain).connect(filter);
    o.start(t);
    o.stop(t + 8);
    return o;
  });
  const hammer = ctx.createBufferSource();
  hammer.buffer = ctx.createBuffer(1, ctx.sampleRate * 0.023, ctx.sampleRate);
  const samples = hammer.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() - 0.5) * 0.23 * (1 - i / samples.length) ** 3;
  hammer.connect(filter);
  hammer.start();
  return () => {
    const now = ctx.currentTime;
    env.gain.cancelScheduledValues(now);
    env.gain.setTargetAtTime(0, now, 0.045);
    voices.forEach((o) => o.stop(now + 0.3));
  };
}
const active = new Map<number, () => void>();
export function sound(notes: number[], velocity?: number) {
  for (const [n, release] of active)
    if (!notes.includes(n)) {
      release();
      active.delete(n);
    }
  for (const n of notes) if (!active.has(n)) active.set(n, strike(n, velocity));
}
export function demo(notes: number[]) {
  unlock();
  const releases: (() => void)[] = [];
  const timers = notes.map((n, i) =>
    window.setTimeout(() => releases.push(strike(n)), i * 235),
  );
  const stop = () => {
    timers.forEach(clearTimeout);
    releases.splice(0).forEach((fn) => fn());
  };
  timers.push(window.setTimeout(stop, 2200));
  return stop;
}

export function lockChime(root: number) {
  unlock();
  for (const [i, ratio] of [1, 1.5, 2].entries()) {
    const tone = ctx.createOscillator(),
      gain = ctx.createGain(),
      start = ctx.currentTime + i * 0.045;
    tone.frequency.value = 440 * 2 ** ((root + 12 - 69) / 12) * ratio;
    gain.gain
      .setValueAtTime(0, start)
      .linearRampToValueAtTime(0.12 / (i + 1), start + 0.012)
      .exponentialRampToValueAtTime(0.0001, start + 0.42);
    tone.connect(gain).connect(dry);
    tone.start(start);
    tone.stop(start + 0.43);
  }
}
