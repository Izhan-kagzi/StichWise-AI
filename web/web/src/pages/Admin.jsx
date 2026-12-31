import { useState } from "react";
import { PageHeader, Section } from "../components/ui.jsx";
import Media from "../components/Media.jsx";
import { usePageTitle } from "../router.jsx";
import { useAuth } from "../lib/auth.js";
import { useMedia, putMedia, deleteMedia } from "../lib/media.js";
import { useToast } from "../hooks/useToast.jsx";
import { OUTFITS } from "../data/outfits.js";

export default function Admin() {
  usePageTitle("Admin");
  const user = useAuth(), toast = useToast();
  const [slug, setSlug] = useState(OUTFITS[0].slug);
  const list = useMedia(slug);
  if (user?.role !== "admin") return <Section title="Admins only">Log in with the admin account to manage photos and videos.</Section>;

  async function save(file, old) {
    if (!/^(image|video)\//.test(file.type)) return toast("Choose an image or a video.");
    if (file.size > 50e6) return toast("Files must be under 50 MB.");
    if (!slug) return toast("Choose an outfit first.");
    const { url, ...keep } = old || { id: crypto.randomUUID(), slug, at: Date.now() };
    try { await putMedia({ ...keep, name: old?.name || file.name, type: file.type, blob: file }); toast("Saved."); }
    catch (e) { toast(e.message || "Could not save. Storage may be full."); }
  }
  const rename = async ({ url, ...m }, name) => {
    if (!name || name === m.name) return;
    try { await putMedia({ ...m, name }); } catch (e) { toast(e.message || "Could not rename file."); }
  };
  const pick = (onFile) => <input type="file" accept="image/*,video/*" hidden onChange={async (e) => {
    const files = [...e.target.files]; e.target.value = "";
    for (const f of files) await onFile(f);
  }} />;

  return (
    <>
      <PageHeader title="Photos and videos">The first file for each item is its cover.</PageHeader>
      <Section>
        <div className="row-actions">
          <select aria-label="Item" value={slug} onChange={(e) => setSlug(e.target.value)}>{OUTFITS.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
          <label className="btn btn-primary">Add files{pick((f) => save(f))}</label>
        </div>
        <div className="media-grid">{list.map((m) => (
          <figure key={m.id}>
            <Media m={m} controls />
            <input aria-label="Caption" defaultValue={m.name} onBlur={(e) => rename(m, e.target.value.trim())} />
            <div className="row-actions">
              <label className="btn btn-secondary btn-sm">Replace{pick((f) => save(f, m))}</label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => deleteMedia(m.id)}>Delete</button>
            </div>
          </figure>))}
        </div>
        {!list.length && <p>No files yet, so this item shows its illustration.</p>}
      </Section>
    </>
  );
}
