"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Home, ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface MeResponse {
  user_id: string;
  profile: { display_name: string };
  platform_roles: string[];
}

export default function WorkspaceSwitcherPage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<MeResponse>("/me/")
      .then(setMe)
      .catch(() => setMe(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="tuula-container" style={{ padding: "48px 16px" }}>
        <div className="tuula-card" style={{ padding: "24px" }}>
          <div className="tuula-skeleton" style={{ height: "24px", width: "40%" }} />
        </div>
      </div>
    );
  }

  const isAdmin = Boolean(me?.platform_roles?.some((r) => r === "platform_admin" || r === "moderator"));

  return (
    <div className="tuula-container" style={{ padding: "40px 16px", maxWidth: "960px" }}>
      <h1 style={{ fontSize: "1.75rem", fontWeight: 800, marginBottom: "8px" }}>
        {me ? `Choose Your Workspace, ${me.profile.display_name}` : "Tuula Workspaces"}
      </h1>
      <p className="tuula-muted" style={{ marginBottom: "28px" }}>
        Tuula separates tenant discovery & tenancy management from business portfolio operations and platform administration.
      </p>

      <div className="tuula-grid tuula-grid-2">
        <Link href="/tenant" className="tuula-card" style={{ padding: "24px", display: "grid", gap: "10px" }}>
          <Home size={28} style={{ color: "var(--tuula-accent)" }} />
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Buyer & Tenant Workspace</h2>
          <p className="tuula-muted" style={{ fontSize: "0.9rem" }}>
            Saved properties, recently viewed homes, enquiries, viewing appointments, rental applications, agreements, rent receipts, and maintenance requests.
          </p>
          <span style={{ color: "var(--tuula-accent)", fontWeight: 700, fontSize: "0.9rem" }}>Open Tenant Workspace →</span>
        </Link>

        <Link href="/business" className="tuula-card" style={{ padding: "24px", display: "grid", gap: "10px" }}>
          <Building2 size={28} style={{ color: "var(--tuula-navy)" }} />
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Business Owner Workspace</h2>
          <p className="tuula-muted" style={{ fontSize: "0.9rem" }}>
            For landlords, property managers, real estate businesses, and authorised agents. Manage properties, units, listings, photos, enquiries, tenancies, and rent ledgers.
          </p>
          <span style={{ color: "var(--tuula-accent)", fontWeight: 700, fontSize: "0.9rem" }}>Open Business Workspace →</span>
        </Link>

        {isAdmin && (
          <Link href="/admin" className="tuula-card" style={{ padding: "24px", display: "grid", gap: "10px", borderColor: "var(--tuula-navy)" }}>
            <ShieldAlert size={28} style={{ color: "var(--tuula-danger)" }} />
            <h2 style={{ fontSize: "1.2rem", fontWeight: 700 }}>Central Administration Workspace</h2>
            <p className="tuula-muted" style={{ fontSize: "0.9rem" }}>
              Platform-wide oversight: user accounts, business verification, property verification, listing moderation, reports, appeals, and audit logs.
            </p>
            <span style={{ color: "var(--tuula-danger)", fontWeight: 700, fontSize: "0.9rem" }}>Open Central Admin →</span>
          </Link>
        )}
      </div>
    </div>
  );
}
