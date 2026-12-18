"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BedDouble,
  BookmarkPlus,
  Building,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  GraduationCap,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Users,
  X,
} from "lucide-react";
import { apiFetch, ListingItem, PaginatedResponse } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";
import { TrustBadge, inferTrustBadge } from "@/components/TrustBadge";

const CATEGORIES = [
  { value: "single_room", label: "Single Rooms", icon: BedDouble },
  { value: "bedsitter", label: "Bedsitters", icon: Home },
  { value: "muzigo", label: "Muzigo", icon: Building },
  { value: "apartment", label: "Apartments", icon: Building2 },
  { value: "house", label: "Houses", icon: Home },
  { value: "hostel", label: "Hostels", icon: GraduationCap },
  { value: "shared", label: "Shared", icon: Users },
  { value: "commercial", label: "Commercial", icon: Store },
];

const KAMPALA_AREAS = ["Ntinda", "Bukoto", "Kololo", "Naguru", "Bugolobi", "Muyenga", "Kisaasi", "Naalya", "Kira"];

const AMENITY_OPTIONS = [
  { value: "water", label: "NWSC Water" },
  { value: "yaka_prepaid", label: "Prepaid Yaka" },
  { value: "security", label: "Security" },
  { value: "parking", label: "Parking" },
  { value: "backup_power", label: "Backup Power" },
  { value: "wifi", label: "Wi-Fi" },
  { value: "compound", label: "Compound" },
];

export default function DiscoveryPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [availableBy, setAvailableBy] = useState("");
  const [amenity, setAmenity] = useState("");
  const [sort, setSort] = useState("newest");
  const [showAdvanced, setShowAdvanced] = useState(false);

  const buildParams = useCallback(
    (includePage = true) => {
      const params = new URLSearchParams();
      if (includePage) params.set("page", String(page));
      if (neighbourhood.trim()) params.set("neighbourhood", neighbourhood.trim());
      if (propertyType) params.set("property_type", propertyType);
      if (minRent.trim()) params.set("min_rent", minRent.trim());
      if (maxRent.trim()) params.set("max_rent", maxRent.trim());
      if (bedrooms) params.set("bedrooms", bedrooms);
      if (bathrooms) params.set("bathrooms", bathrooms);
      if (availableBy) params.set("available_by", availableBy);
      if (amenity) params.set("amenity", amenity);
      if (sort) params.set("sort", sort);
      return params;
    },
    [page, neighbourhood, propertyType, minRent, maxRent, bedrooms, bathrooms, availableBy, amenity, sort]
  );

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<PaginatedResponse<ListingItem>>(`/listings/?${buildParams(true).toString()}`);
      setListings(data.results || []);
      setCount(data.count || 0);
      setHasNext(Boolean(data.next));
      setHasPrev(Boolean(data.previous));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load listings.");
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const hasActiveFilters = Boolean(
    neighbourhood.trim() || propertyType || minRent || maxRent || bedrooms || bathrooms || availableBy || amenity
  );

  const clearFilters = () => {
    setNeighbourhood("");
    setPropertyType("");
    setMinRent("");
    setMaxRent("");
    setBedrooms("");
    setBathrooms("");
    setAvailableBy("");
    setAmenity("");
    setPage(1);
  };

  const handleSaveSearch = () => {
    const query = buildParams(false).toString();
    const parts: string[] = [];
    if (propertyType) parts.push(propertyType.replace("_", " "));
    if (neighbourhood.trim()) parts.push(`in ${neighbourhood.trim()}`);
    if (maxRent.trim()) parts.push(`≤ UGX ${Number(maxRent).toLocaleString("en-UG")}`);
    if (bedrooms) parts.push(`${bedrooms}+ bed`);
    const label = parts.length > 0 ? parts.join(" · ") : "All Kampala rentals";
    try {
      const existing = JSON.parse(localStorage.getItem("tuula_saved_searches") || "[]");
      const next = [
        { id: `${Date.now()}`, label, query },
        ...(Array.isArray(existing) ? existing.filter((s: { query: string }) => s.query !== query) : []),
      ].slice(0, 10);
      localStorage.setItem("tuula_saved_searches", JSON.stringify(next));
      setSaveNotice("Search saved to your Tenant Workspace.");
      setTimeout(() => setSaveNotice(null), 3000);
    } catch {
      setSaveNotice("Could not save search in browser storage.");
    }
  };

  const verifiedAdvertisers = useMemo(() => {
    const map = new Map<string, ListingItem["advertiser"]>();
    for (const l of listings) {
      if (l.advertiser.verification.is_verified && !map.has(l.advertiser.user_id)) {
        map.set(l.advertiser.user_id, l.advertiser);
      }
    }
    return Array.from(map.values());
  }, [listings]);

  return (
    <div>
      {/* Hero Banner with Kampala Architectural Photography */}
      <section
        id="search"
        style={{
          position: "relative",
          backgroundImage: "url(/images/kampala-kololo-residence.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          padding: "clamp(42px, 6vw, 72px) 0 clamp(38px, 5vw, 60px)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(108deg, rgba(11, 29, 61, 0.92) 0%, rgba(16, 42, 86, 0.78) 54%, rgba(16, 42, 86, 0.42) 100%)",
          }}
        />
        <div className="tuula-container" style={{ position: "relative", zIndex: 2 }}>
          <div style={{ maxWidth: 680, color: "#FFFFFF" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "5px 12px",
                borderRadius: 9999,
                background: "rgba(0, 188, 235, 0.18)",
                border: "1px solid rgba(0, 188, 235, 0.35)",
                color: "#5BE3FF",
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: "0.05em",
                marginBottom: 14,
              }}
            >
              UGANDA&apos;S CONNECTED RENTAL ECOSYSTEM
            </span>
            <h1
              style={{
                margin: "0 0 12px",
                fontSize: "clamp(28px, 4.4vw, 48px)",
                fontWeight: 900,
                lineHeight: 1.1,
                letterSpacing: "-0.025em",
              }}
            >
              Find a place you&apos;ll love calling home.
            </h1>
            <p
              style={{
                margin: "0 0 26px",
                fontSize: "clamp(15px, 1.8vw, 17px)",
                color: "#E2ECF8",
                lineHeight: 1.55,
                maxWidth: 560,
              }}
            >
              Discover verified rooms, bedsitters, muzigo, apartments, and family homes across Kampala — with transparent UGX pricing.
            </p>
          </div>

          {/* Prominent Floating Search Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadListings();
            }}
            className="tuula-card-elevated"
            style={{
              padding: 16,
              color: "var(--text-primary)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(155px, 100%), 1fr))",
                gap: 10,
                alignItems: "end",
              }}
            >
              <div>
                <label htmlFor="hero-location" className="tuula-label">Location / Neighbourhood</label>
                <input
                  id="hero-location"
                  className="tuula-input"
                  placeholder="Ntinda, Bukoto, Kololo..."
                  value={neighbourhood}
                  onChange={(e) => setNeighbourhood(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="hero-category" className="tuula-label">Property Category</label>
                <select
                  id="hero-category"
                  className="tuula-select"
                  value={propertyType}
                  onChange={(e) => {
                    setPropertyType(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hero-min" className="tuula-label">Min Rent (UGX)</label>
                <input
                  id="hero-min"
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
                <label htmlFor="hero-max" className="tuula-label">Max Rent (UGX)</label>
                <input
                  id="hero-max"
                  type="number"
                  min={0}
                  step={50000}
                  className="tuula-input"
                  placeholder="2,500,000"
                  value={maxRent}
                  onChange={(e) => setMaxRent(e.target.value)}
                />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button type="submit" className="tuula-btn-orange" style={{ flex: 1 }}>
                  <Search size={16} /> Search
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdvanced((s) => !s)}
                  className="tuula-btn-secondary"
                  aria-label="Toggle advanced filters"
                  title="More filters"
                  style={{ width: 42, padding: 0, flexShrink: 0 }}
                >
                  <SlidersHorizontal size={16} />
                </button>
              </div>
            </div>

            {showAdvanced && (
              <div
                style={{
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: "1px solid var(--border-subtle)",
                  display: "grid",
                  gap: 12,
                }}
              >
                <div className="tuula-form-row-3">
                  <div>
                    <label htmlFor="adv-beds" className="tuula-label">Min Bedrooms</label>
                    <select id="adv-beds" className="tuula-select" value={bedrooms} onChange={(e) => { setBedrooms(e.target.value); setPage(1); }}>
                      <option value="">Any</option>
                      <option value="1">1+ bedroom</option>
                      <option value="2">2+ bedrooms</option>
                      <option value="3">3+ bedrooms</option>
                      <option value="4">4+ bedrooms</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adv-baths" className="tuula-label">Min Bathrooms</label>
                    <select id="adv-baths" className="tuula-select" value={bathrooms} onChange={(e) => { setBathrooms(e.target.value); setPage(1); }}>
                      <option value="">Any</option>
                      <option value="1">1+ bath</option>
                      <option value="2">2+ baths</option>
                      <option value="3">3+ baths</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="adv-avail" className="tuula-label">Available By</label>
                    <input
                      id="adv-avail"
                      type="date"
                      className="tuula-input"
                      value={availableBy}
                      onChange={(e) => { setAvailableBy(e.target.value); setPage(1); }}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-secondary)" }}>Amenity:</span>
                  {AMENITY_OPTIONS.map((am) => (
                    <button
                      key={am.value}
                      type="button"
                      onClick={() => { setAmenity(amenity === am.value ? "" : am.value); setPage(1); }}
                      className={`tuula-pill ${amenity === am.value ? "tuula-pill-active" : ""}`}
                      style={{ minHeight: 32, fontSize: 12 }}
                    >
                      {am.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Compact Trust Strip */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 18,
              marginTop: 18,
              color: "#E2ECF8",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={16} style={{ color: "#00BCEB" }} /> Clear verification labels
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <MapPin size={16} style={{ color: "#FF8A24" }} /> Kampala-first neighbourhoods
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Flag size={16} style={{ color: "#00BCEB" }} /> 1-click suspicious listing reporting
            </span>
          </div>
        </div>
      </section>

      <div className="tuula-container" style={{ paddingTop: 32 }}>
        {/* Popular Property Categories */}
        <section id="categories" style={{ marginBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: "-0.01em" }}>Browse by Property Category</h2>
            {propertyType && (
              <button type="button" onClick={() => { setPropertyType(""); setPage(1); }} className="tuula-pill" style={{ minHeight: 32 }}>
                <X size={13} /> Clear category
              </button>
            )}
          </div>
          <div className="tuula-scroll-row">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = propertyType === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    setPropertyType(active ? "" : cat.value);
                    setPage(1);
                  }}
                  className="tuula-card"
                  style={{
                    minWidth: 126,
                    padding: "14px 12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                    background: active ? "var(--brand-primary-soft)" : "var(--bg-surface)",
                    color: active ? "var(--brand-primary)" : "var(--text-primary)",
                  }}
                >
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: active ? "var(--brand-primary)" : "var(--bg-surface-muted)",
                      color: active ? "#FFFFFF" : "var(--brand-primary)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon size={20} />
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, whiteSpace: "nowrap" }}>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="tuula-card"
            style={{
              padding: 16,
              marginBottom: 20,
              background: "var(--status-danger-bg)",
              borderColor: "var(--status-danger-border)",
              color: "var(--status-danger-fg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
              <AlertCircle size={18} /> {error}
            </span>
            <button type="button" onClick={loadListings} className="tuula-btn-secondary tuula-btn-sm">
              Retry
            </button>
          </div>
        )}

        {/* Featured & Available Listings */}
        <section style={{ marginBottom: 38 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-0.015em" }}>
                {loading ? "Loading Kampala Listings..." : `Featured & Available Properties (${count})`}
              </h2>
              {saveNotice && (
                <div style={{ fontSize: 12.5, color: "var(--status-success-fg)", fontWeight: 600, marginTop: 4 }}>
                  {saveNotice}
                </div>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button type="button" onClick={handleSaveSearch} className="tuula-btn-secondary tuula-btn-sm">
                <BookmarkPlus size={14} /> Save Search
              </button>
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="tuula-btn-ghost tuula-btn-sm">
                  <X size={14} /> Reset
                </button>
              )}
              <select
                aria-label="Sort listings"
                className="tuula-select"
                style={{ width: "auto", minWidth: 175, minHeight: 34, padding: "0 10px", fontSize: 13 }}
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
              >
                <option value="newest">Recently Added</option>
                <option value="rent_asc">Rent: Low to High</option>
                <option value="rent_desc">Rent: High to Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))", gap: 20 }}>
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="tuula-card" style={{ padding: 14, height: 360 }}>
                  <div className="skeleton" style={{ height: 180, marginBottom: 14 }} />
                  <div className="skeleton" style={{ height: 22, width: "60%", marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 16, width: "85%", marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 14, width: "50%" }} />
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="tuula-card" style={{ padding: 44, textAlign: "center" }}>
              <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>No published listings match your search</h3>
              <p style={{ margin: "0 0 18px", color: "var(--text-secondary)", fontSize: 14 }}>
                Try another Kampala neighbourhood or clear your filters to see all available homes.
              </p>
              <button type="button" onClick={clearFilters} className="tuula-btn-primary">
                Show All Listings
              </button>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(min(285px, 100%), 1fr))",
                  gap: 20,
                }}
              >
                {listings.map((item) => (
                  <PropertyCard key={item.id} listing={item} />
                ))}
              </div>
              {(hasPrev || hasNext) && (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 26 }}>
                  <button type="button" disabled={!hasPrev} onClick={() => setPage((p) => Math.max(1, p - 1))} className="tuula-btn-secondary tuula-btn-sm">
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>Page {page}</span>
                  <button type="button" disabled={!hasNext} onClick={() => setPage((p) => p + 1)} className="tuula-btn-secondary tuula-btn-sm">
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Popular Kampala Neighbourhoods */}
        <section style={{ marginBottom: 38 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 800 }}>Popular Kampala Neighbourhoods</h2>
          <div className="tuula-scroll-row">
            {KAMPALA_AREAS.map((area) => {
              const active = neighbourhood.toLowerCase() === area.toLowerCase();
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => {
                    setNeighbourhood(active ? "" : area);
                    setPage(1);
                  }}
                  className={`tuula-pill ${active ? "tuula-pill-active" : ""}`}
                >
                  <MapPin size={13} /> {area}
                </button>
              );
            })}
          </div>
        </section>

        {/* Verified Advertisers */}
        {verifiedAdvertisers.length > 0 && (
          <section style={{ marginBottom: 38 }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 800 }}>Verified Advertisers on Tuula</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(270px, 100%), 1fr))", gap: 14 }}>
              {verifiedAdvertisers.map((adv) => {
                const initials = adv.display_name
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <Link
                    key={adv.user_id}
                    href={adv.public_profile_path}
                    className="tuula-card tuula-card-hover"
                    style={{
                      padding: 16,
                      textDecoration: "none",
                      color: "inherit",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 9999,
                          background: "linear-gradient(135deg, #102A56 0%, #1677FF 100%)",
                          color: "#FFFFFF",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: 13,
                          flexShrink: 0,
                        }}
                      >
                        {initials}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {adv.display_name}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {adv.active_listings_count} active listing{adv.active_listings_count === 1 ? "" : "s"}
                        </div>
                      </div>
                    </div>
                    <TrustBadge kind={inferTrustBadge(adv.verification)} label={adv.verification.label} compact />
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* For Tenants & For Businesses Cards */}
        <section
          id="for-businesses"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",
            gap: 20,
            marginBottom: 38,
          }}
        >
          <div
            className="tuula-card"
            style={{
              position: "relative",
              overflow: "hidden",
              minHeight: 280,
              backgroundImage: "url(/images/kampala-bedsitter.jpg)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "flex-end",
              border: "none",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(16,42,86,0.35) 0%, rgba(16,42,86,0.95) 85%)" }} />
            <div style={{ position: "relative", padding: 26 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.06em", color: "#00BCEB" }}>
                FOR TENANTS
              </span>
              <h3 style={{ margin: "6px 0 8px", fontSize: 22, fontWeight: 800 }}>Rent with clarity &amp; protection</h3>
              <ul style={{ margin: "0 0 16px", paddingLeft: 18, fontSize: 13, lineHeight: 1.65, color: "#E2ECF8" }}>
                <li>Verify who is advertising before paying any viewing or deposit fee</li>
                <li>Track applications, agreements, rent balances &amp; receipts online</li>
                <li>Report suspicious or occupied listings with one click</li>
              </ul>
              <Link href="/tenant" className="tuula-btn-primary">Open Tenant Workspace</Link>
            </div>
          </div>

          <div
            className="tuula-card"
            style={{
              position: "relative",
              overflow: "hidden",
              minHeight: 280,
              backgroundImage: "url(/images/house-compound.jpg)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "flex-end",
              border: "none",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(16,42,86,0.35) 0%, rgba(11,29,61,0.96) 85%)" }} />
            <div style={{ position: "relative", padding: 26 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.06em", color: "#FF8A24" }}>
                FOR LANDLORDS, MANAGERS &amp; AGENTS
              </span>
              <h3 style={{ margin: "6px 0 8px", fontSize: 22, fontWeight: 800 }}>Manage units, rent &amp; teams effortlessly</h3>
              <ul style={{ margin: "0 0 16px", paddingLeft: 18, fontSize: 13, lineHeight: 1.65, color: "#E2ECF8" }}>
                <li>Publish verified units and handle enquiries, viewings &amp; applications</li>
                <li>Record cash, bank, MTN MoMo &amp; Airtel Money payments with receipts</li>
                <li>Delegate scoped property access to managers, agents &amp; staff</li>
              </ul>
              <Link href="/business" className="tuula-btn-orange">Open Business Workspace</Link>
            </div>
          </div>
        </section>

        {/* Trust & Safety Assurance Banner */}
        <section
          style={{
            background: "linear-gradient(120deg, #102A56 0%, #153974 100%)",
            color: "#FFFFFF",
            borderRadius: "var(--radius-xl)",
            padding: "28px 24px",
            marginBottom: 34,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 20,
          }}
        >
          <div style={{ maxWidth: 680 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#00BCEB", fontSize: 12, fontWeight: 800, letterSpacing: "0.05em", marginBottom: 6 }}>
              <ShieldCheck size={16} /> TUULA TRUST &amp; SAFETY
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: 21, fontWeight: 800 }}>
              Clear verification — never misleading guarantees.
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "#CBD9EC", lineHeight: 1.6 }}>
              Every badge explicitly states whether Tuula checked the advertiser&apos;s identity, their authority to advertise, or the property itself. Always inspect a home and review written terms before paying a deposit.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <TrustBadge kind="identity_checked" />
            <TrustBadge kind="authority_checked" />
            <TrustBadge kind="property_checked" />
          </div>
        </section>

        {/* How Tuula Works */}
        <section id="how-it-works" className="tuula-card" style={{ padding: 26 }}>
          <h2 style={{ margin: "0 0 18px", fontSize: 20, fontWeight: 800 }}>How Tuula Works</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))", gap: 18 }}>
            {[
              ["1. Search & Compare", "Filter Kampala properties by neighbourhood, category, amenities, and UGX budget."],
              ["2. Check Advertiser Trust", "See whether the advertiser is the landlord, manager, or agent and what checks were completed."],
              ["3. View & Apply Safely", "Book viewing appointments and submit rental applications with private document storage."],
              ["4. Manage Your Tenancy", "Access agreements, rent schedules, ordinary receipts, and maintenance requests online."],
            ].map(([stepTitle, stepDesc]) => (
              <div key={stepTitle} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <CheckCircle2 size={20} style={{ color: "var(--brand-primary)", flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{stepTitle}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4, lineHeight: 1.55 }}>{stepDesc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
