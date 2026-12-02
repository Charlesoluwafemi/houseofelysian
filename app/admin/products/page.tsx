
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

type Banner = {
  id: string;
  title: string | null;
  section: string;
  sort_order: number;
  is_active: boolean;
  products: { id: string }[];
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

function ProductTable({
  products,
  assignedProducts,
}: {
  products: Product[];
  assignedProducts: Product[];
}) {
  if (assignedProducts.length === 0) {
    return (
      <div className="p-6 text-sm text-gray-500">
        No matching products in this group.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-5 py-4">Position</th>
            <th className="px-5 py-4">Product</th>
            <th className="px-5 py-4">Price</th>
            <th className="px-5 py-4">Stock</th>
            <th className="px-5 py-4">Variants</th>
            <th className="px-5 py-4">Status</th>
            <th className="px-5 py-4">Action</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100">
          {assignedProducts.map((product) => {
            const position = products.findIndex(
              (item) => item.id === product.id
            ) + 1;

            const primaryImage =
              product.images.find((image) => image.is_primary) ??
              [...product.images].sort(
                (a, b) => a.sort_order - b.sort_order
              )[0];

            const prices = product.variants.map(
              (variant) => variant.price
            );

            const lowestPrice = prices.length
              ? Math.min(...prices)
              : 0;

            const highestPrice = prices.length
              ? Math.max(...prices)
              : 0;

            const totalStock = product.variants.reduce(
              (total, variant) => total + variant.stock_quantity,
              0
            );

            return (
              <tr
                key={product.id}
                className="transition hover:bg-gray-50"
              >
                <td className="px-5 py-4">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#f8edf1] font-bold text-[#5a0f2a]">
                    {position}
                  </span>
                </td>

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
  );
}

export default async function AdminProductsPage({
  searchParams,
}: PageProps) {
  const search = searchParams?.search?.trim() ?? "";
  const status = searchParams?.status ?? "all";

  const params = new URLSearchParams({
    skip: "0",
    limit: "100",
  });

  if (search) {
    params.set("search", search);
  }

  if (status === "active") {
    params.set("is_active", "true");
  } else if (status === "inactive") {
    params.set("is_active", "false");
  }

  let products: Product[] = [];
  let banners: Banner[] = [];
  let errorMessage = "";

  try {
    const [productsResponse, bannersResponse] = await Promise.all([
      adminApiFetch(`/api/v1/admin/products?${params.toString()}`),
      adminApiFetch("/api/v1/admin/banners"),
    ]);

    if (!productsResponse.ok) {
      throw new Error(
        `Unable to load products. Server returned ${productsResponse.status}.`
      );
    }

    if (!bannersResponse.ok) {
      throw new Error(
        `Unable to load campaign assignments. Server returned ${bannersResponse.status}.`
      );
    }

    [products, banners] = await Promise.all([
      productsResponse.json(),
      bannersResponse.json(),
    ]);
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading products.";
  }

  const totalProducts = products.length;
  const activeProducts = products.filter(
    (product) => product.is_active
  ).length;
  const inactiveProducts = totalProducts - activeProducts;

  const productsById = new Map(
    products.map((product) => [product.id, product])
  );

  const campaigns = banners
    .filter((banner) => banner.section === "campaign")
    .sort((a, b) => a.sort_order - b.sort_order);

  const collections = banners
    .filter((banner) => banner.section === "product_section")
    .sort((a, b) => a.sort_order - b.sort_order);

  const getAssignedProducts = (banner: Banner) =>
    banner.products
      .map((assignment) => productsById.get(assignment.id))
      .filter((product): product is Product => Boolean(product));

  const renderGroup = (banner: Banner, label: string) => {
    const assignedProducts = getAssignedProducts(banner);
    const matchingProducts = assignedProducts.filter((product) => {
      const matchesSearch =
        !search ||
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.slug.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        status === "all" ||
        (status === "active" && product.is_active) ||
        (status === "inactive" && !product.is_active);

      return matchesSearch && matchesStatus;
    });

    return (
      <section
        key={banner.id}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-gray-900">
                {label}
              </h3>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  banner.is_active
                    ? "bg-green-50 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {banner.is_active ? "Active" : "Inactive"}
              </span>
            </div>

            <p className="mt-1 text-sm text-gray-500">
              {assignedProducts.length} assigned products · Positions 1–4
            </p>
          </div>

          <Link
            href={`/admin/banners/${banner.id}`}
            className="inline-flex items-center justify-center rounded-lg bg-[#5a0f2a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#741b3c]"
          >
            Manage this group
          </Link>
        </div>

        <ProductTable
          products={assignedProducts}
          assignedProducts={matchingProducts}
        />
      </section>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#8b5368]">
            CATALOG MANAGEMENT
          </p>
          <h1 className="mt-1 text-3xl font-bold text-gray-900">
            Products
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage products by campaign and collection, including variants,
            pricing and inventory.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center rounded-lg bg-[#5a0f2a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#741b3c]"
        >
          + Add product
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total products</p>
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
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              Campaign product groups
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Products are organised by campaign and their assigned display positions.
            </p>
          </div>

          <form
            action="/admin/products"
            method="GET"
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search products..."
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
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="font-medium text-red-600">
            Could not load products
          </p>
          <p className="mt-2 text-sm text-gray-500">{errorMessage}</p>
        </div>
      ) : (
        <>
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Campaigns
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Each campaign has its own four independently assigned products.
              </p>
            </div>

            {campaigns.map((banner, index) =>
              renderGroup(
                banner,
                banner.title?.trim() || `Campaign ${index + 1}`
              )
            )}

            {campaigns.length === 0 && (
              <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                No campaign groups found.
              </p>
            )}
          </div>

          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Our Collection
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Products assigned to the main collection section.
              </p>
            </div>

            {collections.map((banner) =>
              renderGroup(
                banner,
                banner.title?.trim() || "OUR COLLECTION"
              )
            )}

            {collections.length === 0 && (
              <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
                No collection group found.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
