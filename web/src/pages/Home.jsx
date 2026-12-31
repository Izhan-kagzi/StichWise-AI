import { Link, usePageTitle } from "../router.jsx";
import Icon from "../components/Icon.jsx";
import HeroArt from "../components/HeroArt.jsx";
import OutfitCard from "../components/OutfitCard.jsx";
import { useOutfits } from "../lib/outfitsStore.js";

export default function Home() {
  usePageTitle("");
  const OUTFITS = useOutfits();
  return (
    <div className="home">
      <section className="home-top">
        <div className="home-intro">
          <span className="home-kicker"><i aria-hidden="true" />A thoughtful approach to tailoring</span>
          <h1>Make room for a better fit.</h1>
          <p>Know how much fabric to buy before the first cut. Get a considered estimate shaped by your measurements, garment and cloth.</p>
          <div className="home-actions">
            <Link to="/calculator" className="btn btn-primary btn-lg">Start your estimate <Icon name="arrowRight" size={18} /></Link>
            <Link to="/outfits" className="home-text-link">Explore the collection <Icon name="arrowRight" size={16} /></Link>
          </div>
          <div className="home-details" aria-label="How StitchWise works">
            <div><span>01</span><strong>Your measurements</strong></div>
            <div><span>02</span><strong>Your garment</strong></div>
            <div><span>03</span><strong>A clear estimate</strong></div>
          </div>
        </div>
        <div className="home-stage">
          <div className="home-stage-top"><span>THE STITCHWISE ATELIER</span><span>MADE TO MEASURE / 01</span></div>
          <div className="home-stage-art"><HeroArt /></div>
          <div className="home-stage-note"><span className="home-note-mark" aria-hidden="true">01</span><span><strong>Measured with care.</strong><small>Made for your next piece.</small></span><Icon name="arrowRight" size={18} /></div>
        </div>
      </section>
      <section className="home-outfits">
        <div className="home-head"><h2>Outfit collection</h2><Link to="/outfits">See all outfits</Link></div>
        <div className="outfit-grid">{OUTFITS.map((o) => <OutfitCard key={o.slug} outfit={o} />)}</div>
      </section>
    </div>
  );
}
