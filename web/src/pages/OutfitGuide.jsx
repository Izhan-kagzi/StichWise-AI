import { useState } from "react";
import { PageHeader, Section, CtaBand } from "../components/ui.jsx";
import OutfitCard from "../components/OutfitCard.jsx";
import { CATEGORIES } from "../data/outfits.js";
import { useOutfits } from "../lib/outfitsStore.js";
import { usePageTitle } from "../router.jsx";
import { useFavourites } from "../hooks/useLocalStore.js";

export default function OutfitGuide() {
  usePageTitle("Outfit Guide");
  const [cat, setCat] = useState("All");
  const { fav } = useFavourites();
  const OUTFITS = useOutfits();
  const list = cat === "All" ? OUTFITS : cat === "Favourites" ? OUTFITS.filter((o) => fav.includes(o.slug)) : OUTFITS.filter((o) => o.category === cat);
  const tabs = ["All", ...CATEGORIES, "Favourites"];
  return (
    <>
      <PageHeader eyebrow="Outfit Guide" title="Every outfit the calculator supports">
        Browse the outfits, see which measurements each one needs, and jump straight into the calculator with the garments selected.
      </PageHeader>
      <Section>
        <div className="filter-row" role="group" aria-label="Filter outfits by category">
          {tabs.map((t) => (
            <button key={t} type="button" className={"chip" + (cat === t ? " on" : "")} aria-pressed={cat === t} onClick={() => setCat(t)}>
              {t}{t === "Favourites" ? " (" + fav.length + ")" : ""}
            </button>
          ))}
        </div>
        {list.length ? (
          <div className="outfit-grid">{list.map((o) => <OutfitCard key={o.slug} outfit={o} />)}</div>
        ) : (
          <p className="empty">{cat === "Favourites" ? "No favourites yet. Tap the heart on an outfit to keep it here. Favourites are saved in this browser only." : "No outfits in this category."}</p>
        )}
      </Section>
      <CtaBand title="Not sure where to start?" text="Open the calculator and pick your garments. It asks only for what it needs." />
    </>
  );
}
