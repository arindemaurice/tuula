import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { BACKEND_API_URL, clearAuthCookies } from "@/lib/bff";

export async function POST() {
  const store = await cookies();
  const access = store.get("tuula_access")?.value;
  const refresh = store.get("tuula_refresh")?.value;
  if (access && refresh) {
    try {
      await fetch(`${BACKEND_API_URL}/auth/logout/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${access}`,
        },
        body: JSON.stringify({ refresh }),
      });
    } catch {
      // ignore backend errors on logout
    }
  }
  await clearAuthCookies();
  return NextResponse.json({ status: "logged_out" });
}
