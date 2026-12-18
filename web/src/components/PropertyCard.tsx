"use client";

import { useState } from "react";
import Link from "next/link";
import { Bath, BedDouble, Bookmark, Building2, Calendar, MapPin, Share2 } from "lucide-react";
import { ApiError, apiFetch, formatUGX, ListingItem, mediaUrl } from "@/lib/api";
import { TrustBadge, inferTrustBadge } from "@/components/TrustBadge";

const ROLE_LABELS: Record<string, string> = {
  landlord: "Property Owner",
  property_manager: "Property Manager",
  agent: "Authorised Agent",
};

export function PropertyCard({ listing }: { listing: ListingItem }) {
  const { advertiser } = listing;
  const coverKey = listing.media?.[0]?.storage_key;
  const coverSrc = coverKey ? mediaUrl(coverKey) : null;
  const [imgFailed, setImgFailed] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const initials = advertiser.display_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await apiFetch("/me/saved-listings/", { method: "POST", body: JSON.stringify({ listing: listing.id }) });
      setFeedback("Saved!");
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
    e.stopPropagation();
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

  const badgeKind = inferTrustBadge(advertiser.verification);

  return (
    <article
      className="tuula-card tuula-card-hover"
      style={{
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      {/* Clickable Cover Media */}
      <div style={{ position: "relative", aspectRatio: "16 / 10", overflow: "hidden", background: "var(--bg-surface-muted)" }}>
        <Link
          href={`/listings/${listing.id}`}
          aria-label={`View ${listing.headline}`}
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            alignItems: "center",
            justifyContent: "center",
            background:
              coverSrc && !imgFailed
                ? "var(--bg-surface-muted)"
                : "linear-gradient(135deg, #102A56 0%, #1677FF 100%)",
            textDecoration: "none",
            color: "#FFFFFF",
          }}
        >
          {coverSrc && !imgFailed ? (
            <img
              src={coverSrc}
              alt={listing.headline}
              loading="lazy"
              onError={() => setImgFailed(true)}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <div style={{ textAlign: "center", padding: 16 }}>
              <Building2 size={32} style={{ opacity: 0.9 }} />
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 6, textTransform: "capitalize" }}>
                {listing.property_type.replace("_", " ")} &bull; {listing.neighbourhood}
              </div>
            </div>
          )}
        </Link>

        {/* Bottom Subtle Image Scrim for crisp photo depth */}
        <div
          style={{
            position: "absolute",
            inset: "auto 0 0 0",
            height: 48,
            background: "linear-gradient(180deg, rgba(11,18,32,0) 0%, rgba(11,18,32,0.52) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Category Pill */}
        <span
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            background: "rgba(16, 42, 86, 0.88)",
            backdropFilter: "blur(6px)",
            color: "#FFFFFF",
            fontSize: 11,
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: 9999,
            textTransform: "capitalize",
            pointerEvents: "none",
          }}
        >
          {listing.property_type.replace("_", " ")}
        </span>

        {/* Photo count indicator */}
        {listing.media && listing.media.length > 1 && (
          <span
            style={{
              position: "absolute",
              bottom: 8,
              right: 10,
              background: "rgba(11, 18, 32, 0.72)",
              color: "#FFFFFF",
              fontSize: 11,
              fontWeight: 600,
              padding: "2px 8px",
              borderRadius: 9999,
              pointerEvents: "none",
            }}
          >
            {listing.media.length} photos
          </span>
        )}

        {/* Floating Save & Share */}
        <div style={{ position: "absolute", top: 10, right: 10, display: "flex", gap: 6 }}>
          <button
            type="button"
            onClick={handleSave}
            aria-label="Save property"
            title="Save property"
            style={{
              width: 34,
              height: 34,
              borderRadius: 9999,
              border: "none",
              background: "rgba(255,255,255,0.95)",
              color: "#102A56",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(11,18,32,0.18)",
            }}
          >
            <Bookmark size={15} />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share property"
            title="Share property"
            style={{
              width: 34,
              height: 34,
              borderRadius: 9999,
              border: "none",
              background: "rgba(255,255,255,0.95)",
              color: "#102A56",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(11,18,32,0.18)",
            }}
          >
            <Share2 size={15} />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div style={{ padding: "14px 15px 12px", display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <div className="money-tabular" style={{ fontSize: 19, fontWeight: 800, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)}
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)" }}>
              /{listing.rent_frequency}
            </span>
          </div>
          {feedback && (
            <span style={{ fontSize: 11, fontWeight: 700, color: "var(--brand-orange)" }}>{feedback}</span>
          )}
        </div>

        <Link href={`/listings/${listing.id}`} style={{ textDecoration: "none", color: "inherit" }}>
          <h3
            style={{
              margin: 0,
              fontSize: 15.5,
              fontWeight: 700,
              lineHeight: 1.32,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {listing.headline}
          </h3>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--text-secondary)" }}>
          <MapPin size={13} style={{ flexShrink: 0, color: "var(--brand-orange)" }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {listing.neighbourhood}, {listing.district}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            fontSize: 12,
            color: "var(--text-secondary)",
            marginTop: 2,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <BedDouble size={14} /> {listing.bedrooms} {listing.bedrooms === 1 ? "bed" : "beds"}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Bath size={14} /> {listing.bathrooms} {listing.bathrooms === 1 ? "bath" : "baths"}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Calendar size={13} /> {listing.available_from}
          </span>
        </div>
      </div>

      {/* Advertiser Strip */}
      <Link
        href={advertiser.public_profile_path}
        style={{
          padding: "10px 14px",
          background: "var(--bg-surface-muted)",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          textDecoration: "none",
          color: "var(--text-primary)",
          marginTop: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 9999,
              background: "linear-gradient(135deg, #102A56 0%, #1677FF 100%)",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: 10.5,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {advertiser.display_name}
            </div>
            <div style={{ fontSize: 10.5, color: "var(--text-secondary)" }}>
              {ROLE_LABELS[advertiser.advertiser_type] || "Advertiser"}
            </div>
          </div>
        </div>
        <TrustBadge kind={badgeKind} label={badgeKind === "needs_review" ? "Needs review" : undefined} compact />
      </Link>
    </article>
  );
}
