import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const RAW_BACKEND_URL = (
  process.env.API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000/api/v1"
).replace(/\/$/, "");

export const BACKEND_API_URL = RAW_BACKEND_URL.endsWith("/api/v1")
  ? RAW_BACKEND_URL
  : `${RAW_BACKEND_URL}/api/v1`;

const IS_PROD = process.env.NODE_ENV === "production";

export async function setAuthCookies(access: string, refresh: string) {
  const store = await cookies();
  store.set("tuula_access", access, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 60 * 15,
  });
  store.set("tuula_refresh", refresh, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearAuthCookies() {
  const store = await cookies();
  store.delete("tuula_access");
  store.delete("tuula_refresh");
}

export function jsonError(status: number, message: string, code = "api_error") {
  return NextResponse.json({ error: { code, message } }, { status });
}
