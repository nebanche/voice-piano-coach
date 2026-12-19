import { Mic, Cable, ArrowRight } from "lucide-react";
const options = [
  {
    id: "mic",
    title: "Microphone",
    hint: "Listen to an acoustic or digital piano",
    icon: Mic,
    mode: 2,
  },
  {
    id: "midi",
    title: "USB / MIDI keyboard",
    hint: "Connect your keyboard by USB",
    icon: Cable,
    mode: 1,
  },
];
function Score() {
  return (
    <svg className="score" viewBox="0 0 480 134" aria-hidden="true">
      <g stroke="#c6b9a5" fill="none" transform="rotate(-6 240 67)">
        {[0, 1, 2, 3, 4].map((n) => (
          <path
            key={n}
            transform={"translate(0 " + n * 8 + ")"}
            d="M6 51 C82 8 123 104 238 57 S390 24 474 59"
          />
        ))}
      </g>
      <g
        transform="translate(169 18) rotate(-7 74 52)"
        stroke="#171614"
        strokeWidth="2.7"
      >
        <rect x="0" y="5" width="144" height="99" rx="7" fill="#171614" />
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <rect
            key={n}
            x={24 * n}
            width="24"
            height="98"
            rx="4"
            fill={n === 2 ? "#ed8a42" : "#fffdf6"}
          />
        ))}
        {[1, 2, 4, 5].map((n) => (
          <rect
            key={n}
            x={24 * n - 7}
            y="0"
            width="14"
            height="57"
            rx="2"
            fill="#171614"
          />
        ))}
      </g>
      <path
        fill="#d96b27"
        d="M122 14Q122 34 141 36Q122 36 119 56Q117 37 101 35Q119 33 122 14M349 77Q349 91 365 93Q350 94 347 109Q346 95 332 93Q346 92 349 77"
      />
      <g fill="#171614" transform="translate(79 86) rotate(-12)">
        <ellipse rx="9" ry="6" transform="rotate(-20)" />
        <path d="M5 0v-37h4q0 7 9 15t-1 18q4-10-8-17V0z" />
      </g>
      <g transform="translate(382 52) rotate(12)" fill="#26795b">
        <path d="M5 0v-34l33-11v35h-4v-25L9-27V0z" />
        <ellipse rx="9" ry="6" transform="rotate(-20)" />
        <ellipse rx="9" ry="6" transform="translate(29 -10) rotate(-20)" />
      </g>
    </svg>
  );
}
export function Welcome({
  choose,
  skip,
}: {
  skip: () => void;
  choose: (mode: number) => void;
}) {
  return (
    <main data-testid="onboarding-welcome" className="welcome">
      <Score />
      <h1>
        A piano coach that
        <br /> <em>actually listens.</em>
      </h1>
      <h2>How are you playing?</h2>
      <div className="options">
        {options.map(({ id, title, hint, icon: Icon, mode }) => (
          <button
            key={id}
            data-testid={"onboard-mode-" + id}
            onClick={() => choose(mode)}
          >
            <Icon />
            <span>
              <b>{title}</b>
              <small>{hint}</small>
            </span>
            <ArrowRight />
          </button>
        ))}
      </div>
      <button className="skip" data-testid="onboard-skip" onClick={skip}>
        Skip setup
      </button>
    </main>
  );
}
