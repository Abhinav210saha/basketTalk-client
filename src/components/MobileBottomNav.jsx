import { NavLink } from "react-router-dom";
import { useCart } from "../context/CartContext";

const IconHome = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 10.5 12 3l9 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M6 10v10h12V10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const IconRepeat = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 7h10l-2.2-2.2M17 17H7l2.2 2.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 7v4M7 17v-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const IconCart = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 5h2.2l1.6 9.2a2 2 0 0 0 2 1.7H18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7 7h12l-1.6 6H8.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.5" cy="19" r="1.2" fill="currentColor" />
    <circle cx="16.5" cy="19" r="1.2" fill="currentColor" />
  </svg>
);

const items = [
  { to: "/", icon: IconHome, label: "Home" },
  { to: "/buy-again", icon: IconRepeat, label: "Buy Again" },
  { to: "/cart", icon: IconCart, label: "Cart" }
];

export default function MobileBottomNav() {
  const { totalItems } = useCart();

  return (
    <aside className="mobileBottomNav" aria-label="Bottom menu">
      {items.map((item) => {
        const Icon = item.icon;
        const isCartItem = item.to === "/cart";
        return (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => `bottomItem ${isActive ? "active" : ""}`}>
            <span className="bottomIcon">
              <Icon />
              {isCartItem && totalItems > 0 ? <span className="bottomCartBadge">{totalItems}</span> : null}
            </span>
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </aside>
  );
}
