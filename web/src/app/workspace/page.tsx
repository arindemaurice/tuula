"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Home, MessageSquare, PlusCircle, Wallet, Wrench } from "lucide-react";
import { apiFetch, formatUGX } from "@/lib/api";

interface MeResponse {
  user_id: string;
  profile: { display_name: string };
  workspaces: Array<{ organisation_id: string; display_name: string; org_type: string; roles: string[] }>;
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
  subject: string;
  status: string;
  messages: Array<{ id: string; sender_name: string; body: string }>;
}

interface TenancyItem {
  id: string;
  unit_code: string;
  property_title: string;
  rent_amount: number;
  status: string;
}

interface MaintenanceItem {
  id: string;
  title: string;
  category: string;
  urgency: string;
  status: string;
}

type TabKey = "overview" | "properties" | "enquiries" | "tenancies" | "maintenance";

export default function WorkspacePage() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [me, setMe] = useState<MeResponse | null>(null);
  const [stats, setStats] = useState<AnalyticsResponse | null>(null);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropId, setSelectedPropId] = useState<string>("");
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [tenancies, setTenancies] = useState<TenancyItem[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>([]);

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
  const [listingHeadline, setListingHeadline] = useState("");
  const [listingDesc, setListingDesc] = useState("");
  const [listingPhotos, setListingPhotos] = useState<FileList | null>(null);

  const [replyBodies, setReplyBodies] = useState<Record<string, string>>({});
  const [payTenancyId, setPayTenancyId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payRef, setPayRef] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meData, statsData, propsData, enqData, tenData, maintData] = await Promise.all([
        apiFetch<MeResponse>("/me/"),
        apiFetch<AnalyticsResponse>("/analytics/landlord/"),
        apiFetch<{ results: PropertyItem[] }>("/properties/"),
        apiFetch<{ results: EnquiryItem[] }>("/enquiries/"),
        apiFetch<{ results: TenancyItem[] }>("/tenancies/"),
        apiFetch<MaintenanceItem[]>("/maintenance/"),
      ]);
      setMe(meData);
      setStats(statsData);
      const props = propsData.results || [];
      setProperties(props);
      if (props.length > 0 && !selectedPropId) {
        setSelectedPropId(props[0].id);
      }
      setEnquiries(enqData.results || []);
      setTenancies(tenData.results || []);
      setMaintenance(maintData || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please log in to view your workspace.");
    } finally {
      setLoading(false);
    }
  }, [selectedPropId]);

  useEffect(() => {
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

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me?.workspaces[0]) return;
    try {
      await apiFetch("/properties/", {
        method: "POST",
        body: JSON.stringify({
          organisation: me.workspaces[0].organisation_id,
          title,
          neighbourhood,
          district: "Kampala",
          property_type: propertyType,
        }),
      });
      setTitle("");
      setNeighbourhood("");
      setToast("Property registered.");
      await loadWorkspace();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not create property.");
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropId) return;
    try {
      await apiFetch(`/properties/${selectedPropId}/units/`, {
        method: "POST",
        body: JSON.stringify({
          unit_code: unitCode,
          unit_type: propertyType,
          default_rent_amount: Number(unitRent),
        }),
      });
      setUnitCode("");
      setToast("Unit added.");
      const d = await apiFetch<{ results: UnitItem[] }>(`/properties/${selectedPropId}/units/`);
      setUnits(d.results || []);
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not add unit.");
    }
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listingUnitId) return;
    try {
      const created = await apiFetch<{ id: string }>("/listings/", {
        method: "POST",
        body: JSON.stringify({
          unit: listingUnitId,
          advertiser_type: "landlord",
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
      setToast("Listing and photos published to Kampala discovery.");
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Could not publish listing.");
    }
  };

  const handleReplyEnquiry = async (enquiryId: string) => {
    const body = (replyBodies[enquiryId] || "").trim();
    if (!body) return;
    try {
      await apiFetch(`/enquiries/${enquiryId}/messages/`, {
        method: "POST",
        body: JSON.stringify({ body }),
      });
      setReplyBodies((prev) => ({ ...prev, [enquiryId]: "" }));
      setToast("Reply sent.");
      await loadWorkspace();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Failed to send reply.");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTenancyId || !payAmount) return;
    try {
      const idem = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiFetch<{ receipt_number: string }>(`/tenancies/${payTenancyId}/payments/manual/`, {
        method: "POST",
        headers: { "Idempotency-Key": idem },
        body: JSON.stringify({ amount: Number(payAmount), method: "cash", reference: payRef }),
      });
      setPayAmount("");
      setPayRef("");
      setToast(`Payment recorded. Ordinary Tuula receipt: ${res.receipt_number}`);
      await loadWorkspace();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Payment failed.");
    }
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 140, marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 220 }} />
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

  return (
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26 }}>Welcome, {me.profile.display_name}</h1>
          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
            Active workspace: <strong>{me.workspaces[0]?.display_name}</strong>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(
            [
              ["overview", "Overview"],
              ["properties", "Properties & Listings"],
              ["enquiries", `Enquiries (${enquiries.length})`],
              ["tenancies", `Tenancies & Rent (${tenancies.length})`],
              ["maintenance", `Maintenance (${maintenance.length})`],
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={tab === key ? "tuula-btn-primary" : "tuula-btn-secondary"}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div style={{ padding: 12, borderRadius: 8, background: "var(--status-info-bg)", color: "var(--status-info-fg)", marginBottom: 16 }}>
          {toast}
        </div>
      )}

      {tab === "overview" && stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
          <div className="tuula-card" style={{ padding: 18 }}>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>PROPERTIES / UNITS</div>
            <div style={{ fontSize: 24, fontWeight: 700, marginTop: 6 }}>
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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
          <section className="tuula-card" style={{ padding: 22 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Building2 size={18} /> Properties &amp; Units
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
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
                <form onSubmit={handleCreateUnit} style={{ display: "flex", gap: 8 }}>
                  <input required className="tuula-input" placeholder="Unit code (e.g. A1)" value={unitCode} onChange={(e) => setUnitCode(e.target.value)} />
                  <input required type="number" className="tuula-input" placeholder="Rent UGX" value={unitRent} onChange={(e) => setUnitRent(e.target.value)} />
                  <button type="submit" className="tuula-btn-primary">
                    Add
                  </button>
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
              <input required className="tuula-input" placeholder="Neighbourhood (e.g. Ntinda)" value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} />
              <select className="tuula-input" value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                <option value="apartment">Apartment</option>
                <option value="bedsitter">Bedsitter</option>
                <option value="muzigo">Muzigo / Tenement</option>
                <option value="single_room">Single Room</option>
                <option value="house">Residential House</option>
                <option value="hostel">Hostel</option>
              </select>
              <button type="submit" className="tuula-btn-primary">
                Create Property
              </button>
            </form>

            <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Publish Listing</h2>
            <form onSubmit={handlePublishListing} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <select required className="tuula-input" value={listingUnitId} onChange={(e) => setListingUnitId(e.target.value)}>
                <option value="">Select unit...</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.unit_code} ({formatUGX(u.default_rent_amount)})
                  </option>
                ))}
              </select>
              <input required className="tuula-input" placeholder="Listing headline" value={listingHeadline} onChange={(e) => setListingHeadline(e.target.value)} />
              <textarea required rows={2} className="tuula-input" placeholder="Description" value={listingDesc} onChange={(e) => setListingDesc(e.target.value)} />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="tuula-input"
                onChange={(e) => setListingPhotos(e.target.files)}
              />
              <button type="submit" className="tuula-btn-primary">
                Publish Listing
              </button>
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
                  <button type="button" onClick={() => handleReplyEnquiry(enq.id)} className="tuula-btn-primary">
                    <MessageSquare size={15} /> Reply
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "tenancies" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
          <section className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
              <Home size={18} /> Tenancies
            </h2>
            {tenancies.length === 0 ? (
              <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>No active tenancies.</p>
            ) : (
              tenancies.map((t) => (
                <div key={t.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 8 }}>
                  <div style={{ fontWeight: 600 }}>
                    {t.property_title} &mdash; Unit {t.unit_code}
                  </div>
                  <div className="money-tabular" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                    {formatUGX(t.rent_amount)} &bull; {t.status}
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
                  <option key={t.id} value={t.id}>
                    {t.property_title} ({t.unit_code})
                  </option>
                ))}
              </select>
              <input required type="number" min={1} className="tuula-input" placeholder="Amount (UGX)" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              <input className="tuula-input" placeholder="Reference (e.g. MOMO-123)" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
              <button type="submit" className="tuula-btn-primary">
                Record Payment &amp; Issue Receipt
              </button>
            </form>
          </section>
        </div>
      )}

      {tab === "maintenance" && (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Wrench size={18} /> Maintenance Requests
          </h2>
          {maintenance.length === 0 ? (
            <p style={{ fontSize: 14, color: "var(--text-secondary)" }}>No maintenance requests.</p>
          ) : (
            maintenance.map((m) => (
              <div key={m.id} style={{ padding: 12, borderRadius: 10, border: "1px solid var(--border-subtle)", marginBottom: 8 }}>
                <strong>{m.title}</strong> ({m.category} &bull; {m.urgency}) &mdash; <span>{m.status}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
