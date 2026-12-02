
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type DashboardStats = {
  summary: {
    total_orders: number;
    total_revenue: string;
    paid_orders: number;
    pending_orders: number;
    processing_orders: number;
    shipped_orders: number;
    delivered_orders: number;
    cancelled_orders: number;
    currency: string;
  };
  revenue_chart: {
    date: string;
    revenue: string;
  }[];
  top_products: {
    product_id: string;
    product_name: string;
    units_sold: number;
    revenue: string;
  }[];
  recent_orders: {
    id: string;
    customer_name: string;
    customer_email: string | null;
    total: string;
    currency: string;
    status: string;
    payment_status: string;
    created_at: string;
  }[];
};

const money = (value: string | number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const dateLabel = (value: string) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
  });

const dateTimeLabel = (value: string) =>
  new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function statusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "delivered":
    case "paid":
      return "bg-green-50 text-green-700";

    case "processing":
    case "pending":
      return "bg-amber-50 text-amber-700";

    case "shipped":
      return "bg-blue-50 text-blue-700";

    case "cancelled":
    case "failed":
    case "refunded":
      return "bg-red-50 text-red-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

function StatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-[#f0e5e8] bg-white p-5 shadow-[0_4px_20px_rgba(66,16,32,0.03)] sm:p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#8d777f]">{label}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fbf1f3] text-lg text-[#7b2945]">
          {icon}
        </span>
      </div>

      <p className="mt-5 text-2xl font-semibold tracking-tight text-[#421020] sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs text-[#a28d94]">{description}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/admin/dashboard/stats", {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            response.status === 401 || response.status === 403
              ? "Your admin session may have expired. Please sign in again."
              : "Unable to load dashboard statistics."
          );
        }

        const result: DashboardStats = await response.json();

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading your dashboard."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const summary = data?.summary;
  const maxRevenue = Math.max(
    ...(data?.revenue_chart.map((item) => Number(item.revenue)) ?? [0]),
    1
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#5a0f2a] px-6 py-9 text-white shadow-sm sm:px-9 sm:py-11">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-5 -top-12 h-52 w-52 rounded-full border border-[#e5c58b]/20" />
        <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-[#e5c58b]/10 blur-3xl" />

        <div className="relative z-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#e5c58b]">
            EVERYTHING HAIR & CO.
          </p>

          <h1 className="mt-4 font-serif text-3xl sm:text-4xl">
            Have a beautiful day, Susan!
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">
            Here's what's happening in your store. Manage your collections,
            follow your sales and keep your customers looking beautiful.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/admin/products/new"
              className="rounded-full bg-[#e5c58b] px-5 py-3 text-sm font-semibold text-[#421020] transition hover:bg-[#f1d9a9]"
            >
              + Add a product
            </Link>

            <Link
              href="/admin/banners/new"
              className="rounded-full border border-white/30 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
            >
              Create a campaign
            </Link>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => window.location.reload()}
            className="ml-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a77a68]">
            STORE OVERVIEW
          </p>
          <h2 className="mt-2 font-serif text-2xl text-[#421020]">
            Your business at a glance
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Revenue"
            value={
              loading
                ? "..."
                : money(summary?.total_revenue ?? 0, summary?.currency ?? "NGN")
            }
            description="Revenue from paid orders"
            icon="₦"
          />

          <StatCard
            label="Total Orders"
            value={loading ? "..." : summary?.total_orders ?? 0}
            description="All orders received"
            icon="▤"
          />

          <StatCard
            label="Paid Orders"
            value={loading ? "..." : summary?.paid_orders ?? 0}
            description="Successfully paid orders"
            icon="✓"
          />

          <StatCard
            label="Pending Orders"
            value={loading ? "..." : summary?.pending_orders ?? 0}
            description="Orders awaiting processing"
            icon="◷"
          />
        </div>
      </section>

      {/* Revenue chart and order status */}
      <section className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#f0e5e8] bg-white p-5 shadow-[0_4px_20px_rgba(66,16,32,0.03)] sm:p-7 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a77a68]">
                SALES PERFORMANCE
              </p>
              <h2 className="mt-2 font-serif text-2xl text-[#421020]">
                Revenue overview
              </h2>
              <p className="mt-1 text-xs text-[#a28d94]">
                Paid revenue over the last seven days
              </p>
            </div>

            <span className="rounded-full bg-[#fbf1f3] px-3 py-2 text-xs font-medium text-[#7b2945]">
              Last 7 days
            </span>
          </div>

          {loading ? (
            <div className="mt-8 flex h-48 items-center justify-center text-sm text-gray-400">
              Loading revenue...
            </div>
          ) : (
            <div className="mt-8">
              <div className="flex h-48 items-end justify-between gap-2 border-b border-[#f0e5e8] pb-2">
                {data?.revenue_chart.map((item) => {
                  const revenue = Number(item.revenue);
                  const height =
                    revenue > 0
                      ? Math.max((revenue / maxRevenue) * 100, 5)
                      : 2;

                  return (
                    <div
                      key={item.date}
                      className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="mb-2 text-center text-[9px] text-[#9a858c] opacity-0 transition group-hover:opacity-100">
                        {money(revenue)}
                      </div>

                      <div
                        title={money(revenue)}
                        style={{ height: `${height}%` }}
                        className="w-full max-w-10 rounded-t-lg bg-[#8b3a55] transition hover:bg-[#5a0f2a]"
                      />

                      <span className="mt-3 text-[10px] text-[#9a858c]">
                        {dateLabel(item.date)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!data?.revenue_chart.some(
                (item) => Number(item.revenue) > 0
              ) && (
                <p className="mt-4 text-center text-xs text-[#a28d94]">
                  No paid revenue recorded during this period yet.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#f0e5e8] bg-white p-5 shadow-[0_4px_20px_rgba(66,16,32,0.03)] sm:p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a77a68]">
            ORDER MANAGEMENT
          </p>

          <h2 className="mt-2 font-serif text-2xl text-[#421020]">
            Order status
          </h2>

          <div className="mt-6 space-y-5">
            {[
              ["Processing", summary?.processing_orders ?? 0, "#9b6476"],
              ["Shipped", summary?.shipped_orders ?? 0, "#6483a0"],
              ["Delivered", summary?.delivered_orders ?? 0, "#648b71"],
              ["Cancelled", summary?.cancelled_orders ?? 0, "#bd7777"],
            ].map(([label, count, color]) => {
              const total = summary?.total_orders ?? 0;
              const percentage =
                total > 0 ? (Number(count) / total) * 100 : 0;

              return (
                <div key={String(label)}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#77666c]">{label}</span>
                    <span className="font-semibold text-[#421020]">
                      {loading ? "..." : count}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#f5edef]">
                    <div
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: color as string,
                      }}
                      className="h-full rounded-full transition-all"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <Link
            href="/admin/orders"
            className="mt-7 inline-flex text-sm font-semibold text-[#5a0f2a] hover:underline"
          >
            View all orders →
          </Link>
        </div>
      </section>

      {/* Top products */}
      <section className="rounded-2xl border border-[#f0e5e8] bg-white p-5 shadow-[0_4px_20px_rgba(66,16,32,0.03)] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a77a68]">
              PRODUCT PERFORMANCE
            </p>
            <h2 className="mt-2 font-serif text-2xl text-[#421020]">
              Top-selling products
            </h2>
          </div>

          <Link
            href="/admin/products"
            className="text-xs font-semibold text-[#5a0f2a] hover:underline"
          >
            Manage products →
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Loading products...
          </p>
        ) : !data?.top_products.length ? (
          <p className="py-10 text-center text-sm text-[#a28d94]">
            No paid product sales recorded yet.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[500px] text-left">
              <thead>
                <tr className="border-b border-[#f0e5e8] text-[10px] uppercase tracking-wider text-[#a28d94]">
                  <th className="pb-4 font-semibold">Product</th>
                  <th className="pb-4 font-semibold">Units sold</th>
                  <th className="pb-4 text-right font-semibold">Revenue</th>
                </tr>
              </thead>

              <tbody>
                {data.top_products.map((product, index) => (
                  <tr
                    key={product.product_id}
                    className="border-b border-[#f7f0f1] last:border-0"
                  >
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fbf1f3] font-serif text-sm text-[#7b2945]">
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium text-[#421020]">
                          {product.product_name}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 text-sm text-[#77666c]">
                      {product.units_sold}
                    </td>

                    <td className="py-4 text-right text-sm font-semibold text-[#421020]">
                      {money(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent orders */}
      <section className="rounded-2xl border border-[#f0e5e8] bg-white p-5 shadow-[0_4px_20px_rgba(66,16,32,0.03)] sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#a77a68]">
              CUSTOMER ACTIVITY
            </p>
            <h2 className="mt-2 font-serif text-2xl text-[#421020]">
              Recent orders
            </h2>
          </div>

          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#5a0f2a] hover:underline"
          >
            View all orders →
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-gray-400">
            Loading recent orders...
          </p>
        ) : !data?.recent_orders.length ? (
          <p className="py-10 text-center text-sm text-[#a28d94]">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-[#f0e5e8] text-[10px] uppercase tracking-wider text-[#a28d94]">
                  <th className="pb-4 font-semibold">Customer</th>
                  <th className="pb-4 font-semibold">Date</th>
                  <th className="pb-4 font-semibold">Amount</th>
                  <th className="pb-4 font-semibold">Order status</th>
                  <th className="pb-4 font-semibold">Payment</th>
                </tr>
              </thead>

              <tbody>
                {data.recent_orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#f7f0f1] last:border-0"
                  >
                    <td className="py-4">
                      <p className="text-sm font-semibold text-[#421020]">
                        {order.customer_name}
                      </p>
                      <p className="mt-1 text-xs text-[#a28d94]">
                        {order.customer_email || "Guest customer"}
                      </p>
                    </td>

                    <td className="py-4 text-xs text-[#77666c]">
                      {dateTimeLabel(order.created_at)}
                    </td>

                    <td className="py-4 text-sm font-semibold text-[#421020]">
                      {money(order.total, order.currency)}
                    </td>

                    <td className="py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-semibold capitalize ${statusStyle(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </td>

                    <td className="py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[10px] font-semibold capitalize ${statusStyle(order.payment_status)}`}
                      >
                        {order.payment_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#eee4df] pt-6 text-center">
        <p className="font-serif text-lg text-[#5a0f2a]">
          Everything Hair & Co.
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#a77a68]">
          Beauty. Confidence. Elegance.
        </p>
      </footer>
    </div>
  );
}
