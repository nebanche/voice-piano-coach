export const names = "C C# D D# E F F# G G# A A# B".split(" ");
export const note = (n: number) => names[n % 12];
export const pcs = (ns: number[]) => [...new Set(ns.map((n) => n % 12))];
const shapes: Record<string, [string, number[]]> = {
  "": ["major", [0, 4, 7]],
  m: ["minor", [0, 3, 7]],
  maj7: ["major seventh", [0, 4, 7, 11]],
  m7: ["minor seventh", [0, 3, 7, 10]],
  "7": ["dominant seventh", [0, 4, 7, 10]],
  "6": ["sixth", [0, 4, 7, 9]],
  m6: ["minor sixth", [0, 3, 7, 9]],
  sus2: ["suspended second", [0, 2, 7]],
  sus4: ["suspended fourth", [0, 5, 7]],
  dim: ["diminished", [0, 3, 6]],
  aug: ["augmented", [0, 4, 8]],
};
export function identify(ns: number[], preferred = "") {
  const set = pcs([...ns].sort((a, b) => a - b));
  let first;
  for (const root of set)
    for (const [suffix, [quality, intervals]] of Object.entries(shapes)) {
      if (
        set.length !== intervals.length ||
        !intervals.every((i) => set.includes((root + i) % 12))
      )
        continue;
      const chord = {
        symbol: note(root) + suffix,
        name: note(root) + " " + quality,
        bass: note(set[0]),
      };
      if (chord.symbol === preferred) return chord;
      first ??= chord;
    }
  return first;
}
const list = (ns: number[]) => new Intl.ListFormat("en").format(ns.map(note));
export function assess(
  ns: number[],
  target: number[],
  pedalBlur = false,
  preferred = "",
) {
  const have = pcs(ns);
  const { lift: extra, add: missing } = chordDiff(ns, target);
  const name = identify(target, preferred)?.name;
  let message = "";
  if (pedalBlur)
    message = "Lift the pedal on the change so the chords don't blur together.";
  else if (!have.length) message = "";
  else if (!extra.length && missing.length)
    message =
      "Almost — you've got " + list(have) + ", add the " + list(missing) + ".";
  else if (extra.length && !missing.length)
    message =
      "You've got " +
      name +
      ", plus " +
      (extra.length === 1 ? "an extra " : "") +
      list(extra) +
      " — lift the " +
      list(extra) +
      ".";
  else if (extra.length) {
    const actual = identify(ns)?.name || list(have);
    const up = (missing[0] - extra[0] + 12) % 12 <= 6;
    message =
      "That's " +
      actual +
      " — you want " +
      name +
      ". " +
      (extra.length === 1 && missing.length === 1
        ? "Shift your " +
          list(extra) +
          (up ? " up" : " down") +
          " to " +
          list(missing) +
          "."
        : "Lift " + list(extra) + " and add " + list(missing) + ".");
  }
  return { match: !missing.length && !extra.length && !pedalBlur, message };
}

export function chordDiff(ns: number[], target: number[]) {
  const have = pcs(ns),
    want = pcs(target);
  return {
    keep: want.filter((n) => have.includes(n)),
    lift: have.filter((n) => !want.includes(n)),
    add: want.filter((n) => !have.includes(n)),
  };
}
