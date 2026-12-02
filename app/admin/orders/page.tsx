
import Link from "next/link";
import { adminApiFetch } from "@/lib/admin-api";

type Order = {
  id: string;
  customer_email: string | null;
  recipient_name: string;
  recipient_phone: string;
  status: string;
  payment_status: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  currency: string;
  country: string;
  city: string;
  created_at: string;
};

type OrdersResponse = {
  items: Order[];
  total: number;
  skip: number;
  limit: number;
};

type PageProps = {
  searchParams?: {
    search?: string;
    status?: string;
    payment_status?: string;
    page?: string;
  };
};

function formatPrice(amount: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusStyle(status: string) {
  const styles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    processing: "bg-blue-50 text-blue-700",
    shipped: "bg-purple-50 text-purple-700",
    delivered: "bg-green-50 text-green-700",
    cancelled: "bg-red-50 text-red-700",
    paid: "bg-green-50 text-green-700",
    failed: "bg-red-50 text-red-700",
    refunded: "bg-gray-100 text-gray-700",
  };

  return styles[status] ?? "bg-gray-100 text-gray-600";
}

export default async function AdminOrdersPage({
  searchParams,
}: PageProps) {
  const search = searchParams?.search?.trim() ?? "";
  const status = searchParams?.status ?? "";
  const paymentStatus = searchParams?.payment_status ?? "";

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

  if (search) params.set("search", search);
  if (status) params.set("status", status);
  if (paymentStatus) {
    params.set("payment_status", paymentStatus);
  }

  let orders: Order[] = [];
  let totalOrders = 0;
  let errorMessage = "";

  try {
    const response = await adminApiFetch(
      `/api/v1/admin/orders?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(
        `Unable to load orders. Server returned ${response.status}.`
      );
    }

    const data: OrdersResponse = await response.json();

    orders = data.items;
    totalOrders = data.total;
  } catch (error) {
    errorMessage =
      error instanceof Error
        ? error.message
        : "Something went wrong while loading orders.";
  }

  const totalPages = Math.max(
    1,
    Math.ceil(totalOrders / limit)
  );

  function pageUrl(page: number) {
    const query = new URLSearchParams();

    if (search) query.set("search", search);
    if (status) query.set("status", status);
    if (paymentStatus) {
      query.set("payment_status", paymentStatus);
    }

    query.set("page", String(page));

    return `/admin/orders?${query.toString()}`;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-[#8b5368]">
          SALES MANAGEMENT
        </p>

        <h1 className="mt-1 text-3xl font-bold text-gray-900">
          Orders
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          View customer orders, track payments and manage fulfilment.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">
            Total matching orders
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {totalOrders}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">
            Orders on this page
          </p>
          <p className="mt-2 text-3xl font-bold text-[#5a0f2a]">
            {orders.length}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-100 p-5">
          <div>
            <h2 className="font-semibold text-gray-900">
              All orders
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Search and filter your store orders.
            </p>
          </div>

          <form
            action="/admin/orders"
            method="GET"
            className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Customer, email or order ID..."
              className="min-w-0 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#5a0f2a] sm:col-span-2"
            />

            <select
              name="status"
              defaultValue={status}
              className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#5a0f2a]"
            >
              <option value="">All order statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <select
              name="payment_status"
              defaultValue={paymentStatus}
              className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#5a0f2a]"
            >
              <option value="">All payment statuses</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>

            <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                className="rounded-lg bg-[#5a0f2a] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#741b3c]"
              >
                Apply filters
              </button>

              <Link
                href="/admin/orders"
                className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Clear filters
              </Link>
            </div>
          </form>
        </div>

        {errorMessage ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-red-600">
              Could not load orders
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {errorMessage}
            </p>
          </div>
        ) : orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-gray-900">
              {search || status || paymentStatus
                ? "No matching orders"
                : "No orders yet"}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              {search || status || paymentStatus
                ? "Try changing your search or filters."
                : "Customer orders will appear here when purchases are placed."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4">Order</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4">Fulfilment</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition hover:bg-gray-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#5a0f2a]">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {order.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="whitespace-nowrap font-medium text-gray-900">
                          {order.recipient_name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {order.customer_email ?? "No email"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                        {formatDate(order.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-gray-900">
                        {formatPrice(order.total, order.currency)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyle(order.payment_status)}`}
                        >
                          {order.payment_status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium capitalize ${statusStyle(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="whitespace-nowrap font-semibold text-[#5a0f2a] hover:underline"
                        >
                          View order
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                Showing {skip + 1}–{skip + orders.length} of {totalOrders} orders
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
