
import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.toString();

    const response = await adminApiFetch(
      `/api/v1/admin/categories${query ? `?${query}` : ""}`,
      { method: "GET" }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("FETCH CATEGORIES API ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to fetch categories." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await adminApiFetch(
      "/api/v1/admin/categories",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("CREATE CATEGORY API ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to create category." },
      { status: 500 }
    );
  }
}
