import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.toString();

    const response = await adminApiFetch(
      `/api/v1/admin/banners${query ? `?${query}` : ""}`,
      {
        method: "GET",
      }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("FETCH BANNERS ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to fetch banners." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await adminApiFetch(
      "/api/v1/admin/banners",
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
    console.error("CREATE BANNER ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to create banner." },
      { status: 500 }
    );
  }
}