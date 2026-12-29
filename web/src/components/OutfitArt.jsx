import GarmentIcon from "./GarmentIcon.jsx";
import Media from "./Media.jsx";
import { useMedia } from "../lib/media.js";
import { OUTFITS } from "../data/outfits.js";

// Shows the admin's first upload for this item, or the drawn illustration.
export default function OutfitArt(props) {
  const slug = props.slug || OUTFITS.find((o) => o.upper === props.upper && o.lower === props.lower)?.slug;
  const [first] = useMedia(slug);
  return first ? <Media m={first} className={props.className} /> : <Art {...props} />;
}

// Illustrated outfit tile: a woven-pattern ground with the garment silhouette(s).
// These are drawn illustrations, not photographs.
const PATTERNS = ["stripe", "check", "dot", "twill"];

function Art({ upper, lower, tone = 0, pattern = 0, className = "" }) {
  const pid = "pat-" + tone + "-" + pattern;
  const kind = PATTERNS[pattern % PATTERNS.length];
  return (
    <div className={"outfit-art tone-" + (tone % 4) + " " + className} role="img" aria-label={[upper, lower].filter(Boolean).join(" and ") + " illustration"}>
      <svg className="outfit-art-bg" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern id={pid} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
            {kind === "stripe" && <path d="M0 0V16" stroke="currentColor" strokeWidth="1" />}
            {kind === "check" && <path d="M0 0V16M0 0H16" stroke="currentColor" strokeWidth="0.8" />}
            {kind === "dot" && <circle cx="8" cy="8" r="1.3" fill="currentColor" />}
            {kind === "twill" && <path d="M0 16L16 0" stroke="currentColor" strokeWidth="1" />}
          </pattern>
        </defs>
        <rect width="320" height="200" fill={"url(#" + pid + ")"} />
      </svg>
      <div className="outfit-art-figs">
        {upper && <GarmentIcon name={upper} size={upper && lower ? 96 : 120} strokeWidth={1.3} />}
        {lower && <GarmentIcon name={lower} size={upper && lower ? 96 : 120} strokeWidth={1.3} />}
      </div>
      <span className="outfit-art-thread" aria-hidden="true" />
    </div>
  );
}
