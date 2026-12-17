import { Link } from "react-router-dom";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <h3>
            ReWear<span>.</span>
          </h3>
          <p>Buy, sell and reuse pre-loved products.</p>
        </div>

        <div className="site-footer-links">
          <Link to="/terms">Terms &amp; Conditions</Link>
          <Link to="/privacy">Privacy Policy</Link>
          <a href="mailto:support@rewear.example">Contact</a>
        </div>
      </div>

      <p className="site-footer-copy">
        © {new Date().getFullYear()} ReWear. All rights reserved.
      </p>
    </footer>
  );
}

export default SiteFooter;
