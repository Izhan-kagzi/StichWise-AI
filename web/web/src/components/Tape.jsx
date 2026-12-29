import { fmtM } from "../lib/calc.js";

// A tape measure that shows the recommended purchase and, below it, the base estimate.
export default function Tape({ r }) {
  const maxM = Math.max(3, Math.ceil((r.purchase + 0.4) * 2) / 2);
  const W = 560, H = 96, padL = 14, padR = 14;
  const sc = (W - padL - padR) / maxM;
  const y0 = 40, th = 36, endX = padL + r.purchase * sc;
  const marks = [];
  for (let cm = 0; cm <= maxM * 100; cm += 5) {
    const x = padL + (cm / 100) * sc;
    const major = cm % 100 === 0, half = cm % 50 === 0, tenth = cm % 10 === 0;
    const len = major ? 20 : half ? 14 : tenth ? 9 : 5;
    marks.push({ cm, x, major, len, beyond: x > endX });
  }
  const fw = 62, fx = Math.min(Math.max(endX - fw / 2, 2), W - fw - 2);
  const ex = padL + r.estimate * sc;
  return (
    <svg className="tape" viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Tape measure showing " + fmtM(r.purchase) + " meters to buy"}>
      <rect className="t-ghost" x={padL} y={y0} width={maxM * sc} height={th} rx="4" />
      <rect className="t-body" x={padL} y={y0} width={r.purchase * sc} height={th} rx="4" />
      {marks.map((m) => (
        <g key={m.cm}>
          <line className="t-line" x1={m.x} x2={m.x} y1={y0 + th} y2={y0 + th - m.len} strokeWidth={m.major ? 1.6 : 1} opacity={m.beyond ? 0.35 : 1} />
          {m.major && <text className="t-num" x={m.x + 3} y={y0 + 13} opacity={m.beyond ? 0.45 : 1}>{m.cm / 100}</text>}
        </g>
      ))}
      <line className="t-cut" x1={endX} x2={endX} y1="24" y2={y0 + th + 8} />
      <rect className="t-flag" x={fx} y="2" width={fw} height="22" rx="6" />
      <text className="t-flag-text" x={fx + fw / 2} y="17" textAnchor="middle">{fmtM(r.purchase)} m</text>
      <path className="t-est" d={"M" + ex + " " + (y0 + th + 2) + " l-5 8 h10 z"} />
      <text className="t-est-text" x={Math.min(ex + 9, W - 100)} y={y0 + th + 11}>estimate: {fmtM(r.estimate)} m</text>
    </svg>
  );
}
