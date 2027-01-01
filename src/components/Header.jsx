import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import BrandLogo from "./BrandLogo";
import { api } from "../services/api";

const SEARCH_HINTS = ["Rice", "Fruits", "Milk", "Snacks", "Cold Drinks", "Dal", "Vegetables"];
const QUICK_ACCESS_ITEMS = [
  { ctaLink: "/search", title: "All", icon: "\uD83D\uDED2" },
  { ctaLink: "/quick/fresh", title: "Fresh", icon: "\uD83C\uDF49" },
  { ctaLink: "/quick/milk-bread", title: "Milk&Bread", icon: "\uD83E\uDD5B" },
  { ctaLink: "/quick/groceries", title: "Groceries", icon: "\uD83E\uDDFA" },
  { ctaLink: "/quick/sips-bites", title: "Sips&Bites", icon: "\uD83E\uDD64" },
  { ctaLink: "/quick/snacks", title: "Snacks", icon: "\uD83C\uDF7F" }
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
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchHintIndex, setSearchHintIndex] = useState(0);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [quickAccessItems, setQuickAccessItems] = useState(QUICK_ACCESS_ITEMS);
  const [showStickySearch, setShowStickySearch] = useState(false);
  const stickyVisibleRef = useRef(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSearchHintIndex((prev) => (prev + 1) % SEARCH_HINTS.length);
    }, 1800);

    return () => clearInterval(timer);
  }, []);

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
    const updateStickyVisibility = () => {
      const isMobile = window.matchMedia("(max-width: 980px)").matches;
      const shouldShow = isMobile && (stickyVisibleRef.current
        ? window.scrollY >= 90
        : window.scrollY > 180);
      if (shouldShow !== stickyVisibleRef.current) {
        stickyVisibleRef.current = shouldShow;
        setShowStickySearch(shouldShow);
      }
    };

    window.addEventListener("scroll", updateStickyVisibility, { passive: true });
    window.addEventListener("resize", updateStickyVisibility, { passive: true });
    updateStickyVisibility();
    return () => {
      window.removeEventListener("scroll", updateStickyVisibility);
      window.removeEventListener("resize", updateStickyVisibility);
    };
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
  const searchValue = route.pathname === "/search" ? searchParams.get("q") || "" : "";

  const updateSearch = (value) => {
    if (route.pathname !== "/search") {
      navigate(value.trim() ? `/search?q=${encodeURIComponent(value)}` : "/search");
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    if (value.trim()) nextParams.set("q", value);
    else nextParams.delete("q");
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <>
    <header className={`instaHeader ${user ? "loggedIn" : "loggedOut"}`}>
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
            type="search"
            value={searchValue}
            placeholder={searchPlaceholder}
            aria-label="Search products"
            onFocus={() => { if (route.pathname !== "/search") navigate("/search"); }}
            onChange={(event) => updateSearch(event.target.value)}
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
          const icon = item.icon || "\uD83D\uDED2";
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
    {showStickySearch ? (
      <div className="mobileStickySearchQuick" aria-label="Search and quick access">
        <div className="searchInputWrap">
          <input
            type="search"
            value={searchValue}
            placeholder={searchPlaceholder}
            aria-label="Search products"
            onFocus={() => { if (route.pathname !== "/search") navigate("/search"); }}
            onChange={(event) => updateSearch(event.target.value)}
          />
          <SearchIcon />
        </div>
        <nav className="quickAccessBar" aria-label="Quick access categories">
          {quickAccessItems.map((item, index) => {
            const to = item.ctaLink || "/";
            const label = item.title || item.label || "Quick";
            const icon = item.icon || "\uD83D\uDED2";
            const isActive = index === 0
              ? route.pathname === "/" || route.pathname === "/search"
              : route.pathname === to || route.pathname.startsWith(`${to}/`);
            return (
              <Link key={`sticky_${to}_${index}`} to={to} className={`quickAccessItem ${isActive ? "active" : ""}`}>
                <span className="quickAccessIcon" aria-hidden="true">{icon}</span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    ) : null}
    </>
  );
}
