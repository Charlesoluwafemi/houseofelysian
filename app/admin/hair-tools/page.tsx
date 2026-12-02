
import Link from "next/link";
import { adminApiFetch } from "@/lib/admin-api";

type ProductImage = {
  id: string;
  image_url: string;
  is_primary: boolean;
  sort_order: number;
};

type ProductVariant = {
  id: string;
  sku: string;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_active: boolean;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  category_id: string | null;
  is_active: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
};

type Category = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
};

type PageProps = {
  searchParams?: {
    search?: string;
    status?: string;
  };
};

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default async function AdminHairToolsPage({
  searchParams,
}: PageProps) {
  const search = searchParams?.search?.trim() ?? "";
  const status = searchParams?.status ?? "all";

  let products: Product[] = [];
  let errorMessage = "";

  try {
    // Step 1: Find the Hair Tools category.
    let categoryResponse = await adminApiFetch(
      "/api/v1/categories/hair-tools"
    );

    // Step 2: Create it if it does not exist.
    if (categoryResponse.status === 404) {
      const createResponse = await adminApiFetch(
        "/api/v1/admin/categories",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: "Hair Tools",
            slug: "hair-tools",
            description: "Hair styling tools and accessories",
          }),
        }
      );

      if (!createResponse.ok) {
        const errorData = await createResponse.json().catch(() => null);

        throw new Error(
          errorData?.detail ||
            `Unable to create Hair Tools category. Server returned ${createResponse.status}.`
        );
      }

      // Retrieve the newly created category.
      categoryResponse = await adminApiFetch(
        "/api/v1/categories/hair-tools"
      );
    }

    if (!categoryResponse.ok) {
      throw new Error(
        `Unable to load Hair Tools category. Server returned ${categoryResponse.status}.`
      );
    }

    const category: Category = await categoryResponse.json();

    // Step 3: Load products belonging only to Hair Tools.
    const params = new URLSearchParams({
      skip: "0",
      limit: "100",
      category_id: category.id,
    });

    if (search) {
      params.set("search", search);
    }

    if (status === "active") {
      params.set("is_active", "true");
    } else if (status === "inactive") {
      params.set("is_active", "false");
    }

    const response = await adminApiFetch(
      `/api/v1/admin/products?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(
        `Unable to load Hair Tools products. Server returned ${response.status}.`
      );
    }

    products = await response.json();
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading Hair Tools products.";
  }

  const totalProducts = products.length;

  const activeProducts = products.filter(
    (product) => product.is_active
  ).length;

  const inactiveProducts = totalProducts - activeProducts;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#8b5368]">
            CATALOG MANAGEMENT
          </p>

          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Hair Tools
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage hair tools, accessories, pricing and inventory.
          </p>
        </div>

        <Link
          href="/admin/hair-tools/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#741b3c]"
        >
          + Add hair tool
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total hair tools</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {totalProducts}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Active products</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {activeProducts}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Inactive products</p>
          <p className="mt-2 text-3xl font-bold text-gray-700">
            {inactiveProducts}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              All hair tools
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Browse and manage your hair tools catalog.
            </p>
          </div>

          <form
            action="/admin/hair-tools"
            method="GET"
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search hair tools..."
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-[#5a0f2a]"
            />

            <select
              name="status"
              defaultValue={status}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#5a0f2a]"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
            >
              Filter
            </button>
          </form>
        </div>

        {errorMessage ? (
          <div className="p-8 text-center">
            <p className="font-medium text-red-600">
              Could not load Hair Tools
            </p>

            <p className="mt-2 text-sm text-gray-500">
              {errorMessage}
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              {search ? "No matching hair tools" : "No hair tools yet"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search
                ? "Try a different search term."
                : "Start building your hair tools catalog by adding your first product."}
            </p>

            {!search && (
              <Link
                href="/admin/hair-tools/new"
                className="mt-5 inline-flex rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#741b3c]"
              >
                Add your first hair tool
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Stock</th>
                  <th className="px-5 py-4">Variants</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {products.map((product) => {
                  const primaryImage =
                    product.images.find((image) => image.is_primary) ??
                    [...product.images].sort(
                      (a, b) => a.sort_order - b.sort_order
                    )[0];

                  const prices = product.variants.map(
                    (variant) => variant.price
                  );

                  const lowestPrice =
                    prices.length > 0 ? Math.min(...prices) : 0;

                  const highestPrice =
                    prices.length > 0 ? Math.max(...prices) : 0;

                  const totalStock = product.variants.reduce(
                    (total, variant) =>
                      total + variant.stock_quantity,
                    0
                  );

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex min-w-[220px] items-center gap-3">
                          {primaryImage ? (
                            <img
                              src={primaryImage.image_url}
                              alt={product.name}
                              className="h-14 w-14 rounded-lg border border-gray-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                              No image
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-gray-900">
                              {product.name}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              /{product.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-700">
                        {lowestPrice === highestPrice
                          ? formatPrice(lowestPrice)
                          : `${formatPrice(lowestPrice)} – ${formatPrice(highestPrice)}`}
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {totalStock}
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {product.variants.length}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            product.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {product.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3 whitespace-nowrap">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="font-medium text-gray-700 hover:text-[#5a0f2a] hover:underline"
                          >
                            View details
                          </Link>

                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="font-semibold text-[#5a0f2a] hover:underline"
                          >
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
