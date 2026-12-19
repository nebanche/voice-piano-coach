import { useState, useEffect, useReducer } from "react";
import { createRoot } from "react-dom/client";
import {
  Piano,
  ChevronDown,
  Mic,
  Keyboard,
  Play,
  Check,
  Settings2,
  CircleHelp,
  X,
} from "lucide-react";
import {
  initialStage,
  finishGuide,
  tutorialTargets,
  tutorialNotes,
} from "./coach/onboarding";
import { Welcome } from "./components/Welcome";
import { PianoKeyboard, bindings } from "./components/PianoKeyboard";
import { lessons } from "./music/lessons";
import { guideRange } from "./music/keyRange";
import { assess, identify, note, pcs } from "./music/chords";
import { correction } from "./coach/correction";
import { CoachEngine } from "./coach/coachEngine";
import { speak, silence, listen } from "./coach/voiceIO";
import { lockChime, sound, demo } from "./audio/pianoSynth";
import { midiInput } from "./audio/midiInput";
import { micDetector } from "./audio/micDetector";
import "@fontsource-variable/manrope";
import "./style.css";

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
    stage: initialStage(),
    connected: false,
    listening: false,
    connectionError: "",
    device: "",
    previewUntil: 0,
    guide() {
      clearTimeout(timer);
      clearTimeout(lockTimer);
      clearTimeout(feedbackTimer);
      stopDemo();
      silence();
      if (s.recording) abort();
      s.speaking = s.playing = s.recording = s.locked = false;
      s.coach.since = null;
      s.coach.blur = false;
      s.feedback = s.response = s.error = "";
      s.stage = "welcome";
      s.clear();
    },
    finish() {
      s.stage = finishGuide();
      s.clear();
    },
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

    get symbol(): string {
      return this.coach.lesson.symbols[this.coach.index];
    },
    instruction(): string {
      const { lesson, index, target, done } = s.coach;
      if (done)
        return "Beautifully played — you finished " + lesson.title + "!";
      const names = new Intl.ListFormat("en").format(target.map(note));
      if (!index)
        return (
          "Play " + names + " together and hold until you see the checkmark."
        );
      return lesson.tips[index].replace(
        /\. ([A-Z])/,
        (_, letter: string) => ", then " + letter.toLowerCase(),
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
      if (s.stage !== "studio") {
        const next = tutorialNotes(
          s.stage,
          s.notes,
          s.mode === 2 && performance.now() > s.previewUntil,
        );
        if (next !== s.stage) {
          s.stage = next;
          if (next === "ask") {
            held.clear();
            s.notes = [];
            sound([]);
            s.pedal = false;
          }
        }
        render();
        return;
      }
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
      s.feedback =
        c.done || (!s.notes.length && !c.blur)
          ? ""
          : correction(s.notes, c.target, c.blur);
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
        if (!s.pedal) s.notes = s.notes.filter((x) => x !== n);
      }
      sound(s.notes, v);
      s.evaluate();
    },
    preview(n: number, on: boolean) {
      if (s.stage === "welcome" || s.stage === "ask") return;
      if (s.mode === 2) {
        if (performance.now() > s.previewUntil && !held.size && !s.pedal)
          s.notes = [];
        s.previewUntil = performance.now() + 650;
      }
      s.play(n, on);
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
        if (s.feedback) s.response = s.feedback;
        else if (s.coach.done) s.response = s.instruction();
        else if (/finger|hand/i.test(text)) s.response = s.coach.whichFingers();
        else if (/next|repeat|again|what|how/i.test(text))
          s.response =
            "For " +
            identify(s.coach.target, s.symbol)!.name +
            ", play " +
            new Intl.ListFormat("en").format(s.coach.target.map(note)) +
            " together and hold.";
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
        s.error = "Voice questions unavailable. Choose Type instead.";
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

      s.error = "";
      s.ports = [];
      s.connected = false;
      s.listening = false;
      s.device = "";
      s.connectionError = "";
      s.clear();
      try {
        if (mode === 1) {
          const midi = await midiInput(
            (ports) => {
              if (token === session) {
                s.ports = ports;
                s.connected = !!ports.length;
                if (!ports.some((p) => p.id === s.device))
                  s.device = ports[0]?.id ?? "";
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
          const stop = await micDetector((notes, _level, _chroma, active) => {
            if (token !== session) return;
            const paused =
              s.locked ||
              s.stage === "welcome" ||
              s.stage === "ask" ||
              held.size > 0 ||
              s.playing ||
              s.recording ||
              s.speaking ||
              performance.now() < s.previewUntil;
            const listening = active && !paused;
            if (active !== s.connected || listening !== s.listening) {
              s.connected = active;
              s.listening = listening;
              s.connectionError = active ? "" : "Microphone interrupted.";
              render();
            }
            if (paused) return;
            if (notes.join() !== s.notes.join()) {
              s.notes = notes;
              if (notes.length) s.response = "";
              s.evaluate();
            }
          });
          if (token !== session) return stop();
          stopInput = stop;
          render();
        }
      } catch {
        if (token === session) {
          s.connectionError =
            (mode === 2 ? "Microphone" : "MIDI") +
            " unavailable. Check browser permissions.";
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
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!s.error) return;
    const timer = setTimeout(() => {
      s.error = "";
      render();
    }, 3500);
    return () => clearTimeout(timer);
  }, [s, s.error]);
  const [settings, setSettings] = useState(false);
  const [mobile, setMobile] = useState(
    () => matchMedia("(max-width:640px)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(max-width:640px)");
    const change = () => {
      setMobile(q.matches);
    };
    q.addEventListener("change", change);
    return () => q.removeEventListener("change", change);
  }, [s]);
  const { coach: c, notes, mode } = s,
    { lesson, index } = c;
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(false);
        setSettings(false);
        setTyping(false);
        return;
      }
      if (s.stage === "welcome" || s.stage === "ask") return;
      if (e.type === "keyup") {
        const i = bindings.indexOf(e.key.toLowerCase());
        if (i >= 0) s.preview(60 + i, false);
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && e.type === "keydown") s.toggle();
        return;
      }
      const i = bindings.indexOf(e.key.toLowerCase());
      if (i >= 0 && !e.repeat) s.preview(60 + i, e.type === "keydown");
    }
    const blur = () => {
      if (mode !== 2 || performance.now() < s.previewUntil) s.clear();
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
  const { stage } = s;
  const studio = stage === "studio";
  const close = () => {
    setMenu(false);
    setSettings(false);
  };
  const target = studio ? c.target : tutorialTargets[stage];

  const range = guideRange(studio ? target : [60, 64, 67], mobile);
  const detected = identify(notes, studio ? s.symbol : "C");
  const status =
    s.connectionError ||
    (mode === 1
      ? s.ports.find((p) => p.id === s.device)?.name ||
        "Plug in a USB / MIDI keyboard to begin."
      : mode === 2
        ? s.connected
          ? "Microphone connected"
          : "Waiting for microphone access…"
        : "Choose a source to listen to your piano.");
  const settingsPanel = (
    <>
      {" "}
      {settings && (
        <aside>
          <div className="row">
            <h2>Settings</h2>
            <button aria-label="Close settings" onClick={close}>
              <X />
            </button>
          </div>
          <h3>Input source</h3>
          <div className="sources">
            <button aria-pressed={mode === 2} onClick={() => s.change(2)}>
              <Mic />
              Microphone
            </button>
            <button aria-pressed={mode === 1} onClick={() => s.change(1)}>
              <Piano />
              USB MIDI
            </button>
          </div>
          <p role="status">
            {status}{" "}
            {s.connectionError && (
              <button className="retry" onClick={() => s.change(mode)}>
                Retry
              </button>
            )}
          </p>
          {mode === 1 && s.ports.length > 1 && (
            <select
              aria-label="MIDI device"
              value={s.device}
              onChange={(e) => {
                s.device = e.target.value;
                s.selectPort(s.device);
              }}
            >
              {s.ports.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <button
            className="row"
            aria-pressed={s.voice}
            onClick={() => {
              s.voice = !s.voice;
              if (!s.voice) {
                silence();
                s.speaking = false;
              } else if (studio) s.say(s.instruction());
              render();
            }}
          >
            Spoken voice<b>{s.voice ? "On" : "Off"}</b>
          </button>
          <button
            className="row"
            data-testid="sustain-pedal"
            aria-pressed={s.pedal}
            onClick={() => s.toggle()}
          >
            Sustain pedal<b>{s.pedal ? "On" : "Off"}</b>
          </button>
          <h3>Coach history</h3>
          {s.history.length ? (
            s.history.map((t, i) => (
              <p key={i}>
                <strong>{t.player}</strong>
                <br />
                {t.coach}
              </p>
            ))
          ) : (
            <p>Your questions and recent chords will appear here.</p>
          )}
        </aside>
      )}
    </>
  );
  const active = mode === 2 ? s.listening : s.connected;
  const inputStatus = (
    <button
      className="inputStatus"
      data-testid="input-status"
      data-active={active}
      aria-expanded={settings}
      onClick={() => setSettings(true)}
    >
      {mode === 2 && s.connected
        ? s.listening
          ? "Listening via mic"
          : "Mic paused"
        : mode === 1 && s.connected
          ? "MIDI connected"
          : "Ready · tap to connect mic/MIDI"}
    </button>
  );
  const step = stage === "note" ? 1 : stage === "chord" ? 2 : 3;
  const keyboard = (
    <PianoKeyboard
      middleLabel={stage === "note"}
      range={range}
      target={studio && c.done ? [] : target}
      fingers={studio ? c.fingers : stage === "chord" ? [1, 3, 5] : []}
      notes={notes}
      play={(n, on) => {
        if (stage === "chord") {
          if (on) s.preview(n, !notes.includes(n));
        } else s.preview(n, on);
      }}
    />
  );
  if (stage === "welcome")
    return (
      <Welcome
        choose={(mode) => {
          s.stage = "note";
          s.change(mode);
        }}
        skip={s.finish}
      />
    );
  if (!studio)
    return (
      <main
        data-stage={stage}
        className="tutorial"
        data-testid="tutorial-stage"
      >
        <header>
          <div>
            <div
              className="dots"
              role="img"
              aria-label={"Step " + step + " of 3"}
            >
              {[1, 2, 3].map((n) => (
                <i key={n} className={n <= step ? "active" : ""} />
              ))}
            </div>
            {settings && <div className="backdrop" onClick={close} />}
            {settingsPanel}
            <button
              data-testid="tutorial-skip"
              onClick={() => {
                close();
                s.finish();
              }}
            >
              Skip
            </button>
          </div>
        </header>
        <section className="focus" aria-live="polite" key={step}>
          {step > 1 && (
            <p className="success">
              <Check />
              {step === 2 ? "Heard you — that's C." : "That’s C major!"}
            </p>
          )}
          <h1>
            {step === 1
              ? "Play middle C on your piano"
              : step === 2
                ? "Now play a C major chord"
                : "Stuck? Just ask your coach."}
          </h1>
          {step === 3 ? (
            <button
              className="try"
              data-testid="tutorial-ask-btn"
              onClick={() => {
                s.finish();
                s.command("What's next?");
              }}
            >
              Try asking: What's next?
            </button>
          ) : (
            <p>
              {step === 1
                ? "Look for the white key just left of the two black keys near the center."
                : "Play C, E and G together, or tap the highlighted keys one at a time."}
            </p>
          )}
          {step === 2 && (
            <small>Numbers on keys show right-hand fingers (1 = thumb).</small>
          )}
        </section>
        <div className="instrument">
          {keyboard}
          {inputStatus}
        </div>
      </main>
    );
  return (
    <>
      <header>
        <div>
          <button
            className="picker"
            data-testid="lesson-picker"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {lesson.title}
            <ChevronDown />
          </button>
          <button
            aria-label="Guide"
            data-testid="guide-btn"
            onClick={() => {
              close();
              setTyping(false);
              s.guide();
            }}
          >
            <CircleHelp />
            {!mobile && "Guide"}
          </button>
          <button
            aria-label="Settings"
            data-testid="settings-btn"
            aria-expanded={settings}
            onClick={() => setSettings(!settings)}
          >
            <Settings2 />
            {!mobile && "Settings"}
          </button>
          {(menu || settings) && <div className="backdrop" onClick={close} />}
          {menu && (
            <nav>
              {lessons.map((l) => (
                <button
                  key={l.id}
                  data-testid={"lesson-" + l.id}
                  onClick={() => {
                    s.reset(l);
                    close();
                  }}
                >
                  {l.title}
                  {lesson === l && <Check />}
                </button>
              ))}
            </nav>
          )}
          {settingsPanel}
        </div>
      </header>
      <main className="studio">
        <section className="focus" key={lesson.id + index}>
          <div className="progression">
            {lesson.symbols.map((symbol, i) => (
              <span
                key={i}
                className={
                  i < index || c.done ? "past" : i === index ? "now" : ""
                }
              >
                {(i < index || c.done) && <Check />}
                {symbol}
              </span>
            ))}
          </div>
          <span className="sr-only" data-testid="step-indicator">
            Step {index + 1} of 4
          </span>
          <div className="heading">
            <h1>{s.symbol}</h1>
            <button className="hear" data-testid="hear-it-btn" onClick={s.hear}>
              <Play fill="currentColor" />
              {s.playing ? "Playing…" : "Hear chord"}
            </button>
            {(s.locked || c.since !== null) && (
              <span className="hold">
                {s.locked ? (
                  <Check />
                ) : (
                  <svg viewBox="0 0 40 40">
                    <circle cx="20" cy="20" r="17" pathLength="100" />
                  </svg>
                )}
              </span>
            )}
          </div>
          <div className="prompt" data-testid="coach-prompt" aria-live="polite">
            {s.feedback ? (
              <div data-testid="feedback-banner">
                <strong>{s.feedback}</strong>
              </div>
            ) : (
              s.response || s.instruction()
            )}
          </div>
          {c.done && (
            <button className="try" onClick={() => s.reset()}>
              Play again
            </button>
          )}
        </section>
        <div className="instrument">
          <div className="readout">
            {notes.length > 0 && "Heard "}
            <span data-testid="detected-chord">
              {notes.length
                ? detected?.symbol || pcs(notes).map(note).join(" · ")
                : ""}
            </span>
            {s.pedal && (
              <button onClick={() => s.toggle(false)}>Sustain on</button>
            )}
          </div>
          {keyboard}
          {inputStatus}
        </div>
        <footer>
          <div className="coachbar">
            <button
              className="ask"
              aria-pressed={s.recording}
              onClick={() => {
                setTyping(false);
                s.record();
              }}
            >
              <Mic />
              {s.recording ? "Listening…" : "Ask coach"}
            </button>
            <button
              data-testid="chip-whats-next"
              onClick={() => {
                if (s.recording) s.record();
                s.command("What's next?");
              }}
            >
              What's next?
            </button>
            <button
              className="type"
              aria-label={typing ? "Close" : "Type"}
              title={typing ? "Close" : "Type"}
              data-testid="type-toggle"
              aria-expanded={typing}
              onClick={() => {
                if (s.recording) s.record();
                setTyping(!typing);
              }}
            >
              {typing ? <X /> : <Keyboard />}
            </button>
          </div>
          {typing && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim()) {
                  s.command(query.trim());
                  setQuery("");
                  setTyping(false);
                }
              }}
            >
              <input
                autoFocus
                aria-label="Ask your coach"
                data-testid="chat-input"
                placeholder="Ask your coach…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button data-testid="chat-submit" disabled={!query.trim()}>
                Ask
              </button>
            </form>
          )}
          {s.error && <small role="status">{s.error}</small>}
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
