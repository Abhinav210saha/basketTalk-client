import { Fragment, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import CartActionControl from "../components/CartActionControl";
import { useStoreProducts } from "../hooks/useStoreProducts";
import { useLocationStore } from "../context/LocationStoreContext";

const FRESH_ITEMS = [
  {
    slug: "fresh-vegetables",
    title: "Fresh Vegetables",
    image:
      "https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "fresh-fruits",
    title: "Fresh Fruits",
    image:
      "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "dairy-bread-and-eggs",
    title: "Dairy, Bread and Eggs",
    image:
      "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "meat-and-seafood",
    title: "Meat and Seafood",
    image:
      "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80"
  }
];

const GROCERY_ITEMS = [
  {
    slug: "atta-rice-and-dal",
    title: "Atta, Rice and Dal",
    image:
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "masalas",
    title: "Masalas",
    image:
      "https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "oils-and-ghee",
    title: "Oils and Ghee",
    image:
      "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "cereals-and-breakfast",
    title: "Cereals and Breakfast",
    image:
      "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=400&q=80"
  }
];

const SNACKS_ITEMS = [
  {
    slug: "cold-drinks-and-juices",
    title: "Cold Drinks and Juices",
    image:
      "https://images.unsplash.com/photo-1600271886742-f049cd5bba3f?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "ice-creams-and-frozen-desserts",
    title: "Ice Creams and Frozen Desserts",
    image:
      "https://images.unsplash.com/photo-1590080875515-8a3a8dc5735e?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "chips-and-namkeens",
    title: "Chips and Namkeens",
    image:
      "https://images.unsplash.com/photo-1613919113640-25732ec5e61f?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "chocolates",
    title: "Chocolates",
    image:
      "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "biscuits-and-cakes",
    title: "Biscuits and Cakes",
    image:
      "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "tea-coffee-and-milk-drinks",
    title: "Tea, Coffee and Milk drinks",
    image:
      "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "sauces-and-spreads",
    title: "Sauces and Spreads",
    image:
      "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "sweet-corner",
    title: "Sweet Corner",
    image:
      "https://images.unsplash.com/photo-1481391319762-47dff72954d9?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "noodles-pasta-vermicelli",
    title: "Noodles, Pasta, Vermicelli",
    image:
      "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "frozen-food",
    title: "Frozen Food",
    image:
      "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "dry-fruits-and-seeds-mix",
    title: "Dry Fruits and Seeds Mix",
    image:
      "https://images.unsplash.com/photo-1596591606871-8f5c8ecf9472?auto=format&fit=crop&w=400&q=80"
  },
  {
    slug: "paan-corner",
    title: "Paan Corner",
    image:
      "https://images.unsplash.com/photo-1557434440-27e6f1f7218b?auto=format&fit=crop&w=400&q=80"
  }
];

export default function HomePage() {
  const { fetchByLocation } = useStoreProducts();
  const { currentStore } = useLocationStore();
  const [searchParams] = useSearchParams();
  const [topPicks, setTopPicks] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [banners, setBanners] = useState([]);
  const [scrollerBanners, setScrollerBanners] = useState([]);
  const [activeScrollerIndex, setActiveScrollerIndex] = useState(0);
  const [activeGeneralBannerIndex, setActiveGeneralBannerIndex] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(() => window.matchMedia("(max-width: 980px)").matches);
  const [categoryImageBySlug, setCategoryImageBySlug] = useState({});
  const query = (searchParams.get("q") || "").trim().toLowerCase();

  useEffect(() => {
    Promise.all([
      fetchByLocation({ category: "Top Picks" }),
      fetchByLocation(),
      api("/banners"),
      api("/category-images"),
      api("/scroller-banners")
    ])
      .then(([topPicksData, allProductsData, bannerData, categoryImages, scrollerBannerData]) => {
        setTopPicks(topPicksData?.products || []);
        setAllProducts(allProductsData?.products || []);
        setBanners(bannerData);
        setScrollerBanners(scrollerBannerData);
        const map = categoryImages.reduce((acc, item) => {
          acc[item.slug] = item.image;
          return acc;
        }, {});
        setCategoryImageBySlug(map);
      })
      .catch(console.error);
  }, [fetchByLocation]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 980px)");
    const onChange = () => setIsMobileViewport(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!isMobileViewport || banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveGeneralBannerIndex((prev) => (prev + 1) % banners.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [banners.length, isMobileViewport]);

  useEffect(() => {
    if (!isMobileViewport) {
      setActiveGeneralBannerIndex(0);
      return;
    }
    if (!banners.length) setActiveGeneralBannerIndex(0);
    else if (activeGeneralBannerIndex >= banners.length) setActiveGeneralBannerIndex(0);
  }, [banners.length, activeGeneralBannerIndex, isMobileViewport]);

  useEffect(() => {
    if (scrollerBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveScrollerIndex((prev) => (prev + 1) % scrollerBanners.length);
    }, 5600);
    return () => clearInterval(timer);
  }, [scrollerBanners.length]);

  useEffect(() => {
    if (!scrollerBanners.length) setActiveScrollerIndex(0);
    else if (activeScrollerIndex >= scrollerBanners.length) setActiveScrollerIndex(0);
  }, [scrollerBanners.length, activeScrollerIndex]);

  const searchResults = query
    ? allProducts.filter((p) =>
      [p.name, p.description, p.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(query))
    )
    : [];

  return (
    <main className="container">
      <section className="heroGrid">
        {banners.length ? (
          <>
            <div className="generalDesktopGrid">
              {banners.map((b) => (
                <article
                  key={`desktop_${b._id}`}
                  className="bannerCard bannerPromo"
                  style={{
                    backgroundImage: `linear-gradient(100deg, rgba(13, 20, 47, 0.82), rgba(13, 20, 47, 0.22) 58%, rgba(13, 20, 47, 0.06) 100%), url(${b.image})`
                  }}
                >
                  <div className="bannerPromoContent">
                    {b.title ? <h3>{b.title}</h3> : null}
                    {b.subtitle ? <p>{b.subtitle}</p> : null}
                    {b.ctaText ? (
                      <a className="bannerPromoBtn" href={b.ctaLink || "/"}>
                        {b.ctaText}
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>

            <div className="generalMobileCarousel">
              <div className="generalCarouselWrap">
                <div
                  className="generalCarouselTrack"
                  style={{ transform: `translateX(-${activeGeneralBannerIndex * 100}%)` }}
                >
                  {banners.map((b) => (
                    <article
                      key={`mobile_${b._id}`}
                      className="bannerCard bannerPromo generalCarouselSlide"
                      style={{
                        backgroundImage: `linear-gradient(100deg, rgba(13, 20, 47, 0.82), rgba(13, 20, 47, 0.22) 58%, rgba(13, 20, 47, 0.06) 100%), url(${b.image})`
                      }}
                    >
                      <div className="bannerPromoContent">
                        {b.title ? <h3>{b.title}</h3> : null}
                        {b.subtitle ? <p>{b.subtitle}</p> : null}
                        {b.ctaText ? (
                          <a className="bannerPromoBtn" href={b.ctaLink || "/"}>
                            {b.ctaText}
                          </a>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
              {banners.length > 1 ? (
                <div className="generalCarouselDots">
                  {banners.map((banner, idx) => (
                    <button
                      key={banner._id}
                      type="button"
                      className={`scrollerDot ${idx === activeGeneralBannerIndex ? "active" : ""}`}
                      onClick={() => setActiveGeneralBannerIndex(idx)}
                      aria-label={`Go to banner ${idx + 1}`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          </>
        ) : <article className="bannerCard fallback"><h3>Fresh groceries delivered fast</h3><p>Upload banners from admin panel</p></article>}
      </section>

      {query ? (
        <>
          <section className="sectionHead">
            <h2>Search results for "{searchParams.get("q")}"</h2>
          </section>
          <section className="grid">
            {searchResults.map((p) => (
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
          {!searchResults.length ? (
            <section className="menuPlaceholder">
              <p>No matching products found. Try another keyword.</p>
            </section>
          ) : null}
        </>
      ) : (
        <>
          <section className="sectionHead topPicksHeading">
            <h2>Top picks for you</h2>
          </section>

          <section className="grid topPicksGrid">
            {topPicks.map((p) => (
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

          {!topPicks.length && (
            <section className="menuPlaceholder">
              <p>{currentStore ? "No products in Top Picks for your area." : "Set your location to view nearby store inventory."}</p>
            </section>
          )}
        </>
      )}

      {!query ? (
        <section className="mobileCategoryOverview" aria-label="Shop by category">
          {[
            { title: "Fresh", items: FRESH_ITEMS, basePath: "/fresh" },
            { title: "Grocery & Kitchen", items: GROCERY_ITEMS, basePath: "/grocery" },
            { title: "Snacks & Drinks", items: SNACKS_ITEMS, basePath: "/snacks" }
          ].map((group, groupIndex) => (
            <Fragment key={group.title}>
            <section className="mobileCategoryGroup">
              <h2>{group.title}</h2>
              <div className="mobileCategoryGrid">
                {group.items.map((item) => (
                  <Link to={`${group.basePath}/${item.slug}`} className="mobileCategoryTile" key={item.slug}>
                    <img
                      src={categoryImageBySlug[item.slug] || item.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        if (event.currentTarget.src !== item.image) event.currentTarget.src = item.image;
                      }}
                    />
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </section>
            {groupIndex === 1 && scrollerBanners.length ? (
              <section className="mobileCategoryPromo" aria-label="Featured offer">
                <div className="scrollerCarouselWrap">
                  <div
                    className="scrollerCarouselTrack"
                    style={{ transform: `translateX(-${activeScrollerIndex * 100}%)` }}
                  >
                    {scrollerBanners.map((banner) => (
                      <article
                        key={`mobile_feature_${banner._id}`}
                        className="scrollerBannerCard"
                        style={{
                          backgroundImage: `linear-gradient(102deg, rgba(14, 28, 71, 0.74), rgba(14, 28, 71, 0.2) 56%, rgba(14, 28, 71, 0.03) 100%), url(${banner.image})`
                        }}
                      >
                        <div className="scrollerBannerContent">
                          {banner.title ? <h3>{banner.title}</h3> : null}
                          {banner.subtitle ? <p>{banner.subtitle}</p> : null}
                          {banner.ctaText ? <a className="scrollerBannerBtn" href={banner.ctaLink || "/"}>{banner.ctaText}</a> : null}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
            </Fragment>
          ))}
        </section>
      ) : null}

      <section className="freshSection legacyMobileCategorySection">
        <h2>Fresh Items</h2>
        <div className="freshGrid">
          {FRESH_ITEMS.map((item) => (
            <Link key={item.slug} to={`/fresh/${item.slug}`} className="freshCard">
              <img
                src={categoryImageBySlug[item.slug] || item.image}
                alt={item.title}
                onError={(e) => {
                  if (e.currentTarget.src !== item.image) e.currentTarget.src = item.image;
                }}
              />
              <h3>{item.title}</h3>
            </Link>
          ))}
        </div>
      </section>

      <section className="freshSection legacyMobileCategorySection">
        <h2>Grocery & Kitchen</h2>
        <div className="freshGrid">
          {GROCERY_ITEMS.map((item) => (
            <Link key={item.slug} to={`/grocery/${item.slug}`} className="freshCard">
              <img
                src={categoryImageBySlug[item.slug] || item.image}
                alt={item.title}
                onError={(e) => {
                  if (e.currentTarget.src !== item.image) e.currentTarget.src = item.image;
                }}
              />
              <h3>{item.title}</h3>
            </Link>
          ))}
        </div>
      </section>

      <section className="scrollerBannerSection">
        {scrollerBanners.length ? (
          <div className="scrollerCarouselWrap">
            <div
              className="scrollerCarouselTrack"
              style={{ transform: `translateX(-${activeScrollerIndex * 100}%)` }}
            >
              {scrollerBanners.map((banner) => (
                <article
                  key={banner._id}
                  className="scrollerBannerCard"
                  style={{
                    backgroundImage: `linear-gradient(102deg, rgba(14, 28, 71, 0.74), rgba(14, 28, 71, 0.2) 56%, rgba(14, 28, 71, 0.03) 100%), url(${banner.image})`
                  }}
                >
                  <div className="scrollerBannerContent">
                    {banner.title ? <h3>{banner.title}</h3> : null}
                    {banner.subtitle ? <p>{banner.subtitle}</p> : null}
                    {banner.ctaText ? (
                      <a className="scrollerBannerBtn" href={banner.ctaLink || "/"}>
                        {banner.ctaText}
                      </a>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <article className="scrollerFallbackCard">
            <h3>Add scroller banners from admin panel</h3>
            <p>They will auto-slide here in a loop.</p>
          </article>
        )}

        {scrollerBanners.length > 1 ? (
          <div className="scrollerDots">
            {scrollerBanners.map((banner, idx) => (
              <button
                key={banner._id}
                type="button"
                className={`scrollerDot ${idx === activeScrollerIndex ? "active" : ""}`}
                onClick={() => setActiveScrollerIndex(idx)}
                aria-label={`Go to scroller banner ${idx + 1}`}
              />
            ))}
          </div>
        ) : null}
      </section>

      <section className="freshSection legacyMobileCategorySection">
        <h2>Snacks & Drinks</h2>
        <div className="freshGrid">
          {SNACKS_ITEMS.map((item) => (
            <Link key={item.slug} to={`/snacks/${item.slug}`} className="freshCard">
              <img
                src={categoryImageBySlug[item.slug] || item.image}
                alt={item.title}
                onError={(e) => {
                  if (e.currentTarget.src !== item.image) e.currentTarget.src = item.image;
                }}
              />
              <h3>{item.title}</h3>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
