
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCart } from "../../../components/CartProvider";
import { createClient } from "../../../lib/supabase/client";

type PaymentState = "verifying" | "success" | "failed";

export default function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useCart();

  const [state, setState] = useState<PaymentState>("verifying");
  const [message, setMessage] = useState(
    "Confirming your payment. Please wait.",
  );

  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function verifyPayment() {
      try {
        const reference =
          searchParams.get("reference") ||
          searchParams.get("trxref");

        const orderId = sessionStorage.getItem(
          "everything-hair-pending-order-id",
        );

        if (!reference || !orderId) {
          throw new Error(
            "We couldn't find your payment reference or order details.",
          );
        }

        const supabase = createClient();

        const {
          data: { session },
        } = await supabase.auth.getSession();

        const guestToken = sessionStorage.getItem(
          `everything-hair-guest-token:${orderId}`,
        );

        if (!session?.access_token && !guestToken) {
          throw new Error(
            "Your checkout authorization is unavailable. Please contact support with your payment reference.",
          );
        }

        const { data, error } =
          await supabase.functions.invoke("verify-payment", {
            body: {
              order_id: orderId,
              reference,
              ...(guestToken
                ? { guest_checkout_token: guestToken }
                : {}),
            },
          });

        if (error) {
          throw new Error(
            error.message || "Unable to verify your payment.",
          );
        }

        if (!data?.verified) {
          throw new Error(
            data?.error || "Your payment has not been confirmed.",
          );
        }

        clearCart();

        sessionStorage.removeItem(
          "everything-hair-pending-order-id",
        );

        sessionStorage.removeItem(
          `everything-hair-guest-token:${orderId}`,
        );

        setState("success");
        setMessage(
          "Your payment has been confirmed and your order is being processed.",
        );
      } catch (error) {
        console.error("Payment verification failed:", error);

        setState("failed");

        setMessage(
          error instanceof Error
            ? error.message
            : "We couldn't confirm your payment. Please contact support.",
        );
      }
    }

    verifyPayment();
  }, [searchParams, clearCart]);

  return (
    <main className="min-h-screen bg-[#FFF8EF] text-[#4B2E1E] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg text-center">
        {state === "verifying" && (
          <div className="mx-auto mb-6 h-12 w-12 rounded-full border-4 border-[#D6B477]/30 border-t-[#4B2E1E] animate-spin" />
        )}

        {state === "success" && (
          <div className="text-6xl mb-6 text-[#0B3D2E]">✓</div>
        )}

        {state === "failed" && (
          <div className="text-6xl mb-6 text-[#4B2E1E]">!</div>
        )}

        <h1 className="text-2xl md:text-3xl font-semibold text-[#4B2E1E]">
          {state === "verifying"
            ? "VERIFYING YOUR PAYMENT"
            : state === "success"
              ? "ORDER CONFIRMED"
              : "PAYMENT NOT CONFIRMED"}
        </h1>

        <p className="text-sm text-[#4B2E1E]/80 leading-relaxed mt-4">
          {message}
        </p>

        {state === "success" && (
          <Link
            href="/"
            className="inline-block mt-8 bg-[#4B2E1E] text-[#FFF8EF] px-8 py-4 text-sm font-semibold tracking-wide hover:bg-[#0B3D2E] transition"
          >
            CONTINUE SHOPPING
          </Link>
        )}

        {state === "failed" && (
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
            <Link
              href="/cart"
              className="bg-[#4B2E1E] text-[#FFF8EF] px-8 py-4 text-sm font-semibold hover:bg-[#0B3D2E] transition"
            >
              RETURN TO BAG
            </Link>

            <Link
              href="/contact"
              className="border border-[#D6B477] text-[#4B2E1E] px-8 py-4 text-sm font-semibold hover:bg-[#D6B477]/15 transition"
            >
              CONTACT SUPPORT
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
