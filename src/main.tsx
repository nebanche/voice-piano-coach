import { useState, useEffect, useReducer } from "react";
import { createRoot } from "react-dom/client";
import {
  Piano,
  History,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Mic,
  ArrowUp,
  ChevronDown,
  Keyboard,
  Usb,
  Play,
  RotateCcw,
  Activity,
  Check,
  Music2,
  Repeat2,
  Headphones,
} from "lucide-react";
import { PianoKeyboard, bindings } from "./components/PianoKeyboard";
import { lessons } from "./music/lessons";
import { keyRange } from "./music/keyRange";
import { chordDiff, assess, identify, note, pcs } from "./music/chords";
import { CoachEngine } from "./coach/coachEngine";
import { speak, silence, listen } from "./coach/voiceIO";
import { lockChime, sound, demo } from "./audio/pianoSynth";
import { midiInput } from "./audio/midiInput";
import { micDetector } from "./audio/micDetector";
import "@fontsource-variable/manrope";
import "./style.css";

const modes = ["Keyboard", "USB / MIDI", "Microphone"];
const chips = [
  ["whats-next", "What's next?"],
  ["play-it", "Play it for me"],
  ["repeat", "Repeat"],
  ["start-over", "Start over"],
  ["which-fingers", "Which fingers?"],
  ["beautiful", "Walk me through making something beautiful"],
];
function createStudio(render: () => void) {
  let lockTimer = 0,
    feedbackTimer = 0,
    timer = 0,
    session = 0,
    stopInput = () => {},
    stopDemo = () => {},
    abort = () => {};
  const held = new Set<number>();
  const s = {
    coach: new CoachEngine(),
    locked: false,
    speaking: false,
    latch: false,
    shift: 0,
    history: [] as { player: string; coach: string }[],
    log(player: string, coach: string) {
      s.history = [{ player, coach }, ...s.history.slice(0, 9)];
    },
    pedal: false,
    notes: [] as number[],
    mode: 0,
    voice: true,
    recording: false,
    playing: false,
    error: "",
    feedback: "",
    response: "",
    ports: [] as MIDIInput[],
    selectPort: (_: string) => {},
    level: 0,
    chroma: [] as number[],
    get symbol(): string {
      return this.coach.lesson.symbols[this.coach.index];
    },
    instruction(): string {
      const { lesson, index, target, done } = s.coach;
      if (done)
        return (
          "Beautifully played! You finished " +
          lesson.title +
          ". Start over to play it again."
        );
      const chord = identify(target, s.symbol)!;
      const notes = new Intl.ListFormat("en").format(target.map(note));
      return (
        (index ? "Nice! Now play " : "Let’s play ") +
        chord.name +
        ". " +
        lesson.tips[index] +
        " Play " +
        notes +
        " together and hold."
      );
    },
    say(text: string) {
      if (s.voice) {
        s.speaking = false;
        speak(text.replace(/\bA\b/g, "Ay"), (value) => {
          s.speaking = value;
          render();
        });
      }
    },
    evaluate() {
      if (s.locked) {
        render();
        return;
      }
      clearTimeout(timer);
      clearTimeout(feedbackTimer);
      const c = s.coach;
      const now = performance.now();
      if (c.update(s.notes, s.pedal, now, true)) {
        s.locked = true;
        s.response = "";
        s.feedback = "";
        lockChime(c.target[0]);
        const played = s.symbol;
        lockTimer = window.setTimeout(() => {
          s.shift = 0;
          if (s.latch) {
            held.clear();
            s.notes = [];
            sound([]);
          }
          c.advance(s.pedal);
          s.locked = false;
          s.log("Played " + played, s.instruction());
          s.say(s.instruction());
          s.evaluate();
          if (
            !c.blur &&
            assess(s.notes, c.lesson.steps[Math.max(0, c.index - 1)]).match
          ) {
            s.feedback = "";
            clearTimeout(feedbackTimer);
          }
        }, 420);
        render();
        return;
      }
      s.feedback = c.done
        ? ""
        : assess(s.notes, c.target, c.blur, s.symbol).message;
      if (s.feedback)
        feedbackTimer = window.setTimeout(
          () => {
            if (!s.playing && !s.recording) {
              s.log("Played " + s.notes.map(note).join(" · "), s.feedback);
              s.say(s.feedback);
              render();
            }
          },
          c.blur ? 1200 : 1100,
        );
      if (c.since !== null)
        timer = window.setTimeout(
          s.evaluate,
          Math.max(1, 181 - (now - c.since)),
        );
      render();
    },
    play(n: number, on: boolean, v = 0.78) {
      if (on) {
        s.response = "";
        held.add(n);
        if (!s.notes.includes(n)) s.notes = [...s.notes, n];
      } else {
        if (!held.delete(n)) return;
        if (!s.pedal || s.latch) s.notes = s.notes.filter((x) => x !== n);
      }
      sound(s.notes, v);
      s.evaluate();
    },
    toggle(on?: boolean) {
      on ??= !s.pedal;
      s.pedal = on;
      if (!on) {
        s.notes = [...held];
        sound(s.notes);
      }
      s.evaluate();
    },
    clear() {
      held.clear();
      s.toggle(false);
    },
    reset(lesson?: (typeof lessons)[number]) {
      clearTimeout(lockTimer);
      s.locked = false;
      s.shift = 0;
      lesson ??= s.coach.lesson;
      stopDemo();
      s.playing = false;
      s.coach = new CoachEngine(lesson);
      s.response = "";
      s.clear();
      s.say(s.instruction());
    },
    hear() {
      silence();
      s.speaking = false;
      stopDemo();
      s.playing = true;
      if (s.mode === 2) s.clear();
      const release = demo(s.coach.target);
      const id = setTimeout(() => {
        s.playing = false;
        render();
      }, 2700);
      stopDemo = () => {
        clearTimeout(id);
        release();
      };
      render();
    },
    command(text: string) {
      clearTimeout(feedbackTimer);
      s.error = "";
      s.response = "";
      if (/beautiful/i.test(text)) s.reset(lessons[0]);
      else if (/start over|restart|reset/i.test(text)) s.reset();
      else if (/play|hear|demo/i.test(text)) s.hear();
      else {
        if (s.coach.done) s.response = s.instruction();
        else if (/finger|hand/i.test(text)) s.response = s.coach.whichFingers();
        else if (/next|repeat|again|what|how/i.test(text))
          s.response =
            "Step " +
            (s.coach.index + 1) +
            ". " +
            s.instruction() +
            " Use fingers " +
            s.coach.fingers.join(", ") +
            ".";
        else
          s.response =
            "Try “What’s next?”, “Play it for me” or “Which fingers?”";
        s.say(s.response);
      }
      s.log(
        text,
        s.playing ? "Playing " + s.symbol : s.response || s.instruction(),
      );
      render();
    },
    record() {
      if (s.recording) {
        abort();
        s.recording = false;
        render();
        return;
      }
      silence();
      s.speaking = false;
      s.error = "";
      s.recording = true;
      if (s.mode === 2) s.clear();
      render();
      const end = () => {
        s.recording = false;
        render();
      };
      const fail = () => {
        s.error = "Voice input unavailable. Type your request below.";
        end();
      };
      try {
        abort = listen(s.command, end, fail) ?? (() => {});
      } catch {
        fail();
      }
    },
    async change(mode: number) {
      const token = ++session;
      stopInput();
      stopInput = () => {};
      s.mode = mode;
      s.latch = false;
      s.error = "";
      s.ports = [];
      s.chroma = [];
      s.level = 0;
      s.clear();
      try {
        if (mode === 1) {
          const midi = await midiInput(
            (ports) => {
              if (token === session) {
                s.ports = ports;
                s.clear();
              }
            },
            s.play,
            s.toggle,
          );
          if (token !== session) return midi.stop();
          stopInput = midi.stop;
          s.selectPort = midi.select;
        }
        if (mode === 2) {
          const stop = await micDetector((notes, level, chroma) => {
            s.level = level;
            s.chroma = chroma;
            if (s.playing || s.recording) return render();
            if (notes.join() !== s.notes.join()) {
              s.notes = notes;
              if (notes.length) s.response = "";
              s.evaluate();
            } else render();
          });
          if (token !== session) return stop();
          stopInput = stop;
        }
      } catch {
        if (token === session) {
          s.error =
            "Could not access " +
            modes[mode] +
            ". Check browser support and permissions.";
          render();
        }
      }
    },
  };
  return s;
}
function App() {
  const [, render] = useReducer((n) => n + 1, 0);
  const [s] = useState(() => createStudio(render));
  const [menu, setMenu] = useState(false),
    [query, setQuery] = useState("");
  const [history, setHistory] = useState(false);
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width:640px)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(max-width:640px)");
    const change = () => {
      setMobile(q.matches);
      if (s.latch) {
        s.latch = false;
        s.clear();
      }
    };
    q.addEventListener("change", change);
    return () => q.removeEventListener("change", change);
  }, [s]);
  const { coach: c, notes, mode } = s,
    { lesson, index, target } = c;
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.type === "keyup" && mode !== 2) {
        const i = bindings.indexOf(e.key.toLowerCase());
        if (i >= 0) s.play(60 + i, false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        mode === 2
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && e.type === "keydown") s.toggle();
        return;
      }
      const i = bindings.indexOf(e.key.toLowerCase());
      if (i >= 0 && !e.repeat) s.play(60 + i, e.type === "keydown");
    }
    const blur = () => {
      if (mode !== 2) s.clear();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
    };
  }, [mode]);
  const detected = identify(notes, s.symbol);
  const range = keyRange(target, mobile, s.shift);
  const diff = chordDiff(notes, target);
  const activity = mode === 2 ? s.level : Math.min(1, notes.length * 0.24);
  const status = s.locked
    ? "Chord locked!"
    : s.recording
      ? "Listening for voice"
      : s.speaking
        ? "Speaking"
        : s.playing
          ? "Playing"
          : c.done
            ? "Complete"
            : "Listening for notes";

  return (
    <>
      <header>
        <div className="wrap flex items-center justify-between">
          <div className="brand flex items-center">
            <span className="logo">
              <Piano size={24} />
            </span>
            Voice Piano Coach
          </div>
          <button
            className="voice"
            onClick={() => {
              s.voice = !s.voice;
              if (!s.voice) {
                silence();
                s.speaking = false;
              } else s.say(s.instruction());
              render();
            }}
          >
            {s.voice ? <Volume2 /> : <VolumeX />} Voice {s.voice ? "on" : "off"}
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="toolbar flex items-center justify-between">
          <div className="relative">
            <button
              className="title"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {lesson.title}
              <ChevronDown />
            </button>
            <div className="vibe flex items-center gap-2">
              <Music2 size={14} />
              {lesson.vibe}
            </div>
            {menu && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setMenu(false)}
                />
                <div className="menu">
                  {lessons.map((l) => (
                    <button
                      data-testid={"lesson-" + l.id}
                      key={l.id}
                      onClick={() => {
                        setMenu(false);
                        s.reset(l);
                      }}
                    >
                      {l.title}
                      {lesson === l && <Check />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="modes">
            {[Keyboard, Usb, Mic].map((Icon, i) => (
              <button
                key={i}
                aria-pressed={mode === i}
                onClick={() => s.change(i)}
              >
                <Icon />
                {modes[i]}
              </button>
            ))}
          </div>
        </section>
        {mode === 1 && (
          <div className="meter">
            {s.ports.length ? (
              <select
                aria-label="MIDI device"
                onChange={(e) => s.selectPort(e.target.value)}
              >
                {s.ports.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            ) : (
              "Connect a MIDI keyboard to begin."
            )}
          </div>
        )}
        {mode === 2 && (
          <div className="meter">
            Level <meter value={s.level} />
            {s.chroma.map((v, i) => (
              <span
                key={i}
                style={{
                  opacity: 0.35 + 0.65 * v,
                  color: v > 0.29 ? "#67e7bb" : "",
                }}
              >
                {note(i)}
              </span>
            ))}
          </div>
        )}
        <div className="cards">
          <section
            className={
              "hero panel " +
              (s.locked || c.done
                ? "locked"
                : c.since !== null
                  ? "holding"
                  : "")
            }
          >
            <div className="sequence">
              <span className="eyebrow" data-testid="step-indicator">
                Step {index + 1} of 4
              </span>
              <div className="strip">
                {lesson.symbols.map((symbol, i) => (
                  <span
                    key={i}
                    className={
                      i < index || c.done || (s.locked && i === index)
                        ? "finished"
                        : i === index
                          ? "current"
                          : ""
                    }
                  >
                    {(i < index || c.done || (s.locked && i === index)) && (
                      <Check size={13} />
                    )}
                    {symbol}
                  </span>
                ))}
              </div>
            </div>
            <div key={lesson.id + index} className="stage">
              <div className="symbol">
                <h1>{s.symbol}</h1>
                <div className="holdRing">
                  <svg viewBox="0 0 44 44">
                    <circle cx="22" cy="22" r="19" />
                    <circle cx="22" cy="22" r="19" pathLength="100" />
                  </svg>
                  {(s.locked || c.done) && <Check />}
                </div>
                {(s.locked || c.done) && (
                  <strong>{c.done ? "Complete" : "Locked in!"}</strong>
                )}
              </div>
              <div className="notes">
                {target.map((n) => (
                  <b
                    key={n}
                    className={pcs(notes).includes(n % 12) ? "hit" : ""}
                  >
                    {note(n)}
                  </b>
                ))}
              </div>
            </div>
            {c.cue && <span className="cue">{c.cue}</span>}
            <button data-testid="hear-it-btn" className="hear" onClick={s.hear}>
              <Play fill="currentColor" />
              {s.playing ? "Playing…" : "Hear it"}
            </button>
          </section>
          <section className="coach panel">
            <div className="coachhead">
              <span
                className={"orb " + (s.speaking || s.recording ? "talk" : "")}
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <i key={i} style={{ animationDelay: -i * 0.31 + "s" }} />
                ))}
              </span>
              Your coach
              <span className="status">
                <i />
                {status}
              </span>
              <button
                className="historyBtn"
                aria-expanded={history}
                onClick={() => setHistory(!history)}
              >
                <History />
                History
              </button>
            </div>
            {history && (
              <aside>
                {s.history.length
                  ? s.history.map((turn, i) => (
                      <div key={i}>
                        <b>{turn.player}</b>
                        <p>{turn.coach}</p>
                      </div>
                    ))
                  : "Your recent questions and chords will appear here."}
              </aside>
            )}
            <div className="copy">
              <p
                data-testid="coach-prompt"
                className={s.feedback && !s.response ? "sr-only" : ""}
                aria-live="polite"
              >
                {s.response || s.instruction()}
              </p>
              <div
                data-testid="feedback-banner"
                role="status"
                className={s.feedback ? "fix " + (c.blur ? "amber" : "") : ""}
              >
                {s.feedback && (
                  <>
                    <strong>
                      {c.blur
                        ? "Lift the pedal on the change"
                        : diff.lift.length
                          ? "You played " +
                            (detected?.symbol ||
                              pcs(notes).map(note).join(" · ")) +
                            " — let’s find " +
                            s.symbol
                          : "Almost there — finish " + s.symbol}
                    </strong>
                    <div className="actions">
                      {(["keep", "lift", "add"] as const).map(
                        (action) =>
                          diff[action].length > 0 && (
                            <span key={action} className={action}>
                              {action[0].toUpperCase() + action.slice(1)}{" "}
                              {diff[action].map(note).join(" · ")}
                            </span>
                          ),
                      )}
                    </div>
                    <span className="sr-only">{s.feedback}</span>
                  </>
                )}
                {s.error}
              </div>
            </div>
            <div className="chips">
              {chips.map(([id, label], i) => (
                <button
                  key={id}
                  data-testid={"chip-" + id}
                  onClick={() => s.command(label)}
                >
                  {i === 1 ? (
                    <Headphones />
                  ) : i === 2 ? (
                    <Repeat2 />
                  ) : i === 3 ? (
                    <RotateCcw />
                  ) : null}
                  {label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) {
                  s.command(query);
                  setQuery("");
                }
              }}
            >
              <button
                type="button"
                aria-label="Voice command"
                aria-pressed={s.recording}
                onClick={s.record}
              >
                <Mic />
              </button>
              <input
                data-testid="chat-input"
                aria-label="Ask your coach"
                placeholder={s.recording ? "Listening…" : "Ask your coach…"}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button aria-label="Send" data-testid="chat-submit">
                <ArrowUp />
              </button>
            </form>
          </section>
        </div>
        <section className="instrument panel">
          <div className="rail">
            <div className="detected">
              <Activity />
              Detected{" "}
              <strong data-testid="detected-chord">
                {detected?.symbol || pcs(notes).map(note).join(" ") || "—"}
              </strong>
              <span className="level">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} className={i < activity * 9 ? "live" : ""} />
                ))}
              </span>
            </div>
            <div className="legend">
              <span>Target</span>
              <span>Correct</span>
              <span>Wrong</span>
            </div>
            <button
              className="pedal"
              data-testid="sustain-pedal"
              disabled={mode === 2}
              aria-pressed={s.pedal}
              onClick={() => s.toggle()}
            >
              <span className="brass" />
              Sustain <kbd>Space</kbd>
              <i />
            </button>
          </div>
          {mobile && (
            <div className="octaves">
              <button
                aria-label="Lower octave"
                disabled={range.low === 48}
                onClick={() => {
                  s.shift--;
                  render();
                }}
              >
                <ChevronLeft />
              </button>
              {range.label}
              <button
                aria-label="Higher octave"
                disabled={range.high === 79}
                onClick={() => {
                  s.shift++;
                  render();
                }}
              >
                <ChevronRight />
              </button>
              <button
                data-testid="latch"
                disabled={mode === 2}
                aria-pressed={s.latch}
                onClick={() => {
                  s.clear();
                  s.latch = !s.latch;
                  render();
                }}
              >
                Latch
              </button>
            </div>
          )}
          <PianoKeyboard
            range={range}
            fingers={c.fingers}
            notes={notes}
            target={c.done ? [] : target}
            play={(n, on) => {
              if (mode === 2) s.change(0);
              if (s.latch) {
                if (on && !s.locked) s.play(n, !notes.includes(n));
              } else s.play(n, on);
            }}
          />
        </section>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
