import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

const CATEGORY_GROUPS = [
  {
    title: "Fresh",
    items: ["Fresh Vegetables", "Fresh Fruits", "Dairy, Bread and Eggs", "Meat and Seafood"]
  },
  {
    title: "Grocery & Kitchen",
    items: ["Atta, Rice and Dal", "Masalas", "Oils and Ghee", "Cereals and Breakfast"]
  },
  {
    title: "Snacks & Drinks",
    items: [
      "Cold Drinks and Juices", "Ice Creams and Frozen Desserts", "Chips and Namkeens",
      "Chocolates", "Biscuits and Cakes", "Tea, Coffee and Milk drinks",
      "Sauces and Spreads", "Sweet Corner", "Noodles, Pasta, Vermicelli",
      "Frozen Food", "Dry Fruits and Seeds Mix", "Paan Corner"
    ]
  },
  { title: "Top Picks", items: ["Top Picks"] }
];

const slugify = (value) => String(value || "")
  .toLowerCase()
  .replace(/&/g, "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const categoryIcon = (title) => {
  const value = title.toLowerCase();
  if (value.includes("vegetable") || value.includes("fruit")) return "\uD83E\uDD6C";
  if (value.includes("dairy") || value.includes("milk")) return "\uD83E\uDD5B";
  if (value.includes("meat") || value.includes("seafood")) return "\uD83D\uDC1F";
  if (value.includes("atta") || value.includes("rice") || value.includes("dal")) return "\uD83C\uDF5A";
  if (value.includes("masala") || value.includes("spreads")) return "\uD83E\uDED9";
  if (value.includes("oil") || value.includes("ghee")) return "\uD83E\uDED2";
  if (value.includes("cereal") || value.includes("breakfast")) return "\uD83E\uDD63";
  if (value.includes("drink") || value.includes("tea") || value.includes("coffee")) return "\uD83E\uDD64";
  if (value.includes("ice cream")) return "\uD83C\uDF68";
  if (value.includes("chip") || value.includes("namkeen")) return "\uD83C\uDF7F";
  if (value.includes("chocolate") || value.includes("sweet")) return "\uD83C\uDF6B";
  if (value.includes("biscuit") || value.includes("cake")) return "\uD83C\uDF6A";
  if (value.includes("noodle") || value.includes("pasta")) return "\uD83C\uDF5C";
  if (value.includes("frozen")) return "\u2744\uFE0F";
  if (value.includes("dry fruit")) return "\uD83E\uDD5C";
  if (value.includes("paan")) return "\uD83C\uDF43";
  return "\uD83D\uDED2";
};

export default function MenuPage() {
  const [imagesBySlug, setImagesBySlug] = useState({});

  useEffect(() => {
    api("/category-images")
      .then((items) => {
        const next = {};
        (Array.isArray(items) ? items : []).forEach((item) => {
          if (item?.slug && item?.image) next[item.slug] = item.image;
        });
        setImagesBySlug(next);
      })
      .catch(() => setImagesBySlug({}));
  }, []);

  return (
    <main className="container categoryBrowsePage">
      <header className="categoryBrowseHead">
        <h1>All categories</h1>
        <p>Find the groceries and everyday items you need.</p>
      </header>

      {CATEGORY_GROUPS.map((group) => (
        <section className="categoryBrowseGroup" key={group.title}>
          <h2>{group.title}</h2>
          <div className="categoryBrowseGrid">
            {group.items.map((title) => {
              const slug = slugify(title);
              const image = imagesBySlug[slug];
              return (
                <Link className="categoryBrowseTile" to={`/search?q=${encodeURIComponent(title)}`} key={title}>
                  {image ? (
                    <img src={image} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="categoryBrowseFallback" aria-hidden="true">{categoryIcon(title)}</span>
                  )}
                  <span className="categoryBrowseLabel">{title}</span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
