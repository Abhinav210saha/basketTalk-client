import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";

const QUICK_COLLECTIONS = {
  fresh: {
    title: "Fresh",
    categories: ["Fresh Vegetables", "Fresh Fruits"],
    subtitle: "Vegetables and fruits in one place"
  },
  "milk-bread": {
    title: "Milk & Bread",
    categories: ["Dairy, Bread and Eggs"],
    subtitle: "All dairy, bread and eggs"
  },
  groceries: {
    title: "Groceries",
    categories: ["Atta, Rice and Dal", "Masalas", "Oils and Ghee"],
    subtitle: "Daily grocery essentials"
  },
  "sips-bites": {
    title: "Sips & Bites",
    categories: ["Cold Drinks and Juices", "Chips and Namkeens", "Chocolates", "Biscuits and Cakes"],
    subtitle: "Drinks and snacks together"
  },
  snacks: {
    title: "Snacks",
    categories: ["Chips and Namkeens", "Chocolates", "Biscuits and Cakes"],
    subtitle: "Crunchy and sweet picks"
  }
};

export default function QuickCollectionPage() {
  const { fetchByLocation } = useStoreProducts();
  const { slug } = useParams();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const config = useMemo(() => QUICK_COLLECTIONS[slug], [slug]);

  useEffect(() => {
    if (!config) return;
    fetchByLocation()
      .then((data) => {
        const list = data?.products || [];
        const filtered = list.filter((item) => config.categories.includes(item.category));
        setProducts(filtered);
      })
      .catch(() => setProducts([]));
  }, [config, fetchByLocation]);

  if (!config) {
    return (
      <main className="container">
        <section className="menuPlaceholder">
          <h2>Collection not found</h2>
          <p>Choose another quick access category.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <button type="button" className="backNavBtn" onClick={() => navigate(-1)}>Back</button>
      <section className="sectionHead">
        <h2>{config.title}</h2>
        <p>{config.subtitle}</p>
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
          <p>No products added in selected categories yet.</p>
        </section>
      )}
    </main>
  );
}
