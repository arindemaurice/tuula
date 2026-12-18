import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL } from "@/lib/bff";

const BACKEND_ORIGIN = BACKEND_API_URL.replace(/\/api\/v1\/?$/, "");

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  if (!path || path.length === 0) {
    return NextResponse.json({ error: "Media path required" }, { status: 400 });
  }

  // Block path traversal and unsafe characters
  const safeSegments = path.map((seg) => seg.trim());
  if (
    safeSegments.some(
      (seg) => !seg || seg === "." || seg === ".." || seg.includes("..") || seg.includes("\\") || seg.includes("\0")
    )
  ) {
    return NextResponse.json({ error: "Invalid media path" }, { status: 400 });
  }

  const targetUrl = `${BACKEND_ORIGIN}/media/${safeSegments.map(encodeURIComponent).join("/")}`;
  try {
    const upstream = await fetch(targetUrl, { next: { revalidate: 300 } });
    if (!upstream.ok) {
      return new NextResponse(null, { status: upstream.status });
    }
    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    if (!contentType.startsWith("image/")) {
      return NextResponse.json({ error: "Unsupported media type" }, { status: 415 });
    }
    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Media service unavailable" }, { status: 502 });
  }
}
