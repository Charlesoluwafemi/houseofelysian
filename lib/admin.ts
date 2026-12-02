
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  console.log("ADMIN CHECK - USER:", {
    found: !!user,
    error: userError?.message ?? null,
  });

  if (userError || !user) {
    redirect("/account");
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  console.log("ADMIN CHECK - SESSION:", {
    found: !!session,
    hasAccessToken: !!session?.access_token,
    error: sessionError?.message ?? null,
  });

  if (sessionError || !session?.access_token) {
    redirect("/account");
  }

  const apiBaseUrl = process.env.API_BASE_URL;

  if (!apiBaseUrl) {
    throw new Error("API_BASE_URL is not configured.");
  }

  const response = await fetch(
    `${apiBaseUrl}/api/v1/auth/admin-check`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: "no-store",
    }
  );

  console.log("ADMIN CHECK - BACKEND:", {
    status: response.status,
    ok: response.ok,
  });

  if (response.status === 401 || response.status === 403) {
    redirect("/account");
  }

  if (!response.ok) {
    throw new Error(
      "Unable to verify administrator access with the backend."
    );
  }

  return user;
}
