import InfoPage from "@/components/InfoPage";

export default function ReturnPolicyPage() {
  return (
    <InfoPage
      title="Return Policy"
      subtitle="Your satisfaction matters to us."
    >
      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Our Return Policy
        </h2>
        <p>
          We want you to be happy with your purchase. If you receive an
          incorrect, damaged or defective item, please contact us within
          48 hours of delivery.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Return Requirements
        </h2>
        <p>
          When requesting a return, please provide your order number,
          a description of the issue and clear photographs where applicable.
          Items should remain unused and in their original packaging while
          your request is reviewed.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Important Information
        </h2>
        <p>
          Due to the nature of clothing products, hygiene requirements
          may affect return eligibility. Please contact us before sending
          any item back. Returns and exchanges must be approved by our team.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Contact Us
        </h2>
        <p>
          Email hello@everythinghair.co with your order details to request
          assistance.
        </p>
      </section>
    </InfoPage>
  );
}