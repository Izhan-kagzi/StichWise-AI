import { Link } from "../router.jsx";
import Logo from "./Logo.jsx";

const COLS = [
  { title: "Quick Links", links: [["Home", "/"], ["Fabric Calculator", "/calculator"], ["Outfit Guide", "/outfits"], ["Measurement Guide", "/measurements"], ["How It Works", "/how-it-works"]] },
  { title: "Resources", links: [["Tailoring Guide", "/guides/tailoring"], ["Fabric Estimation Guide", "/guides/fabric-estimation"], ["Measurement Instructions", "/measurements"], ["Frequently Asked Questions", "/faq"], ["Accuracy and Methodology", "/methodology"]] },
  { title: "Information", links: [["About the Project", "/about"], ["Contact", "/contact"], ["Feedback", "/feedback"], ["Report an Issue", "/report-issue"]] },
];

export default function Footer() {
  return (
    <footer className="footer no-print">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand" aria-label="StitchWise AI home">
            <Logo size={38} /><span className="brand-name">StitchWise <em>AI</em></span>
          </Link>
          <p className="footer-tag">Smart Fabric Estimation for Indian Tailoring.</p>
          <p className="footer-desc">StitchWise AI helps you work out how many meters of cloth a garment needs, from your measurements, the fabric width and the style, so you can buy with more confidence and talk to your tailor with real numbers.</p>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title} className="footer-col">
            <h2>{c.title}</h2>
            <ul>{c.links.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p className="fine">Fabric estimates are approximate and depend on design, cutting layout, fabric width and tailoring practice. Confirm the amount with your tailor before buying.</p>
          <div className="footer-meta">
            <span>&copy; {new Date().getFullYear()} StitchWise AI</span>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Use</Link>
          </div>
          <a className="credit" href="https://izhankagzi.vercel.app" target="_blank" rel="noopener noreferrer">Designed and Developed by Izhan Kagzi</a>
        </div>
      </div>
    </footer>
  );
}
