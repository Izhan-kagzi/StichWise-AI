import { useState } from "react";
import { useCollections } from "../hooks/useLocalStore.js";
import { useToast } from "../hooks/useToast.jsx";
import { collectionToPdfBytes, downloadBytes } from "../lib/pdf.js";
import { reportTitle } from "../lib/report.js";

export default function Collections({ saved }) {
  const { collections, set } = useCollections(), toast = useToast();
  const [name, setName] = useState("");
  const create = (e) => { e.preventDefault(); if (name.trim()) { set([{ id: crypto.randomUUID(), name: name.trim(), ids: [] }, ...collections]); setName(""); } };
  const toggle = (c, id) => set(collections.map((x) => x.id !== c.id ? x : { ...x, ids: x.ids.includes(id) ? x.ids.filter((i) => i !== id) : [...x.ids, id] }));
  async function print(c) {
    try {
      const reports = saved.filter((e) => c.ids.includes(e.id)).map((e) => e.report);
      downloadBytes(await collectionToPdfBytes(reports), (c.name.replace(/[^\w-]+/g, "-") || "collection") + ".pdf");
    } catch (e) { toast("Could not create the PDF."); }
  }
  return (
    <>
      <form className="row-actions" onSubmit={create}>
        <input aria-label="Collection name" placeholder="Collection name, e.g. Wedding order" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary">Create collection</button>
      </form>
      {!saved.length && <p>Save a calculation first, then add it to a collection.</p>}
      <div className="saved-grid">{collections.map((c) => {
        const count = saved.filter((e) => c.ids.includes(e.id)).length;
        return (
          <article key={c.id} className="saved-card collection">
            <h3>{c.name} ({count})</h3>
            {saved.map((e) => <label key={e.id}><input type="checkbox" checked={c.ids.includes(e.id)} onChange={() => toggle(c, e.id)} /> {e.name || reportTitle(e.report)}, {new Date(e.savedAt).toLocaleDateString()}</label>)}
            <div className="row-actions">
              <button type="button" className="btn btn-primary btn-sm" disabled={!count} onClick={() => print(c)}>Download PDF</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => set(collections.filter((x) => x.id !== c.id))}>Delete collection</button>
            </div>
          </article>);
      })}</div>
    </>
  );
}
