
type OrderEmailClient = {
  rpc: (name: string, args: Record<string, unknown>) => PromiseLike<{
    data: any;
    error: any;
  }>;
  from: (table: string) => any;
};

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

function formatMoney(value: number | string, currency: string): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
  }).format(Number(value));
}

export async function sendOrderConfirmationEmail(
  supabase: OrderEmailClient,
  orderId: string,
): Promise<void> {
  let claimed: boolean | null = null;

  try {
    const result = await supabase.rpc(
      "claim_order_confirmation_email",
      { p_order_id: orderId },
    );

    if (result.error) {
      console.error("Could not claim order confirmation email:", result.error);
      return;
    }

    claimed = result.data;
  } catch (error) {
    console.error("Email claim request failed:", error);
    return;
  }

  if (claimed !== true) return;

  try {
    const apiKey = Deno.env.get("BREVO_API_KEY");
    const senderEmail = Deno.env.get("BREVO_ORDER_SENDER_EMAIL");
    const senderName =
      Deno.env.get("BREVO_ORDER_SENDER_NAME") || "House Of Elysian";

    if (!apiKey || !senderEmail) {
      throw new Error("Brevo order email configuration is incomplete.");
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(
        "id,customer_email,recipient_name,recipient_phone,address_line1,address_line2,city,state,country,postal_code,subtotal,shipping_fee,total,currency,payment_reference,created_at,payment_status",
      )
      .eq("id", orderId)
      .single();

    if (orderError || !order) {
      throw new Error("Could not retrieve the paid order.");
    }

    if (order.payment_status !== "paid" || !order.customer_email) {
      throw new Error("Order is not paid or has no customer email.");
    }

    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(
        "product_name,quantity,unit_price,subtotal,variant_sku,selected_options",
      )
      .eq("order_id", orderId);

    if (itemsError || !items?.length) {
      throw new Error("Could not retrieve the order items.");
    }

    const currency = order.currency || "NGN";
    const customerName = escapeHtml(order.recipient_name || "Customer");
    const orderReference = escapeHtml(order.payment_reference || order.id);

    const itemRows = items.map((item: any) => {
      const name = escapeHtml(item.product_name || "Product");
      const sku = item.variant_sku
        ? `<br><small>SKU: ${escapeHtml(item.variant_sku)}</small>`
        : "";

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #eee;">
            ${name}${sku}
          </td>
          <td style="padding:12px;border-bottom:1px solid #eee;text-align:center;">
            ${Number(item.quantity)}
          </td>
          <td style="padding:12px;border-bottom:1px solid #eee;text-align:right;">
            ${escapeHtml(formatMoney(item.subtotal, currency))}
          </td>
        </tr>
      `;
    }).join("");

    const address = [
      order.address_line1,
      order.address_line2,
      order.city,
      order.state,
      order.postal_code,
      order.country,
    ].filter(Boolean).map(escapeHtml).join(", ");

    const total = formatMoney(order.total, currency);
    const subtotal = formatMoney(order.subtotal, currency);
    const shipping = formatMoney(order.shipping_fee, currency);

    const htmlContent = `
      <div style="font-family:Arial,sans-serif;color:#333;max-width:650px;margin:auto;">
        <div style="background:#5B2E91;color:white;padding:28px;text-align:center;">
          <h1 style="margin:0;">House Of Elysian</h1>
        </div>

        <div style="padding:28px 20px;">
          <h2>Thank you for your order, ${customerName}!</h2>
          <p>Your payment was successful and your order is now being processed.</p>

          <p><strong>Order reference:</strong> ${orderReference}</p>

          <h3>Order summary</h3>
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr>
                <th style="padding:12px;text-align:left;border-bottom:2px solid #ddd;">Item</th>
                <th style="padding:12px;text-align:center;border-bottom:2px solid #ddd;">Qty</th>
                <th style="padding:12px;text-align:right;border-bottom:2px solid #ddd;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>

          <div style="margin-top:20px;text-align:right;line-height:1.8;">
            <div>Subtotal: ${escapeHtml(subtotal)}</div>
            <div>Shipping: ${escapeHtml(shipping)}</div>
            <div style="font-size:18px;font-weight:bold;">
              Total paid: ${escapeHtml(total)}
            </div>
          </div>

          <h3>Delivery details</h3>
          <p>${customerName}<br>${address}<br>${escapeHtml(order.recipient_phone)}</p>

          <p>We'll keep you updated as your order progresses.</p>
          <p>Thank you for shopping with House Of Elysian.</p>
        </div>
      </div>
    `;

    const textContent = [
      `Thank you for your order, ${order.recipient_name || "Customer"}!`,
      "Your payment was successful and your order is being processed.",
      `Order reference: ${order.payment_reference || order.id}`,
      "",
      "Order items:",
      ...items.map((item: any) =>
        `${item.product_name} x ${item.quantity} - ${formatMoney(item.subtotal, currency)}`
      ),
      "",
      `Subtotal: ${subtotal}`,
      `Shipping: ${shipping}`,
      `Total paid: ${total}`,
      "",
      `Delivery address: ${address}`,
      `Phone: ${order.recipient_phone || ""}`,
      "",
      "Thank you for shopping with House Of Elysian.",
    ].join("\n");

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: [{ email: order.customer_email, name: order.recipient_name }],
        subject: `Order confirmation - ${orderReference}`,
        htmlContent,
        textContent,
      }),
    });

    if (!response.ok) {
      const responseText = await response.text();
      throw new Error(
        `Brevo rejected the email (${response.status}): ${responseText}`,
      );
    }

    const { error: sentError } = await supabase.rpc(
      "mark_order_confirmation_email_sent",
      { p_order_id: orderId },
    );

    if (sentError) {
      console.error("Email sent but delivery status update failed:", sentError);
    } else {
      console.log("Order confirmation email sent:", orderId);
    }
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Unknown email delivery error";

    console.error("Order confirmation email failed:", message);

    try {
      const { error: failedError } = await supabase.rpc(
        "mark_order_confirmation_email_failed",
        {
          p_order_id: orderId,
          p_error: message,
        },
      );

      if (failedError) {
        console.error("Could not record email failure:", failedError);
      }
    } catch (statusError) {
      console.error("Could not update email failure status:", statusError);
    }
  }
}
