import { useRef } from "react";
import { labelFor, keyRange } from "../music/keyRange";
import { note, pcs } from "../music/chords";
export const bindings = "awsedftgyhujkolp;";
export function PianoKeyboard({
  middleLabel,
  target,
  range,
  fingers,
  notes,
  play,
}: {
  middleLabel: boolean;
  target: number[];
  range: ReturnType<typeof keyRange>;
  fingers: number[];
  notes: number[];
  play: (n: number, on: boolean) => void;
}) {
  // Release with the same input behavior even if pressing a key changed tutorial steps.
  const release = useRef(new Map<number, () => void>());
  let white = 0;
  return (
    <div className="keys">
      {Array.from({ length: range.high - range.low + 1 }, (_, i) => {
        const n = i + range.low,
          black = note(n).includes("#"),
          label = labelFor(n);
        const state = notes.includes(n)
          ? pcs(target).includes(n % 12)
            ? "correct"
            : "wrong"
          : target.includes(n)
            ? "target"
            : "idle";
        const x = white - (black ? 0.315 : 0);
        if (!black) white++;
        return (
          <button
            key={n}
            data-testid={"key-" + n}
            data-note={label}
            data-state={state}
            aria-label={label}
            className={black ? "black" : "white"}
            style={{
              left: (x / range.count) * 100 + "%",
              width: ((black ? 0.63 : 1) / range.count) * 100 + "%",
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              release.current.set(e.pointerId, () => play(n, false));
              play(n, true);
            }}
            onLostPointerCapture={(e) => {
              release.current.get(e.pointerId)?.();
              release.current.delete(e.pointerId);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.repeat) play(n, true);
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter") play(n, false);
            }}
          >
            {middleLabel && n === 60 && (
              <span className="middleLabel">Middle C</span>
            )}
            {target.includes(n) && fingers.length > 0 && (
              <span className="finger">{fingers[target.indexOf(n)]}</span>
            )}
            {!black && <strong>{n % 12 === 0 ? label : note(n)}</strong>}
          </button>
        );
      })}
    </div>
  );
}
