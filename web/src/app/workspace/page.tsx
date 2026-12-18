"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Home, ShieldCheck } from "lucide-react";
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
        <div className="skeleton" style={{ height: 140 }} />
      </div>
    );
  }

  const isAdmin = Boolean(me?.platform_roles?.some((r) => r === "platform_admin" || r === "moderator"));

  return (
    <div className="tuula-container" style={{ padding: "44px 16px 72px", maxWidth: 980 }}>
      <h1 style={{ fontSize: "clamp(24px, 3.2vw, 32px)", fontWeight: 800, margin: "0 0 8px" }}>
        {me ? `Choose Your Workspace, ${me.profile.display_name}` : "Tuula Workspaces"}
      </h1>
      <p className="tuula-muted" style={{ margin: "0 0 28px", fontSize: 15 }}>
        Tuula separates tenant discovery and tenancy tracking from business portfolio management and central platform governance.
      </p>

      <div className="tuula-grid tuula-grid-2">
        <Link href="/tenant" className="tuula-card tuula-card-hover" style={{ padding: 26, display: "grid", gap: 10 }}>
          <span style={{ width: 46, height: 46, borderRadius: 12, background: "var(--brand-primary-soft)", color: "var(--brand-primary)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <Home size={24} />
          </span>
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>Tenant Portal</h2>
          <p className="tuula-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>
            Saved homes, saved searches, enquiries, viewings, applications, agreements, rent balance, and maintenance requests.
          </p>
          <span style={{ color: "var(--brand-primary)", fontWeight: 700, fontSize: 13.5 }}>Open Tenant Portal &rarr;</span>
        </Link>

        <Link href="/business" className="tuula-card tuula-card-hover" style={{ padding: 26, display: "grid", gap: 10 }}>
          <span style={{ width: 46, height: 46, borderRadius: 12, background: "var(--brand-orange-soft)", color: "var(--brand-orange)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <Building2 size={24} />
          </span>
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>Business Owner Workspace</h2>
          <p className="tuula-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>
            For landlords, property managers, real estate businesses, and authorised agents. Manage properties, units, listings, tenancies, and UGX ledgers.
          </p>
          <span style={{ color: "var(--brand-orange)", fontWeight: 700, fontSize: 13.5 }}>Open Business Workspace &rarr;</span>
        </Link>

        {isAdmin && (
          <Link href="/admin" className="tuula-card tuula-card-hover" style={{ padding: 26, display: "grid", gap: 10, borderColor: "var(--status-danger-border)" }}>
            <span style={{ width: 46, height: 46, borderRadius: 12, background: "var(--status-danger-bg)", color: "var(--status-danger-fg)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
              <ShieldCheck size={24} />
            </span>
            <h2 style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>Central Administration</h2>
            <p className="tuula-muted" style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>
              Platform-wide oversight: user accounts, verification checks, listing moderation queue, reports, and immutable audit logs.
            </p>
            <span style={{ color: "var(--status-danger-fg)", fontWeight: 700, fontSize: 13.5 }}>Open Central Admin &rarr;</span>
          </Link>
        )}
      </div>
    </div>
  );
}
