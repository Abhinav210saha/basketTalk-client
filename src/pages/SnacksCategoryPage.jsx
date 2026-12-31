import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";

const SNACKS_CATEGORIES = [
  {
    slug: "cold-drinks-and-juices",
    title: "Cold Drinks and Juices",
    category: "Cold Drinks and Juices",
    hero: "https://images.unsplash.com/photo-1600271886742-f049cd5bba3f?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "ice-creams-and-frozen-desserts",
    title: "Ice Creams and Frozen Desserts",
    category: "Ice Creams and Frozen Desserts",
    hero: "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "chips-and-namkeens",
    title: "Chips and Namkeens",
    category: "Chips and Namkeens",
    hero: "https://images.unsplash.com/photo-1613919113640-25732ec5e61f?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "chocolates",
    title: "Chocolates",
    category: "Chocolates",
    hero: "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "biscuits-and-cakes",
    title: "Biscuits and Cakes",
    category: "Biscuits and Cakes",
    hero: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "tea-coffee-and-milk-drinks",
    title: "Tea, Coffee and Milk drinks",
    category: "Tea, Coffee and Milk drinks",
    hero: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "sauces-and-spreads",
    title: "Sauces and Spreads",
    category: "Sauces and Spreads",
    hero: "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "sweet-corner",
    title: "Sweet Corner",
    category: "Sweet Corner",
    hero: "https://images.unsplash.com/photo-1481391319762-47dff72954d9?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "noodles-pasta-vermicelli",
    title: "Noodles, Pasta, Vermicelli",
    category: "Noodles, Pasta, Vermicelli",
    hero: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "frozen-food",
    title: "Frozen Food",
    category: "Frozen Food",
    hero: "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "dry-fruits-and-seeds-mix",
    title: "Dry Fruits and Seeds Mix",
    category: "Dry Fruits and Seeds Mix",
    hero: "https://images.unsplash.com/photo-1596591606871-8f5c8ecf9472?auto=format&fit=crop&w=1200&q=80"
  },
  {
    slug: "paan-corner",
    title: "Paan Corner",
    category: "Paan Corner",
    hero: "https://images.unsplash.com/photo-1557434440-27e6f1f7218b?auto=format&fit=crop&w=1200&q=80"
  }
];

export default function SnacksCategoryPage() {
  const { fetchByLocation } = useStoreProducts();
  const { slug } = useParams();
  const navigate = useNavigate();
  const categoryConfig = useMemo(() => SNACKS_CATEGORIES.find((entry) => entry.slug === slug), [slug]);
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
          <p>Please return to Snacks & Drinks and choose a valid category.</p>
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
