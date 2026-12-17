"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Bath, BedDouble, Bookmark, Building2, Calendar, MapPin, Share2, ShieldAlert } from "lucide-react";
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

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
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

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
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
      <div style={{ position: "relative", aspectRatio: "16 / 10", overflow: "hidden" }}>
        <Link
          href={`/listings/${listing.id}`}
          aria-label={`View ${listing.headline}`}
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            alignItems: "center",
            justifyContent: "center",
            background: coverSrc ? "var(--bg-surface-muted)" : "linear-gradient(135deg, #0f2544 0%, #1d63ed 100%)",
            textDecoration: "none",
            color: "#ffffff",
          }}
        >
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={listing.headline}
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <div style={{ textAlign: "center", padding: 16 }}>
              <Building2 size={34} style={{ opacity: 0.9 }} />
              <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6, textTransform: "capitalize", opacity: 0.9 }}>
                {listing.property_type.replace("_", " ")} &bull; {listing.neighbourhood}
              </div>
            </div>
          )}
        </Link>

        <span
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            background: "rgba(15, 37, 68, 0.86)",
            color: "#ffffff",
            fontSize: 11,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 9999,
            textTransform: "capitalize",
            pointerEvents: "none",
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
              background: "rgba(255,255,255,0.94)",
              color: "#0f2544",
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
              background: "rgba(255,255,255,0.94)",
              color: "#0f2544",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* Advertiser Strip */}
      <Link
        href={advertiser.public_profile_path}
        style={{
          padding: "10px 14px",
          background: "var(--bg-surface-muted)",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          textDecoration: "none",
          color: "var(--text-primary)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 9999,
              background: "var(--brand-navy)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 11,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {advertiser.display_name}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
              {ROLE_LABELS[advertiser.advertiser_type] || "Advertiser"}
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
            background: advertiser.verification.is_verified ? "var(--status-success-bg)" : "var(--status-warning-bg)",
            color: advertiser.verification.is_verified ? "var(--status-success-fg)" : "var(--status-warning-fg)",
            flexShrink: 0,
          }}
        >
          {advertiser.verification.is_verified ? <BadgeCheck size={13} /> : <ShieldAlert size={13} />}
          {advertiser.verification.is_verified ? "Identity checked" : "Needs review"}
        </span>
      </Link>

      <div style={{ padding: 15, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div className="money-tabular" style={{ fontSize: 19, fontWeight: 700, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)}
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)" }}>
              /{listing.rent_frequency}
            </span>
          </div>
          {feedback && (
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--brand-primary)" }}>{feedback}</span>
          )}
        </div>

        <Link href={`/listings/${listing.id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600, lineHeight: 1.3 }}>{listing.headline}</h3>
        </Link>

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
            <Calendar size={14} /> {listing.available_from}
          </span>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 8 }}>
          <Link href={`/listings/${listing.id}`} className="tuula-btn-primary" style={{ width: "100%" }}>
            View Property
          </Link>
        </div>
      </div>
    </article>
  );
}
