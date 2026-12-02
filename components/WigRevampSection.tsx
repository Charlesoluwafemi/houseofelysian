
"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const WHATSAPP_NUMBER = "2290145839780";

const services = [
  {
    icon: "✂️",
    name: "Bespoke Custom Outfits",
    description:
      "Have an outfit made exclusively for you. From the design and fabric to the finishing, every detail is tailored to your taste.",
  },
  {
    icon: "🧵",
    name: "Traditional & Cultural Wear",
    description:
      "Custom-made traditional outfits for engagements, ceremonies, celebrations and special cultural occasions.",
  },
  {
    icon: "✨",
    name: "Special Occasion Wear",
    description:
      "Make an entrance at weddings, birthdays, date nights and special events with an outfit created just for you.",
  },
];

const outfitTypes = [
  "Gown",
  "Evening Dress",
  "Casual Dress",
  "Two-Piece Set",
  "Skirt and Blouse",
  "Trousers and Top",
  "Jumpsuit",
  "Suit",
  "Agbada",
  "Kaftan",
  "Traditional Attire",
  "Corset Outfit",
  "Other",
];

const styleOptions = [
  "Fitted / Bodycon",
  "Mermaid",
  "A-Line",
  "Corset",
  "Flowing / Flared",
  "Straight Cut",
  "Peplum",
  "Off-Shoulder",
  "Halter Neck",
  "Oversized",
  "Traditional",
  "Not Sure Yet",
];

const occasions = [
  "Wedding",
  "Wedding Guest",
  "Engagement",
  "Traditional Ceremony",
  "Birthday",
  "Date Night",
  "Dinner / Gala",
  "Graduation",
  "Church Event",
  "Work / Corporate",
  "Casual Wear",
  "Photoshoot",
  "Other",
];

const fabricOptions = [
  "I have my own fabric",
  "I need House Of Elysian to source fabric",
  "Lace",
  "Ankara",
  "Aso-Oke",
  "Satin",
  "Chiffon",
  "Silk",
  "Velvet",
  "Crepe",
  "Organza",
  "Not sure yet",
];

const budgetOptions = [
  "Below ₦50,000",
  "₦50,000 – ₦100,000",
  "₦100,000 – ₦200,000",
  "₦200,000 – ₦350,000",
  "₦350,000 – ₦500,000",
  "Above ₦500,000",
  "Let's discuss",
];

export default function WigRevampSection() {
  const [service, setService] = useState("Bespoke Custom Outfits");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState(false);

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const getValue = (key: string) =>
      String(formData.get(key) || "").trim() || "Not specified";

    const name = getValue("name");
    const phone = getValue("phone");
    const date = getValue("date");

    const details = [
      `Outfit Type: ${getValue("outfit_type")}`,
      `Preferred Style: ${getValue("style")}`,
      `Occasion: ${getValue("occasion")}`,
      `Fabric Preference: ${getValue("fabric")}`,
      `Preferred Colour: ${getValue("colour")}`,
      `Measurements / Size: ${getValue("measurements")}`,
      `Budget: ${getValue("budget")}`,
      `Design Reference: ${getValue("reference")}`,
      `Additional Details: ${getValue("details")}`,
    ].join("\n");

    const message = [
      "Hello House Of Elysian! I'd like to make a bespoke clothing request.",
      "",
      `Full Name: ${name}`,
      `WhatsApp Phone: ${phone}`,
      `Service: ${service}`,
      `Event Date: ${date}`,
      "",
      details,
      "",
      "Please let me know the next steps for my custom outfit.",
    ].join("\n");

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    const whatsappWindow = window.open("about:blank", "_blank");

    setIsSubmitting(true);
    setBookingMessage("");
    setBookingError(false);

    try {
      const supabase = createClient();

    const { error } = await supabase
  .from("revamp_bookings")
  .insert({
    name,
    phone,
    service,
    outfit_type: getValue("outfit_type"),
    style: getValue("style"),
    occasion: getValue("occasion"),
    fabric: getValue("fabric"),
    colour: getValue("colour"),
    budget: getValue("budget"),
    event_date: date,
    measurements: getValue("measurements"),
    reference_url: getValue("reference"),
    details: getValue("details"),
  });

if (error) throw error;
      setBookingMessage(
        "Your custom clothing request has been submitted successfully! Opening WhatsApp..."
      );

      form.reset();
      setService("Bespoke Custom Outfits");

      if (whatsappWindow) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        setBookingMessage(
          "Your request was submitted successfully. Please contact us on WhatsApp to continue."
        );
      }
    } catch (error) {
      console.error("Custom clothing request submission failed:", error);

      if (whatsappWindow) whatsappWindow.close();

      setBookingError(true);
      setBookingMessage(
        "We couldn't submit your request right now. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputClass =
    "h-14 w-full min-w-0 rounded-full border border-[#D6B477]/60 bg-[#FFF8EF] px-5 text-sm text-[#4B2E1E] outline-none transition placeholder:text-[#4B2E1E]/50 focus:border-[#D6B477] focus:ring-2 focus:ring-[#D6B477]/40";

  const selectClass =
    "h-14 w-full min-w-0 rounded-full border border-[#D6B477]/60 bg-[#FFF8EF] px-5 text-sm text-[#4B2E1E] outline-none focus:border-[#D6B477] focus:ring-2 focus:ring-[#D6B477]/40";

  const labelClass =
    "mb-3 block text-xs font-semibold uppercase tracking-[0.15em] text-[#D6B477]";

  return (
    <section
      id="custom-clothing"
      className="w-full overflow-hidden bg-[#4B2E1E] py-12 text-[#FFF8EF] sm:py-16 lg:py-20"
    >
      <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 lg:grid-cols-[1.15fr_0.85fr]">
        {/* LEFT: INTRODUCTION AND SERVICES */}
        <div className="bg-[#4B2E1E] px-5 py-12 text-[#FFF8EF] sm:px-10 lg:px-12 lg:py-16 xl:px-16">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D6B477]">
              House Of Elysian | Bespoke Studio
            </span>

            <h2 className="mt-7 font-serif text-[clamp(3rem,6vw,5.5rem)] leading-[0.91] tracking-[-0.045em] text-[#D6B477]">
              Made For
              <br />
              <span className="italic text-[#FFF8EF]">Your Style.</span>
              <br />
              Made For You.
            </h2>

            <p className="mt-7 max-w-2xl text-sm leading-7 text-[#FFF8EF]/90 sm:text-base sm:leading-8">
              Your style deserves more than off-the-rack fashion. At House Of
              Elysian, we create clothing around your taste, measurements and
              vision. From the first sketch to the final fitting, let's bring
              your perfect outfit to life.
            </p>
          </div>

          {/* SERVICE CARDS */}
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {services.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setService(item.name)}
                aria-pressed={service === item.name}
                className={`rounded-[24px] p-6 text-left transition duration-300 ${
                  service === item.name
                    ? "border-2 border-[#D6B477] bg-[#0B3D2E] shadow-lg"
                    : "border border-[#D6B477]/40 bg-[#4B2E1E] hover:border-[#D6B477] hover:bg-[#0B3D2E]"
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D6B477] text-2xl text-[#4B2E1E]">
                  {item.icon}
                </span>

                <h3 className="mt-7 font-serif text-xl font-semibold leading-snug text-[#D6B477]">
                  {item.name}
                </h3>

                <p className="mt-4 text-sm leading-6 text-[#FFF8EF]/90">
                  {item.description}
                </p>

                <span className="mt-5 inline-block text-xs font-semibold uppercase tracking-[0.15em] text-[#D6B477]">
                  {service === item.name ? "Selected ✓" : "Select service →"}
                </span>
              </button>
            ))}
          </div>

          <p className="mt-7 text-xs leading-6 text-[#FFF8EF]/75">
            Every outfit is made around your individual request. We'll discuss
            your design, fabric, measurements, fitting and pricing before
            confirming your order.
          </p>
        </div>

        {/* RIGHT: BESPOKE CLOTHING REQUEST FORM */}
        <div className="border-t border-[#D6B477]/40 bg-[#0B3D2E] px-5 py-10 text-[#FFF8EF] sm:px-10 lg:border-l lg:border-t-0 lg:border-l-[#D6B477]/40 lg:px-10 lg:py-14 xl:px-12">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[#D6B477]">
              Bespoke Enquiries
            </span>

            <span className="rounded-full border border-[#D6B477] px-4 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#D6B477] sm:text-xs">
              Requests Open
            </span>
          </div>

          <h3 className="mt-4 font-serif text-3xl text-[#D6B477] sm:text-4xl">
            Tell Us What You Envision
          </h3>

          <p className="mt-3 text-sm leading-6 text-[#FFF8EF]/90">
            Share a few details about the outfit you want us to create. The
            more you tell us, the better we'll understand your vision.
          </p>

          <form onSubmit={handleBooking} className="mt-9 space-y-7">
            {/* CONTACT DETAILS */}
            <div>
              <h4 className="mb-5 font-serif text-xl text-[#D6B477]">
                01. Your Details
              </h4>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>Full Name</span>
                  <input
                    type="text"
                    name="name"
                    required
                    placeholder="Your full name"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>WhatsApp Phone</span>
                  <input
                    type="tel"
                    name="phone"
                    required
                    placeholder="+234 80..."
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            {/* SERVICE */}
            <div>
              <h4 className="mb-5 font-serif text-xl text-[#D6B477]">
                02. Your Request
              </h4>

              <label className="block">
                <span className={labelClass}>Type of Sewing Service</span>
                <select
                  value={service}
                  onChange={(event) => setService(event.target.value)}
                  className={selectClass}
                >
                  {services.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* OUTFIT DETAILS */}
            <div>
              <h4 className="mb-5 font-serif text-xl text-[#D6B477]">
                03. The Outfit
              </h4>

              <div className="space-y-5">
                <label className="block">
                  <span className={labelClass}>What Would You Like Sewn?</span>
                  <select name="outfit_type" required defaultValue="" className={selectClass}>
                    <option value="" disabled>Select outfit type</option>
                    {outfitTypes.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>Preferred Style / Silhouette</span>
                  <select name="style" required defaultValue="" className={selectClass}>
                    <option value="" disabled>Choose the style you have in mind</option>
                    {styleOptions.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>What Is The Occasion?</span>
                  <select name="occasion" required defaultValue="" className={selectClass}>
                    <option value="" disabled>Select the occasion</option>
                    {occasions.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className={labelClass}>Fabric Preference</span>
                  <select name="fabric" defaultValue="" className={selectClass}>
                    <option value="">Select fabric preference</option>
                    {fabricOptions.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>Preferred Colour</span>
                    <input
                      type="text"
                      name="colour"
                      placeholder="e.g. Emerald green, champagne..."
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>Estimated Budget</span>
                    <select name="budget" defaultValue="" className={selectClass}>
                      <option value="">Choose a budget range</option>
                      {budgetOptions.map((item) => (
                        <option key={item} value={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {/* EVENT AND MEASUREMENTS */}
            <div>
              <h4 className="mb-5 font-serif text-xl text-[#D6B477]">
                04. Timing & Measurements
              </h4>

              <div className="space-y-5">
                <label className="block">
                  <span className={labelClass}>When Is Your Event?</span>
                  <input
                    type="date"
                    name="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    className={inputClass}
                  />
                  <span className="mt-2 block text-xs text-[#FFF8EF]/65">
                    This helps us plan your sewing and fitting schedule.
                  </span>
                </label>

                <label className="block">
                  <span className={labelClass}>Your Measurements / Clothing Size</span>
                  <textarea
                    name="measurements"
                    rows={3}
                    placeholder="e.g. Bust, waist, hips, shoulder, preferred length, or your usual clothing size..."
                    className="w-full rounded-[20px] border border-[#D6B477]/60 bg-[#FFF8EF] px-5 py-4 text-sm text-[#4B2E1E] outline-none transition placeholder:text-[#4B2E1E]/50 focus:border-[#D6B477] focus:ring-2 focus:ring-[#D6B477]/40"
                  />
                  <span className="mt-2 block text-xs text-[#FFF8EF]/65">
                    Don't have your measurements yet? That's fine. We can arrange a fitting.
                  </span>
                </label>
              </div>
            </div>

            {/* INSPIRATION */}
            <div>
              <h4 className="mb-5 font-serif text-xl text-[#D6B477]">
                05. Your Design Inspiration
              </h4>

              <div className="space-y-5">
                <label className="block">
                  <span className={labelClass}>Reference Image Link (Optional)</span>
                  <input
                    type="url"
                    name="reference"
                    placeholder="Paste a link to your preferred design"
                    className={inputClass}
                  />
                </label>

                <label className="block">
                  <span className={labelClass}>Tell Us More About Your Design</span>
                  <textarea
                    name="details"
                    rows={4}
                    placeholder="Describe the neckline, sleeves, length, embellishments, finishing or any special details you want..."
                    className="w-full rounded-[20px] border border-[#D6B477]/60 bg-[#FFF8EF] px-5 py-4 text-sm text-[#4B2E1E] outline-none transition placeholder:text-[#4B2E1E]/50 focus:border-[#D6B477] focus:ring-2 focus:ring-[#D6B477]/40"
                  />
                </label>
              </div>
            </div>

            {bookingMessage && (
              <p
                role="status"
                className={`rounded-xl border border-[#D6B477]/50 px-4 py-3 text-sm text-[#FFF8EF] ${
                  bookingError ? "bg-[#4B2E1E]" : "bg-[#0B3D2E]"
                }`}
              >
                {bookingMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-16 w-full items-center justify-center rounded-full border border-[#D6B477] !bg-[#D6B477] px-5 text-center text-xs font-bold uppercase tracking-[0.14em] !text-[#4B2E1E] transition-colors duration-300 hover:!bg-[#0B3D2E] hover:!text-[#D6B477] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {isSubmitting
                ? "Submitting Request..."
                : "Send Bespoke Sewing Request"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-6 text-[#FFF8EF]/75">
            Sending a request does not require payment. Our team will contact
            you to discuss your design, fabric, measurements, fitting,
            quotation and delivery arrangements.
          </p>
        </div>
      </div>
    </section>
  );
}
