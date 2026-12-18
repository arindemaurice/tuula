"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  FileCheck,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Tag,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { apiFetch, formatUGX, mediaUrl, unwrapList } from "@/lib/api";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import { MiniAreaChart } from "@/components/MiniAreaChart";
import { ModalDrawer } from "@/components/ModalDrawer";

interface MeResponse {
  user_id: string;
  profile: { display_name: string; email: string | null; phone_number: string | null };
  workspaces: Array<{ organisation_id: string; display_name: string; org_type: string; roles: string[] }>;
  platform_roles: string[];
}

interface AnalyticsResponse {
  properties_count: number;
  total_units: number;
  occupied_units: number;
  vacant_units: number;
  occupancy_rate_pct: number;
  rent_expected_ugx: number;
  rent_received_ugx: number;
  arrears_ugx: number;
  expenses_ugx: number;
}

interface PropertyItem {
  id: string;
  title: string;
  property_type: string;
  district: string;
  neighbourhood: string;
  description?: string;
}

interface UnitItem {
  id: string;
  unit_code: string;
  unit_type: string;
  bedrooms: number;
  bathrooms: number;
  default_rent_amount: number;
  occupancy_status: string;
}

interface BusinessListingItem {
  id: string;
  unit: string;
  property_title: string;
  headline: string;
  rent_amount: number;
  deposit_amount: number;
  rent_frequency: string;
  status: string;
  available_from: string;
  media?: Array<{ id: string; storage_key: string; caption: string }>;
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

interface GrantItem {
  id: string;
  user_id: string;
  organisation_id: string | null;
  scope: string;
  permissions: string[];
  valid_from: string;
  valid_to: string | null;
  revoked_at: string | null;
}

type BusinessTab =
  | "dashboard"
  | "properties"
  | "listings"
  | "enquiries"
  | "applications"
  | "tenancies"
  | "maintenance"
  | "team";

type ModalKind = null | "property" | "unit" | "listing" | "photos" | "tenancy" | "expense" | "grant";

function statusBadgeClass(status: string): string {
  const s = (status || "").toLowerCase();
  if (["published", "active", "approved", "completed", "confirmed", "paid", "renewed"].includes(s)) return "tuula-badge tuula-badge-success";
  if (["pending", "submitted", "under_review", "draft", "requested", "in_progress", "paused", "normal"].includes(s)) return "tuula-badge tuula-badge-warning";
  if (["rejected", "cancelled", "suspended", "removed", "urgent", "terminated", "overdue"].includes(s)) return "tuula-badge tuula-badge-danger";
  return "tuula-badge tuula-badge-neutral";
}

export default function BusinessWorkspacePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [tab, setTab] = useState<BusinessTab>("dashboard");
  const [modal, setModal] = useState<ModalKind>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [allUnits, setAllUnits] = useState<Array<UnitItem & { property_title: string }>>([]);
  const [listings, setListings] = useState<BusinessListingItem[]>([]);
  const [grants, setGrants] = useState<GrantItem[]>([]);

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [viewings, setViewings] = useState<ViewingItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [tenancies, setTenancies] = useState<TenancyItem[]>([]);
  const [balances, setBalances] = useState<Record<string, BalanceData>>({});
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);

  // Forms
  const [propForm, setPropForm] = useState({
    title: "",
    property_type: "apartment",
    district: "Kampala",
    neighbourhood: "Ntinda",
    description: "",
  });
  const [unitForm, setUnitForm] = useState({
    unit_code: "",
    unit_type: "apartment",
    bedrooms: "2",
    bathrooms: "1",
    default_rent_amount: "900000",
  });
  const [listingForm, setListingForm] = useState({
    unit: "",
    headline: "",
    description: "",
    rent_amount: "900000",
    deposit_amount: "900000",
    rent_frequency: "monthly",
    available_from: new Date().toISOString().slice(0, 10),
  });
  const [photoUploadListingId, setPhotoUploadListingId] = useState("");
  const [photoFiles, setPhotoFiles] = useState<FileList | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");

  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [paymentForm, setPaymentForm] = useState<Record<string, { amount: string; method: string; reference: string }>>({});
  const [agreementFiles, setAgreementFiles] = useState<Record<string, File | null>>({});
  const [directTenancyForm, setDirectTenancyForm] = useState({
    unit: "",
    tenant_email: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: "",
    rent_amount: "",
    deposit_amount: "",
  });
  const [expenseForm, setExpenseForm] = useState({
    category: "maintenance",
    amount: "",
    incurred_on: new Date().toISOString().slice(0, 10),
    payee: "",
    notes: "",
  });
  const [grantForm, setGrantForm] = useState({ email: "", scope: "advertise" });
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgType, setNewOrgType] = useState("landlord");

  const loadPropertyDetails = useCallback(async (propId: string) => {
    if (!propId) return;
    try {
      const [uRes, gRes] = await Promise.allSettled([
        apiFetch<UnitItem[] | { results?: UnitItem[] }>(`/properties/${propId}/units/`),
        apiFetch<GrantItem[] | { results?: GrantItem[] }>(`/properties/${propId}/grants/`),
      ]);
      if (uRes.status === "fulfilled") {
        const list = unwrapList(uRes.value);
        setUnits(list);
        if (list.length > 0) {
          setListingForm((prev) => ({ ...prev, unit: prev.unit || list[0].id }));
        }
      }
      if (gRes.status === "fulfilled") {
        setGrants(unwrapList(gRes.value));
      }
    } catch {
      // ignore
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meData = await apiFetch<MeResponse>("/me/");
      setMe(meData);
      setAuthRequired(false);
      if (meData.workspaces?.length > 0) {
        setSelectedOrgId((prev) => prev || meData.workspaces[0].organisation_id);
      }

      const [anRes, propRes, listRes, enqRes, vwRes, appRes, tenRes, mntRes] = await Promise.allSettled([
        apiFetch<AnalyticsResponse>("/analytics/landlord/"),
        apiFetch<PropertyItem[] | { results?: PropertyItem[] }>("/properties/"),
        apiFetch<BusinessListingItem[] | { results?: BusinessListingItem[] }>("/listings/?mine=1"),
        apiFetch<EnquiryItem[] | { results?: EnquiryItem[] }>("/enquiries/"),
        apiFetch<ViewingItem[] | { results?: ViewingItem[] }>("/viewings/"),
        apiFetch<ApplicationItem[] | { results?: ApplicationItem[] }>("/applications/"),
        apiFetch<TenancyItem[] | { results?: TenancyItem[] }>("/tenancies/"),
        apiFetch<MaintenanceItem[] | { results?: MaintenanceItem[] }>("/maintenance/"),
      ]);

      if (anRes.status === "fulfilled") setAnalytics(anRes.value);
      if (propRes.status === "fulfilled") {
        const pList = unwrapList(propRes.value);
        setProperties(pList);
        if (pList.length > 0) {
          const targetId = selectedPropertyId || pList[0].id;
          setSelectedPropertyId(targetId);
          loadPropertyDetails(targetId);
          const unitResults = await Promise.allSettled(
            pList.map(async (p) => {
              const ur = await apiFetch<UnitItem[] | { results?: UnitItem[] }>(`/properties/${p.id}/units/`);
              return unwrapList(ur).map((u) => ({ ...u, property_title: p.title }));
            })
          );
          const combined = unitResults.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
          setAllUnits(combined);
          if (combined.length > 0) {
            const firstVacant = combined.find((u) => u.occupancy_status === "vacant") || combined[0];
            setDirectTenancyForm((prev) => ({
              ...prev,
              unit: prev.unit || firstVacant.id,
              rent_amount: prev.rent_amount || String(firstVacant.default_rent_amount),
              deposit_amount: prev.deposit_amount || String(firstVacant.default_rent_amount),
            }));
          }
        }
      }
      if (listRes.status === "fulfilled") {
        const lList = unwrapList(listRes.value);
        setListings(lList);
        if (lList.length > 0) setPhotoUploadListingId((prev) => prev || lList[0].id);
      }
      if (enqRes.status === "fulfilled") setEnquiries(unwrapList(enqRes.value));
      if (vwRes.status === "fulfilled") setViewings(unwrapList(vwRes.value));
      if (appRes.status === "fulfilled") setApplications(unwrapList(appRes.value));
      if (tenRes.status === "fulfilled") {
        const tList = unwrapList(tenRes.value);
        setTenancies(tList);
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
    } catch {
      setAuthRequired(true);
    } finally {
      setLoading(false);
    }
  }, [loadPropertyDetails, selectedPropertyId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function runAction(fn: () => Promise<void>, successMessage: string, closeModal = false) {
    setFeedback(null);
    try {
      await fn();
      setFeedback({ type: "success", text: successMessage });
      if (closeModal) setModal(null);
      await loadAll();
    } catch (err) {
      setFeedback({ type: "error", text: err instanceof Error ? err.message : "Operation failed." });
    }
  }

  if (loading && !me) {
    return (
      <div className="tuula-container" style={{ padding: "32px 16px" }}>
        <div className="skeleton" style={{ height: 120, marginBottom: 18 }} />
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
          <Building2 size={40} style={{ color: "var(--brand-primary)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 8px" }}>Business Owner Workspace</h1>
          <p className="tuula-muted" style={{ fontSize: 14, lineHeight: 1.6, margin: "0 0 22px" }}>
            Sign in as a landlord, property manager, real estate company, or authorised agent to manage properties, units, listings, tenancies, and UGX rent ledgers.
          </p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn-primary">Sign in to Business Workspace</Link>
            <Link href="/register" className="tuula-btn-orange">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = listings.filter((l) => l.status === "published").length;
  const draftCount = listings.filter((l) => l.status === "draft").length;
  const activeOrg = me?.workspaces?.find((w) => w.organisation_id === selectedOrgId);

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "properties", label: "Properties & Units", icon: Building2, badge: properties.length },
    { id: "listings", label: "Listings & Photos", icon: Tag, badge: listings.length },
    { id: "enquiries", label: "Enquiries & Viewings", icon: MessageSquare, badge: enquiries.length + viewings.length },
    { id: "applications", label: "Applications", icon: FileCheck, badge: applications.length },
    { id: "tenancies", label: "Tenancies & Finance", icon: Wallet, badge: tenancies.length },
    { id: "maintenance", label: "Maintenance", icon: Wrench, badge: maintenance.length },
    { id: "team", label: "Team & Profile", icon: Users },
  ];

  const chartData = [
    { label: "Expected", value: analytics?.rent_expected_ugx || 0, hint: formatUGX(analytics?.rent_expected_ugx || 0) },
    { label: "Collected", value: analytics?.rent_received_ugx || 0, hint: formatUGX(analytics?.rent_received_ugx || 0), color: "var(--status-success-fg)" },
    { label: "Arrears", value: analytics?.arrears_ugx || 0, hint: formatUGX(analytics?.arrears_ugx || 0), color: "var(--brand-orange)" },
    { label: "Expenses", value: analytics?.expenses_ugx || 0, hint: formatUGX(analytics?.expenses_ugx || 0), color: "var(--status-danger-fg)" },
  ];

  return (
    <WorkspaceShell
      variant="business"
      workspaceLabel="Business Workspace"
      workspaceSubtitle={activeOrg?.display_name || me?.profile.display_name}
      navItems={navItems}
      activeId={tab}
      onSelect={(id) => setTab(id as BusinessTab)}
      sidebarFooter={
        <div style={{ display: "grid", gap: 8 }}>
          {(me?.workspaces?.length || 0) > 1 && (
            <select
              aria-label="Switch business organisation"
              className="tuula-select"
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              style={{ minHeight: 34, fontSize: 12, background: "rgba(255,255,255,0.1)", color: "#FFFFFF", borderColor: "rgba(255,255,255,0.22)" }}
            >
              {me?.workspaces?.map((w) => (
                <option key={w.organisation_id} value={w.organisation_id} style={{ color: "#102A56" }}>
                  {w.display_name}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={() => setModal("property")} className="tuula-btn-orange tuula-btn-sm" style={{ width: "100%" }}>
            <PlusCircle size={14} /> Add Property
          </button>
          <Link href="/verification-and-terms" style={{ textAlign: "center", color: "#FFAA5E", textDecoration: "none", fontSize: 12, fontWeight: 600, padding: "4px 0" }}>
            Verification &amp; Strict Terms
          </Link>
          <Link href="/tenant" style={{ textAlign: "center", color: "rgba(244,247,252,0.8)", textDecoration: "none", fontSize: 12.5, padding: "4px 0" }}>
            Switch to Tenant View &rarr;
          </Link>
          {(me?.platform_roles || []).some((r) => r === "platform_admin" || r === "moderator") && (
            <Link href="/admin" style={{ textAlign: "center", color: "#F87171", textDecoration: "none", fontSize: 12, fontWeight: 700, padding: "2px 0" }}>
              Central Admin &rarr;
            </Link>
          )}
        </div>
      }
    >
      {/* Workspace Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "clamp(22px, 2.8vw, 28px)", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Welcome back, {me?.profile.display_name?.split(" ")[0]}
          </h1>
          <p className="tuula-muted" style={{ margin: "4px 0 0", fontSize: 13.5 }}>
            {activeOrg?.display_name || "Portfolio operations"} &bull; Connected to the append-only UGX ledger
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={() => setModal("tenancy")} className="tuula-btn-orange tuula-btn-sm">
            <PlusCircle size={14} /> Add Tenancy
          </button>
          <button type="button" onClick={loadAll} className="tuula-btn-secondary tuula-btn-sm">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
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

      {/* Guided Onboarding if user has no business organisation yet */}
      {(me?.workspaces?.length || 0) === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newOrgName.trim()) return;
            runAction(
              async () => {
                await apiFetch("/organisations/", {
                  method: "POST",
                  body: JSON.stringify({ display_name: newOrgName.trim(), org_type: newOrgType }),
                });
                setNewOrgName("");
              },
              "Business profile created. Review Verification & Terms before publishing."
            );
          }}
          className="tuula-card"
          style={{ padding: 20, marginBottom: 20, borderLeft: "4px solid var(--brand-orange)", display: "grid", gap: 12 }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Create Your Landlord / Business Profile</h2>
            <p className="tuula-muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
              You&apos;re switching into the Business Workspace. Create an organisation first to register properties and listings. All listings must follow Tuula&apos;s{" "}
              <Link href="/verification-and-terms" style={{ color: "var(--brand-primary)", fontWeight: 700 }}>Verification Rules &amp; Terms</Link>.
            </p>
          </div>
          <div className="tuula-form-row-3">
            <input className="tuula-input" required placeholder="Organisation or landlord name" value={newOrgName} onChange={(e) => setNewOrgName(e.target.value)} />
            <select className="tuula-select" value={newOrgType} onChange={(e) => setNewOrgType(e.target.value)}>
              <option value="landlord">Individual Landlord</option>
              <option value="management_company">Property Management Co.</option>
              <option value="agency">Real Estate Agency</option>
            </select>
            <button type="submit" className="tuula-btn-orange">Create Business Profile</button>
          </div>
        </form>
      )}

      {/* KPI Strip */}
      <div className="tuula-grid tuula-grid-4" style={{ marginBottom: 22 }}>
        <div className="tuula-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Properties / Units</div>
          <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>
            {analytics?.properties_count ?? properties.length} <span style={{ fontSize: 16, color: "var(--text-secondary)" }}>/ {analytics?.total_units ?? 0}</span>
          </div>
          <div style={{ fontSize: 12, color: "var(--status-success-fg)", fontWeight: 600, marginTop: 4 }}>
            Occupancy: {analytics?.occupancy_rate_pct ?? 0}%
          </div>
        </div>
        <div className="tuula-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Published / Draft Listings</div>
          <div className="money-tabular" style={{ fontSize: 26, fontWeight: 800, marginTop: 6 }}>
            {publishedCount} <span style={{ fontSize: 16, color: "var(--text-secondary)" }}>/ {draftCount}</span>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
            {enquiries.length} enquiries &bull; {viewings.length} viewings
          </div>
        </div>
        <div className="tuula-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Rent Received</div>
          <div className="money-tabular" style={{ fontSize: 22, fontWeight: 800, color: "var(--status-success-fg)", marginTop: 6 }}>
            {formatUGX(analytics?.rent_received_ugx || 0)}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
            Expected: {formatUGX(analytics?.rent_expected_ugx || 0)}
          </div>
        </div>
        <div className="tuula-card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Arrears</div>
          <div className="money-tabular" style={{ fontSize: 22, fontWeight: 800, color: "var(--brand-orange)", marginTop: 6 }}>
            {formatUGX(analytics?.arrears_ugx || 0)}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
            Expenses: {formatUGX(analytics?.expenses_ugx || 0)}
          </div>
        </div>
      </div>

      {/* TAB: DASHBOARD OVERVIEW */}
      {tab === "dashboard" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.6fr) minmax(260px, 1fr)", gap: 20 }} className="tuula-biz-overview-grid">
            <style>{`@media (max-width: 900px) { .tuula-biz-overview-grid { grid-template-columns: 1fr !important; } }`}</style>
            <MiniAreaChart
              title="Financial Snapshot (UGX)"
              subtitle="Live totals aggregated from rent charges, ledger payments, arrears, and expenses"
              data={chartData}
              formatValue={formatUGX}
              accentColor="var(--brand-primary)"
            />

            <div className="tuula-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700 }}>Quick Actions</h3>
              <button type="button" onClick={() => setModal("property")} className="tuula-btn-primary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <PlusCircle size={15} /> Register New Property
              </button>
              <button type="button" onClick={() => setModal("unit")} className="tuula-btn-secondary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <Building2 size={15} /> Add Rentable Unit
              </button>
              <button type="button" onClick={() => setModal("listing")} className="tuula-btn-secondary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <Tag size={15} /> Create Rental Listing
              </button>
              <button type="button" onClick={() => setModal("photos")} className="tuula-btn-secondary tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <ImagePlus size={15} /> Upload Listing Photos
              </button>
              <button type="button" onClick={() => setModal("tenancy")} className="tuula-btn-orange tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                <Wallet size={15} /> Add &amp; Activate Tenancy
              </button>
            </div>
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Your Properties ({properties.length})</h3>
              <button type="button" onClick={() => setTab("properties")} className="tuula-btn-ghost tuula-btn-sm">
                Manage All &rarr;
              </button>
            </div>
            <div className="tuula-grid tuula-grid-3">
              {properties.map((p) => (
                <div key={p.id} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-subtle)", background: "var(--bg-surface-muted)" }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{p.title}</div>
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                    {p.neighbourhood}, {p.district} &bull; {p.property_type.replace("_", " ")}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: PROPERTIES & UNITS */}
      {tab === "properties" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setModal("property")} className="tuula-btn-primary tuula-btn-sm">
              <PlusCircle size={14} /> Register Property
            </button>
            <button type="button" onClick={() => setModal("unit")} className="tuula-btn-secondary tuula-btn-sm">
              <PlusCircle size={14} /> Add Unit
            </button>
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Properties Portfolio</h2>
            <div className="tuula-table-wrap">
              <table className="tuula-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Type</th>
                    <th>Location</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.title}</strong></td>
                      <td style={{ textTransform: "capitalize" }}>{p.property_type.replace("_", " ")}</td>
                      <td>{p.neighbourhood}, {p.district}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPropertyId(p.id);
                            loadPropertyDetails(p.id);
                          }}
                          className={selectedPropertyId === p.id ? "tuula-btn-primary tuula-btn-sm" : "tuula-btn-secondary tuula-btn-sm"}
                        >
                          {selectedPropertyId === p.id ? "Selected" : "View Units"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>
              Units ({units.length})
            </h2>
            <div className="tuula-table-wrap">
              <table className="tuula-table">
                <thead>
                  <tr>
                    <th>Unit Code</th>
                    <th>Type</th>
                    <th>Beds / Baths</th>
                    <th>Default Rent</th>
                    <th>Occupancy</th>
                  </tr>
                </thead>
                <tbody>
                  {units.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.unit_code}</strong></td>
                      <td style={{ textTransform: "capitalize" }}>{u.unit_type.replace("_", " ")}</td>
                      <td>{u.bedrooms} bed / {u.bathrooms} bath</td>
                      <td className="money-tabular">{formatUGX(u.default_rent_amount)}</td>
                      <td><span className={statusBadgeClass(u.occupancy_status === "vacant" ? "approved" : "active")}>{u.occupancy_status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: LISTINGS & PHOTOS */}
      {tab === "listings" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setModal("listing")} className="tuula-btn-primary tuula-btn-sm">
              <PlusCircle size={14} /> Create Rental Listing
            </button>
            <button type="button" onClick={() => setModal("photos")} className="tuula-btn-orange tuula-btn-sm">
              <ImagePlus size={14} /> Upload Photos
            </button>
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Managed Listings ({listings.length})</h2>
            <div style={{ display: "grid", gap: 12 }}>
              {listings.map((l) => (
                <div
                  key={l.id}
                  style={{
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    padding: 14,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 14,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    {l.media?.[0] ? (
                      <img
                        src={mediaUrl(l.media[0].storage_key)}
                        alt={l.headline}
                        style={{ width: 88, height: 60, borderRadius: 8, objectFit: "cover", flexShrink: 0 }}
                      />
                    ) : (
                      <div style={{ width: 88, height: 60, borderRadius: 8, background: "var(--bg-surface-muted)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Building2 size={20} style={{ color: "var(--text-secondary)" }} />
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <Link href={`/listings/${l.id}`} style={{ fontWeight: 700, fontSize: 14.5, textDecoration: "none", color: "var(--text-primary)" }}>
                        {l.headline}
                      </Link>
                      <div className="tuula-muted money-tabular" style={{ fontSize: 12.5, marginTop: 3 }}>
                        {l.property_title} &bull; {formatUGX(l.rent_amount)}/{l.rent_frequency} &bull; {l.media?.length || 0} photo(s)
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <span className={statusBadgeClass(l.status)}>{l.status}</span>
                    {l.status !== "published" && (
                      <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/listings/${l.id}/publish/`, { method: "POST" }), "Listing published.")}>
                        Publish
                      </button>
                    )}
                    {l.status === "published" && (
                      <>
                        <button type="button" className="tuula-btn-secondary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/listings/${l.id}/confirm-availability/`, { method: "POST" }), "Availability confirmed.")}>
                          Confirm Available
                        </button>
                        <button type="button" className="tuula-btn-secondary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/listings/${l.id}/pause/`, { method: "POST" }), "Listing paused.")}>
                          Pause
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="tuula-btn-secondary tuula-btn-sm"
                      onClick={() => {
                        setPhotoUploadListingId(l.id);
                        setModal("photos");
                      }}
                    >
                      <ImagePlus size={13} /> Photos
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: ENQUIRIES & VIEWINGS */}
      {tab === "enquiries" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Enquiry Inbox ({enquiries.length})</h2>
            {enquiries.length === 0 ? (
              <p className="tuula-muted" style={{ fontSize: 13.5 }}>No enquiries received yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {enquiries.map((enq) => (
                  <div key={enq.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 14, display: "grid", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong style={{ fontSize: 14 }}>{enq.listing_headline}</strong>
                      <span className={statusBadgeClass(enq.status)}>{enq.status}</span>
                    </div>
                    <div style={{ display: "grid", gap: 6 }}>
                      {enq.messages.map((m) => (
                        <div key={m.id} style={{ fontSize: 12.5, padding: "8px 10px", borderRadius: 8, background: "var(--bg-surface-muted)" }}>
                          <strong>{m.sender_name}:</strong> {m.body}
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        className="tuula-input"
                        placeholder="Write a reply..."
                        value={replyText[enq.id] || ""}
                        onChange={(e) => setReplyText({ ...replyText, [enq.id]: e.target.value })}
                      />
                      <button
                        type="button"
                        className="tuula-btn-primary tuula-btn-sm"
                        onClick={() =>
                          runAction(async () => {
                            await apiFetch(`/enquiries/${enq.id}/messages/`, {
                              method: "POST",
                              body: JSON.stringify({ body: replyText[enq.id] || "" }),
                            });
                            setReplyText({ ...replyText, [enq.id]: "" });
                          }, "Reply sent.")
                        }
                      >
                        Send
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <Calendar size={17} /> Viewing Appointments ({viewings.length})
            </h2>
            {viewings.length === 0 ? (
              <p className="tuula-muted" style={{ fontSize: 13.5 }}>No viewing requests yet.</p>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {viewings.map((v) => (
                  <div key={v.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{new Date(v.proposed_at).toLocaleString()}</div>
                      <span className={statusBadgeClass(v.status)} style={{ marginTop: 4 }}>{v.status}</span>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/viewings/${v.id}/`, { method: "PATCH", body: JSON.stringify({ status: "confirmed" }) }), "Viewing confirmed.")}>Confirm</button>
                      <button type="button" className="tuula-btn-secondary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/viewings/${v.id}/`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }), "Viewing completed.")}>Complete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: APPLICATIONS */}
      {tab === "applications" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Rental Applications ({applications.length})</h2>
          {applications.length === 0 ? (
            <p className="tuula-muted">No rental applications received yet.</p>
          ) : (
            <div style={{ display: "grid", gap: 12 }}>
              {applications.map((app) => (
                <div key={app.id} style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <strong>Move-in: {app.preferred_move_in}</strong>
                      <span className={statusBadgeClass(app.status)}>{app.status}</span>
                    </div>
                    <div className="tuula-muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                      {app.occupants_count} occupant(s) &bull; {app.documents?.length || 0} private doc(s)
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {app.status === "submitted" && (
                      <>
                        <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/applications/${app.id}/decide/`, { method: "POST", body: JSON.stringify({ status: "approved", decision_reason: "Approved via Business Workspace" }) }), "Application approved.")}>Approve</button>
                        <button type="button" className="tuula-btn-danger tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/applications/${app.id}/decide/`, { method: "POST", body: JSON.stringify({ status: "rejected", decision_reason: "Declined" }) }), "Application declined.")}>Decline</button>
                      </>
                    )}
                    {app.status === "approved" && (
                      <button type="button" className="tuula-btn-orange tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/applications/${app.id}/accept/`, { method: "POST", body: JSON.stringify({ due_day: 5 }) }), "Tenancy created and unit marked occupied!")}>
                        Create Tenancy (1-Click)
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: TENANCIES & FINANCE */}
      {tab === "tenancies" && (
        <div style={{ display: "grid", gap: 20 }}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setModal("tenancy")} className="tuula-btn-orange tuula-btn-sm">
              <PlusCircle size={14} /> Add Tenancy Directly
            </button>
            <button type="button" onClick={() => setModal("expense")} className="tuula-btn-secondary tuula-btn-sm">
              <PlusCircle size={14} /> Record Property Expense
            </button>
          </div>

          {tenancies.length === 0 ? (
            <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
              <p className="tuula-muted">No active tenancies yet. Activate one from an approved application or click Add Tenancy Directly.</p>
            </div>
          ) : (
            tenancies.map((t) => {
              const bal = balances[t.id];
              const pf = paymentForm[t.id] || { amount: String(t.rent_amount), method: "mtn_momo", reference: "" };
              const paidPct = bal && bal.total_charged > 0 ? Math.min(100, Math.round((bal.net_paid / bal.total_charged) * 100)) : 0;
              return (
                <div key={t.id} className="tuula-card" style={{ padding: 20, display: "grid", gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                          {t.property_title} &mdash; Unit {t.unit_code}
                        </h3>
                        <span className={statusBadgeClass(t.status)}>{t.status}</span>
                      </div>
                      <div className="tuula-muted money-tabular" style={{ fontSize: 12.5, marginTop: 4 }}>
                        Rent: {formatUGX(t.rent_amount)} &bull; Deposit: {formatUGX(t.deposit_amount)} &bull; Start: {t.start_date}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="tuula-btn-secondary tuula-btn-sm"
                      onClick={() => {
                        const start = new Date().toISOString().slice(0, 7) + "-01";
                        const endDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10);
                        runAction(
                          () => apiFetch(`/tenancies/${t.id}/charges/`, { method: "POST", body: JSON.stringify({ period_start: start, period_end: endDate, due_date: start, amount: t.rent_amount }) }),
                          "Monthly rent charge posted."
                        );
                      }}
                    >
                      Post Monthly Charge
                    </button>
                  </div>

                  {bal && (
                    <div style={{ padding: 14, borderRadius: 12, background: "var(--bg-surface-muted)", display: "grid", gap: 10 }}>
                      <div className="tuula-grid tuula-grid-3">
                        <div>
                          <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Total Charged</div>
                          <div className="money-tabular" style={{ fontSize: 17, fontWeight: 800 }}>{formatUGX(bal.total_charged)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Net Paid</div>
                          <div className="money-tabular" style={{ fontSize: 17, fontWeight: 800, color: "var(--status-success-fg)" }}>{formatUGX(bal.net_paid)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Outstanding Balance</div>
                          <div className="money-tabular" style={{ fontSize: 17, fontWeight: 800, color: bal.outstanding_balance > 0 ? "var(--brand-orange)" : "var(--status-success-fg)" }}>
                            {formatUGX(bal.outstanding_balance)}
                          </div>
                        </div>
                      </div>
                      <div style={{ height: 7, borderRadius: 9999, background: "var(--border-subtle)", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${paidPct}%`, background: "var(--status-success-fg)", borderRadius: 9999 }} />
                      </div>
                    </div>
                  )}

                  {/* Manual Payment Recording */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))", gap: 8, alignItems: "end" }}>
                    <div>
                      <label className="tuula-label">Amount (UGX)</label>
                      <input type="number" className="tuula-input" value={pf.amount} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, amount: e.target.value } })} />
                    </div>
                    <div>
                      <label className="tuula-label">Payment Method</label>
                      <select className="tuula-select" value={pf.method} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, method: e.target.value } })}>
                        <option value="mtn_momo">MTN Mobile Money</option>
                        <option value="airtel_money">Airtel Money</option>
                        <option value="bank">Bank Transfer</option>
                        <option value="cash">Cash</option>
                      </select>
                    </div>
                    <div>
                      <label className="tuula-label">Reference</label>
                      <input className="tuula-input" placeholder="MTN/Airtel/Bank Ref" value={pf.reference} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, reference: e.target.value } })} />
                    </div>
                    <button
                      type="button"
                      className="tuula-btn-primary"
                      onClick={() =>
                        runAction(
                          () =>
                            apiFetch(`/tenancies/${t.id}/payments/manual/`, {
                              method: "POST",
                              headers: { "Idempotency-Key": `ui-${t.id}-${Date.now()}` },
                              body: JSON.stringify({ amount: Number(pf.amount), method: pf.method, reference: pf.reference }),
                            }),
                          "Manual payment recorded to append-only ledger."
                        )
                      }
                    >
                      Record Payment
                    </button>
                  </div>

                  {/* Agreement Upload */}
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--border-subtle)" }}>
                    <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setAgreementFiles({ ...agreementFiles, [t.id]: e.target.files?.[0] || null })} style={{ flex: "1 1 200px", fontSize: 13 }} />
                    <button
                      type="button"
                      className="tuula-btn-secondary tuula-btn-sm"
                      onClick={() => {
                        const file = agreementFiles[t.id];
                        if (!file) return;
                        const fd = new FormData();
                        fd.append("file", file);
                        runAction(() => apiFetch(`/tenancies/${t.id}/agreements/`, { method: "POST", body: fd }), "Tenancy agreement uploaded securely.");
                      }}
                    >
                      Upload Agreement
                    </button>
                    {t.agreements?.map((ag) => (
                      <a key={ag.id} href={`/api/proxy/tenancies/${t.id}/agreements/${ag.id}/download/`} className="tuula-badge tuula-badge-info" style={{ textDecoration: "none" }}>
                        Download v{ag.version}
                      </a>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB: MAINTENANCE */}
      {tab === "maintenance" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Maintenance Requests ({maintenance.length})</h2>
          {maintenance.length === 0 ? (
            <p className="tuula-muted">No maintenance requests submitted yet.</p>
          ) : (
            <div className="tuula-table-wrap">
              <table className="tuula-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenance.map((m) => (
                    <tr key={m.id}>
                      <td><strong>{m.title}</strong></td>
                      <td style={{ textTransform: "capitalize" }}>{m.category}</td>
                      <td><span className={statusBadgeClass(m.urgency)}>{m.urgency}</span></td>
                      <td><span className={statusBadgeClass(m.status)}>{m.status}</span></td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button type="button" className="tuula-btn-secondary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/maintenance/${m.id}/`, { method: "PATCH", body: JSON.stringify({ status: "in_progress" }) }), "Marked in progress.")}>In Progress</button>
                          <button type="button" className="tuula-btn-primary tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/maintenance/${m.id}/`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }), "Marked completed.")}>Complete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: TEAM & BUSINESS PROFILE */}
      {tab === "team" && (
        <div className="tuula-grid tuula-grid-2">
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={17} /> Business Organisations
            </h2>
            {(me?.workspaces || []).map((ws) => (
              <div key={ws.organisation_id} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-subtle)", marginBottom: 10 }}>
                <div style={{ fontWeight: 700 }}>{ws.display_name}</div>
                <div className="tuula-muted" style={{ fontSize: 12.5, marginTop: 2 }}>
                  Type: {ws.org_type.replace("_", " ")} &bull; Roles: {ws.roles.join(", ")}
                </div>
              </div>
            ))}
          </div>

          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                <KeyRound size={17} /> Agent Authority Grants
              </h2>
              <button type="button" onClick={() => setModal("grant")} className="tuula-btn-primary tuula-btn-sm">
                <PlusCircle size={13} /> Grant Access
              </button>
            </div>
            {grants.length === 0 ? (
              <p className="tuula-muted" style={{ fontSize: 13 }}>No delegated property grants issued for the selected property.</p>
            ) : (
              <div style={{ display: "grid", gap: 8 }}>
                {grants.map((g) => (
                  <div key={g.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{g.scope}</div>
                      <div className="tuula-muted" style={{ fontSize: 11.5 }}>{g.revoked_at ? "Revoked" : `Active: ${g.permissions.join(", ")}`}</div>
                    </div>
                    {!g.revoked_at && (
                      <button type="button" className="tuula-btn-danger tuula-btn-sm" onClick={() => runAction(() => apiFetch(`/properties/${selectedPropertyId}/grants/${g.id}/revoke/`, { method: "POST" }), "Grant revoked.")}>
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALS FOR CLEAN WORKSPACE UX */}
      <ModalDrawer open={modal === "property"} onClose={() => setModal(null)} title="Register New Property" subtitle="Add a physical building or compound under your business organisation.">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch("/properties/", { method: "POST", body: JSON.stringify({ ...propForm, organisation: selectedOrgId }) }), "Property registered.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Property Title</label><input className="tuula-input" required placeholder="e.g. Acacia Heights Apartments" value={propForm.title} onChange={(e) => setPropForm({ ...propForm, title: e.target.value })} /></div>
          <div className="tuula-form-row-2">
            <div><label className="tuula-label">Type</label><select className="tuula-select" value={propForm.property_type} onChange={(e) => setPropForm({ ...propForm, property_type: e.target.value })}><option value="apartment">Apartment</option><option value="house">House</option><option value="muzigo">Muzigo</option><option value="bedsitter">Bedsitter</option><option value="hostel">Hostel</option><option value="commercial">Commercial</option></select></div>
            <div><label className="tuula-label">Neighbourhood</label><input className="tuula-input" required value={propForm.neighbourhood} onChange={(e) => setPropForm({ ...propForm, neighbourhood: e.target.value })} /></div>
          </div>
          <div><label className="tuula-label">Description &amp; Utilities</label><textarea className="tuula-textarea" value={propForm.description} onChange={(e) => setPropForm({ ...propForm, description: e.target.value })} /></div>
          <button type="submit" className="tuula-btn-primary">Register Property</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "unit"} onClose={() => setModal(null)} title="Add Rentable Unit" subtitle="Create an individual room, bedsitter, apartment, or shop inside a property.">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch(`/properties/${selectedPropertyId}/units/`, { method: "POST", body: JSON.stringify({ ...unitForm, bedrooms: Number(unitForm.bedrooms), bathrooms: Number(unitForm.bathrooms), default_rent_amount: Number(unitForm.default_rent_amount), default_deposit_amount: Number(unitForm.default_rent_amount) }) }), "Unit added.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Property</label><select className="tuula-select" value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)}>{properties.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.neighbourhood})</option>)}</select></div>
          <div className="tuula-form-row-3">
            <div><label className="tuula-label">Unit Code</label><input className="tuula-input" required placeholder="A-101" value={unitForm.unit_code} onChange={(e) => setUnitForm({ ...unitForm, unit_code: e.target.value })} /></div>
            <div><label className="tuula-label">Bedrooms</label><input type="number" className="tuula-input" value={unitForm.bedrooms} onChange={(e) => setUnitForm({ ...unitForm, bedrooms: e.target.value })} /></div>
            <div><label className="tuula-label">Rent (UGX)</label><input type="number" className="tuula-input" value={unitForm.default_rent_amount} onChange={(e) => setUnitForm({ ...unitForm, default_rent_amount: e.target.value })} /></div>
          </div>
          <button type="submit" className="tuula-btn-primary">Save Unit</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "listing"} onClose={() => setModal(null)} title="Create Rental Listing" subtitle="Advertise a specific rentable unit on the Tuula marketplace.">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch("/listings/", { method: "POST", body: JSON.stringify({ ...listingForm, rent_amount: Number(listingForm.rent_amount), deposit_amount: Number(listingForm.deposit_amount) }) }), "Draft listing created.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Select Unit</label><select className="tuula-select" required value={listingForm.unit} onChange={(e) => setListingForm({ ...listingForm, unit: e.target.value })}>{allUnits.map((u) => <option key={u.id} value={u.id}>{u.property_title} — {u.unit_code} ({formatUGX(u.default_rent_amount)})</option>)}</select></div>
          <div><label className="tuula-label">Listing Headline</label><input className="tuula-input" required placeholder="e.g. Spacious 2BR Apartment in Ntinda" value={listingForm.headline} onChange={(e) => setListingForm({ ...listingForm, headline: e.target.value })} /></div>
          <div className="tuula-form-row-2">
            <div><label className="tuula-label">Monthly Rent (UGX)</label><input type="number" className="tuula-input" required value={listingForm.rent_amount} onChange={(e) => setListingForm({ ...listingForm, rent_amount: e.target.value })} /></div>
            <div><label className="tuula-label">Deposit (UGX)</label><input type="number" className="tuula-input" required value={listingForm.deposit_amount} onChange={(e) => setListingForm({ ...listingForm, deposit_amount: e.target.value })} /></div>
          </div>
          <div><label className="tuula-label">Description</label><textarea className="tuula-textarea" value={listingForm.description} onChange={(e) => setListingForm({ ...listingForm, description: e.target.value })} /></div>
          <button type="submit" className="tuula-btn-primary">Create Draft Listing</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "photos"} onClose={() => setModal(null)} title="Upload Listing Photos" subtitle="Images are validated and stripped of GPS/EXIF metadata automatically.">
        <form onSubmit={(e) => { e.preventDefault(); if (!photoUploadListingId || !photoFiles?.length) return; runAction(async () => { for (const f of Array.from(photoFiles)) { const fd = new FormData(); fd.append("file", f); fd.append("caption", photoCaption); await apiFetch(`/listings/${photoUploadListingId}/media/`, { method: "POST", body: fd }); } setPhotoFiles(null); setPhotoCaption(""); }, "Listing photos uploaded.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Listing</label><select className="tuula-select" value={photoUploadListingId} onChange={(e) => setPhotoUploadListingId(e.target.value)}>{listings.map((l) => <option key={l.id} value={l.id}>{l.headline}</option>)}</select></div>
          <div><label className="tuula-label">Caption (optional)</label><input className="tuula-input" placeholder="Living room & balcony view" value={photoCaption} onChange={(e) => setPhotoCaption(e.target.value)} /></div>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple required onChange={(e) => setPhotoFiles(e.target.files)} />
          <button type="submit" className="tuula-btn-orange">Upload Photos</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "tenancy"} onClose={() => setModal(null)} title="Add & Activate Tenancy" subtitle="Overlapping active or renewed tenancies on the same unit are automatically blocked.">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch("/tenancies/", { method: "POST", body: JSON.stringify({ ...directTenancyForm, rent_amount: Number(directTenancyForm.rent_amount), deposit_amount: Number(directTenancyForm.deposit_amount), due_day: 5 }) }), "Tenancy activated.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Unit</label><select className="tuula-select" required value={directTenancyForm.unit} onChange={(e) => { const u = allUnits.find((x) => x.id === e.target.value); setDirectTenancyForm({ ...directTenancyForm, unit: e.target.value, rent_amount: u ? String(u.default_rent_amount) : directTenancyForm.rent_amount, deposit_amount: u ? String(u.default_rent_amount) : directTenancyForm.deposit_amount }); }}>{allUnits.map((u) => <option key={u.id} value={u.id}>{u.property_title} — {u.unit_code} ({u.occupancy_status})</option>)}</select></div>
          <div><label className="tuula-label">Registered Tenant Email</label><input type="email" className="tuula-input" required placeholder="tenant@example.com" value={directTenancyForm.tenant_email} onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, tenant_email: e.target.value })} /></div>
          <div className="tuula-form-row-2">
            <div><label className="tuula-label">Start Date</label><input type="date" className="tuula-input" required value={directTenancyForm.start_date} onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, start_date: e.target.value })} /></div>
            <div><label className="tuula-label">End Date</label><input type="date" className="tuula-input" value={directTenancyForm.end_date} onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, end_date: e.target.value })} /></div>
          </div>
          <div className="tuula-form-row-2">
            <div><label className="tuula-label">Rent (UGX)</label><input type="number" className="tuula-input" required value={directTenancyForm.rent_amount} onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, rent_amount: e.target.value })} /></div>
            <div><label className="tuula-label">Deposit (UGX)</label><input type="number" className="tuula-input" required value={directTenancyForm.deposit_amount} onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, deposit_amount: e.target.value })} /></div>
          </div>
          <button type="submit" className="tuula-btn-orange">Add &amp; Activate Tenancy</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "expense"} onClose={() => setModal(null)} title="Record Property Expense">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch(`/properties/${selectedPropertyId}/expenses/`, { method: "POST", body: JSON.stringify({ ...expenseForm, amount: Number(expenseForm.amount) }) }), "Expense recorded.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Property</label><select className="tuula-select" value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)}>{properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
          <div className="tuula-form-row-2">
            <div><label className="tuula-label">Category</label><input className="tuula-input" value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })} /></div>
            <div><label className="tuula-label">Amount (UGX)</label><input type="number" required className="tuula-input" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} /></div>
          </div>
          <div><label className="tuula-label">Payee</label><input className="tuula-input" value={expenseForm.payee} onChange={(e) => setExpenseForm({ ...expenseForm, payee: e.target.value })} /></div>
          <div><label className="tuula-label">Notes</label><textarea className="tuula-textarea" value={expenseForm.notes} onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })} /></div>
          <button type="submit" className="tuula-btn-primary">Save Expense</button>
        </form>
      </ModalDrawer>

      <ModalDrawer open={modal === "grant"} onClose={() => setModal(null)} title="Grant Agent Authority" subtitle="Allow a verified agent to advertise or manage a specific property.">
        <form onSubmit={(e) => { e.preventDefault(); runAction(() => apiFetch(`/properties/${selectedPropertyId}/grants/`, { method: "POST", body: JSON.stringify({ email: grantForm.email, scope: grantForm.scope, permissions: ["listing.manage"] }) }), "Authority grant issued.", true); }} style={{ display: "grid", gap: 12 }}>
          <div><label className="tuula-label">Property</label><select className="tuula-select" value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)}>{properties.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
          <div><label className="tuula-label">Agent Email</label><input type="email" required className="tuula-input" placeholder="agent@example.com" value={grantForm.email} onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })} /></div>
          <button type="submit" className="tuula-btn-primary">Issue Grant</button>
        </form>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
