
import { notFound } from "next/navigation";
import Header from "../../../components/Header";
import Footer from "../../../components/Footer";
import ProductDetailsClient from "../../../components/ProductDetailsClient";

const API_BASE_URL = process.env.API_BASE_URL;

type ProductImage = {
  id: string;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
};

type ProductOptionValue = {
  id: string;
  value: string;
  images: ProductImage[];
};

type ProductOption = {
  id: string;
  name: string;
  is_image_option: boolean;
  values: ProductOptionValue[];
};

type ProductVariant = {
  id: string;
  sku: string;
  price: number | string;
  compare_at_price: number | string | null;
  stock_quantity: number;
  is_active: boolean;
  option_selections: {
    option_id: string;
    option_value_id: string;
    option_value: ProductOptionValue;
  }[];
};

type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  is_active: boolean;
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
};

async function getProduct(slug: string): Promise<ProductDetail | null> {
  if (!API_BASE_URL) {
    console.error("API_BASE_URL is not configured.");
    return null;
  }

  try {
    const baseUrl = API_BASE_URL.replace(/\/+$/, "");

    const response = await fetch(
      `${baseUrl}/api/v1/products/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );

    if (response.status === 404) return null;

    if (!response.ok) {
      console.error("Unable to fetch product:", response.status);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Product fetch error:", error);
    return null;
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const product = await getProduct(slug);

  if (!product || !product.is_active) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <Header />

      <section className="w-full bg-[#FFF8EF] px-4 py-8 text-[#4B2E1E] sm:px-6 md:px-10 md:py-12">
        <div className="mx-auto max-w-7xl">
          <ProductDetailsClient
            productId={product.id}
            slug={product.slug}
            name={product.name}
            shortDescription={product.short_description}
            description={product.description}
            images={product.images}
            options={product.options}
            variants={product.variants}
          />
        </div>
      </section>

      <Footer />
    </main>
  );
}
