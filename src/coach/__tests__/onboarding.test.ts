import { it, expect, vi, afterEach } from "vitest";
import { initialStage, finishGuide, tutorialNotes } from "../onboarding";
afterEach(() => {
  vi.unstubAllGlobals();
});
it("opens once and remembers completion or skip", () => {
  const store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key),
    setItem: (key: string, v: string) => store.set(key, v),
  });
  expect(initialStage()).toBe("welcome");
  expect(finishGuide()).toBe("studio");
  expect(store.get("vpc_onboarded")).toBe("1");
  expect(initialStage()).toBe("studio");
});
it("still works without storage", () => {
  vi.stubGlobal("localStorage", undefined);
  expect(initialStage()).toBe("welcome");
  expect(finishGuide()).toBe("studio");
});
it("requires the illuminated C on screen", () => {
  expect(tutorialNotes("note", [48], false)).toBe("note");
  expect(tutorialNotes("note", [62], false)).toBe("note");
  expect(tutorialNotes("note", [60], false)).toBe("chord");
});
it("waits for all three chord tones and then a question", () => {
  for (const notes of [[], [60, 64], [60, 64, 67, 68], [60, 60, 64]])
    expect(tutorialNotes("chord", notes, false)).toBe("chord");
  expect(tutorialNotes("chord", [67, 60, 64], false)).toBe("ask");
  expect(tutorialNotes("ask", [60, 64, 67], false)).toBe("ask");
});
it("accepts external inversions and octaves", () => {
  expect(tutorialNotes("note", [48], true)).toBe("chord");
  expect(tutorialNotes("chord", [52, 55, 60], true)).toBe("ask");
});
import { guideRange } from "../../music/keyRange";
import { lessons } from "../../music/lessons";
it("centers ten guide keys around each mobile voicing", () => {
  for (const target of [
    [60],
    [60, 64, 67],
    ...lessons.flatMap((l) => l.steps),
  ]) {
    const range = guideRange(target, true);
    expect(range.count).toBe(10);
    expect(target.every((n) => range.low <= n && range.high >= n)).toBe(true);
    expect(guideRange(target, false).label).toBe("C3–G5");
  }
});
