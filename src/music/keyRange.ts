import { note } from "./chords";
const whites = Array.from(
  { length: 19 },
  (_, i) => 48 + 12 * Math.floor(i / 7) + [0, 2, 4, 5, 7, 9, 11][i % 7],
);
export const labelFor = (n: number) => note(n) + (Math.floor(n / 12) - 1);
export function keyRange(target: number[], mobile: boolean, shift: number) {
  const count = mobile ? 9 : 19;
  const home = Math.min(7, whites.indexOf(target[0] ?? 60));
  const start = mobile ? Math.max(0, Math.min(10, home + 7 * shift)) : 0;
  const low = whites[start],
    high = whites[start + count - 1];
  return { low, high, count, label: labelFor(low) + "–" + labelFor(high) };
}

export function guideRange(target: number[], mobile: boolean) {
  if (!mobile) return keyRange(target, false, 0);
  const center =
    (whites.indexOf(target[0] ?? 60) + whites.indexOf(target.at(-1) ?? 60)) / 2;
  const start = Math.max(0, Math.min(9, Math.round(center - 4.5)));
  const low = whites[start],
    high = whites[start + 9];
  return { low, high, count: 10, label: labelFor(low) + "–" + labelFor(high) };
}
