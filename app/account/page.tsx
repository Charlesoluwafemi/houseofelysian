
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type AccountMode = "login" | "register";

export default function AccountPage() {
  const [mode, setMode] = useState<AccountMode>("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (mode === "register" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    if (mode === "register" && password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              phone: phone.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (error) throw error;

        if (data.session) {
          setMessage("Your account has been created successfully.");
        } else {
          setMessage(
            "Your account has been created. Please check your email to confirm your address before signing in."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        window.location.href = "/account/dashboard";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: AccountMode) {
    setMode(nextMode);
    setMessage("");
    setError("");
  }

  return (
    <main className="min-h-screen bg-[#FFF8EF] px-5 py-12 text-[#4B2E1E]">
      <div className="mx-auto max-w-md">
        <Link
          href="/"
          className="mb-10 block text-center text-sm tracking-[0.25em] text-[#4B2E1E] underline decoration-[#D6B477] underline-offset-4 transition hover:text-[#0B3D2E]"
        >
          BACK TO STORE
        </Link>

        <div className="border border-[#D6B477] bg-[#FFF8EF] p-7 shadow-sm sm:p-10">
          <div className="mb-8 text-center">
            <p className="mb-3 text-xs tracking-[0.3em] text-[#0B3D2E]">
              HOUSE OF ELYSIAN
            </p>

            <h1 className="text-3xl font-semibold text-[#4B2E1E]">
              {mode === "login" ? "Welcome Back" : "Create Your Account"}
            </h1>

            <p className="mt-3 text-sm text-[#4B2E1E]/80">
              {mode === "login"
                ? "Sign in to manage your account and orders."
                : "Join us for a more personalised shopping experience."}
            </p>
          </div>

          <div className="mb-8 grid grid-cols-2 border-b border-[#D6B477]">
            <button
              type="button"
              onClick={() => changeMode("login")}
              className={`border-b-2 pb-3 text-sm tracking-wider transition ${
                mode === "login"
                  ? "border-[#0B3D2E] bg-[#0B3D2E] font-semibold text-[#FFF8EF]"
                  : "border-transparent bg-transparent text-[#4B2E1E] hover:text-[#0B3D2E]"
              }`}
            >
              SIGN IN
            </button>

            <button
              type="button"
              onClick={() => changeMode("register")}
              className={`border-b-2 pb-3 text-sm tracking-wider transition ${
                mode === "register"
                  ? "border-[#0B3D2E] bg-[#0B3D2E] font-semibold text-[#FFF8EF]"
                  : "border-transparent bg-transparent text-[#4B2E1E] hover:text-[#0B3D2E]"
              }`}
            >
              REGISTER
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-2 block text-sm text-[#4B2E1E]">
                    First Name
                  </label>
                  <input
                    required
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                    placeholder="Your first name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-[#4B2E1E]">
                    Last Name
                  </label>
                  <input
                    required
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                    placeholder="Your last name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-[#4B2E1E]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                    placeholder="Your phone number"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm text-[#4B2E1E]">
                Email Address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#4B2E1E]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                placeholder="At least 8 characters"
              />
            </div>

            {mode === "register" && (
              <div>
                <label className="mb-2 block text-sm text-[#4B2E1E]">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full border border-[#D6B477] bg-[#FFF8EF] px-4 py-3 text-sm text-[#4B2E1E] outline-none placeholder:text-[#4B2E1E]/50 focus:border-[#0B3D2E]"
                  placeholder="Enter your password again"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="border border-[#D67BA5] bg-[#D67BA5]/10 p-3 text-sm text-[#4B2E1E]"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="border border-[#0B3D2E]/40 bg-[#0B3D2E]/10 p-3 text-sm text-[#0B3D2E]"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4B2E1E] px-5 py-4 text-sm font-semibold tracking-[0.15em] text-[#FFF8EF] transition hover:bg-[#0B3D2E] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "PLEASE WAIT..."
                : mode === "login"
                  ? "SIGN IN"
                  : "CREATE ACCOUNT"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#4B2E1E]">
            {mode === "login"
              ? "New to House Of Elysian? "
              : "Already have an account? "}
            <button
              type="button"
              onClick={() =>
                changeMode(mode === "login" ? "register" : "login")
              }
              className="bg-transparent font-semibold text-[#0B3D2E] underline decoration-[#D6B477] underline-offset-4 hover:text-[#4B2E1E]"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
