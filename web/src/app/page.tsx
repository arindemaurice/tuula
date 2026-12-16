"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookmarkCheck, ChevronLeft, ChevronRight, List, Map as MapIcon, Search, SlidersHorizontal } from "lucide-react";
import { apiFetch, formatUGX, ListingItem, PaginatedResponse } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";

const PROPERTY_TYPES = [
  { value: "", label: "All categories" },
  { value: "single_room", label: "Single Room" },
  { value: "bedsitter", label: "Bedsitter" },
  { value: "muzigo", label: "Muzigo / Tenement" },
  { value: "apartment", label: "Apartment" },
  { value: "house", label: "Residential House" },
  { value: "hostel", label: "Hostel" },
  { value: "shared", label: "Shared Accommodation" },
  { value: "commercial", label: "Commercial" },
];

const KAMPALA_AREAS = ["", "Ntinda", "Bukoto", "Kololo", "Naguru", "Bugolobi", "Muyenga", "Kisaasi", "Naalya", "Kira"];

const AMENITY_OPTIONS = [
  { value: "", label: "Any amenity" },
  { value: "water", label: "NWSC Water" },
  { value: "security", label: "24/7 Security" },
  { value: "parking", label: "Parking" },
  { value: "yaka_prepaid", label: "Prepaid Yaka" },
];

interface SavedSearchPreset {
  label: string;
  neighbourhood: string;
  propertyType: string;
  maxRent: string;
}

export default function DiscoveryPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [amenity, setAmenity] = useState("");
  const [availableBy, setAvailableBy] = useState("");
  const [sort, setSort] = useState("newest");
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [savedSearches, setSavedSearches] = useState<SavedSearchPreset[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("tuula_saved_searches");
      if (raw) setSavedSearches(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (q.trim()) params.set("q", q.trim());
    if (neighbourhood.trim()) params.set("neighbourhood", neighbourhood.trim());
    if (propertyType) params.set("property_type", propertyType);
    if (minRent.trim()) params.set("min_rent", minRent.trim());
    if (maxRent.trim()) params.set("max_rent", maxRent.trim());
    if (bedrooms) params.set("bedrooms", bedrooms);
    if (bathrooms) params.set("bathrooms", bathrooms);
    if (amenity) params.set("amenity", amenity);
    if (availableBy) params.set("available_by", availableBy);
    if (sort) params.set("sort", sort);

    try {
      const data = await apiFetch<PaginatedResponse<ListingItem>>(`/listings/?${params.toString()}`);
      setListings(data.results || []);
      setCount(data.count || 0);
      setHasNext(Boolean(data.next));
      setHasPrev(Boolean(data.previous));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load listings.");
    } finally {
      setLoading(false);
    }
  }, [page, q, neighbourhood, propertyType, minRent, maxRent, bedrooms, bathrooms, amenity, availableBy, sort]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const handleSaveSearch = () => {
    const label = [neighbourhood || "Kampala", propertyType || "All types", maxRent ? `<= ${formatUGX(Number(maxRent))}` : ""]
      .filter(Boolean)
      .join(" • ");
    const next = [{ label, neighbourhood, propertyType, maxRent }, ...savedSearches.slice(0, 3)];
    setSavedSearches(next);
    localStorage.setItem("tuula_saved_searches", JSON.stringify(next));
  };

  const resetFilters = () => {
    setQ("");
    setNeighbourhood("");
    setPropertyType("");
    setMinRent("");
    setMaxRent("");
    setBedrooms("");
    setBathrooms("");
    setAmenity("");
    setAvailableBy("");
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="tuula-container" style={{ paddingTop: 24 }}>
      {/* Hero Discovery & Search */}
      <section className="tuula-card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div>
            <h1 style={{ margin: "0 0 6px", fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
              Smarter Renting in Kampala &amp; Across Uganda
            </h1>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 15 }}>
              Discover available single rooms, bedsitters, muzigo, apartments, and houses linked to verified landlords and authorised agents.
            </p>
          </div>
          <button type="button" onClick={handleSaveSearch} className="tuula-btn-secondary" style={{ minHeight: 38 }}>
            <BookmarkCheck size={16} /> Save Search
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadListings();
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 10,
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
              placeholder="e.g. 2BR, gated, water"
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
              placeholder="Ntinda, Bukoto..."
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
              onChange={(e) => {
                setPropertyType(e.target.value);
                setPage(1);
              }}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="search-min" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Min Rent (UGX)
            </label>
            <input
              id="search-min"
              type="number"
              min={0}
              step={50000}
              className="tuula-input"
              placeholder="150,000"
              value={minRent}
              onChange={(e) => setMinRent(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="search-max" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
              Max Rent (UGX)
            </label>
            <input
              id="search-max"
              type="number"
              min={0}
              step={50000}
              className="tuula-input"
              placeholder="2,000,000"
              value={maxRent}
              onChange={(e) => setMaxRent(e.target.value)}
            />
          </div>
          <button type="submit" className="tuula-btn-primary">
            <Search size={16} /> Search
          </button>
        </form>

        {/* Secondary Filters */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 10,
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px solid var(--border-subtle)",
          }}
        >
          <select className="tuula-input" aria-label="Bedrooms" value={bedrooms} onChange={(e) => { setBedrooms(e.target.value); setPage(1); }}>
            <option value="">Any bedrooms</option>
            <option value="1">1+ bedrooms</option>
            <option value="2">2+ bedrooms</option>
            <option value="3">3+ bedrooms</option>
          </select>
          <select className="tuula-input" aria-label="Bathrooms" value={bathrooms} onChange={(e) => { setBathrooms(e.target.value); setPage(1); }}>
            <option value="">Any bathrooms</option>
            <option value="1">1+ bathrooms</option>
            <option value="2">2+ bathrooms</option>
          </select>
          <select className="tuula-input" aria-label="Amenity" value={amenity} onChange={(e) => { setAmenity(e.target.value); setPage(1); }}>
            {AMENITY_OPTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Available by"
            className="tuula-input"
            value={availableBy}
            onChange={(e) => { setAvailableBy(e.target.value); setPage(1); }}
          />
          <select className="tuula-input" aria-label="Sort listings" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="newest">Sort: Recently Added</option>
            <option value="rent_asc">Sort: Rent Low to High</option>
            <option value="rent_desc">Sort: Rent High to Low</option>
          </select>
        </div>

        {/* Kampala Neighbourhood Discovery Pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14, alignItems: "center" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>Kampala Areas:</span>
          {KAMPALA_AREAS.map((area) => (
            <button
              key={area || "all"}
              type="button"
              onClick={() => {
                setNeighbourhood(area);
                setPage(1);
              }}
              className={`tuula-pill ${neighbourhood.toLowerCase() === area.toLowerCase() ? "tuula-pill-active" : ""}`}
            >
              {area || "All Areas"}
            </button>
          ))}
        </div>

        {savedSearches.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10, alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)" }}>Saved Searches:</span>
            {savedSearches.map((s, idx) => (
              <button
                key={idx}
                type="button"
                className="tuula-pill"
                onClick={() => {
                  setNeighbourhood(s.neighbourhood);
                  setPropertyType(s.propertyType);
                  setMaxRent(s.maxRent);
                  setPage(1);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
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

      {/* Results Toolbar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div style={{ fontSize: 14, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6 }}>
          <SlidersHorizontal size={15} />
          {loading ? "Loading published listings..." : `${count} published listing${count === 1 ? "" : "s"}`}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={viewMode === "list" ? "tuula-btn-primary" : "tuula-btn-secondary"}
            style={{ minHeight: 36, padding: "0 12px" }}
          >
            <List size={15} /> Grid
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={viewMode === "map" ? "tuula-btn-primary" : "tuula-btn-secondary"}
            style={{ minHeight: 36, padding: "0 12px" }}
          >
            <MapIcon size={15} /> Area View
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="tuula-card" style={{ padding: 16, height: 360 }}>
              <div className="skeleton" style={{ height: 190, marginBottom: 14 }} />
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
          <button type="button" onClick={resetFilters} className="tuula-btn-secondary">
            Clear all filters
          </button>
        </div>
      ) : viewMode === "map" ? (
        <div className="tuula-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Kampala Neighbourhood Summary</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
            {listings.map((item) => (
              <div key={item.id} style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--brand-accent)" }}>
                  {item.neighbourhood}, {item.district}
                </div>
                <div style={{ fontWeight: 600, margin: "4px 0" }}>{item.headline}</div>
                <div className="money-tabular" style={{ fontWeight: 700, color: "var(--brand-primary)" }}>
                  {formatUGX(item.rent_amount)} / {item.rent_frequency}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                  Advertiser: {item.advertiser.display_name}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 20 }}>
            {listings.map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>

          {(hasPrev || hasNext) && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 28 }}>
              <button
                type="button"
                disabled={!hasPrev}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="tuula-btn-secondary"
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Page {page}</span>
              <button
                type="button"
                disabled={!hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="tuula-btn-secondary"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
