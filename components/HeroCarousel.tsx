
"use client";

import { useState, useEffect } from "react";

type Banner = {
  id: string;
  title?: string;
  subtitle?: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  mobileImageUrl?: string;
};

export default function HeroCarousel({
  banners,
}: {
  banners: Banner[];
}) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;

    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [banners.length]);

  if (!banners.length) return null;

  return (
    <section className="relative block w-full max-w-full overflow-hidden bg-[#4B2E1E] leading-[0]">
      {/* Banner slides */}
      {banners.map((banner, index) => (
        <div
          key={banner.id}
          className={`w-full ${
            index === current
              ? "relative z-10 opacity-100"
              : "pointer-events-none absolute inset-0 z-0 opacity-0"
          } transition-opacity duration-700`}
        >
          {/* Banner image */}
          <picture className="block w-full leading-[0]">
            {banner.mobileImageUrl && (
              <source
                media="(max-width: 767px)"
                srcSet={banner.mobileImageUrl}
              />
            )}

            <img
              src={banner.imageUrl}
              alt={banner.title || "House Of Elysian fashion collection"}
              className="block h-auto w-full"
            />
          </picture>

          {/* Optional text overlay */}
          {(banner.title || banner.subtitle) && (
            <div
              className="
                absolute left-4 top-1/2 -translate-y-1/2
                w-[45%] max-w-[300px]
                sm:left-[6%]
                md:left-[8%] md:max-w-[350px]
                lg:left-[10%] lg:max-w-[420px]
              "
            >
              {banner.title && (
                <h2
                  className="
                    font-gothic
                    text-3xl sm:text-5xl
                    md:text-6xl lg:text-7xl xl:text-8xl
                    text-[#D6B477]
                    leading-[0.95] break-words
                  "
                >
                  {banner.title}
                </h2>
              )}

              {banner.subtitle && (
                <p
                  className="
                    mt-2
                    text-[10px] sm:text-sm
                    md:text-base lg:text-lg
                    text-[#FFF8EF] font-medium leading-snug
                  "
                >
                  {banner.subtitle}
                </p>
              )}
            </div>
          )}

          {/* Clickable CTA */}
          <a
            href={banner.ctaLink}
            aria-label={banner.ctaText}
            className="
              absolute bottom-[7%] sm:bottom-[12%]
              left-1/2 -translate-x-1/2 z-20
              inline-flex items-center justify-center
              w-fit max-w-[72%] sm:max-w-[85%]
              !bg-[#D6B477]
              !text-[#4B2E1E] font-bold text-center
              text-[9px] leading-tight
              px-3 py-1.5
              rounded-full shadow-lg
              whitespace-normal
              transition-colors duration-300
              hover:!bg-[#0B3D2E] hover:!text-[#D6B477]
              sm:text-sm sm:px-8 sm:py-3
              md:text-base md:px-10
              lg:text-lg lg:px-12
            "
          >
            {banner.ctaText}
          </a>
        </div>
      ))}

      {/* Carousel indicators */}
      {banners.length > 1 && (
        <div
          className="
            relative flex w-full items-center justify-center gap-3
            bg-[#4B2E1E]
            py-3 sm:py-2
            z-30
            leading-normal
          "
        >
          {banners.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => setCurrent(index)}
              aria-label={`Go to banner ${index + 1}`}
              aria-current={index === current ? "true" : undefined}
              className={`!border-0 w-2.5 h-2.5 md:w-2.5 md:h-2.5 rounded-full transition-all ${
                index === current
                  ? "!bg-[#D6B477] scale-125 ring-2 ring-[#D6B477]/40"
                  : "!bg-[#FFF8EF]/60"
              }`}
            />
          ))}
        </div>
      )}

      {/* WhatsApp */}
      <a
        href="https://wa.me/22961649465"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with House Of Elysian on WhatsApp"
        className="
          absolute bottom-3 right-3
          md:bottom-4 md:right-4
          z-40 bg-[#0B3D2E]
          w-9 h-9 md:w-12 md:h-12
          rounded-full flex items-center justify-center
          text-[#D6B477] text-xl md:text-2xl shadow-lg
          leading-normal transition-colors
          hover:bg-[#D6B477] hover:text-[#4B2E1E]
        "
      >
        W
      </a>
    </section>
  );
}
