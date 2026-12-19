import { note, pcs } from "../music/chords";
export const bindings = "awsedftgyhujkolp;";
export function PianoKeyboard({
  target,
  notes,
  play,
}: {
  target: number[];
  notes: number[];
  play: (n: number, on: boolean) => void;
}) {
  let white = 0;
  return (
    <div className="keys">
      {Array.from({ length: 32 }, (_, i) => {
        const n = i + 48,
          black = note(n).includes("#"),
          label = note(n) + (Math.floor(n / 12) - 1);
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
              left: (x / 19) * 100 + "%",
              width: ((black ? 0.63 : 1) / 19) * 100 + "%",
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              play(n, true);
            }}
            onLostPointerCapture={() => play(n, false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.repeat) play(n, true);
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter") play(n, false);
            }}
          >
            {!black && <strong>{n % 12 === 0 ? label : note(n)}</strong>}
            <small>{bindings[n - 60]?.toUpperCase()}</small>
          </button>
        );
      })}
    </div>
  );
}
