"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ReportItem {
  id: string;
  reference_code: string;
  listing: string;
  reason_code: string;
  details: string;
  status: string;
  listing_snapshot: { headline?: string; rent_amount?: number };
}

export default function ModerationQueuePage() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<ReportItem[]>("/admin/reports/")
      .then(setReports)
      .catch((err) => setError(err instanceof Error ? err.message : "Moderator permission required."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 200 }} />
      </div>
    );
  }

  return (
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <h1 style={{ margin: "0 0 18px", fontSize: 26, display: "flex", alignItems: "center", gap: 8 }}>
        <ShieldCheck size={22} /> Trust &amp; Safety Moderation Queue
      </h1>
      {error ? (
        <div className="tuula-card" style={{ padding: 24, color: "var(--status-danger-fg)", background: "var(--status-danger-bg)" }}>
          {error}
        </div>
      ) : reports.length === 0 ? (
        <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
          Queue is clear. No pending listing reports.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {reports.map((r) => (
            <div key={r.id} className="tuula-card" style={{ padding: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>{r.reference_code}</strong>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{r.status}</span>
              </div>
              <div style={{ fontSize: 14, marginTop: 4 }}>
                Reason: <code>{r.reason_code}</code> &bull; Listing: {r.listing_snapshot?.headline || r.listing}
              </div>
              {r.details && <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "6px 0 0" }}>{r.details}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
