"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  BedDouble,
  Building,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Home,
  Search,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { apiFetch, formatUGX, ListingItem, PaginatedResponse } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";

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

export default function DiscoveryPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [neighbourhood, setNeighbourhood] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [sort, setSort] = useState("newest");

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    if (neighbourhood.trim()) params.set("neighbourhood", neighbourhood.trim());
    if (propertyType) params.set("property_type", propertyType);
    if (minRent.trim()) params.set("min_rent", minRent.trim());
    if (maxRent.trim()) params.set("max_rent", maxRent.trim());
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
  }, [page, neighbourhood, propertyType, minRent, maxRent, sort]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const affordableListings = useMemo(() => listings.filter((l) => l.rent_amount <= 800000), [listings]);
  const premiumListings = useMemo(() => listings.filter((l) => l.rent_amount > 800000), [listings]);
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
      {/* Hero Section with Background Image & Overlay */}
      <section
        id="search"
        style={{
          position: "relative",
          backgroundImage: "url(/images/hero-kampala-apartment.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          padding: "56px 16px",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(110deg, rgba(15, 37, 68, 0.90) 0%, rgba(15, 37, 68, 0.72) 100%)",
          }}
        />
        <div className="tuula-container" style={{ position: "relative", zIndex: 2, color: "#ffffff" }}>
          <div style={{ maxWidth: 740 }}>
            <span
              style={{
                display: "inline-block",
                padding: "4px 12px",
                borderRadius: 9999,
                background: "rgba(6, 182, 212, 0.2)",
                color: "var(--brand-cyan)",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 12,
              }}
            >
              UGANDA&apos;S CONNECTED RENTAL ECOSYSTEM
            </span>
            <h1 style={{ margin: "0 0 10px", fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 800, lineHeight: 1.15 }}>
              Find a place you&apos;ll love calling home.
            </h1>
            <p style={{ margin: "0 0 24px", fontSize: 16, color: "#e2e8f0", lineHeight: 1.5 }}>
              Discover available rooms, apartments and houses across Uganda.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              loadListings();
            }}
            className="tuula-card"
            style={{
              padding: 16,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))",
              gap: 10,
              alignItems: "end",
              color: "var(--text-primary)",
            }}
          >
            <div>
              <label htmlFor="hero-location" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Location / Neighbourhood
              </label>
              <input
                id="hero-location"
                className="tuula-input"
                placeholder="Ntinda, Bukoto, Kololo..."
                value={neighbourhood}
                onChange={(e) => setNeighbourhood(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="hero-category" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Property Category
              </label>
              <select
                id="hero-category"
                className="tuula-input"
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
              <label htmlFor="hero-min" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Min Rent (UGX)
              </label>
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
              <label htmlFor="hero-max" style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Max Rent (UGX)
              </label>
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
            <button type="submit" className="tuula-btn-primary">
              <Search size={16} /> Search Rentals
            </button>
          </form>
        </div>
      </section>

      <div className="tuula-container" style={{ paddingTop: 28 }}>
        {/* Marketplace Category Tiles */}
        <section id="categories" style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Browse by Property Category</h2>
            {propertyType && (
              <button type="button" onClick={() => { setPropertyType(""); setPage(1); }} className="tuula-pill">
                Clear category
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
                    minWidth: 132,
                    padding: "14px 12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                    background: active ? "var(--status-info-bg)" : "var(--bg-surface)",
                    color: active ? "var(--brand-primary)" : "var(--text-primary)",
                  }}
                >
                  <Icon size={22} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{cat.label}</span>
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

        {/* Featured & Published Listings */}
        <section style={{ marginBottom: 34 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
              {loading ? "Loading Kampala Listings..." : `Featured & Available Properties (${count})`}
            </h2>
            <select
              aria-label="Sort listings"
              className="tuula-input"
              style={{ width: "auto", minWidth: 190 }}
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
            >
              <option value="newest">Recently Added</option>
              <option value="rent_asc">Rent: Low to High</option>
              <option value="rent_desc">Rent: High to Low</option>
            </select>
          </div>

          {loading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 20 }}>
              {[1, 2, 3].map((n) => (
                <div key={n} className="tuula-card" style={{ padding: 16, height: 350 }}>
                  <div className="skeleton" style={{ height: 185, marginBottom: 14 }} />
                  <div className="skeleton" style={{ height: 22, width: "65%", marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 16, width: "85%" }} />
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="tuula-card" style={{ padding: 40, textAlign: "center" }}>
              <h3 style={{ margin: "0 0 8px", fontSize: 18 }}>No published listings match your search</h3>
              <p style={{ margin: "0 0 18px", color: "var(--text-secondary)", fontSize: 14 }}>
                Try another Kampala neighbourhood or clear your filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setNeighbourhood("");
                  setPropertyType("");
                  setMinRent("");
                  setMaxRent("");
                  setPage(1);
                }}
                className="tuula-btn-primary"
              >
                Show All Listings
              </button>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))", gap: 20 }}>
                {listings.map((item) => (
                  <PropertyCard key={item.id} listing={item} />
                ))}
              </div>
              {(hasPrev || hasNext) && (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 12, marginTop: 24 }}>
                  <button type="button" disabled={!hasPrev} onClick={() => setPage((p) => Math.max(1, p - 1))} className="tuula-btn-secondary">
                    <ChevronLeft size={16} /> Previous
                  </button>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>Page {page}</span>
                  <button type="button" disabled={!hasNext} onClick={() => setPage((p) => p + 1)} className="tuula-btn-secondary">
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Popular Kampala Neighbourhoods */}
        <section style={{ marginBottom: 34 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 700 }}>Popular Kampala Neighbourhoods</h2>
          <div className="tuula-scroll-row">
            {KAMPALA_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => { setNeighbourhood(area); setPage(1); }}
                className={`tuula-pill ${neighbourhood.toLowerCase() === area.toLowerCase() ? "tuula-pill-active" : ""}`}
              >
                {area}
              </button>
            ))}
          </div>
        </section>

        {/* Affordable & Premium Slices (from real API data) */}
        {affordableListings.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 700 }}>Affordable Rentals (Up to UGX 800,000)</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(295px, 1fr))", gap: 20 }}>
              {affordableListings.slice(0, 3).map((item) => (
                <PropertyCard key={`aff-${item.id}`} listing={item} />
              ))}
            </div>
          </section>
        )}

        {premiumListings.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 700 }}>Premium Homes &amp; Apartments</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(295px, 1fr))", gap: 20 }}>
              {premiumListings.slice(0, 3).map((item) => (
                <PropertyCard key={`prem-${item.id}`} listing={item} />
              ))}
            </div>
          </section>
        )}

        {/* Verified Advertisers (real data) */}
        {verifiedAdvertisers.length > 0 && (
          <section style={{ marginBottom: 34 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 700 }}>Verified Advertisers on Tuula</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 14 }}>
              {verifiedAdvertisers.map((adv) => (
                <Link
                  key={adv.user_id}
                  href={adv.public_profile_path}
                  className="tuula-card"
                  style={{ padding: 16, textDecoration: "none", color: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{adv.display_name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {adv.active_listings_count} active listing{adv.active_listings_count === 1 ? "" : "s"}
                    </div>
                  </div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "var(--status-success-fg)", background: "var(--status-success-bg)", padding: "4px 10px", borderRadius: 9999 }}>
                    <BadgeCheck size={14} /> {adv.verification.label}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* How Tuula Works + Tenant & Landlord Benefits */}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(290px, 100%), 1fr))", gap: 20, marginBottom: 24 }}>
          <div
            className="tuula-card"
            style={{
              position: "relative",
              overflow: "hidden",
              minHeight: 260,
              backgroundImage: "url(/images/interior-modern.jpg)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              color: "#ffffff",
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,37,68,0.52) 0%, rgba(15,37,68,0.95) 100%)" }} />
            <div style={{ position: "relative", padding: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--brand-cyan)" }}>FOR TENANTS</div>
              <h3 style={{ margin: "6px 0 8px", fontSize: 22 }}>Rent with clarity &amp; protection</h3>
              <ul style={{ margin: "0 0 14px", paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: "#e2e8f0" }}>
                <li>Verify who is advertising before paying any viewing or deposit fee</li>
                <li>Track applications, agreements, rent schedules &amp; receipts in one place</li>
                <li>Report suspicious or non-existent listings with one click</li>
              </ul>
              <Link href="/tenant" className="tuula-btn-primary">Open Tenant Workspace</Link>
            </div>
          </div>

          <div
            className="tuula-card"
            style={{
              position: "relative",
              overflow: "hidden",
              minHeight: 260,
              backgroundImage: "url(/images/house-compound.jpg)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              color: "#ffffff",
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(15,37,68,0.52) 0%, rgba(15,37,68,0.95) 100%)" }} />
            <div style={{ position: "relative", padding: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--brand-cyan)" }}>FOR LANDLORDS, MANAGERS &amp; AGENTS</div>
              <h3 style={{ margin: "6px 0 8px", fontSize: 22 }}>Manage units, rent &amp; teams effortlessly</h3>
              <ul style={{ margin: "0 0 14px", paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: "#e2e8f0" }}>
                <li>Publish verified units, track enquiries, viewings &amp; applications</li>
                <li>Record cash, bank, or mobile-money payments with instant receipts</li>
                <li>Delegate scoped property access to managers, agents &amp; caretakers</li>
              </ul>
              <Link href="/business" className="tuula-btn-primary">Open Business Workspace</Link>
            </div>
          </div>
        </section>

        {/* How Tuula Works Strip */}
        <section className="tuula-card" style={{ padding: 24 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 20, fontWeight: 700 }}>How Tuula Works</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 16 }}>
            {[
              ["1. Search & Compare", "Filter Kampala properties by neighbourhood, UGX budget, and category."],
              ["2. Check Advertiser Trust", "See whether the advertiser is the landlord, manager, or agent and what checks were completed."],
              ["3. View & Apply Safely", "Book viewing appointments and submit rental applications with private document storage."],
              ["4. Manage Your Tenancy", "Access agreements, rent schedules, ordinary receipts, and maintenance requests online."],
            ].map(([stepTitle, stepDesc]) => (
              <div key={stepTitle} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <CheckCircle2 size={20} style={{ color: "var(--brand-primary)", flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{stepTitle}</div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4, lineHeight: 1.5 }}>{stepDesc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
