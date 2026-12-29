import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { Link } from "../router.jsx";

// "i" button beside a calculator input. Click, tap or focus to read what the measurement means.
export default function InfoTip({ label, text, measureKey }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);
  const pop = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current || !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  // keep the bubble inside the screen, whichever column the field is in
  useLayoutEffect(() => {
    const el = pop.current;
    if (!open || !el) return;
    el.style.transform = "";
    const r = el.getBoundingClientRect(), m = 10;
    let dx = 0;
    if (r.right > window.innerWidth - m) dx = window.innerWidth - m - r.right;
    if (r.left + dx < m) dx = m - r.left;
    if (dx) el.style.transform = "translateX(" + Math.round(dx) + "px)";
  }, [open]);
  return (
    <span className="infotip" ref={ref}>
      <button type="button" className="infotip-btn" aria-expanded={open} aria-controls={id} aria-label={"About " + label} onClick={() => setOpen((o) => !o)}>
        <Icon name="info" size={16} />
      </button>
      {open && (
        <span className="infotip-pop" role="tooltip" id={id} ref={pop}>
          <span>{text}</span>
          {measureKey && <Link to={"/measurements?m=" + measureKey} className="infotip-more">How to measure <Icon name="arrowRight" size={14} /></Link>}
        </span>
      )}
    </span>
  );
}
