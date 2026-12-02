import InfoPage from "@/components/InfoPage";

export default function ShipmentPolicyPage() {
  return (
    <InfoPage
      title="Shipment Policy"
      subtitle="Everything you need to know about getting your order delivered."
    >
      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Delivery Locations
        </h2>
        <p>
          We offer delivery within Nigeria, to the Benin Republic and to
          other international destinations.
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold text-[#4B2E1E]">
          Shipping Fees
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[#4B2E1E]">
            <thead>
              <tr className="bg-[#4B2E1E] text-[#FFF8EF]">
                <th className="p-3">Destination</th>
                <th className="p-3">Shipping Fee</th>
              </tr>
            </thead>

            <tbody>
              <tr className="border-b border-[#D6B477]/50">
                <td className="p-3">Nigeria</td>
                <td className="p-3">₦8,000</td>
              </tr>

              <tr className="border-b border-[#D6B477]/50">
                <td className="p-3">Benin Republic</td>
                <td className="p-3">₦8,000</td>
              </tr>

              <tr className="border-b border-[#D6B477]/50">
                <td className="p-3">Other international destinations</td>
                <td className="p-3">$15</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-sm">
          International shipping fees are converted to Nigerian Naira for
          order payment and processing.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Order Processing and Delivery
        </h2>
        <p>
          Orders are processed after successful payment confirmation.
          Delivery timelines depend on the destination and shipping
          arrangements. Please ensure your delivery address and contact
          details are correct when placing your order.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-[#4B2E1E]">
          Need Help?
        </h2>
        <p>
          For questions about your shipment, contact us at
          hello@everythinghair.co.
        </p>
      </section>
    </InfoPage>
  );
}