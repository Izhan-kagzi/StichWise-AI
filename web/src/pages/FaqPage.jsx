import { PageHeader, Section, Faq, CtaBand } from "../components/ui.jsx";
import { getFaq } from "../data/faq.js";
import { usePageTitle } from "../router.jsx";

export default function FaqPage() {
  usePageTitle("FAQ");
  return (
    <>
      <PageHeader eyebrow="FAQ" title="Frequently asked questions">Short answers about fabric, measurements, accuracy and saving your results.</PageHeader>
      <Section><Faq items={getFaq()} /></Section>
      <CtaBand title="Still unsure?" text="Try the calculator. It asks you only for what it needs." />
    </>
  );
}
