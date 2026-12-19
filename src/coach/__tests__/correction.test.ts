import { it, expect } from "vitest";
import { correction } from "../correction";
const am7 = [60, 64, 67, 69];
it("gives one focused correction for a wrong chord", () => {
  expect(correction([62, 65, 69], am7, false)).toBe(
    "Keep your A — lift D and F, then add C, E, and G.",
  );
});
it("omits empty actions and duplicate notes", () => {
  expect(correction([60, 72, 67], am7, false)).toBe(
    "Keep your C and G — add E and A.",
  );
});
it("only asks for pedal release during blur", () => {
  expect(correction([60, 64, 67, 71], am7, true)).toBe(
    "Lift the pedal on the change so the chords stay clean.",
  );
});
it("can correct a chord without shared tones", () => {
  expect(correction([62, 65], am7, false)).toBe(
    "Lift D and F, then add C, E, G, and A.",
  );
});
it("only asks for the extra note to be lifted", () => {
  expect(correction([...am7, 62], am7, false)).toBe(
    "Keep your C, E, G, and A — lift D.",
  );
});
