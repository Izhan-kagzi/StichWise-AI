// Hero illustration: a measuring tape, a fabric roll, shears and a kurta silhouette.
export default function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 540 470" role="img" aria-label="Illustration of a measuring tape, a roll of fabric, tailor's shears and a kurta" focusable="false">
      <defs>
        <pattern id="h-stripe" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0V9" stroke="var(--art-line)" strokeWidth="1" /></pattern>
        <pattern id="h-ticks" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0V10" stroke="var(--art-ink)" strokeWidth="1.2" /></pattern>
        <clipPath id="h-tape-clip"><path d="M30 395 C 120 300, 150 440, 260 390 S 430 300, 515 365 L 515 405 C 430 340, 340 430, 260 430 S 110 340, 30 435 Z" /></clipPath>
      </defs>

      {/* soft ground */}
      <ellipse cx="275" cy="238" rx="235" ry="205" fill="var(--art-ground)" />
      <ellipse cx="275" cy="238" rx="235" ry="205" fill="url(#h-stripe)" opacity="0.5" />

      {/* kurta card */}
      <g transform="translate(150 40)">
        <rect width="230" height="300" rx="26" fill="var(--art-card)" stroke="var(--art-line)" />
        <g transform="translate(35 38) scale(3.3)" fill="none" stroke="var(--art-ink)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 7 L9 11 L6 27 L11 28 L13 19 V44 H35 V19 L37 28 L42 27 L39 11 L30 7" />
          <path d="M18 7 Q24 12 30 7" /><path d="M24 10 V25" /><path d="M13 44 V37" /><path d="M35 44 V37" />
          <path d="M24 29 h.01" strokeWidth="2" />
        </g>
        {/* dimension marks */}
        <g stroke="var(--art-accent)" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M26 112 H204" strokeDasharray="5 5" /><path d="M26 106 v12 M204 106 v12" />
          <path d="M214 68 V276" strokeDasharray="5 5" /><path d="M208 68 h12 M208 276 h12" />
        </g>
        <rect x="78" y="94" width="74" height="26" rx="13" fill="var(--art-accent)" />
        <text x="115" y="112" textAnchor="middle" fontFamily="var(--font-body)" fontWeight="700" fontSize="13" fill="var(--art-on-accent)">40 in</text>
      </g>

      {/* fabric roll */}
      <g transform="translate(40 200)">
        <rect x="0" y="40" width="130" height="110" rx="10" fill="var(--art-fabric)" />
        <rect x="0" y="40" width="130" height="110" rx="10" fill="url(#h-stripe)" opacity="0.8" />
        <ellipse cx="0" cy="95" rx="30" ry="55" fill="var(--art-fabric-2)" stroke="var(--art-line)" />
        <ellipse cx="0" cy="95" rx="15" ry="27" fill="var(--art-card)" stroke="var(--art-line)" />
        <ellipse cx="130" cy="95" rx="30" ry="55" fill="var(--art-fabric)" stroke="var(--art-line)" />
        <path d="M130 40 C 165 46 175 80 168 120 L 156 150" fill="none" stroke="var(--art-fabric)" strokeWidth="26" strokeLinecap="round" opacity="0.9" />
      </g>

      {/* shears */}
      <g transform="translate(395 240) rotate(-28)" fill="none" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="16" cy="108" r="14" fill="var(--art-card)" />
        <circle cx="52" cy="108" r="14" fill="var(--art-card)" />
        <path d="M22 96 L66 18 L74 22 L34 98" fill="var(--art-card)" />
        <path d="M46 96 L64 18 L58 16 L28 96" fill="var(--art-card)" />
      </g>

      {/* tape measure ribbon */}
      <g>
        <path d="M30 395 C 120 300, 150 440, 260 390 S 430 300, 515 365 L 515 405 C 430 340, 340 430, 260 430 S 110 340, 30 435 Z" fill="var(--art-accent)" />
        <g clipPath="url(#h-tape-clip)"><rect x="0" y="280" width="540" height="190" fill="url(#h-ticks)" opacity="0.55" /></g>
      </g>
    </svg>
  );
}
