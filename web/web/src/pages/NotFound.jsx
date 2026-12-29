import { Link, usePageTitle } from "../router.jsx";
import { PageHeader, Section } from "../components/ui.jsx";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <>
      <PageHeader eyebrow="404" title="That page is not here">The link may be old or mistyped. These pages will get you back on track.</PageHeader>
      <Section>
        <div className="detail-actions">
          <Link to="/" className="btn btn-primary">Go home</Link>
          <Link to="/calculator" className="btn btn-secondary">Open the calculator</Link>
          <Link to="/outfits" className="btn btn-ghost">Browse outfits</Link>
        </div>
      </Section>
    </>
  );
}
