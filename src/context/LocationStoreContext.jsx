import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const LOCATION_PROMPT_KEY = "gcc_location_prompt_seen";
const LOCATION_PIN_KEY = "gcc_user_pincode";
const LOCATION_LABEL_KEY = "gcc_user_location_label";
const LOCATION_META_KEY = "gcc_user_location_meta";
const STORE_KEY = "gcc_selected_store";

const LocationStoreContext = createContext(null);

const normalizePincode = (value = "") => String(value || "").replace(/\D/g, "").slice(0, 6);

const readJson = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const saveJson = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export function LocationStoreProvider({ children }) {
  const [locationPromptSeen, setLocationPromptSeen] = useState(() => localStorage.getItem(LOCATION_PROMPT_KEY) === "1");
  const [locationPincode, setLocationPincode] = useState(() => normalizePincode(localStorage.getItem(LOCATION_PIN_KEY) || ""));
  const [locationLabel, setLocationLabel] = useState(() => localStorage.getItem(LOCATION_LABEL_KEY) || "");
  const [locationMeta, setLocationMeta] = useState(() => readJson(LOCATION_META_KEY, {}));
  const [serviceable, setServiceable] = useState(false);
  const [currentStore, setCurrentStore] = useState(() => readJson(STORE_KEY, null));
  const [resolvingStore, setResolvingStore] = useState(false);

  const persistLocation = ({ pincode, label, meta = {} }) => {
    const cleanPin = normalizePincode(pincode);
    localStorage.setItem(LOCATION_PIN_KEY, cleanPin);
    localStorage.setItem(LOCATION_LABEL_KEY, label || "");
    saveJson(LOCATION_META_KEY, meta || {});
    localStorage.setItem(LOCATION_PROMPT_KEY, "1");
    setLocationPromptSeen(true);
  };

  const persistStore = (store) => {
    if (!store) {
      localStorage.removeItem(STORE_KEY);
      return;
    }
    saveJson(STORE_KEY, store);
  };

  const resolveNearbyStore = async ({ pincode = "", latitude, longitude, city = "", state = "" } = {}) => {
    const query = new URLSearchParams();
    const cleanPin = normalizePincode(pincode);
    if (cleanPin) query.set("pincode", cleanPin);
    if (latitude !== undefined) query.set("latitude", String(latitude));
    if (longitude !== undefined) query.set("longitude", String(longitude));
    if (city) query.set("city", city);
    if (state) query.set("state", state);

    const response = await api(`/stores/nearby?${query.toString()}`);
    return response.store || null;
  };

  const setLocationAndResolveStore = async (
    { pincode = "", label = "", latitude, longitude, city = "", state = "" } = {},
    { silent = false } = {}
  ) => {
    const cleanPin = normalizePincode(pincode);
    if (!cleanPin) {
      setServiceable(false);
      setCurrentStore(null);
      persistStore(null);
      return { serviceable: false, store: null };
    }

    setResolvingStore(true);
    setLocationPincode(cleanPin);
    setLocationLabel(label || `Pincode ${cleanPin}`);
    const meta = { latitude, longitude, city, state };
    setLocationMeta(meta);
    persistLocation({ pincode: cleanPin, label: label || `Pincode ${cleanPin}`, meta });

    try {
      const [serviceability, nearby] = await Promise.all([
        api(`/locations/check/${cleanPin}`),
        resolveNearbyStore({ pincode: cleanPin, latitude, longitude, city, state }).catch(() => null)
      ]);
      const isServiceable = Boolean(serviceability?.serviceable);

      setServiceable(isServiceable);
      setCurrentStore(nearby);
      persistStore(nearby);
      return { serviceable: isServiceable, store: nearby, silent };
    } finally {
      setResolvingStore(false);
    }
  };

  const refreshStore = async () => {
    if (!locationPincode) return null;
    setResolvingStore(true);
    try {
      const store = await resolveNearbyStore({ pincode: locationPincode, ...locationMeta });
      setCurrentStore(store);
      persistStore(store);
      return store;
    } catch {
      setCurrentStore(null);
      persistStore(null);
      return null;
    } finally {
      setResolvingStore(false);
    }
  };

  const resetLocation = () => {
    setLocationPincode("");
    setLocationLabel("");
    setLocationMeta({});
    setServiceable(false);
    setCurrentStore(null);
    localStorage.removeItem(LOCATION_PIN_KEY);
    localStorage.removeItem(LOCATION_LABEL_KEY);
    localStorage.removeItem(LOCATION_META_KEY);
    localStorage.removeItem(STORE_KEY);
  };

  useEffect(() => {
    if (!locationPincode) return;
    api(`/locations/check/${locationPincode}`)
      .then((result) => setServiceable(Boolean(result.serviceable)))
      .catch(() => setServiceable(false));
  }, [locationPincode]);

  useEffect(() => {
    if (!locationPincode || currentStore?._id) return;
    resolveNearbyStore({ pincode: locationPincode, ...locationMeta })
      .then((store) => {
        setCurrentStore(store || null);
        persistStore(store || null);
      })
      .catch(() => {
        setCurrentStore(null);
        persistStore(null);
      });
  }, [locationPincode, locationMeta, currentStore?._id]);

  const value = useMemo(
    () => ({
      locationPincode,
      locationLabel,
      locationMeta,
      serviceable,
      currentStore,
      resolvingStore,
      setLocationAndResolveStore,
      refreshStore,
      resetLocation,
      locationPromptSeen,
      markLocationPromptSeen: () => {
        localStorage.setItem(LOCATION_PROMPT_KEY, "1");
        setLocationPromptSeen(true);
      }
    }),
    [locationPincode, locationLabel, locationMeta, serviceable, currentStore, resolvingStore, locationPromptSeen]
  );

  return <LocationStoreContext.Provider value={value}>{children}</LocationStoreContext.Provider>;
}

export const useLocationStore = () => useContext(LocationStoreContext);
