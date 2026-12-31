import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="siteFooter">
      <div className="siteFooterGrid">
        <section>
          <h3>GrowCityClub</h3>
          <p>Fresh groceries, fruits, dairy and daily essentials delivered at your doorstep.</p>
        </section>

        <section>
          <h4>Quick Links</h4>
          <div className="footerLinks">
            <Link to="/">Home</Link>
            <Link to="/cart">Cart</Link>
            <Link to="/account">My Account</Link>
          </div>
        </section>

        <section>
          <h4>Support</h4>
          <div className="footerLinks">
            <a href="tel:+916202173133">Call: +91 6202173133</a>
            <a href="mailto:support@growcityclub.com">support@growcityclub.com</a>
            <span>Service Time: 6:00 AM - 11:00 PM</span>
          </div>
        </section>
      </div>
      <p className="footerBottom">© {new Date().getFullYear()} GrowCityClub. All rights reserved.</p>
    </footer>
  );
}
