
import { createClient } from "@/lib/supabase/server";

const API_BASE_URL = process.env.API_BASE_URL;

export async function adminApiFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new Error("API_BASE_URL is not configured.");
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return Response.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return Response.json(
      { detail: "Your session has expired." },
      { status: 401 }
    );
  }

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${session.access_token}`
  );

  const adminCheck = await fetch(
    `${API_BASE_URL}/api/v1/auth/admin-check`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: "no-store",
    }
  );

  if (!adminCheck.ok) {
    return Response.json(
      {
        detail:
          adminCheck.status === 401
            ? "Authentication required."
            : adminCheck.status === 403
              ? "Administrator access required."
              : "Unable to verify administrator access.",
      },
      { status: adminCheck.status }
    );
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
}
