
import Link from "next/link";
import { adminApiFetch } from "@/lib/admin-api";

type Customer = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  customer_type: "registered" | "guest";
  joined_at: string | null;
  first_order_at: string | null;
  last_order_at: string | null;
  total_orders: number;
  total_spent: number | string;
};

type CustomersResponse = {
  items: Customer[];
  total: number;
  skip: number;
  limit: number;
};

type PageProps = {
  searchParams?: {
    search?: string;
    page?: string;
  };
};

function formatPrice(amount: number | string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export default async function AdminCustomersPage({
  searchParams,
}: PageProps) {
  const search = searchParams?.search?.trim() ?? "";

  const currentPage = Math.max(
    1,
    Number(searchParams?.page) || 1
  );

  const limit = 20;
  const skip = (currentPage - 1) * limit;

  const params = new URLSearchParams({
    skip: String(skip),
    limit: String(limit),
  });

  if (search) {
    params.set("search", search);
  }

  let customers: Customer[] = [];
  let totalCustomers = 0;
  let errorMessage = "";

  try {
    const response = await adminApiFetch(
      `/api/v1/admin/customers?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(
        `Unable to load customers. Server returned ${response.status}.`
      );
    }

    const data: CustomersResponse = await response.json();

    customers = data.items;
    totalCustomers = data.total;
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading customers.";
  }

  const registeredCustomers = customers.filter(
    (customer) => customer.customer_type === "registered"
  ).length;

  const guestCustomers = customers.filter(
    (customer) => customer.customer_type === "guest"
  ).length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalCustomers / limit)
  );

  function pageUrl(page: number) {
    const query = new URLSearchParams();

    if (search) {
      query.set("search", search);
    }

    query.set("page", String(page));

    return `/admin/customers?${query.toString()}`;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-[#8b5368]">
          CUSTOMER MANAGEMENT
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900">
          Customers
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          View registered customers, guest shoppers and their purchase history.
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">
            Total matching customers
          </p>

          <p className="mt-2 text-3xl font-bold text-gray-900">
            {totalCustomers}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">
            Registered on this page
          </p>

          <p className="mt-2 text-3xl font-bold text-[#5a0f2a]">
            {registeredCustomers}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">
            Guest customers on this page
          </p>

          <p className="mt-2 text-3xl font-bold text-gray-900">
            {guestCustomers}
          </p>
        </div>
      </div>

      {/* Customers table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">
            All customers
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Search customers by name, email or phone number.
          </p>

          <form
            action="/admin/customers"
            method="GET"
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search name, email or phone..."
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#5a0f2a]"
            />

            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-lg bg-[#5a0f2a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#741b3c]"
              >
                Search
              </button>

              <Link
                href="/admin/customers"
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Clear
              </Link>
            </div>
          </form>
        </div>

        {errorMessage ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-red-600">
              Could not load customers
            </p>

            <p className="mt-2 text-sm text-gray-500">
              {errorMessage}
            </p>
          </div>
        ) : customers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              {search ? "No matching customers" : "No customers yet"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search
                ? "Try another name, email or phone number."
                : "Registered customers and guest shoppers will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Contact</th>
                    <th className="px-5 py-4">Type</th>
                    <th className="px-5 py-4">Orders</th>
                    <th className="px-5 py-4">Total spent</th>
                    <th className="px-5 py-4">Joined / First order</th>
                    <th className="px-5 py-4">Last activity</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="whitespace-nowrap font-semibold text-gray-900">
                          {customer.name || "Unknown customer"}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {customer.id.startsWith("guest:")
                            ? "Guest checkout"
                            : `ID: ${customer.id.slice(0, 8).toUpperCase()}`}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="whitespace-nowrap text-gray-700">
                          {customer.email || "No email"}
                        </p>

                        <p className="mt-1 whitespace-nowrap text-xs text-gray-500">
                          {customer.phone || "No phone"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                            customer.customer_type === "registered"
                              ? "bg-green-50 text-green-700"
                              : "bg-purple-50 text-purple-700"
                          }`}
                        >
                          {customer.customer_type === "registered"
                            ? "Registered"
                            : "Guest"}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-medium text-gray-900">
                        {customer.total_orders}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                        {formatPrice(customer.total_spent)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(
                          customer.joined_at || customer.first_order_at
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(
                          customer.last_order_at || customer.joined_at
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                Showing {skip + 1}–{skip + customers.length} of{" "}
                {totalCustomers} customers
              </p>

              <div className="flex items-center gap-2">
                <Link
                  href={pageUrl(currentPage - 1)}
                  aria-disabled={currentPage <= 1}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                    currentPage <= 1
                      ? "pointer-events-none border-gray-100 text-gray-300"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Previous
                </Link>

                <span className="px-2 text-sm text-gray-600">
                  Page {currentPage} of {totalPages}
                </span>

                <Link
                  href={pageUrl(currentPage + 1)}
                  aria-disabled={currentPage >= totalPages}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium ${
                    currentPage >= totalPages
                      ? "pointer-events-none border-gray-100 text-gray-300"
                      : "border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  Next
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
