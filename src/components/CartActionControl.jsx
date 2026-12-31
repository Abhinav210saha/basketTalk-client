import { useCart } from "../context/CartContext";

export default function CartActionControl({ product, compact = false }) {
  const { addToCart, increaseQty, decreaseQty, getCartQty } = useCart();
  const qty = getCartQty(product._id);

  if (!qty) {
    return (
      <button type="button" className={compact ? "addBtnCompact" : ""} onClick={() => addToCart(product)}>
        Add
      </button>
    );
  }

  return (
    <div className={`cardQtyControl ${compact ? "compact" : ""}`}>
      <button type="button" onClick={() => decreaseQty(product._id)}>-</button>
      <span>{qty}</span>
      <button type="button" onClick={() => increaseQty(product._id)}>+</button>
    </div>
  );
}
