import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";

const FRESH_CATEGORIES = [
  {
    slug: "fresh-vegetables",
    title: "Fresh Vegetables",
    category: "Fresh Vegetables",
    hero:
      "https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "fresh-fruits",
    title: "Fresh Fruits",
    category: "Fresh Fruits",
    hero:
      "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "dairy-bread-and-eggs",
    title: "Dairy, Bread and Eggs",
    category: "Dairy, Bread and Eggs",
    hero:
      "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "meat-and-seafood",
    title: "Meat and Seafood",
    category: "Meat and Seafood",
    hero:
      "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=1200&q=80"
  }
];

export default function FreshCategoryPage() {
  const { fetchByLocation } = useStoreProducts();
  const { slug } = useParams();
  const navigate = useNavigate();
  const categoryConfig = useMemo(() => FRESH_CATEGORIES.find((entry) => entry.slug === slug), [slug]);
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
          <p>Please return to Fresh Items and choose a valid category.</p>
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
