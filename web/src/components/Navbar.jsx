
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "../router.jsx";
import { useAuth } from "../lib/auth.js";
import Icon from "./Icon.jsx";
import Logo from "./Logo.jsx";
import OutfitArt from "./OutfitArt.jsx";
import { useOutfits } from "../lib/outfitsStore.js";

export const ABOUT_LINKS = [
  {
    to: "/about",
    label: "About us",
    text: "Who we are and why we built it",
    icon: "user",
    tone: 0,
  },
  {
    to: "/how-it-works",
    label: "How it works",
    text: "Four steps to a fabric estimate",
    icon: "list",
    tone: 1,
  },
  {
    to: "/methodology",
    label: "Accuracy & methodology",
    text: "Understand our calculations",
    icon: "shield",
    tone: 2,
  },
  {
    to: "/faq",
    label: "Frequently asked questions",
    text: "Quick answers and guidance",
    icon: "info",
    tone: 3,
  },
  {
    to: "/customer-care",
    label: "Customer care",
    text: "We're here to help",
    icon: "heart",
    tone: 1,
  },
  {
    to: "/contact",
    label: "Contact us",
    text: "Get in touch with our team",
    icon: "mail",
    tone: 0,
  },
];

function useMega() {
  const [open, setOpen] = useState(null);
  const timer = useRef(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
  };

  const hover = (id) => ({
    onMouseEnter: () => {
      clear();
      setOpen(id);
    },
    onMouseLeave: () => {
      clear();
      timer.current = setTimeout(() => setOpen(null), 180);
    },
  });

  useEffect(() => {
    return () => clear();
  }, []);

  return { open, setOpen, hover };
}

export default function Navbar() {
  const { path } = useLocation();
  const user = useAuth();
  const OUTFITS = useOutfits();

  const [drawer, setDrawer] = useState(false);
  const [sub, setSub] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  const { open, setOpen, hover } = useMega();
  const navRef = useRef(null);

  const outfitsActive = path.startsWith("/outfits");
  const aboutActive = ABOUT_LINKS.some((item) => path === item.to);

  const toggle = (id) => {
    setOpen((current) => (current === id ? null : id));
  };

  // With a mouse, hover already opened the menu, so a click must not close it again.
  const pick = (id) =>
    window.matchMedia("(hover: hover)").matches ? setOpen(id) : toggle(id);

  const toggleSub = (id) => {
    setSub((current) => (current === id ? null : id));
  };

  // Close menus on route change
  useEffect(() => {
    setDrawer(false);
    setSub(null);
    setOpen(null);
  }, [path]);

  // Scroll appearance
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  // Escape key and outside click
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(null);
        setDrawer(false);
      }
    };

    const handleOutside = (event) => {
      if (
        navRef.current &&
        !navRef.current.contains(event.target)
      ) {
        setOpen(null);
      }
    };

    document.addEventListener("keydown", handleEscape);
    document.addEventListener("pointerdown", handleOutside);

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("pointerdown", handleOutside);
    };
  }, [setOpen]);

  // Lock page scrolling when mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  return (
    <>
      <header
        className={`nav no-print ${scrolled ? "scrolled" : ""} ${
          open ? "menu-open" : ""
        }`}
      >
        <div className="nav-inner container" ref={navRef}>
          {/* Mobile menu button */}
          <button
            type="button"
            className="nav-burger"
            aria-label="Open navigation menu"
            aria-expanded={drawer}
            aria-controls="mobile-drawer"
            onClick={() => setDrawer(true)}
          >
            <Icon name="menu" size={23} />
          </button>

          {/* Brand */}
          <Link
            to="/"
            className="brand"
            aria-label="StitchWise AI home"
          >
            <span className="brand-logo">
              <Logo size={34} />
            </span>

            <span className="brand-name">
              StitchWise <em>AI</em>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/" end className="nav-link">
              Home
            </NavLink>

            <NavLink to="/calculator" className="nav-link">
              Calculator
            </NavLink>

            {/* Outfits */}
            <div
              className="nav-drop"
              {...hover("outfits")}
            >
              <button
                type="button"
                className={`nav-link ${
                  outfitsActive || open === "outfits" ? "active" : ""
                }`}
                aria-expanded={open === "outfits"}
                aria-haspopup="true"
                onClick={() => pick("outfits")}
              >
                Outfits
                <Icon
                  name="chevronDown"
                  size={15}
                  className={`chev ${open === "outfits" ? "up" : ""}`}
                />
              </button>
            </div>

            <NavLink to="/measurements" className="nav-link">
              Measurements
            </NavLink>

            {/* About */}
            <div
              className="nav-drop"
              {...hover("about")}
            >
              <button
                type="button"
                className={`nav-link ${
                  aboutActive || open === "about" ? "active" : ""
                }`}
                aria-expanded={open === "about"}
                aria-haspopup="true"
                onClick={() => pick("about")}
              >
                About
                <Icon
                  name="chevronDown"
                  size={15}
                  className={`chev ${open === "about" ? "up" : ""}`}
                />
              </button>
            </div>
          </nav>

          {/* Right actions */}
          <div className="nav-actions">
            <NavLink
              to="/saved"
              className="nav-saved"
              aria-label="Saved calculations"
              title="Saved calculations"
            >
              <Icon name="bookmark" size={19} />
            </NavLink>

            <NavLink to={user ? "/profile" : "/login"} className="nav-saved" aria-label={user ? "Your profile" : "Log in"} title={user ? user.name : "Log in"}>
              <Icon name="user" size={19} />
            </NavLink>

            {user?.role === "admin" && (
              <Link to="/admin" className="btn btn-secondary admin-dashboard-btn">
                <Icon name="shield" size={17} />
                <span>Admin Dashboard</span>
              </Link>
            )}

            <Link to="/calculator" className="btn btn-primary nav-cta">
              <span>Calculate fabric</span>
              <Icon name="arrowRight" size={17} />
            </Link>
          </div>

          {/* ================= OUTFITS MEGA MENU ================= */}
          {open === "outfits" && (
            <div
              className="mega mega-outfits-panel"
              {...hover("outfits")}
            >
              <div className="mega-heading">
                <div>
                  <span className="mega-eyebrow">
                    Explore the collection
                  </span>
                  <h3>Find your perfect outfit</h3>
                  <p>
                    Explore traditional and modern styles with
                    smart fabric estimates.
                  </p>
                </div>

                <Link to="/outfits" className="mega-view-all">
                  Explore all outfits
                  <Icon name="arrowRight" size={16} />
                </Link>
              </div>

              <div className="mega-outfit-grid">
                {OUTFITS.map((outfit) => (
                  <Link
                    key={outfit.slug}
                    to={`/outfits/${outfit.slug}`}
                    className="mega-outfit-card"
                  >
                    <div className="mega-outfit-image">
                      <OutfitArt
                        slug={outfit.slug}
                        upper={outfit.upper}
                        lower={outfit.lower}
                        tone={outfit.tone}
                        pattern={outfit.pattern}
                      />

                      <span className="mega-image-arrow">
                        <Icon name="arrowUpRight" size={17} />
                      </span>
                    </div>

                    <div className="mega-outfit-info">
                      <strong>{outfit.name}</strong>
                      <span>{outfit.category}</span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="mega-bottom">
                <div className="mega-bottom-icon">
                  <Icon name="ruler" size={20} />
                </div>

                <div>
                  <strong>Not sure how much fabric you need?</strong>
                  <span>
                    Use our calculator to estimate fabric for your next outfit.
                  </span>
                </div>

                <Link to="/calculator" className="mega-bottom-link">
                  Try calculator
                  <Icon name="arrowRight" size={16} />
                </Link>
              </div>
            </div>
          )}

          {/* ================= ABOUT MEGA MENU ================= */}
          {open === "about" && (
            <div
              className="mega mega-about-panel"
              {...hover("about")}
            >
              <div className="mega-heading">
                <div>
                  <span className="mega-eyebrow">
                    Get to know us
                  </span>
                  <h3>Everything about StitchWise</h3>
                  <p>
                    Learn how we make fabric estimation simpler.
                  </p>
                </div>
              </div>

              <div className="mega-about-grid">
                {ABOUT_LINKS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="mega-about-card"
                  >
                    <span className={`mega-about-icon tone-${item.tone}`}>
                      <Icon name={item.icon} size={23} />
                    </span>

                    <span className="mega-about-content">
                      <strong>{item.label}</strong>
                      <small>{item.text}</small>
                    </span>

                    <Icon
                      name="arrowUpRight"
                      size={17}
                      className="mega-about-arrow"
                    />
                  </Link>
                ))}
              </div>

              <div className="mega-about-footer">
                <span>
                  <Icon name="heart" size={16} />
                  Made to make tailoring easier.
                </span>

                <Link to="/contact">
                  Talk to our team
                  <Icon name="arrowRight" size={15} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ================= MOBILE DRAWER ================= */}
      {createPortal(
        <>
          <div
            className={`drawer-backdrop ${drawer ? "show" : ""}`}
            onClick={() => setDrawer(false)}
            aria-hidden="true"
          />

          <aside
            id="mobile-drawer"
            className={`drawer ${drawer ? "show" : ""}`}
            aria-label="Mobile navigation"
            inert={drawer ? undefined : ""}
          >
            <div className="drawer-head">
              <Link to="/" className="brand">
                <span className="brand-logo">
                  <Logo size={35} />
                </span>

                <span className="brand-name">
                  StitchWise <em>AI</em>
                </span>
              </Link>

              <button
                type="button"
                className="drawer-close"
                aria-label="Close menu"
                onClick={() => setDrawer(false)}
              >
                <Icon name="close" size={21} />
              </button>
            </div>

            <div className="drawer-welcome">
              <span className="mega-eyebrow">Smart fabric estimation</span>
              <h3>Let's create something beautiful.</h3>
              <p>
                Explore styles, measurements and smarter fabric planning.
              </p>
            </div>

            <nav className="drawer-nav" aria-label="Mobile menu">
              <NavLink to="/" end className="m-link">
                <span>
                  <Icon name="home" size={19} />
                  Home
                </span>
              </NavLink>

              <NavLink to="/calculator" className="m-link">
                <span>
                  <Icon name="calculator" size={19} />
                  Fabric Calculator
                </span>
                <Icon name="arrowUpRight" size={16} />
              </NavLink>

              {/* Mobile outfits */}
              <button
                type="button"
                className={`m-link ${outfitsActive ? "active" : ""}`}
                aria-expanded={sub === "outfits"}
                onClick={() => toggleSub("outfits")}
              >
                <span>
                  <Icon name="shirt" size={19} />
                  Explore Outfits
                </span>

                <Icon
                  name="chevronDown"
                  size={18}
                  className={`chev ${sub === "outfits" ? "up" : ""}`}
                />
              </button>

              {sub === "outfits" && (
                <div className="m-tiles">
                  {OUTFITS.map((outfit) => (
                    <Link
                      key={outfit.slug}
                      to={`/outfits/${outfit.slug}`}
                      className="m-tile"
                    >
                      <span className="m-tile-image">
                        <OutfitArt
                          upper={outfit.upper}
                          lower={outfit.lower}
                          tone={outfit.tone}
                          pattern={outfit.pattern}
                        />
                      </span>

                      <span>{outfit.name}</span>
                    </Link>
                  ))}

                  <Link to="/outfits" className="m-all-link">
                    View all outfits
                    <Icon name="arrowRight" size={16} />
                  </Link>
                </div>
              )}

              <NavLink to="/measurements" className="m-link">
                <span>
                  <Icon name="ruler" size={19} />
                  Measurement Guide
                </span>
                <Icon name="arrowUpRight" size={16} />
              </NavLink>

              {/* Mobile about */}
              <button
                type="button"
                className={`m-link ${aboutActive ? "active" : ""}`}
                aria-expanded={sub === "about"}
                onClick={() => toggleSub("about")}
              >
                <span>
                  <Icon name="info" size={19} />
                  About StitchWise
                </span>

                <Icon
                  name="chevronDown"
                  size={18}
                  className={`chev ${sub === "about" ? "up" : ""}`}
                />
              </button>

              {sub === "about" && (
                <div className="m-sub">
                  {ABOUT_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="m-sublink"
                    >
                      <span className={`m-ico tone-${item.tone}`}>
                        <Icon name={item.icon} size={18} />
                      </span>

                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.text}</small>
                      </span>

                      <Icon
                        name="chevronRight"
                        size={15}
                        className="m-sub-arrow"
                      />
                    </Link>
                  ))}
                </div>
              )}

              <NavLink to={user ? "/profile" : "/login"} className="m-link">
                <span><Icon name="user" size={19} />{user ? "Your profile" : "Log in"}</span>
              </NavLink>

              {user?.role === "admin" && (
                <NavLink to="/admin" className="m-link">
                  <span><Icon name="shield" size={19} />Admin Dashboard</span>
                  <Icon name="arrowUpRight" size={16} />
                </NavLink>
              )}

              <NavLink to="/saved" className="m-link">
                <span>
                  <Icon name="bookmark" size={19} />
                  Saved calculations
                </span>
                <Icon name="arrowUpRight" size={16} />
              </NavLink>
            </nav>

            <div className="drawer-bottom">
              <Link
                to="/calculator"
                className="btn btn-primary btn-block drawer-cta"
              >
                Calculate fabric
                <Icon name="arrowRight" size={18} />
              </Link>

              <p>StitchWise AI · Smarter tailoring starts here.</p>
            </div>
          </aside>
        </>,
        document.body
      )}
    </>
  );
}