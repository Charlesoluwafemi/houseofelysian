
import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    const response = await adminApiFetch(
      `/api/v1/admin/banners/${encodeURIComponent(id)}`
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("GET BANNER ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to load banner." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const response = await adminApiFetch(
      `/api/v1/admin/banners/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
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
    console.error("UPDATE BANNER ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to update banner." },
      { status: 500 }
    );
  }
}
