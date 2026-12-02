"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Product } from "../lib/sanity";
import { useCurrency } from "./CurrencyProvider";

const startingOrderCounts = [12, 18, 15, 20, 10, 17, 13, 19, 16, 14];

export default function ProductGrid({
  products,
  title,
  showSocialProof = true,
  imageFit = "cover",
}: {
  products: Product[];
  title?: string;
  showSocialProof?: boolean;
  imageFit?: "cover" | "contain";
}) {
  const { formatPrice } = useCurrency();

  const [zoomImage, setZoomImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  const [zoomLevel, setZoomLevel] = useState(1);

  function openZoom(src: string, alt: string) {
    setZoomImage({ src, alt });
    setZoomLevel(1);
  }

  function closeZoom() {
    setZoomImage(null);
    setZoomLevel(1);
  }

  useEffect(() => {
    if (!zoomImage) return;

    const previousOverflow = document.body.style.overflow;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setZoomImage(null);
        setZoomLevel(1);
      }

      if (event.key === "+" || event.key === "=") {
        setZoomLevel((level) => Math.min(level + 0.25, 3));
      }

      if (event.key === "-") {
        setZoomLevel((level) => Math.max(level - 0.25, 1));
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [zoomImage]);

  return (
    <section className="w-full bg-[#4B2E1E]">
      {title && (
        <div className="relative z-10 w-full bg-[#4B2E1E] px-4 py-5 text-center border-b border-[#D6B477]/30">
          <h2 className="text-lg font-semibold tracking-[0.12em] text-[#D6B477] sm:text-xl md:text-2xl lg:text-3xl">
            {title}
          </h2>

          <div className="mx-auto mt-2 h-1 w-12 rounded-full bg-[#D6B477]" />
        </div>
      )}

      <div className="relative z-0 bg-[#4B2E1E] px-3 pt-4 pb-7 sm:px-5 md:px-10 md:pb-10">
        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-4 md:gap-x-7 md:gap-y-10">
          {products.map((product, index) => (
            <article
              key={product.id ?? `${product.title}-${index}`}
              className="group min-w-0"
            >
              <div className="block min-w-0">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-[#FFF8EF]">
                  {imageFit === "contain" ? (
                    <button
                      type="button"
                      onClick={() => openZoom(product.imageUrl, product.title)}
                      aria-label={`View full image of ${product.title}`}
                      className="block h-full w-full cursor-pointer !bg-[#FFF8EF] !text-[#4B2E1E]"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-contain p-1 transition-transform duration-300 hover:scale-110"
                      />
                    </button>
                  ) : (
                    <Link
                      href={
                        product.slug
                          ? `/products/${product.slug}`
                          : "/collections/all"
                      }
                      className="block h-full w-full"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                  )}

                  {product.isSale &&
                    product.oldPrice &&
                    product.oldPrice > product.price && (
                      <span className="pointer-events-none absolute left-2 top-2 bg-[#D6B477] px-2.5 py-1.5 text-[10px] font-bold tracking-wide text-[#4B2E1E] sm:text-xs">
                        {Math.round(
                          ((product.oldPrice - product.price) /
                            product.oldPrice) *
                            100
                        )}
                        % OFF
                      </span>
                    )}

                  {product.inStock === false ||
                  (product.stockQuantity !== undefined &&
                    product.stockQuantity <= 0) ? (
                    <span className="pointer-events-none absolute right-2 top-2 bg-[#0B3D2E] px-2 py-1 text-[10px] font-semibold text-[#FFF8EF] sm:text-xs">
                      OUT OF STOCK
                    </span>
                  ) : (
                    product.stockQuantity !== undefined &&
                    product.stockQuantity > 0 && (
                      <span className="pointer-events-none absolute right-2 top-2 bg-[#0B3D2E] px-2 py-1 text-[10px] font-semibold text-[#FFF8EF] sm:text-xs">
                        ONLY {product.stockQuantity} LEFT
                      </span>
                    )
                  )}

                  {imageFit === "contain" && (
                    <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-[#D6B477] p-2 text-[#4B2E1E] shadow-sm">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.35-4.35M11 8v6M8 11h6" />
                      </svg>
                    </span>
                  )}
                </div>

                <Link
                  href={
                    product.slug
                      ? `/products/${product.slug}`
                      : "/collections/all"
                  }
                  className="block"
                >
                  <div className="pt-3">
                    <h3 className="min-h-[38px] line-clamp-2 text-[13px] font-medium leading-snug text-[#FFF8EF] sm:text-sm md:text-base">
                      {product.title}
                    </h3>

                    {product.shortDescription && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#FFF8EF]/80 sm:text-sm">
                        {product.shortDescription}
                      </p>
                    )}

                    {showSocialProof && (
                      <div className="mt-2 flex items-center gap-2 text-xs sm:text-sm">
                        <span className="text-base tracking-wide text-[#D6B477] sm:text-lg">
                          ★★★★★
                        </span>

                        <span className="text-[#FFF8EF]">
                          (
                          {product.ordersCount ??
                            startingOrderCounts[
                              index % startingOrderCounts.length
                            ]}
                          )
                        </span>
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-bold text-[#D6B477] sm:text-base md:text-lg">
                        {formatPrice(product.price)}
                      </span>

                      {product.oldPrice && (
                        <span className="text-xs text-[#FFF8EF]/70 line-through sm:text-sm">
                          {formatPrice(product.oldPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      {zoomImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 sm:p-6"
          onClick={closeZoom}
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
        >
          <button
            type="button"
            onClick={closeZoom}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full !bg-[#D6B477] !text-[#4B2E1E] text-2xl shadow-lg hover:!bg-[#0B3D2E] hover:!text-[#D6B477]"
          >
            &times;
          </button>

          <div
            className="flex max-h-full max-w-full flex-col items-center gap-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setZoomLevel((level) => Math.max(level - 0.25, 1))
                }
                disabled={zoomLevel <= 1}
                className="h-10 w-10 rounded-full !bg-[#D6B477] !text-[#4B2E1E] text-xl font-semibold disabled:opacity-40 hover:!bg-[#0B3D2E] hover:!text-[#D6B477]"
                aria-label="Zoom out"
              >
                −
              </button>

              <span className="min-w-16 text-center text-sm font-medium text-[#D6B477]">
                {Math.round(zoomLevel * 100)}%
              </span>

              <button
                type="button"
                onClick={() =>
                  setZoomLevel((level) => Math.min(level + 0.25, 3))
                }
                disabled={zoomLevel >= 3}
                className="h-10 w-10 rounded-full !bg-[#D6B477] !text-[#4B2E1E] text-xl font-semibold disabled:opacity-40 hover:!bg-[#0B3D2E] hover:!text-[#D6B477]"
                aria-label="Zoom in"
              >
                +
              </button>

              <button
                type="button"
                onClick={() => setZoomLevel(1)}
                className="rounded-full !bg-[#D6B477] !text-[#4B2E1E] px-4 py-2 text-xs font-semibold hover:!bg-[#0B3D2E] hover:!text-[#D6B477]"
              >
                RESET
              </button>
            </div>

            <div className="max-h-[78vh] max-w-[95vw] overflow-auto">
              <img
                src={zoomImage.src}
                alt={zoomImage.alt}
                draggable={false}
                style={{
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: "center center",
                  transition: "transform 200ms ease",
                }}
                className="block h-auto w-auto max-h-[78vh] max-w-[95vw] object-contain"
              />
            </div>

            <p className="text-center text-xs text-[#FFF8EF]">
              {zoomImage.alt}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
