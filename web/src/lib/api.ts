export interface AdvertiserInfo {
  user_id: string;
  display_name: string;
  avatar_key: string;
  advertiser_type: "landlord" | "property_manager" | "agent";
  active_listings_count: number;
  verification: {
    is_verified: boolean;
    label: string;
    check_type: string | null;
    checked_at: string | null;
    expires_at: string | null;
  };
  public_profile_path: string;
}

export interface ListingItem {
  id: string;
  unit: string;
  property_title: string;
  property_type: string;
  district: string;
  neighbourhood: string;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  headline: string;
  description: string;
  rent_amount: number;
  deposit_amount: number;
  currency: string;
  rent_frequency: string;
  house_rules: string;
  available_from: string;
  status: string;
  published_at: string | null;
  media: Array<{
    id: string;
    storage_key: string;
    caption: string;
  }>;
  advertiser: AdvertiserInfo;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function unwrapList<T>(data: T[] | { results?: T[] } | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data?.results ?? [];
}

export function formatUGX(amount: number): string {
  return `UGX ${new Intl.NumberFormat("en-UG").format(amount)}`;
}

export function mediaUrl(storageKey: string): string {
  const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1").replace(/\/api\/v1\/?$/, "");
  return `${apiBase}/media/${storageKey.replace(/^\/+/, "")}`;
}

export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    message: string,
    code = "api_error",
    requestId?: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const normalized = path.startsWith("/") ? path : `/${path}`;
  const res = await fetch(`/api/proxy${normalized}`, { ...init, headers });
  if (!res.ok) {
    let body: any = {};
    try {
      body = await res.json();
    } catch {
      // ignore non-json error
    }
    const err = body?.error;
    throw new ApiError(
      res.status,
      err?.message || body?.detail || `Request failed (${res.status})`,
      err?.code || "api_error",
      err?.request_id,
      err?.details
    );
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function bffAuth(endpoint: "/api/auth/login" | "/api/auth/register" | "/api/auth/logout", body?: unknown) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.message || data?.detail || "Authentication failed.");
  }
  return data;
}
