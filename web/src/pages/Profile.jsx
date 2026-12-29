import { PageHeader, Section } from "../components/ui.jsx";
import OutfitArt from "../components/OutfitArt.jsx";
import { Link, usePageTitle } from "../router.jsx";
import { useAuth, logout } from "../lib/auth.js";
import { useFavourites, useSaved } from "../hooks/useLocalStore.js";
import { useOutfits } from "../lib/outfitsStore.js";

export default function Profile() {
  usePageTitle("Profile");
  const user = useAuth(), { fav, toggle } = useFavourites(), { saved } = useSaved();
  const OUTFITS = useOutfits();
  if (!user) return <Section title="Log in to see your profile"><Link className="btn btn-primary" to="/login">Log in</Link></Section>;
  const recent = [...fav].reverse().map((s) => OUTFITS.find((o) => o.slug === s)).filter(Boolean);
  return (
    <>
      <PageHeader title={user.name}>{user.email}</PageHeader>
      <Section title="Recent wishlist">
        {recent.length ? <div className="outfit-grid">{recent.map((o) => (
          <article key={o.slug} className="mini-card">
            <OutfitArt slug={o.slug} {...o} />
            <h3><Link to={"/outfits/" + o.slug}>{o.name}</Link></h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(o.slug)}>Remove</button>
          </article>))}</div>
          : <p>Your wishlist is empty. <Link to="/outfits">Tap the heart on an outfit</Link> to add it.</p>}
        <div className="row-actions">
          <Link className="btn btn-secondary" to="/saved">Saved calculations ({saved.length})</Link>
          {user.role === "admin" && <Link className="btn btn-secondary" to="/admin">Manage photos and videos</Link>}
          <button type="button" className="btn btn-ghost" onClick={logout}>Log out</button>
        </div>
      </Section>
    </>
  );
}
