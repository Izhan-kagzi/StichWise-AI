import { Link, usePageTitle } from "../router.jsx";
import Icon from "../components/Icon.jsx";
import HeroArt from "../components/HeroArt.jsx";
import OutfitCard from "../components/OutfitCard.jsx";
import { Section, CtaBand } from "../components/ui.jsx";
import { OUTFITS } from "../data/outfits.js";



export default function Home() {
  usePageTitle("");
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Fabric calculator for Indian tailoring</p>
            <h1>Know how much cloth to buy before you reach the shop</h1>
            <p className="lead">Enter your measurements, the outfit and the width of the cloth. StitchWise works out the meters for kurtas, sherwanis, suits, pants and salwaars, with the allowance shown separately.</p>
            <div className="hero-cta">
              <Link to="/calculator" className="btn btn-primary btn-lg">Calculate fabric</Link>
              <Link to="/outfits" className="btn btn-secondary btn-lg">Browse outfits</Link>
            </div>
            <p className="hero-note"><Icon name="shield" size={16} /> A prototype: results are estimates, to be confirmed with your tailor.</p>
          </div>
          <div className="hero-visual"><HeroArt /></div>
        </div>
      </section>

      <Section id="outfits" eyebrow="Supported outfits" title="Choose what you are stitching" intro="Each outfit opens the calculator with the right garments already selected.">
        <div className="outfit-grid">{OUTFITS.map((o) => <OutfitCard key={o.slug} outfit={o} />)}</div>
        <p className="center-link"><Link to="/outfits" className="btn btn-ghost">See the full outfit guide <Icon name="arrowRight" size={16} /></Link></p>
      </Section>

      <CtaBand title="Ready to estimate your cloth?" text="It takes a couple of minutes and you only need a tape measure." />
    </>
  );
}
