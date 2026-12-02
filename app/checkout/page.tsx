
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCart } from "../../components/CartProvider";
import { useCurrency } from "../../components/CurrencyProvider";
import { createClient } from "../../lib/supabase/client";

type CheckoutForm = {
  customer_email: string;
  recipient_name: string;
  recipient_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
};

const initialForm: CheckoutForm = {
  customer_email: "",
  recipient_name: "",
  recipient_phone: "",
  address_line1: "",
  address_line2: "",
  city: "",
  state: "",
  country: "Nigeria",
  postal_code: "",
};

export default function CheckoutPage() {
  const { items, subtotal, hydrated } = useCart();
  const { formatPrice } = useCurrency();

  const supabase = useMemo(() => createClient(), []);

  const [form, setForm] = useState<CheckoutForm>(initialForm);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (session?.user) {
        setIsSignedIn(true);

        setForm((current) => ({
          ...current,
          customer_email:
            session.user.email || current.customer_email,
        }));
      }

      setLoading(false);
    }

    loadSession();

    return () => {
      mounted = false;
    };
  }, [supabase]);

  function updateField(
    field: keyof CheckoutForm,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleCheckout(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setMessage("");

    if (items.length === 0) {
      setMessage("Your shopping bag is empty.");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const orderPayload = {
        ...form,
        address_line2: form.address_line2 || null,
        postal_code: form.postal_code || null,
        items: items.map((item) => ({
          variant_id: item.variantId,
          quantity: item.quantity,
        })),
      };

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      const apiBaseUrl =
  process.env.NODE_ENV === "development"
    ? (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "")
    : "";

let orderEndpoint = `${apiBaseUrl}/api/v1/orders/guest`;

if (session?.access_token) {
  orderEndpoint = `${apiBaseUrl}/api/v1/orders`;

  headers.Authorization = `Bearer ${session.access_token}`;
}

      // Create the order through FastAPI.
      const orderResponse = await fetch(orderEndpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(orderPayload),
      });

      const order = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          order.detail || "Unable to create your order.",
        );
      }

      // Keep the order ID available after Paystack redirects back.
      sessionStorage.setItem(
        "everything-hair-pending-order-id",
        order.id,
      );

      const guestToken = order.guest_checkout_token;

      if (!session?.access_token) {
        if (!guestToken) {
          throw new Error(
            "Guest checkout authorization was not returned.",
          );
        }

        // Keep the guest token out of the redirect URL.
        sessionStorage.setItem(
          `everything-hair-guest-token:${order.id}`,
          guestToken,
        );
      }

      // Initialize Paystack through the Supabase Edge Function.
      const { data: payment, error: paymentError } =
        await supabase.functions.invoke("initialize-payment", {
          body: {
            order_id: order.id,
            ...(guestToken
              ? { guest_checkout_token: guestToken }
              : {}),
          },
        });

      if (paymentError) {
        throw new Error(
          paymentError.message || "Unable to initialize payment.",
        );
      }

      if (!payment?.authorization_url) {
        throw new Error(
          payment?.error || "Paystack authorization URL is missing.",
        );
      }

      // Redirect the customer to Paystack.
      window.location.assign(payment.authorization_url);
    } catch (error) {
      console.error("Checkout failed:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong during checkout.",
      );

      setSubmitting(false);
    }
  }

  if (!hydrated || loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FFF8EF] text-[#4B2E1E]">
        <p className="text-sm text-[#4B2E1E]">
          Preparing your checkout...
        </p>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E] flex flex-col items-center justify-center px-4">
        <h1 className="text-2xl font-semibold text-[#4B2E1E]">
          YOUR BAG IS EMPTY
        </h1>

        <Link
          href="/"
          className="mt-6 bg-[#4B2E1E] text-[#FFF8EF] px-8 py-3 text-sm font-semibold hover:bg-[#0B3D2E] transition"
        >
          EXPLORE THE COLLECTION
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <div className="mb-8">
          <Link
            href="/cart"
            className="text-sm text-[#4B2E1E] underline underline-offset-4 hover:text-[#0B3D2E] transition"
          >
            Back to shopping bag
          </Link>

          <h1 className="text-2xl md:text-3xl font-semibold text-[#4B2E1E] mt-5">
            CHECKOUT
          </h1>

          <p className="text-sm text-[#4B2E1E]/75 mt-2">
            Enter your delivery information to complete your order.
          </p>
        </div>

        <form
          onSubmit={handleCheckout}
          className="grid grid-cols-1 lg:grid-cols-3 gap-10"
        >
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-[#4B2E1E] mb-5">
                CUSTOMER INFORMATION
              </h2>

              <p className="text-xs text-[#4B2E1E]/75 mb-4">
                {isSignedIn
                  ? "You're checking out with your signed-in account."
                  : "You can complete your purchase without creating an account."}
              </p>

              <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                Email address *
              </label>

              <input
                type="email"
                required
                autoComplete="email"
                value={form.customer_email}
                onChange={(event) =>
                  updateField("customer_email", event.target.value)
                }
                className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                placeholder="you@example.com"
              />
            </section>

            <section>
              <h2 className="text-lg font-semibold text-[#4B2E1E] mb-5">
                DELIVERY INFORMATION
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Recipient's full name *
                  </label>

                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    autoComplete="name"
                    value={form.recipient_name}
                    onChange={(event) =>
                      updateField("recipient_name", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="Full name"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Phone number *
                  </label>

                  <input
                    type="tel"
                    required
                    minLength={7}
                    maxLength={30}
                    autoComplete="tel"
                    value={form.recipient_phone}
                    onChange={(event) =>
                      updateField("recipient_phone", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="+234..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Address *
                  </label>

                  <input
                    required
                    minLength={5}
                    maxLength={255}
                    autoComplete="address-line1"
                    value={form.address_line1}
                    onChange={(event) =>
                      updateField("address_line1", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="Street address"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Apartment, suite, etc. (optional)
                  </label>

                  <input
                    maxLength={255}
                    autoComplete="address-line2"
                    value={form.address_line2}
                    onChange={(event) =>
                      updateField("address_line2", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="Apartment, suite, unit"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    City *
                  </label>

                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(event) =>
                      updateField("city", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="City"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    State / Province *
                  </label>

                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="address-level1"
                    value={form.state}
                    onChange={(event) =>
                      updateField("state", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="State or province"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Country *
                  </label>

                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="country-name"
                    value={form.country}
                    onChange={(event) =>
                      updateField("country", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="Country"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#4B2E1E] mb-2">
                    Postal code (optional)
                  </label>

                  <input
                    maxLength={20}
                    autoComplete="postal-code"
                    value={form.postal_code}
                    onChange={(event) =>
                      updateField("postal_code", event.target.value)
                    }
                    className="w-full bg-white text-[#4B2E1E] placeholder:text-[#4B2E1E]/45 border border-[#D6B477] px-4 py-3 text-sm outline-none focus:border-[#4B2E1E] focus:ring-1 focus:ring-[#4B2E1E]"
                    placeholder="Postal code"
                  />
                </div>
              </div>
            </section>

            {message && (
              <div className="border border-[#D6B477] bg-[#4B2E1E] p-4 text-sm text-[#FFF8EF]">
                {message}
              </div>
            )}
          </div>

          <aside>
            <div className="bg-white border border-[#D6B477] p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#4B2E1E] mb-6">
                ORDER SUMMARY
              </h2>

              <div className="space-y-5">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#4B2E1E]">
                        {item.name}
                      </p>

                      <p className="text-xs text-[#4B2E1E]/65 mt-1">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="text-sm font-semibold text-[#4B2E1E] whitespace-nowrap">
                      {formatPrice(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#D6B477] mt-6 pt-5 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-[#4B2E1E]/75">Subtotal</span>
                  <span className="font-semibold text-[#4B2E1E]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-[#4B2E1E]/75">Shipping</span>
                  <span className="font-bold text-[#0B3D2E]">
                    FREE
                  </span>
                </div>

                <p className="text-xs text-[#4B2E1E]/65">
                  Free shipping to all destinations during our payment testing.
                </p>
              </div>

              <div className="border-t border-[#D6B477] mt-5 pt-5">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-[#4B2E1E]">
                    Estimated total
                  </span>

                  <span className="text-lg font-bold text-[#4B2E1E]">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <p className="text-xs text-[#4B2E1E]/65 mt-3 leading-relaxed">
                  Your order total will be calculated and saved securely by
                  our server. Shipping is currently free for this test.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-7 bg-[#4B2E1E] text-[#FFF8EF] py-4 text-sm font-semibold tracking-wide hover:bg-[#0B3D2E] transition disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting
                  ? "PREPARING YOUR PAYMENT..."
                  : "CONTINUE TO PAYMENT"}
              </button>

              <p className="text-xs text-[#4B2E1E]/65 text-center mt-4 leading-relaxed">
                Secure payment powered by Paystack. Your payment will be
                processed in Nigerian Naira (NGN).
              </p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
