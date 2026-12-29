// Front-view body outlines with the measurement lines drawn on them.
// `active` highlights one measurement (matching the numbered cards beside it).
const up = {
  neck: <ellipse cx="100" cy="62" rx="17" ry="6" />,
  collar: <ellipse cx="100" cy="66" rx="20" ry="7" />,
  shoulder: <path d="M52 86 H148" />,
  bicep: <path d="M38 134 q10 7 20 0" />,
  arm: <path d="M44 90 C34 140, 30 190, 34 232" />,
  chest: <path d="M60 126 Q100 140 140 126" />,
  stomach: <path d="M62 178 Q100 192 138 178" />,
  waist: <path d="M66 156 Q100 168 134 156" />,
  length: <path d="M160 70 V270" />,
};
const lo = {
  waist: <path d="M58 40 Q100 52 142 40" />,
  hips: <path d="M54 84 Q100 98 146 84" />,
  thigh: <path d="M56 120 Q78 130 100 120" />,
  knee: <path d="M60 196 Q78 204 96 196" />,
  hem: <path d="M62 262 Q78 270 94 262" />,
  jhola: <path d="M100 44 V122" />,
  length: <path d="M160 40 V266" />,
};

export default function BodyDiagram({ view = "upper", active }) {
  const marks = view === "upper" ? up : lo;
  return (
    <svg className="body-diagram" viewBox="0 0 200 300" role="img" aria-label={view === "upper" ? "Upper body with measurement lines" : "Lower body with measurement lines"} focusable="false">
      <g className="bd-body" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {view === "upper" ? (
          <>
            <circle cx="100" cy="36" r="18" />
            <path d="M92 53 V66 M108 53 V66" />
            <path d="M92 66 C70 70, 56 76, 50 88 L36 168 L30 236 L42 240 L52 170 L60 112 V262 H140 V112 L148 170 L158 240 L170 236 L164 168 L150 88 C144 76, 130 70, 108 66" />
            <path d="M100 74 V262" strokeDasharray="2 6" />
          </>
        ) : (
          <>
            <path d="M58 38 H142 L150 112 L134 268 H108 L100 128 L92 268 H66 L50 112 Z" />
            <path d="M58 44 H142" />
          </>
        )}
      </g>
      <g className="bd-marks" fill="none" strokeLinecap="round">
        {Object.keys(marks).map((k) => (
          <g key={k} className={"bd-mark" + (active === k ? " on" : "")}>{marks[k]}</g>
        ))}
      </g>
    </svg>
  );
}
