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
  const [rationale, setRationale] = useState("");
  const [caseIdInput, setCaseIdInput] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const loadQueue = () => {
    setLoading(true);
    apiFetch<ReportItem[]>("/admin/reports/")
      .then(setReports)
      .catch((err) => setError(err instanceof Error ? err.message : "Moderator permission required."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const decideCase = async (actionType: "suspend" | "restore" | "reject" | "no_violation") => {
    if (!caseIdInput.trim() || !rationale.trim()) {
      setToast("Enter both Case ID and rationale before submitting a decision.");
      return;
    }
    try {
      const res = await apiFetch<{ listing_status: string }>(`/admin/moderation/${caseIdInput.trim()}/decide/`, {
        method: "POST",
        body: JSON.stringify({ action_type: actionType, rationale }),
      });
      setToast(`Decision recorded (${actionType}). Listing is now ${res.listing_status}.`);
      setRationale("");
      loadQueue();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to record decision.");
    }
  };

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
      {toast && (
        <div style={{ padding: 12, borderRadius: 8, background: "var(--status-info-bg)", color: "var(--status-info-fg)", marginBottom: 16 }}>
          {toast}
        </div>
      )}
      {error ? (
        <div className="tuula-card" style={{ padding: 24, color: "var(--status-danger-fg)", background: "var(--status-danger-bg)" }}>
          {error}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {reports.length === 0 ? (
              <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
                Queue is clear. No pending listing reports.
              </div>
            ) : (
              reports.map((r) => (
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
              ))
            )}
          </div>

          <section className="tuula-card" style={{ padding: 20, alignSelf: "start" }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Record Moderation Decision</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input
                className="tuula-input"
                placeholder="Moderation Case UUID"
                value={caseIdInput}
                onChange={(e) => setCaseIdInput(e.target.value)}
              />
              <textarea
                rows={3}
                className="tuula-input"
                placeholder="Mandatory audit rationale..."
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
              />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button type="button" onClick={() => decideCase("suspend")} className="tuula-btn-primary">
                  Suspend Listing
                </button>
                <button type="button" onClick={() => decideCase("restore")} className="tuula-btn-secondary">
                  Restore
                </button>
                <button type="button" onClick={() => decideCase("reject")} className="tuula-btn-secondary">
                  Reject
                </button>
                <button type="button" onClick={() => decideCase("no_violation")} className="tuula-btn-secondary">
                  No Violation
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
