import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocationStore } from "./LocationStoreContext";

const CartContext = createContext();
const cartStorageKeyForStore = (storeId = "") => `gcc_cart_items_${storeId || "default"}`;

const readStoredCart = (storeId = "") => {
  try {
    const raw = localStorage.getItem(cartStorageKeyForStore(storeId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => ({
        ...item,
        qty: Number(item?.qty) > 0 ? Number(item.qty) : 1
      }))
      .filter((item) => item?._id);
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const { currentStore } = useLocationStore();
  const currentStoreId = currentStore?._id || "";
  const [cart, setCart] = useState(() => readStoredCart(currentStoreId));

  useEffect(() => {
    setCart(readStoredCart(currentStoreId));
  }, [currentStoreId]);

  useEffect(() => {
    localStorage.setItem(cartStorageKeyForStore(currentStoreId), JSON.stringify(cart));
  }, [cart, currentStoreId]);

  const addToCart = (product) => {
    setCart((prev) => {
      const item = prev.find((x) => x._id === product._id);
      if (item) return prev.map((x) => (x._id === product._id ? { ...x, qty: x.qty + 1 } : x));
      return [...prev, { ...product, qty: 1, storeId: product.storeId || currentStoreId }];
    });
  };

  const increaseQty = (id) => {
    setCart((prev) => prev.map((x) => (x._id === id ? { ...x, qty: x.qty + 1 } : x)));
  };

  const decreaseQty = (id) => {
    setCart((prev) =>
      prev
        .map((x) => (x._id === id ? { ...x, qty: Math.max(0, x.qty - 1) } : x))
        .filter((x) => x.qty > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((x) => x._id !== id));
  };

  const setCartItemsForStore = (storeId = "", items = []) => {
    const normalized = (Array.isArray(items) ? items : [])
      .map((item) => ({
        ...item,
        qty: Number(item?.qty) > 0 ? Number(item.qty) : 1
      }))
      .filter((item) => item?._id);

    localStorage.setItem(cartStorageKeyForStore(storeId), JSON.stringify(normalized));
    if ((storeId || "") === (currentStoreId || "")) {
      setCart(normalized);
    }
  };

  const clearCart = () => setCart([]);
  const getCartQty = (id) => cart.find((x) => x._id === id)?.qty || 0;

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);
  const totalItems = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        increaseQty,
        decreaseQty,
        removeFromCart,
        clearCart,
        getCartQty,
        setCartItemsForStore,
        total,
        totalItems
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
