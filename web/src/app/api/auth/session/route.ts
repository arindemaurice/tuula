import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const store = await cookies();
  const hasSession = Boolean(store.get("tuula_access")?.value || store.get("tuula_refresh")?.value);
  return NextResponse.json({ authenticated: hasSession });
}
