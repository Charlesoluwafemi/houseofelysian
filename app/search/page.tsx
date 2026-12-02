import Header from "../../components/Header";
import Footer from "../../components/Footer";
import ProductGrid from "../../components/ProductGrid";
import type { Product } from "../../lib/sanity";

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

async function searchProducts(query: string): Promise<Product[] | null> {
  if (!API_BASE_URL) {
    console.error("API_BASE_URL is not configured.");
    return null;
  }

  const baseUrl = API_BASE_URL.replace(/\/+$/, "");

  try {
    const response = await fetch(
      `${baseUrl}/api/v1/products?search=${encodeURIComponent(query)}&limit=100`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      console.error("Product search failed:", response.status);
      return null;
    }

    const data: ApiProduct[] = await response.json();

    if (!Array.isArray(data)) {
      return [];
    }

    return data
      .map((product): Product | null => {
        const primaryImage =
          product.images.find((image) => image.is_primary) ??
          [...product.images].sort(
            (a, b) => a.sort_order - b.sort_order
          )[0];

        const activeVariants = product.variants.filter(
          (variant) => variant.is_active
        );

        const inStockVariants = activeVariants.filter(
          (variant) => variant.stock_quantity > 0
        );

        const selectedVariant =
          inStockVariants[0] ?? activeVariants[0];

        if (!primaryImage || !selectedVariant) {
          return null;
        }

        const price = Number(selectedVariant.price);

        const compareAtPrice =
          selectedVariant.compare_at_price !== null
            ? Number(selectedVariant.compare_at_price)
            : undefined;

        const stockQuantity = inStockVariants.reduce(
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
          isSale:
            compareAtPrice !== undefined &&
            compareAtPrice > price,
        };
      })
      .filter((product): product is Product => product !== null);
  } catch (error) {
    console.error("Product search error:", error);
    return null;
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";

  const products = query ? await searchProducts(query) : null;

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      <section className="bg-[#FFF8EF] px-4 pt-12 pb-8 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold tracking-[0.25em] text-[#D6B477]">
            HOUSE OF ELYSIAN
          </p>

          <h1 className="mt-3 text-2xl font-semibold tracking-wide text-[#4B2E1E] sm:text-4xl">
            FIND YOUR PERFECT LOOK
          </h1>

          <p className="mt-3 text-sm text-[#4B2E1E]">
            Explore our collection and discover something special.
          </p>
        </div>
      </section>

      {query && products === null && (
        <section className="bg-[#FFF8EF] px-4 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#4B2E1E]">
            Search temporarily unavailable
          </h2>
          <p className="mt-2 text-sm text-[#4B2E1E]">
            Please try again in a moment.
          </p>
        </section>
      )}

      {query && products !== null && products.length > 0 && (
        <ProductGrid
          title={`SEARCH RESULTS (${products.length})`}
          products={products}
          showSocialProof={false}
          imageFit="contain"
        />
      )}

      {query && products !== null && products.length === 0 && (
        <section className="bg-[#FFF8EF] px-4 py-20 text-center">
          <h2 className="text-xl font-semibold text-[#4B2E1E]">
            No products found
          </h2>
          <p className="mt-3 text-sm text-[#4B2E1E]">
            We couldn't find anything matching "{query}".
            Try another product name or keyword.
          </p>
        </section>
      )}

      {!query && (
        <section className="bg-[#FFF8EF] px-4 pb-20 text-center">
          <p className="text-sm text-[#4B2E1E]">
            Looking for something special? Enter a product name above to get started.
          </p>
        </section>
      )}

      <Footer />
    </main>
  );
}