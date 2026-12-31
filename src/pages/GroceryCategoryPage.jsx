import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";

const GROCERY_CATEGORIES = [
  {
    slug: "atta-rice-and-dal",
    title: "Atta, Rice and Dal",
    category: "Atta, Rice and Dal",
    hero:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "masalas",
    title: "Masalas",
    category: "Masalas",
    hero:
      "https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "oils-and-ghee",
    title: "Oils and Ghee",
    category: "Oils and Ghee",
    hero:
      "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "cereals-and-breakfast",
    title: "Cereals and Breakfast",
    category: "Cereals and Breakfast",
    hero:
      "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=1200&q=80"
  }
];

export default function GroceryCategoryPage() {
  const { fetchByLocation } = useStoreProducts();
  const { slug } = useParams();
  const navigate = useNavigate();
  const categoryConfig = useMemo(() => GROCERY_CATEGORIES.find((entry) => entry.slug === slug), [slug]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    if (!categoryConfig) return;
    fetchByLocation({ category: categoryConfig.category })
      .then((data) => setProducts(data?.products || []))
      .catch(() => setProducts([]));
  }, [categoryConfig, fetchByLocation]);

  if (!categoryConfig) {
    return (
      <main className="container">
        <section className="menuPlaceholder">
          <h2>Category not found</h2>
          <p>Please return to Grocery & Kitchen and choose a valid category.</p>
          <Link to="/" className="plainLink">Back to Home</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <button type="button" className="backNavBtn" onClick={() => navigate(-1)}>Back</button>
      <section className="freshHero" style={{ backgroundImage: `linear-gradient(95deg, rgba(2, 35, 24, 0.62), rgba(2, 35, 24, 0.18)), url(${categoryConfig.hero})` }}>
        <h2>{categoryConfig.title}</h2>
        <p>{products.length} item{products.length === 1 ? "" : "s"} available</p>
      </section>

      <section className="grid">
        {products.map((p) => (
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

      {!products.length && (
        <section className="menuPlaceholder">
          <p>No products in this category yet. Admin can add products from dashboard with category: {categoryConfig.category}</p>
        </section>
      )}
    </main>
  );
}
