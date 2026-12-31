import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { useToast } from "../context/ToastContext";

const ACTIVE_ORDER_STATUSES = new Set(["placed", "out_for_delivery", "confirmed", "shipped", "preparing"]);
const ACTIVE_ORDER_HINT_KEY = "gcc_active_order_hint";
const ACTIVE_ORDER_HINT_TS_KEY = "gcc_active_order_hint_ts";

const normalizeStatus = (status = "") => {
  if (status === "confirmed") return "placed";
  if (status === "preparing") return "placed";
  if (status === "shipped") return "out_for_delivery";
  return status || "placed";
};

const statusLabel = (status = "") =>
  ({
    placed: "Placed",
    out_for_delivery: "Out For Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled"
  }[normalizeStatus(status)] || "Placed");

const isActiveOrder = (order) => ACTIVE_ORDER_STATUSES.has(String(order?.status || "").toLowerCase());
const isTerminalOrder = (order) => ["delivered", "cancelled"].includes(normalizeStatus(order?.status));

const parseCoordinate = (value, type) => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  if (type === "lat" && (num < -90 || num > 90)) return null;
  if (type === "lng" && (num < -180 || num > 180)) return null;
  return num;
};

const toRad = (value) => (Number(value) * Math.PI) / 180;
const haversineKm = (lat1, lon1, lat2, lon2) => {
  const aLat = parseCoordinate(lat1, "lat");
  const aLng = parseCoordinate(lon1, "lng");
  const bLat = parseCoordinate(lat2, "lat");
  const bLng = parseCoordinate(lon2, "lng");
  if (aLat === null || aLng === null || bLat === null || bLng === null) return null;

  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLng - aLng);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

const estimateRemainingMinutes = (order, nowTs = Date.now()) => {
  const status = normalizeStatus(order?.status);
  const distanceKm = haversineKm(
    order?.store?.latitude,
    order?.store?.longitude,
    order?.deliveryLatitude,
    order?.deliveryLongitude
  );
  const fallbackDistance = Number(order?.store?.deliveryRadius || 6) / 2;
  const travelDistance = Number.isFinite(distanceKm) ? Math.max(0.4, distanceKm) : fallbackDistance;
  const prepByStatus = {
    placed: 14,
    out_for_delivery: 0
  };

  const travelMinutes = Math.max(3, Math.ceil((travelDistance / 22) * 60));
  const baseline = Math.max(4, travelMinutes + (prepByStatus[status] || 0));
  const startedAt = new Date(order?.createdAt || Date.now()).getTime();
  const elapsed = Number.isFinite(startedAt) ? Math.max(0, (nowTs - startedAt) / (1000 * 60)) : 0;

  if (status === "out_for_delivery") {
    return Math.max(2, Math.min(45, Math.ceil(travelMinutes * 0.9)));
  }

  return Math.max(2, Math.min(60, Math.ceil(baseline - elapsed)));
};

const buildEmbeddedDirectionsUrl = (order) => {
  const sLat = parseCoordinate(order?.store?.latitude, "lat");
  const sLng = parseCoordinate(order?.store?.longitude, "lng");
  const dLat = parseCoordinate(order?.deliveryLatitude, "lat");
  const dLng = parseCoordinate(order?.deliveryLongitude, "lng");
  if ([sLat, sLng, dLat, dLng].some((v) => v === null)) return "";

  const embedKey = String(import.meta.env.VITE_GOOGLE_MAPS_EMBED_KEY || "").trim();
  if (embedKey) {
    const origin = `${sLat},${sLng}`;
    const destination = `${dLat},${dLng}`;
    return `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(embedKey)}&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=driving`;
  }

  const minLat = Math.min(sLat, dLat);
  const maxLat = Math.max(sLat, dLat);
  const minLng = Math.min(sLng, dLng);
  const maxLng = Math.max(sLng, dLng);
  const padLat = Math.max(0.01, (maxLat - minLat) * 0.25);
  const padLng = Math.max(0.01, (maxLng - minLng) * 0.25);
  const bbox = `${minLng - padLng},${minLat - padLat},${maxLng + padLng},${maxLat + padLat}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${dLat},${dLng}`)}`;
};

const mapProviderLabel = (embedUrl = "") => {
  if (!embedUrl) return "";
  if (embedUrl.includes("google.com/maps/embed")) return "Google Map";
  if (embedUrl.includes("openstreetmap.org")) return "OpenStreetMap";
  return "Map";
};

export default function ActiveOrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { info } = useToast();
  const focusOrderId = String(location.state?.orderId || "");
  const seedOrder = location.state?.order || null;
  const [orders, setOrders] = useState(() => (seedOrder ? [seedOrder] : []));
  const [loading, setLoading] = useState(true);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());
  const [trackingMeta, setTrackingMeta] = useState(null);
  const redirectedRef = useRef(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const data = await api("/orders/my");
        if (!active) return;
        setOrders(Array.isArray(data) ? data : []);
      } finally {
        if (!active) return;
        setLoading(false);
      }
    };

    load();
    const timer = setInterval(load, 12000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const focusedOrder = useMemo(() => {
    if (!focusOrderId) return null;
    return orders.find((order) => String(order._id) === focusOrderId) || null;
  }, [orders, focusOrderId]);

  const activeOrder = useMemo(() => {
    if (!orders.length) return null;

    if (focusOrderId) {
      if (focusedOrder && isActiveOrder(focusedOrder)) return focusedOrder;
      if (!focusedOrder && seedOrder && String(seedOrder._id) === focusOrderId && isActiveOrder(seedOrder)) {
        return seedOrder;
      }
      return null;
    }

    return orders.find((order) => isActiveOrder(order)) || null;
  }, [orders, focusOrderId, focusedOrder, seedOrder]);

  useEffect(() => {
    setItemsOpen(false);
    setTrackingMeta(null);
  }, [activeOrder?._id]);

  useEffect(() => {
    if (loading || redirectedRef.current) return;

    if (focusOrderId) {
      if (focusedOrder && isTerminalOrder(focusedOrder)) {
        redirectedRef.current = true;
        localStorage.removeItem(ACTIVE_ORDER_HINT_KEY);
        localStorage.removeItem(ACTIVE_ORDER_HINT_TS_KEY);
        info(`Order ${statusLabel(focusedOrder.status).toLowerCase()}. You can see full details in Orders.`);
        navigate("/orders", { replace: true });
        return;
      }

      if (activeOrder) return;
      redirectedRef.current = true;
      localStorage.removeItem(ACTIVE_ORDER_HINT_KEY);
      localStorage.removeItem(ACTIVE_ORDER_HINT_TS_KEY);
      info("No active tracking found for this order. Please check Orders.");
      navigate("/orders", { replace: true });
      return;
    }

    if (activeOrder) return;

    redirectedRef.current = true;
    localStorage.removeItem(ACTIVE_ORDER_HINT_KEY);
    localStorage.removeItem(ACTIVE_ORDER_HINT_TS_KEY);
    info("No active order right now. You can track completed orders in Orders.");
    navigate("/orders", { replace: true });
  }, [activeOrder, focusedOrder, focusOrderId, loading, navigate, info]);

  useEffect(() => {
    const timer = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!activeOrder?._id) return;
    let alive = true;

    const loadTracking = async () => {
      try {
        const data = await api(`/orders/${activeOrder._id}/tracking`);
        if (!alive) return;
        setTrackingMeta(data || null);
      } catch {
        if (!alive) return;
        setTrackingMeta((prev) => (prev?.orderId === activeOrder._id ? prev : null));
      }
    };

    loadTracking();
    const timer = setInterval(loadTracking, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [activeOrder?._id]);

  if (loading) {
    return (
      <main className="container">
        <section className="menuPlaceholder"><p>Loading active order...</p></section>
      </main>
    );
  }

  if (!activeOrder) return null;

  const distanceKmLocal = haversineKm(
    activeOrder?.store?.latitude,
    activeOrder?.store?.longitude,
    activeOrder?.deliveryLatitude,
    activeOrder?.deliveryLongitude
  );
  const fallbackEta = estimateRemainingMinutes(activeOrder, nowTs);
  const etaMinutes = Number.isFinite(Number(trackingMeta?.etaMinutes))
    ? Number(trackingMeta.etaMinutes)
    : fallbackEta;
  const effectiveDistanceKm = Number.isFinite(Number(trackingMeta?.distanceKm))
    ? Number(trackingMeta.distanceKm)
    : distanceKmLocal;
  const distanceLabel = Number.isFinite(effectiveDistanceKm)
    ? `${effectiveDistanceKm.toFixed(effectiveDistanceKm < 10 ? 1 : 0)} km`
    : "distance updating";
  const trafficLabel = trackingMeta?.source === "google_routes" ? "Live traffic ETA" : "Estimated ETA";
  const orderItems = Array.isArray(activeOrder.items) ? activeOrder.items : [];
  const itemCount = (activeOrder.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const riderName = activeOrder.assignedRider?.name || "";
  const riderPhone = activeOrder.assignedRider?.phone || "";
  const mapEmbedUrl = buildEmbeddedDirectionsUrl(activeOrder);
  const mapProvider = mapProviderLabel(mapEmbedUrl);
  const hasMapEmbed = Boolean(mapEmbedUrl);

  return (
    <main className="container">
      <section className="activeOrderCard">
        {hasMapEmbed ? (
          <div className="activeOrderMapFrameWrap">
            <iframe
              className="activeOrderMapFrame"
              title="Order route map"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={mapEmbedUrl}
            />
          </div>
        ) : (
          <div className="activeOrderMapMock" aria-hidden="true">
            <div className="mapNode storeNode">S</div>
            <div className="mapNode riderNode">R</div>
            <div className="mapNode homeNode">H</div>
            <svg viewBox="0 0 240 110" className="mapRouteSvg">
              <path d="M20 20 C 76 16, 72 94, 126 80 C 176 68, 178 18, 222 24" />
            </svg>
          </div>
        )}

        <div className="activeOrderTop">
          <div>
            <h2>Your order is on the way</h2>
            <p>Order #{String(activeOrder._id).slice(-6)} | {statusLabel(activeOrder.status)}</p>
          </div>
          <div className="etaBadge">
            <span>Arriving in</span>
            <strong>{etaMinutes} mins</strong>
            <small>{trafficLabel}</small>
          </div>
        </div>

        <div className="activeOrderRouteBox">
          <p>{activeOrder.store?.storeName || "Store"} to your location | {distanceLabel}</p>
          <small>{activeOrder.address}</small>
          <small><strong>Delivery OTP:</strong> {activeOrder.deliveryOtp || "Generating..."}</small>
          {hasMapEmbed && mapProvider ? <small>Map source: {mapProvider}</small> : null}
          {!hasMapEmbed ? <small>Map coordinates not available yet.</small> : null}
        </div>

        {riderName ? (
          <div className="activeOrderRiderRow">
            <div>
              <strong>{riderName}</strong>
              <p>Delivery Partner</p>
            </div>
            {riderPhone ? (
              <a className="riderCallBtn" href={`tel:${riderPhone}`}>Call</a>
            ) : (
              <span className="riderWaitText">Phone unavailable</span>
            )}
          </div>
        ) : (
          <p className="riderWaitText">Rider will be assigned soon by store.</p>
        )}

        <section className={`activeOrderItemsBlock ${itemsOpen ? "open" : ""}`}>
          <button
            type="button"
            className="activeOrderItemsToggle"
            onClick={() => setItemsOpen((prev) => !prev)}
          >
            <span>
              <strong>{itemCount} item{itemCount > 1 ? "s" : ""}</strong>
              <small>Tap to {itemsOpen ? "hide" : "view"} ordered items</small>
            </span>
            <span className={`caretDownIcon ${itemsOpen ? "open" : ""}`} aria-hidden="true" />
          </button>

          {itemsOpen ? (
            <div className="activeOrderItemsList">
              {orderItems.map((item, idx) => {
                const qty = Number(item.qty || 0);
                const price = Number(item.price || 0);
                const lineTotal = qty * price;
                return (
                  <article key={`${activeOrder._id}_${idx}`} className="activeOrderItemRow">
                    {item.image ? <img src={item.image} alt={item.name || "Item"} /> : <div className="orderItemAvatar">{item.name?.[0] || "I"}</div>}
                    <div>
                      <h4>{item.name || "Item"}</h4>
                      <p>Qty {qty} x Rs {price.toFixed(2)}</p>
                    </div>
                    <strong>Rs {lineTotal.toFixed(2)}</strong>
                  </article>
                );
              })}
            </div>
          ) : null}
        </section>

        <div className="activeOrderMeta">
          <p><strong>{itemCount}</strong> item{itemCount > 1 ? "s" : ""} | Total Rs {activeOrder.total}</p>
          <button type="button" onClick={() => navigate("/orders")}>View in Orders</button>
        </div>
      </section>
    </main>
  );
}
