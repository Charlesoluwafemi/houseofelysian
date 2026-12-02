
import { NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

export async function GET() {
  try {
    const response = await adminApiFetch(
      "/api/v1/admin/dashboard/stats",
      { method: "GET" }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("FETCH DASHBOARD STATS API ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to fetch dashboard statistics." },
      { status: 500 }
    );
  }
}
