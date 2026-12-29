import { PageHeader, Section } from "../components/ui.jsx";
import { Link, usePageTitle } from "../router.jsx";
import { KEYS } from "../lib/storage.js";

export function Privacy() {
  usePageTitle("Privacy Policy");
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy policy">What this app does, and does not do, with your information. Last updated October 2026.</PageHeader>
      <Section>
        <div className="prose">
          <h2>No account, no server</h2>
          <p>StitchWise AI is a frontend-only app. It has no sign-in, no database and no server of its own that receives your measurements. Calculations run in your browser.</p>
          <h2>What is stored on your device</h2>
          <p>To work as you would expect, the app keeps a few things in your browser's local storage. They stay on this device and this browser:</p>
          <ul className="ticks">
            <li>The calculator form, so you can come back to it ({KEYS.state}).</li>
            <li>Calculations you save and your recent history ({KEYS.saved}, {KEYS.history}).</li>
            <li>Favourite outfits, your preferred unit and your theme ({KEYS.favourites}, {KEYS.unit}, {KEYS.theme}).</li>
          </ul>
          <p>You can delete saved calculations, recent history and favourites from the <Link to="/saved">Saved page</Link>, or clear this site's data in your browser settings. Local storage is not secure storage, so the app never asks for passwords, payment details or other sensitive information.</p>
          <h2>Third parties</h2>
          <p>The page loads its fonts from Google Fonts, so your browser contacts Google to fetch them. The app adds no analytics or advertising. The website's host may keep standard server logs, which are outside this app's control.</p>
          <h2>Links to other sites</h2>
          <p>The footer links to the developer's website, which has its own policies.</p>
        </div>
      </Section>
    </>
  );
}

export function Terms() {
  usePageTitle("Terms of Use");
  return (
    <>
      <PageHeader eyebrow="Legal" title="Terms of use">Please read these before relying on an estimate. Last updated October 2026.</PageHeader>
      <Section>
        <div className="prose">
          <h2>Estimates only</h2>
          <p>StitchWise AI gives an estimate of the cloth a garment may need. It is not a cutting plan and it is not a guarantee. The amount can vary with garment design, cutting layout, fabric width and tailoring practice.</p>
          <h2>Prototype status</h2>
          <p>The app is a prototype. It was trained on simulated cutting data and provisional tailor charts and has not been verified against real tailoring records. Confirm any estimate with your tailor before you buy cloth.</p>
          <h2>No warranty</h2>
          <p>The app is provided as is, without warranty of any kind. The developer is not responsible for the cost of cloth bought, or for any loss, that results from relying on an estimate.</p>
          <h2>Your data</h2>
          <p>See the <Link to="/privacy">privacy policy</Link>. Saved items live in your browser and can be lost if you clear your browser data.</p>
          <h2>Changes</h2>
          <p>These terms and the app may change from time to time.</p>
        </div>
      </Section>
    </>
  );
}
