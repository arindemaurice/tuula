"use client";

import Link from "next/link";
import { BadgeCheck, BedDouble, Bath, MapPin, ShieldAlert } from "lucide-react";
import { formatUGX, ListingItem, mediaUrl } from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
  landlord: "Landlord",
  property_manager: "Property Manager",
  agent: "Rental Agent",
};

export function PropertyCard({ listing }: { listing: ListingItem }) {
  const { advertiser } = listing;
  const coverKey = listing.media?.[0]?.storage_key;
  const coverSrc = coverKey ? mediaUrl(coverKey) : null;
  const initials = advertiser.display_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="tuula-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div
        style={{
          position: "relative",
          aspectRatio: "16 / 10",
          background: coverSrc
            ? `url(${coverSrc}) center/cover no-repeat`
            : "linear-gradient(135deg, #0e6b4e 0%, #1b4332 100%)",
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
            background: "rgba(18, 28, 23, 0.78)",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 9999,
            textTransform: "capitalize",
          }}
        >
          {listing.property_type.replace("_", " ")}
        </span>

        {/* Advertiser Identity Strip attached to property visual */}
        <div
          style={{
            width: "100%",
            background: "rgba(255, 255, 255, 0.94)",
            color: "#121c17",
            borderRadius: 12,
            padding: "8px 10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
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
                fontSize: 13,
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
            {advertiser.verification.is_verified ? "Verified" : "Unverified"}
          </span>
        </div>
      </div>

      <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <div className="money-tabular" style={{ fontSize: 20, fontWeight: 700, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)}
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)" }}>
              /{listing.rent_frequency}
            </span>
          </div>
        </div>

        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{listing.headline}</h3>

        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-secondary)" }}>
          <MapPin size={15} />
          <span>
            {listing.neighbourhood}, {listing.district}
          </span>
        </div>

        <div style={{ display: "flex", gap: 14, fontSize: 13, color: "var(--text-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <BedDouble size={15} /> {listing.bedrooms} bed
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Bath size={15} /> {listing.bathrooms} bath
          </span>
        </div>

        <div style={{ marginTop: "auto", paddingTop: 8 }}>
          <Link href={`/listings/${listing.id}`} className="tuula-btn-primary" style={{ width: "100%" }}>
            View Property &amp; Enquire
          </Link>
        </div>
      </div>
    </article>
  );
}
