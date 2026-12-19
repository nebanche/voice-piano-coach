import { assess, note, chordDiff } from "../music/chords";
import { lessons } from "../music/lessons";
export class CoachEngine {
  index = 0;
  done = false;
  since: number | null = null;
  blur = false;
  constructor(public lesson = lessons[0]) {}
  get target() {
    return this.lesson.steps[this.index];
  }
  get fingers() {
    return this.lesson.fingers[this.index];
  }
  whichFingers() {
    return (
      "Right hand, low to high: " +
      this.target.map((n, i) => note(n) + " on " + this.fingers[i]).join(", ") +
      ". 1 is your thumb."
    );
  }
  get cue() {
    if (!this.index) return "";
    const { keep, lift, add } = chordDiff(
      this.lesson.steps[this.index - 1],
      this.target,
    );
    return [
      keep.length ? "Keep " + keep.map(note).join(" · ") : "",
      "Move " + lift.map((n, i) => note(n) + " → " + note(add[i])).join(" · "),
    ]
      .filter(Boolean)
      .join("   ·   ");
  }
  update(notes: number[], pedal: boolean, time: number, defer = false) {
    if (!pedal) this.blur = false;
    const result = assess(notes, this.target, this.blur);
    if (this.done || !result.match) {
      this.since = null;
      return false;
    }
    this.since ??= time;
    if (time - this.since < 180) return false;
    this.since = null;
    if (!defer) this.advance(pedal);
    return true;
  }
  advance(pedal: boolean) {
    if (this.index === this.lesson.steps.length - 1) this.done = true;
    else {
      this.index++;
      this.blur = pedal;
    }
  }
}
