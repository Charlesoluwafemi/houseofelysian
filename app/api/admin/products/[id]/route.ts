

import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    const response = await adminApiFetch(
      `/api/v1/admin/products/${encodeURIComponent(id)}`,
      { method: "GET" }
    );

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("FETCH PRODUCT DETAILS ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to fetch product details." },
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
      `/api/v1/admin/products/${encodeURIComponent(id)}`,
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
    console.error("UPDATE PRODUCT ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to update product." },
      { status: 500 }
    );
  }
}
