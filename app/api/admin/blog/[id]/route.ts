
import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const response = await adminApiFetch(
      `/api/v1/admin/blog/${encodeURIComponent(id)}`,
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
    console.error("UPDATE BLOG ARTICLE ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to update blog article." },
      { status: 500 }
    );
  }
}
