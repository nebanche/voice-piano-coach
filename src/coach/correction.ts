import { chordDiff, note } from "../music/chords";

export function correction(notes: number[], target: number[], pedal: boolean) {
  if (pedal) return "Lift the pedal on the change so the chords stay clean.";
  const { keep, lift, add } = chordDiff(notes, target);
  const list = (ns: number[]) => new Intl.ListFormat("en").format(ns.map(note));
  if (!lift.length && !add.length) return "";
  const actions = [
    lift.length ? "lift " + list(lift) : "",
    add.length ? "add " + list(add) : "",
  ]
    .filter(Boolean)
    .join(", then ");
  if (keep.length) return "Keep your " + list(keep) + " — " + actions + ".";
  return actions[0].toUpperCase() + actions.slice(1) + ".";
}
