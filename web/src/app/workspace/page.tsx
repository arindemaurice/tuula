"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, PlusCircle } from "lucide-react";
import { apiFetch, formatUGX } from "@/lib/api";

interface MeResponse {
  user_id: string;
  profile: { display_name: string; email: string | null; phone_number: string | null };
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

export default function WorkspacePage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [stats, setStats] = useState<AnalyticsResponse | null>(null);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("apartment");
  const [creating, setCreating] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    setError(null);
    try {
      const [meData, statsData, propsData] = await Promise.all([
        apiFetch<MeResponse>("/me/"),
        apiFetch<AnalyticsResponse>("/analytics/landlord/"),
        apiFetch<{ results: PropertyItem[] }>("/properties/"),
      ]);
      setMe(meData);
      setStats(statsData);
      setProperties(propsData.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please log in to view your workspace.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, []);

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me?.workspaces[0]) return;
    setCreating(true);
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
      await loadWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create property.");
    } finally {
      setCreating(false);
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 26 }}>Welcome, {me.profile.display_name}</h1>
          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
            Active workspace: <strong>{me.workspaces[0]?.display_name}</strong>
          </div>
        </div>
      </div>

      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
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

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
        <section className="tuula-card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Building2 size={18} /> Your Properties
          </h2>
          {properties.length === 0 ? (
            <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
              No properties registered yet. Add your first property using the form.
            </p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
              {properties.map((p) => (
                <li
                  key={p.id}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {p.neighbourhood}, {p.district} &bull; {p.property_type}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="tuula-card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <PlusCircle size={18} /> Register Property
          </h2>
          <form onSubmit={handleCreateProperty} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              required
              className="tuula-input"
              placeholder="Property title (e.g. Ntinda Heights)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              required
              className="tuula-input"
              placeholder="Kampala neighbourhood (e.g. Ntinda)"
              value={neighbourhood}
              onChange={(e) => setNeighbourhood(e.target.value)}
            />
            <select className="tuula-input" value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
              <option value="apartment">Apartment</option>
              <option value="bedsitter">Bedsitter</option>
              <option value="muzigo">Muzigo / Tenement</option>
              <option value="single_room">Single Room</option>
              <option value="house">Residential House</option>
              <option value="hostel">Hostel</option>
            </select>
            <button type="submit" disabled={creating} className="tuula-btn-primary">
              {creating ? "Saving..." : "Create Property"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
