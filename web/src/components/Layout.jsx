import Sidebar from "./Sidebar.jsx";
import Footer from "./Footer.jsx";

export default function Layout({ children }) {
  return (
    <>
      <a className="skip-link no-print" href="#main">Skip to content</a>
      <Sidebar />
      <div className="shell"><main id="main" tabIndex={-1}>{children}</main>
      <Footer /></div>
    </>
  );
}
