export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000/api/v1";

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

export interface AuthTokens {
  access: string;
  refresh: string;
}

export function formatUGX(amount: number): string {
  return `UGX ${new Intl.NumberFormat("en-UG").format(amount)}`;
}

export function getStoredTokens(): AuthTokens | null {
  if (typeof window === "undefined") return null;
  const access = localStorage.getItem("tuula_access");
  const refresh = localStorage.getItem("tuula_refresh");
  return access && refresh ? { access, refresh } : null;
}

export function setStoredTokens(tokens: AuthTokens | null) {
  if (typeof window === "undefined") return;
  if (!tokens) {
    localStorage.removeItem("tuula_access");
    localStorage.removeItem("tuula_refresh");
  } else {
    localStorage.setItem("tuula_access", tokens.access);
    localStorage.setItem("tuula_refresh", tokens.refresh);
  }
}

export class ApiError extends Error {
  status: number;
  code: string;
  requestId?: string;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, code = "api_error", requestId?: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const tokens = getStoredTokens();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (tokens?.access) {
    headers.set("Authorization", `Bearer ${tokens.access}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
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
