
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ProfileEditorProps = {
  firstName: string;
  lastName: string;
  phone: string;
};

export default function ProfileEditor({
  firstName,
  lastName,
  phone,
}: ProfileEditorProps) {
  const [form, setForm] = useState({
    firstName,
    lastName,
    phone,
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error: updateError } = await supabase
        .from("user_profiles")
        .update({
          first_name: form.firstName.trim(),
          last_name: form.lastName.trim(),
          phone: form.phone.trim() || null,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="border border-white/50 bg-[#9B7BC1] p-7">
      <h2 className="mb-2 text-xl font-semibold text-white">
        Personal Information
      </h2>

      <p className="mb-6 text-sm text-white">
        Keep your contact information up to date.
      </p>

      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm text-white">
            First Name
          </label>
          <input
            required
            maxLength={100}
            value={form.firstName}
            onChange={(e) =>
              setForm({ ...form, firstName: e.target.value })
            }
            className="w-full border border-white/70 bg-[#9B7BC1] px-4 py-3 text-sm text-white outline-none placeholder:text-white/80 focus:border-white"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-white">
            Last Name
          </label>
          <input
            required
            maxLength={100}
            value={form.lastName}
            onChange={(e) =>
              setForm({ ...form, lastName: e.target.value })
            }
            className="w-full border border-white/70 bg-[#9B7BC1] px-4 py-3 text-sm text-white outline-none placeholder:text-white/80 focus:border-white"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-white">
            Phone Number
          </label>
          <input
            type="tel"
            maxLength={30}
            value={form.phone}
            onChange={(e) =>
              setForm({ ...form, phone: e.target.value })
            }
            className="w-full border border-white/70 bg-[#9B7BC1] px-4 py-3 text-sm text-white outline-none placeholder:text-white/80 focus:border-white"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="border border-white/50 bg-[#5B2E91] p-3 text-sm text-white"
          >
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            className="border border-white/50 bg-[#5B2E91] p-3 text-sm text-white"
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#5B2E91] px-5 py-3 text-sm font-semibold tracking-widest text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "SAVING..." : "SAVE CHANGES"}
        </button>
      </form>
    </section>
  );
}
