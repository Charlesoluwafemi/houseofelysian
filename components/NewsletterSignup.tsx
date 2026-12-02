
"use client";

import { FormEvent, useState } from "react";

const API_BASE_URL =
  process.env.NODE_ENV === "development"
    ? process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
    : "";

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError(false);

    if (!consent) {
      setError(true);
      setMessage("Please agree to receive newsletter emails.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/api/v1/newsletter/subscribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
          }),
        }
      );

      const contentType = response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          "The newsletter server returned an invalid response. Please check your API URL."
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Subscription failed. Please try again."
        );
      }

      setError(false);
      setMessage(data.message || "Thank you for subscribing!");
      setEmail("");
      setConsent(false);
    } catch (err) {
      setError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full bg-[#4B2E1E] px-5 py-14 text-[#FFF8EF] sm:py-16">
      <div className="mx-auto max-w-3xl text-center">
        <p className="mb-3 text-xs font-bold tracking-[0.3em] text-[#D6B477]">
          THE ELYSIAN EDIT
        </p>

        <h2 className="font-serif text-2xl font-bold tracking-wide text-[#D6B477] sm:text-3xl">
          A LITTLE MORE ELYSIAN
        </h2>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#FFF8EF]/90 sm:text-base">
          Be the first to discover new collections, bespoke creations,
          exclusive offers and a little inspiration for your personal style.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 w-full max-w-sm sm:max-w-xl"
        >
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email address"
              required
              disabled={loading}
              className="h-14 w-full min-w-0 rounded-full border border-[#D6B477]/60 bg-[#FFF8EF] px-5 text-sm text-[#4B2E1E] outline-none transition placeholder:text-[#4B2E1E]/50 focus:border-[#D6B477] focus:ring-2 focus:ring-[#D6B477]/40 sm:flex-1"
            />

            <button
              type="submit"
              disabled={loading}
              className="h-14 w-full rounded-full border border-[#D6B477] !bg-[#D6B477] px-6 text-xs font-bold tracking-widest !text-[#4B2E1E] transition-colors duration-300 hover:!bg-[#0B3D2E] hover:!text-[#D6B477] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-[145px]"
            >
              {loading ? "SUBSCRIBING..." : "SUBSCRIBE"}
            </button>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-2 text-left text-xs leading-5 text-[#FFF8EF]/80">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              disabled={loading}
              className="mt-1 accent-[#D6B477]"
            />

            <span>
              I agree to receive promotional emails, special offers and
              updates from House Of Elysian. I can unsubscribe at any time.
            </span>
          </label>

          {message && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-4 rounded-lg border border-[#D6B477]/50 px-4 py-3 text-sm font-medium text-[#FFF8EF] ${
                error ? "bg-[#4B2E1E]" : "bg-[#0B3D2E]"
              }`}
            >
              {message}
            </p>
          )}
        </form>

        <p className="mt-6 text-[10px] tracking-wide text-[#D6B477]">
          YOUR STYLE. YOUR INSPIRATION. STRAIGHT TO YOUR INBOX.
        </p>
      </div>
    </section>
  );
}
