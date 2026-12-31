import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/pages.css";
import "./styles/calculator.css";
import "./styles/print.css";
import "./styles/loading.css";
import "./styles/auth-modern.css";
import "./styles/fresh.css";
import "./styles/atelier.css";

function StartupLoader() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 1050);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="startup-loader" role="status" aria-label="Loading StitchWise AI">
      <div className="startup-loader__content">
        <svg className="startup-loader__mark" viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="14" fill="var(--logo-bg)" />
          <path d="M10 34 33 11l5 5-23 23z" fill="var(--logo-accent)" />
          <path d="m15 29 3 3m2-9 2 2m5-8 3 3m2-8 2 2" stroke="var(--logo-bg)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="startup-loader__name">StitchWise <span>AI</span></div>
        <p className="startup-loader__message">Preparing your workspace…</p>
        <div className="startup-loader__track"><span /></div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
    <StartupLoader />
  </StrictMode>
);
