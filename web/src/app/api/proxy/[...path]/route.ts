import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL, clearAuthCookies, setAuthCookies } from "@/lib/bff";

async function forwardRequest(req: NextRequest, targetPath: string, accessToken?: string, bodyBuf?: ArrayBuffer) {
  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const idemKey = req.headers.get("idempotency-key");
  if (idemKey) headers.set("Idempotency-Key", idemKey);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(`${BACKEND_API_URL}/${targetPath}`, {
    method: req.method,
    headers,
    body: bodyBuf,
  });
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;

  // Reject path traversal, encoded separators, or unexpected schemes
  for (const seg of path) {
    const lower = seg.toLowerCase();
    if (
      !seg ||
      seg === "." ||
      seg === ".." ||
      seg.includes("\\") ||
      seg.includes("@") ||
      seg.includes("://") ||
      lower.includes("%2e") ||
      lower.includes("%2f")
    ) {
      return NextResponse.json({ detail: "Invalid proxy path segment." }, { status: 400 });
    }
  }

  // Same-origin CSRF check on mutating requests when Origin header is present
  const isMutating = ["POST", "PATCH", "PUT", "DELETE"].includes(req.method);
  if (isMutating) {
    const origin = req.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== req.nextUrl.host) {
          return NextResponse.json({ detail: "Cross-origin request rejected." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ detail: "Invalid Origin header." }, { status: 403 });
      }
    }
  }

  const search = req.nextUrl.search;
  const cleanPath = `${path.join("/")}/${search}`.replace(/\/+\?/, "/?").replace(/\/+$/, "/");

  const store = await cookies();
  let access = store.get("tuula_access")?.value;
  const refresh = store.get("tuula_refresh")?.value;

  const hasBody = !["GET", "HEAD"].includes(req.method);
  const bodyBuf = hasBody ? await req.arrayBuffer() : undefined;

  let res = await forwardRequest(req, cleanPath, access, bodyBuf);

  // Retry once on transient cold-start 502/503/504 for idempotent GET requests
  if (req.method === "GET" && [502, 503, 504].includes(res.status)) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await forwardRequest(req, cleanPath, access, bodyBuf);
  }

  if (res.status === 401 && refresh) {
    const refreshRes = await fetch(`${BACKEND_API_URL}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (refreshRes.ok) {
      const tokens = await refreshRes.json();
      access = tokens.access;
      await setAuthCookies(tokens.access, tokens.refresh || refresh);
      res = await forwardRequest(req, cleanPath, access, bodyBuf);
    } else {
      await clearAuthCookies();
    }
  }

  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  const respBytes = await res.arrayBuffer();
  const outHeaders = new Headers();
  outHeaders.set("Content-Type", res.headers.get("content-type") || "application/json");
  const disp = res.headers.get("content-disposition");
  if (disp) outHeaders.set("Content-Disposition", disp);
  return new NextResponse(respBytes, { status: res.status, headers: outHeaders });
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
