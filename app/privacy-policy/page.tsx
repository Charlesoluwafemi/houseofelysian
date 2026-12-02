import InfoPage from "@/components/InfoPage";

export default function PrivacyPolicyPage() {
  return (
    <InfoPage
      title="Privacy Policy"
      subtitle="Your privacy and trust are important to us."
    >
      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Information We Collect
        </h2>
        <p>
          When you shop with House Of Elysian, we may collect information
          such as your name, email address, phone number, delivery address
          and order details. If you subscribe to our newsletter, we also
          collect your email address and subscription preference.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          How We Use Your Information
        </h2>
        <p>
          We use your information to process orders, arrange deliveries,
          provide customer support, send order updates and, where you have
          subscribed, share promotional emails and special offers.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Payment Information
        </h2>
        <p>
          Payments are handled through our payment service providers.
          We do not intend to store your full payment card details on our
          website.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Sharing Your Information
        </h2>
        <p>
          We may share relevant information with service providers involved
          in payment processing, delivery, website operations and newsletter
          communications, only as needed to provide our services.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Newsletter Preferences
        </h2>
        <p>
          You can unsubscribe from promotional emails at any time using the
          unsubscribe instructions in the email.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Contact
        </h2>
        <p>
          For privacy-related questions, contact us at
          hello@everythinghair.co.
        </p>
      </section>
    </InfoPage>
  );
}