
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import ProductGrid from "../../../components/ProductGrid";
import type { Product } from "../../../lib/sanity";

export const dynamic = "force-dynamic";

const API_BASE_URL = process.env.API_BASE_URL;

type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
};

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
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

async function getCategoryProducts(categorySlug: string) {
  if (!API_BASE_URL) {
    console.error("API_BASE_URL is not configured.");
    return null;
  }

  const baseUrl = API_BASE_URL.replace(/\/+$/, "");

  try {
    const categoryResponse = await fetch(
      `${baseUrl}/api/v1/categories/${encodeURIComponent(categorySlug)}`,
      { cache: "no-store" }
    );

    if (!categoryResponse.ok) {
      console.error(
        "Unable to fetch category:",
        categoryResponse.status
      );
      return null;
    }

    const category: ApiCategory = await categoryResponse.json();

    if (!category.is_active) {
      return null;
    }

    const productsResponse = await fetch(
      `${baseUrl}/api/v1/products?category_id=${encodeURIComponent(category.id)}&limit=100`,
      { cache: "no-store" }
    );

    if (!productsResponse.ok) {
      console.error(
        "Unable to fetch category products:",
        productsResponse.status
      );

      return {
        category,
        products: [],
      };
    }

    const data: ApiProduct[] = await productsResponse.json();

    if (!Array.isArray(data)) {
      return {
        category,
        products: [],
      };
    }

    const products = data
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

    return {
      category,
      products,
    };
  } catch (error) {
    console.error("Category collection fetch error:", error);
    return null;
  }
}

export default async function CategoryCollectionPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categorySlug } = await params;

  const result = await getCategoryProducts(categorySlug);

  if (!result) {
    return (
      <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
        <Header />

        <section className="bg-[#FFF8EF] px-4 py-24 text-center">
          <p className="mb-3 text-xs font-semibold tracking-[0.25em] text-[#D6B477]">
            HOUSE OF ELYSIAN
          </p>

          <h1 className="text-2xl font-semibold text-[#4B2E1E]">
            Collection Not Found
          </h1>

          <p className="mt-3 text-sm text-[#4B2E1E]/75">
            This collection may no longer be available.
          </p>
        </section>

        <Footer />
      </main>
    );
  }

  const { category, products } = result;

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      <section className="bg-[#FFF8EF] px-4 pt-10 pb-6 text-center">
        <p className="mb-2 text-xs font-semibold tracking-[0.25em] uppercase text-[#D6B477]">
          HOUSE OF ELYSIAN
        </p>

        <h1 className="text-2xl font-semibold tracking-wide text-[#4B2E1E] sm:text-3xl">
          {category.name.toUpperCase()}
        </h1>

        {category.description && (
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#4B2E1E]/75 sm:text-base">
            {category.description}
          </p>
        )}

        <div className="mx-auto mt-5 h-[2px] w-16 bg-[#D6B477]" />
      </section>

      {products.length > 0 ? (
        <ProductGrid
          title={`SHOP ${category.name.toUpperCase()} (${products.length})`}
          products={products}
          showSocialProof={false}
          imageFit="contain"
        />
      ) : (
        <div className="bg-[#FFF8EF] px-4 py-20 text-center">
          <h2 className="text-xl font-semibold text-[#4B2E1E]">
            {category.name} Coming Soon
          </h2>

          <p className="mx-auto mt-3 max-w-md text-sm text-[#4B2E1E]/75">
            We are preparing this collection. Check back soon
            to discover our latest designs.
          </p>
        </div>
      )}

      <section className="mx-4 mb-12 mt-8 bg-[#0B3D2E] px-5 py-9 text-center sm:mx-8 md:mx-12">
        <p className="text-xs font-semibold tracking-[0.25em] text-[#D6B477]">
          HOUSE OF ELYSIAN
        </p>

        <h2 className="mt-3 text-xl font-semibold text-[#FFF8EF] sm:text-2xl">
          DRESSED FOR YOUR MOMENTS
        </h2>

        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#FFF8EF]">
          Discover designs that bring elegance, confidence,
          and individuality to every occasion.
        </p>
      </section>

      <Footer />
    </main>
  );
}
