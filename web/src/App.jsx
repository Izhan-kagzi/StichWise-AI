import { Router, Routes } from "./router.jsx";
import { ToastProvider } from "./hooks/useToast.jsx";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Calculator from "./pages/Calculator.jsx";
import OutfitGuide from "./pages/OutfitGuide.jsx";
import OutfitDetail from "./pages/OutfitDetail.jsx";
import MeasurementGuide from "./pages/MeasurementGuide.jsx";
import HowItWorks from "./pages/HowItWorks.jsx";
import Methodology from "./pages/Methodology.jsx";
import FaqPage from "./pages/FaqPage.jsx";
import About from "./pages/About.jsx";
import { TailoringGuide, FabricGuide } from "./pages/Guides.jsx";
import { Contact, Feedback, ReportIssue, CustomerCare } from "./pages/Support.jsx";
import { Privacy, Terms } from "./pages/Legal.jsx";
import Saved from "./pages/Saved.jsx";
import { Login, Register } from "./pages/Auth.jsx";
import Profile from "./pages/Profile.jsx";
import Admin from "./pages/Admin.jsx";
import NotFound from "./pages/NotFound.jsx";

const ROUTES = [
  { path: "/", element: <Home /> },
  { path: "/calculator", element: <Calculator /> },
  { path: "/outfits", element: <OutfitGuide /> },
  { path: "/outfits/:slug", element: <OutfitDetail /> },
  { path: "/measurements", element: <MeasurementGuide /> },
  { path: "/how-it-works", element: <HowItWorks /> },
  { path: "/methodology", element: <Methodology /> },
  { path: "/faq", element: <FaqPage /> },
  { path: "/about", element: <About /> },
  { path: "/guides/tailoring", element: <TailoringGuide /> },
  { path: "/guides/fabric-estimation", element: <FabricGuide /> },
  { path: "/contact", element: <Contact /> },
  { path: "/customer-care", element: <CustomerCare /> },
  { path: "/feedback", element: <Feedback /> },
  { path: "/report-issue", element: <ReportIssue /> },
  { path: "/privacy", element: <Privacy /> },
  { path: "/terms", element: <Terms /> },
  { path: "/saved", element: <Saved /> },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  { path: "/profile", element: <Profile /> },
  { path: "/admin", element: <Admin /> },
  { path: "*", element: <NotFound /> },
];

export default function App() {
  return (
      <ToastProvider>
        <Router>
          <Layout><Routes routes={ROUTES} /></Layout>
        </Router>
      </ToastProvider>
  );
}
