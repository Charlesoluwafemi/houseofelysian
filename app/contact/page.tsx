
import InfoPage from "@/components/InfoPage";

export default function ContactPage() {
  const email = "hello@everythinghair.co";
  const whatsappNumber = "2290145839780";

  const gmailLink = `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=Customer%20Support%20Enquiry`;

  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    "Hello House Of Elysian, I would like to make an enquiry."
  )}`;

  return (
    <InfoPage
      title="Contact Us"
      subtitle="We would love to hear from you."
    >
      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Get in Touch
        </h2>
        <p>
          Have a question about a piece, an order or delivery?
          Reach out to our team and we will be happy to assist.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Email Support
        </h2>
        <p>Send us an email at:</p>

        <a
          href={gmailLink}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#4B2E1E] underline underline-offset-4 hover:text-[#0B3D2E]"
        >
          {email}
        </a>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          WhatsApp Support
        </h2>
        <p>
          Chat with us directly on WhatsApp for product enquiries,
          order assistance and general support.
        </p>

        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 bg-[#4B2E1E] px-6 py-3 text-sm font-semibold text-[#FFF8EF] transition hover:bg-[#0B3D2E]"
        >
          Chat with us on WhatsApp
        </a>
      </section>
    </InfoPage>
  );
}
