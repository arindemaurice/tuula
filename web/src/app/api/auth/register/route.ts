import { NextRequest, NextResponse } from "next/server";
import { BACKEND_API_URL, setAuthCookies } from "@/lib/bff";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await fetch(`${BACKEND_API_URL}/auth/register/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }
  await setAuthCookies(data.tokens.access, data.tokens.refresh);
  return NextResponse.json({ user: data.user }, { status: 201 });
}
