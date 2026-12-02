
import InfoPage from "@/components/InfoPage";

export default function AboutPage() {
  return (
    <InfoPage
      title="About Us"
      subtitle="You Define Your Style. REVAMP. RESTYLE. REWIG."
    >
      <section>
        <h2 className="mb-3 text-xl font-bold text-white">
          Welcome to Everything Hair & Co.
        </h2>
        <p>
          Everything Hair & Co. is dedicated to helping you express your
          individuality and confidence through beautiful hair. We believe
          that your hair is more than an accessory — it is part of your style
          and personality.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-white">
          What We Offer
        </h2>
        <p>
          Explore our collection of wigs, hair bundles and hair accessories.
          From everyday styles to statement looks, we make it easier to find
          hair that complements your personal style.
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-white">
          Our Promise
        </h2>
        <p>
          We are committed to making your shopping experience convenient,
          enjoyable and reliable. Your style, your choice, your confidence.
        </p>
      </section>
    </InfoPage>
  );
}
