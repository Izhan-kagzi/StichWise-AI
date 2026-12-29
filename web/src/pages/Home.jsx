import { Link, usePageTitle } from "../router.jsx";
import Icon from "../components/Icon.jsx";
import OutfitCard from "../components/OutfitCard.jsx";
import { useOutfits } from "../lib/outfitsStore.js";
import { calcLink } from "../data/outfits.js";

export default function Home() {
  usePageTitle("");
  const OUTFITS = useOutfits();
  return (
    <div className="home">
      <section className="home-top">
        <div className="home-intro">
          <h1>Buy the right length of cloth.</h1>
          <p>Enter your measurements and fabric width to get an estimate in meters, with the allowance shown separately.</p>
          <Link to="/calculator" className="btn btn-primary btn-lg">Calculate fabric</Link>
          <small>Prototype estimates. Confirm with your tailor.</small>
        </div>
        <div className="picker">
          <h2>What are you stitching?</h2>
          {OUTFITS.slice(0, 6).map((o) => (
            <Link key={o.slug} to={calcLink(o)} className="picker-row"><span>{o.name}<em>{o.category}</em></span><Icon name="arrowRight" size={18} /></Link>
          ))}
        </div>
      </section>
      <section className="home-outfits">
        <div className="home-head"><h2>Outfit collection</h2><Link to="/outfits">See all outfits</Link></div>
        <div className="outfit-grid">{OUTFITS.map((o) => <OutfitCard key={o.slug} outfit={o} />)}</div>
      </section>
    </div>
  );
}
