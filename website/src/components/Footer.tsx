import { Link } from "react-router-dom";
import { useEvents } from "../lib/EventContext";
import { Logo } from "./Logo";
import { usesPublicFeed } from "../lib/publicFeed";

export function Footer() {
  const { loading } = useEvents();
  if (loading) return null;

  return (
    <footer className="site-footer">
      <div className="footer-inner wrap">
        <div className="footer-top">
          <div>
            <Link to="/" className="brand-link" aria-label="Back to CatCruxis">
              <Logo loading="lazy" />
            </Link>
            <p>An independent Davidson College event guide.</p>
          </div>
          <nav className="footer-nav" aria-label="Footer navigation">
            <Link className="text-link" to="/organizations">
              Find organizers
            </Link>
            {!usesPublicFeed && (
              <Link className="text-link" to="/submit">
                Submit event
              </Link>
            )}
          </nav>
        </div>
        <div className="footer-bottom">
          {!usesPublicFeed && <span>Prototype · Fictional event listings</span>}
          <span>
            Photos via <a href="https://unsplash.com/license">Unsplash</a>
            {" and "}
            <a href="https://commons.wikimedia.org/wiki/File:Chambers_Building,_Davidson_College_(Davidson,_North_Carolina).jpg">
              Wikimedia Commons
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
