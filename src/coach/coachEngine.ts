import { assess } from "../music/chords";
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
  update(notes: number[], pedal: boolean, time: number) {
    if (!pedal) this.blur = false;
    const result = assess(notes, this.target, this.blur);
    if (this.done || !result.match) {
      this.since = null;
      return false;
    }
    this.since ??= time;
    if (time - this.since < 180) return false;
    this.since = null;
    if (this.index === this.lesson.steps.length - 1) this.done = true;
    else {
      this.index++;
      this.blur = pedal;
    }
    return true;
  }
}
