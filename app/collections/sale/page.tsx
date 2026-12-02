
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import ProductGrid from "../../../components/ProductGrid";
import type { Product } from "../../../lib/sanity";

export const dynamic = "force-dynamic";

const API_BASE_URL = process.env.API_BASE_URL;

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  orders_count: number;
  short_description: string | null;
  images: {
    id: string;
    image_url: string;
    alt_text: string | null;
    is_primary: boolean;
    sort_order: number;
  }[];
  variants: {
    id: string;
    price: number | string;
    compare_at_price: number | string | null;
    stock_quantity: number;
    is_active: boolean;
  }[];
};

async function getSaleProducts(): Promise<Product[]> {
  if (!API_BASE_URL) {
    console.error("API_BASE_URL is not configured.");
    return [];
  }

  const baseUrl = API_BASE_URL.replace(/\/+$/, "");

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/products?limit=100`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error("Unable to fetch products:", response.status);
      return [];
    }

    const data: ApiProduct[] = await response.json();

    if (!Array.isArray(data)) return [];

    return data
      .map((product): Product | null => {
        const primaryImage =
          product.images.find((image) => image.is_primary) ??
          [...product.images].sort(
            (a, b) => a.sort_order - b.sort_order
          )[0];

        if (!primaryImage) return null;

        // Check every active variant for a valid discount.
        const discountedVariants = product.variants.filter((variant) => {
          if (!variant.is_active || variant.compare_at_price === null) {
            return false;
          }

          const price = Number(variant.price);
          const compareAtPrice = Number(variant.compare_at_price);

          return (
            Number.isFinite(price) &&
            Number.isFinite(compareAtPrice) &&
            compareAtPrice > price
          );
        });

        // Exclude products without at least one discounted variant.
        if (discountedVariants.length === 0) return null;

        // Prefer a discounted variant that is in stock.
        const selectedVariant =
          discountedVariants.find(
            (variant) => variant.stock_quantity > 0
          ) ?? discountedVariants[0];

        const price = Number(selectedVariant.price);
        const compareAtPrice = Number(
          selectedVariant.compare_at_price
        );

        const stockQuantity = product.variants
          .filter(
            (variant) =>
              variant.is_active && variant.stock_quantity > 0
          )
          .reduce(
            (total, variant) => total + variant.stock_quantity,
            0
          );

        return {
          id: product.id,
          slug: product.slug,
          title: product.name,
          shortDescription: product.short_description ?? "",
          imageUrl: primaryImage.image_url,
          price,
          oldPrice: compareAtPrice,
          ordersCount: product.orders_count,
          inStock: stockQuantity > 0,
          stockQuantity,
          rating: 0,
          reviews: 0,
          isSale: true,
        };
      })
      .filter((product): product is Product => product !== null);
  } catch (error) {
    console.error("Sale collection fetch error:", error);
    return [];
  }
}

export default async function SaleCollectionPage() {
  const products = await getSaleProducts();

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      {/* Sale campaign banner */}
      <section className="relative overflow-hidden bg-[#4B2E1E] px-5 pt-12 pb-10 text-center sm:pt-16 sm:pb-14">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full border-[35px] border-[#D6B477]" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full border-[35px] border-[#D6B477]" />
        </div>

        <div className="relative mx-auto max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.35em] text-[#D6B477] sm:text-sm">
            HOUSE OF ELYSIAN
          </p>

          <h1 className="mt-5 text-3xl font-semibold tracking-wide text-[#FFF8EF] sm:text-4xl md:text-6xl">
            THE ELYSIAN SALE
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#FFF8EF] sm:text-base">
            Discover timeless designs and beautifully crafted
            pieces at special prices. Your favourite styles,
            now with a little something extra.
          </p>

          <a
            href="#sale-products"
            className="mt-7 inline-flex items-center justify-center rounded-full bg-[#D6B477] px-8 py-3 text-sm font-semibold text-[#4B2E1E] transition hover:bg-[#FFF8EF]"
          >
            SHOP THE SALE
          </a>
        </div>
      </section>

      {/* Sale products */}
      <section
        id="sale-products"
        className="scroll-mt-6 bg-[#FFF8EF] pt-5"
      >
        {products.length > 0 ? (
          <ProductGrid
            title=""
            products={products}
            showSocialProof={false}
            imageFit="contain"
          />
        ) : (
          <div className="bg-[#FFF8EF] px-4 py-20 text-center">
            <p className="mb-3 text-xs font-semibold tracking-[0.25em] text-[#D6B477]">
              HOUSE OF ELYSIAN
            </p>

            <h3 className="text-xl font-semibold text-[#4B2E1E]">
              No Sale Pieces Just Yet
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#4B2E1E]/75">
              We are preparing something special.
              Check back soon for exclusive prices on selected designs.
            </p>
          </div>
        )}
      </section>

      {/* Sale information */}
      <section className="mx-4 mb-12 mt-8 bg-[#0B3D2E] px-5 py-10 text-center sm:mx-8 md:mx-12">
        <p className="text-xs font-semibold tracking-[0.25em] text-[#D6B477]">
          HOUSE OF ELYSIAN
        </p>

        <h2 className="mt-3 text-xl font-semibold text-[#FFF8EF] sm:text-2xl">
          TIMELESS STYLE, SPECIAL PRICES
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#FFF8EF]">
          Enjoy special prices on selected designs while stocks last.
          Find a piece worth keeping and an occasion worth dressing for.
        </p>
      </section>

      <Footer />
    </main>
  );
}
