"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  Calendar,
  FileCheck,
  History,
  Home,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Trash2,
  Wallet,
  Wrench,
} from "lucide-react";
import { apiFetch, formatUGX, ListingItem, mediaUrl, PaginatedResponse, unwrapList } from "@/lib/api";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { PropertyCard } from "@/components/PropertyCard";

interface MeResponse {
  user_id: string;
  profile: { display_name: string; email: string | null; phone_number: string | null };
  platform_roles?: string[];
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
  id: number | string;
  jti?: string;
  created_at: string;
  expires_at?: string;
}

type TenantTab = "dashboard" | "saved" | "recent" | "enquiries" | "applications" | "tenancy" | "maintenance" | "account";

export default function TenantWorkspacePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [tab, setTab] = useState<TenantTab>("dashboard");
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

  if (loading && !me) {
    return (
      <div className="tuula-container" style={{ padding: "32px 16px" }}>
        <div className="skeleton" style={{ height: 150, marginBottom: 18 }} />
        <div className="tuula-grid tuula-grid-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton" style={{ height: 96 }} />)}
        </div>
      </div>
    );
  }

  if (authRequired) {
    return (
      <div className="tuula-container" style={{ padding: "72px 16px", maxWidth: 560 }}>
        <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
          <Home size={40} style={{ color: "var(--brand-primary)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 8px" }}>Your Tenant Home Portal</h1>
          <p className="tuula-muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 22px" }}>
            Sign in to view saved homes, saved searches, enquiries, viewings, applications, your active tenancy balance, agreements, and maintenance tickets.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn-primary">Sign in to Tenant Portal</Link>
            <Link href="/register" className="tuula-btn-orange">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read_at).length;
  const activeTenancy = tenancies[0];
  const activeBalance = activeTenancy ? balances[activeTenancy.id] : undefined;

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "saved", label: "Saved Properties", icon: Bookmark, badge: saved.length },
    { id: "recent", label: "Searches & Recent", icon: History, badge: savedSearches.length + recentlyViewed.length },
    { id: "enquiries", label: "Enquiries & Viewings", icon: MessageSquare, badge: enquiries.length + viewings.length },
    { id: "applications", label: "Applications", icon: FileCheck, badge: applications.length },
    { id: "tenancy", label: "My Home & Rent", icon: Wallet, badge: tenancies.length },
    { id: "maintenance", label: "Maintenance", icon: Wrench, badge: maintenance.length },
    { id: "account", label: "Notifications & Account", icon: Settings, badge: unreadCount },
  ];

  const deleteSavedSearch = (searchId: string) => {
    const next = savedSearches.filter((s) => s.id !== searchId);
    setSavedSearches(next);
    try {
      localStorage.setItem("tuula_saved_searches", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <WorkspaceShell
      variant="tenant"
      workspaceLabel="Tenant Portal"
      workspaceSubtitle={me?.profile.display_name}
      navItems={navItems}
      activeId={tab}
      onSelect={(id) => setTab(id as TenantTab)}
      sidebarFooter={
        <div style={{ display: "grid", gap: 6 }}>
          <Link href="/" className="tuula-btn-primary tuula-btn-sm" style={{ width: "100%" }}>
            <Search size={14} /> Browse Homes
          </Link>
          <Link href="/business" style={{ textAlign: "center", fontSize: 12.5, color: "var(--brand-primary)", fontWeight: 600, textDecoration: "none", padding: "4px 0" }}>
            Switch to Business &rarr;
          </Link>
          {(me?.platform_roles || []).some((r) => r === "platform_admin" || r === "moderator") && (
            <Link href="/admin" style={{ textAlign: "center", fontSize: 12, color: "var(--status-danger-fg)", fontWeight: 700, textDecoration: "none", padding: "2px 0" }}>
              Central Admin &rarr;
            </Link>
          )}
          <Link href="/verification-and-terms" style={{ textAlign: "center", fontSize: 11.5, color: "var(--text-secondary)", textDecoration: "none", padding: "2px 0" }}>
            Verification &amp; Terms
          </Link>
        </div>
      }
    >
      {/* Friendly Tenant Header Banner (Distinct from Business/Admin) */}
      <div
        className="tuula-card"
        style={{
          position: "relative",
          overflow: "hidden",
          padding: "26px 24px",
          marginBottom: 22,
          border: "none",
          backgroundImage: "linear-gradient(115deg, rgba(16,42,86,0.92) 0%, rgba(22,119,255,0.82) 60%, rgba(0,188,235,0.72) 100%), url(/images/kampala-bedsitter.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#FFFFFF",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.05em", color: "#9EF0FF" }}>
            WELCOME HOME
          </span>
          <h1 style={{ margin: "4px 0 6px", fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 800 }}>
            Welcome back, {me?.profile.display_name?.split(" ")[0]}!
          </h1>
          <p style={{ margin: 0, fontSize: 14, color: "#E6F1FF" }}>
            Your next home is just a search away. Manage saved listings, applications, and rent easily.
          </p>
        </div>
        <Link href="/" className="tuula-btn-orange">
          <Search size={15} /> Search Properties
        </Link>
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

      {/* Activity Summary Tiles */}
      <div className="tuula-grid tuula-grid-4" style={{ marginBottom: 22 }}>
        <button type="button" onClick={() => setTab("saved")} className="tuula-card tuula-card-hover" style={{ padding: 16, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <Bookmark size={18} style={{ color: "var(--brand-orange)", marginBottom: 6 }} />
          <div className="money-tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)" }}>{saved.length}</div>
          <div className="tuula-muted" style={{ fontSize: 12.5 }}>Saved Homes</div>
        </button>
        <button type="button" onClick={() => setTab("enquiries")} className="tuula-card tuula-card-hover" style={{ padding: 16, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <Calendar size={18} style={{ color: "var(--brand-primary)", marginBottom: 6 }} />
          <div className="money-tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)" }}>{enquiries.length} / {viewings.length}</div>
          <div className="tuula-muted" style={{ fontSize: 12.5 }}>Enquiries / Viewings</div>
        </button>
        <button type="button" onClick={() => setTab("applications")} className="tuula-card tuula-card-hover" style={{ padding: 16, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <FileCheck size={18} style={{ color: "var(--brand-cyan)", marginBottom: 6 }} />
          <div className="money-tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)" }}>{applications.length}</div>
          <div className="tuula-muted" style={{ fontSize: 12.5 }}>Applications</div>
        </button>
        <button type="button" onClick={() => setTab("tenancy")} className="tuula-card tuula-card-hover" style={{ padding: 16, textAlign: "left", cursor: "pointer", fontFamily: "inherit" }}>
          <Wallet size={18} style={{ color: "var(--status-success-fg)", marginBottom: 6 }} />
          <div className="money-tabular" style={{ fontSize: 24, fontWeight: 800, color: "var(--text-primary)" }}>{tenancies.length}</div>
          <div className="tuula-muted" style={{ fontSize: 12.5 }}>Active Tenancies</div>
        </button>
      </div>

      {/* DASHBOARD */}
      {tab === "dashboard" && (
        <div style={{ display: "grid", gap: 22 }}>
          {activeTenancy && (
            <div className="tuula-card" style={{ padding: 20, borderLeft: "4px solid var(--brand-primary)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <span className="tuula-badge tuula-badge-success" style={{ marginBottom: 6 }}>My Active Home</span>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                    {activeTenancy.property_title} &mdash; Unit {activeTenancy.unit_code}
                  </h2>
                  <div className="tuula-muted money-tabular" style={{ fontSize: 13, marginTop: 4 }}>
                    Monthly Rent: {formatUGX(activeTenancy.rent_amount)} &bull; Started: {activeTenancy.start_date}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="tuula-muted" style={{ fontSize: 11.5 }}>Current Balance</div>
                  <div className="money-tabular" style={{ fontSize: 20, fontWeight: 800, color: (activeBalance?.outstanding_balance || 0) > 0 ? "var(--brand-orange)" : "var(--status-success-fg)" }}>
                    {formatUGX(activeBalance?.outstanding_balance ?? activeTenancy.rent_amount)}
                  </div>
                  <button type="button" onClick={() => setTab("tenancy")} className="tuula-btn-primary tuula-btn-sm" style={{ marginTop: 8 }}>
                    View Rent &amp; Agreements
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Recommended for You</h2>
              <Link href="/" style={{ fontSize: 13, color: "var(--brand-primary)", fontWeight: 700, textDecoration: "none" }}>
                View all listings &rarr;
              </Link>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(265px, 100%), 1fr))", gap: 18 }}>
              {recommended.slice(0, 3).map((item) => (
                <PropertyCard key={item.id} listing={item} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SAVED PROPERTIES */}
      {tab === "saved" && (
        <div>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>Saved Properties ({saved.length})</h2>
          {saved.length === 0 ? (
            <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
              <p className="tuula-muted">You haven&apos;t saved any properties yet.</p>
              <Link href="/" className="tuula-btn-primary">Discover Homes</Link>
            </div>
          ) : (
            <div className="tuula-grid tuula-grid-3">
              {saved.map((item) => (
                <div key={item.id} className="tuula-card" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
                  <div className="money-tabular" style={{ fontWeight: 800, color: "var(--brand-primary)" }}>
                    {item.listing_detail ? formatUGX(item.listing_detail.rent_amount) : ""}
                  </div>
                  <div style={{ fontWeight: 700 }}>{item.listing_detail?.headline || item.listing}</div>
                  <div className="tuula-muted" style={{ fontSize: 12.5 }}>
                    {item.listing_detail?.neighbourhood}, {item.listing_detail?.district}
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 8 }}>
                    <Link href={`/listings/${item.listing}`} className="tuula-btn-primary tuula-btn-sm" style={{ flex: 1 }}>View</Link>
                    <button type="button" onClick={() => runAction(() => apiFetch(`/me/saved-listings/${item.listing}/`, { method: "DELETE" }), "Removed from saved.")} className="tuula-btn-secondary tuula-btn-sm" aria-label="Remove">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SEARCHES & RECENTLY VIEWED */}
      {tab === "recent" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Saved Searches ({savedSearches.length})</h2>
            {savedSearches.length === 0 ? (
              <p className="tuula-muted" style={{ fontSize: 13.5 }}>Use &ldquo;Save Search&rdquo; on the marketplace to keep filters handy here.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {savedSearches.map((s) => (
                  <div key={s.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{s.label}</span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Link href={`/?${s.query}`} className="tuula-btn-primary tuula-btn-sm">Run</Link>
                      <button type="button" onClick={() => deleteSavedSearch(s.id)} className="tuula-btn-ghost tuula-btn-sm" aria-label="Delete search"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Recently Viewed ({recentlyViewed.length})</h2>
            {recentlyViewed.length === 0 ? (
              <p className="tuula-muted" style={{ fontSize: 13.5 }}>Homes you open will appear here for quick comparison.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {recentlyViewed.map((rv) => (
                  <Link key={rv.id} href={`/listings/${rv.id}`} style={{ textDecoration: "none", color: "inherit", display: "flex", gap: 10, alignItems: "center", padding: 8, borderRadius: 10, border: "1px solid var(--border-subtle)" }}>
                    {rv.image ? (
                      <img src={mediaUrl(rv.image)} alt={rv.headline} style={{ width: 68, height: 48, borderRadius: 8, objectFit: "cover", flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: 68, height: 48, borderRadius: 8, background: "var(--bg-surface-muted)", flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rv.headline}</div>
                      <div className="tuula-muted money-tabular" style={{ fontSize: 12 }}>{formatUGX(rv.rent_amount)} &bull; {rv.neighbourhood}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ENQUIRIES & VIEWINGS */}
      {tab === "enquiries" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Enquiries &amp; Messages ({enquiries.length})</h2>
            {enquiries.length === 0 ? (
              <p className="tuula-muted">No enquiries yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {enquiries.map((enq) => (
                  <div key={enq.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 14, display: "grid", gap: 8 }}>
                    <strong>{enq.listing_headline}</strong>
                    {enq.messages.map((m) => (
                      <div key={m.id} style={{ fontSize: 12.5, padding: "8px 10px", borderRadius: 8, background: "var(--bg-surface-muted)" }}>
                        <strong>{m.sender_name}:</strong> {m.body}
                      </div>
                    ))}
                    <div style={{ display: "flex", gap: 8 }}>
                      <input className="tuula-input" placeholder="Reply..." value={replyText[enq.id] || ""} onChange={(e) => setReplyText({ ...replyText, [enq.id]: e.target.value })} />
                      <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(async () => { await apiFetch(`/enquiries/${enq.id}/messages/`, { method: "POST", body: JSON.stringify({ body: replyText[enq.id] || "" }) }); setReplyText({ ...replyText, [enq.id]: "" }); }, "Message sent.")}>Send</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Viewing Appointments ({viewings.length})</h2>
            {viewings.length === 0 ? (
              <p className="tuula-muted">No viewing appointments yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {viewings.map((v) => (
                  <div key={v.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{new Date(v.proposed_at).toLocaleString()}</span>
                    <span className="tuula-badge tuula-badge-info">{v.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* APPLICATIONS */}
      {tab === "applications" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Your Applications ({applications.length})</h2>
            {applications.length === 0 ? (
              <p className="tuula-muted">No applications submitted yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {applications.map((a) => (
                  <div key={a.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <strong>Move-in: {a.preferred_move_in}</strong>
                      <span className={`tuula-badge ${a.status === "approved" ? "tuula-badge-success" : a.status === "rejected" ? "tuula-badge-danger" : "tuula-badge-warning"}`}>{a.status}</span>
                    </div>
                    <div className="tuula-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                      {a.occupants_count} occupant(s) &bull; {a.documents?.length || 0} document(s) attached
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {applications.length > 0 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!docAppId || !docFile) return;
                const fd = new FormData();
                fd.append("document_type", docType);
                fd.append("file", docFile);
                runAction(() => apiFetch(`/applications/${docAppId}/documents/`, { method: "POST", body: fd }), "Private document uploaded.");
              }}
              className="tuula-card"
              style={{ padding: 20, display: "grid", gap: 12, alignSelf: "start" }}
            >
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Upload Application Document</h2>
              <p className="tuula-muted" style={{ margin: 0, fontSize: 12.5 }}>
                Stored privately outside public buckets — visible only to you and the authorised landlord/manager.
              </p>
              <select className="tuula-select" value={docAppId} onChange={(e) => setDocAppId(e.target.value)}>
                {applications.map((a) => <option key={a.id} value={a.id}>Application ({a.preferred_move_in})</option>)}
              </select>
              <select className="tuula-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
                <option value="national_id">National ID / Passport</option>
                <option value="proof_of_income">Proof of Income</option>
                <option value="reference_letter">Reference Letter</option>
              </select>
              <input type="file" accept=".pdf,.png,.jpg,.jpeg" required onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
              <button type="submit" className="tuula-btn-primary">Upload Document</button>
            </form>
          )}
        </div>
      )}

      {/* MY HOME & RENT */}
      {tab === "tenancy" && (
        <div style={{ display: "grid", gap: 18 }}>
          {tenancies.length === 0 ? (
            <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
              <p className="tuula-muted">No active tenancies linked to your account yet.</p>
            </div>
          ) : (
            tenancies.map((t) => {
              const bal = balances[t.id];
              const pct = bal && bal.total_charged > 0 ? Math.min(100, Math.round((bal.net_paid / bal.total_charged) * 100)) : 0;
              return (
                <div key={t.id} className="tuula-card" style={{ padding: 22, display: "grid", gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{t.property_title} &mdash; Unit {t.unit_code}</h2>
                      <div className="tuula-muted money-tabular" style={{ fontSize: 13, marginTop: 3 }}>
                        Rent: {formatUGX(t.rent_amount)} &bull; Deposit: {formatUGX(t.deposit_amount)} &bull; Start: {t.start_date}
                      </div>
                    </div>
                    <span className="tuula-badge tuula-badge-success">{t.status}</span>
                  </div>

                  {bal && (
                    <div style={{ padding: 16, borderRadius: 12, background: "var(--bg-surface-muted)", display: "grid", gap: 10 }}>
                      <div className="tuula-grid tuula-grid-3">
                        <div>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)", fontWeight: 600 }}>Charged</div>
                          <div className="money-tabular" style={{ fontSize: 18, fontWeight: 800 }}>{formatUGX(bal.total_charged)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)", fontWeight: 600 }}>Net Paid</div>
                          <div className="money-tabular" style={{ fontSize: 18, fontWeight: 800, color: "var(--status-success-fg)" }}>{formatUGX(bal.net_paid)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)", fontWeight: 600 }}>Balance</div>
                          <div className="money-tabular" style={{ fontSize: 18, fontWeight: 800, color: bal.outstanding_balance > 0 ? "var(--brand-orange)" : "var(--status-success-fg)" }}>
                            {formatUGX(bal.outstanding_balance)}
                          </div>
                        </div>
                      </div>
                      <div style={{ height: 7, borderRadius: 9999, background: "var(--border-subtle)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct}%`, background: "var(--status-success-fg)" }} />
                      </div>
                    </div>
                  )}

                  {t.agreements && t.agreements.length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>Agreements:</span>
                      {t.agreements.map((ag) => (
                        <a key={ag.id} href={`/api/proxy/tenancies/${t.id}/agreements/${ag.id}/download/`} className="tuula-btn-secondary tuula-btn-sm">
                          Download Agreement v{ag.version}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MAINTENANCE */}
      {tab === "maintenance" && (
        <div className="tuula-grid tuula-grid-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!maintForm.tenancy_id) return;
              runAction(
                async () => {
                  await apiFetch(`/tenancies/${maintForm.tenancy_id}/maintenance/`, {
                    method: "POST",
                    body: JSON.stringify({
                      title: maintForm.title,
                      category: maintForm.category,
                      urgency: maintForm.urgency,
                      description: maintForm.description,
                    }),
                  });
                  setMaintForm({ ...maintForm, title: "", description: "" });
                },
                "Maintenance request submitted."
              );
            }}
            className="tuula-card"
            style={{ padding: 20, display: "grid", gap: 12, alignSelf: "start" }}
          >
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <Wrench size={16} /> Submit Maintenance Request
            </h2>
            <select className="tuula-select" required value={maintForm.tenancy_id} onChange={(e) => setMaintForm({ ...maintForm, tenancy_id: e.target.value })}>
              {tenancies.length === 0 && <option value="">No active tenancy</option>}
              {tenancies.map((t) => <option key={t.id} value={t.id}>{t.property_title} ({t.unit_code})</option>)}
            </select>
            <div className="tuula-form-row-2">
              <select className="tuula-select" value={maintForm.category} onChange={(e) => setMaintForm({ ...maintForm, category: e.target.value })}>
                <option value="plumbing">Plumbing</option>
                <option value="electrical">Electrical / Yaka</option>
                <option value="security">Security / Locks</option>
                <option value="structural">Roof / Walls</option>
                <option value="other">Other</option>
              </select>
              <select className="tuula-select" value={maintForm.urgency} onChange={(e) => setMaintForm({ ...maintForm, urgency: e.target.value })}>
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <input className="tuula-input" required placeholder="Issue summary (e.g. Leaking kitchen tap)" value={maintForm.title} onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })} />
            <textarea className="tuula-textarea" placeholder="Describe the issue..." value={maintForm.description} onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })} />
            <button type="submit" disabled={tenancies.length === 0} className="tuula-btn-orange">Submit Request</button>
          </form>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Your Requests ({maintenance.length})</h2>
            {maintenance.length === 0 ? (
              <p className="tuula-muted">No maintenance requests yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {maintenance.map((m) => (
                  <div key={m.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{m.title}</div>
                      <div className="tuula-muted" style={{ fontSize: 12, textTransform: "capitalize" }}>{m.category} &bull; {m.urgency}</div>
                    </div>
                    <span className="tuula-badge tuula-badge-info">{m.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS & ACCOUNT */}
      {tab === "account" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <Bell size={16} /> Notifications ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="tuula-muted">You&apos;re all caught up.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {notifications.map((n) => (
                  <div key={n.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 12, display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{n.title}</div>
                      <div className="tuula-muted" style={{ fontSize: 12.5 }}>{n.body}</div>
                    </div>
                    {!n.read_at && (
                      <button type="button" onClick={() => runAction(() => apiFetch(`/notifications/${n.id}/read/`, { method: "POST" }), "Marked as read.")} className="tuula-btn-secondary tuula-btn-sm">Mark read</button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Account &amp; Active Sessions</h2>
            <p className="tuula-muted" style={{ fontSize: 13, marginTop: 0 }}>
              Signed in as <strong>{me?.profile.display_name}</strong> ({me?.profile.email || me?.profile.phone_number}).
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              {sessions.map((s) => (
                <div key={s.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, padding: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                  <span>Session started {new Date(s.created_at).toLocaleString()}</span>
                  <button type="button" onClick={() => runAction(() => apiFetch(`/auth/sessions/${s.id}/revoke/`, { method: "POST" }), "Session revoked.")} className="tuula-btn-danger tuula-btn-sm">
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
