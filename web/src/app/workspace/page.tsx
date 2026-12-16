"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  Calendar,
  FileCheck,
  Home,
  KeyRound,
  MessageSquare,
  PlusCircle,
  Wallet,
  Wrench,
} from "lucide-react";
import { apiFetch, formatUGX } from "@/lib/api";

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
}

interface UnitItem {
  id: string;
  unit_code: string;
  unit_type: string;
  default_rent_amount: number;
  occupancy_status: string;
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
  created_at: string;
}

interface SessionItem {
  id: number;
  created_at: string;
  expires_at: string;
}

type TabKey =
  | "overview"
  | "properties"
  | "enquiries"
  | "viewings"
  | "applications"
  | "tenancies"
  | "maintenance"
  | "notifications"
  | "account";

export default function WorkspacePage() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [mode, setMode] = useState<"landlord" | "tenant">("landlord");
  const [me, setMe] = useState<MeResponse | null>(null);
  const [selectedOrgIdx, setSelectedOrgIdx] = useState(0);

  const [stats, setStats] = useState<AnalyticsResponse | null>(null);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropId, setSelectedPropId] = useState("");
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [viewings, setViewings] = useState<ViewingItem[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [tenancies, setTenancies] = useState<TenancyItem[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [balances, setBalances] = useState<Record<string, { outstanding_balance: number; net_paid: number }>>({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Forms
  const [title, setTitle] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("apartment");
  const [unitCode, setUnitCode] = useState("");
  const [unitRent, setUnitRent] = useState("800000");

  const [listingUnitId, setListingUnitId] = useState("");
  const [listingAdvertiserType, setListingAdvertiserType] = useState("landlord");
  const [listingHeadline, setListingHeadline] = useState("");
  const [listingDesc, setListingDesc] = useState("");
  const [listingPhotos, setListingPhotos] = useState<FileList | null>(null);

  const [grantEmail, setGrantEmail] = useState("");
  const [replyBodies, setReplyBodies] = useState<Record<string, string>>({});

  const [payTenancyId, setPayTenancyId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("mtn_momo");
  const [payRef, setPayRef] = useState("");

  const [maintTenancyId, setMaintTenancyId] = useState("");
  const [maintTitle, setMaintTitle] = useState("");
  const [maintDesc, setMaintDesc] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meData, statsData, propsData, enqData, viewData, appData, tenData, maintData, notifData, sessData] =
        await Promise.all([
          apiFetch<MeResponse>("/me/"),
          apiFetch<AnalyticsResponse>("/analytics/landlord/"),
          apiFetch<{ results: PropertyItem[] }>("/properties/"),
          apiFetch<{ results: EnquiryItem[] }>("/enquiries/"),
          apiFetch<ViewingItem[]>("/viewings/"),
          apiFetch<ApplicationItem[]>("/applications/"),
          apiFetch<{ results: TenancyItem[] }>("/tenancies/"),
          apiFetch<MaintenanceItem[]>("/maintenance/"),
          apiFetch<NotificationItem[]>("/notifications/"),
          apiFetch<SessionItem[]>("/auth/sessions/"),
        ]);
      setMe(meData);
      setStats(statsData);
      const props = propsData.results || [];
      setProperties(props);
      if (props.length > 0 && !selectedPropId) setSelectedPropId(props[0].id);
      setEnquiries(enqData.results || []);
      setViewings(viewData || []);
      setApplications(appData || []);
      const tenList = tenData.results || [];
      setTenancies(tenList);
      if (tenList.length > 0) {
        if (!payTenancyId) setPayTenancyId(tenList[0].id);
        if (!maintTenancyId) setMaintTenancyId(tenList[0].id);
      }
      setMaintenance(maintData || []);
      setNotifications(notifData || []);
      setSessions(sessData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please log in to view your workspace.");
    } finally {
      setLoading(false);
    }
  }, [selectedPropId, payTenancyId, maintTenancyId]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search).get("tab") as TabKey | null;
      if (sp) setTab(sp);
    }
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!selectedPropId) return;
    apiFetch<{ results: UnitItem[] }>(`/properties/${selectedPropId}/units/`)
      .then((d) => {
        const list = d.results || [];
        setUnits(list);
        if (list.length > 0) setListingUnitId(list[0].id);
      })
      .catch(() => setUnits([]));
  }, [selectedPropId]);

  const runAction = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Action failed.");
    }
  };

  const handleCreateProperty = (e: React.FormEvent) => {
    e.preventDefault();
    const orgId = me?.workspaces[selectedOrgIdx]?.organisation_id;
    if (!orgId) return;
    runAction(async () => {
      await apiFetch("/properties/", {
        method: "POST",
        body: JSON.stringify({ organisation: orgId, title, neighbourhood, district: "Kampala", property_type: propertyType }),
      });
      setTitle("");
      setNeighbourhood("");
      setToast("Property registered.");
      await loadWorkspace();
    });
  };

  const handleCreateUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropId) return;
    runAction(async () => {
      await apiFetch(`/properties/${selectedPropId}/units/`, {
        method: "POST",
        body: JSON.stringify({ unit_code: unitCode, unit_type: propertyType, default_rent_amount: Number(unitRent) }),
      });
      setUnitCode("");
      setToast("Unit added.");
      const d = await apiFetch<{ results: UnitItem[] }>(`/properties/${selectedPropId}/units/`);
      setUnits(d.results || []);
    });
  };

  const handlePublishListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!listingUnitId) return;
    runAction(async () => {
      const created = await apiFetch<{ id: string }>("/listings/", {
        method: "POST",
        body: JSON.stringify({
          unit: listingUnitId,
          advertiser_type: listingAdvertiserType,
          headline: listingHeadline,
          description: listingDesc,
          rent_amount: Number(unitRent) || 800000,
          available_from: new Date().toISOString().slice(0, 10),
        }),
      });
      if (listingPhotos && listingPhotos.length > 0) {
        for (const file of Array.from(listingPhotos)) {
          const fd = new FormData();
          fd.append("file", file);
          await apiFetch(`/listings/${created.id}/media/`, { method: "POST", body: fd });
        }
      }
      await apiFetch(`/listings/${created.id}/publish/`, { method: "POST" });
      setListingHeadline("");
      setListingDesc("");
      setListingPhotos(null);
      setToast("Listing published to Kampala discovery.");
    });
  };

  const handleGrantAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropId || !grantEmail) return;
    runAction(async () => {
      await apiFetch(`/properties/${selectedPropId}/grants/`, {
        method: "POST",
        body: JSON.stringify({ email: grantEmail, scope: "advertise" }),
      });
      setGrantEmail("");
      setToast("Advertising authority grant issued.");
    });
  };

  const handleViewingStatus = (viewingId: string, newStatus: string) =>
    runAction(async () => {
      await apiFetch(`/viewings/${viewingId}/`, { method: "PATCH", body: JSON.stringify({ status: newStatus }) });
      setToast(`Viewing ${newStatus}.`);
      await loadWorkspace();
    });

  const handleApplicationDecision = (appId: string, decision: string) =>
    runAction(async () => {
      await apiFetch(`/applications/${appId}/decide/`, { method: "POST", body: JSON.stringify({ decision }) });
      setToast(`Application ${decision}.`);
      await loadWorkspace();
    });

  const handleActivateTenancy = (appId: string) =>
    runAction(async () => {
      await apiFetch(`/applications/${appId}/accept/`, { method: "POST", body: JSON.stringify({}) });
      setToast("Tenancy activated and unit marked occupied.");
      await loadWorkspace();
    });

  const handleLoadBalance = (tenancyId: string) =>
    runAction(async () => {
      const b = await apiFetch<{ outstanding_balance: number; net_paid: number }>(`/tenancies/${tenancyId}/balance/`);
      setBalances((prev) => ({ ...prev, [tenancyId]: b }));
    });

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTenancyId || !payAmount) return;
    runAction(async () => {
      const idem = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiFetch<{ receipt_number: string }>(`/tenancies/${payTenancyId}/payments/manual/`, {
        method: "POST",
        headers: { "Idempotency-Key": idem },
        body: JSON.stringify({ amount: Number(payAmount), method: payMethod, reference: payRef }),
      });
      setPayAmount("");
      setPayRef("");
      setToast(`Payment recorded. Ordinary Tuula receipt: ${res.receipt_number}`);
      await loadWorkspace();
    });
  };

  const handleTerminateTenancy = (tenancyId: string) =>
    runAction(async () => {
      await apiFetch(`/tenancies/${tenancyId}/terminate/`, {
        method: "POST",
        body: JSON.stringify({ deducted_amount: 0, refunded_amount: 0, reason: "Move-out completed" }),
      });
      setToast("Tenancy closed and unit marked vacant.");
      await loadWorkspace();
    });

  const handleSubmitMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintTenancyId) return;
    runAction(async () => {
      await apiFetch(`/tenancies/${maintTenancyId}/maintenance/`, {
        method: "POST",
        body: JSON.stringify({ category: "general", title: maintTitle, description: maintDesc, urgency: "medium" }),
      });
      setMaintTitle("");
      setMaintDesc("");
      setToast("Maintenance request submitted.");
      await loadWorkspace();
    });
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 140, marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 260 }} />
      </div>
    );
  }

  if (error || !me) {
    return (
      <div className="tuula-container" style={{ maxWidth: 520, paddingTop: 48 }}>
        <div className="tuula-card" style={{ padding: 28, textAlign: "center" }}>
          <h1 style={{ margin: "0 0 8px", fontSize: 22 }}>Sign in to access your portal</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, marginBottom: 18 }}>
            {error || "Authentication required."}
          </p>
          <Link href="/login" className="tuula-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  const tabs: Array<[TabKey, string]> = [
    ["overview", "Overview"],
    ["properties", "Properties & Listings"],
    ["enquiries", `Enquiries (${enquiries.length})`],
    ["viewings", `Viewings (${viewings.length})`],
    ["applications", `Applications (${applications.length})`],
    ["tenancies", `Tenancies & Rent (${tenancies.length})`],
    ["maintenance", `Maintenance (${maintenance.length})`],
    ["notifications", `Notifications (${notifications.length})`],
    ["account", "Account & Security"],
  ];

  return (
    <div className="tuula-container" style={{ paddingTop: 24 }}>
      {/* Workspace Header & Role/Org Switcher */}
      <div className="tuula-card" style={{ padding: 20, marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24 }}>Welcome, {me.profile.display_name}</h1>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
              Workspace:{" "}
              <select
                aria-label="Select organisation workspace"
                value={selectedOrgIdx}
                onChange={(e) => setSelectedOrgIdx(Number(e.target.value))}
                style={{ padding: "2px 8px", borderRadius: 6, border: "1px solid var(--border-strong)" }}
              >
                {me.workspaces.map((w, idx) => (
                  <option key={w.organisation_id} value={idx}>
                    {w.display_name} ({w.roles.join(", ")})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setMode("landlord")}
              className={`tuula-pill ${mode === "landlord" ? "tuula-pill-active" : ""}`}
            >
              Landlord / Manager / Agent
            </button>
            <button
              type="button"
              onClick={() => setMode("tenant")}
              className={`tuula-pill ${mode === "tenant" ? "tuula-pill-active" : ""}`}
            >
              Tenant View
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={tab === key ? "tuula-btn-primary" : "tuula-btn-secondary"}
              style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div style={{ padding: 12, borderRadius: 10, background: "var(--status-info-bg)", color: "var(--status-info-fg)", marginBottom: 16 }}>
          {toast}
        </div>
      )}

      {tab === "overview" && stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 16 }}>
          <div className="tuula-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>PROPERTIES / UNITS</div>
            <div style={{ fontSize: 26, fontWeight: 700, marginTop: 6 }}>
              {stats.properties_count} / {stats.total_units}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{stats.occupancy_rate_pct}% occupied</div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>RENT RECEIVED</div>
            <div className="money-tabular" style={{ fontSize: 22, fontWeight: 700, color: "var(--brand-primary)", marginTop: 6 }}>
              {formatUGX(stats.rent_received_ugx)}
            </div>
            <div className="money-tabular" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
              Expected: {formatUGX(stats.rent_expected_ugx)}
            </div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>OUTSTANDING ARREARS</div>
            <div className="money-tabular" style={{ fontSize: 22, fontWeight: 700, color: "var(--status-danger-fg)", marginTop: 6 }}>
              {formatUGX(stats.arrears_ugx)}
            </div>
          </div>
          <div className="tuula-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>EXPENSES</div>
            <div className="money-tabular" style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>
              {formatUGX(stats.expenses_ugx)}
            </div>
          </div>
        </div>
      )}

      {tab === "properties" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 20 }}>
          <section className="tuula-card" style={{ padding: 22 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Building2 size={18} /> Properties, Units &amp; Authority Grants
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              {properties.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPropId(p.id)}
                  className={selectedPropId === p.id ? "tuula-btn-primary" : "tuula-btn-secondary"}
                  style={{ justifyContent: "space-between" }}
                >
                  <span>{p.title}</span>
                  <span style={{ fontSize: 12 }}>{p.neighbourhood}</span>
                </button>
              ))}
            </div>
            {selectedPropId && (
              <>
                <h3 style={{ fontSize: 15, margin: "12px 0 8px" }}>Units ({units.length})</h3>
                <ul style={{ paddingLeft: 18, margin: "0 0 14px", fontSize: 13 }}>
                  {units.map((u) => (
                    <li key={u.id}>
                      {u.unit_code} &mdash; {formatUGX(u.default_rent_amount)} ({u.occupancy_status})
                    </li>
                  ))}
                </ul>
                <form onSubmit={handleCreateUnit} style={{ display: "flex", gap: 8, marginBottom: 18 }}>
                  <input required className="tuula-input" placeholder="Unit code (A1)" value={unitCode} onChange={(e) => setUnitCode(e.target.value)} />
                  <input required type="number" className="tuula-input" placeholder="Rent UGX" value={unitRent} onChange={(e) => setUnitRent(e.target.value)} />
                  <button type="submit" className="tuula-btn-primary">Add</button>
                </form>

                <h3 style={{ fontSize: 15, margin: "12px 0 8px" }}>Grant Agent / Manager Authority</h3>
                <form onSubmit={handleGrantAgent} style={{ display: "flex", gap: 8 }}>
                  <input required type="email" className="tuula-input" placeholder="Agent email" value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)} />
                  <button type="submit" className="tuula-btn-secondary">Grant</button>
                </form>
              </>
            )}
          </section>

          <section className="tuula-card" style={{ padding: 22 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <PlusCircle size={18} /> Register Property
            </h2>
            <form onSubmit={handleCreateProperty} style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
              <input required className="tuula-input" placeholder="Property title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <input required className="tuula-input" placeholder="Kampala neighbourhood (e.g. Ntinda)" value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} />
              <select className="tuula-input" value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                <option value="apartment">Apartment</option>
                <option value="bedsitter">Bedsitter</option>
                <option value="muzigo">Muzigo / Tenement</option>
                <option value="single_room">Single Room</option>
                <option value="house">Residential House</option>
                <option value="hostel">Hostel</option>
              </select>
              <button type="submit" className="tuula-btn-primary">Create Property</button>
            </form>

            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Publish Listing &amp; Photos</h2>
            <form onSubmit={handlePublishListing} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <select required className="tuula-input" value={listingUnitId} onChange={(e) => setListingUnitId(e.target.value)}>
                <option value="">Select unit...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unit_code} ({formatUGX(u.default_rent_amount)})
                  </option>
                ))}
              </select>
              <select className="tuula-input" value={listingAdvertiserType} onChange={(e) => setListingAdvertiserType(e.target.value)}>
                <option value="landlord">Property Owner / Landlord</option>
                <option value="property_manager">Property Manager</option>
                <option value="agent">Authorised Rental Agent</option>
              </select>
              <input required className="tuula-input" placeholder="Listing headline" value={listingHeadline} onChange={(e) => setListingHeadline(e.target.value)} />
              <textarea required rows={2} className="tuula-input" placeholder="Description" value={listingDesc} onChange={(e) => setListingDesc(e.target.value)} />
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="tuula-input" onChange={(e) => setListingPhotos(e.target.files)} />
              <button type="submit" className="tuula-btn-primary">Publish Listing</button>
            </form>
          </section>
        </div>
      )}

      {tab === "enquiries" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {enquiries.length === 0 ? (
            <div className="tuula-card" style={{ padding: 28 }}>No enquiries yet.</div>
          ) : (
            enquiries.map((enq) => (
              <div key={enq.id} className="tuula-card" style={{ padding: 18 }}>
                <div style={{ fontWeight: 700 }}>{enq.listing_headline}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>Status: {enq.status}</div>
                {enq.messages.map((m) => (
                  <div key={m.id} style={{ fontSize: 13, padding: "6px 10px", background: "var(--bg-surface-muted)", borderRadius: 8, marginBottom: 6 }}>
                    <strong>{m.sender_name}:</strong> {m.body}
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <input
                    className="tuula-input"
                    placeholder="Write a reply..."
                    value={replyBodies[enq.id] || ""}
                    onChange={(e) => setReplyBodies((p) => ({ ...p, [enq.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(async () => {
                        const body = (replyBodies[enq.id] || "").trim();
                        if (!body) return;
                        await apiFetch(`/enquiries/${enq.id}/messages/`, { method: "POST", body: JSON.stringify({ body }) });
                        setReplyBodies((p) => ({ ...p, [enq.id]: "" }));
                        await loadWorkspace();
                      })
                    }
                    className="tuula-btn-primary"
                  >
                    <MessageSquare size={15} /> Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "viewings" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={18} /> Viewing Appointments
          </h2>
          {viewings.length === 0 ? (
            <p style={{ color: "var(--text-secondary)" }}>No viewing appointments scheduled.</p>
          ) : (
            viewings.map((v) => (
              <div key={v.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 10, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>Proposed: {new Date(v.proposed_at).toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Status: <strong>{v.status}</strong></div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {mode === "landlord" && v.status === "requested" && (
                    <>
                      <button type="button" onClick={() => handleViewingStatus(v.id, "confirmed")} className="tuula-btn-primary" style={{ minHeight: 34 }}>Confirm</button>
                      <button type="button" onClick={() => handleViewingStatus(v.id, "declined")} className="tuula-btn-secondary" style={{ minHeight: 34 }}>Decline</button>
                    </>
                  )}
                  {mode === "landlord" && v.status === "confirmed" && (
                    <button type="button" onClick={() => handleViewingStatus(v.id, "completed")} className="tuula-btn-secondary" style={{ minHeight: 34 }}>Mark Completed</button>
                  )}
                  {(v.status === "requested" || v.status === "confirmed") && (
                    <button type="button" onClick={() => handleViewingStatus(v.id, "cancelled")} className="tuula-btn-secondary" style={{ minHeight: 34 }}>Cancel</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "applications" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <FileCheck size={18} /> Rental Applications
          </h2>
          {applications.length === 0 ? (
            <p style={{ color: "var(--text-secondary)" }}>No rental applications yet.</p>
          ) : (
            applications.map((a) => (
              <div key={a.id} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-subtle)", marginBottom: 10, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: 600 }}>Move-in: {a.preferred_move_in} &bull; {a.occupants_count} occupant(s)</div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Status: <strong>{a.status}</strong> &bull; {a.documents.length} doc(s)</div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {mode === "landlord" && a.status === "submitted" && (
                    <>
                      <button type="button" onClick={() => handleApplicationDecision(a.id, "approved")} className="tuula-btn-primary" style={{ minHeight: 34 }}>Approve</button>
                      <button type="button" onClick={() => handleApplicationDecision(a.id, "rejected")} className="tuula-btn-secondary" style={{ minHeight: 34 }}>Reject</button>
                    </>
                  )}
                  {mode === "landlord" && a.status === "approved" && (
                    <button type="button" onClick={() => handleActivateTenancy(a.id)} className="tuula-btn-primary" style={{ minHeight: 34 }}>Activate Tenancy</button>
                  )}
                  {mode === "tenant" && a.status === "submitted" && (
                    <button type="button" onClick={() => handleApplicationDecision(a.id, "withdrawn")} className="tuula-btn-secondary" style={{ minHeight: 34 }}>Withdraw</button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "tenancies" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 20 }}>
          <section className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Home size={18} /> Tenancies &amp; Rent Balances
            </h2>
            {tenancies.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>No tenancies yet.</p>
            ) : (
              tenancies.map((t) => (
                <div key={t.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 10 }}>
                  <div style={{ fontWeight: 600 }}>{t.property_title} &mdash; Unit {t.unit_code}</div>
                  <div className="money-tabular" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                    {formatUGX(t.rent_amount)} &bull; {t.status} &bull; Start {t.start_date}
                  </div>
                  {balances[t.id] && (
                    <div className="money-tabular" style={{ fontSize: 13, marginTop: 6, fontWeight: 600 }}>
                      Paid: {formatUGX(balances[t.id].net_paid)} | Balance: {formatUGX(balances[t.id].outstanding_balance)}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <button type="button" onClick={() => handleLoadBalance(t.id)} className="tuula-btn-secondary" style={{ minHeight: 34, fontSize: 12 }}>
                      Check Balance
                    </button>
                    {mode === "landlord" && t.status === "active" && (
                      <button type="button" onClick={() => handleTerminateTenancy(t.id)} className="tuula-btn-secondary" style={{ minHeight: 34, fontSize: 12 }}>
                        Close Out / Move-Out
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Wallet size={18} /> Record Manual Rent Payment
            </h2>
            <form onSubmit={handleRecordPayment} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <select required className="tuula-input" value={payTenancyId} onChange={(e) => setPayTenancyId(e.target.value)}>
                <option value="">Select tenancy...</option>
                {tenancies.map((t) => (
                  <option key={t.id} value={t.id}>{t.property_title} ({t.unit_code})</option>
                ))}
              </select>
              <select className="tuula-input" value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                <option value="mtn_momo">MTN Mobile Money</option>
                <option value="airtel_money">Airtel Money</option>
                <option value="bank">Bank Transfer</option>
                <option value="cash">Cash</option>
              </select>
              <input required type="number" min={1} className="tuula-input" placeholder="Amount (UGX)" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              <input className="tuula-input" placeholder="Reference (e.g. MOMO-123)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
              <button type="submit" className="tuula-btn-primary">Record Payment &amp; Issue Ordinary Receipt</button>
            </form>
          </section>
        </div>
      )}

      {tab === "maintenance" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 20 }}>
          <section className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Wrench size={18} /> Maintenance Requests
            </h2>
            {maintenance.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>No maintenance requests.</p>
            ) : (
              maintenance.map((m) => (
                <div key={m.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <strong>{m.title}</strong> ({m.category} &bull; {m.urgency}) &mdash; <span>{m.status}</span>
                  </div>
                  {mode === "landlord" && m.status !== "completed" && (
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          await apiFetch(`/maintenance/${m.id}/`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) });
                          await loadWorkspace();
                        })
                      }
                      className="tuula-btn-secondary"
                      style={{ minHeight: 34 }}
                    >
                      Complete
                    </button>
                  )}
                </div>
              ))
            )}
          </section>

          <section className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Submit Maintenance Request</h2>
            <form onSubmit={handleSubmitMaintenance} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <select required className="tuula-input" value={maintTenancyId} onChange={(e) => setMaintTenancyId(e.target.value)}>
                <option value="">Select tenancy...</option>
                {tenancies.map((t) => (
                  <option key={t.id} value={t.id}>{t.property_title} ({t.unit_code})</option>
                ))}
              </select>
              <input required className="tuula-input" placeholder="Issue title (e.g. Kitchen tap leaking)" value={maintTitle} onChange={(e) => setMaintTitle(e.target.value)} />
              <textarea required rows={3} className="tuula-input" placeholder="Describe the issue..." value={maintDesc} onChange={(e) => setMaintDesc(e.target.value)} />
              <button type="submit" className="tuula-btn-primary">Submit Request</button>
            </form>
          </section>
        </div>
      )}

      {tab === "notifications" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Bell size={18} /> Notifications
          </h2>
          {notifications.length === 0 ? (
            <p style={{ color: "var(--text-secondary)" }}>You are all caught up.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontWeight: n.read_at ? 500 : 700 }}>{n.title}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{n.body}</div>
                </div>
                {!n.read_at && (
                  <button
                    type="button"
                    onClick={() =>
                      runAction(async () => {
                        await apiFetch(`/notifications/${n.id}/read/`, { method: "POST" });
                        await loadWorkspace();
                      })
                    }
                    className="tuula-btn-secondary"
                    style={{ minHeight: 34 }}
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "account" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <KeyRound size={18} /> Active Sessions &amp; Security
          </h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            Email: {me.profile.email || "—"} &bull; Phone: {me.profile.phone_number || "—"}
          </p>
          {sessions.map((s) => (
            <div key={s.id} style={{ padding: 10, borderRadius: 8, border: "1px solid var(--border-subtle)", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13 }}>Session #{s.id} &bull; Expires {new Date(s.expires_at).toLocaleDateString()}</span>
              <button
                type="button"
                onClick={() =>
                  runAction(async () => {
                    await apiFetch(`/auth/sessions/${s.id}/revoke/`, { method: "POST" });
                    setToast(`Session #${s.id} revoked.`);
                    await loadWorkspace();
                  })
                }
                className="tuula-btn-secondary"
                style={{ minHeight: 32 }}
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
