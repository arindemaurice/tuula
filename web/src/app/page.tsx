"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Search, SlidersHorizontal } from "lucide-react";
import { apiFetch, ListingItem, PaginatedResponse } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";

const PROPERTY_TYPES = [
  { value: "", label: "All property types" },
  { value: "single_room", label: "Single Room" },
  { value: "bedsitter", label: "Bedsitter" },
  { value: "muzigo", label: "Muzigo / Tenement" },
  { value: "apartment", label: "Apartment" },
  { value: "house", label: "Residential House" },
  { value: "hostel", label: "Hostel" },
  { value: "shared", label: "Shared Accommodation" },
  { value: "commercial", label: "Commercial" },
];

export default function DiscoveryPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [maxRent, setMaxRent] = useState("");

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (neighbourhood.trim()) params.set("neighbourhood", neighbourhood.trim());
    if (propertyType) params.set("property_type", propertyType);
    if (maxRent.trim()) params.set("max_rent", maxRent.trim());

    try {
      const data = await apiFetch<PaginatedResponse<ListingItem>>(`/listings/?${params.toString()}`);
      setListings(data.results);
      setCount(data.count);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load listings.");
    } finally {
      setLoading(false);
    }
  }, [q, neighbourhood, propertyType, maxRent]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  return (
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <section
        className="tuula-card"
        style={{
          padding: 24,
          marginBottom: 24,
          background: "var(--bg-surface)",
        }}
      >
        <h1 style={{ margin: "0 0 6px", fontSize: 28, fontWeight: 700 }}>
          Find verified rentals in Kampala &amp; across Uganda
        </h1>
        <p style={{ margin: "0 0 18px", color: "var(--text-secondary)", fontSize: 15 }}>
          Every listing is connected to its responsible landlord, property manager, or authorised agent.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadListings();
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <div>
            <label htmlFor="search-q" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Keyword
            </label>
            <input
              id="search-q"
              className="tuula-input"
              placeholder="e.g. 2BR, water, gated"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="search-area" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Neighbourhood
            </label>
            <input
              id="search-area"
              className="tuula-input"
              placeholder="Ntinda, Bukoto, Kololo..."
              value={neighbourhood}
              onChange={(e) => setNeighbourhood(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="search-type" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Category
            </label>
            <select
              id="search-type"
              className="tuula-input"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="search-rent" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Max Rent (UGX)
            </label>
            <input
              id="search-rent"
              type="number"
              min={0}
              step={50000}
              className="tuula-input"
              placeholder="e.g. 1500000"
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
            />
          </div>
          <button type="submit" className="tuula-btn-primary">
            <Search size={16} /> Search
          </button>
        </form>
      </section>

      {error && (
        <div
          role="alert"
          className="tuula-card"
          style={{
            padding: 16,
            marginBottom: 20,
            background: "var(--status-danger-bg)",
            color: "var(--status-danger-fg)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <AlertCircle size={18} /> {error}
          </span>
          <button type="button" onClick={loadListings} className="tuula-btn-secondary">
            Retry
          </button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontSize: 14, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6 }}>
          <SlidersHorizontal size={15} />
          {loading ? "Loading published listings..." : `${count} published listing${count === 1 ? "" : "s"}`}
        </div>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="tuula-card" style={{ padding: 16, height: 340 }}>
              <div className="skeleton" style={{ height: 180, marginBottom: 14 }} />
              <div className="skeleton" style={{ height: 22, width: "60%", marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 16, width: "85%" }} />
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="tuula-card" style={{ padding: 40, textAlign: "center" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 18 }}>No published listings match your filters</h2>
          <p style={{ margin: "0 0 18px", color: "var(--text-secondary)", fontSize: 14 }}>
            Try clearing filters or list an available unit from the Landlord Portal.
          </p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setNeighbourhood("");
              setPropertyType("");
              setMaxRent("");
            }}
            className="tuula-btn-secondary"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 20 }}>
          {listings.map((item) => (
            <PropertyCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </div>
  );
}
