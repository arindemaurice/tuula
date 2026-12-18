"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  Calendar,
  FileCheck,
  Home,
  MessageSquare,
  Search,
  Settings,
  Wallet,
  Wrench,
} from "lucide-react";
import { apiFetch, formatUGX, ListingItem, mediaUrl, PaginatedResponse, unwrapList } from "@/lib/api";

interface MeResponse {
  user_id: string;
  profile: { display_name: string; email: string | null; phone_number: string | null };
}

interface SavedItem {
  id: string;
  listing: string;
  listing_detail?: ListingItem;
}

interface RecentlyViewedItem {
  id: string;
  headline: string;
  neighbourhood: string;
  district: string;
  rent_amount: number;
  rent_frequency: string;
  image: string | null;
}

interface SavedSearchItem {
  id: string;
  label: string;
  query: string;
}

interface EnquiryItem {
  id: string;
  listing_headline: string;
  status: string;
  messages: Array<{ id: string; sender_name: string; body: string }>;
}

interface ViewingItem {
  id: string;
  listing: string;
  proposed_at: string;
  status: string;
}

interface ApplicationItem {
  id: string;
  listing: string;
  preferred_move_in: string;
  occupants_count: number;
  status: string;
  documents: Array<{ id: string; document_type: string }>;
}

interface TenancyItem {
  id: string;
  unit_code: string;
  property_title: string;
  rent_amount: number;
  deposit_amount: number;
  start_date: string;
  end_date: string | null;
  status: string;
  agreements: Array<{ id: string; version: number; status: string }>;
}

interface BalanceData {
  currency: string;
  total_charged: number;
  net_paid: number;
  outstanding_balance: number;
}

interface MaintenanceItem {
  id: string;
  title: string;
  category: string;
  urgency: string;
  status: string;
}

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
}

interface SessionItem {
  id: string;
  user_agent: string;
  created_at: string;
  is_current?: boolean;
}

type TenantTab = "overview" | "saved" | "enquiries" | "applications" | "tenancy" | "account";

export default function TenantWorkspacePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [tab, setTab] = useState<TenantTab>("overview");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [recommended, setRecommended] = useState<ListingItem[]>([]);
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [viewings, setViewings] = useState<ViewingItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [tenancies, setTenancies] = useState<TenancyItem[]>([]);
  const [balances, setBalances] = useState<Record<string, BalanceData>>({});
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);

  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [maintForm, setMaintForm] = useState({ tenancy_id: "", title: "", category: "plumbing", urgency: "normal", description: "" });
  const [docAppId, setDocAppId] = useState("");
  const [docType, setDocType] = useState("national_id");
  const [docFile, setDocFile] = useState<File | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meData = await apiFetch<MeResponse>("/me/");
      setMe(meData);
      setAuthRequired(false);

      try {
        const rv = JSON.parse(localStorage.getItem("tuula_recently_viewed") || "[]");
        setRecentlyViewed(Array.isArray(rv) ? rv : []);
        const ss = JSON.parse(localStorage.getItem("tuula_saved_searches") || "[]");
        setSavedSearches(Array.isArray(ss) ? ss : []);
      } catch {
        // ignore storage parse error
      }

      const [recRes, savRes, enqRes, vwRes, appRes, tenRes, mntRes, notRes, sesRes] = await Promise.allSettled([
        apiFetch<PaginatedResponse<ListingItem>>("/listings/?limit=6"),
        apiFetch<SavedItem[] | { results?: SavedItem[] }>("/me/saved-listings/"),
        apiFetch<EnquiryItem[] | { results?: EnquiryItem[] }>("/enquiries/"),
        apiFetch<ViewingItem[] | { results?: ViewingItem[] }>("/viewings/"),
        apiFetch<ApplicationItem[] | { results?: ApplicationItem[] }>("/applications/"),
        apiFetch<TenancyItem[] | { results?: TenancyItem[] }>("/tenancies/"),
        apiFetch<MaintenanceItem[] | { results?: MaintenanceItem[] }>("/maintenance/"),
        apiFetch<NotificationItem[] | { results?: NotificationItem[] }>("/notifications/"),
        apiFetch<SessionItem[] | { results?: SessionItem[] }>("/auth/sessions/"),
      ]);

      if (recRes.status === "fulfilled") setRecommended(unwrapList(recRes.value));
      if (savRes.status === "fulfilled") setSaved(unwrapList(savRes.value));
      if (enqRes.status === "fulfilled") setEnquiries(unwrapList(enqRes.value));
      if (vwRes.status === "fulfilled") setViewings(unwrapList(vwRes.value));
      if (appRes.status === "fulfilled") {
        const apps = unwrapList(appRes.value);
        setApplications(apps);
        if (apps.length > 0) setDocAppId((prev) => prev || apps[0].id);
      }
      if (tenRes.status === "fulfilled") {
        const tList = unwrapList(tenRes.value);
        setTenancies(tList);
        if (tList.length > 0) {
          setMaintForm((p) => ({ ...p, tenancy_id: p.tenancy_id || tList[0].id }));
        }
        const balEntries = await Promise.all(
          tList.map(async (t) => {
            try {
              const b = await apiFetch<BalanceData>(`/tenancies/${t.id}/balance/`);
              return [t.id, b] as const;
            } catch {
              return null;
            }
          })
        );
        const map: Record<string, BalanceData> = {};
        for (const item of balEntries) {
          if (item) map[item[0]] = item[1];
        }
        setBalances(map);
      }
      if (mntRes.status === "fulfilled") setMaintenance(unwrapList(mntRes.value));
      if (notRes.status === "fulfilled") setNotifications(unwrapList(notRes.value));
      if (sesRes.status === "fulfilled") setSessions(unwrapList(sesRes.value));
    } catch {
      setAuthRequired(true);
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
      <div className="tuula-container" style={{ paddingTop: "32px", paddingBottom: "48px" }}>
        <div className="tuula-card" style={{ padding: "32px", marginBottom: "20px" }}>
          <div className="tuula-skeleton" style={{ height: "28px", width: "40%", marginBottom: "12px" }} />
          <div className="tuula-skeleton" style={{ height: "16px", width: "60%" }} />
        </div>
      </div>
    );
  }

  if (authRequired) {
    return (
      <div className="tuula-container" style={{ padding: "64px 16px", maxWidth: "600px" }}>
        <div className="tuula-card" style={{ padding: "32px", textAlign: "center" }}>
          <Home size={36} style={{ color: "var(--tuula-accent)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800, marginBottom: "8px" }}>Buyer & Tenant Workspace</h1>
          <p className="tuula-muted" style={{ marginBottom: "20px" }}>
            Sign in to track your saved properties, enquiries, viewing appointments, rental applications, tenancy agreements, rent receipts, and maintenance requests.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn tuula-btn-primary">Sign in to Tenant Workspace</Link>
            <Link href="/register" className="tuula-btn tuula-btn-secondary">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div>
      {/* Tenant Banner */}
      <section
        style={{
          position: "relative",
          backgroundImage: "linear-gradient(120deg, rgba(15,37,68,0.92), rgba(6,182,212,0.72)), url('/images/interior-modern.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#FFFFFF",
          padding: "32px 0",
        }}
      >
        <div className="tuula-container" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
          <div>
            <span className="tuula-badge" style={{ background: "rgba(255,255,255,0.2)", color: "#FFF", marginBottom: "8px" }}>
              Buyer & Tenant Workspace
            </span>
            <h1 style={{ fontSize: "1.65rem", fontWeight: 800, marginBottom: "4px" }}>
              Welcome back, {me?.profile.display_name}
            </h1>
            <p style={{ color: "rgba(255,255,255,0.88)", fontSize: "0.9rem" }}>
              Discover verified homes, track applications & viewings, and manage your active tenancy.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/" className="tuula-btn tuula-btn-primary">Discover Properties</Link>
            <Link href="/business" className="tuula-btn tuula-btn-secondary" style={{ background: "rgba(255,255,255,0.14)", color: "#FFF", borderColor: "rgba(255,255,255,0.3)" }}>
              Business Workspace
            </Link>
          </div>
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
              fontSize: "0.9rem",
            }}
          >
            {feedback.text}
          </div>
        )}

        {/* Summary KPI Cards */}
        <div className="tuula-grid tuula-grid-4" style={{ marginBottom: "24px" }}>
          <div className="tuula-card" style={{ padding: "16px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>Saved Properties</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>{saved.length}</div>
          </div>
          <div className="tuula-card" style={{ padding: "16px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>Enquiries & Viewings</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>{enquiries.length} / {viewings.length}</div>
          </div>
          <div className="tuula-card" style={{ padding: "16px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>Rental Applications</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>{applications.length}</div>
          </div>
          <div className="tuula-card" style={{ padding: "16px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>Active Tenancies</div>
            <div style={{ fontSize: "1.4rem", fontWeight: 800, marginTop: "4px" }}>{tenancies.length}</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="tuula-scroll-row" style={{ marginBottom: "20px", borderBottom: "1px solid var(--tuula-border)", paddingBottom: "10px" }}>
          {[
            { id: "overview", label: "Recommended & Recent", icon: Home },
            { id: "saved", label: `Saved (${saved.length})`, icon: Bookmark },
            { id: "enquiries", label: `Enquiries & Viewings`, icon: MessageSquare },
            { id: "applications", label: `Applications (${applications.length})`, icon: FileCheck },
            { id: "tenancy", label: `Tenancy, Rent & Maintenance`, icon: Wallet },
            { id: "account", label: `Notifications (${unreadCount}) & Settings`, icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TenantTab)}
                className={active ? "tuula-btn tuula-btn-primary" : "tuula-btn tuula-btn-secondary"}
                style={{ fontSize: "0.85rem", padding: "8px 14px" }}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & RECOMMENDED */}
        {tab === "overview" && (
          <div style={{ display: "grid", gap: "24px" }}>
            <div>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "12px" }}>Recently Viewed Properties</h2>
              {recentlyViewed.length === 0 ? (
                <div className="tuula-card" style={{ padding: "18px" }}>
                  <p className="tuula-muted">Properties you inspect will appear here for quick comparison.</p>
                </div>
              ) : (
                <div className="tuula-grid tuula-grid-3">
                  {recentlyViewed.map((rv) => (
                    <Link key={rv.id} href={`/listings/${rv.id}`} className="tuula-card" style={{ display: "flex", gap: "12px", padding: "12px", alignItems: "center" }}>
                      {rv.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={mediaUrl(rv.image)} alt={rv.headline} style={{ width: "68px", height: "54px", borderRadius: "8px", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "68px", height: "54px", borderRadius: "8px", background: "var(--tuula-surface-soft)" }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>{rv.headline}</div>
                        <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>{rv.neighbourhood}, {rv.district}</div>
                        <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "var(--tuula-accent)" }}>{formatUGX(rv.rent_amount)} / {rv.rent_frequency}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: "1.15rem", fontWeight: 700, marginBottom: "12px" }}>Recommended Rentals in Kampala</h2>
              {recommended.length === 0 ? (
                <div className="tuula-card" style={{ padding: "18px" }}><p className="tuula-muted">No published listings available yet.</p></div>
              ) : (
                <div className="tuula-grid tuula-grid-3">
                  {recommended.map((item) => (
                    <Link key={item.id} href={`/listings/${item.id}`} className="tuula-card" style={{ overflow: "hidden" }}>
                      <div style={{ height: "150px", background: "var(--tuula-surface-soft)" }}>
                        {item.media[0] && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(item.media[0].storage_key)} alt={item.headline} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        )}
                      </div>
                      <div style={{ padding: "14px" }}>
                        <div style={{ fontWeight: 700 }}>{item.headline}</div>
                        <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>{item.neighbourhood}, {item.district}</div>
                        <div style={{ fontWeight: 800, color: "var(--tuula-accent)", marginTop: "6px" }}>{formatUGX(item.rent_amount)} / {item.rent_frequency}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SAVED & SAVED SEARCHES */}
        {tab === "saved" && (
          <div style={{ display: "grid", gap: "20px" }}>
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Saved Properties</h2>
              {saved.length === 0 ? (
                <p className="tuula-muted">You have not saved any properties yet. Tap Save on any listing to track it here.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {saved.map((s) => (
                    <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px" }}>
                      <Link href={`/listings/${s.listing}`} style={{ fontWeight: 700 }}>
                        {s.listing_detail?.headline || `Listing ${s.listing}`}
                      </Link>
                      <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/me/saved-listings/${s.listing}/`, { method: "DELETE" }), "Removed from saved listings.")}>
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Search size={16} /> Saved Searches
              </h2>
              {savedSearches.length === 0 ? (
                <p className="tuula-muted">Save a search from the homepage filter bar to re-run it anytime.</p>
              ) : (
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {savedSearches.map((ss) => (
                    <Link key={ss.id} href={`/?${ss.query}`} className="tuula-btn tuula-btn-secondary">
                      {ss.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ENQUIRIES & VIEWINGS */}
        {tab === "enquiries" && (
          <div className="tuula-grid tuula-grid-2">
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>My Enquiries & Conversations</h2>
              {enquiries.length === 0 ? (
                <p className="tuula-muted">No enquiries sent yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "12px" }}>
                  {enquiries.map((enq) => (
                    <div key={enq.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px" }}>
                      <div style={{ fontWeight: 700, marginBottom: "6px" }}>{enq.listing_headline} ({enq.status})</div>
                      <div style={{ display: "grid", gap: "4px", marginBottom: "8px", fontSize: "0.85rem" }}>
                        {enq.messages.map((m) => (
                          <div key={m.id}><strong>{m.sender_name}:</strong> {m.body}</div>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <input className="tuula-input" placeholder="Send follow-up message..." value={replyText[enq.id] || ""} onChange={(e) => setReplyText({ ...replyText, [enq.id]: e.target.value })} />
                        <button type="button" className="tuula-btn tuula-btn-primary" onClick={() => runAction(async () => {
                          await apiFetch(`/enquiries/${enq.id}/messages/`, { method: "POST", body: JSON.stringify({ body: replyText[enq.id] || "" }) });
                          setReplyText({ ...replyText, [enq.id]: "" });
                        }, "Message sent.")}>
                          Send
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Calendar size={16} /> Viewing Appointments
              </h2>
              {viewings.length === 0 ? (
                <p className="tuula-muted">No viewing appointments scheduled.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {viewings.map((v) => (
                    <div key={v.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{new Date(v.proposed_at).toLocaleString()}</div>
                        <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>Status: <strong>{v.status}</strong></div>
                      </div>
                      {v.status === "requested" && (
                        <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/viewings/${v.id}/`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) }), "Viewing cancelled.")}>
                          Cancel
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: APPLICATIONS */}
        {tab === "applications" && (
          <div style={{ display: "grid", gap: "18px" }}>
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>My Rental Applications</h2>
              {applications.length === 0 ? (
                <p className="tuula-muted">You have not submitted any rental applications yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {applications.map((app) => (
                    <div key={app.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>Move-in: {app.preferred_move_in} • Occupants: {app.occupants_count}</div>
                        <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>Status: <strong>{app.status}</strong> • Uploaded documents: {app.documents.length}</div>
                      </div>
                      {app.status === "submitted" && (
                        <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/applications/${app.id}/decide/`, { method: "POST", body: JSON.stringify({ decision: "withdrawn" }) }), "Application withdrawn.")}>
                          Withdraw
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {applications.length > 0 && (
              <div className="tuula-card" style={{ padding: "20px" }}>
                <h3 style={{ fontWeight: 700, marginBottom: "10px" }}>Upload Supporting Document</h3>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <select className="tuula-select" style={{ maxWidth: "240px" }} value={docAppId} onChange={(e) => setDocAppId(e.target.value)}>
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>Application ({a.preferred_move_in})</option>
                    ))}
                  </select>
                  <select className="tuula-select" style={{ maxWidth: "180px" }} value={docType} onChange={(e) => setDocType(e.target.value)}>
                    <option value="national_id">National ID</option>
                    <option value="employment_letter">Employment Letter</option>
                    <option value="reference">Reference Letter</option>
                  </select>
                  <input className="tuula-input" style={{ maxWidth: "240px" }} type="file" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                  <button
                    type="button"
                    className="tuula-btn tuula-btn-primary"
                    disabled={!docFile || !docAppId}
                    onClick={() => runAction(async () => {
                      if (!docFile) return;
                      const fd = new FormData();
                      fd.append("document_type", docType);
                      fd.append("file", docFile);
                      await apiFetch(`/applications/${docAppId}/documents/`, { method: "POST", body: fd });
                      setDocFile(null);
                    }, "Document uploaded securely.")}
                  >
                    Upload Document
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TENANCY, RENT & MAINTENANCE */}
        {tab === "tenancy" && (
          <div style={{ display: "grid", gap: "18px" }}>
            {tenancies.length === 0 ? (
              <div className="tuula-card" style={{ padding: "20px" }}><p className="tuula-muted">No active tenancy records.</p></div>
            ) : (
              tenancies.map((t) => {
                const bal = balances[t.id];
                return (
                  <div key={t.id} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <h3 style={{ fontWeight: 800 }}>{t.property_title} — Unit {t.unit_code}</h3>
                        <div className="tuula-muted" style={{ fontSize: "0.85rem" }}>
                          Rent: {formatUGX(t.rent_amount)} • Start: {t.start_date} • Status: <strong>{t.status}</strong>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {t.agreements.map((ag) => (
                          <a key={ag.id} href={`/api/proxy/tenancies/${t.id}/agreements/${ag.id}/download/`} className="tuula-btn tuula-btn-secondary" style={{ fontSize: "0.8rem", padding: "6px 12px" }}>
                            Download Agreement v{ag.version}
                          </a>
                        ))}
                      </div>
                    </div>
                    {bal && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "10px", background: "var(--tuula-surface-soft)", padding: "12px", borderRadius: "10px" }}>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Charged</span><div style={{ fontWeight: 700 }}>{formatUGX(bal.total_charged)}</div></div>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Net Paid</span><div style={{ fontWeight: 700, color: "var(--tuula-verified)" }}>{formatUGX(bal.net_paid)}</div></div>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Balance</span><div style={{ fontWeight: 700 }}>{formatUGX(bal.outstanding_balance)}</div></div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {tenancies.length > 0 && (
              <div className="tuula-card" style={{ padding: "20px" }}>
                <h3 style={{ fontWeight: 700, marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Wrench size={16} /> Submit Maintenance Request
                </h3>
                <div style={{ display: "grid", gap: "10px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                    <select className="tuula-select" value={maintForm.tenancy_id} onChange={(e) => setMaintForm({ ...maintForm, tenancy_id: e.target.value })}>
                      {tenancies.map((t) => (
                        <option key={t.id} value={t.id}>{t.property_title} ({t.unit_code})</option>
                      ))}
                    </select>
                    <select className="tuula-select" value={maintForm.category} onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}>
                      <option value="plumbing">Plumbing</option>
                      <option value="electrical">Electrical</option>
                      <option value="structural">Structural</option>
                      <option value="security">Security</option>
                      <option value="other">Other</option>
                    </select>
                    <select className="tuula-select" value={maintForm.urgency} onChange={(e) => setMaintForm({ ...maintForm, urgency: e.target.value })}>
                      <option value="normal">Normal</option>
                      <option value="urgent">Urgent</option>
                      <option value="emergency">Emergency</option>
                    </select>
                  </div>
                  <input className="tuula-input" placeholder="Issue summary (e.g. Leaking kitchen tap)" value={maintForm.title} onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })} />
                  <textarea className="tuula-textarea" rows={2} placeholder="Describe the issue..." value={maintForm.description} onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })} />
                  <button type="button" className="tuula-btn tuula-btn-primary" style={{ justifySelf: "start" }} onClick={() => runAction(async () => {
                    await apiFetch(`/tenancies/${maintForm.tenancy_id}/maintenance/`, {
                      method: "POST",
                      body: JSON.stringify({ title: maintForm.title, category: maintForm.category, urgency: maintForm.urgency, description: maintForm.description }),
                    });
                    setMaintForm((p) => ({ ...p, title: "", description: "" }));
                  }, "Maintenance request submitted.")}>
                    Submit Request
                  </button>
                </div>

                {maintenance.length > 0 && (
                  <div style={{ marginTop: "16px", display: "grid", gap: "8px" }}>
                    {maintenance.map((m) => (
                      <div key={m.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "8px", padding: "10px", fontSize: "0.86rem", display: "flex", justifyContent: "space-between" }}>
                        <span><strong>{m.title}</strong> ({m.category})</span>
                        <span>{m.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: NOTIFICATIONS & ACCOUNT */}
        {tab === "account" && (
          <div className="tuula-grid tuula-grid-2">
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                <Bell size={16} /> Notifications
              </h2>
              {notifications.length === 0 ? (
                <p className="tuula-muted">No notifications yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {notifications.map((n) => (
                    <div key={n.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "8px", padding: "10px", background: n.read_at ? "transparent" : "rgba(29,99,237,0.06)" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{n.title}</div>
                      <div className="tuula-muted" style={{ fontSize: "0.84rem", marginBottom: "6px" }}>{n.body}</div>
                      {!n.read_at && (
                        <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "4px 10px", fontSize: "0.75rem" }} onClick={() => runAction(() => apiFetch(`/notifications/${n.id}/read/`, { method: "POST" }), "Marked as read.")}>
                          Mark Read
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Account & Active Sessions</h2>
              <p style={{ fontSize: "0.9rem", marginBottom: "10px" }}><strong>Signed in as:</strong> {me?.profile.display_name}</p>
              {sessions.length === 0 ? (
                <p className="tuula-muted">No active sessions listed.</p>
              ) : (
                <div style={{ display: "grid", gap: "8px" }}>
                  {sessions.map((s) => (
                    <div key={s.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "8px", padding: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                      <div style={{ fontSize: "0.8rem" }}>{s.user_agent || "Browser session"}</div>
                      <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "4px 10px", fontSize: "0.75rem" }} onClick={() => runAction(() => apiFetch(`/auth/sessions/${s.id}/revoke/`, { method: "POST" }), "Session revoked.")}>
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
