import { useState } from "react";
import { PageHeader, Section, Callout } from "../components/ui.jsx";
import Icon from "../components/Icon.jsx";
import OutfitArt from "../components/OutfitArt.jsx";
import { Link, useNavigate, usePageTitle } from "../router.jsx";
import { useSaved, useHistory, useFavourites } from "../hooks/useLocalStore.js";
import { useToast } from "../hooks/useToast.jsx";
import Collections from "../components/Collections.jsx";
import { storeState } from "../lib/calcState.js";
import { reportTitle } from "../lib/report.js";
import { reportToPdfBytes, downloadBytes, pdfFileName } from "../lib/pdf.js";
import { fmtM } from "../lib/calc.js";
import { calcLink } from "../data/outfits.js";
import { useOutfits } from "../lib/outfitsStore.js";

function Entry({ e, onDelete }) {
  const navigate = useNavigate();
  const toast = useToast();
  const rep = e.report;
  const when = new Date(e.savedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const total = rep.totals ? rep.totals.purchase : rep.items.reduce((t, i) => t + i.purchase, 0);
  async function pdf() {
    try { downloadBytes(await reportToPdfBytes(rep), pdfFileName(rep)); } catch (err) { toast("Could not create the PDF."); }
  }
  function open() { storeState(e.state); navigate("/calculator"); }
  return (
    <article className="saved-card">
      <div className="saved-main">
        <h3>{reportTitle(rep)}</h3>
        <p className="muted">{when}{rep.fit ? " · " + rep.fit + " fit" : ""}</p>
        <ul className="saved-items">
          {rep.items.map((i) => <li key={i.kind}><span>{i.title}, {i.fabric} {i.width}&Prime;</span><strong>{fmtM(i.purchase)} m</strong></li>)}
        </ul>
        <p className="saved-total">Recommended purchase <strong>{fmtM(total)} m</strong></p>
      </div>
      <div className="saved-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={open}>Open</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={pdf}><Icon name="download" size={16} /> PDF</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDelete} aria-label={"Delete " + reportTitle(rep)}><Icon name="trash" size={16} /> Delete</button>
      </div>
    </article>
  );
}

function Empty({ text }) { return <p className="empty">{text}</p>; }

export default function Saved() {
  usePageTitle("Saved calculations");
  const [tab, setTab] = useState("saved");
  const saved = useSaved(), hist = useHistory(), favs = useFavourites();
  const OUTFITS = useOutfits();
  const [confirm, setConfirm] = useState("");
  const tabs = [["saved", "Saved", saved.saved.length], ["recent", "Recent", hist.history.length], ["fav", "Favourites", favs.fav.length], ["col", "Collections", ""]];
  const list = tab === "saved" ? saved : hist;
  const items = tab === "saved" ? saved.saved : hist.history;
  const clearable = tab === "col" ? 0 : tab === "fav" ? favs.fav.length : items.length;

  function clearAllNow() {
    if (confirm !== tab) { setConfirm(tab); setTimeout(() => setConfirm(""), 3500); return; }
    if (tab === "fav") favs.clear(); else list.clear();
    setConfirm("");
  }

  return (
    <>
      <PageHeader eyebrow="Saved" title="Your saved calculations">Everything here is stored in this browser only. Nothing is sent anywhere.</PageHeader>
      <Section>
        <div className="filter-row" role="tablist" aria-label="Saved items">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={"chip" + (tab === id ? " on" : "")} onClick={() => setTab(id)}>{label}{n !== "" && ` (${n})`}</button>
          ))}
          {clearable > 0 && (
            <button type="button" className={"btn btn-ghost btn-sm clear-btn" + (confirm === tab ? " danger" : "")} onClick={clearAllNow}>
              <Icon name="trash" size={16} /> {confirm === tab ? "Click again to delete" : "Delete all"}
            </button>
          )}
        </div>

        {tab === "col" && <Collections saved={saved.saved} />}

        {tab !== "fav" && tab !== "col" && (items.length ? (
          <div className="saved-grid">{items.map((e) => <Entry key={e.id} e={e} onDelete={() => list.remove(e.id)} />)}</div>
        ) : (
          <Empty text={tab === "saved" ? "Nothing saved yet. After you calculate, choose Save calculation on the results page." : "No recent calculations yet. The last 10 you calculate appear here."} />
        ))}

        {tab === "fav" && (favs.fav.length ? (
          <div className="outfit-grid">
            {OUTFITS.filter((o) => favs.fav.includes(o.slug)).map((o) => (
              <article key={o.slug} className="mini-card">
                <OutfitArt slug={o.slug} upper={o.upper} lower={o.lower} tone={o.tone} pattern={o.pattern} />
                <h3><Link to={"/outfits/" + o.slug}>{o.name}</Link></h3>
                <p>{o.category}</p>
                <div className="outfit-card-actions">
                  <Link to={calcLink(o)} className="btn btn-primary btn-sm">Calculate Now</Link>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => favs.toggle(o.slug)}>Remove</button>
                </div>
              </article>
            ))}
          </div>
        ) : <Empty text="No favourite outfits yet. Tap the heart on an outfit card to add one." />)}

        <Callout title="About local saving">Saved items live in your browser's local storage on this device. Clearing your browser data, or using another browser or device, will remove or hide them. Do not rely on them as the only copy of anything important; download the PDF instead.</Callout>
      </Section>
    </>
  );
}
