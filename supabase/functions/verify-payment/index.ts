
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { sendOrderConfirmationEmail } from "../_shared/order-confirmation-email.ts";

type SupabaseContext = {
  supabaseAdmin: any;
  authMode: "user" | "publishable";
  userClaims?: {
    id?: string;
    email?: string;
  };
};

type PaymentConfirmationResult = {
  processed?: boolean;
  already_processed?: boolean;
  order_id?: string;
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return Response.json(body, { status });
}

function isValidUUID(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

async function hashGuestToken(token: string): Promise<string> {
  const data = new TextEncoder().encode(token);
  const hash = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function safeCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let result = 0;

  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return result === 0;
}

function nairaToKobo(value: string | number): bigint {
  const amount = String(value);

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error("Invalid order amount.");
  }

  const [naira, fraction = ""] = amount.split(".");

  return (
    BigInt(naira) * 100n +
    BigInt((fraction + "00").slice(0, 2))
  );
}

export default {
  fetch: withSupabase(
    { auth: ["user", "publishable"] },
    async (req, ctx: SupabaseContext) => {
      try {
        if (req.method !== "POST") {
          return jsonResponse(
            { error: "Method not allowed." },
            405,
          );
        }

        const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");

        if (!paystackSecret) {
          return jsonResponse(
            { error: "Payment verification is not configured." },
            500,
          );
        }

        const body = await req.json();
        const { order_id, reference, guest_checkout_token } = body;

        if (
          !isValidUUID(order_id) ||
          typeof reference !== "string" ||
          reference.length < 5 ||
          reference.length > 100
        ) {
          return jsonResponse(
            { error: "Invalid verification details." },
            400,
          );
        }

        if (
          ctx.authMode !== "user" &&
          ctx.authMode !== "publishable"
        ) {
          return jsonResponse({ error: "Unauthorized." }, 401);
        }

        if (
          ctx.authMode === "publishable" &&
          (
            typeof guest_checkout_token !== "string" ||
            guest_checkout_token.length < 32
          )
        ) {
          return jsonResponse(
            { error: "Guest checkout token required." },
            401,
          );
        }

        const { data: order, error: orderError } =
          await ctx.supabaseAdmin
            .from("orders")
            .select(
              "id,user_id,customer_email,status,payment_status,payment_reference,guest_checkout_token_hash,guest_checkout_token_expires_at,total,currency,shipping_confirmed",
            )
            .eq("id", order_id)
            .maybeSingle();

        if (orderError) {
          console.error("Order lookup failed:", orderError);

          return jsonResponse(
            { error: "Unable to retrieve order." },
            500,
          );
        }

        if (!order) {
          return jsonResponse(
            { error: "Order not found." },
            404,
          );
        }

        // Verify registered-customer ownership.
        if (ctx.authMode === "user") {
          if (
            !ctx.userClaims?.id ||
            order.user_id !== ctx.userClaims.id
          ) {
            return jsonResponse(
              { error: "Order access denied." },
              403,
            );
          }
        }

        // Verify guest ownership.
        if (ctx.authMode === "publishable") {
          if (order.user_id !== null) {
            return jsonResponse(
              { error: "Order access denied." },
              403,
            );
          }

          if (
            !order.guest_checkout_token_hash ||
            !order.guest_checkout_token_expires_at
          ) {
            return jsonResponse(
              { error: "Invalid guest checkout." },
              401,
            );
          }

          if (
            new Date(order.guest_checkout_token_expires_at).getTime() <=
            Date.now()
          ) {
            return jsonResponse(
              { error: "Guest checkout token expired." },
              401,
            );
          }

          const submittedHash = await hashGuestToken(
            guest_checkout_token,
          );

          if (
            !safeCompare(
              submittedHash,
              order.guest_checkout_token_hash,
            )
          ) {
            return jsonResponse(
              { error: "Invalid guest checkout token." },
              401,
            );
          }
        }

        if (
          !order.payment_reference ||
          order.payment_reference !== reference
        ) {
          return jsonResponse(
            { error: "Payment reference mismatch." },
            400,
          );
        }

        if (!order.shipping_confirmed) {
          return jsonResponse(
            { error: "Order shipping is not confirmed." },
            409,
          );
        }

        if (
          order.currency !== "NGN" ||
          !order.customer_email
        ) {
          return jsonResponse(
            { error: "Invalid order payment details." },
            400,
          );
        }

        if (
          order.payment_status !== "pending" &&
          order.payment_status !== "paid"
        ) {
          return jsonResponse(
            { error: "Order is not eligible for verification." },
            409,
          );
        }

        // Verify directly with Paystack.
        const paystackResponse = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${paystackSecret}`,
              Accept: "application/json",
            },
          },
        );

        if (!paystackResponse.ok) {
          console.error(
            "Paystack verification HTTP error:",
            paystackResponse.status,
          );

          return jsonResponse(
            { error: "Unable to verify payment with Paystack." },
            502,
          );
        }

        const paystackResult = await paystackResponse.json();
        const transaction = paystackResult?.data;

        if (
          paystackResult?.status !== true ||
          !transaction
        ) {
          return jsonResponse(
            { error: "Paystack verification failed." },
            502,
          );
        }

        if (
          transaction.status !== "success" ||
          transaction.reference !== reference
        ) {
          return jsonResponse(
            {
              verified: false,
              message: "Payment has not been confirmed as successful.",
            },
            409,
          );
        }

        // Verify the exact amount and currency.
        const expectedAmount = nairaToKobo(order.total);

        if (
          !Number.isSafeInteger(transaction.amount) ||
          BigInt(transaction.amount) !== expectedAmount ||
          transaction.currency !== "NGN"
        ) {
          console.error(
            "Paystack amount or currency mismatch:",
            order.id,
          );

          return jsonResponse(
            {
              error: "Payment amount or currency does not match the order.",
            },
            409,
          );
        }

        // Verify the customer email.
        if (
          typeof transaction.customer?.email !== "string" ||
          transaction.customer.email.toLowerCase() !==
            order.customer_email.toLowerCase()
        ) {
          return jsonResponse(
            { error: "Payment customer email mismatch." },
            409,
          );
        }

        // Require the transaction to belong to this exact order.
        if (transaction.metadata?.order_id !== order.id) {
          return jsonResponse(
            { error: "Payment order metadata mismatch." },
            409,
          );
        }

        // Already-paid orders can still need their confirmation email.
        if (order.payment_status === "paid") {
          await sendOrderConfirmationEmail(
            ctx.supabaseAdmin,
            order.id,
          );

          return jsonResponse({
            verified: true,
            order_id: order.id,
            reference,
            payment_status: "paid",
            message: "Payment was already verified.",
          });
        }

        // Atomically mark the order as paid and increment product counts.
        const {
          data: paymentResult,
          error: updateError,
        } = await ctx.supabaseAdmin.rpc(
          "confirm_paid_order_and_increment_products",
          {
            p_order_id: order.id,
            p_payment_reference: reference,
          },
        );

        if (updateError) {
          console.error(
            "Atomic payment confirmation failed:",
            updateError,
          );

          return jsonResponse(
            {
              error: "Payment was verified, but order processing failed.",
            },
            500,
          );
        }

        const confirmation =
          paymentResult as PaymentConfirmationResult | null;

        if (
          !confirmation ||
          (
            confirmation.processed !== true &&
            confirmation.already_processed !== true
          )
        ) {
          console.error(
            "Unexpected payment confirmation result:",
            paymentResult,
          );

          return jsonResponse(
            { error: "Unable to confirm order processing." },
            500,
          );
        }

        // Send the email after payment is confirmed.
        // Email delivery failures do not reverse or invalidate payment.
        await sendOrderConfirmationEmail(
          ctx.supabaseAdmin,
          order.id,
        );

        return jsonResponse({
          verified: true,
          order_id: order.id,
          reference,
          payment_status: "paid",
          message: confirmation.already_processed
            ? "Payment was already verified."
            : "Payment successfully verified.",
        });
      } catch (error) {
        console.error(
          "Payment verification error:",
          error,
        );

        return jsonResponse(
          {
            error: "An unexpected error occurred during verification.",
          },
          500,
        );
      }
    },
  ),
};
