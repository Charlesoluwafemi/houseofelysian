
import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

type SupabaseContext = {
  supabaseAdmin: any;
  authMode: string;
  userClaims?: {
    id?: string;
    email?: string;
  };
};

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
) {
  return Response.json(body, { status });
}

function isValidUUID(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return difference === 0;
}

function nairaToKobo(amount: string): string {
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error("Invalid order amount.");
  }

  const [whole, fraction = ""] = amount.split(".");

  const kobo =
    BigInt(whole) * 100n +
    BigInt((fraction + "00").slice(0, 2));

  if (
    kobo <= 0n ||
    kobo > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    throw new Error("Order amount is outside the supported range.");
  }

  return kobo.toString();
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
            { error: "Payment service is not configured." },
            500,
          );
        }

        const body = await req.json();

        const orderId = body.order_id;
        const guestToken = body.guest_checkout_token;

        if (
          typeof orderId !== "string" ||
          !isValidUUID(orderId)
        ) {
          return jsonResponse(
            { error: "A valid order ID is required." },
            400,
          );
        }

        if (
          ctx.authMode === "publishable" &&
          (typeof guestToken !== "string" || guestToken.length < 32)
        ) {
          return jsonResponse(
            { error: "A valid guest checkout token is required." },
            401,
          );
        }

        if (
          ctx.authMode !== "user" &&
          ctx.authMode !== "publishable"
        ) {
          return jsonResponse(
            { error: "Unauthorized." },
            401,
          );
        }

        // Retrieve the authoritative order from the database.
        const { data: order, error: orderError } =
          await ctx.supabaseAdmin
            .from("orders")
            .select(`
              id,
              user_id,
              customer_email,
              status,
              payment_status,
              payment_reference,
              payment_authorization_url,
              guest_checkout_token_hash,
              guest_checkout_token_expires_at,
              total,
              currency,
              shipping_confirmed
            `)
            .eq("id", orderId)
            .maybeSingle();

        if (orderError) {
          console.error("Order lookup failed:", orderError);

          return jsonResponse(
            { error: "Unable to retrieve the order." },
            500,
          );
        }

        if (!order) {
          return jsonResponse(
            { error: "Order not found." },
            404,
          );
        }

        // Verify registered customer ownership.
        if (ctx.authMode === "user") {
          const authenticatedUserId = ctx.userClaims?.id;

          if (
            !authenticatedUserId ||
            order.user_id !== authenticatedUserId
          ) {
            return jsonResponse(
              { error: "You are not authorized to pay for this order." },
              403,
            );
          }
        }

        // Verify guest checkout ownership.
        if (ctx.authMode === "publishable") {
          if (order.user_id !== null) {
            return jsonResponse(
              { error: "Invalid guest order." },
              403,
            );
          }

          if (
            !order.guest_checkout_token_hash ||
            !order.guest_checkout_token_expires_at
          ) {
            return jsonResponse(
              { error: "Guest checkout authorization is unavailable." },
              401,
            );
          }

          const expiresAt = new Date(
            order.guest_checkout_token_expires_at,
          ).getTime();

          if (
            !Number.isFinite(expiresAt) ||
            expiresAt <= Date.now()
          ) {
            return jsonResponse(
              { error: "Guest checkout token has expired." },
              401,
            );
          }

          const submittedHash = await hashToken(guestToken);

          if (
            !constantTimeEqual(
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

        // Only pending, unpaid orders can be paid.
        if (
          order.status !== "pending" ||
          order.payment_status !== "pending"
        ) {
          return jsonResponse(
            { error: "This order is not available for payment." },
            409,
          );
        }

        if (!order.shipping_confirmed) {
          return jsonResponse(
            { error: "Order shipping has not been confirmed." },
            409,
          );
        }

        if (order.currency !== "NGN") {
          return jsonResponse(
            { error: "Only NGN payments are currently supported." },
            409,
          );
        }

        if (!order.customer_email) {
          return jsonResponse(
            { error: "Order customer email is missing." },
            400,
          );
        }

        // Reuse an existing initialized payment URL.
        if (
          order.payment_reference &&
          order.payment_authorization_url
        ) {
          return jsonResponse({
            authorization_url: order.payment_authorization_url,
            reference: order.payment_reference,
          });
        }

        // A reference without a saved URL may represent an
        // earlier Paystack request whose result was not saved.
        // Do not initialize it again blindly.
        if (order.payment_reference) {
          return jsonResponse(
            {
              error: "Payment initialization requires reconciliation. Please contact support before retrying.",
            },
            409,
          );
        }

        const amount = nairaToKobo(String(order.total));

        const reference =
          `EH-${order.id.replaceAll("-", "")}`;

        // Atomically reserve the reference. Only the request
        // that successfully updates this row may contact Paystack.
        const { data: reservedOrder, error: referenceError } =
          await ctx.supabaseAdmin
            .from("orders")
            .update({
              payment_reference: reference,
            })
            .eq("id", order.id)
            .is("payment_reference", null)
            .eq("payment_status", "pending")
            .eq("status", "pending")
            .select("id")
            .maybeSingle();

        if (referenceError) {
          console.error(
            "Payment reference reservation failed:",
            referenceError,
          );

          return jsonResponse(
            { error: "Unable to prepare payment." },
            500,
          );
        }

        if (!reservedOrder) {
          return jsonResponse(
            {
              error: "Payment initialization is already in progress or requires reconciliation. Please try again shortly.",
            },
            409,
          );
        }

        const callbackUrl = Deno.env.get(
          "PAYSTACK_CALLBACK_URL",
        );

        const paystackPayload: Record<string, unknown> = {
          email: order.customer_email,
          amount,
          currency: "NGN",
          reference,
          metadata: {
            order_id: order.id,
          },
        };

        if (callbackUrl) {
          paystackPayload.callback_url = callbackUrl;
        }

        // Initialize the transaction directly with Paystack.
        const paystackResponse = await fetch(
          "https://api.paystack.co/transaction/initialize",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${paystackSecret}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(paystackPayload),
          },
        );

        const paystackResult = await paystackResponse.json();

        if (
          !paystackResponse.ok ||
          paystackResult.status !== true ||
          typeof paystackResult.data?.authorization_url !== "string"
        ) {
          console.error(
            "Paystack initialization failed:",
            paystackResult.message,
          );

          return jsonResponse(
            {
              error: "Unable to initialize payment. Contact support if the issue persists.",
            },
            502,
          );
        }

        const authorizationUrl =
          paystackResult.data.authorization_url;

        // Save the authorization URL against the reserved order.
        const { data: updatedOrder, error: updateError } =
          await ctx.supabaseAdmin
            .from("orders")
            .update({
              payment_authorization_url: authorizationUrl,
            })
            .eq("id", order.id)
            .eq("payment_reference", reference)
            .eq("payment_status", "pending")
            .eq("status", "pending")
            .select("id")
            .maybeSingle();

        if (updateError || !updatedOrder) {
          console.error(
            "Payment authorization URL update failed:",
            updateError,
          );

          return jsonResponse(
            {
              error: "Payment was initialized but could not be saved. Contact support before retrying.",
            },
            500,
          );
        }

        return jsonResponse({
          authorization_url: authorizationUrl,
          reference,
        });
      } catch (error) {
        console.error("Initialize payment error:", error);

        return jsonResponse(
          { error: "An unexpected payment initialization error occurred." },
          500,
        );
      }
    },
  ),
};
