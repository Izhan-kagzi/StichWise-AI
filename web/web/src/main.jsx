import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/pages.css";
import "./styles/calculator.css";
import "./styles/refresh.css";
import "./styles/premium.css";
import "./styles/print.css";
import "./styles/fresh.css";
import "./styles/atelier.css";

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
