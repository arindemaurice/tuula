"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface AdminOverview {
  users_count: number;
  business_accounts_count: number;
  business_users_count: number;
  organisations_count: number;
  properties_count: number;
  published_listings_count: number;
  pending_verification_count: number;
  open_reports_count: number;
  suspended_accounts_count: number;
  active_tenancies_count: number;
  recent_audit_events: Array<{
    id: string;
    action: string;
    resource_type: string;
    resource_id: string;
    created_at: string;
  }>;
}

interface AdminUserItem {
  id: string;
  email: string | null;
  phone_number: string | null;
  display_name: string;
  status: "active" | "suspended";
  created_at: string;
}

interface ModerationReport {
  id: string;
  listing: string;
  reason_code: string;
  description: string;
  status: string;
  moderation_case?: {
    id: string;
    status: string;
    decision_summary: string;
  } | null;
}

type AdminTab = "overview" | "users" | "verification" | "moderation" | "audit";

export default function AdminWorkspacePage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);

  const [verForm, setVerForm] = useState({
    subject_type: "user",
    subject_id: "",
    check_type: "identity_document_check",
    summary_label: "Identity checked",
    result: "verified",
  });

  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const ov = await apiFetch<AdminOverview>("/admin/overview/");
      setOverview(ov);
      setForbidden(false);

      const [uRes, rRes] = await Promise.allSettled([
        apiFetch<AdminUserItem[]>("/admin/users/"),
        apiFetch<{ results: ModerationReport[] }>("/admin/reports/"),
      ]);
      if (uRes.status === "fulfilled") setUsers(Array.isArray(uRes.value) ? uRes.value : []);
      if (rRes.status === "fulfilled") setReports(rRes.value.results || []);
    } catch {
      setForbidden(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function runAction(fn: () => Promise<void>, successMessage: string) {
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: "success", text: successMessage });
      await loadAll();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Operation failed." });
    }
  }

  if (loading) {
    return (
      <div className="tuula-container" style={{ padding: "40px 16px" }}>
        <div className="tuula-card" style={{ padding: "24px" }}>
          <div className="tuula-skeleton" style={{ height: "28px", width: "45%" }} />
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="tuula-container" style={{ padding: "64px 16px", maxWidth: "600px" }}>
        <div className="tuula-card" style={{ padding: "32px", textAlign: "center" }}>
          <ShieldAlert size={38} style={{ color: "var(--tuula-danger)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800, marginBottom: "8px" }}>Central Administration Restricted</h1>
          <p className="tuula-muted" style={{ marginBottom: "20px" }}>
            Platform administration, user suspension, verification, and moderation tools are restricted to authorised Tuula administrators and Trust & Safety moderators.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn tuula-btn-primary">Sign in as Administrator</Link>
            <Link href="/" className="tuula-btn tuula-btn-secondary">Return to Marketplace</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section style={{ background: "var(--tuula-navy)", color: "#FFF", padding: "28px 0" }}>
        <div className="tuula-container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "14px" }}>
          <div>
            <span className="tuula-badge" style={{ background: "rgba(220,38,38,0.22)", color: "#FECACA", marginBottom: "6px" }}>
              Central Platform Administration
            </span>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Tuula Operations, Trust & Governance</h1>
          </div>
          <Link href="/" className="tuula-btn tuula-btn-secondary" style={{ background: "rgba(255,255,255,0.12)", color: "#FFF", borderColor: "rgba(255,255,255,0.28)" }}>
            View Public Marketplace
          </Link>
        </div>
      </section>

      <div className="tuula-container" style={{ paddingTop: "24px", paddingBottom: "48px" }}>
        {feedback && (
          <div
            className="tuula-card"
            style={{
              padding: "12px 16px",
              marginBottom: "18px",
              borderColor: feedback.type === "error" ? "var(--tuula-danger)" : "var(--tuula-verified)",
              color: feedback.type === "error" ? "var(--tuula-danger)" : "var(--tuula-verified)",
              fontWeight: 600,
            }}
          >
            {feedback.text}
          </div>
        )}

        {/* Platform KPIs */}
        {overview && (
          <div className="tuula-grid tuula-grid-4" style={{ marginBottom: "24px" }}>
            <div className="tuula-card" style={{ padding: "16px" }}>
              <div className="tuula-muted" style={{ fontSize: "0.78rem" }}>Registered Users / Suspended</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>
                {overview.users_count} / <span style={{ color: "var(--tuula-danger)" }}>{overview.suspended_accounts_count}</span>
              </div>
            </div>
            <div className="tuula-card" style={{ padding: "16px" }}>
              <div className="tuula-muted" style={{ fontSize: "0.78rem" }}>Business Accounts / Users</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>
                {overview.business_accounts_count} / {overview.business_users_count}
              </div>
            </div>
            <div className="tuula-card" style={{ padding: "16px" }}>
              <div className="tuula-muted" style={{ fontSize: "0.78rem" }}>Properties / Published Listings</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>
                {overview.properties_count} / {overview.published_listings_count}
              </div>
            </div>
            <div className="tuula-card" style={{ padding: "16px" }}>
              <div className="tuula-muted" style={{ fontSize: "0.78rem" }}>Open Reports / Pending Checks</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px", color: overview.open_reports_count > 0 ? "var(--tuula-warning)" : "var(--tuula-ink)" }}>
                {overview.open_reports_count} / {overview.pending_verification_count}
              </div>
            </div>
          </div>
        )}

        {/* Admin Tabs */}
        <div className="tuula-scroll-row" style={{ marginBottom: "20px", borderBottom: "1px solid var(--tuula-border)", paddingBottom: "10px" }}>
          {[
            { id: "overview", label: "Platform Overview", icon: Building2 },
            { id: "users", label: `Users & Accounts (${users.length})`, icon: Users },
            { id: "verification", label: "Record Verification", icon: ShieldCheck },
            { id: "moderation", label: `Reports & Moderation (${reports.length})`, icon: AlertTriangle },
            { id: "audit", label: "Audit Logs", icon: Activity },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={active ? "tuula-btn tuula-btn-primary" : "tuula-btn tuula-btn-secondary"}
                style={{ fontSize: "0.85rem", padding: "8px 14px" }}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && overview && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Platform Activity Snapshot</h2>
            <p className="tuula-muted" style={{ fontSize: "0.9rem", marginBottom: "12px" }}>
              Active tenancies across the platform: <strong>{overview.active_tenancies_count}</strong>. Organisations: <strong>{overview.organisations_count}</strong>.
            </p>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button type="button" className="tuula-btn tuula-btn-secondary" onClick={() => setTab("users")}>Manage Users</button>
              <button type="button" className="tuula-btn tuula-btn-secondary" onClick={() => setTab("moderation")}>Review Reports</button>
              <button type="button" className="tuula-btn tuula-btn-secondary" onClick={() => setTab("verification")}>Issue Verification</button>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === "users" && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "14px" }}>Registered Accounts</h2>
            <div style={{ display: "grid", gap: "10px" }}>
              {users.map((u) => (
                <div key={u.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{u.display_name}</div>
                    <div className="tuula-muted" style={{ fontSize: "0.8rem", overflowWrap: "anywhere" }}>
                      {u.email || u.phone_number || u.id} • Status: <strong>{u.status}</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      className="tuula-btn tuula-btn-secondary"
                      style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                      onClick={() => {
                        setVerForm((p) => ({ ...p, subject_type: "user", subject_id: u.id }));
                        setTab("verification");
                      }}
                    >
                      Verify User
                    </button>
                    {u.status === "active" ? (
                      <button
                        type="button"
                        className="tuula-btn tuula-btn-danger"
                        style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                        onClick={() => {
                          if (!window.confirm(`Suspend account for ${u.display_name}?`)) return;
                          runAction(() => apiFetch(`/admin/users/${u.id}/status/`, { method: "POST", body: JSON.stringify({ status: "suspended" }) }), "User account suspended.");
                        }}
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="tuula-btn tuula-btn-primary"
                        style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                        onClick={() => runAction(() => apiFetch(`/admin/users/${u.id}/status/`, { method: "POST", body: JSON.stringify({ status: "active" }) }), "User account reinstated.")}
                      >
                        Reinstate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VERIFICATION */}
        {tab === "verification" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(
                () => apiFetch("/admin/verifications/", { method: "POST", body: JSON.stringify(verForm) }),
                "Verification record saved and audited."
              );
            }}
            className="tuula-card"
            style={{ padding: "20px", maxWidth: "620px", display: "grid", gap: "12px" }}
          >
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
              <CheckCircle2 size={17} /> Record Verification Check
            </h2>
            <select className="tuula-select" value={verForm.subject_type} onChange={(e) => setVerForm({ ...verForm, subject_type: e.target.value })}>
              <option value="user">User / Advertiser Identity</option>
              <option value="property">Property Ownership / Location</option>
              <option value="organisation">Business Organisation</option>
            </select>
            <input className="tuula-input" placeholder="Subject UUID" required value={verForm.subject_id} onChange={(e) => setVerForm({ ...verForm, subject_id: e.target.value })} />
            <input className="tuula-input" placeholder="Check type (e.g. identity_document_check)" value={verForm.check_type} onChange={(e) => setVerForm({ ...verForm, check_type: e.target.value })} />
            <input className="tuula-input" placeholder="Label shown on listings (e.g. Identity checked)" value={verForm.summary_label} onChange={(e) => setVerForm({ ...verForm, summary_label: e.target.value })} />
            <select className="tuula-select" value={verForm.result} onChange={(e) => setVerForm({ ...verForm, result: e.target.value })}>
              <option value="verified">Verified</option>
              <option value="needs_review">Needs Review</option>
              <option value="rejected">Rejected</option>
            </select>
            <button type="submit" className="tuula-btn tuula-btn-primary">Save Verification Record</button>
          </form>
        )}

        {/* MODERATION QUEUE */}
        {tab === "moderation" && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Trust & Safety Moderation Queue</h2>
            {reports.length === 0 ? (
              <p className="tuula-muted">No listing reports in queue.</p>
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {reports.map((r) => (
                  <div key={r.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "14px", display: "grid", gap: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                      <strong>{r.reason_code} — Report Status: {r.status}</strong>
                      <Link href={`/listings/${r.listing}`} style={{ color: "var(--tuula-accent)", fontWeight: 600, fontSize: "0.85rem" }}>Inspect Listing →</Link>
                    </div>
                    <p className="tuula-muted" style={{ fontSize: "0.86rem" }}>{r.description}</p>
                    {r.moderation_case && (
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                        <input
                          className="tuula-input"
                          style={{ flex: "1 1 180px", minWidth: 0 }}
                          placeholder="Moderation rationale..."
                          value={decisionNotes[r.moderation_case.id] || ""}
                          onChange={(e) => setDecisionNotes({ ...decisionNotes, [r.moderation_case!.id]: e.target.value })}
                        />
                        <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "6px 10px", fontSize: "0.78rem" }} onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "no_violation", rationale: decisionNotes[r.moderation_case!.id] || "Reviewed: no violation found" }) }), "Marked no violation.")}>
                          No Violation
                        </button>
                        <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 10px", fontSize: "0.78rem" }} onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "suspend", rationale: decisionNotes[r.moderation_case!.id] || "Suspended pending verification" }) }), "Listing suspended.")}>
                          Suspend Listing
                        </button>
                        <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 10px", fontSize: "0.78rem" }} onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "restore", rationale: decisionNotes[r.moderation_case!.id] || "Restored after review" }) }), "Listing restored.")}>
                          Restore Listing
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AUDIT LOGS */}
        {tab === "audit" && overview && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Recent Platform Audit Events</h2>
            <div style={{ display: "grid", gap: "8px" }}>
              {overview.recent_audit_events.map((ev) => (
                <div key={ev.id} style={{ borderBottom: "1px solid var(--tuula-border)", paddingBottom: "8px", fontSize: "0.85rem", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <span style={{ overflowWrap: "anywhere" }}><strong>{ev.action}</strong> • {ev.resource_type} ({ev.resource_id})</span>
                  <span className="tuula-muted">{new Date(ev.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
