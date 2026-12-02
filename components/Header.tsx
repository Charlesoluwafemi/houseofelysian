
"use client";

import { useState, useEffect } from "react";
import { useCart } from "./CartProvider";
import { useCurrency, type Currency } from "./CurrencyProvider";

const API_BASE_URL =
  process.env.NODE_ENV === "development"
    ? process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
    : "";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

type SearchProduct = {
  id: string;
  name: string;
  slug: string;
  images: {
    image_url: string;
    is_primary: boolean;
    sort_order: number;
  }[];
};

const PROMO_MESSAGES = [
  "DRESS BEAUTIFULLY. FEEL UNFORGETTABLE.",
  "ELEGANCE IN EVERY DETAIL.",
  "YOUR STYLE. YOUR MOMENT. YOUR ELYSIAN.",
  "MADE FOR MOMENTS THAT MATTER.",
];

const CURRENCY_OPTIONS: { value: Currency; label: string }[] = [
  { value: "NGN", label: "🇳🇬 NGN" },
  { value: "USD", label: "🇺🇸 USD" },
  { value: "GBP", label: "🇬🇧 GBP" },
  { value: "EUR", label: "🇪🇺 EUR" },
  { value: "CAD", label: "🇨🇦 CAD" },
  { value: "AUD", label: "🇦🇺 AUD" },
  { value: "GHS", label: "🇬🇭 GHS" },
  { value: "KES", label: "🇰🇪 KES" },
  { value: "ZAR", label: "🇿🇦 ZAR" },
  { value: "XOF", label: "XOF" },
  { value: "XAF", label: "XAF" },
  { value: "INR", label: "🇮🇳 INR" },
  { value: "AED", label: "🇦🇪 AED" },
  { value: "SAR", label: "🇸🇦 SAR" },
  { value: "JPY", label: "🇯🇵 JPY" },
  { value: "CHF", label: "🇨🇭 CHF" },
  { value: "NZD", label: "🇳🇿 NZD" },
  { value: "SGD", label: "🇸🇬 SGD" },
];

const MAIN_LINKS = [
  { name: "HOME", href: "/" },
  { name: "ELYSIAN HOT SALES", href: "/collections/sale" },
  { name: "EXPLORE COLLECTIONS", href: "/collections/all", dropdown: true },
  { name: "ACCESSORIES", href: "/collections/accessories" },
];

const SECONDARY_LINKS = [
  { name: "HOW TO ORDER", href: "/how-to-order" },
  { name: "JOURNAL", href: "/blog", dropdown: true },
];

function BrandLogo() {
  return (
    <a
      href="/"
      aria-label="House Of Elysian home"
      className="flex items-center justify-center rounded-full"
    >
     <div className="flex items-center justify-center">
  <img
    src="/logo/logo.png"
    alt="House Of Elysian"
    width={1536}
    height={1024}
    className="
      block
      w-[180px]
      sm:w-[240px]
      lg:w-[300px]
      h-auto
      max-w-full
      object-contain
    "
  />
</div>
    </a>
  );
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [promoIndex, setPromoIndex] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const { itemCount } = useCart();
  const { currency, setCurrency } = useCurrency();

  // Rotate promotional messages
  useEffect(() => {
    const timer = setInterval(() => {
      setPromoIndex((prev) => (prev + 1) % PROMO_MESSAGES.length);
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  // Product search
  useEffect(() => {
    const query = searchQuery.trim();

    if (!searchOpen || query.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/products?search=${encodeURIComponent(query)}&limit=6`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Search failed: ${response.status}`);
        }

        const data: SearchProduct[] = await response.json();

        setSearchResults(Array.isArray(data) ? data : []);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Product search error:", error);
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearchLoading(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchOpen]);

  // Load categories
  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/categories`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Categories request failed: ${response.status}`);
        }

        const data: Category[] = await response.json();

        if (Array.isArray(data)) {
          setCategories(
            data.filter(
              (category) =>
                category.is_active && category.slug !== "hair-tools"
            )
          );
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          console.error("Unable to load categories:", error);
        }
      }
    }

    loadCategories();

    return () => controller.abort();
  }, []);

  const iconClass =
    "flex items-center justify-center text-[#D6B477] hover:text-[#FFF8EF] transition-colors";

  const currencySelectClass =
    "border border-[#D6B477]/70 rounded-md px-2 py-2 text-sm text-[#D6B477] bg-[#4B2E1E] outline-none cursor-pointer focus:border-[#D6B477]";

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  };

  return (
    <header className="sticky top-0 lg:static z-50 w-full bg-[#4B2E1E] shadow-md shadow-black/20">

      {/* BRAND SECTION */}
      <div className="relative flex flex-col items-center bg-[#4B2E1E] pt-2 pb-2 px-3">

        {/* Desktop currency selector */}
        <div className="hidden lg:flex absolute left-8 top-1/2 -translate-y-1/2 items-center z-20">
          <select
            id="currency-selector-desktop"
            name="currency-desktop"
            autoComplete="off"
            aria-label="Select currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            className={currencySelectClass}
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-[#FFF8EF] text-[#4B2E1E]"
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile menu and currency selector */}
        <div className="absolute left-3 top-4 flex lg:hidden items-center gap-2 z-20">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className={`${iconClass} bg-[#D6B477]/10 border border-[#D6B477]/40 rounded-md p-2`}
          >
            {menuOpen ? (
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            )}
          </button>

          <select
            id="currency-selector-mobile"
            name="currency-mobile"
            autoComplete="off"
            aria-label="Select currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
            className="max-w-[83px] bg-[#4B2E1E] border border-[#D6B477]/70 rounded-md px-1 py-2 text-[10px] sm:text-xs text-[#D6B477] outline-none"
          >
            {CURRENCY_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-[#FFF8EF] text-[#4B2E1E]"
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Right side icons */}
        <div className="absolute right-3 sm:right-6 lg:right-8 top-4 flex items-center gap-2 sm:gap-5 lg:gap-7 z-20">

          {/* Account */}
          <a
            href="/account"
            aria-label="My account"
            className={iconClass}
          >
            <svg
              width="29"
              height="29"
              className="sm:w-[34px] sm:h-[34px] lg:w-[38px] lg:h-[38px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="7" r="4" />
              <path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
            </svg>
          </a>

          {/* Search */}
          <div className="relative flex items-center gap-2">

            {searchOpen && (
              <input
                id="product-search"
                name="product-search"
                type="search"
                autoComplete="off"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") closeSearch();
                }}
                placeholder="Search collection..."
                aria-label="Search products"
                className="absolute right-full mr-2 w-[125px] sm:w-[180px] lg:w-[210px] border border-[#D6B477] rounded-sm px-3 py-2 text-xs sm:text-sm text-[#D6B477] outline-none bg-[#4B2E1E] placeholder:text-[#D6B477]/70"
              />
            )}

            <button
              type="button"
              aria-label={searchOpen ? "Close search" : "Search products"}
              aria-expanded={searchOpen}
              onClick={() => {
                if (searchOpen) {
                  closeSearch();
                } else {
                  setSearchOpen(true);
                }
              }}
              className={`${iconClass} bg-[#D6B477]/10 border border-[#D6B477]/30 rounded-md p-1.5 sm:p-2`}
            >
              {searchOpen ? (
                <svg
                  width="25"
                  height="25"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg
                  width="27"
                  height="27"
                  className="sm:w-[30px] sm:h-[30px]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="10.8" cy="10.8" r="7.2" />
                  <path d="m16 16 5 5" />
                </svg>
              )}
            </button>

            {/* Search suggestions */}
            {searchOpen && searchQuery.trim().length >= 2 && (
              <div className="absolute top-full right-0 mt-3 w-[88vw] max-w-[360px] bg-[#4B2E1E] shadow-xl border border-[#D6B477]/50 rounded-sm z-[100] overflow-hidden">

                {searchLoading ? (
                  <p className="px-4 py-5 text-sm text-[#D6B477] text-center">
                    Searching collection...
                  </p>
                ) : searchResults.length > 0 ? (
                  <div>
                    <p className="px-4 py-3 text-[10px] font-bold tracking-widest text-[#D6B477] border-b border-[#D6B477]/30">
                      COLLECTION RESULTS
                    </p>

                    {searchResults.map((product) => {
                      const primaryImage =
                        product.images?.find((image) => image.is_primary) ??
                        [...(product.images ?? [])].sort(
                          (a, b) => a.sort_order - b.sort_order
                        )[0];

                      return (
                        <a
                          key={product.id}
                          href={`/products/${product.slug}`}
                          onClick={closeSearch}
                          className="flex items-center gap-3 px-4 py-3 border-b border-[#D6B477]/20 hover:bg-[#0B3D2E] transition-colors"
                        >
                          {primaryImage && (
                            <img
                              src={primaryImage.image_url}
                              alt={product.name}
                              width={192}
                              height={224}
                              loading="lazy"
                              decoding="async"
                              className="w-12 h-14 object-cover rounded-sm"
                            />
                          )}

                          <span className="text-xs sm:text-sm font-semibold text-[#FFF8EF]">
                            {product.name}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <p className="px-4 py-5 text-sm text-[#D6B477] text-center">
                    No matching pieces found.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Shopping bag */}
          <a
            href="/cart"
            aria-label={`Shopping bag, ${itemCount} items`}
            className={`${iconClass} relative`}
          >
            <svg
              width="26"
              height="26"
              className="sm:w-[29px] sm:h-[29px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 8h14l1 13H4L5 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
            </svg>

            {itemCount > 0 && (
              <span className="absolute -top-2 -right-2 min-w-[19px] h-[19px] px-1 rounded-full bg-[#D6B477] text-[#4B2E1E] text-[10px] font-bold flex items-center justify-center">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </a>
        </div>

        {/* Centered brand logo */}
        <BrandLogo />

        {/* Promotional message */}
        <div className="flex items-center justify-center px-2 pt-1 pb-0">
          <p className="promo-luxury-text font-sans font-medium not-italic tracking-[0.12em] text-[10px] sm:text-[13px] lg:text-[15px] text-[#D6B477] text-center uppercase">
            {PROMO_MESSAGES[promoIndex]}
          </p>
        </div>
      </div>

      {/* DESKTOP NAVIGATION */}
      <div className="hidden lg:block bg-[#4B2E1E]">

        <nav className="flex items-center justify-between gap-4 px-6 xl:px-12 py-4 bg-[#4B2E1E] font-bold uppercase text-[13px] xl:text-[15px] border-b border-[#D6B477]/30">

          {MAIN_LINKS.map((link) =>
            link.name === "EXPLORE COLLECTIONS" ? (
              <div key={link.name} className="relative group">

                <a
                  href={link.href}
                  style={{ color: "#D6B477" }}
                  className="whitespace-nowrap hover:!text-[#D6B477] transition-colors"
                >
                  {link.name}
                  <span className="ml-3 text-xs">⌄</span>
                </a>

                <div className="absolute left-0 top-full pt-4 hidden group-hover:block group-focus-within:block z-50">
                  <div className="bg-[#4B2E1E] min-w-[230px] max-h-[420px] overflow-y-auto shadow-xl border border-[#D6B477]/50 py-2">

                    {categories.map((category) => (
                      <a
                        key={category.id}
                        href={`/collections/${category.slug}`}
                        style={{ color: "#D6B477" }}
                        className="block px-5 py-3 text-xs font-semibold tracking-wide hover:!bg-[#0B3D2E] hover:!text-[#D6B477] transition-colors"
                      >
                        {category.name.toUpperCase()}
                      </a>
                    ))}

                    {categories.length === 0 && (
                      <p className="px-5 py-3 text-xs text-[#D6B477] normal-case">
                        No collections available.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <a
                key={link.name}
                href={link.href}
                style={{ color: "#D6B477" }}
                className={`whitespace-nowrap hover:!text-[#D6B477] transition-colors ${
                  link.name === "HOME"
                    ? "underline underline-offset-4 decoration-[#D6B477]"
                    : ""
                }`}
              >
                {link.name}
              </a>
            )
          )}
        </nav>

        <nav className="flex items-center justify-center gap-16 py-4 bg-[#4B2E1E] font-bold uppercase text-[13px] xl:text-[15px]">

          {SECONDARY_LINKS.map((link) => (
            <a
              key={link.name}
              href={link.href}
              style={{ color: "#D6B477" }}
              className="whitespace-nowrap hover:!text-[#D6B477] transition-colors"
            >
              {link.name}
              {link.dropdown && <span className="ml-3 text-xs">⌄</span>}
            </a>
          ))}
        </nav>
      </div>

      {/* MOBILE / TABLET NAVIGATION */}
      {menuOpen && (
        <div className="lg:hidden absolute top-full left-0 w-full bg-[#4B2E1E] shadow-xl border-t border-[#D6B477]/40 z-50">

          <nav className="flex flex-col px-5 py-2">

            {MAIN_LINKS.map((link) =>
              link.name === "EXPLORE COLLECTIONS" ? (
                <div key={link.name} className="border-b border-[#D6B477]/30">

                  <div className="flex items-center justify-between">

                    <a
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex-1 py-4 text-[#D6B477] font-bold text-xs tracking-widest"
                    >
                      EXPLORE COLLECTIONS
                    </a>

                    <button
                      type="button"
                      aria-label="Toggle collection categories"
                      aria-expanded={categoriesOpen}
                      onClick={() => setCategoriesOpen(!categoriesOpen)}
                      className="px-4 py-4 text-[#D6B477] bg-[#D6B477]/10 rounded-md"
                    >
                      {categoriesOpen ? "⌃" : "⌄"}
                    </button>
                  </div>

                  {categoriesOpen && (
                    <div className="pb-3 pl-4">

                      {categories.map((category) => (
                        <a
                          key={category.id}
                          href={`/collections/${category.slug}`}
                          onClick={() => {
                            setMenuOpen(false);
                            setCategoriesOpen(false);
                          }}
                          className="block py-3 text-xs font-semibold tracking-wider text-[#D6B477] hover:text-[#FFF8EF] transition-colors"
                        >
                          {category.name.toUpperCase()}
                        </a>
                      ))}

                      {categories.length === 0 && (
                        <p className="py-3 text-xs text-[#D6B477]">
                          No collections available.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="py-4 border-b border-[#D6B477]/30 text-[#D6B477] font-bold text-xs tracking-widest hover:text-[#FFF8EF] transition-colors"
                >
                  {link.name}
                </a>
              )
            )}

            {SECONDARY_LINKS.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-4 border-b border-[#D6B477]/30 text-[#D6B477] font-bold text-xs tracking-widest flex items-center justify-between hover:text-[#FFF8EF] transition-colors"
              >
                {link.name}
                {link.dropdown && <span>⌄</span>}
              </a>
            ))}

            <a
              href="/account"
              onClick={() => setMenuOpen(false)}
              className="py-4 text-[#D6B477] font-bold text-xs tracking-widest hover:text-[#FFF8EF] transition-colors"
            >
              MY ACCOUNT / SIGN IN
            </a>

          </nav>
        </div>
      )}

      {/* PROMOTIONAL TEXT ANIMATION */}
      <style jsx>{`
        .promo-luxury-text {
          font-family:
            "Didot",
            "Bodoni 72",
            "Bodoni MT",
            "Georgia",
            "Times New Roman",
            serif;

          font-weight: 600;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
          animation: promoFade 3.5s ease-in-out;
        }

        @keyframes promoFade {
          0% {
            opacity: 0;
            transform: translateY(5px);
          }

          15%,
          85% {
            opacity: 1;
            transform: translateY(0);
          }

          100% {
            opacity: 0;
            transform: translateY(-5px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .promo-luxury-text {
            animation: none;
          }
        }
      `}</style>

    </header>
  );
}
