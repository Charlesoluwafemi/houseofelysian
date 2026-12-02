
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const apiKey = Deno.env.get("BREVO_API_KEY");
    const senderEmail = Deno.env.get("BREVO_SENDER_EMAIL");
    const senderName = Deno.env.get("BREVO_SENDER_NAME");
    const recipientList = Deno.env.get("BOOKING_NOTIFICATION_EMAILS");

    if (!apiKey || !senderEmail || !senderName || !recipientList) {
      return jsonResponse({ error: "Email configuration is incomplete." }, 500);
    }

    const body = await req.json();

    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const service = String(body.service ?? "").trim();
    const date = String(body.date ?? "").trim();
    const condition = String(body.condition ?? "").trim();

    if (!name || !phone || !service || !date || !condition) {
      return jsonResponse({ error: "Please complete all booking fields." }, 400);
    }

    if (
      name.length > 120 ||
      phone.length > 40 ||
      service.length > 120 ||
      date.length > 40 ||
      condition.length > 1000
    ) {
      return jsonResponse({ error: "One or more fields are too long." }, 400);
    }

    const recipients = recipientList
      .split(",")
      .map((email) => email.trim())
      .filter(Boolean)
      .map((email) => ({ email }));

    if (recipients.length === 0) {
      return jsonResponse({ error: "No notification recipients configured." }, 500);
    }

    const emailResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: recipients,
        subject: `New Revamp Studio Booking — ${name}`,
        textContent: [
          "A new Revamp Studio booking has been submitted.",
          "",
          `Full Name: ${name}`,
          `WhatsApp Phone: ${phone}`,
          `Service: ${service}`,
          `Preferred Date: ${date}`,
          `Wig Length / Condition: ${condition}`,
        ].join("\n"),
        htmlContent: `
          <h2>New Revamp Studio Booking</h2>
          <p><strong>Full Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>WhatsApp Phone:</strong> ${escapeHtml(phone)}</p>
          <p><strong>Service:</strong> ${escapeHtml(service)}</p>
          <p><strong>Preferred Date:</strong> ${escapeHtml(date)}</p>
          <p><strong>Wig Length / Condition:</strong> ${escapeHtml(condition)}</p>
        `,
      }),
    });

    if (!emailResponse.ok) {
      const errorDetails = await emailResponse.text();
      console.error("Brevo email error:", errorDetails);
      return jsonResponse({ error: "Unable to send booking notification." }, 502);
    }

    return jsonResponse({ success: true, message: "Booking notification sent." });
  } catch (error) {
    console.error("Booking function error:", error);
    return jsonResponse({ error: "Unable to process booking." }, 500);
  }
});
