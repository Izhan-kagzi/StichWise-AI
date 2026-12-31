// Outline silhouettes (48 x 48), one per supported garment.
export const ICONS = {
  shirt: ["M17 8 L9 12 L6 27 L11 28 L13 19 V41 H35 V19 L37 28 L42 27 L39 12 L31 8", "M17 8 L24 15 L31 8", "M24 15 V41", "M24 22 h.01", "M24 28 h.01", "M24 34 h.01"],
  kurta: ["M18 7 L9 11 L6 27 L11 28 L13 19 V44 H35 V19 L37 28 L42 27 L39 11 L30 7", "M18 7 Q24 12 30 7", "M24 10 V25", "M13 44 V37", "M35 44 V37", "M24 29 h.01"],
  sherwani: ["M18 6 L9 10 L6 26 L11 27 L13 17 L11 44 H37 L35 17 L37 27 L42 26 L39 10 L30 6", "M18 6 V10 H30 V6", "M24 10 V44", "M20 16 h.01", "M20 22 h.01", "M20 28 h.01", "M20 34 h.01", "M20 40 h.01"],
  blazer: ["M17 7 L9 11 L6 26 L11 27 L13 18 V38 H35 V18 L37 27 L42 26 L39 11 L31 7", "M17 7 L24 28 L31 7", "M20 14 L16 20", "M28 14 L32 20", "M24 33 h.01", "M15 32 h5", "M28 32 h5"],
  shacket: ["M17 7 L9 11 L6 26 L11 27 L13 18 V40 H35 V18 L37 27 L42 26 L39 11 L31 7", "M17 7 L24 18 L31 7", "M24 18 V40", "M20 23 h.01", "M20 29 h.01", "M20 35 h.01", "M15 32 h5", "M28 32 h5"],
  jodhpuri: ["M18 6 L9 10 L6 26 L11 27 L13 17 V40 H35 V17 L37 27 L42 26 L39 10 L30 6", "M18 6 V9 H30 V6", "M24 9 V40", "M20 15 h.01", "M20 21 h.01", "M20 27 h.01", "M20 33 h.01", "M15 31 h5", "M28 31 h5"],
  indowestern: ["M18 7 L9 11 L6 27 L11 28 L13 19 V43 H35 V19 L37 28 L42 27 L39 11 L30 7", "M18 7 L24 12 L30 7", "M24 12 L34 34", "M28 21 h.01", "M31 28 h.01", "M13 43 L9 43"],
  pant: ["M14 6 H34 L36 42 H26 L24 18 L22 42 H12 Z", "M14 10 H34"],
  pajama: ["M13 6 H35 L40 42 H27 L24 19 L21 42 H8 Z", "M13.4 10 H34.6", "M21 10 V16", "M27 10 V16"],
  aligarh: ["M12 6 H36 C40 18 38 28 33 42 H27 L24 20 L21 42 H15 C10 28 8 18 12 6 Z", "M12.4 10 H35.6", "M15 37 H21", "M15 39.5 H21", "M27 37 H33", "M27 39.5 H33"],
  salwaar: ["M15 6 H33 L44 42 H27 L24 17 L21 42 H4 Z", "M15.6 10 H32.4", "M19 13 L13 38", "M29 13 L35 38"],
};

export default function GarmentIcon({ name, className = "", size = 40, strokeWidth = 1.7 }) {
  return (
    <svg className={"garment-icon " + className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {(ICONS[name] || []).map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}
