
import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.toString();

    const response = await adminApiFetch(
      `/api/v1/admin/orders${query ? `?${query}` : ""}`,
      { method: "GET" }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("FETCH ADMIN ORDERS ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to fetch orders." },
      { status: 500 }
    );
  }
}
