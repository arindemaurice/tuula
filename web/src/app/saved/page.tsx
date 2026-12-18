"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { apiFetch, formatUGX, ListingItem, mediaUrl, unwrapList } from "@/lib/api";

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
      const data = await apiFetch<SavedItem[] | { results?: SavedItem[] }>("/me/saved-listings/");
      setItems(unwrapList(data));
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
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tuula-container" style={{ maxWidth: 500, paddingTop: 56 }}>
        <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
          <Bookmark size={34} style={{ color: "var(--brand-orange)", margin: "0 auto 10px" }} />
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 8px" }}>Saved Properties</h1>
          <p className="tuula-muted" style={{ margin: "0 0 20px" }}>{error}</p>
          <Link href="/login" className="tuula-btn-primary">Log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="tuula-container" style={{ paddingTop: 30, paddingBottom: 48 }}>
      <h1 style={{ margin: "0 0 18px", fontSize: 26, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
        <Bookmark size={22} style={{ color: "var(--brand-orange)" }} /> Saved Properties ({items.length})
      </h1>
      {items.length === 0 ? (
        <div className="tuula-card" style={{ padding: 40, textAlign: "center" }}>
          <p className="tuula-muted" style={{ margin: "0 0 16px" }}>No saved properties yet. Tap the bookmark icon on any listing to save it here.</p>
          <Link href="/" className="tuula-btn-orange">Browse Kampala Listings</Link>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(285px, 100%), 1fr))", gap: 18 }}>
          {items.map((item) => {
            const d = item.listing_detail;
            const thumb = d.media?.[0]?.storage_key;
            return (
              <div key={item.id} className="tuula-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {thumb && (
                  <img src={mediaUrl(thumb)} alt={d.headline} style={{ width: "100%", height: 170, objectFit: "cover", display: "block" }} />
                )}
                <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                  <div className="money-tabular" style={{ fontWeight: 800, fontSize: 17, color: "var(--brand-primary)" }}>
                    {formatUGX(d.rent_amount)} / {d.rent_frequency}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{d.headline}</div>
                  <div className="tuula-muted" style={{ fontSize: 13 }}>{d.neighbourhood}, {d.district}</div>
                  <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 8 }}>
                    <Link href={`/listings/${item.listing}`} className="tuula-btn-primary tuula-btn-sm" style={{ flex: 1 }}>View Property</Link>
                    <button type="button" onClick={() => removeSaved(item.listing)} aria-label="Remove saved listing" className="tuula-btn-danger tuula-btn-sm">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
