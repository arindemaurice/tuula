import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL, clearAuthCookies, setAuthCookies } from "@/lib/bff";

async function forwardRequest(req: NextRequest, targetPath: string, accessToken?: string) {
  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const idemKey = req.headers.get("idempotency-key");
  if (idemKey) headers.set("Idempotency-Key", idemKey);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  const body = hasBody ? await req.arrayBuffer() : undefined;

  return fetch(`${BACKEND_API_URL}/${targetPath}`, {
    method: req.method,
    headers,
    body,
  });
}

async function handleProxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const search = req.nextUrl.search;
  // Preserve trailing slash for Django URLs
  const cleanPath = `${path.join("/")}/${search}`.replace(/\/+\?/, "/?").replace(/\/+$/, "/");

  const store = await cookies();
  let access = store.get("tuula_access")?.value;
  const refresh = store.get("tuula_refresh")?.value;

  let res = await forwardRequest(req, cleanPath, access);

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
      res = await forwardRequest(req, cleanPath, access);
    } else {
      await clearAuthCookies();
    }
  }

  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  const respText = await res.text();
  return new NextResponse(respText, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") || "application/json" },
  });
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PATCH = handleProxy;
export const PUT = handleProxy;
export const DELETE = handleProxy;
