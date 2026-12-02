
import { NextRequest, NextResponse } from "next/server";
import { adminApiFetch } from "@/lib/admin-api";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await adminApiFetch("/api/v1/admin/blog", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("CREATE BLOG ARTICLE ERROR:", error);

    return NextResponse.json(
      { detail: "Unable to create blog article." },
      { status: 500 }
    );
  }
}
