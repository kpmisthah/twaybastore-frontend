import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import BASE_URL from "../../api/config";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getDisplayPrice, formatPrice } from "../../utils/priceUtils";
import ChristmasBadge from "../../components/ChristmasBadge";

// Christmas Mega Sale — every product ticked "Show in Christmas Page" in the admin.
// Red and white: a red header with twinkling lights and falling snow, an "up to X% off" badge worked
// out from the products, filter chips (price, category) with sorting, candy-cane cards centred on the
// page, and a closing strip with snow and links.

const SKELETON_COUNT = 10;
const PRICE_STEPS = [25, 50, 100];

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "discount", label: "Biggest discount" },
];

// Scoped animation names (xm-…) so nothing else on the site is affected.
const STYLES = `
@keyframes xm-twinkle { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.85); } }
@keyframes xm-fall { from { top: -6%; } to { top: 104%; } }
@keyframes xm-sway { from { transform: translateX(-12px); } to { transform: translateX(12px); } }
.xm-bulb { animation: xm-twinkle 1.6s ease-in-out infinite; }
.xm-flake { position: absolute; top: -6%; border-radius: 9999px; background: #fff; animation: xm-fall linear infinite, xm-sway ease-in-out infinite alternate; }
@media (prefers-reduced-motion: reduce) { .xm-bulb, .xm-flake { animation: none; } }
`;

const BULB_COLOURS = ["#ffd54a", "#ffffff", "#7dff9b", "#8fd3ff"];

// Same widths as a 2 / 3 / 4 / 6-column grid, but centred, so one or two cards sit in the middle.
// (gap-5 on phones, gap-6 from 640px up.)
const CARD_WIDTH =
  "w-[calc((100%_-_1.25rem)/2)] sm:w-[calc((100%_-_1.5rem)/2)] md:w-[calc((100%_-_3rem)/3)] lg:w-[calc((100%_-_4.5rem)/4)] xl:w-[calc((100%_-_7.5rem)/6)]";

/** A string of twinkling lights along the top of the header. */
function Lights() {
  const bulbs = Array.from({ length: 30 });
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10" aria-hidden="true">
      <div className="h-[3px] bg-red-950/60" />
      <div className="flex justify-between px-1 sm:px-3">
        {bulbs.map((_, i) => {
          const colour = BULB_COLOURS[i % BULB_COLOURS.length];
          return (
            <span
              key={i}
              className={`xm-bulb block h-3.5 w-2.5 rounded-b-full ${i % 2 ? "hidden sm:block" : ""}`}
              style={{ background: colour, boxShadow: `0 0 10px 3px ${colour}`, animationDelay: `${(i % 7) * 0.22}s` }}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Soft falling snow over a red area (fewer flakes on phones). The parent must be relative + overflow-hidden. */
function Snow() {
  const flakes = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const size = 3 + ((i * 5) % 6);
        return {
          left: `${(i * 29 + 7) % 100}%`,
          size,
          opacity: 0.55 + ((i * 7) % 4) * 0.1,
          fall: 7 + ((i * 3) % 9),
          sway: 2.5 + ((i * 2) % 4),
          delay: -((i * 1.3) % 12),
        };
      }),
    []
  );
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className={`xm-flake ${i % 2 ? "hidden sm:block" : ""}`}
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.fall}s, ${f.sway}s`,
            animationDelay: `${f.delay}s, ${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

function SkeletonProduct() {
  return (
    <div className="bg-white border border-red-100 rounded-xl overflow-hidden animate-pulse flex flex-col w-full">
      <div className="w-full h-[200px] sm:h-[210px] flex items-center justify-center bg-red-50">
        <div className="h-[90px] w-[90px] sm:h-[110px] sm:w-[110px] bg-red-100 rounded-xl" />
      </div>
      <div className="flex-1 flex flex-col px-4 pt-3 pb-4">
        <div className="h-4 w-3/4 bg-red-100 rounded mb-2" />
        <div className="h-3 w-2/3 bg-red-50 rounded mb-2" />
        <div className="mt-auto">
          <div className="h-5 w-16 bg-red-100 rounded mb-1" />
          <div className="h-3 w-12 bg-red-50 rounded" />
        </div>
      </div>
    </div>
  );
}

/** Total stock of a product: its variants' stock, or the product's own. */
const stockOf = (prod) =>
  prod.variants?.length
    ? prod.variants.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0)
    : prod.stock || 0;

const priceOf = (prod) => Number(getDisplayPrice(prod).price) || 0;

/** Soft white dots, used on the red areas. */
const DOTS = {
  backgroundImage:
    "radial-gradient(circle, rgba(255,255,255,0.5) 1.5px, transparent 2px), radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1.5px)",
  backgroundSize: "46px 46px, 28px 28px",
  backgroundPosition: "0 0, 14px 20px",
};

/** Faint red snowflake dots on the light page background. */
const PAGE_BG = {
  backgroundImage:
    "radial-gradient(circle, rgba(220,38,38,0.10) 1.5px, transparent 2px), linear-gradient(to bottom, #ffffff 0%, #fff5f5 45%, #ffffff 100%)",
  backgroundSize: "44px 44px, auto",
};

/** White scallops along an edge of a red area. */
const edge = (colour) => ({
  backgroundImage: "radial-gradient(circle at 10px 0, #ffffff 9px, transparent 10px)",
  backgroundSize: "20px 12px",
  backgroundRepeat: "repeat-x",
  backgroundColor: colour,
});

/** Thin red-and-white "candy cane" stripe along the top of a card. */
const CANDY = { background: "repeating-linear-gradient(45deg, #dc2626 0 8px, #ffffff 8px 16px)" };

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-red-600 border-red-600 text-white shadow"
          : "bg-white border-red-200 text-red-700 hover:bg-red-50 hover:border-red-400"
      }`}
    >
      {children}
    </button>
  );
}

const Christmas = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [maxPrice, setMaxPrice] = useState(null); // null = any price
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("featured");
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${BASE_URL}products?christmasOffer=true&limit=1000`)
      .then((res) => {
        const productsData = res.data.products || res.data;
        const data = Array.isArray(productsData) ? productsData : [];
        // Filtered here too, so this also works on a backend without the christmasOffer filter.
        setProducts(data.filter((p) => p.christmasOffer === true));
      })
      .catch((error) => {
        console.error("Failed to fetch Christmas products:", error);
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleProductClick = async (id) => {
    try {
      await axios.patch(`${BASE_URL}products/${id}/click`);
    } catch (err) {
      console.error("Click count update failed:", err);
    }
  };

  // Same as the home page deals: the first colour/size goes in the cart.
  const handleAddToCart = (product) => {
    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const variant = product?.variants?.[0] || null;
    const cartKey = variant
      ? product._id + "_" + (variant.color || "default") + "_" + (variant.dimensions || "")
      : product._id;

    const stock = variant ? variant.stock || 0 : product.stock || 0;
    if (stock <= 0) return toast("Out of stock!");

    const existing = cart.find((item) => item.cartKey === cartKey);
    if (existing) {
      if (existing.qty + 1 > stock) return toast("Cannot add more than available stock.");
      existing.qty += 1;
    } else {
      cart.push({
        _id: product._id,
        name: product.name,
        price: variant ? variant.price ?? product.price : product.price,
        realPrice: variant ? variant.realPrice ?? product.realPrice : product.realPrice,
        discount: variant ? variant.discount ?? product.discount : product.discount,
        color: variant?.color || "",
        dimensions: variant?.dimensions || "",
        image: variant?.images?.[0] || product.images?.[0],
        qty: 1,
        cartKey,
      });
    }
    localStorage.setItem("cart", JSON.stringify(cart));
    navigate("/carts");
  };

  // "Up to X% off": the highest Discount % set on these products in the admin.
  const maxDiscount = useMemo(
    () => Math.round(Math.max(0, ...products.map((p) => Number(p.discount) || 0))),
    [products]
  );

  // Price chips only appear when they would actually narrow the list.
  const priceSteps = useMemo(
    () =>
      PRICE_STEPS.filter((step) => {
        const under = products.filter((p) => priceOf(p) <= step).length;
        return under > 0 && under < products.length;
      }),
    [products]
  );
  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products]
  );

  const visible = useMemo(() => {
    const list = products.filter(
      (p) => (maxPrice === null || priceOf(p) <= maxPrice) && (!category || p.category === category)
    );
    if (sort === "price-asc") list.sort((a, b) => priceOf(a) - priceOf(b));
    else if (sort === "price-desc") list.sort((a, b) => priceOf(b) - priceOf(a));
    else if (sort === "discount") list.sort((a, b) => (Number(b.discount) || 0) - (Number(a.discount) || 0));
    return list;
  }, [products, maxPrice, category, sort]);

  const filtering = maxPrice !== null || category !== "";
  const reset = () => {
    setMaxPrice(null);
    setCategory("");
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <style>{STYLES}</style>

      {/* HEADER — red, with twinkling lights and falling snow */}
      <header className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-600 to-red-700 px-5 py-12 text-center text-white md:py-16">
        <div className="absolute inset-0 opacity-60" style={DOTS} aria-hidden="true" />
        <Lights />
        <Snow />
        <div className="relative z-20">
          <h1 className="text-3xl font-extrabold uppercase tracking-[0.15em] md:text-5xl">Christmas Mega Sale</h1>
          <p className="mt-3 text-sm font-medium text-red-50 md:text-base">
            Festive deals on gifts for everyone — while stock lasts.
          </p>
        </div>
      </header>
      {/* White "snow" edge under the header */}
      <div className="h-3" style={edge("#b91c1c")} aria-hidden="true" />

      {/* OFFER BADGE — pulled up so it sits across the edge of the header */}
      {!loading && maxDiscount > 0 && (
        <div className="relative z-20 -mt-7 px-5 text-center">
          <p className="inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-red-700 via-red-600 to-red-700 px-6 py-2.5 text-white shadow-xl ring-4 ring-white">
            <span aria-hidden="true">🎁</span>
            <span className="text-xs font-semibold uppercase tracking-widest sm:text-sm">Up to</span>
            <span className="text-2xl font-extrabold leading-none sm:text-3xl">{maxDiscount}% OFF</span>
            <span aria-hidden="true">🎄</span>
          </p>
        </div>
      )}

      <div id="christmas-products" className="scroll-mt-4" style={PAGE_BG}>
        <div className="mx-auto max-w-[1800px] px-5 pb-12 pt-8 md:px-6">
          {/* HEADING */}
          {!loading && products.length > 0 && (
            <div className="mb-6 flex items-center justify-center gap-4">
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-red-300 sm:w-24" aria-hidden="true" />
              <div className="text-center">
                <h2 className="text-xl font-extrabold tracking-wide text-red-700 sm:text-2xl">Our Christmas Picks</h2>
                <p className="text-xs text-gray-500">
                  {products.length} offer{products.length === 1 ? "" : "s"}
                </p>
              </div>
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-red-300 sm:w-24" aria-hidden="true" />
            </div>
          )}

          {/* FILTERS */}
          {!loading && products.length > 1 && (
            <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-100 bg-white/90 p-3 shadow-sm md:flex-row md:items-center md:justify-between">
              <div className="flex gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
                <Chip active={!filtering} onClick={reset}>
                  All
                </Chip>
                {priceSteps.map((step) => (
                  <Chip key={step} active={maxPrice === step} onClick={() => setMaxPrice(maxPrice === step ? null : step)}>
                    Under €{step}
                  </Chip>
                ))}
                {categories.length > 1 &&
                  categories.map((c) => (
                    <Chip key={c} active={category === c} onClick={() => setCategory(category === c ? "" : c)}>
                      {c}
                    </Chip>
                  ))}
              </div>
              <label className="flex shrink-0 items-center gap-2 text-sm text-gray-600">
                Sort
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 focus:border-red-500 focus:outline-none"
                >
                  {SORTS.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          {!loading && filtering && products.length > 0 && (
            <p className="mb-4 text-center text-sm text-gray-500">
              Showing {visible.length} of {products.length} offers
            </p>
          )}

          {/* CARDS */}
          <div className="flex flex-wrap justify-center gap-5 sm:gap-6">
            {loading
              ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                  <div key={i} className={CARD_WIDTH}>
                    <SkeletonProduct />
                  </div>
                ))
              : visible.map((prod) => {
                  const { price, realPrice } = getDisplayPrice(prod);
                  const soldOut = stockOf(prod) === 0;
                  const save = realPrice && Number(realPrice) > Number(price) ? Number(realPrice) - Number(price) : 0;
                  return (
                    <div
                      key={prod._id}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 border-red-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-red-600 hover:shadow-[0_8px_24px_rgba(220,38,38,0.28)] ${CARD_WIDTH}`}
                    >
                      <div className="h-1.5 w-full" style={CANDY} aria-hidden="true" />

                      {/* PRODUCT IMAGE */}
                      <Link
                        to={`/product/${prod._id}`}
                        onClick={() => handleProductClick(prod._id)}
                        className="relative flex h-[200px] w-full items-center justify-center sm:h-[210px]"
                        style={{ background: "radial-gradient(circle at 50% 45%, #ffffff 30%, #fde8e8 100%)" }}
                      >
                        <img
                          src={prod.images?.[0] || "/default-product.png"}
                          alt={prod.name}
                          className="max-h-[190px] w-full object-contain transition group-hover:scale-105"
                          loading="lazy"
                        />
                        <ChristmasBadge band />
                        {prod.discount > 0 && (
                          <span className="absolute left-2 top-2 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-center text-[12px] font-extrabold leading-none text-white shadow-lg ring-2 ring-white">
                            -{Math.round(prod.discount)}%
                          </span>
                        )}
                      </Link>

                      {/* PRODUCT CONTENT */}
                      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
                        <h3 className="mb-1 line-clamp-2 min-h-[44px] text-base font-bold leading-snug">{prod.name}</h3>
                        <p className="mb-2 line-clamp-2 min-h-[32px] text-xs text-gray-500">{prod.description}</p>

                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-extrabold text-red-600">{formatPrice(price)}</span>
                          {save > 0 && <span className="text-xs text-gray-400 line-through">{formatPrice(realPrice)}</span>}
                        </div>
                        <div className="mb-2 mt-1 min-h-[24px]">
                          {save > 0 && (
                            <span className="inline-block rounded-full border border-red-100 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              You save {formatPrice(save)}
                            </span>
                          )}
                        </div>
                        <div className="mb-3 text-xs font-semibold text-gray-500">{prod.category}</div>

                        {/* ACTION BUTTON */}
                        <div className="mt-auto flex flex-col gap-2">
                          {soldOut ? (
                            <button className="cursor-not-allowed rounded-lg bg-gray-200 py-2.5 text-sm font-semibold text-gray-500">
                              Sold Out
                            </button>
                          ) : (
                            <button
                              onClick={() => handleAddToCart(prod)}
                              className="rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
                            >
                              🎁 Add to Cart
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
          </div>

          {/* EMPTY STATES */}
          {!loading && products.length === 0 && (
            <div className="flex h-[250px] items-center justify-center">
              <div className="mt-12 text-center text-lg text-gray-500">No Christmas deals available right now.</div>
            </div>
          )}
          {!loading && products.length > 0 && visible.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-lg text-gray-500">No offers match these filters.</p>
              <button
                type="button"
                onClick={reset}
                className="mt-4 rounded-full bg-red-600 px-6 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Show all offers
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CLOSING STRIP — snowy edge on top, snow falling, links */}
      {!loading && (
        <>
          <div className="h-3" style={edge("#991b1b")} aria-hidden="true" />
          <section className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-600 to-red-700 px-5 py-8 text-center text-white md:py-12">
            <div className="absolute inset-0 opacity-60" style={DOTS} aria-hidden="true" />
            <Snow />
            <div className="relative z-20">
              <p className="flex items-center justify-center gap-3 text-2xl font-extrabold tracking-wide md:text-4xl">
                <span aria-hidden="true">🎁</span>
                Merry Christmas
                <span aria-hidden="true">🎁</span>
              </p>
              <p className="mt-2 text-sm text-red-50 md:text-base">Thank you for shopping with Twayba this festive season.</p>

              {categories.length > 0 && (
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-red-100">Keep shopping</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {categories.map((c) => (
                      <Link
                        key={c}
                        to={`/products?category=${encodeURIComponent(c)}`}
                        className="rounded-full border border-white/60 bg-white/10 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-white hover:text-red-700"
                      >
                        {c}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  to="/products"
                  className="rounded-full bg-white px-6 py-2.5 text-sm font-bold text-red-700 shadow hover:bg-red-50"
                >
                  Continue shopping →
                </Link>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="rounded-full border border-white px-6 py-2.5 text-sm font-bold text-white hover:bg-white/15"
                >
                  ↑ Back to top
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default Christmas;
