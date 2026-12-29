// A small set of outline icons (24 x 24). Each entry is a list of SVG path strings.
const P = {
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  chevronDown: ["M6 9l6 6 6-6"],
  chevronRight: ["M9 6l6 6-6 6"],
  chevronLeft: ["M15 6l-6 6 6 6"],
  arrowRight: ["M5 12h14", "M13 6l6 6-6 6"],
  arrowLeft: ["M19 12H5", "M11 6l-6 6 6 6"],
  sun: ["M12 8a4 4 0 100 8 4 4 0 000-8z", "M12 2v2", "M12 20v2", "M4.9 4.9l1.4 1.4", "M17.7 17.7l1.4 1.4", "M2 12h2", "M20 12h2", "M4.9 19.1l1.4-1.4", "M17.7 6.3l1.4-1.4"],
  moon: ["M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"],
  ruler: ["M3 15.5L15.5 3l5.5 5.5L8.5 21z", "M7 12l2.5 2.5", "M10 9l1.5 1.5", "M13 6l2.5 2.5"],
  scissors: ["M6 9a3 3 0 100-6 3 3 0 000 6z", "M6 21a3 3 0 100-6 3 3 0 000 6z", "M8.1 7.9L20 19", "M8.1 16.1L20 5"],
  calculator: ["M6 3h12a1 1 0 011 1v16a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z", "M8 7h8", "M8 12h.01", "M12 12h.01", "M16 12h.01", "M8 16h.01", "M12 16h.01", "M16 16h.01"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  info: ["M12 21a9 9 0 100-18 9 9 0 000 18z", "M12 11v5", "M12 7.5h.01"],
  download: ["M12 4v12", "M7 11l5 5 5-5", "M5 20h14"],
  printer: ["M7 8V3h10v5", "M7 17H5a1 1 0 01-1-1v-6a1 1 0 011-1h14a1 1 0 011 1v6a1 1 0 01-1 1h-2", "M7 14h10v7H7z"],
  save: ["M5 4h11l3 3v13H5z", "M8 4v5h7V4", "M8 20v-6h8v6"],
  bookmark: ["M7 4h10v17l-5-4-5 4z"],
  heart: ["M12 20s-7-4.4-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.6-7 10-7 10z"],
  trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v5", "M14 11v5"],
  refresh: ["M20 11a8 8 0 00-14.5-4", "M5 3v4h4", "M4 13a8 8 0 0014.5 4", "M19 21v-4h-4"],
  history: ["M3 12a9 9 0 109-9 9 9 0 00-7 3.5", "M3 4v4h4", "M12 8v4l3 2"],
  external: ["M14 4h6v6", "M20 4l-9 9", "M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"],
  copy: ["M9 9h10v11H9z", "M5 15V4h10"],
  shield: ["M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z", "M9 12l2.2 2.2L15.5 10"],
  file: ["M6 3h8l5 5v13H6z", "M14 3v5h5", "M9 13h6", "M9 17h6"],
  layers: ["M12 3l9 5-9 5-9-5z", "M3 13l9 5 9-5"],
  alert: ["M12 3l10 18H2z", "M12 10v5", "M12 18h.01"],
  mail: ["M4 5h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V6a1 1 0 011-1z", "M3 7l9 6 9-6"],
  tape: ["M3 17c0-5 4-9 9-9s9 4 9 9", "M3 17h18", "M7 17v-2", "M10 17v-3", "M13 17v-2", "M16 17v-3"],
  sparkle: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"],
  user: ["M12 12a4 4 0 100-8 4 4 0 000 8z", "M4 21a8 8 0 0116 0"],
  list: ["M8 6h12", "M8 12h12", "M8 18h12", "M4 6h.01", "M4 12h.01", "M4 18h.01"],
  edit: ["M4 20h4L19 9l-4-4L4 16z", "M13 7l4 4"],
};

export default function Icon({ name, size = 20, className = "", strokeWidth = 1.8, ...rest }) {
  const d = P[name] || [];
  return (
    <svg className={"icon " + className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
      {d.map((x, i) => <path key={i} d={x} />)}
    </svg>
  );
}
