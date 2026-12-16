"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Bath, BedDouble, Bookmark, Calendar, MapPin, Share2, ShieldAlert } from "lucide-react";
import { ApiError, apiFetch, formatUGX, ListingItem, mediaUrl } from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
  landlord: "Property Owner / Landlord",
  property_manager: "Property Manager",
  agent: "Authorised Agent",
};

export function PropertyCard({ listing }: { listing: ListingItem }) {
  const { advertiser } = listing;
  const coverKey = listing.media?.[0]?.storage_key;
  const coverSrc = coverKey ? mediaUrl(coverKey) : null;
  const [feedback, setFeedback] = useState<string | null>(null);

  const initials = advertiser.display_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async () => {
    try {
      await apiFetch("/me/saved-listings/", { method: "POST", body: JSON.stringify({ listing: listing.id }) });
      setFeedback("Saved");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setFeedback("Log in to save");
      } else {
        setFeedback("Already saved");
      }
    }
    setTimeout(() => setFeedback(null), 2200);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/listings/${listing.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.headline, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setFeedback("Link copied");
        setTimeout(() => setFeedback(null), 2200);
      }
    } catch {
      // cancelled
    }
  };

  return (
    <article className="tuula-card tuula-card-hover" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div
        style={{
          position: "relative",
          aspectRatio: "16 / 10",
          background: coverSrc
            ? `url(${coverSrc}) center/cover no-repeat`
            : "linear-gradient(135deg, #0e6b4e 0%, #183d2e 100%)",
          display: "flex",
          alignItems: "flex-end",
          padding: 12,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            background: "rgba(18, 28, 23, 0.8)",
            color: "#ffffff",
            fontSize: 11,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 9999,
            textTransform: "capitalize",
          }}
        >
          {listing.property_type.replace("_", " ")}
        </span>

        <div style={{ position: "absolute", top: 10, right: 10, display: "flex", gap: 6 }}>
          <button
            type="button"
            onClick={handleSave}
            aria-label="Save property"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9999,
              border: "none",
              background: "rgba(255,255,255,0.92)",
              color: "#121c17",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Bookmark size={16} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share property"
            style={{
              width: 36,
              height: 36,
              borderRadius: 9999,
              border: "none",
              background: "rgba(255,255,255,0.92)",
              color: "#121c17",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Share2 size={16} />
          </button>
        </div>

        {/* Advertiser Identity Strip */}
        <Link
          href={advertiser.public_profile_path}
          style={{
            width: "100%",
            background: "rgba(255, 255, 255, 0.95)",
            color: "#121c17",
            borderRadius: 12,
            padding: "8px 10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            textDecoration: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9999,
                background: "#0e6b4e",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: 12,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {advertiser.display_name}
              </div>
              <div style={{ fontSize: 11, color: "#4a5952" }}>
                {ROLE_LABELS[advertiser.advertiser_type] || "Advertiser"} &bull; {advertiser.active_listings_count} active
              </div>
            </div>
          </div>
          <span
            title={advertiser.verification.label}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              fontSize: 11,
              fontWeight: 600,
              padding: "3px 8px",
              borderRadius: 9999,
              background: advertiser.verification.is_verified ? "#e6f4ee" : "#fef3e2",
              color: advertiser.verification.is_verified ? "#0d5e43" : "#9a5b08",
              flexShrink: 0,
            }}
          >
            {advertiser.verification.is_verified ? <BadgeCheck size={13} /> : <ShieldAlert size={13} />}
            {advertiser.verification.is_verified ? "Identity checked" : "Needs review"}
          </span>
        </Link>
      </div>

      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 9, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div className="money-tabular" style={{ fontSize: 20, fontWeight: 700, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)}
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)" }}>
              /{listing.rent_frequency}
            </span>
          </div>
          {feedback && (
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--brand-accent)" }}>{feedback}</span>
          )}
        </div>

        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{listing.headline}</h3>

        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-secondary)" }}>
          <MapPin size={14} />
          <span>
            {listing.neighbourhood}, {listing.district}
          </span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 12, color: "var(--text-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <BedDouble size={14} /> {listing.bedrooms} bed
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Bath size={14} /> {listing.bathrooms} bath
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Calendar size={14} /> Avail {listing.available_from}
          </span>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 8 }}>
          <Link href={`/listings/${listing.id}`} className="tuula-btn-primary" style={{ width: "100%" }}>
            View Details &amp; Enquire
          </Link>
        </div>
      </div>
    </article>
  );
}
