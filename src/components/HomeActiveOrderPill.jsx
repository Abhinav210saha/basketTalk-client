import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

const ACTIVE_ORDER_STATUSES = new Set(["placed", "preparing", "out_for_delivery", "confirmed", "shipped"]);
const ACTIVE_ORDER_HINT_KEY = "gcc_active_order_hint";
const ACTIVE_ORDER_HINT_TS_KEY = "gcc_active_order_hint_ts";

const normalizeStatus = (status = "") => {
  if (status === "confirmed") return "preparing";
  if (status === "shipped") return "out_for_delivery";
  return status || "placed";
};

const statusLabel = (status = "") =>
  ({
    placed: "Placed",
    preparing: "Preparing",
    out_for_delivery: "Out For Delivery"
  }[normalizeStatus(status)] || "Placed");

export default function HomeActiveOrderPill() {
  const { user } = useAuth();
  const route = useLocation();
  const navigate = useNavigate();
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    if (!user || route.pathname !== "/") {
      setActiveOrder(null);
      return;
    }

    let alive = true;

    const load = async () => {
      try {
        const data = await api("/orders/my");
        if (!alive) return;
        const list = Array.isArray(data) ? data : [];
        const found = list.find((order) => ACTIVE_ORDER_STATUSES.has(String(order?.status || "").toLowerCase())) || null;
        setActiveOrder(found);
        if (found?._id) {
          localStorage.setItem(ACTIVE_ORDER_HINT_KEY, String(found._id));
          localStorage.setItem(ACTIVE_ORDER_HINT_TS_KEY, String(Date.now()));
        } else {
          localStorage.removeItem(ACTIVE_ORDER_HINT_KEY);
          localStorage.removeItem(ACTIVE_ORDER_HINT_TS_KEY);
        }
      } catch {
        if (!alive) return;
        const hintedId = localStorage.getItem(ACTIVE_ORDER_HINT_KEY) || "";
        const hintedTs = Number(localStorage.getItem(ACTIVE_ORDER_HINT_TS_KEY) || 0);
        const hintIsRecent = hintedId && hintedTs && Date.now() - hintedTs <= 8 * 60 * 1000;
        if (!hintIsRecent) setActiveOrder(null);
      }
    };

    load();
    const timer = setInterval(load, 9000);

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [user, route.pathname]);

  const itemCount = useMemo(
    () => (activeOrder?.items || []).reduce((sum, item) => sum + Number(item.qty || 0), 0),
    [activeOrder]
  );

  if (!user || route.pathname !== "/" || !activeOrder?._id) return null;

  return (
    <button
      type="button"
      className="homeActiveOrderPill"
      onClick={() => navigate("/active-order", { state: { orderId: activeOrder._id } })}
    >
      <span className="homeActiveOrderIcon" aria-hidden="true">🛵</span>
      <span className="homeActiveOrderText">
        <strong>{itemCount} item{itemCount === 1 ? "" : "s"} | Rs {Number(activeOrder.total || 0).toFixed(0)}</strong>
        <small>{statusLabel(activeOrder.status)} - Tap to track live</small>
      </span>
      <span className="homeActiveOrderArrow" aria-hidden="true">›</span>
    </button>
  );
}

