import { useMemo, useRef, useState } from "react";
import { PageHeader, Section, outfitFacts } from "../components/ui.jsx";
import Media from "../components/Media.jsx";
import Icon from "../components/Icon.jsx";
import { usePageTitle } from "../router.jsx";
import { useAuth } from "../lib/auth.js";
import { useMedia, putMedia, saveCover, deleteMedia } from "../lib/media.js";
import { useToast } from "../hooks/useToast.jsx";
import { OUTFITS, CATEGORIES } from "../data/outfits.js";
import { E } from "../lib/calc.js";
import { getOutfits, saveOutfit, removeCustomOutfit } from "../lib/outfitsStore.js";

const emptyForm = {
  name: "", category: CATEGORIES[0], upper: "kurta", lower: "pajama",
  tone: 0, pattern: 0, blurb: "", story: "",
};

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function Admin() {
  usePageTitle("Admin");
  const user = useAuth(), toast = useToast();
  const [refresh, setRefresh] = useState(0);
  const outfits = useMemo(() => getOutfits(), [refresh]);
  const [selectedSlug, setSelectedSlug] = useState(outfits[0]?.slug || "");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [slug, setSlug] = useState(outfits[0]?.slug || "");
  const list = useMedia(slug);
  const lastAt = useRef(0);
  const nextAt = () => (lastAt.current = Math.max(Date.now(), lastAt.current + 1));

  if (user?.role !== "admin") return <Section title="Admins only">Log in with the admin account to manage outfits, measurements and photos.</Section>;

  const selected = outfits.find((o) => o.slug === selectedSlug);
  const preview = form.upper || form.lower
    ? outfitFacts({ ...form, slug: selectedSlug || "preview" })
    : [];

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function selectOutfit(nextSlug) {
    setSelectedSlug(nextSlug);
    setSlug(nextSlug);
    setEditing(false);
  }

  function startNew() {
    setSelectedSlug("");
    setSlug("");
    setForm(emptyForm);
    setEditing(true);
  }

  function startEdit(outfit) {
    setSelectedSlug(outfit.slug);
    setSlug(outfit.slug);
    setForm({
      name: outfit.name || "",
      category: outfit.category || CATEGORIES[0],
      upper: outfit.upper || "",
      lower: outfit.lower || "",
      tone: outfit.tone ?? 0,
      pattern: outfit.pattern ?? 0,
      blurb: outfit.blurb || "",
      story: outfit.story || "",
    });
    setEditing(true);
  }

  function save() {
    const name = form.name.trim();
    const upper = form.upper || null;
    const lower = form.lower || null;
    if (!name) return toast("Enter an outfit name.");
    if (!upper && !lower) return toast("Choose an upper or bottom garment.");
    if (!form.blurb.trim()) return toast("Add a short description.");
    const nextSlug = selectedSlug || slugify(name);
    if (!nextSlug) return toast("Enter a valid outfit name.");
    const collision = outfits.find((o) => o.slug === nextSlug && o.slug !== selectedSlug);
    if (collision) return toast("An outfit with this name already exists.");
    try {
      saveOutfit({
        slug: nextSlug, name, category: form.category, upper, lower,
        tone: Number(form.tone), pattern: Number(form.pattern),
        blurb: form.blurb.trim(), story: form.story.trim() || form.blurb.trim(),
      });
      setSelectedSlug(nextSlug);
      setSlug(nextSlug);
      setEditing(false);
      setRefresh((n) => n + 1);
      toast("Outfit saved. Its measurement requirements are generated from the selected garment types.");
    } catch {
      toast("Could not save outfit. Check browser storage.");
    }
  }

  function remove() {
    if (!selected || OUTFITS.some((o) => o.slug === selected.slug)) {
      return toast("Built-in outfits cannot be deleted. You can edit them instead.");
    }
    if (!window.confirm(`Delete ${selected.name}? Its uploaded images will remain in media storage.`)) return;
    try {
      removeCustomOutfit(selected.slug);
      const next = getOutfits();
      setSelectedSlug(next[0]?.slug || "");
      setSlug(next[0]?.slug || "");
      setRefresh((n) => n + 1);
      setEditing(false);
      toast("Custom outfit deleted.");
    } catch (e) {
      toast(e.message || "Could not delete outfit.");
    }
  }

  async function uploadCover(file) {
    if (!file.type.startsWith("image/")) return toast("Choose an image file.");
    if (file.size > 15 * 1024 * 1024) return toast("Image must be under 15 MB.");
    if (!slug) return toast("Save the outfit before uploading its image.");
    try {
      await saveCover(slug, file);
      toast("Cover image saved for " + (outfits.find((o) => o.slug === slug)?.name || "this outfit") + ".");
    } catch (e) {
      toast(e.message || "Could not save image. Browser storage may be full.");
    }
  }

  async function saveMedia(file, old) {
    if (!/^(image|video)\//.test(file.type)) return toast("Choose an image or a video.");
    if (file.size > 50e6) return toast("Files must be under 50 MB.");
    if (!slug) return toast("Save the outfit before uploading its images.");
    const { url, ...keep } = old || { id: crypto.randomUUID(), slug, at: nextAt(), cover: false };
    try {
      await putMedia({ ...keep, name: old?.name || file.name, type: file.type, blob: file });
      toast("Saved.");
    } catch (e) {
      toast(e.message || "Could not save. Storage may be full.");
    }
  }
  const pick = (onFile, accept = "image/*,video/*") => (
    <input type="file" accept={accept} hidden onChange={async (e) => {
      const files = [...(e.target.files || [])];
      e.target.value = "";
      for (const f of files) await onFile(f);
    }} />
  );

  return (
    <>
      <PageHeader title="Admin dashboard">Manage outfit listings, images and measurement requirements.</PageHeader>

      <Section title="Outfit management" intro="View and edit the existing outfits, or add a new outfit. Measurement requirements are calculated from the selected garment types.">
        <div className="row-actions" style={{ marginBottom: 20 }}>
          <button type="button" className="btn btn-primary" onClick={startNew}><Icon name="plus" size={16} /> Add new outfit</button>
          <select aria-label="Select outfit to edit" value={selectedSlug} onChange={(e) => selectOutfit(e.target.value)}>
            {outfits.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
          </select>
          {selected && <button type="button" className="btn btn-secondary" onClick={() => startEdit(selected)}>Edit selected</button>}
          {selected && !OUTFITS.some((o) => o.slug === selected.slug) && <button type="button" className="btn btn-ghost" onClick={remove}>Delete custom outfit</button>}
        </div>

        {editing && (
          <div className="card" style={{ padding: 22, marginBottom: 24 }}>
            <h3>{selectedSlug ? "Edit outfit" : "Create outfit"}</h3>
            <div className="form-grid">
              <label>Outfit name<input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Pathani Suit" /></label>
              <label>Category<select value={form.category} onChange={(e) => update("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label>Upper garment<select value={form.upper} onChange={(e) => update("upper", e.target.value)}><option value="">None</option>{E.GARMENTS.upper.order.map((key) => <option key={key} value={key}>{E.GARMENTS.upper.styles[key].label}</option>)}</select></label>
              <label>Bottom garment<select value={form.lower} onChange={(e) => update("lower", e.target.value)}><option value="">None</option>{E.GARMENTS.lower.order.map((key) => <option key={key} value={key}>{E.GARMENTS.lower.styles[key].label}</option>)}</select></label>
              <label>Illustration tone<select value={form.tone} onChange={(e) => update("tone", e.target.value)}>{[0,1,2,3].map((n) => <option key={n} value={n}>Tone {n + 1}</option>)}</select></label>
              <label>Illustration pattern<select value={form.pattern} onChange={(e) => update("pattern", e.target.value)}>{[0,1,2,3].map((n) => <option key={n} value={n}>Pattern {n + 1}</option>)}</select></label>
              <label className="full">Short description<textarea rows="3" value={form.blurb} onChange={(e) => update("blurb", e.target.value)} placeholder="Describe this outfit..." /></label>
              <label className="full">Additional details<textarea rows="3" value={form.story} onChange={(e) => update("story", e.target.value)} placeholder="Add tailoring notes or details..." /></label>
            </div>

            <div style={{ marginTop: 18 }}>
              <h4>Measurement requirements</h4>
              {preview.length ? preview.map((item) => (
                <div key={item.kind} style={{ marginBottom: 12 }}>
                  <strong>{item.label}</strong>
                  <p>{item.measures.join(", ")}</p>
                  <small>Fabric: {item.fabric} · Widths: {item.widths.join(", ")} in · Accepted length: {item.range.join("–")} in</small>
                  {item.options.map((op) => <p key={op.label}><small>{op.label}: {op.choices.join(" / ")}</small></p>)}
                </div>
              )) : <p>Select a supported upper or bottom garment to see its required measurements.</p>}
              <p><small>Note: New outfits reuse the calculator's existing garment types and calculation rules. Adding a completely new garment measurement model requires changes to the calculation engine.</small></p>
            </div>
            <div className="row-actions" style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-primary" onClick={save}>Save outfit</button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </div>
        )}

        {selected && !editing && (
          <div className="card" style={{ padding: 20 }}>
            <h3>{selected.name}</h3>
            <p>{selected.blurb}</p>
            <div className="row-actions">
              <button type="button" className="btn btn-secondary" onClick={() => { setSlug(selected.slug); document.getElementById("outfit-media-manager")?.scrollIntoView({ behavior: "smooth" }); }}>Manage images</button>
            </div>
            {outfitFacts(selected).map((item) => <p key={item.kind}><strong>{item.label}:</strong> {item.measures.join(", ")}</p>)}
          </div>
        )}
      </Section>

      <Section id="outfit-media-manager" title="Outfit images and videos">
        <div className="row-actions">
          <select aria-label="Choose outfit media" value={slug} onChange={(e) => selectOutfit(e.target.value)}>{outfits.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
          <label className="btn btn-primary">Add files{pick((f) => saveMedia(f))}</label>
          <label className="btn btn-secondary">Add cover image{pick(uploadCover, "image/*")}</label>
        </div>
        <p><small>The first uploaded image is used as the outfit card image. Cover images replace the previous cover for the selected outfit. Files are saved in this browser on this device.</small></p>
        <div className="media-grid">{list.map((m) => (
          <figure key={m.id}>
            <Media m={m} controls />
            <input aria-label="Caption" defaultValue={m.name} onBlur={async (e) => {
              const { url, ...rest } = m;
              const name = e.target.value.trim();
              if (!name || name === m.name) return;
              try { await putMedia({ ...rest, name }); }
              catch (err) { toast(err.message || "Could not rename file."); }
            }} />
            <div className="row-actions">
              <label className="btn btn-secondary btn-sm">Replace{pick((f) => saveMedia(f, m))}</label>
              <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
                try { await deleteMedia(m.id); toast("Deleted."); }
                catch (err) { toast(err.message || "Could not delete file."); }
              }}>Delete</button>
            </div>
          </figure>
        ))}</div>
        {!slug ? <p>Save a new outfit before uploading its images.</p>
          : !list.length && <p>No files uploaded for this outfit yet. It will use its illustrated preview.</p>}
      </Section>
    </>
  );
}
