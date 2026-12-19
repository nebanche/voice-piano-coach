import { expect, it } from "vitest";
import { CoachEngine } from "../coachEngine";
import { lessons } from "../../music/lessons";
import { identify } from "../../music/chords";
it("resets the hold on a wrong note or release", () => {
  const c = new CoachEngine(),
    t = c.target;
  for (const [time, notes] of [
    [0, []],
    [10, t],
    [175, [...t, 68]],
    [200, t],
    [370, t.slice(1)],
    [390, t],
    [569, t],
  ] as const) {
    expect(c.update([...notes], false, time)).toBe(false);
    expect(c.index).toBe(0);
  }
  expect(c.update([71, 48, 67, 76], false, 570)).toBe(true);
  expect(c.index).toBe(1);
  expect(c.update(t, false, 2000)).toBe(false);
});
it("requires pedal release after a sustained change", () => {
  const c = new CoachEngine();
  c.update(c.target, true, 0);
  c.update(c.target, true, 180);
  expect(c.blur).toBe(true);
  c.update(c.target, true, 200);
  expect(c.update(c.target, true, 600)).toBe(false);
  c.update(c.target, false, 610);
  expect(c.blur).toBe(false);
  expect(c.update(c.target, false, 790)).toBe(true);
});
it.each(lessons)("finishes $title once, one held chord at a time", (lesson) => {
  const c = new CoachEngine(lesson);
  lesson.symbols.forEach((symbol, i) => {
    expect(c.index).toBe(i);
    expect(c.done).toBe(false);
    expect(identify(c.target, symbol)?.symbol).toBe(symbol);
    expect(c.update(c.target, false, i * 500)).toBe(false);
    expect(c.update(c.target, false, i * 500 + 180)).toBe(true);
  });
  expect(c.done).toBe(true);
  expect(c.update(c.target, false, 4000)).toBe(false);
  expect(c.index).toBe(3);
});

it.each(lessons)("answers Which fingers? at every step of $title", (lesson) => {
  const c = new CoachEngine(lesson);
  lesson.steps.forEach((target, i) => {
    expect(c.fingers).toEqual(target.length === 3 ? [1, 3, 5] : [1, 2, 3, 5]);
    expect(c.whichFingers()).toContain("Right hand");
    expect(c.whichFingers()).toContain("1 is your thumb");
    expect(c.index).toBe(i);
    c.update(target, false, 500 * i);
    c.update(target, false, 500 * i + 180);
  });
});
it("keeps the previous target during visual confirmation and shows the next cue after it", () => {
  const c = new CoachEngine();
  expect(c.cue).toBe("");
  expect(c.update(c.target, true, 0, true)).toBe(false);
  expect(c.update(c.target, true, 180, true)).toBe(true);
  expect(c.index).toBe(0);
  c.advance(true);
  expect(c.blur).toBe(true);
  expect(c.cue).toContain("Keep C · E · G");
  expect(c.cue).toContain("Move B → A");
  expect(c.whichFingers()).toContain("A on 5");
});
