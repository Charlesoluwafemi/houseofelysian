
import Link from "next/link";
import Header from "../../components/Header";
import Footer from "../../components/Footer";

const steps = [
  {
    number: "01",
    title: "Discover Your Style",
    description:
      "Browse our collection and explore the pieces available. Select a product to view its pictures, details, prices and available options.",
  },
  {
    number: "02",
    title: "Choose Your Options",
    description:
      "Select your preferred size, colour or other available options. Check the price and stock status before adding the product to your bag.",
  },
  {
    number: "03",
    title: "Add to Your Bag",
    description:
      "Click Add to Cart once you have selected your preferred options. Continue exploring or review your shopping bag before checkout.",
  },
  {
    number: "04",
    title: "Enter Your Details",
    description:
      "Proceed to checkout and provide your contact information and complete delivery address so we can process your order.",
  },
  {
    number: "05",
    title: "Review Shipping & Pay",
    description:
      "Review your order, confirm the shipping fee and complete your payment securely through our Paystack payment checkout.",
  },
  {
    number: "06",
    title: "Your Order Is Placed",
    description:
      "After successful payment, you will be returned to our store and your order will be recorded for processing.",
  },
];

export default function HowToOrderPage() {
  return (
    <>
      <Header />

      <main className="bg-[#FFF8EF] text-[#4B2E1E]">
        {/* Hero */}
        <section className="bg-[#4B2E1E] px-5 py-20 text-center text-[#FFF8EF] sm:py-24">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-[#D6B477]">
            House Of Elysian
          </p>

          <h1 className="text-4xl font-semibold tracking-wide text-[#FFF8EF] sm:text-5xl">
            HOW TO ORDER
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#FFF8EF]/85 sm:text-base">
            Your next favourite look is just a few steps away. Follow our
            simple ordering guide and get ready to experience Elysian.
          </p>

          <Link
            href="/collections/all"
            className="mt-8 inline-flex bg-[#D6B477] px-8 py-3 text-xs font-bold uppercase tracking-widest text-[#4B2E1E] transition hover:bg-[#FFF8EF]"
          >
            Explore The Collection
          </Link>
        </section>

        {/* Ordering steps */}
        <section className="mx-auto max-w-6xl px-5 py-16 sm:py-20">
          <div className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#0B3D2E]">
              A Simple Process
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-[#4B2E1E] sm:text-3xl">
              Ordering Made Easy
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#4B2E1E]/75">
              From discovering your favourite pieces to completing your
              payment, here is everything you need to know.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="border border-[#D6B477] bg-white p-7 transition hover:border-[#4B2E1E]"
              >
                <span className="text-3xl font-light text-[#D6B477]">
                  {step.number}
                </span>

                <h3 className="mt-5 text-lg font-semibold text-[#4B2E1E]">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#4B2E1E]/75">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Shipping information */}
        <section className="bg-[#0B3D2E] px-5 py-16 text-[#FFF8EF]">
          <div className="mx-auto max-w-5xl">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#D6B477]">
                Delivery Information
              </p>

              <h2 className="mt-3 text-2xl font-semibold text-[#FFF8EF] sm:text-3xl">
                We Deliver Beyond Borders
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#FFF8EF]/85">
                Wherever you are, you can shop House Of Elysian and have
                your order delivered to your destination.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <div className="border border-[#D6B477]/60 bg-[#FFF8EF] p-7 text-center">
                <h3 className="font-semibold text-[#4B2E1E]">Nigeria</h3>
                <p className="mt-3 text-2xl font-semibold text-[#4B2E1E]">
                  ₦8,000
                </p>
                <p className="mt-2 text-xs text-[#4B2E1E]/70">
                  Flat shipping fee
                </p>
              </div>

              <div className="border border-[#D6B477]/60 bg-[#FFF8EF] p-7 text-center">
                <h3 className="font-semibold text-[#4B2E1E]">Benin Republic</h3>
                <p className="mt-3 text-2xl font-semibold text-[#4B2E1E]">
                  ₦8,000
                </p>
                <p className="mt-2 text-xs text-[#4B2E1E]/70">
                  Flat shipping fee
                </p>
              </div>

              <div className="border border-[#D6B477]/60 bg-[#FFF8EF] p-7 text-center">
                <h3 className="font-semibold text-[#4B2E1E]">Other Countries</h3>
                <p className="mt-3 text-2xl font-semibold text-[#4B2E1E]">
                  $15
                </p>
                <p className="mt-2 text-xs text-[#4B2E1E]/70">
                  Converted to NGN at checkout
                </p>
              </div>
            </div>

            <p className="mt-6 text-center text-xs leading-6 text-[#FFF8EF]/85">
              Your applicable shipping fee will be displayed during checkout
              before you complete payment.
            </p>
          </div>
        </section>

        {/* Payment */}
        <section className="mx-auto max-w-4xl px-5 py-16 text-center sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#0B3D2E]">
            Secure Checkout
          </p>

          <h2 className="mt-3 text-2xl font-semibold text-[#4B2E1E] sm:text-3xl">
            Pay With Confidence
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#4B2E1E]/75">
            All online payments are processed securely through Paystack.
            Review your order details and total amount before completing
            payment. Your order will be recorded after successful payment.
          </p>
        </section>

        {/* CTA */}
        <section className="bg-[#4B2E1E] px-5 py-16 text-center text-[#FFF8EF]">
          <h2 className="text-2xl font-semibold text-[#FFF8EF] sm:text-3xl">
            Ready to Discover Elysian?
          </h2>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#FFF8EF]/85">
            Explore our collection and find pieces that express your
            individual style and confidence.
          </p>

          <Link
            href="/collections/all"
            className="mt-8 inline-flex bg-[#D6B477] px-8 py-3 text-xs font-bold uppercase tracking-widest text-[#4B2E1E] transition hover:bg-[#FFF8EF]"
          >
            Explore Our Collection
          </Link>
        </section>
      </main>

      <Footer />
    </>
  );
}
