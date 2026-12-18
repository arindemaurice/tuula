"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  CheckCircle2,
  FileCheck,
  ImagePlus,
  KeyRound,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { apiFetch, formatUGX, mediaUrl, unwrapList } from "@/lib/api";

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

type BusinessTab = "portfolio" | "enquiries" | "applications" | "tenancies" | "maintenance" | "profile";

export default function BusinessWorkspacePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [tab, setTab] = useState<BusinessTab>("portfolio");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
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
        if (lList.length > 0) {
          setPhotoUploadListingId((prev) => prev || lList[0].id);
        }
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

  async function handleCreateProperty(e: React.FormEvent) {
    e.preventDefault();
    const orgId = selectedOrgId || me?.workspaces?.[0]?.organisation_id;
    if (!orgId) {
      setFeedback({ type: "error", text: "No active organisation workspace found for this account." });
      return;
    }
    await runAction(async () => {
      await apiFetch("/properties/", {
        method: "POST",
        body: JSON.stringify({ ...propForm, organisation: orgId }),
      });
      setPropForm({ title: "", property_type: "apartment", district: "Kampala", neighbourhood: "Ntinda", description: "" });
    }, "Property registered successfully.");
  }

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPropertyId) return;
    await runAction(async () => {
      await apiFetch(`/properties/${selectedPropertyId}/units/`, {
        method: "POST",
        body: JSON.stringify({
          unit_code: unitForm.unit_code,
          unit_type: unitForm.unit_type,
          bedrooms: Number(unitForm.bedrooms || 1),
          bathrooms: Number(unitForm.bathrooms || 1),
          default_rent_amount: Number(unitForm.default_rent_amount || 0),
        }),
      });
      setUnitForm({ unit_code: "", unit_type: "apartment", bedrooms: "2", bathrooms: "1", default_rent_amount: "900000" });
    }, "Unit added to property.");
  }

  async function handleCreateListing(e: React.FormEvent) {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch("/listings/", {
        method: "POST",
        body: JSON.stringify({
          unit: listingForm.unit,
          headline: listingForm.headline,
          description: listingForm.description,
          rent_amount: Number(listingForm.rent_amount),
          deposit_amount: Number(listingForm.deposit_amount),
          rent_frequency: listingForm.rent_frequency,
          available_from: listingForm.available_from,
        }),
      });
      setListingForm((p) => ({ ...p, headline: "", description: "" }));
    }, "Draft listing created. Publish it when ready.");
  }

  async function handlePhotoUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!photoUploadListingId || !photoFiles || photoFiles.length === 0) return;
    await runAction(async () => {
      for (let i = 0; i < photoFiles.length; i++) {
        const fd = new FormData();
        fd.append("file", photoFiles[i]);
        if (photoCaption) fd.append("caption", photoCaption);
        await apiFetch(`/listings/${photoUploadListingId}/media/`, {
          method: "POST",
          body: fd,
        });
      }
      setPhotoFiles(null);
      setPhotoCaption("");
    }, "Property photographs uploaded.");
  }

  async function handleListingStatus(listingId: string, action: "publish" | "pause" | "mark-unavailable" | "confirm-availability") {
    if (action === "mark-unavailable" && !window.confirm("Mark this listing as unavailable and remove it from public search?")) {
      return;
    }
    await runAction(async () => {
      await apiFetch(`/listings/${listingId}/${action}/`, { method: "POST" });
    }, `Listing updated (${action}).`);
  }

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: "32px", paddingBottom: "48px" }}>
        <div className="tuula-card" style={{ padding: "32px", marginBottom: "20px" }}>
          <div className="tuula-skeleton" style={{ height: "28px", width: "40%", marginBottom: "12px" }} />
          <div className="tuula-skeleton" style={{ height: "16px", width: "65%" }} />
        </div>
        <div className="tuula-grid tuula-grid-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="tuula-card" style={{ padding: "20px" }}>
              <div className="tuula-skeleton" style={{ height: "48px" }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (authRequired) {
    return (
      <div className="tuula-container" style={{ padding: "64px 16px", maxWidth: "600px" }}>
        <div className="tuula-card" style={{ padding: "32px", textAlign: "center" }}>
          <Building2 size={36} style={{ color: "var(--tuula-accent)", margin: "0 auto 12px" }} />
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800, marginBottom: "8px" }}>Business Owner Workspace</h1>
          <p className="tuula-muted" style={{ marginBottom: "20px" }}>
            Sign in with your landlord, property manager, or authorised agent account to manage properties, listings, enquiries, tenancies, and rent records.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="tuula-btn tuula-btn-primary">Sign in to Business Workspace</Link>
            <Link href="/register" className="tuula-btn tuula-btn-secondary">Register Account</Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = listings.filter((l) => l.status === "published").length;
  const draftOrPausedCount = listings.filter((l) => l.status !== "published").length;

  return (
    <div>
      {/* Business Banner */}
      <section
        style={{
          position: "relative",
          backgroundImage: "linear-gradient(120deg, rgba(15,37,68,0.92), rgba(29,99,237,0.78)), url('/images/house-compound.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          color: "#FFFFFF",
          padding: "32px 0",
        }}
      >
        <div className="tuula-container" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "16px" }}>
          <div>
            <span className="tuula-badge" style={{ background: "rgba(6,182,212,0.22)", color: "#E0F2FE", marginBottom: "8px" }}>
              Business Owner Workspace
            </span>
            <h1 style={{ fontSize: "1.65rem", fontWeight: 800, marginBottom: "4px" }}>
              {me?.profile.display_name} — Portfolio & Operations
            </h1>
            <p style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.9rem" }}>
              Landlord, property manager, and authorised advertiser operations connected to the canonical Tuula ledger.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link href="/tenant" className="tuula-btn tuula-btn-secondary" style={{ background: "rgba(255,255,255,0.12)", color: "#FFF", borderColor: "rgba(255,255,255,0.3)" }}>
              Switch to Tenant View
            </Link>
            <button type="button" onClick={() => loadAll()} className="tuula-btn tuula-btn-secondary" style={{ background: "#FFF", color: "var(--tuula-navy)" }}>
              <RefreshCw size={15} /> Refresh
            </button>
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
              background: feedback.type === "error" ? "rgba(220,38,38,0.08)" : "rgba(15,157,88,0.08)",
              color: feedback.type === "error" ? "var(--tuula-danger)" : "var(--tuula-verified)",
              fontWeight: 600,
              fontSize: "0.9rem",
            }}
          >
            {feedback.text}
          </div>
        )}

        {/* Overview KPI Row */}
        <div className="tuula-grid tuula-grid-4" style={{ marginBottom: "24px" }}>
          <div className="tuula-card" style={{ padding: "18px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem", fontWeight: 600 }}>Properties & Units</div>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: "4px" }}>
              {analytics?.properties_count ?? properties.length} / {analytics?.total_units ?? units.length}
            </div>
            <div className="tuula-muted" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
              Occupancy: {analytics?.occupancy_rate_pct ?? 0}%
            </div>
          </div>
          <div className="tuula-card" style={{ padding: "18px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem", fontWeight: 600 }}>Published / Draft Listings</div>
            <div style={{ fontSize: "1.45rem", fontWeight: 800, marginTop: "4px" }}>
              {publishedCount} / {draftOrPausedCount}
            </div>
            <div className="tuula-muted" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
              Enquiries: {enquiries.length} • Viewings: {viewings.length}
            </div>
          </div>
          <div className="tuula-card" style={{ padding: "18px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem", fontWeight: 600 }}>Rent Received / Expected</div>
            <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "4px", color: "var(--tuula-verified)" }}>
              {formatUGX(analytics?.rent_received_ugx ?? 0)}
            </div>
            <div className="tuula-muted" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
              Expected: {formatUGX(analytics?.rent_expected_ugx ?? 0)}
            </div>
          </div>
          <div className="tuula-card" style={{ padding: "18px" }}>
            <div className="tuula-muted" style={{ fontSize: "0.8rem", fontWeight: 600 }}>Arrears & Expenses</div>
            <div style={{ fontSize: "1.25rem", fontWeight: 800, marginTop: "4px", color: (analytics?.arrears_ugx ?? 0) > 0 ? "var(--tuula-warning)" : "var(--tuula-ink)" }}>
              {formatUGX(analytics?.arrears_ugx ?? 0)}
            </div>
            <div className="tuula-muted" style={{ fontSize: "0.78rem", marginTop: "4px" }}>
              Expenses: {formatUGX(analytics?.expenses_ugx ?? 0)}
            </div>
          </div>
        </div>

        {/* Workspace Tab Bar */}
        <div className="tuula-scroll-row" style={{ marginBottom: "20px", borderBottom: "1px solid var(--tuula-border)", paddingBottom: "10px" }}>
          {[
            { id: "portfolio", label: "Properties & Listings", icon: Building2 },
            { id: "enquiries", label: `Enquiries & Viewings (${enquiries.length})`, icon: MessageSquare },
            { id: "applications", label: `Applications (${applications.length})`, icon: FileCheck },
            { id: "tenancies", label: `Tenancies & Finance (${tenancies.length})`, icon: Wallet },
            { id: "maintenance", label: `Maintenance (${maintenance.length})`, icon: Wrench },
            { id: "profile", label: "Team & Business Profile", icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as BusinessTab)}
                className={active ? "tuula-btn tuula-btn-primary" : "tuula-btn tuula-btn-secondary"}
                style={{ fontSize: "0.85rem", padding: "8px 14px" }}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: PORTFOLIO & LISTINGS */}
        {tab === "portfolio" && (
          <div style={{ display: "grid", gap: "20px" }}>
            <div className="tuula-grid tuula-grid-2">
              {/* Register Property */}
              <form onSubmit={handleCreateProperty} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "10px" }}>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <PlusCircle size={17} /> Register New Property
                </h2>
                {me && me.workspaces.length > 1 && (
                  <select className="tuula-select" value={selectedOrgId} onChange={(e) => setSelectedOrgId(e.target.value)}>
                    {me.workspaces.map((w) => (
                      <option key={w.organisation_id} value={w.organisation_id}>{w.display_name} ({w.org_type})</option>
                    ))}
                  </select>
                )}
                <input className="tuula-input" placeholder="Property title (e.g. Acacia Heights Apartments)" required value={propForm.title} onChange={(e) => setPropForm({ ...propForm, title: e.target.value })} />
                <div className="tuula-form-row-2">
                  <select className="tuula-select" value={propForm.property_type} onChange={(e) => setPropForm({ ...propForm, property_type: e.target.value })}>
                    <option value="apartment">Apartment</option>
                    <option value="muzigo">Muzigo</option>
                    <option value="bedsitter">Bedsitter</option>
                    <option value="single_room">Single room</option>
                    <option value="house">House</option>
                    <option value="hostel">Hostel</option>
                    <option value="commercial">Commercial</option>
                  </select>
                  <input className="tuula-input" placeholder="Neighbourhood (e.g. Ntinda)" value={propForm.neighbourhood} onChange={(e) => setPropForm({ ...propForm, neighbourhood: e.target.value })} />
                </div>
                <textarea className="tuula-textarea" rows={2} placeholder="Property description & utilities" value={propForm.description} onChange={(e) => setPropForm({ ...propForm, description: e.target.value })} />
                <button type="submit" className="tuula-btn tuula-btn-primary">Register Property</button>
              </form>

              {/* Add Unit & Create Listing */}
              <div style={{ display: "grid", gap: "16px" }}>
                <form onSubmit={handleCreateUnit} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "10px" }}>
                  <h2 style={{ fontSize: "1.05rem", fontWeight: 700 }}>Add Unit to Property</h2>
                  <select className="tuula-select" value={selectedPropertyId} onChange={(e) => { setSelectedPropertyId(e.target.value); loadPropertyDetails(e.target.value); }}>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>{p.title} ({p.neighbourhood})</option>
                    ))}
                  </select>
                  <div className="tuula-form-row-3">
                    <input className="tuula-input" placeholder="Unit code (A1)" required value={unitForm.unit_code} onChange={(e) => setUnitForm({ ...unitForm, unit_code: e.target.value })} />
                    <input className="tuula-input" type="number" placeholder="Beds" value={unitForm.bedrooms} onChange={(e) => setUnitForm({ ...unitForm, bedrooms: e.target.value })} />
                    <input className="tuula-input" type="number" placeholder="Default UGX" value={unitForm.default_rent_amount} onChange={(e) => setUnitForm({ ...unitForm, default_rent_amount: e.target.value })} />
                  </div>
                  <button type="submit" className="tuula-btn tuula-btn-secondary" disabled={!selectedPropertyId}>Add Unit</button>
                </form>

                <form onSubmit={handleCreateListing} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "10px" }}>
                  <h2 style={{ fontSize: "1.05rem", fontWeight: 700 }}>Create Rental Listing</h2>
                  <select className="tuula-select" value={listingForm.unit} onChange={(e) => setListingForm({ ...listingForm, unit: e.target.value })} required>
                    <option value="">Select unit...</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>{u.unit_code} ({u.bedrooms} bed • {formatUGX(u.default_rent_amount)})</option>
                    ))}
                  </select>
                  <input className="tuula-input" placeholder="Listing headline" required value={listingForm.headline} onChange={(e) => setListingForm({ ...listingForm, headline: e.target.value })} />
                  <div className="tuula-form-row-3">
                    <input className="tuula-input" type="number" placeholder="Rent UGX" required value={listingForm.rent_amount} onChange={(e) => setListingForm({ ...listingForm, rent_amount: e.target.value })} />
                    <input className="tuula-input" type="number" placeholder="Deposit UGX" required value={listingForm.deposit_amount} onChange={(e) => setListingForm({ ...listingForm, deposit_amount: e.target.value })} />
                    <select className="tuula-select" value={listingForm.rent_frequency} onChange={(e) => setListingForm({ ...listingForm, rent_frequency: e.target.value })}>
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                      <option value="semester">Semester</option>
                    </select>
                  </div>
                  <button type="submit" className="tuula-btn tuula-btn-primary" disabled={!listingForm.unit}>Create Draft Listing</button>
                </form>
              </div>
            </div>

            {/* Multi-photo upload */}
            <form onSubmit={handlePhotoUpload} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "12px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                <ImagePlus size={17} /> Upload Property Photographs
              </h2>
              <div className="tuula-grid tuula-grid-3">
                <select className="tuula-select" value={photoUploadListingId} onChange={(e) => setPhotoUploadListingId(e.target.value)}>
                  <option value="">Choose listing...</option>
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>{l.headline} ({l.status})</option>
                  ))}
                </select>
                <input className="tuula-input" placeholder="Caption (e.g. Living room view)" value={photoCaption} onChange={(e) => setPhotoCaption(e.target.value)} />
                <input className="tuula-input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setPhotoFiles(e.target.files)} />
              </div>
              <button type="submit" className="tuula-btn tuula-btn-primary" style={{ justifySelf: "start" }} disabled={!photoUploadListingId || !photoFiles}>
                Upload Selected Photos
              </button>
            </form>

            {/* Managed Listings Table */}
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.08rem", fontWeight: 700, marginBottom: "14px" }}>Managed Listings ({listings.length})</h2>
              {listings.length === 0 ? (
                <p className="tuula-muted">No listings created yet. Register a property and unit above to publish your first listing.</p>
              ) : (
                <div style={{ display: "grid", gap: "12px" }}>
                  {listings.map((l) => (
                    <div key={l.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "14px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                        {l.media && l.media.length > 0 ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(l.media[0].storage_key)} alt={l.headline} style={{ width: "68px", height: "52px", objectFit: "cover", borderRadius: "8px" }} />
                        ) : (
                          <div style={{ width: "68px", height: "52px", borderRadius: "8px", background: "var(--tuula-surface-soft)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.7rem" }} className="tuula-muted">No photo</div>
                        )}
                        <div>
                          <Link href={`/listings/${l.id}`} style={{ fontWeight: 700 }}>{l.headline}</Link>
                          <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>
                            {l.property_title} • {formatUGX(l.rent_amount)} / {l.rent_frequency} • Status: <strong>{l.status}</strong>
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {l.status !== "published" && (
                          <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => handleListingStatus(l.id, "publish")}>
                            Publish
                          </button>
                        )}
                        {l.status === "published" && (
                          <>
                            <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => handleListingStatus(l.id, "confirm-availability")}>
                              <CheckCircle2 size={14} /> Confirm Available
                            </button>
                            <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => handleListingStatus(l.id, "pause")}>
                              Pause
                            </button>
                          </>
                        )}
                        {l.status !== "unavailable" && (
                          <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => handleListingStatus(l.id, "mark-unavailable")}>
                            Mark Unavailable
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ENQUIRIES & VIEWINGS */}
        {tab === "enquiries" && (
          <div className="tuula-grid tuula-grid-2">
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Enquiry Inbox</h2>
              {enquiries.length === 0 ? (
                <p className="tuula-muted">No enquiries received yet.</p>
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
                        <input
                          className="tuula-input"
                          placeholder="Reply to prospective tenant..."
                          value={replyText[enq.id] || ""}
                          onChange={(e) => setReplyText({ ...replyText, [enq.id]: e.target.value })}
                        />
                        <button
                          type="button"
                          className="tuula-btn tuula-btn-primary"
                          onClick={() => runAction(async () => {
                            await apiFetch(`/enquiries/${enq.id}/messages/`, {
                              method: "POST",
                              body: JSON.stringify({ body: replyText[enq.id] || "" }),
                            });
                            setReplyText({ ...replyText, [enq.id]: "" });
                          }, "Reply sent.")}
                        >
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
                <Calendar size={16} /> Viewing Requests
              </h2>
              {viewings.length === 0 ? (
                <p className="tuula-muted">No viewing requests yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {viewings.map((v) => (
                    <div key={v.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{new Date(v.proposed_at).toLocaleString()}</div>
                        <div className="tuula-muted" style={{ fontSize: "0.8rem" }}>Status: {v.status}</div>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {v.status === "requested" && (
                          <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/viewings/${v.id}/`, { method: "PATCH", body: JSON.stringify({ status: "confirmed" }) }), "Viewing confirmed.")}>
                            Confirm
                          </button>
                        )}
                        {v.status === "confirmed" && (
                          <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/viewings/${v.id}/`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }), "Viewing marked completed.")}>
                            Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: APPLICATIONS */}
        {tab === "applications" && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Rental Applications</h2>
            {applications.length === 0 ? (
              <p className="tuula-muted">No rental applications submitted yet.</p>
            ) : (
              <div style={{ display: "grid", gap: "12px" }}>
                {applications.map((app) => (
                  <div key={app.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "14px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>Move-in: {app.preferred_move_in} • Occupants: {app.occupants_count}</div>
                      <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>Status: <strong>{app.status}</strong> • Documents: {app.documents.length}</div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {app.status === "submitted" && (
                        <>
                          <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/applications/${app.id}/decide/`, { method: "POST", body: JSON.stringify({ decision: "approved" }) }), "Application approved.")}>
                            Approve
                          </button>
                          <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/applications/${app.id}/decide/`, { method: "POST", body: JSON.stringify({ decision: "rejected" }) }), "Application rejected.")}>
                            Reject
                          </button>
                        </>
                      )}
                      {app.status === "approved" && (
                        <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 12px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/applications/${app.id}/accept/`, { method: "POST", body: JSON.stringify({}) }), "Tenancy created from approved application.")}>
                          Create Tenancy
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: TENANCIES & FINANCE */}
        {tab === "tenancies" && (
          <div style={{ display: "grid", gap: "18px" }}>
            {/* Direct Add Tenancy Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(async () => {
                  const payload: Record<string, unknown> = {
                    unit: directTenancyForm.unit,
                    tenant_email: directTenancyForm.tenant_email.trim(),
                    start_date: directTenancyForm.start_date,
                  };
                  if (directTenancyForm.end_date) payload.end_date = directTenancyForm.end_date;
                  if (directTenancyForm.rent_amount) payload.rent_amount = Number(directTenancyForm.rent_amount);
                  if (directTenancyForm.deposit_amount) payload.deposit_amount = Number(directTenancyForm.deposit_amount);
                  await apiFetch("/tenancies/", {
                    method: "POST",
                    body: JSON.stringify(payload),
                  });
                  setDirectTenancyForm((p) => ({ ...p, tenant_email: "", end_date: "" }));
                }, "Tenancy activated and unit marked occupied.");
              }}
              className="tuula-card"
              style={{ padding: "20px", display: "grid", gap: "12px" }}
            >
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                <PlusCircle size={17} /> Add Tenancy Directly
              </h2>
              <p className="tuula-muted" style={{ fontSize: "0.84rem" }}>
                Assign a registered Tuula tenant directly to a vacant unit. Overlapping active or renewed tenancies are automatically rejected.
              </p>
              <div className="tuula-grid tuula-grid-3">
                <select
                  className="tuula-select"
                  required
                  value={directTenancyForm.unit}
                  onChange={(e) => {
                    const selected = allUnits.find((u) => u.id === e.target.value);
                    setDirectTenancyForm((p) => ({
                      ...p,
                      unit: e.target.value,
                      rent_amount: selected ? String(selected.default_rent_amount) : p.rent_amount,
                      deposit_amount: selected ? String(selected.default_rent_amount) : p.deposit_amount,
                    }));
                  }}
                >
                  <option value="">Select unit...</option>
                  {allUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.property_title} — {u.unit_code} ({u.occupancy_status})
                    </option>
                  ))}
                </select>
                <input
                  className="tuula-input"
                  type="email"
                  required
                  placeholder="Tenant registered email"
                  value={directTenancyForm.tenant_email}
                  onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, tenant_email: e.target.value })}
                />
                <input
                  className="tuula-input"
                  type="date"
                  required
                  value={directTenancyForm.start_date}
                  onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, start_date: e.target.value })}
                />
              </div>
              <div className="tuula-grid tuula-grid-3">
                <input
                  className="tuula-input"
                  type="date"
                  placeholder="End date (optional)"
                  value={directTenancyForm.end_date}
                  onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, end_date: e.target.value })}
                />
                <input
                  className="tuula-input"
                  type="number"
                  min={0}
                  placeholder="Monthly Rent (UGX)"
                  value={directTenancyForm.rent_amount}
                  onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, rent_amount: e.target.value })}
                />
                <input
                  className="tuula-input"
                  type="number"
                  min={0}
                  placeholder="Security Deposit (UGX)"
                  value={directTenancyForm.deposit_amount}
                  onChange={(e) => setDirectTenancyForm({ ...directTenancyForm, deposit_amount: e.target.value })}
                />
              </div>
              <button type="submit" className="tuula-btn tuula-btn-primary" style={{ justifySelf: "start" }} disabled={!directTenancyForm.unit || !directTenancyForm.tenant_email}>
                Add & Activate Tenancy
              </button>
            </form>

            {tenancies.length === 0 ? (
              <div className="tuula-card" style={{ padding: "24px" }}>
                <p className="tuula-muted">No active or historical tenancies yet.</p>
              </div>
            ) : (
              tenancies.map((t) => {
                const bal = balances[t.id];
                const pf = paymentForm[t.id] || { amount: String(t.rent_amount), method: "mtn_momo", reference: "" };
                const agFile = agreementFiles[t.id] || null;
                return (
                  <div key={t.id} className="tuula-card" style={{ padding: "20px", display: "grid", gap: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <h3 style={{ fontWeight: 800, fontSize: "1.05rem" }}>{t.property_title} — Unit {t.unit_code}</h3>
                        <div className="tuula-muted" style={{ fontSize: "0.85rem" }}>
                          Rent: {formatUGX(t.rent_amount)} • Deposit: {formatUGX(t.deposit_amount)} • Start: {t.start_date} • Status: <strong>{t.status}</strong>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="tuula-btn tuula-btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                          onClick={() => {
                            const now = new Date();
                            const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
                            const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
                            runAction(
                              () => apiFetch(`/tenancies/${t.id}/charges/`, {
                                method: "POST",
                                body: JSON.stringify({
                                  period_start: periodStart,
                                  period_end: periodEnd,
                                  due_date: now.toISOString().slice(0, 10),
                                  amount: t.rent_amount,
                                }),
                              }),
                              "Rent charge added."
                            );
                          }}
                        >
                          Post Monthly Charge
                        </button>
                      </div>
                    </div>

                    {bal && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "10px", background: "var(--tuula-surface-soft)", padding: "12px", borderRadius: "10px" }}>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Charged</span><div style={{ fontWeight: 700 }}>{formatUGX(bal.total_charged)}</div></div>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Net Paid</span><div style={{ fontWeight: 700, color: "var(--tuula-verified)" }}>{formatUGX(bal.net_paid)}</div></div>
                        <div><span className="tuula-muted" style={{ fontSize: "0.78rem" }}>Outstanding</span><div style={{ fontWeight: 700, color: bal.outstanding_balance > 0 ? "var(--tuula-warning)" : "var(--tuula-ink)" }}>{formatUGX(bal.outstanding_balance)}</div></div>
                      </div>
                    )}

                    {/* Agreement Upload & Downloads */}
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      <input
                        className="tuula-input"
                        style={{ flex: "1 1 200px", minWidth: 0 }}
                        type="file"
                        accept=".pdf,image/png,image/jpeg"
                        onChange={(e) => setAgreementFiles({ ...agreementFiles, [t.id]: e.target.files?.[0] || null })}
                      />
                      <button
                        type="button"
                        className="tuula-btn tuula-btn-secondary"
                        disabled={!agFile}
                        style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                        onClick={() => runAction(async () => {
                          if (!agFile) return;
                          const fd = new FormData();
                          fd.append("file", agFile);
                          await apiFetch(`/tenancies/${t.id}/agreements/`, { method: "POST", body: fd });
                          setAgreementFiles({ ...agreementFiles, [t.id]: null });
                        }, "Agreement document uploaded.")}
                      >
                        Upload Agreement
                      </button>
                      {t.agreements.map((ag) => (
                        <a
                          key={ag.id}
                          href={`/api/proxy/tenancies/${t.id}/agreements/${ag.id}/download/`}
                          className="tuula-btn tuula-btn-secondary"
                          style={{ padding: "6px 10px", fontSize: "0.78rem" }}
                        >
                          Download v{ag.version}
                        </a>
                      ))}
                    </div>

                    {/* Record Manual Payment */}
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      <input className="tuula-input" style={{ flex: "1 1 130px", minWidth: 0 }} type="number" value={pf.amount} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, amount: e.target.value } })} placeholder="Amount UGX" />
                      <select className="tuula-select" style={{ flex: "1 1 160px", minWidth: 0 }} value={pf.method} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, method: e.target.value } })}>
                        <option value="mtn_momo">MTN Mobile Money</option>
                        <option value="airtel_money">Airtel Money</option>
                        <option value="bank">Bank Transfer</option>
                        <option value="cash">Cash</option>
                      </select>
                      <input className="tuula-input" style={{ flex: "1 1 180px", minWidth: 0 }} value={pf.reference} onChange={(e) => setPaymentForm({ ...paymentForm, [t.id]: { ...pf, reference: e.target.value } })} placeholder="Payment reference (MTN/Airtel/Bank)" />
                      <button
                        type="button"
                        className="tuula-btn tuula-btn-primary"
                        onClick={() => runAction(async () => {
                          await apiFetch(`/tenancies/${t.id}/payments/manual/`, {
                            method: "POST",
                            headers: { "Idempotency-Key": `pay-${t.id}-${Date.now()}` },
                            body: JSON.stringify({ amount: Number(pf.amount), method: pf.method, reference: pf.reference || `REF-${Date.now()}` }),
                          });
                        }, "Payment recorded on ledger.")}
                      >
                        Record Payment
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            {/* Record Property Expense */}
            {selectedPropertyId && (
              <div className="tuula-card" style={{ padding: "20px", display: "grid", gap: "10px" }}>
                <h3 style={{ fontWeight: 700 }}>Record Property Expense</h3>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <input className="tuula-input" style={{ flex: "1 1 140px", minWidth: 0 }} placeholder="Category" value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })} />
                  <input className="tuula-input" style={{ flex: "1 1 130px", minWidth: 0 }} type="number" placeholder="Amount UGX" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} />
                  <input className="tuula-input" style={{ flex: "1 1 150px", minWidth: 0 }} type="date" value={expenseForm.incurred_on} onChange={(e) => setExpenseForm({ ...expenseForm, incurred_on: e.target.value })} />
                  <input className="tuula-input" style={{ flex: "1 1 150px", minWidth: 0 }} placeholder="Payee" value={expenseForm.payee} onChange={(e) => setExpenseForm({ ...expenseForm, payee: e.target.value })} />
                  <input className="tuula-input" style={{ flex: "2 1 180px", minWidth: 0 }} placeholder="Notes" value={expenseForm.notes} onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })} />
                  <button
                    type="button"
                    className="tuula-btn tuula-btn-secondary"
                    onClick={() => runAction(async () => {
                      await apiFetch(`/properties/${selectedPropertyId}/expenses/`, {
                        method: "POST",
                        body: JSON.stringify({
                          category: expenseForm.category,
                          amount: Number(expenseForm.amount || 0),
                          incurred_on: expenseForm.incurred_on,
                          payee: expenseForm.payee,
                          notes: expenseForm.notes,
                        }),
                      });
                      setExpenseForm((p) => ({ ...p, amount: "", payee: "", notes: "" }));
                    }, "Property expense recorded.")}
                  >
                    Save Expense
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: MAINTENANCE */}
        {tab === "maintenance" && (
          <div className="tuula-card" style={{ padding: "20px" }}>
            <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "12px" }}>Property Maintenance Queue</h2>
            {maintenance.length === 0 ? (
              <p className="tuula-muted">No maintenance requests reported.</p>
            ) : (
              <div style={{ display: "grid", gap: "10px" }}>
                {maintenance.map((m) => (
                  <div key={m.id} style={{ border: "1px solid var(--tuula-border)", borderRadius: "10px", padding: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{m.title}</div>
                      <div className="tuula-muted" style={{ fontSize: "0.82rem" }}>{m.category} • Urgency: {m.urgency} • Status: <strong>{m.status}</strong></div>
                    </div>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {m.status !== "in_progress" && m.status !== "completed" && (
                        <button type="button" className="tuula-btn tuula-btn-secondary" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/maintenance/${m.id}/`, { method: "PATCH", body: JSON.stringify({ status: "in_progress" }) }), "Marked in progress.")}>
                          Start Work
                        </button>
                      )}
                      {m.status !== "completed" && (
                        <button type="button" className="tuula-btn tuula-btn-primary" style={{ padding: "6px 10px", fontSize: "0.8rem" }} onClick={() => runAction(() => apiFetch(`/maintenance/${m.id}/`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }), "Marked completed.")}>
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 6: TEAM & BUSINESS PROFILE */}
        {tab === "profile" && (
          <div className="tuula-grid tuula-grid-2">
            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={17} /> Account & Organisations
              </h2>
              <p style={{ fontSize: "0.9rem", marginBottom: "6px" }}><strong>Display Name:</strong> {me?.profile.display_name}</p>
              <p style={{ fontSize: "0.9rem", marginBottom: "12px", overflowWrap: "anywhere" }}><strong>User ID:</strong> <code>{me?.user_id}</code></p>
              <h3 style={{ fontSize: "0.9rem", fontWeight: 700, marginBottom: "6px" }}>Active Workspaces</h3>
              <ul style={{ paddingLeft: "18px", fontSize: "0.86rem" }}>
                {(me?.workspaces || []).map((w) => (
                  <li key={w.organisation_id}>{w.display_name} ({w.org_type}) — Roles: {w.roles.join(", ")}</li>
                ))}
              </ul>
              <div style={{ marginTop: "14px" }}>
                <Link href={`/advertisers/${me?.user_id}`} className="tuula-btn tuula-btn-secondary">View Public Advertiser Profile</Link>
              </div>
            </div>

            <div className="tuula-card" style={{ padding: "20px" }}>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "10px", display: "flex", alignItems: "center", gap: "8px" }}>
                <KeyRound size={17} /> Property Authority Grants (Agents / Caretakers)
              </h2>
              {selectedPropertyId ? (
                <>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
                    <input className="tuula-input" style={{ flex: "1 1 200px", minWidth: 0 }} type="email" placeholder="Agent/Caretaker email" value={grantForm.email} onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })} />
                    <select className="tuula-select" style={{ flex: "1 1 160px", minWidth: 0 }} value={grantForm.scope} onChange={(e) => setGrantForm({ ...grantForm, scope: e.target.value })}>
                      <option value="advertise">Advertise (listing.manage)</option>
                      <option value="manage">Property Management</option>
                    </select>
                    <button
                      type="button"
                      className="tuula-btn tuula-btn-primary"
                      onClick={() => runAction(async () => {
                        const perms = grantForm.scope === "manage" ? ["listing.manage", "viewing.manage", "maintenance.manage"] : ["listing.manage"];
                        await apiFetch(`/properties/${selectedPropertyId}/grants/`, {
                          method: "POST",
                          body: JSON.stringify({ email: grantForm.email.trim(), scope: grantForm.scope, permissions: perms }),
                        });
                        setGrantForm({ email: "", scope: "advertise" });
                      }, "Authority grant issued.")}
                    >
                      Grant Authority
                    </button>
                  </div>
                  {grants.length === 0 ? (
                    <p className="tuula-muted" style={{ fontSize: "0.85rem" }}>No active property grants on selected property.</p>
                  ) : (
                    <div style={{ display: "grid", gap: "8px" }}>
                      {grants.map((g) => (
                        <div key={g.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid var(--tuula-border)", borderRadius: "8px", padding: "8px 12px", fontSize: "0.85rem" }}>
                          <span>{g.scope} ({g.permissions?.join(", ") || "listing.manage"}) • {g.revoked_at ? "revoked" : "active"}</span>
                          {!g.revoked_at && (
                            <button type="button" className="tuula-btn tuula-btn-danger" style={{ padding: "4px 10px", fontSize: "0.78rem" }} onClick={() => runAction(() => apiFetch(`/properties/${selectedPropertyId}/grants/${g.id}/revoke/`, { method: "POST" }), "Authority grant revoked.")}>
                              Revoke
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="tuula-muted">Select or register a property first to manage agent authority grants.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
