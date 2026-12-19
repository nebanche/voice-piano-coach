export const fftSize = 8192;
export function spectrum(db: Float32Array, rate: number) {
  const chroma = Array(12).fill(0),
    bins = fftSize / rate;
  const strength = (f: number) => {
    const j = Math.round(f * bins);
    return 10 ** (Math.max(db[j - 1], db[j], db[j + 1]) / 20);
  };
  for (let n = 36; n <= 84; n++) {
    const f = 440 * 2 ** ((n - 69) / 12);
    const j = Math.round(f * bins);
    let peak = j;
    for (let k = j - 1; k <= j + 1; k++) if (db[k] > db[peak]) peak = k;
    if (db[peak] < db[peak - 1] || db[peak] < db[peak + 1] || db[peak] < -86)
      continue;
    const offset =
      (0.5 * (db[peak - 1] - db[peak + 1])) /
      (db[peak - 1] + db[peak + 1] - 2 * db[peak]);
    if (Math.abs(12 * Math.log2((peak + (offset || 0)) / bins / f)) > 0.49)
      continue;
    const fundamental = 10 ** (db[peak] / 20);
    const weight =
      fundamental +
      0.34 * Math.min(fundamental, strength(2 * f)) +
      0.19 * Math.min(fundamental, strength(3 * f));
    chroma[n % 12] = Math.max(chroma[n % 12], weight);
  }
  const max = Math.max(...chroma, 1e-7);
  return chroma.map((x) => x / max);
}
export async function micDetector(
  report: (
    notes: number[],
    level: number,
    chroma: number[],
    active: boolean,
  ) => void,
) {
  const ctx = new AudioContext();
  try {
    await ctx.resume();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const a = ctx.createAnalyser();
    a.fftSize = fftSize;
    a.smoothingTimeConstant = 0.35;
    ctx.createMediaStreamSource(stream).connect(a);
    const wave = new Float32Array(fftSize),
      db = new Float32Array(a.frequencyBinCount);
    let floor = 0.001,
      previous = "",
      since = 0,
      frame = 0;
    function tick(t: number) {
      const active =
        ctx.state === "running" &&
        stream
          .getAudioTracks()
          .some(
            (track) =>
              track.readyState === "live" && track.enabled && !track.muted,
          );
      if (!active) {
        previous = "";
        report([], 0, [], false);
        frame = requestAnimationFrame(tick);
        return;
      }
      a.getFloatTimeDomainData(wave);
      a.getFloatFrequencyData(db);
      const rms = Math.sqrt(wave.reduce((s, v) => s + v * v, 0) / wave.length);
      const open = rms > Math.max(0.0025, floor * 2.6);
      floor += (rms - floor) * (open ? 0.00025 : 0.05);
      const chroma = open ? spectrum(db, ctx.sampleRate) : Array(12).fill(0);
      const notes = chroma.flatMap((v, i) => (v > 0.29 ? [60 + i] : []));
      if (notes.join() != previous) {
        previous = notes.join();
        since = t;
      }
      report(t - since >= 95 ? notes : [], Math.min(1, rms * 10), chroma, true);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
    };
  } catch (error) {
    void ctx.close();
    throw error;
  }
}
