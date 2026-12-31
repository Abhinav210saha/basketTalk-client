import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";
import { useLocationStore } from "../context/LocationStoreContext";

const pickRandom = (items, limit = 20) => {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, limit);
};

export default function SearchPage() {
  const { fetchByLocation } = useStoreProducts();
  const { currentStore } = useLocationStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState([]);
  const [randomProducts, setRandomProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const query = searchParams.get("q") || "";
  const q = query.trim().toLowerCase();

  useEffect(() => {
    fetchByLocation({ includeUnavailable: false })
      .then((data) => {
        const products = data?.products || [];
        setAllProducts(products);
        setRandomProducts(pickRandom(products, 20));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [fetchByLocation]);

  const results = useMemo(() => {
    if (!q) return randomProducts;
    return allProducts.filter((p) => {
      const keywords = Array.isArray(p.searchKeywords) ? p.searchKeywords.join(" ") : "";
      return [p.name, p.description, p.category, keywords]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [allProducts, randomProducts, q]);

  return (
    <main className="container">
      <section className="searchPageHead">
        <div className="searchPageInputWrap">
          <input
            autoFocus
            value={query}
            placeholder="Search products like Milk, Rice, Fruits..."
            onChange={(e) => {
              const value = e.target.value;
              if (!value.trim()) {
                setSearchParams({});
              } else {
                setSearchParams({ q: value });
              }
            }}
          />
        </div>
        <p>{q ? `Showing results for "${query}"` : "Showing random products from all categories"}</p>
      </section>

      {loading ? <section className="menuPlaceholder"><p>Loading products...</p></section> : null}

      {!loading && (
        <section className="grid">
          {results.map((p) => (
            <article className="card" key={p._id}>
              <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
              <h3>{p.name}</h3>
              <small className="qtyText">{p.quantityLabel || "1 unit"}</small>
              <p>{p.description}</p>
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
      )}

      {!loading && !results.length ? (
        <section className="menuPlaceholder">
          <p>
            {currentStore
              ? `No products found for "${query}" in your area.`
              : "Set your location to see products from the nearest store."}
          </p>
          <Link className="plainLink" to="/search">Clear search</Link>
        </section>
      ) : null}
    </main>
  );
}
