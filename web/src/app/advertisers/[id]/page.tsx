"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch, ListingItem } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";

interface AdvertiserProfileResponse {
  user_id: string;
  display_name: string;
  bio: string;
  active_listings_count: number;
  listings: ListingItem[];
}

export default function AdvertiserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [profile, setProfile] = useState<AdvertiserProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<AdvertiserProfileResponse>(`/advertisers/${id}/`)
      .then(setProfile)
      .catch((err) => setError(err instanceof Error ? err.message : "Advertiser profile unavailable."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="tuula-container" style={{ paddingTop: 48 }}>
        <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
          <h2>Profile unavailable</h2>
          <p style={{ color: "var(--text-secondary)" }}>{error}</p>
          <Link href="/" className="tuula-btn-primary">
            Back to Discovery
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <Link href="/" style={{ fontSize: 14, color: "var(--brand-primary)", textDecoration: "none", fontWeight: 600 }}>
        &larr; Back to Discovery
      </Link>
      <section className="tuula-card" style={{ padding: 24, marginTop: 14, marginBottom: 24 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: 28 }}>{profile.display_name}</h1>
        <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
          {profile.active_listings_count} active published listing{profile.active_listings_count === 1 ? "" : "s"}
        </div>
        {profile.bio && <p style={{ marginTop: 12, color: "var(--text-secondary)" }}>{profile.bio}</p>}
      </section>

      <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Active Listings</h2>
      {profile.listings.length === 0 ? (
        <div className="tuula-card" style={{ padding: 32, textAlign: "center", color: "var(--text-secondary)" }}>
          No active listings right now.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 20 }}>
          {profile.listings.map((item) => (
            <PropertyCard key={item.id} listing={item} />
          ))}
        </div>
      )}
    </div>
  );
}
