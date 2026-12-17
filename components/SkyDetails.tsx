import { memo } from "react";

// Small graphite and white-ink studies in the margins of the chart.
function Satellite({ name }: { name: string }) {
  return (
    <svg viewBox="-44 -30 88 60" className={name}>
      <g
        transform="rotate(-22)"
        strokeLinejoin="round"
        strokeLinecap="round"
        stroke="#dfd7bc"
        strokeWidth="1.25"
      >
        <path d="M-31 1L32 -1M-1 -8L-2 -25M4 5L9 21" />
        <path
          fill="#385571"
          d="M-42 -8L-13 -9L-14 9L-40 10Z M13 -10L41 -9L40 8L14 9Z"
        />
        <path
          strokeWidth=".7"
          fill="none"
          d="M-33 -8l1 17M-24 -8L-23 9M-41 1L-14 0M22 -9l1 18M32 -8v16M14 0L40 -1"
        />
        <path fill="#bf9054" d="M-9 -9L3 -11L9 -7L8 8L-4 10L-9 7Z" />
        <path fill="#725139" d="M-9 -8L-4 -5L-4 9L-9 6Z" />
        <path d="M-8 -8L-4 -5L9 -7M-2 4L6 3M-2 0L7 -1" />
        <path fill="#d9ceb2" d="M-10 -20Q-4 -7 7 -24L-2 -21Z" />
        <path d="M-4 12Q4 16 15 9Q9 22 -4 12Z" fill="#aaa99e" />
      </g>
    </svg>
  );
}
function Astronaut() {
  return (
    <svg className="sky-traveller" viewBox="0 0 138 112">
      <g fill="none" stroke="#e1d7bf" strokeWidth="1.1" strokeLinecap="round">
        <path d="M140 99C103 78 130 45 109 46S95 100 68 78Q58 69 67 57" />
        <path opacity=".48" d="M139 102C100 78 131 46 109 48Q96 50 93 66" />
      </g>
      <g
        transform="rotate(26 54 51)"
        fill="#e0daca"
        stroke="#232430"
        strokeWidth="1.45"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path
          fill="#8a939d"
          stroke="#ccc6b6"
          d="M44 39L68 36Q74 36 73 42L72 63L58 67L43 57Z"
        />
        <path d="M39 61Q32 66 32 73L22 79L25 86L38 82Q45 78 50 69L55 78L66 88L73 81L62 71L62 60Z" />
        <path
          d="M22 76L28 84L20 89Q14 87 16 83ZM66 86L73 80L79 84Q82 88 74 90L70 92Z"
          fill="#a4aaac"
        />
        <path d="M39 41Q32 40 28 48L19 44L15 50Q30 65 37 54L42 50M63 41L76 43L80 33L87 35Q86 57 63 53Z" />
        <path d="M21 45Q17 36 14 41Q8 39 11 46L16 51ZM79 34Q76 28 81 29Q87 21 89 28L87 36Z" />
        <path fill="#cfc9b7" d="M39 39L61 38L66 45L63 63Q51 70 36 63L35 51Z" />
        <path d="M43 46L57 45L58 56L42 57Z" fill="#93a6b3" />
        <path
          d="M46 50H54M46 53H50M38 60L48 62L62 59M33 73L38 77M57 74L63 70M25 48L21 54M78 39L86 42"
          fill="none"
        />
        <path
          d="M36 68L43 73M59 79L66 74M69 43L68 52"
          fill="none"
          stroke="#b66d47"
          strokeWidth="3"
        />
        <path d="M34 29C31 8 62 4 67 24Q71 42 53 44Q34 44 34 29Z" />
        <path
          d="M37 27C39 15 57 14 61 23Q65 36 54 37Q35 40 37 27Z"
          fill="#805329"
        />
        <path d="M39 29Q39 19 54 19Q62 24 56 29L47 34Z" fill="#192737" />
        <path
          d="M41 27Q44 21 50 22M52 22L54 23"
          stroke="#fff1c5"
          fill="none"
          strokeWidth="2"
        />
        <path
          d="M60 34L64 30M58 38L63 35M36 52L40 48M36 56L40 52M53 64L59 60M49 64L55 60"
          strokeWidth=".8"
        />
      </g>
    </svg>
  );
}
function Rocks() {
  return (
    <svg className="sky-stones" viewBox="0 0 220 90">
      {[
        [6, 85, 2],
        [17, 77, 4],
        [34, 71, 8],
        [41, 62, 2],
        [52, 68, 3],
        [67, 51, 5],
        [75, 58, 2],
        [91, 45, 11],
        [110, 29, 3],
        [121, 36, 5],
        [145, 19, 7],
        [143, 31, 2],
        [161, 18, 3],
        [185, 12, 5],
        [211, 7, 2],
      ].map(([x, y, r]) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) rotate(${x * 13}) scale(${r / 10})`}
          stroke="#ded0b4"
          strokeWidth="1.1"
          strokeLinejoin="round"
        >
          <path d="M-10 -3L-5 -9L3 -8L10 0L8 6L-2 9L-9 5Z" fill="#64584f" />
          <path d="M-9 -3L-3 -4L2 0L-2 8L-9 4Z" fill="#9b8e79" />
          <path d="M-4 -5L-3 -8M2 0L8 -1M1 6L7 1M2 3L5 0" fill="none" />
        </g>
      ))}
    </svg>
  );
}
export const SkyDetails = memo(function SkyDetails({
  paused,
}: {
  paused: boolean;
}) {
  return (
    <div aria-hidden="true" className="sky-details" data-paused={paused}>
      <Satellite name="sky-relay" />
      <Satellite name="sky-probe" />
      <Astronaut />
      <Rocks />
    </div>
  );
});
export function Moons({ world }: { world: string }) {
  if (world !== "Earth" && world !== "Jupiter") return null;
  return (
    <svg className="sky-moons" viewBox="-100 -100 200 200" aria-hidden="true">
      {(world === "Earth"
        ? [[67, -42, 12]]
        : [
            [66, -28, 8],
            [-63, 32, 6],
          ]
      ).map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${r / 10})`}>
          <path
            d="M-10 -1C-9 -14 9 -13 10 0Q9 10 0 10Q-10 9 -10 -1Z"
            fill="#bdb7a8"
            stroke="#f0e3c3"
          />
          <path d="M1 -9Q9 3 -6 8C4 14 19 -2 1 -9" fill="#514f59" />
          <path
            d="M-7 -2q2 -5 4 -2q-1 4 -4 2M-2 3l2 -2M2 7l5 -6"
            fill="none"
            stroke="#716c62"
            strokeWidth="1.6"
          />
        </g>
      ))}
    </svg>
  );
}
