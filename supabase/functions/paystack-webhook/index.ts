
import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "@supabase/supabase-js";
import { sendOrderConfirmationEmail } from "../_shared/order-confirmation-email.ts";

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

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return difference === 0;
}

async function verifyPaystackSignature(
  body: string,
  signature: string,
  secret: string,
): Promise<boolean> {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );

  const signatureBytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(body),
  );

  const expectedSignature = Array.from(
    new Uint8Array(signatureBytes),
  )
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return constantTimeEqual(
    expectedSignature,
    signature.toLowerCase(),
  );
}

function nairaToKobo(amount: string): string {
  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new Error("Invalid order amount.");
  }

  const [whole, fraction = ""] = amount.split(".");

  const kobo =
    BigInt(whole) * 100n +
    BigInt((fraction + "00").slice(0, 2));

  return kobo.toString();
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return jsonResponse(
        { error: "Method not allowed." },
        405,
      );
    }

    const paystackSecret = Deno.env.get("PAYSTACK_SECRET_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY",
    );

    if (!paystackSecret || !supabaseUrl || !serviceRoleKey) {
      console.error("Webhook environment configuration is missing.");

      return jsonResponse(
        { error: "Webhook is not configured." },
        500,
      );
    }

    const signature = req.headers.get("x-paystack-signature");

    if (!signature) {
      return jsonResponse(
        { error: "Missing Paystack signature." },
        401,
      );
    }

    // Verify the exact raw request body.
    const rawBody = await req.text();

    const signatureValid = await verifyPaystackSignature(
      rawBody,
      signature,
      paystackSecret,
    );

    if (!signatureValid) {
      return jsonResponse(
        { error: "Invalid webhook signature." },
        401,
      );
    }

    const event = JSON.parse(rawBody);

    if (event.event !== "charge.success") {
      return jsonResponse({ received: true });
    }

    const reference = event.data?.reference;

    if (
      typeof reference !== "string" ||
      !/^EH-[0-9a-f]{32}$/i.test(reference)
    ) {
      return jsonResponse(
        { error: "Invalid payment reference." },
        400,
      );
    }

    // Independently verify the transaction with Paystack.
    const verificationResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          Accept: "application/json",
        },
      },
    );

    if (!verificationResponse.ok) {
      console.error(
        "Paystack transaction verification request failed:",
        verificationResponse.status,
      );

      return jsonResponse(
        { error: "Unable to verify transaction." },
        502,
      );
    }

    const verificationResult = await verificationResponse.json();
    const transaction = verificationResult?.data;

    if (
      verificationResult?.status !== true ||
      transaction?.status !== "success" ||
      transaction?.reference !== reference ||
      transaction?.currency !== "NGN"
    ) {
      return jsonResponse(
        { error: "Transaction verification failed." },
        400,
      );
    }

    const supabase = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id,customer_email,status,payment_status,payment_reference,total,currency,shipping_confirmed",
      )
      .eq("payment_reference", reference)
      .maybeSingle();

    if (orderError) {
      console.error("Webhook order lookup failed:", orderError);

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

    // Validate transaction amount safely.
    if (
      !Number.isSafeInteger(transaction.amount) ||
      transaction.amount < 1
    ) {
      return jsonResponse(
        { error: "Invalid transaction amount." },
        400,
      );
    }

    const expectedAmount = nairaToKobo(String(order.total));

    if (
      String(transaction.amount) !== expectedAmount ||
      order.currency !== "NGN" ||
      typeof transaction.customer?.email !== "string" ||
      transaction.customer.email.toLowerCase() !==
        order.customer_email?.toLowerCase() ||
      transaction.metadata?.order_id !== order.id ||
      !order.shipping_confirmed
    ) {
      console.error(
        "Verified payment does not match the order.",
        { orderId: order.id },
      );

      return jsonResponse(
        { error: "Payment does not match the order." },
        400,
      );
    }

    // Duplicate successful webhook deliveries are safe.
    // Also attempt email delivery if the callback already paid the order.
    if (order.payment_status === "paid") {
      await sendOrderConfirmationEmail(supabase, order.id);

      return jsonResponse({
        received: true,
        verified: true,
        already_processed: true,
      });
    }

    if (
      order.payment_status !== "pending" ||
      order.status !== "pending"
    ) {
      return jsonResponse(
        { error: "Order is not awaiting payment." },
        409,
      );
    }

    // Atomically mark the order as paid and increment product counts.
    const {
      data: paymentResult,
      error: updateError,
    } = await supabase.rpc(
      "confirm_paid_order_and_increment_products",
      {
        p_order_id: order.id,
        p_payment_reference: reference,
      },
    );

    if (updateError) {
      console.error(
        "Atomic webhook payment confirmation failed:",
        updateError,
      );

      // Return 500 so Paystack can retry the webhook.
      return jsonResponse(
        { error: "Unable to process order payment. Please retry." },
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
        "Unexpected webhook payment confirmation result:",
        paymentResult,
      );

      return jsonResponse(
        { error: "Order payment processing requires retry." },
        500,
      );
    }

    // Send the order confirmation after payment is successfully recorded.
    await sendOrderConfirmationEmail(supabase, order.id);

    return jsonResponse({
      received: true,
      verified: true,
      order_id: order.id,
      already_processed: confirmation.already_processed === true,
    });
  } catch (error) {
    console.error("Paystack webhook error:", error);

    return jsonResponse(
      { error: "An unexpected webhook error occurred." },
      500,
    );
  }
});
