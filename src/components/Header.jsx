import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import BrandLogo from "./BrandLogo";
import { api } from "../services/api";

const SEARCH_HINTS = ["Rice", "Fruits", "Milk", "Snacks", "Cold Drinks", "Dal", "Vegetables"];
const QUICK_ACCESS_ITEMS = [
  { ctaLink: "/search", title: "All", icon: "🛍" },
  { ctaLink: "/quick/fresh", title: "Fresh", icon: "🍉" },
  { ctaLink: "/quick/milk-bread", title: "Milk&Bread", icon: "🥛" },
  { ctaLink: "/quick/groceries", title: "Groceries", icon: "🧺" },
  { ctaLink: "/quick/sips-bites", title: "Sips&Bites", icon: "🥤" },
  { ctaLink: "/quick/snacks", title: "Snacks", icon: "🍿" }
];

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="m16.5 16.5 4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const UserIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="8" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M5 19c1.5-3 4-4.5 7-4.5s5.5 1.5 7 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const CartIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 5h2.2l1.6 9.2a2 2 0 0 0 2 1.7H18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7 7h12l-1.6 6H8.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function Header({ location, serviceable, locationLabel, onOpenLocationModal }) {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const route = useLocation();
  const [searchHintIndex, setSearchHintIndex] = useState(0);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [quickAccessItems, setQuickAccessItems] = useState(QUICK_ACCESS_ITEMS);
  const [searchDocked, setSearchDocked] = useState(false);
  const accountMenuRef = useRef(null);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSearchHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
    }, 1800);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      const isMobile = window.innerWidth <= 980;

      if (!isMobile) {
        setSearchDocked(false);
        lastScrollYRef.current = y;
        return;
      }

      // Mobile: once user scrolls down from top, keep search + quick access sticky.
      // Return to normal header only near top.
      if (y > 70) setSearchDocked(true);
      else setSearchDocked(false);

      lastScrollYRef.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("search-docked", searchDocked);
    return () => document.body.classList.remove("search-docked");
  }, [searchDocked]);

  useEffect(() => {
    api("/quick-access")
      .then((items) => {
        if (!Array.isArray(items) || !items.length) {
          setQuickAccessItems(QUICK_ACCESS_ITEMS);
          return;
        }
        setQuickAccessItems(items);
      })
      .catch(() => setQuickAccessItems(QUICK_ACCESS_ITEMS));
  }, []);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!accountMenuRef.current) return;
      if (!accountMenuRef.current.contains(event.target)) setAccountMenuOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const searchPlaceholder = useMemo(
    () => `Search for "${SEARCH_HINTS[searchHintIndex]}"`,
    [searchHintIndex]
  );

  const locationTitle = locationLabel || (location ? `Pincode ${location}` : "Set your location");

  return (
    <header className={`instaHeader ${user ? "loggedIn" : "loggedOut"} ${searchDocked ? "searchDocked" : ""}`}>
      {!user ? (
        <div className="logoArea">
          <Link to="/" className="instaLogo" aria-label="GrowCityClub Home">
            <BrandLogo />
          </Link>
        </div>
      ) : null}

      <button type="button" className="locationSummary" onClick={onOpenLocationModal}>
        <p>7 Mins Delivery</p>
        <h4>{locationTitle}</h4>
        <small className={serviceable ? "ok" : "warn"}>{serviceable ? "Serviceable" : "Tap to set location"}</small>
      </button>

      <div className="searchArea">
        <div className="searchInputWrap">
          <input
            readOnly
            placeholder={searchPlaceholder}
            aria-label="Search products"
            onFocus={() => navigate("/search")}
            onClick={() => navigate("/search")}
          />
          <SearchIcon />
        </div>
      </div>

      <div className="accountArea">
        {user ? (
          <div className="accountMenuWrap" ref={accountMenuRef}>
            <button
              type="button"
              className="headerAction iconOnlyAction"
              aria-label="My Account"
              onClick={() => setAccountMenuOpen((prev) => !prev)}
            >
              <UserIcon />
            </button>

            {accountMenuOpen && (
              <div className="accountDropdown">
                <Link to="/account?tab=orders" onClick={() => setAccountMenuOpen(false)}>Orders</Link>
                <Link to="/account?tab=addresses" onClick={() => setAccountMenuOpen(false)}>Address</Link>
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    logout();
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/login" className="headerAction">
            <UserIcon />
            <span>Login</span>
          </Link>
        )}

        <Link to="/cart" className="headerAction cartBtn cartWithBadge">
          <CartIcon />
          <span>My Cart</span>
          {totalItems > 0 ? <span className="cartCountBadge">{totalItems}</span> : null}
        </Link>
      </div>

      <nav className="quickAccessBar" aria-label="Quick access categories">
        {quickAccessItems.map((item, index) => {
          const to = item.ctaLink || "/";
          const label = item.title || item.label || "Quick";
          const icon = item.icon || "🛍";
          const isActive = index === 0
            ? route.pathname === "/" || route.pathname === "/search"
            : route.pathname === to || route.pathname.startsWith(`${to}/`);
          return (
            <Link key={`${to}_${index}`} to={to} className={`quickAccessItem ${isActive ? "active" : ""}`}>
              <span className="quickAccessIcon" aria-hidden="true">{icon}</span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
