import { useCallback, useMemo } from "react";
import { api } from "../services/api";
import { useLocationStore } from "../context/LocationStoreContext";

export function useStoreProducts() {
  const { currentStore, locationPincode, locationMeta, serviceable } = useLocationStore();

  const locationQuery = useMemo(() => {
    const query = new URLSearchParams();
    if (currentStore?._id) query.set("storeId", currentStore._id);
    if (locationPincode) query.set("pincode", locationPincode);
    if (locationMeta?.latitude !== undefined && locationMeta?.latitude !== null) {
      query.set("latitude", String(locationMeta.latitude));
    }
    if (locationMeta?.longitude !== undefined && locationMeta?.longitude !== null) {
      query.set("longitude", String(locationMeta.longitude));
    }
    if (locationMeta?.city) query.set("city", locationMeta.city);
    if (locationMeta?.state) query.set("state", locationMeta.state);
    return query;
  }, [currentStore?._id, locationPincode, locationMeta]);

  const fetchByLocation = useCallback(async ({ category = "", q = "", includeUnavailable = false } = {}) => {
    if (!locationPincode || !serviceable) {
      return {
        store: null,
        products: [],
        total: 0
      };
    }

    const query = new URLSearchParams(locationQuery);
    if (category) query.set("category", category);
    if (q) query.set("q", q);
    if (includeUnavailable) query.set("includeUnavailable", "true");
    const data = await api(`/products/by-location?${query.toString()}`);
    return data;
  }, [locationPincode, locationQuery, serviceable]);

  return { fetchByLocation };
}
