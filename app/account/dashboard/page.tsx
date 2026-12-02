
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileEditor from "@/components/ProfileEditor";

async function signOutAction() {
  "use server";

  const supabase = await createClient();
  await supabase.auth.signOut();

  redirect("/account");
}

export default async function CustomerDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/account");
  }

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("first_name, last_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="min-h-screen bg-[#FFF8EF] px-5 py-12 text-[#4B2E1E]">
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 flex flex-wrap items-center justify-between gap-4 border-b border-[#D6B477] pb-6">
          <Link
            href="/"
            className="text-sm tracking-[0.2em] font-semibold text-[#4B2E1E] transition hover:text-[#0B3D2E]"
          >
            HOUSE OF ELYSIAN
          </Link>

          <form action={signOutAction}>
            <button
              type="submit"
              className="bg-[#4B2E1E] px-5 py-3 text-xs tracking-widest text-[#FFF8EF] transition hover:bg-[#0B3D2E]"
            >
              SIGN OUT
            </button>
          </form>
        </header>

        <section className="mb-10">
          <p className="mb-3 text-xs tracking-[0.3em] text-[#0B3D2E]">
            CUSTOMER ACCOUNT
          </p>

          <h1 className="text-3xl font-semibold text-[#4B2E1E] sm:text-4xl">
            Welcome, {profile?.first_name || "Customer"}!
          </h1>

          <p className="mt-3 text-sm text-[#4B2E1E]/80">
            Manage your personal information and shopping experience.
          </p>
        </section>

        {error && (
  <p className="mb-6 border border-[#D67BA5] bg-[#D67BA5]/10 p-4 text-sm text-[#4B2E1E]">
    Profile Error: {error.message}
  </p>
)}

        <div className="grid gap-6 md:grid-cols-2">
          <ProfileEditor
            firstName={profile?.first_name || ""}
            lastName={profile?.last_name || ""}
            phone={profile?.phone || ""}
          />

          <section className="border border-[#D6B477] bg-[#FFF8EF] p-7">
            <h2 className="mb-5 text-xl font-semibold text-[#4B2E1E]">
              My Shopping
            </h2>

            <div className="space-y-5 text-sm">
              <div>
                <p className="font-semibold text-[#0B3D2E]">My Orders</p>
                <p className="mt-1 text-[#4B2E1E]/80">
                  Your order history will appear here.
                </p>
              </div>

              <div>
                <p className="font-semibold text-[#0B3D2E]">
                  Delivery Addresses
                </p>
                <p className="mt-1 text-[#4B2E1E]/80">
                  Manage your delivery addresses here.
                </p>
              </div>

              <Link
                href="/"
                className="inline-block border-b border-[#D6B477] pb-1 font-semibold text-[#0B3D2E] transition hover:text-[#4B2E1E]"
              >
                CONTINUE SHOPPING
              </Link>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
