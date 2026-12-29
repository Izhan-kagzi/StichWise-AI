import { PageHeader, Section, CtaBand, outfitFacts, Callout } from "../components/ui.jsx";
import OutfitArt from "../components/OutfitArt.jsx";
import Media from "../components/Media.jsx";
import { useMedia } from "../lib/media.js";
import Icon from "../components/Icon.jsx";
import { Link, usePageTitle, useParams } from "../router.jsx";
import { calcLink } from "../data/outfits.js";
import { useOutfits } from "../lib/outfitsStore.js";
import { REF, fmtM } from "../lib/calc.js";
import NotFound from "./NotFound.jsx";

export default function OutfitDetail() {
  const { slug } = useParams();
  const OUTFITS = useOutfits();
  const o = OUTFITS.find((item) => item.slug === slug);
  usePageTitle(o ? o.name : "Outfit not found");
  if (!o) return <NotFound />;
  const facts = outfitFacts(o);
  const others = OUTFITS.filter((x) => x.slug !== o.slug).slice(0, 3);
  return (
    <>
      <PageHeader eyebrow={o.category} title={o.name}>{o.blurb}</PageHeader>
      <Section>
        <div className="detail-grid">
          <OutfitArt slug={o.slug} upper={o.upper} lower={o.lower} tone={o.tone} pattern={o.pattern} className="detail-art" />
          <div className="detail-main">
            <p className="lead-sm">{o.story}</p>
            {facts.map((f) => {
              const bl = REF.baselines.garments[f.style];
              return (
                <section key={f.kind} className="detail-block">
                  <h2>{f.label}</h2>
                  <dl className="facts">
                    <div><dt>Measurements needed</dt><dd>{f.measures.join(", ")}</dd></div>
                    {f.options.map((op) => <div key={op.label}><dt>{op.label}</dt><dd>{op.choices.join(" / ")}</dd></div>)}
                    <div><dt>Suggested cloth</dt><dd>{f.fabric}, usually {f.dflt} in wide (also {f.widths.filter((w) => w !== f.dflt).join(" and ")} in)</dd></div>
                    <div><dt>Accepted length</dt><dd>{f.range[0]} to {f.range[1]} in</dd></div>
                    <div><dt>Tailor starting value</dt><dd>{bl && bl.meters != null ? "About " + fmtM(bl.meters) + " m at 58 in cloth (unverified)" : "None supplied; the estimate comes from the model and charts"}</dd></div>
                  </dl>
                </section>
              );
            })}
            <Callout tone="warn" title="An estimate, not a cutting plan">The final amount depends on the design and the cutting layout, so confirm it with your tailor.</Callout>
            <div className="detail-actions">
              <Link to={calcLink(o)} className="btn btn-primary btn-lg">Calculate Now <Icon name="arrowRight" size={18} /></Link>
              <Link to="/measurements" className="btn btn-secondary btn-lg">How to measure</Link>
            </div>
          </div>
        </div>
      </Section>
      <Gallery slug={o.slug} />
      <Section tone="soft" title="More outfits">
        <div className="outfit-grid">{others.map((x) => <article key={x.slug} className="mini-card"><OutfitArt slug={x.slug} upper={x.upper} lower={x.lower} tone={x.tone} pattern={x.pattern} /><h3><Link to={"/outfits/" + x.slug}>{x.name}</Link></h3><p>{x.category}</p></article>)}</div>
      </Section>
      <CtaBand title={"Estimate cloth for a " + o.name} text="The calculator opens with this outfit already selected." to={calcLink(o)} label="Calculate Now" />
    </>
  );
}

function Gallery({ slug }) {
  const list = useMedia(slug);
  if (list.length < 2) return null;
  return <Section title="Gallery"><div className="media-grid">{list.map((m) => <Media key={m.id} m={m} controls />)}</div></Section>;
}
