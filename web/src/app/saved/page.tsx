"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { apiFetch, formatUGX, ListingItem } from "@/lib/api";

interface SavedItem {
  id: string;
  listing: string;
  listing_detail: ListingItem;
}

export default function SavedListingsPage() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ results: SavedItem[] }>("/me/saved-listings/");
      setItems(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Log in to view your saved listings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const removeSaved = async (listingId: string) => {
    await apiFetch(`/me/saved-listings/${listingId}/`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.listing !== listingId));
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 180 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tuula-container" style={{ maxWidth: 500, paddingTop: 48 }}>
        <div className="tuula-card" style={{ padding: 28, textAlign: "center" }}>
          <h2>Saved Listings</h2>
          <p style={{ color: "var(--text-secondary)" }}>{error}</p>
          <Link href="/login" className="tuula-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <h1 style={{ margin: "0 0 18px", fontSize: 26, display: "flex", alignItems: "center", gap: 8 }}>
        <Bookmark size={22} /> Saved Properties
      </h1>
      {items.length === 0 ? (
        <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
          <p style={{ color: "var(--text-secondary)" }}>No saved properties yet.</p>
          <Link href="/" className="tuula-btn-primary">
            Browse Kampala Listings
          </Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {items.map((item) => (
            <div key={item.id} className="tuula-card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="money-tabular" style={{ fontWeight: 700, color: "var(--brand-primary)" }}>
                {formatUGX(item.listing_detail.rent_amount)} / {item.listing_detail.rent_frequency}
              </div>
              <div style={{ fontWeight: 600 }}>{item.listing_detail.headline}</div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                {item.listing_detail.neighbourhood}, {item.listing_detail.district}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 8 }}>
                <Link href={`/listings/${item.listing}`} className="tuula-btn-primary" style={{ flex: 1 }}>
                  View
                </Link>
                <button
                  type="button"
                  onClick={() => removeSaved(item.listing)}
                  aria-label="Remove saved listing"
                  className="tuula-btn-secondary"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
