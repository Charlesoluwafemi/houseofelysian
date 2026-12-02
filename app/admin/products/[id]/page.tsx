
import Link from "next/link";
import { notFound } from "next/navigation";
import { adminApiFetch } from "@/lib/admin-api";

type ProductImage = {
  id: string;
  image_url: string;
  storage_path: string | null;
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
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_active: boolean;
  option_selections: {
    option_id: string;
    option_value_id: string;
    option_value: ProductOptionValue;
  }[];
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  is_active: boolean;
  images: ProductImage[];
  options: ProductOption[];
  variants: ProductVariant[];
};

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);
}

function sortImages(images: ProductImage[]) {
  return [...images].sort(
    (a, b) => a.sort_order - b.sort_order
  );
}

export default async function ProductDetailsPage({
  params,
}: PageProps) {
  const { id } = await params;

  let product: Product;

  try {
    const response = await adminApiFetch(
      `/api/v1/admin/products/${id}`
    );

    if (response.status === 404) {
      notFound();
    }

    if (!response.ok) {
      throw new Error(
        `Unable to load product. Server returned ${response.status}.`
      );
    }

    product = await response.json();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "NEXT_HTTP_ERROR_FALLBACK;404"
    ) {
      notFound();
    }

    throw error;
  }

  const generalImages = sortImages(product.images);

  const lowestPrice = Math.min(
    ...product.variants.map((variant) => variant.price)
  );

  const highestPrice = Math.max(
    ...product.variants.map((variant) => variant.price)
  );

  const totalStock = product.variants.reduce(
    (total, variant) => total + variant.stock_quantity,
    0
  );

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div>
        <Link
          href="/admin/products"
          className="text-sm font-medium text-[#5a0f2a] hover:underline"
        >
          ← Back to Products
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm font-medium text-[#8b5368]">
              PRODUCT MANAGEMENT
            </p>

            <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              {product.name}
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              /{product.slug}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`w-fit rounded-full px-4 py-2 text-sm font-medium ${
                product.is_active
                  ? "bg-green-50 text-green-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {product.is_active ? "Active" : "Inactive"}
            </span>

            <Link
              href={`/admin/products/${product.id}/edit`}
              className="inline-flex items-center justify-center rounded-lg bg-[#5a0f2a] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#451020]"
            >
              Edit Product
            </Link>
          </div>
        </div>
      </div>

      {/* Product Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Price range</p>
          <p className="mt-2 font-bold text-gray-900">
            {lowestPrice === highestPrice
              ? formatPrice(lowestPrice)
              : `${formatPrice(lowestPrice)} - ${formatPrice(highestPrice)}`}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total stock</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {totalStock}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total variants</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {product.variants.length}
          </p>
        </div>
      </div>

      {/* Basic Information */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Product Information
        </h2>

        <div className="mt-5 space-y-3 text-sm">
          <p>
            <span className="font-medium text-gray-500">
              Product name:
            </span>{" "}
            {product.name}
          </p>

          <p>
            <span className="font-medium text-gray-500">
              Slug:
            </span>{" "}
            {product.slug}
          </p>

          <p>
            <span className="font-medium text-gray-500">
              Category ID:
            </span>{" "}
            {product.category_id ?? "Not assigned"}
          </p>

          <div>
            <p className="font-medium text-gray-500">
              Description:
            </p>
            <p className="mt-2 whitespace-pre-wrap text-gray-700">
              {product.description || "No description provided."}
            </p>
          </div>
        </div>
      </section>

      {/* General Product Images */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          General Product Images
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          These images are used as the fallback product gallery.
        </p>

        {generalImages.length === 0 ? (
          <p className="mt-5 text-sm text-gray-500">
            No general images uploaded.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {generalImages.map((image) => (
              <div key={image.id}>
                <img
                  src={image.image_url}
                  alt={image.alt_text || product.name}
                  className="aspect-square w-full rounded-lg border border-gray-200 object-cover"
                />

                {image.is_primary && (
                  <p className="mt-2 text-xs font-medium text-[#5a0f2a]">
                    Primary image
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Product Options and Texture Galleries */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Product Options & Galleries
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Review the options customers can select and their assigned images.
        </p>

        {product.options.length === 0 ? (
          <p className="mt-5 text-sm text-gray-500">
            This product has no options.
          </p>
        ) : (
          <div className="mt-6 space-y-7">
            {product.options.map((option) => (
              <div
                key={option.id}
                className="border-t border-gray-100 pt-5 first:border-0 first:pt-0"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base font-semibold text-gray-900">
                    {option.name}
                  </h3>

                  {option.is_image_option && (
                    <span className="rounded-full bg-[#f9edf1] px-3 py-1 text-xs font-medium text-[#5a0f2a]">
                      Controls product gallery
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-5">
                  {option.values.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-gray-200 p-4"
                    >
                      <h4 className="font-medium text-gray-900">
                        {item.value}
                      </h4>

                      {item.images.length === 0 ? (
                        <p className="mt-2 text-sm text-gray-500">
                          No specific images. Uses general product images.
                        </p>
                      ) : (
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                          {sortImages(item.images).map((image) => (
                            <div key={image.id}>
                              <img
                                src={image.image_url}
                                alt={
                                  image.alt_text ||
                                  `${item.value} ${option.name}`
                                }
                                className="aspect-square w-full rounded-lg border border-gray-200 object-cover"
                              />

                              {image.is_primary && (
                                <p className="mt-1 text-xs font-medium text-[#5a0f2a]">
                                  Primary image
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Variants */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Product Variants
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          SKU, pricing, inventory and selected options for each variant.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Options</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Compare at</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {product.variants.map((variant) => (
                <tr key={variant.id}>
                  <td className="px-4 py-4 font-medium text-gray-900">
                    {variant.sku}
                  </td>

                  <td className="px-4 py-4 text-gray-700">
                    {variant.option_selections.length === 0
                      ? "Default"
                      : variant.option_selections
                          .map(
                            (selection) =>
                              selection.option_value.value
                          )
                          .join(" / ")}
                  </td>

                  <td className="whitespace-nowrap px-4 py-4">
                    {formatPrice(variant.price)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-4">
                    {variant.compare_at_price !== null
                      ? formatPrice(variant.compare_at_price)
                      : "—"}
                  </td>

                  <td className="px-4 py-4">
                    {variant.stock_quantity}
                  </td>

                  <td className="px-4 py-4">
                    {variant.is_active ? "Active" : "Inactive"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
