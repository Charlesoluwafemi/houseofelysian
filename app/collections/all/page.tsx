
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
  category_id: string | null;
  orders_count: number;
  short_description: string | null;
  description: string | null;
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

async function getAllProducts(): Promise<Product[]> {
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
      .filter(
        (product): product is Product => product !== null
      );
  } catch (error) {
    console.error("All Products fetch error:", error);
    return [];
  }
}

export default async function AllProductsPage() {
  const products = await getAllProducts();

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      {products.length > 0 ? (
        <>
          <section className="bg-[#FFF8EF] px-4 pt-10 pb-5 text-center">
            <p className="mb-2 text-xs sm:text-sm font-semibold tracking-[0.25em] uppercase text-[#D6B477]">
              House Of Elysian
            </p>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-wide text-[#4B2E1E]">
              EXPLORE OUR COLLECTION
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-[#4B2E1E]/75">
              Discover thoughtfully crafted pieces, timeless styles,
              and elegant designs for every occasion.
            </p>

            <div className="mx-auto mt-5 h-[2px] w-16 bg-[#D6B477]" />
          </section>

          <ProductGrid
            title=""
            products={products}
            showSocialProof={false}
            imageFit="contain"
          />
        </>
      ) : (
        <div className="bg-[#FFF8EF] px-4 py-24 text-center">
          <p className="mb-3 text-xs font-semibold tracking-[0.25em] uppercase text-[#D6B477]">
            House Of Elysian
          </p>

          <h2 className="text-xl font-semibold text-[#4B2E1E]">
            Our Collection Is Coming Soon
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm text-[#4B2E1E]/75">
            We are preparing our latest collection. Check back soon
            to discover pieces made for your most memorable moments.
          </p>
        </div>
      )}

      <Footer />
    </main>
  );
}
