import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "../router.jsx";
import { useAuth } from "../lib/auth.js";
import Icon from "./Icon.jsx";
import Logo from "./Logo.jsx";

const MAIN = [["/", "Home", "list"], ["/calculator", "Calculator", "arrowRight"], ["/outfits", "Outfits", "heart"], ["/measurements", "Measurements", "info"], ["/saved", "Saved", "shield"]];
const MORE = [["/how-it-works", "How it works"], ["/methodology", "Methodology"], ["/faq", "FAQ"], ["/about", "About"], ["/contact", "Contact"], ["/customer-care", "Customer care"]];

export default function Sidebar() {
  const { path } = useLocation();
  const user = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className={"rail no-print" + (open ? " open" : "")}>
      <div className="rail-top">
        <Link to="/" className="rail-brand"><Logo /><span>StitchWise</span></Link>
        <button type="button" className="rail-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      </div>
      <nav className="rail-body" aria-label="Main">
        {MAIN.map(([to, label, icon]) => (
          <NavLink key={to} to={to} className="rail-link"><Icon name={icon} size={18} />{label}</NavLink>
        ))}
        <div className="rail-more">
          {MORE.map(([to, label]) => <NavLink key={to} to={to} className="rail-link small">{label}</NavLink>)}
        </div>
        <div className="rail-foot">
          {user?.role === "admin" && <NavLink to="/admin" className="rail-link">Admin dashboard</NavLink>}
          <NavLink to={user ? "/profile" : "/login"} className="rail-account"><Icon name="user" size={18} />{user ? user.name : "Log in"}</NavLink>
        </div>
      </nav>
    </header>
  );
}
