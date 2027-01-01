import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useCart } from "../context/CartContext";
import { useLocationStore } from "../context/LocationStoreContext";
import { api } from "../services/api";
import {
  normalizeAddressBook,
  makeAddressLine,
  makeAddressOptionLabel
} from "../utils/addressBook";

const EMPTY_ADDRESS_FORM = {
  label: "Home",
  flatAndBlock: "",
  societyAddress: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
  isDefault: false
};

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

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { success, info, error } = useToast();
  const { setCartItemsForStore } = useCart();
  const { setLocationAndResolveStore, currentStore } = useLocationStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedTab = searchParams.get("tab");
  const initialTab = ["orders", "addresses", "settings"].includes(requestedTab) ? requestedTab : "orders";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [newAddress, setNewAddress] = useState(EMPTY_ADDRESS_FORM);
  const [addressLoading, setAddressLoading] = useState(false);
  const [ratingOrder, setRatingOrder] = useState(null);
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [submittingRatings, setSubmittingRatings] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const migrateLegacyLocalAddresses = async (serverAddresses = []) => {
    if (Array.isArray(serverAddresses) && serverAddresses.length) return serverAddresses;

    const raw = localStorage.getItem("gcc_saved_addresses");
    if (!raw) return serverAddresses;

    try {
      const parsed = JSON.parse(raw);
      const legacy = normalizeAddressBook(parsed);
      if (!legacy.length) return serverAddresses;

      const migratable = legacy.filter((entry) =>
        entry.flatAndBlock && entry.societyAddress && entry.city && entry.state && entry.pincode?.length === 6
      );
      if (!migratable.length) return serverAddresses;

      for (const entry of migratable) {
        await api("/auth/addresses", {
          method: "POST",
          body: JSON.stringify({
            label: entry.label,
            flatAndBlock: entry.flatAndBlock,
            societyAddress: entry.societyAddress,
            city: entry.city,
            state: entry.state,
            pincode: entry.pincode,
            landmark: entry.landmark,
            isDefault: entry.isDefault
          })
        });
      }

      localStorage.removeItem("gcc_saved_addresses");
      const data = await api("/auth/addresses");
      return normalizeAddressBook(data.addresses || []);
    } catch {
      return serverAddresses;
    }
  };

  const loadAddresses = async () => {
    setAddressLoading(true);
    try {
      const data = await api("/auth/addresses");
      const normalized = normalizeAddressBook(data.addresses || []);
      const migrated = await migrateLegacyLocalAddresses(normalized);
      setAddresses(migrated);
    } catch {
      setAddresses([]);
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    const requested = searchParams.get("tab");
    const tab = ["orders", "addresses", "settings"].includes(requested) ? requested : "orders";
    setActiveTab(tab);
  }, [searchParams]);

  useEffect(() => {
    api("/orders/my").then(setOrders).catch(() => setOrders([]));
    loadAddresses();
  }, []);

  const formattedPhone = useMemo(() => {
    if (!user?.phone) return "Not added";
    return user.phone;
  }, [user?.phone]);

  const switchTab = (tab) => {
    setSearchParams({ tab });
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmNewPassword) { error("New passwords do not match"); return; }
    setSavingPassword(true);
    try {
      const result = await api("/auth/password", {
        method: "PUT",
        body: JSON.stringify({ currentPassword, newPassword })
      });
      success(result.message || "Password changed");
      setCurrentPassword(""); setNewPassword(""); setConfirmNewPassword("");
    } catch (err) { error(err.message || "Could not change password"); }
    finally { setSavingPassword(false); }
  };

  const deleteAccount = async (event) => {
    event.preventDefault();
    if (deleteConfirmation !== "DELETE") { error("Type DELETE to confirm"); return; }
    setDeletingAccount(true);
    try {
      const result = await api("/auth/account", {
        method: "DELETE",
        body: JSON.stringify({ password: deletePassword, confirmation: deleteConfirmation })
      });
      logout();
      success(result.message || "Account deleted");
      navigate("/");
    } catch (err) { error(err.message || "Could not delete account"); }
    finally { setDeletingAccount(false); }
  };

  const saveAddress = () => {
    if (!newAddress.flatAndBlock.trim()) {
      info("Please enter flat no and block");
      return;
    }
    if (!newAddress.societyAddress.trim()) {
      info("Please enter society name with full address");
      return;
    }
    if (!newAddress.city.trim()) {
      info("Please enter city");
      return;
    }
    if (!newAddress.state.trim()) {
      info("Please enter state");
      return;
    }
    if (newAddress.pincode.replace(/\D/g, "").length !== 6) {
      info("Please enter valid 6 digit pincode");
      return;
    }

    api("/auth/addresses", {
      method: "POST",
      body: JSON.stringify(newAddress)
    })
      .then((data) => {
        setAddresses(normalizeAddressBook(data.addresses || []));
        setNewAddress(EMPTY_ADDRESS_FORM);
        success("Address added");
      })
      .catch((err) => info(err.message || "Could not save address"));
  };

  const deleteAddress = (addressId) => {
    api(`/auth/addresses/${addressId}`, { method: "DELETE" })
      .then((data) => {
        setAddresses(normalizeAddressBook(data.addresses || []));
        success("Address removed");
      })
      .catch((err) => info(err.message || "Could not remove address"));
  };

  const makeDefault = (addressId) => {
    api(`/auth/addresses/${addressId}/default`, { method: "PUT" })
      .then((data) => {
        setAddresses(normalizeAddressBook(data.addresses || []));
        success("Default address updated");
      })
      .catch((err) => info(err.message || "Could not update default address"));
  };

  const updateAddressField = (field, value) => {
    setNewAddress((prev) => ({
      ...prev,
      [field]: field === "pincode" ? value.replace(/\D/g, "").slice(0, 6) : value
    }));
  };

  const doLogout = () => {
    logout();
    navigate("/");
  };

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
      <section className="accountHero">
        <h2>{user?.name || "My Account"}</h2>
        <p>{formattedPhone} . {user?.email || "No email"}</p>
      </section>

      <section className="accountLayout">
        <aside className="accountSide">
          <button className={activeTab === "orders" ? "active" : ""} onClick={() => switchTab("orders")}>Orders</button>
          <button className={activeTab === "addresses" ? "active" : ""} onClick={() => switchTab("addresses")}>Address</button>
          <button className={activeTab === "settings" ? "active" : ""} onClick={() => switchTab("settings")}>Settings</button>
          <button onClick={doLogout}>Logout</button>
        </aside>

        <section className="accountContent">
          {activeTab === "orders" && (
            <>
              <h3>Past Orders</h3>
              {!orders.length && <p>No orders found yet.</p>}
              <div className="ordersListModern">
                {orders.map((order) => {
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
                      <div className="orderActionRow">
                        <button type="button" className="orderGhostBtn" onClick={() => openRatingModal(order)}>Rate Order</button>
                        <button type="button" className="orderPrimaryBtn" onClick={() => orderAgain(order)}>Order Again</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === "settings" && (
            <div className="accountSettings">
              <section className="settingsCard">
                <h3>Change password</h3>
                <form className="settingsForm" onSubmit={changePassword}>
                  <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required /></label>
                  <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label>
                  <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmNewPassword} onChange={(event) => setConfirmNewPassword(event.target.value)} required /></label>
                  <button type="submit" disabled={savingPassword}>{savingPassword ? "Saving..." : "Change password"}</button>
                </form>
              </section>

              <section className="settingsCard deleteAccountCard">
                <h3>Delete account</h3>
                <p>We will remove your personal profile details and saved addresses. Past order and rating records will remain with your profile anonymized for store records.</p>
                <form className="settingsForm" onSubmit={deleteAccount}>
                  <label>Current password<input type="password" autoComplete="current-password" value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} required /></label>
                  <label>Type DELETE to confirm<input value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoComplete="off" required /></label>
                  <button type="submit" className="dangerBtn" disabled={deletingAccount || deleteConfirmation !== "DELETE"}>{deletingAccount ? "Deleting..." : "Delete my account"}</button>
                </form>
              </section>
            </div>
          )}

          {activeTab === "addresses" && (
            <>
              <h3>Add delivery address</h3>
              <div className="addressAddRow">
                <div className="addressGrid">
                  <label>Label
                    <select value={newAddress.label} onChange={(e) => updateAddressField("label", e.target.value)}>
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                  <label>Flat no and block
                    <input
                      value={newAddress.flatAndBlock}
                      onChange={(e) => updateAddressField("flatAndBlock", e.target.value)}
                      placeholder="Flat / House / Block"
                    />
                  </label>
                  <label className="fullWidth">Society name with full address
                    <input
                      value={newAddress.societyAddress}
                      onChange={(e) => updateAddressField("societyAddress", e.target.value)}
                      placeholder="Society / Street"
                    />
                  </label>
                  <label>City
                    <input
                      value={newAddress.city}
                      onChange={(e) => updateAddressField("city", e.target.value)}
                      placeholder="City"
                    />
                  </label>
                  <label>State
                    <input
                      value={newAddress.state}
                      onChange={(e) => updateAddressField("state", e.target.value)}
                      placeholder="State"
                    />
                  </label>
                  <label>Pincode
                    <input
                      value={newAddress.pincode}
                      onChange={(e) => updateAddressField("pincode", e.target.value)}
                      placeholder="6 digit pincode"
                      maxLength={6}
                    />
                  </label>
                  <label>Landmark
                    <input
                      value={newAddress.landmark}
                      onChange={(e) => updateAddressField("landmark", e.target.value)}
                      placeholder="Nearby landmark"
                    />
                  </label>
                </div>
                <label className="addressDefaultCheck">
                  <input
                    type="checkbox"
                    checked={newAddress.isDefault}
                    onChange={(e) => updateAddressField("isDefault", e.target.checked)}
                  />
                  Set as default address
                </label>
                <button type="button" onClick={saveAddress}>Add Address</button>
              </div>

              <h3>Your addresses</h3>
              {addressLoading && <p>Loading saved addresses...</p>}
              {!addresses.length && <p>No saved addresses yet.</p>}
              <div className="addressList">
                {addresses.map((address) => (
                  <article key={address.id} className="addressCard">
                    <div>
                      <p><strong>{makeAddressOptionLabel(address)}{address.isDefault ? " (Default)" : ""}</strong></p>
                      <p>{makeAddressLine(address)}</p>
                    </div>
                    <div className="addressCardActions">
                      {!address.isDefault && (
                        <button type="button" className="ghostAction" onClick={() => makeDefault(address.id)}>Set default</button>
                      )}
                      <button type="button" className="dangerBtn" onClick={() => deleteAddress(address.id)}>Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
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
