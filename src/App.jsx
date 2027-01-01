import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import Header from "./components/Header";
import LocationModal from "./components/LocationModal";
import MobileBottomNav from "./components/MobileBottomNav";
import Footer from "./components/Footer";
import HomeActiveOrderPill from "./components/HomeActiveOrderPill";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import PasswordRecoveryPage from "./pages/PasswordRecoveryPage";
import RegisterPage from "./pages/RegisterPage";
import CartPage from "./pages/CartPage";
import OrdersPage from "./pages/OrdersPage";
import MenuPage from "./pages/MenuPage";
import AccountPage from "./pages/AccountPage";
import FreshCategoryPage from "./pages/FreshCategoryPage";
import GroceryCategoryPage from "./pages/GroceryCategoryPage";
import SnacksCategoryPage from "./pages/SnacksCategoryPage";
import SearchPage from "./pages/SearchPage";
import QuickCollectionPage from "./pages/QuickCollectionPage";
import BuyAgainPage from "./pages/BuyAgainPage";
import OrderConfirmedPage from "./pages/OrderConfirmedPage";
import ActiveOrderPage from "./pages/ActiveOrderPage";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider, useToast } from "./context/ToastContext";
import { LocationStoreProvider, useLocationStore } from "./context/LocationStoreContext";
import { api } from "./services/api";
import { normalizeAddressBook } from "./utils/addressBook";
import "./styles/main.css";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <main className="center"><p>Loading...</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}


function BackToTopButton() {
  const [visible, setVisible] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY < 320) setVisible(false);
      else if (currentY > lastScrollYRef.current + 2) setVisible(true);
      else if (currentY < lastScrollYRef.current - 2) setVisible(false);
      lastScrollYRef.current = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="backToTopButton"
      aria-label="Back to top"
      title="Back to top"
      onClick={() => {
        setVisible(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 14 6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

function AppShell() {
  const { user } = useAuth();
  const {
    locationPincode,
    locationLabel,
    serviceable,
    currentStore,
    setLocationAndResolveStore,
    markLocationPromptSeen,
    locationPromptSeen
  } = useLocationStore();
  const [locating, setLocating] = useState(false);
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationQuery, setLocationQuery] = useState("");
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const { success, error, info } = useToast();

  const resolveLocationFromCoordinates = async (latitude, longitude) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );
    const data = await response.json();

    const autoPin = data?.address?.postcode?.replace(/\D/g, "").slice(0, 6) || "";
    const area = [
      data?.address?.suburb || data?.address?.neighbourhood,
      data?.address?.city || data?.address?.town || data?.address?.village,
      data?.address?.state
    ].filter(Boolean).join(", ");

    if (!autoPin) throw new Error("Could not detect pincode for this location");

    return {
      pincode: autoPin,
      label: area || data?.display_name || `Pincode ${autoPin}`,
      city: data?.address?.city || data?.address?.town || data?.address?.village || "",
      state: data?.address?.state || "",
      latitude: Number(latitude),
      longitude: Number(longitude)
    };
  };

  const applyLocation = async (locationData, options = {}) => {
    const { notify = true } = options;
    const result = await setLocationAndResolveStore(locationData);
    setShowLocationModal(false);
    setLocationQuery("");

    if (!notify) return result;

    if (result.serviceable) {
      if (result.store) success(`Serving from ${result.store.storeName}`);
      else success("Great. This location is serviceable.");
    } else {
      error("Sorry, we are not serving this pincode yet.");
    }
    return result;
  };

  const useCurrentLocation = async () => {
    if (!navigator.geolocation) {
      error("Geolocation is not supported in this browser");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const resolved = await resolveLocationFromCoordinates(latitude, longitude);
          await applyLocation(resolved, { notify: true });
        } catch (err) {
          error(err.message || "Could not detect location. Please search manually.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        error("Location access denied. Please search area manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const searchLocation = async () => {
    if (!locationQuery.trim()) {
      info("Type area or address first");
      return;
    }

    setSearchingLocation(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(locationQuery.trim())}`
      );
      const list = await res.json();
      if (!Array.isArray(list) || !list.length) {
        throw new Error("No location found. Try a nearby landmark.");
      }

      const resolved = await resolveLocationFromCoordinates(list[0].lat, list[0].lon);
      await applyLocation(resolved, { notify: true });
    } catch (err) {
      error(err.message || "Could not find this location");
    } finally {
      setSearchingLocation(false);
    }
  };

  useEffect(() => {
    if (!locationPromptSeen) setShowLocationModal(true);
  }, [locationPromptSeen]);

  useEffect(() => {
    if (!user || !showLocationModal) {
      setSavedAddresses([]);
      return;
    }

    let active = true;
    setLoadingAddresses(true);
    api("/auth/addresses")
      .then((data) => {
        if (!active) return;
        setSavedAddresses(normalizeAddressBook(data.addresses || []));
      })
      .catch(() => {
        if (!active) return;
        setSavedAddresses([]);
      })
      .finally(() => {
        if (!active) return;
        setLoadingAddresses(false);
      });

    return () => {
      active = false;
    };
  }, [user, showLocationModal]);

  const selectSavedAddress = async (address) => {
    if (!address?.pincode || address.pincode.length !== 6) {
      error("Selected address has invalid pincode");
      return;
    }

    const label = `${address.label || "Address"} - ${address.city || `Pincode ${address.pincode}`}`;
    await applyLocation(
      {
        pincode: address.pincode,
        label,
        city: address.city || "",
        state: address.state || ""
      },
      { notify: true }
    );
  };

  const closeLocationModal = () => {
    markLocationPromptSeen();
    setShowLocationModal(false);
  };

  return (
    <BrowserRouter>
      <Header
        location={locationPincode}
        serviceable={serviceable}
        locationLabel={locationLabel}
        onOpenLocationModal={() => setShowLocationModal(true)}
      />

      <LocationModal
        open={showLocationModal}
        isLoggedIn={Boolean(user)}
        savedAddresses={savedAddresses}
        loadingAddresses={loadingAddresses}
        query={locationQuery}
        setQuery={setLocationQuery}
        onClose={closeLocationModal}
        onSearch={searchLocation}
        onUseCurrentLocation={useCurrentLocation}
        onSelectSavedAddress={selectSavedAddress}
        locating={locating}
        searching={searchingLocation}
      />

      {locationPincode && (!serviceable || !currentStore) ? (
        <section className="container">
          <section className="menuPlaceholder">
            <p>We are coming soon in your city.</p>
          </section>
        </section>
      ) : null}

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/quick/:slug" element={<QuickCollectionPage />} />
        <Route path="/categories" element={<MenuPage title="Categories" subtitle="Browse all grocery categories." />} />
        <Route path="/fresh/:slug" element={<FreshCategoryPage />} />
        <Route path="/grocery/:slug" element={<GroceryCategoryPage />} />
        <Route path="/snacks/:slug" element={<SnacksCategoryPage />} />
        <Route path="/buy-again" element={<ProtectedRoute><BuyAgainPage /></ProtectedRoute>} />
        <Route path="/cafe" element={<Navigate to="/cart" replace />} />
        <Route path="/auth" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<PasswordRecoveryPage />} />
        <Route path="/reset-password" element={<PasswordRecoveryPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/cart" element={<ProtectedRoute><CartPage /></ProtectedRoute>} />
        <Route path="/active-order" element={<ProtectedRoute><ActiveOrderPage /></ProtectedRoute>} />
        <Route path="/order-confirmed" element={<ProtectedRoute><OrderConfirmedPage /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
      </Routes>
      <HomeActiveOrderPill />
      <Footer />
      <MobileBottomNav />
      <BackToTopButton />
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <LocationStoreProvider>
          <CartProvider>
            <AppShell />
          </CartProvider>
        </LocationStoreProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
