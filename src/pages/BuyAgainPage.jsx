import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";

export default function BuyAgainPage() {
  const { fetchByLocation } = useStoreProducts();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    Promise.all([api("/orders/my"), fetchByLocation()])
      .then(([orderData, productData]) => {
        setOrders(Array.isArray(orderData) ? orderData : []);
        setProducts(Array.isArray(productData?.products) ? productData.products : []);
      })
      .catch(() => {
        setOrders([]);
        setProducts([]);
      });
  }, [fetchByLocation]);

  const buyAgainItems = useMemo(() => {
    if (!orders.length) return [];
    const productMap = new Map(products.map((item) => [String(item._id), item]));
    const seen = new Set();
    const list = [];

    for (const order of orders) {
      const items = Array.isArray(order.items) ? order.items : [];
      for (const entry of items) {
        const productId = String(entry.product || "");
        const key = productId || entry.name;
        if (!key || seen.has(key)) continue;
        seen.add(key);

        const product = productMap.get(productId);
        if (product) list.push(product);
      }
    }

    return list.slice(0, 24);
  }, [orders, products]);

  return (
    <main className="container">
      <section className="sectionHead">
        <h2>Buy Again</h2>
        <p>Reorder quickly from your previous purchases.</p>
      </section>

      {!buyAgainItems.length && (
        <section className="menuPlaceholder">
          <p>No previous order products found yet.</p>
          <Link className="plainLink" to="/search">Explore products</Link>
        </section>
      )}

      <section className="grid">
        {buyAgainItems.map((p) => (
          <article className="card" key={p._id}>
            <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
            <h3>{p.name}</h3>
            <small className="qtyText">{p.quantityLabel || "1 unit"}</small>
            <p>{p.description || "Previously ordered"}</p>
            <div className="meta">
              <div className="metaPriceRow">
                <strong>Rs {p.price}</strong>
                {Number(p.discount || 0) > 0 && Number(p.mrp || 0) > Number(p.price || 0) ? (
                  <>
                    <span className="cutPrice">Rs {p.mrp}</span>
                    <span className="offTag">{p.discount}% OFF</span>
                  </>
                ) : null}
              </div>
              <small>{p.stock} left</small>
            </div>
            <CartActionControl product={p} />
          </article>
        ))}
      </section>
    </main>
  );
}
