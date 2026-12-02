
import Link from "next/link";
import NewsletterSignup from "@/components/NewsletterSignup";

export default function Footer() {
  const whatsappNumber = "22961649465";
  const email = "Everythinghairandco@gmail.com";

  return (
    <>
      {/* Newsletter */}
      <NewsletterSignup />

      {/* Footer */}
      <footer className="bg-[#4B2E1E] px-6 py-12 text-[#FFF8EF] md:px-12">
        <div className="grid gap-10 md:grid-cols-3">

          {/* Brand */}
          <div>
            <Link
              href="/"
              aria-label="House Of Elysian homepage"
              className="inline-flex items-center gap-3 text-[#D6B477] transition hover:text-[#FFF8EF]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6B477] font-serif text-lg font-semibold">
                HE
              </div>

              <span className="font-serif text-lg font-bold tracking-wide text-[#D6B477]">
                HOUSE OF ELYSIAN
              </span>
            </Link>

            <p className="mt-4 text-sm leading-7 text-[#FFF8EF]/90">
              Elegance, tailored to you.
              <br />
              DESIGNED. TAILORED. ELEVATED.
            </p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col items-start space-y-3 text-sm">
            <h3 className="mb-2 font-serif text-lg font-semibold text-[#D6B477]">
              Quick Links
            </h3>

            <Link href="/about" className="text-[#FFF8EF] transition hover:text-[#D6B477]">
              About Us
            </Link>

            <Link href="/contact" className="text-[#FFF8EF] transition hover:text-[#D6B477]">
              Contact Us
            </Link>

            <Link href="/shipment-policy" className="text-[#FFF8EF] transition hover:text-[#D6B477]">
              Shipping Policy
            </Link>

            <Link href="/return-policy" className="text-[#FFF8EF] transition hover:text-[#D6B477]">
              Return Policy
            </Link>

            <Link href="/privacy-policy" className="text-[#FFF8EF] transition hover:text-[#D6B477]">
              Privacy Policy
            </Link>
          </div>

          {/* Contact Information */}
          <div className="space-y-4 text-sm">
            <h3 className="mb-2 font-serif text-lg font-semibold text-[#D6B477]">
              Get In Touch
            </h3>

            <p className="text-[#FFF8EF]/90">
              Lagos, Badagry, Nigeria
            </p>

            <p className="text-[#FFF8EF]/90">
              Cotonou, Benin Republic
            </p>

            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-[#FFF8EF] transition hover:text-[#D6B477]"
            >
              WhatsApp: +229 61 64 94 65
            </a>

            <a
              href={`https://mail.google.com/mail/?view=cm&fs=1&to=${email}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block break-all text-[#FFF8EF] transition hover:text-[#D6B477]"
            >
              Email: {email}
            </a>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-10 border-t border-[#D6B477]/30 pt-6 text-center text-xs text-[#D6B477]">
          © {new Date().getFullYear()} House Of Elysian. All rights reserved.
        </div>
      </footer>
    </>
  );
}
