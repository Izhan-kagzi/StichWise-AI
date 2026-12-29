import { Link } from "../router.jsx";
import Icon from "./Icon.jsx";
import OutfitArt from "./OutfitArt.jsx";
import { outfitFacts } from "./ui.jsx";
import { calcLink } from "../data/outfits.js";
import { useFavourites } from "../hooks/useLocalStore.js";

export default function OutfitCard({ outfit: o, detail = false }) {
  const { has, toggle } = useFavourites();
  const facts = outfitFacts(o);
  const fav = has(o.slug);
  return (
    <article className="outfit-card">
      <div className="outfit-card-media">
        <OutfitArt slug={o.slug} upper={o.upper} lower={o.lower} tone={o.tone} pattern={o.pattern} />
        <button type="button" className={"fav-btn" + (fav ? " on" : "")} aria-pressed={fav} aria-label={(fav ? "Remove " : "Add ") + o.name + (fav ? " from" : " to") + " favourites"} onClick={() => toggle(o.slug)}>
          <Icon name="heart" size={18} />
        </button>
        <span className="tag outfit-cat">{o.category}</span>
      </div>
      <div className="outfit-card-body">
        <h3><Link to={"/outfits/" + o.slug}>{o.name}</Link></h3>
        <p>{o.blurb}</p>
        <ul className="outfit-needs">
          {facts.map((f) => (
            <li key={f.kind}><strong>{f.label}</strong><span>{f.measures.length - 1} body measurements + length</span></li>
          ))}
        </ul>
        <div className="outfit-card-actions">
          <Link to={calcLink(o)} className="btn btn-primary btn-sm">Calculate Now <Icon name="arrowRight" size={16} /></Link>
          {!detail && <Link to={"/outfits/" + o.slug} className="btn btn-ghost btn-sm">Details</Link>}
        </div>
      </div>
    </article>
  );
}
