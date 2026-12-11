import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { SearchDialog } from "./SearchDialog";
import { Logo } from "./Logo";
import { usesPublicFeed } from "../lib/publicFeed";
const links = [
  { to: "/", label: "Discover" },
  { to: "/this-week", label: "This Week" },
  { to: "/categories", label: "Categories" },
  { to: "/organizations", label: "Organizations" },
];
export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    menu.current?.close();
  }, [location.pathname]);
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((p) => !p);
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner wrap">
          <Link to="/" className="brand-link" aria-label="CatCruxis home">
            <Logo campusMark />
          </Link>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {links.map((link) => (
              <NavLink to={link.to} end={link.to === "/"} key={link.to}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className="search-trigger"
              aria-label="Search campus events (Command or Control K)"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} />
            </button>
            {!usesPublicFeed && (
              <Link to="/submit" className="submit-nav">
                Submit event <ArrowUpRight size={17} />
              </Link>
            )}
            <button
              className="menu-trigger"
              aria-label="Open navigation"
              aria-controls="mobile-navigation"
              aria-expanded={menuOpen}
              onClick={() => {
                menu.current?.showModal();
                setMenuOpen(true);
              }}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <dialog
        id="mobile-navigation"
        aria-label="Campus navigation"
        className="mobile-menu"
        ref={menu}
        onClose={() => setMenuOpen(false)}
      >
        <div className="dialog-heading">
          <span className="brand-link">
            <Logo campusMark loading="lazy" />
          </span>
          <button
            className="circle-button"
            aria-label="Close navigation"
            onClick={() => menu.current?.close()}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Mobile navigation">
          {links.map((link) => (
            <NavLink
              to={link.to}
              end={link.to === "/"}
              key={link.to}
              onClick={() => menu.current?.close()}
            >
              {link.label}
              <ArrowUpRight />
            </NavLink>
          ))}
          {!usesPublicFeed && (
            <Link to="/submit" onClick={() => menu.current?.close()}>
              Submit event
              <ArrowUpRight />
            </Link>
          )}
        </nav>
      </dialog>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
