import { describe, it, expect } from "vitest";
import { identify, assess } from "../chords";
import { spectrum, fftSize } from "../../audio/micDetector";
describe("chord identification", () => {
  const cases: [string, number[]][] = [
    ["C", [0, 4, 7]],
    ["Cm", [0, 3, 7]],
    ["Cmaj7", [0, 4, 7, 11]],
    ["Cm7", [0, 3, 7, 10]],
    ["C7", [0, 4, 7, 10]],
    ["C6", [0, 4, 7, 9]],
    ["Cm6", [0, 3, 7, 9]],
    ["Csus2", [0, 2, 7]],
    ["Csus4", [0, 5, 7]],
    ["Cdim", [0, 3, 6]],
    ["Caug", [0, 4, 8]],
  ];
  it.each(cases)("recognizes %s in all keys", (symbol, shape) => {
    for (let i = 0; i < 12; i++) {
      const chord = identify(shape.map((n) => 60 + i + n));
      expect(chord?.symbol).toBe(chord?.bass + symbol.slice(1));
    }
  });
  it("accepts doubled notes and inversions", () => {
    expect(identify([72, 64, 67, 84])).toMatchObject({
      symbol: "C",
      bass: "E",
    });
    expect(assess([72, 64, 67, 84], [48, 52, 55]).match).toBe(true);
  });
  it("disambiguates by target", () =>
    expect(identify([60, 64, 67, 69], "Am7")?.symbol).toBe("Am7"));
  it("does not invent chords for partials", () =>
    expect(identify([60, 64])).toBeUndefined());
});
describe("coaching", () => {
  const target = [57, 60, 64];
  it("gives the shortest correction", () =>
    expect(assess([60, 64, 67], target).message).toBe(
      "That's C major — you want A minor. Shift your G up to A.",
    ));
  it("asks for missing notes", () =>
    expect(assess([57, 60], target).message).toBe(
      "Almost — you've got A and C, add the E.",
    ));
  it("identifies extra notes", () =>
    expect(assess([...target, 67], target).message).toBe(
      "You've got A minor, plus an extra G — lift the G.",
    ));
  it("prioritizes pedal blur", () =>
    expect(assess(target, target, true)).toEqual({
      match: false,
      message:
        "Lift the pedal on the change so the chords don't blur together.",
    }));
  it("waits quietly on silence", () =>
    expect(assess([], target)).toEqual({ match: false, message: "" }));
});
it("extracts pitch classes from a synthetic Cmaj7 spectrum", () => {
  const db = new Float32Array(fftSize / 2).fill(-110);
  for (const n of [60, 64, 67, 71]) {
    const bin = (440 * 2 ** ((n - 69) / 12) * fftSize) / 48000;
    for (let i = Math.floor(bin) - 1; i <= Math.ceil(bin) + 1; i++)
      db[i] = -25 - 5 * (i - bin) ** 2;
  }
  expect(spectrum(db, 48000).flatMap((v, i) => (v > 0.29 ? [i] : []))).toEqual([
    0, 4, 7, 11,
  ]);
});

import { chordDiff } from "../chords";
import { keyRange } from "../keyRange";
import { lessons } from "../lessons";
describe("action chips", () => {
  it("keeps A, lifts D and F, and adds C E G for Dm against Am7", () => {
    expect(chordDiff([62, 65, 69], [60, 64, 67, 69])).toEqual({
      keep: [9],
      lift: [2, 5],
      add: [0, 4, 7],
    });
  });
  it("ignores octave duplicates and distinguishes missing from extra", () => {
    expect(chordDiff([48, 60, 64], [57, 60, 64])).toEqual({
      keep: [0, 4],
      lift: [],
      add: [9],
    });
    expect(chordDiff([57, 60, 64, 79], [57, 60, 64])).toEqual({
      keep: [9, 0, 4],
      lift: [7],
      add: [],
    });
  });
});
describe("keyboard window", () => {
  it("keeps every target visible on mobile", () => {
    for (const lesson of lessons)
      for (const target of lesson.steps) {
        const { low, high, count } = keyRange(target, true, 0);
        expect(count).toBe(9);
        expect(target.every((n) => low <= n && n <= high)).toBe(true);
      }
  });
  it("clamps octave shifts and leaves desktop unchanged", () => {
    expect(keyRange([60], true, -1).label).toBe("C3–D4");
    expect(keyRange([60], true, 0).label).toBe("C4–D5");
    expect(keyRange([60], true, 1).high).toBe(79);
    expect(keyRange([60], false, 1)).toEqual({
      low: 48,
      high: 79,
      count: 19,
      label: "C3–G5",
    });
  });
});
