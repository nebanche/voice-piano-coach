export type Stage = "welcome" | "note" | "chord" | "ask" | "studio";
export const onboardingKey = "vpc_onboarded";
export function initialStage(): Stage {
  try {
    return localStorage.getItem(onboardingKey) === "1" ? "studio" : "welcome";
  } catch {
    return "welcome";
  }
}
export function finishGuide(): Stage {
  try {
    localStorage.setItem(onboardingKey, "1");
  } catch {
    /* Private browsing may disable storage. */
  }
  return "studio";
}
export const tutorialTargets = {
  welcome: [],
  note: [60],
  chord: [60, 64, 67],
  ask: [],
};
export function tutorialNotes(
  stage: Stage,
  notes: number[],
  external: boolean,
): Stage {
  if (stage !== "note" && stage !== "chord") return stage;
  const pitches = new Set(notes.map((n) => (external ? 60 + (n % 12) : n)));
  const target = tutorialTargets[stage];
  if (pitches.size !== target.length || !target.every((n) => pitches.has(n)))
    return stage;
  return stage === "note" ? "chord" : "ask";
}
