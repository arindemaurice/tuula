"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch, unwrapList } from "@/lib/api";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { MiniAreaChart } from "@/components/MiniAreaChart";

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
  reference_code?: string;
  listing: string;
  reason_code: string;
  details?: string;
  description?: string;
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
  const [userSearch, setUserSearch] = useState("");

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
        apiFetch<AdminUserItem[] | { results?: AdminUserItem[] }>("/admin/users/"),
        apiFetch<ModerationReport[] | { results?: ModerationReport[] }>("/admin/reports/"),
      ]);
      if (uRes.status === "fulfilled") setUsers(unwrapList(uRes.value));
      if (rRes.status === "fulfilled") setReports(unwrapList(rRes.value));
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

  if (loading && !overview) {
    return (
      <div className="tuula-container" style={{ padding: "40px 16px" }}>
        <div className="skeleton" style={{ height: 110, marginBottom: 18 }} />
        <div className="tuula-grid tuula-grid-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 96 }} />)}
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="tuula-container" style={{ padding: "72px 16px", maxWidth: 560 }}>
        <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
          <ShieldAlert size={42} style={{ color: "var(--status-danger-fg)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: 23, fontWeight: 800, margin: "0 0 8px" }}>Central Administration Restricted</h1>
          <p className="tuula-muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 22px" }}>
            Platform governance, verification issuance, account suspension, and moderation queues are restricted to authorised Tuula administrators and Trust &amp; Safety moderators.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn-primary">Sign in as Administrator</Link>
            <Link href="/" className="tuula-btn-secondary">Return to Marketplace</Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "overview", label: "Platform Overview", icon: LayoutDashboard },
    { id: "users", label: "Users & Accounts", icon: Users, badge: users.length },
    { id: "verification", label: "Verification Queue", icon: ShieldCheck, badge: overview?.pending_verification_count || 0 },
    { id: "moderation", label: "Reports & Moderation", icon: AlertTriangle, badge: overview?.open_reports_count || reports.length },
    { id: "audit", label: "Audit Logs", icon: Activity },
  ];

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.display_name.toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.phone_number || "").toLowerCase().includes(q)
    );
  });

  const platformChart = [
    { label: "Users", value: overview?.users_count || 0 },
    { label: "Businesses", value: overview?.business_accounts_count || 0, color: "var(--brand-cyan)" },
    { label: "Properties", value: overview?.properties_count || 0, color: "var(--brand-orange)" },
    { label: "Listings", value: overview?.published_listings_count || 0, color: "var(--status-success-fg)" },
    { label: "Tenancies", value: overview?.active_tenancies_count || 0, color: "var(--brand-primary)" },
  ];

  return (
    <WorkspaceShell
      variant="admin"
      workspaceLabel="Central Administration"
      workspaceSubtitle="Operations, Trust & Governance"
      navItems={navItems}
      activeId={tab}
      onSelect={(id) => setTab(id as AdminTab)}
      sidebarFooter={
        <div style={{ display: "grid", gap: 4 }}>
          <Link href="/business" style={{ display: "block", textAlign: "center", fontSize: 12.5, color: "#00BCEB", fontWeight: 600, textDecoration: "none", padding: "4px 0" }}>
            Business Workspace &rarr;
          </Link>
          <Link href="/tenant" style={{ display: "block", textAlign: "center", fontSize: 12.5, color: "rgba(244,247,252,0.78)", textDecoration: "none", padding: "4px 0" }}>
            Tenant Portal &rarr;
          </Link>
          <Link href="/" style={{ display: "block", textAlign: "center", fontSize: 12, color: "rgba(244,247,252,0.65)", textDecoration: "none", padding: "4px 0" }}>
            Public Marketplace &rarr;
          </Link>
        </div>
      }
    >
      {/* Command-Centre Header */}
      <div
        className="tuula-card"
        style={{
          padding: "22px 24px",
          marginBottom: 22,
          background: "linear-gradient(115deg, #0B1220 0%, #102A56 100%)",
          borderColor: "#293750",
          color: "#F4F7FC",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <span className="tuula-badge" style={{ background: "rgba(255,138,36,0.2)", color: "#FFAA5E", border: "1px solid rgba(255,138,36,0.35)", marginBottom: 6 }}>
            PLATFORM GOVERNANCE
          </span>
          <h1 style={{ margin: 0, fontSize: "clamp(20px, 2.6vw, 26px)", fontWeight: 800 }}>
            Tuula Operations, Trust &amp; Moderation
          </h1>
        </div>
        <button type="button" onClick={loadAll} className="tuula-btn-secondary tuula-btn-sm">
          Refresh Metrics
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`tuula-badge ${feedback.type === "error" ? "tuula-badge-danger" : "tuula-badge-success"}`}
          style={{ width: "100%", justifyContent: "flex-start", padding: "11px 14px", borderRadius: 10, marginBottom: 18, whiteSpace: "normal" }}
        >
          {feedback.text}
        </div>
      )}

      {/* Executive KPI Cards */}
      {overview && (
        <div className="tuula-grid tuula-grid-4" style={{ marginBottom: 22 }}>
          <div className="tuula-card" style={{ padding: 18 }}>
            <Users size={18} style={{ color: "var(--brand-primary)", marginBottom: 6 }} />
            <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800 }}>
              {overview.users_count} <span style={{ fontSize: 15, color: "var(--status-danger-fg)" }}>/ {overview.suspended_accounts_count}</span>
            </div>
            <div className="tuula-muted" style={{ fontSize: 12 }}>Users / Suspended</div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <Building2 size={18} style={{ color: "var(--brand-cyan)", marginBottom: 6 }} />
            <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800 }}>
              {overview.business_accounts_count} <span style={{ fontSize: 15, color: "var(--text-secondary)" }}>/ {overview.business_users_count}</span>
            </div>
            <div className="tuula-muted" style={{ fontSize: 12 }}>Businesses / Business Users</div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <ShieldCheck size={18} style={{ color: "var(--status-success-fg)", marginBottom: 6 }} />
            <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800 }}>
              {overview.properties_count} <span style={{ fontSize: 15, color: "var(--text-secondary)" }}>/ {overview.published_listings_count}</span>
            </div>
            <div className="tuula-muted" style={{ fontSize: 12 }}>Properties / Published Listings</div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <AlertTriangle size={18} style={{ color: "var(--brand-orange)", marginBottom: 6 }} />
            <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800, color: overview.open_reports_count > 0 ? "var(--brand-orange)" : "var(--text-primary)" }}>
              {overview.open_reports_count} <span style={{ fontSize: 15, color: "var(--text-secondary)" }}>/ {overview.pending_verification_count}</span>
            </div>
            <div className="tuula-muted" style={{ fontSize: 12 }}>Open Reports / Pending Checks</div>
          </div>
        </div>
      )}

      {/* OVERVIEW */}
      {tab === "overview" && overview && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.6fr) minmax(260px, 1fr)", gap: 20 }} className="tuula-admin-grid">
            <style>{`@media (max-width: 900px) { .tuula-admin-grid { grid-template-columns: 1fr !important; } }`}</style>
            <MiniAreaChart
              title="Platform Footprint Snapshot"
              subtitle={`Active tenancies: ${overview.active_tenancies_count} · Registered organisations: ${overview.organisations_count}`}
              data={platformChart}
              accentColor="var(--brand-cyan)"
            />
            <div className="tuula-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700 }}>Quick Governance Actions</h3>
              <button type="button" onClick={() => setTab("users")} className="tuula-btn-primary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <Users size={15} /> Manage User Accounts
              </button>
              <button type="button" onClick={() => setTab("moderation")} className="tuula-btn-orange tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <AlertTriangle size={15} /> Review Moderation Queue ({reports.length})
              </button>
              <button type="button" onClick={() => setTab("verification")} className="tuula-btn-secondary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <ShieldCheck size={15} /> Issue Verification Record
              </button>
              <button type="button" onClick={() => setTab("audit")} className="tuula-btn-secondary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <Activity size={15} /> Inspect Audit Logs
              </button>
            </div>
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Recent Audit Events</h2>
            <div className="tuula-table-wrap">
              <table className="tuula-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Resource</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recent_audit_events.slice(0, 8).map((ev) => (
                    <tr key={ev.id}>
                      <td><span className="tuula-badge tuula-badge-info">{ev.action}</span></td>
                      <td style={{ fontSize: 12.5 }}>{ev.resource_type} &bull; <code style={{ fontSize: 11 }}>{ev.resource_id}</code></td>
                      <td className="tuula-muted" style={{ whiteSpace: "nowrap" }}>{new Date(ev.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === "users" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Registered Accounts ({filteredUsers.length})</h2>
            <input
              className="tuula-input"
              style={{ maxWidth: 280, minHeight: 36 }}
              placeholder="Search name, email, or phone..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="tuula-table-wrap">
            <table className="tuula-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.display_name}</strong></td>
                    <td style={{ fontSize: 12.5 }}>{u.email || u.phone_number || u.id}</td>
                    <td>
                      <span className={`tuula-badge ${u.status === "active" ? "tuula-badge-success" : "tuula-badge-danger"}`}>
                        {u.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="tuula-btn-secondary tuula-btn-sm"
                          onClick={() => {
                            setVerForm((p) => ({ ...p, subject_type: "user", subject_id: u.id }));
                            setTab("verification");
                          }}
                        >
                          Verify
                        </button>
                        {u.status === "active" ? (
                          <button
                            type="button"
                            className="tuula-btn-danger tuula-btn-sm"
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
                            className="tuula-btn-primary tuula-btn-sm"
                            onClick={() => runAction(() => apiFetch(`/admin/users/${u.id}/status/`, { method: "POST", body: JSON.stringify({ status: "active" }) }), "User account reinstated.")}
                          >
                            Reinstate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
          style={{ padding: 24, maxWidth: 640, display: "grid", gap: 14 }}
        >
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={18} style={{ color: "var(--status-success-fg)" }} /> Record Verification Check
          </h2>
          <p className="tuula-muted" style={{ margin: 0, fontSize: 13 }}>
            Use precise labels so tenants know exactly what was checked (Identity, Authority to Advertise, or Property).
          </p>
          <div>
            <label className="tuula-label">Subject Type</label>
            <select className="tuula-select" value={verForm.subject_type} onChange={(e) => setVerForm({ ...verForm, subject_type: e.target.value })}>
              <option value="user">User / Advertiser Identity</option>
              <option value="property">Property Existence / Details</option>
              <option value="organisation">Business Organisation</option>
            </select>
          </div>
          <div>
            <label className="tuula-label">Subject UUID</label>
            <input className="tuula-input" placeholder="Paste user, property, or org UUID" required value={verForm.subject_id} onChange={(e) => setVerForm({ ...verForm, subject_id: e.target.value })} />
          </div>
          <div className="tuula-form-row-2">
            <div>
              <label className="tuula-label">Check Type</label>
              <input className="tuula-input" value={verForm.check_type} onChange={(e) => setVerForm({ ...verForm, check_type: e.target.value })} />
            </div>
            <div>
              <label className="tuula-label">Badge Label</label>
              <input className="tuula-input" placeholder="Identity checked" value={verForm.summary_label} onChange={(e) => setVerForm({ ...verForm, summary_label: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="tuula-label">Result</label>
            <select className="tuula-select" value={verForm.result} onChange={(e) => setVerForm({ ...verForm, result: e.target.value })}>
              <option value="verified">Verified</option>
              <option value="needs_review">Needs Review</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <button type="submit" className="tuula-btn-primary">Save Verification Record</button>
        </form>
      )}

      {/* MODERATION QUEUE */}
      {tab === "moderation" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Trust &amp; Safety Moderation Queue ({reports.length})</h2>
          {reports.length === 0 ? (
            <p className="tuula-muted">No listing reports in queue right now.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {reports.map((r) => (
                <div key={r.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 16, display: "grid", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong>{r.reference_code ? `${r.reference_code} • ` : ""}{r.reason_code}</strong>
                      <span className="tuula-badge tuula-badge-warning">{r.status}</span>
                    </div>
                    <Link href={`/listings/${r.listing}`} style={{ color: "var(--brand-primary)", fontWeight: 700, fontSize: 13, textDecoration: "none" }}>
                      Inspect Listing &rarr;
                    </Link>
                  </div>
                  <p className="tuula-muted" style={{ margin: 0, fontSize: 13.5 }}>{r.details || r.description || "No additional details provided."}</p>
                  {r.moderation_case && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 4 }}>
                      <input
                        className="tuula-input"
                        style={{ flex: "1 1 200px", minHeight: 36 }}
                        placeholder="Moderation rationale..."
                        value={decisionNotes[r.moderation_case.id] || ""}
                        onChange={(e) => setDecisionNotes({ ...decisionNotes, [r.moderation_case!.id]: e.target.value })}
                      />
                      <button type="button" className="tuula-btn-secondary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "no_violation", rationale: decisionNotes[r.moderation_case!.id] || "Reviewed: no violation found" }) }), "Marked no violation.")}>No Violation</button>
                      <button type="button" className="tuula-btn-danger tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "suspend", rationale: decisionNotes[r.moderation_case!.id] || "Suspended pending verification" }) }), "Listing suspended.")}>Suspend</button>
                      <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/admin/moderation/${r.moderation_case!.id}/decide/`, { method: "POST", body: JSON.stringify({ action_type: "restore", rationale: decisionNotes[r.moderation_case!.id] || "Restored after review" }) }), "Listing restored.")}>Restore</button>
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
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Full Platform Audit Trail</h2>
          <div className="tuula-table-wrap">
            <table className="tuula-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Resource Type</th>
                  <th>Resource ID</th>
                  <th>Recorded At</th>
                </tr>
              </thead>
              <tbody>
                {overview.recent_audit_events.map((ev) => (
                  <tr key={ev.id}>
                    <td><span className="tuula-badge tuula-badge-neutral">{ev.action}</span></td>
                    <td>{ev.resource_type}</td>
                    <td><code style={{ fontSize: 11.5 }}>{ev.resource_id}</code></td>
                    <td className="tuula-muted" style={{ whiteSpace: "nowrap" }}>{new Date(ev.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
