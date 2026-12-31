import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

export default function OrderConfirmedPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const order = location.state?.order || null;
  const delivery = useMemo(() => {
    if (!order) return "ASAP";
    if (order.deliveryType === "scheduled") return formatDate(order.scheduledFor || order.deliveryDate);
    return "Instant (ASAP)";
  }, [order]);

  return (
    <main className="container">
      <section className="orderConfirmCard">
        <div className="orderConfirmLeft">
          <h2>Thank you for your purchase!</h2>
          <p>Your order has been placed successfully. We will start processing it right away.</p>
          <div className="orderConfirmMeta">
            <p><strong>Order Number:</strong> {order?._id ? `#${String(order._id).slice(-6)}` : "Generated"}</p>
            <p><strong>Total:</strong> Rs {order?.total ?? "-"}</p>
            <p><strong>Payment:</strong> {order?.paymentMethod?.toUpperCase() || "-"}</p>
            <p><strong>Delivery:</strong> {delivery}</p>
          </div>
        </div>
        <div className="orderConfirmActions">
          <button type="button" onClick={() => navigate(-1)}>Back</button>
          <button type="button" className="ghostAction" onClick={() => navigate("/")}>Place Another Order</button>
        </div>
      </section>
    </main>
  );
}
