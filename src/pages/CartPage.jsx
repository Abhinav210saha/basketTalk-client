import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { api } from "../services/api";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";
import { useLocationStore } from "../context/LocationStoreContext";
import {
  getDefaultAddressId,
  makeAddressLine,
  normalizeAddressBook
} from "../utils/addressBook";

const formatDateTimeLocalMin = (date) => {
  const next = new Date(date.getTime() + 30 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, "0");
  return `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}T${pad(next.getHours())}:${pad(next.getMinutes())}`;
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const getVariantQuery = (item = {}) => {
  const preferred = Array.isArray(item.searchKeywords) ? item.searchKeywords[0] : "";
  if (preferred) return preferred;
  return String(item.name || "").split(" ").slice(0, 2).join(" ");
};

const getUnitMrpFromItem = (item = {}) => {
  const unitPrice = Number(item.price || 0);
  const unitMrp = Number(item.mrp || 0);
  if (unitMrp > unitPrice) return unitMrp;

  const discountPct = Number(item.discount || 0);
  if (discountPct > 0 && discountPct < 100 && unitPrice > 0) {
    const inferredMrp = unitPrice / (1 - discountPct / 100);
    return inferredMrp > unitPrice ? inferredMrp : unitPrice;
  }
  return unitPrice;
};

const FREE_DELIVERY_THRESHOLD = 99;
const STANDARD_DELIVERY_FEE = 25;
const ACTIVE_ORDER_HINT_KEY = "gcc_active_order_hint";
const ACTIVE_ORDER_HINT_TS_KEY = "gcc_active_order_hint_ts";

export default function CartPage() {
  const { fetchByLocation } = useStoreProducts();
  const { currentStore, locationPincode, locationMeta, setLocationAndResolveStore, refreshStore, resolvingStore } = useLocationStore();
  const { cart, total, clearCart, increaseQty, decreaseQty, removeFromCart, setCartItemsForStore } = useCart();
  const { user } = useAuth();
  const { success, error: toastError, info } = useToast();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [deliveryType, setDeliveryType] = useState("instant");
  const [scheduledFor, setScheduledFor] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const selectedPaymentMode = ["both", "cod", "online"].includes(currentStore?.paymentMode) ? currentStore.paymentMode : "both";
  const allowedPaymentMethods = selectedPaymentMode === "both" ? ["cod", "online"] : [selectedPaymentMode];

  useEffect(() => {
    if (!allowedPaymentMethods.includes(paymentMethod)) {
      setPaymentMethod(allowedPaymentMethods[0] || "cod");
    }
  }, [paymentMethod, selectedPaymentMode]);

  useEffect(() => {
    refreshStore().catch(() => {});
  }, []);
  const [loading, setLoading] = useState(false);
  const [syncingAddress, setSyncingAddress] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [addressPickerOpen, setAddressPickerOpen] = useState(false);
  const scheduleMin = useMemo(() => formatDateTimeLocalMin(new Date()), []);
  const itemTotal = useMemo(() => Number(total || 0), [total]);
  const savedAmount = useMemo(
    () =>
      cart.reduce((sum, item) => {
        const qty = Number(item.qty || 0);
        const unitPrice = Number(item.price || 0);
        const unitMrp = getUnitMrpFromItem(item);
        const unitSavings = Math.max(0, unitMrp - unitPrice);
        return sum + unitSavings * qty;
      }, 0),
    [cart]
  );
  const deliveryFee = useMemo(
    () => (itemTotal >= FREE_DELIVERY_THRESHOLD || !cart.length ? 0 : STANDARD_DELIVERY_FEE),
    [itemTotal, cart.length]
  );
  const amountToFreeDelivery = useMemo(
    () => Math.max(0, FREE_DELIVERY_THRESHOLD - itemTotal),
    [itemTotal]
  );
  const grandTotal = useMemo(() => itemTotal + deliveryFee, [itemTotal, deliveryFee]);
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  const loadAddresses = async () => {
    try {
      const data = await api("/auth/addresses");
      setAddresses(normalizeAddressBook(data.addresses || []));
    } catch {
      setAddresses([]);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  useEffect(() => {
    document.body.classList.add("cart-header-hidden");
    document.body.classList.remove("search-docked");
    return () => {
      document.body.classList.remove("cart-header-hidden");
    };
  }, []);

  useEffect(() => {
    const onFocus = () => loadAddresses();
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  useEffect(() => {
    if (!addresses.length) {
      setSelectedAddressId("");
      return;
    }
    const exists = addresses.some((entry) => entry.id === selectedAddressId);
    if (exists) return;

    const matchingCurrentLocation = locationPincode
      ? addresses.find((entry) => entry.pincode === locationPincode)
      : null;

    setSelectedAddressId(matchingCurrentLocation?.id || getDefaultAddressId(addresses));
  }, [addresses, selectedAddressId, locationPincode]);

  useEffect(() => {
    const seed = cart[0];
    if (!seed) {
      setSuggestions([]);
      return;
    }

    fetchByLocation({ category: seed.category || "" })
      .then((data) => {
        const products = data?.products || [];
        const cartIds = new Set(cart.map((item) => item._id));
        const next = products.filter((item) => !cartIds.has(item._id)).slice(0, 8);
        setSuggestions(next);
      })
      .catch(() => setSuggestions([]));
  }, [cart, fetchByLocation]);

  const selectedAddress = useMemo(
    () => addresses.find((entry) => entry.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  );

  const syncAddressToLocation = useCallback(
    async (address, { notify = true, requireServiceable = false } = {}) => {
      if (!address?.pincode || address.pincode.length !== 6) {
        throw new Error("Selected address must have valid 6 digit pincode");
      }

      const previousStoreId = String(currentStore?._id || "");
      const result = await setLocationAndResolveStore(
        {
          pincode: address.pincode,
          label: `${address.label} - ${address.city || `Pincode ${address.pincode}`}`,
          city: address.city || "",
          state: address.state || ""
        },
        { silent: true }
      );

      const nextStoreId = String(result?.store?._id || "");
      if (notify) {
        if (result?.serviceable && result?.store && previousStoreId && nextStoreId && previousStoreId !== nextStoreId) {
          info(`Switched to ${address.city || address.pincode}. Cart now follows ${result.store.storeName}.`);
        } else if (!result?.serviceable || !result?.store) {
          info("Selected address is not serviceable yet. Please choose another address.");
        }
      }

      if (requireServiceable && (!result?.serviceable || !result?.store)) {
        throw new Error("Selected address is not serviceable right now");
      }

      return result;
    },
    [currentStore?._id, info, setLocationAndResolveStore]
  );

  const buildPayload = (storeId = "") => ({
    items: cart.map((c) => ({ inventoryId: c._id, qty: c.qty })),
    storeId,
    address: selectedAddress ? makeAddressLine(selectedAddress) : "",
    pincode: selectedAddress?.pincode || "",
    latitude: Number(locationMeta?.latitude || 0) || null,
    longitude: Number(locationMeta?.longitude || 0) || null,
    deliveryType,
    scheduledFor: deliveryType === "scheduled" ? scheduledFor : "",
    deliveryDate: deliveryType === "scheduled" ? scheduledFor : "",
    deliverySlot: deliveryType === "scheduled" ? "Scheduled" : "ASAP"
  });

  const validateBeforeOrder = () => {
    if (!cart.length) throw new Error("Cart is empty");
    if (!addresses.length) throw new Error("Please add an address before placing order");
    if (!selectedAddress) throw new Error("Please select delivery address");
    if (!selectedAddress.pincode || selectedAddress.pincode.length !== 6) {
      throw new Error("Selected address must have valid 6 digit pincode");
    }
    if (deliveryType === "scheduled") {
      if (!scheduledFor) throw new Error("Please select scheduled date and time");
      if (new Date(scheduledFor).getTime() < Date.now()) {
        throw new Error("Scheduled date/time must be in the future");
      }
    }
  };

  const placeCodOrder = async (orderPayload) => {
    const data = await api("/orders", {
      method: "POST",
      body: JSON.stringify({ ...orderPayload, paymentMethod: "cod" })
    });

    clearCart();
    success("Order placed successfully with Cash on Delivery");
    return data?.order || null;
  };

  const placeOnlineOrder = async (orderPayload) => {
    const sdkReady = await loadRazorpayScript();
    if (!sdkReady) throw new Error("Razorpay checkout failed to load. Check internet and try again.");

    const paymentInit = await api("/orders/create-razorpay-order", {
      method: "POST",
      body: JSON.stringify(orderPayload)
    });

    return new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: paymentInit.keyId,
        amount: paymentInit.razorpayOrder.amount,
        currency: paymentInit.razorpayOrder.currency,
        name: "GrowCityClub",
        description: "Grocery Order Payment",
        order_id: paymentInit.razorpayOrder.id,
        prefill: {
          name: user?.name || "",
          email: user?.email || ""
        },
        theme: { color: "#ff6f00" },
        handler: async (response) => {
          try {
            const data = await api("/orders/verify-payment", {
              method: "POST",
              body: JSON.stringify({
                ...orderPayload,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });
            clearCart();
            success("Online payment successful. Order placed.");
            resolve(data?.order || null);
          } catch (error) {
            reject(error);
          }
        }
      });

      checkout.on("payment.failed", (event) => {
        reject(new Error(event?.error?.description || "Payment failed"));
      });

      checkout.open();
    });
  };

  const placeOrder = async () => {
    try {
      validateBeforeOrder();
      setLoading(true);
      setSyncingAddress(true);

      const resolved = await syncAddressToLocation(selectedAddress, { notify: false, requireServiceable: true });
      const resolvedStoreId = String(resolved?.store?._id || currentStore?._id || "");
      const orderPayload = buildPayload(resolvedStoreId);

      if (paymentMethod === "cod") {
        const order = await placeCodOrder(orderPayload);
        if (order?._id) {
          localStorage.setItem(ACTIVE_ORDER_HINT_KEY, String(order._id));
          localStorage.setItem(ACTIVE_ORDER_HINT_TS_KEY, String(Date.now()));
        }
        navigate("/active-order", { state: { orderId: order?._id, order } });
      } else {
        const order = await placeOnlineOrder(orderPayload);
        if (order?._id) {
          localStorage.setItem(ACTIVE_ORDER_HINT_KEY, String(order._id));
          localStorage.setItem(ACTIVE_ORDER_HINT_TS_KEY, String(Date.now()));
        }
        navigate("/active-order", { state: { orderId: order?._id, order } });
      }
    } catch (error) {
      toastError(error.message || "Could not place order");
    } finally {
      setSyncingAddress(false);
      setLoading(false);
    }
  };

  const handleAddressSelection = async (addressId) => {
    setSelectedAddressId(addressId);
    const nextAddress = addresses.find((entry) => entry.id === addressId);
    if (!nextAddress) return;

    try {
      setSyncingAddress(true);
      await syncAddressToLocation(nextAddress, { notify: true, requireServiceable: false });
    } catch (err) {
      toastError(err.message || "Could not switch location to this address");
    } finally {
      setSyncingAddress(false);
    }
  };

  const selectAddressFromSheet = async (addressId) => {
    await handleAddressSelection(addressId);
    setAddressPickerOpen(false);
  };

  // Important: do not auto-sync cart address to location on page load.
  // Location should remain what user selected on home/search pages.
  // Sync happens only when user manually changes address from cart.

  useEffect(() => {
    if (!cart.length || !currentStore?._id) return;
    let active = true;

    fetchByLocation({ includeUnavailable: true })
      .then((data) => {
        if (!active) return;
        const validIds = new Set((data?.products || []).map((item) => String(item._id)));
        const filtered = cart.filter((item) => validIds.has(String(item._id)));
        if (filtered.length !== cart.length) {
          setCartItemsForStore(currentStore._id, filtered);
          info(`${cart.length - filtered.length} cart item(s) removed because they are unavailable at selected address.`);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [cart, currentStore?._id, fetchByLocation, info, setCartItemsForStore]);

  return (
    <main className="container cartPageRoot">
      <button type="button" className="cartBackBtn" onClick={goBack}>
        Back
      </button>

      <section className="cartAddressTop">
        <button type="button" className="cartAddressTrigger" onClick={() => setAddressPickerOpen(true)}>
          <div>
            <h3>Other <span className="caretDownIcon" aria-hidden="true" /></h3>
            <p>{selectedAddress ? makeAddressLine(selectedAddress) : "Add/select address to continue"}</p>
          </div>
        </button>
        {savedAmount > 0 ? (
          <p className="cartSavedStrip">Yay! You saved Rs {savedAmount.toFixed(0)} on this order</p>
        ) : null}
      </section>

      {addressPickerOpen ? (
        <section className="cartAddressSheetBackdrop" role="dialog" aria-modal="true" aria-label="Select address">
          <article className="cartAddressSheet">
            <div className="cartAddressSheetHead">
              <h3>Select Address</h3>
              <button type="button" className="closeAddressSheetBtn" onClick={() => setAddressPickerOpen(false)}>x</button>
            </div>

            <button
              type="button"
              className="addNewAddressBtn"
              onClick={() => {
                setAddressPickerOpen(false);
                navigate("/account?tab=addresses");
              }}
            >
              + Add New Address
            </button>

            <div className="cartAddressList">
              {addresses.map((entry) => {
                const selected = entry.id === selectedAddressId;
                return (
                  <button
                    type="button"
                    key={entry.id}
                    className={`cartAddressOption ${selected ? "selected" : ""}`}
                    onClick={() => selectAddressFromSheet(entry.id)}
                  >
                    <div>
                      <strong>{entry.label}{selected ? " (Selected)" : ""}</strong>
                      <p>{makeAddressLine(entry)}</p>
                    </div>
                  </button>
                );
              })}

              {!addresses.length ? (
                <p className="cartAddressEmptyText">No saved addresses. Tap "Add New Address".</p>
              ) : null}
            </div>
          </article>
        </section>
      ) : null}

      <section className="zeptoCartHero">
        <h2>Delivering in 6 mins</h2>
        <p>{cart.length} item{cart.length > 1 ? "s" : ""}</p>
        <small>{currentStore ? `${currentStore.storeName}, ${currentStore.city}` : "Select serviceable address"}</small>
      </section>

      {!cart.length && (
        <section className="menuPlaceholder">
          <p>Your cart is empty. Add products from home page.</p>
          <Link className="plainLink" to="/search">Explore products</Link>
        </section>
      )}

      {!!cart.length && (
        <section className="zeptoCartList">
          {cart.map((item) => {
            const variantQuery = getVariantQuery(item);
            const unitPrice = Number(item.price || 0);
            const unitMrp = Number(item.mrp || item.price || 0);
            const discountPct = Number(item.discount || 0);
            const hasCutPrice = discountPct > 0 && unitMrp > unitPrice;
            return (
              <article key={item._id} className="zeptoCartRow">
                <Link to={`/search?q=${encodeURIComponent(variantQuery)}`} className="zeptoCartImageLink">
                  <img src={item.image} alt={item.name} />
                </Link>
                <div className="zeptoCartInfo">
                  <h4>{item.name}</h4>
                  <p>{item.quantityLabel || "1 unit"}</p>
                  <div className="cartPriceRow">
                    {hasCutPrice ? <span className="cutPrice">Rs {unitMrp}</span> : null}
                    <strong>Rs {unitPrice}</strong>
                  </div>
                </div>
                <div className="zeptoCartActions">
                  <button type="button" className="removeMiniBtn" onClick={() => removeFromCart(item._id)}>Remove</button>
                  <div className="qtyWrap zeptoQty">
                    <button type="button" onClick={() => decreaseQty(item._id)}>-</button>
                    <span>{item.qty}</span>
                    <button type="button" onClick={() => { increaseQty(item._id); info(`Updated ${item.name} quantity`); }}>+</button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="checkoutCard modernCheckout zeptoCheckoutCard">
        {syncingAddress ? <p className="checkoutAddressPreview">Updating store for selected address...</p> : null}

        {!addresses.length && (
          <div className="checkoutAddressWarning">
            <p>No saved address found. Add address first to continue checkout.</p>
            <button type="button" onClick={() => navigate("/account?tab=addresses")}>Add Address</button>
          </div>
        )}

        <div className="deliveryModeWrap">
          <p>Delivery type</p>
          <div className="deliveryModeGrid">
            <button
              type="button"
              className={`deliveryModeBtn ${deliveryType === "instant" ? "active" : ""}`}
              onClick={() => setDeliveryType("instant")}
            >
              Instant order
            </button>
            <button
              type="button"
              className={`deliveryModeBtn ${deliveryType === "scheduled" ? "active" : ""}`}
              onClick={() => setDeliveryType("scheduled")}
            >
              Schedule order
            </button>
          </div>
        </div>

        {deliveryType === "scheduled" && (
          <label>Schedule date & time
            <input type="datetime-local" min={scheduleMin} value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} />
          </label>
        )}

        <section className="billSummaryCard">
          <h3>Bill Summary</h3>
          <div className="billLine">
            <span>Item Total</span>
            <strong>Rs {itemTotal.toFixed(2)}</strong>
          </div>
          <div className="billLine">
            <span>Delivery Fee</span>
            <strong>{deliveryFee === 0 ? "FREE" : `Rs ${deliveryFee.toFixed(2)}`}</strong>
          </div>
          <p className="deliveryUnlockMsg">
            {amountToFreeDelivery > 0
              ? `Free above Rs ${FREE_DELIVERY_THRESHOLD} (Add Rs ${amountToFreeDelivery.toFixed(2)} more)`
              : `You unlocked free delivery (above Rs ${FREE_DELIVERY_THRESHOLD})`}
          </p>
          <div className="billLine totalPayLine">
            <span>To Pay</span>
            <strong>Rs {grandTotal.toFixed(2)}</strong>
          </div>
        </section>

        <div className="paymentChoice">
          <label>Payment method
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              {allowedPaymentMethods.includes("cod") ? <option value="cod">Cash on Delivery</option> : null}
              {allowedPaymentMethods.includes("online") ? <option value="online">Online Payment (Razorpay)</option> : null}
            </select>
          </label>
        </div>

        <div className="inlinePlaceOrderRow">
          <div>
            <small>To Pay</small>
            <strong>Rs {grandTotal.toFixed(2)}</strong>
          </div>
          <button onClick={placeOrder} disabled={loading || syncingAddress || resolvingStore || !allowedPaymentMethods.includes(paymentMethod) || !cart.length || !addresses.length}>
            {loading ? "Processing..." : paymentMethod === "online" ? `Pay Now Rs ${grandTotal.toFixed(2)}` : "Place Order"}
          </button>
        </div>
      </section>

      {!!suggestions.length && (
        <section className="cartSuggestions zeptoSuggestions">
          <div className="sectionHeadRow">
            <h3>You may also need</h3>
            <Link to="/search" className="plainLink">View all</Link>
          </div>
          <div className="cartSuggestionGrid">
            {suggestions.map((item) => (
              <article key={item._id} className="cartSuggestionCard">
                <Link to={`/search?q=${encodeURIComponent(item.name)}`}>
                  <img src={item.image} alt={item.name} />
                </Link>
                <h4>{item.name}</h4>
                <small>{item.quantityLabel || "1 unit"}</small>
                <p>Rs {item.price}</p>
                <CartActionControl product={item} compact />
              </article>
            ))}
          </div>
        </section>
      )}

    </main>
  );
}
