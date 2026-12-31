import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";
import { useLocationStore } from "../context/LocationStoreContext";
import { useToast } from "../context/ToastContext";

const STATUS_STEPS = ["placed", "out_for_delivery", "delivered"];

const normalizeStatus = (status = "") => {
  if (status === "confirmed") return "placed";
  if (status === "preparing") return "placed";
  if (status === "shipped") return "out_for_delivery";
  return status;
};

const statusLabel = (status = "") =>
  ({
    placed: "Placed",
    out_for_delivery: "Out For Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled"
  }[normalizeStatus(status)] || "Placed");

const formatDateTime = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
};

const formatDelivery = (order) => {
  if (order.deliveryType === "scheduled" && order.scheduledFor) {
    const date = new Date(order.scheduledFor);
    return Number.isNaN(date.getTime()) ? order.scheduledFor : date.toLocaleString();
  }
  return "ASAP";
};

const itemKeyFromOrderItem = (item = {}) => String(item.inventory || item.product || "");

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setCartItemsForStore } = useCart();
  const { setLocationAndResolveStore, currentStore } = useLocationStore();
  const { success, info, error } = useToast();
  const [ratingOrder, setRatingOrder] = useState(null);
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [submittingRatings, setSubmittingRatings] = useState(false);

  const query = searchParams.get("q") || "";
  const q = query.trim().toLowerCase();

  useEffect(() => {
    api("/orders/my").then(setOrders).catch(() => setOrders([]));
  }, []);

  const filteredOrders = useMemo(() => {
    if (!q) return orders;
    return orders.filter((order) => {
      const names = Array.isArray(order.items) ? order.items.map((item) => item.name).join(" ") : "";
      const haystack = `${order._id} ${order.address} ${names}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [orders, q]);

  const hydrateRatingsForOrder = (order) => {
    const existing = new Map((order.myRatings || []).map((r) => [String(r.itemKey), r]));
    const next = {};
    (order.items || []).forEach((item) => {
      const itemKey = itemKeyFromOrderItem(item);
      if (!itemKey) return;
      const rated = existing.get(itemKey);
      next[itemKey] = {
        rating: Number(rated?.rating || 0),
        comment: rated?.comment || ""
      };
    });
    return next;
  };

  const openRatingModal = (order) => {
    setRatingOrder(order);
    setRatingDrafts(hydrateRatingsForOrder(order));
  };

  const closeRatingModal = () => {
    setRatingOrder(null);
    setRatingDrafts({});
  };

  const setItemRating = (itemKey, rating) => {
    setRatingDrafts((prev) => ({
      ...prev,
      [itemKey]: {
        ...(prev[itemKey] || { comment: "" }),
        rating
      }
    }));
  };

  const setItemComment = (itemKey, comment) => {
    setRatingDrafts((prev) => ({
      ...prev,
      [itemKey]: {
        ...(prev[itemKey] || { rating: 0 }),
        comment
      }
    }));
  };

  const submitRatings = async () => {
    if (!ratingOrder) return;
    const payload = (ratingOrder.items || [])
      .map((item) => {
        const key = itemKeyFromOrderItem(item);
        const draft = ratingDrafts[key] || {};
        return {
          itemKey: key,
          inventoryId: item.inventory || "",
          productId: item.product || "",
          rating: Number(draft.rating || 0),
          comment: String(draft.comment || "")
        };
      })
      .filter((entry) => entry.itemKey && entry.rating > 0);

    if (!payload.length) {
      info("Please select at least one star rating");
      return;
    }

    setSubmittingRatings(true);
    try {
      await api(`/orders/${ratingOrder._id}/ratings`, {
        method: "POST",
        body: JSON.stringify({ ratings: payload })
      });
      setOrders((prev) =>
        prev.map((order) =>
          order._id === ratingOrder._id
            ? {
              ...order,
              myRatings: payload.map((entry) => ({
                itemKey: entry.itemKey,
                rating: entry.rating,
                comment: entry.comment
              }))
            }
            : order
        )
      );
      success("Thanks for rating your order");
      closeRatingModal();
    } catch (err) {
      error(err.message || "Could not submit ratings");
    } finally {
      setSubmittingRatings(false);
    }
  };

  const orderAgain = async (order) => {
    const restoredItems = (order.items || [])
      .filter((item) => item.inventory)
      .map((item) => ({
        _id: String(item.inventory),
        inventoryId: String(item.inventory),
        productId: String(item.product || ""),
        name: item.name || "Item",
        image: item.image || "",
        quantityLabel: "1 unit",
        price: Number(item.price || 0),
        qty: Number(item.qty || 1),
        storeId: String(order.store?._id || "")
      }));

    if (!restoredItems.length) {
      info("This order has old items that cannot be reordered now");
      return;
    }

    try {
      const resolved = await setLocationAndResolveStore(
        { pincode: order.pincode, label: `Pincode ${order.pincode}` },
        { silent: true }
      );
      const targetStoreId = String(resolved?.store?._id || order.store?._id || currentStore?._id || "");
      setCartItemsForStore(targetStoreId, restoredItems);
      success("Order items added to cart");
      navigate("/cart");
    } catch (err) {
      error(err.message || "Could not restore cart from this order");
    }
  };

  return (
    <main className="container">
      <section className="ordersPageHead">
        <h2>Your orders</h2>
        <div className="searchPageInputWrap">
          <input
            value={query}
            placeholder="Search by order id or item"
            onChange={(e) => {
              const value = e.target.value;
              if (!value.trim()) setSearchParams({});
              else setSearchParams({ q: value });
            }}
          />
        </div>
      </section>

      {!filteredOrders.length ? (
        <section className="menuPlaceholder">
          <p>No orders found yet.</p>
          <Link to="/search" className="plainLink">Start shopping</Link>
        </section>
      ) : null}

      <section className="ordersListModern">
        {filteredOrders.map((order) => {
          const normalized = normalizeStatus(order.status);
          const activeIndex = STATUS_STEPS.indexOf(normalized);
          const items = Array.isArray(order.items) ? order.items : [];
          return (
            <article className="orderModernCard" key={order._id}>
              <div className="orderModernTop">
                <strong>Order {statusLabel(order.status).toLowerCase()}</strong>
                <strong>Rs.{order.total}</strong>
              </div>
              <p className="orderSubText">Placed at {formatDateTime(order.createdAt)}</p>

              <div className="orderItemsStack">
                {items.map((item, index) => (
                  <div className="orderItemInline" key={`${order._id}_${index}`}>
                    {item.image ? (
                      <img className="orderItemThumb" src={item.image} alt={item.name || "Item"} />
                    ) : (
                      <div className="orderItemAvatar">{item.name?.[0] || "I"}</div>
                    )}
                    <div>
                      <h4>{item.name || "Item"}</h4>
                      <p>x {item.qty || 1} | Rs {item.price || 0} each</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="orderSubText">Delivery: {formatDelivery(order)}</p>
              <p className="orderSubText"><strong>Delivery OTP:</strong> {order.deliveryOtp || "Generating..."}</p>

              <div className="orderProgressChips">
                {STATUS_STEPS.map((step, index) => (
                  <span key={`${order._id}_${step}`} className={index <= activeIndex ? "active" : ""}>
                    {statusLabel(step)}
                  </span>
                ))}
                {normalized === "cancelled" ? <span className="active">Cancelled</span> : null}
              </div>

              <p className="orderAddressText"><strong>Address:</strong> {order.address}</p>

              <div className="orderActionRow">
                <button type="button" className="orderGhostBtn" onClick={() => openRatingModal(order)}>Rate Order</button>
                <button type="button" className="orderPrimaryBtn" onClick={() => orderAgain(order)}>Order Again</button>
              </div>
            </article>
          );
        })}
      </section>

      {ratingOrder ? (
        <section className="locationModalBackdrop" role="dialog" aria-modal="true" aria-label="Rate order items">
          <article className="locationModalCard ratingModalCard">
            <button type="button" className="closeModalBtn" onClick={closeRatingModal} aria-label="Close">x</button>
            <h2>Rate your order</h2>
            <div className="ratingList">
              {(ratingOrder.items || []).map((item, idx) => {
                const key = itemKeyFromOrderItem(item);
                const draft = ratingDrafts[key] || { rating: 0, comment: "" };
                return (
                  <article className="ratingItemCard" key={`${ratingOrder._id}_${idx}`}>
                    <div className="ratingItemTop">
                      {item.image ? <img src={item.image} alt={item.name || "Item"} /> : <div className="orderItemAvatar">{item.name?.[0] || "I"}</div>}
                      <div>
                        <h4>{item.name || "Item"}</h4>
                        <p>x {item.qty || 1}</p>
                      </div>
                    </div>
                    <div className="starRow">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={`${key}_${star}`}
                          type="button"
                          className={`starBtn ${draft.rating >= star ? "active" : ""}`}
                          onClick={() => setItemRating(key, star)}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <textarea
                      placeholder="Optional comment"
                      value={draft.comment}
                      onChange={(e) => setItemComment(key, e.target.value)}
                    />
                  </article>
                );
              })}
            </div>
            <div className="actionRow">
              <button type="button" className="ghostBtn" onClick={closeRatingModal}>Cancel</button>
              <button type="button" onClick={submitRatings} disabled={submittingRatings}>
                {submittingRatings ? "Submitting..." : "Submit Rating"}
              </button>
            </div>
          </article>
        </section>
      ) : null}
    </main>
  );
}
