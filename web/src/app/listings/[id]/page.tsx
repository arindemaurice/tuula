"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bath,
  BedDouble,
  Bookmark,
  Building2,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FileCheck,
  Flag,
  MapPin,
  Maximize2,
  MessageSquare,
  Share2,
  Shield,
  ShieldCheck,
  Trees,
  Wifi,
  X,
  Zap,
  ZoomIn,
} from "lucide-react";
import { ApiError, apiFetch, formatUGX, ListingItem, mediaUrl } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";
import { TrustBadge, inferTrustBadge } from "@/components/TrustBadge";

const REPORT_REASONS = [
  { code: "property-does-not-exist", label: "Property does not exist" },
  { code: "advertiser-not-authorised", label: "Advertiser is not authorised" },
  { code: "misleading-rent-or-deposit", label: "Incorrect or misleading rent or deposit" },
  { code: "already-occupied-or-unavailable", label: "Property is already occupied or unavailable" },
  { code: "duplicate-or-copied-listing", label: "Duplicate or copied listing" },
  { code: "suspected-payment-fraud", label: "Suspected deposit or payment fraud" },
  { code: "fake-or-misleading-photos", label: "Fake or misleading photographs" },
  { code: "other-suspicious-activity", label: "Other suspicious activity" },
];

const ROLE_LABELS: Record<string, string> = {
  landlord: "Property Owner / Landlord",
  property_manager: "Property Manager",
  agent: "Authorised Agent",
};

const AMENITY_META: Record<string, { label: string; Icon: typeof Droplets }> = {
  water: { label: "NWSC Water", Icon: Droplets },
  yaka_prepaid: { label: "Prepaid Yaka Power", Icon: Zap },
  backup_power: { label: "Backup Power", Icon: Zap },
  security: { label: "24/7 Security", Icon: Shield },
  parking: { label: "Parking", Icon: Car },
  wifi: { label: "Wi-Fi Ready", Icon: Wifi },
  compound: { label: "Gated Compound", Icon: Trees },
};

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<ListingItem | null>(null);
  const [otherListings, setOtherListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const [actionTab, setActionTab] = useState<"enquire" | "viewing" | "apply">("enquire");
  const [notice, setNotice] = useState<{ kind: "info" | "success" | "error"; text: string } | null>(null);

  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [viewingDate, setViewingDate] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [occupantsCount, setOccupantsCount] = useState("1");
  const [appNotes, setAppNotes] = useState("");

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState("property-does-not-exist");
  const [reportDetails, setReportDetails] = useState("");
  const [reportRef, setReportRef] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => setAuthenticated(Boolean(d.authenticated)))
      .catch(() => setAuthenticated(false));

    apiFetch<ListingItem>(`/listings/${id}/`)
      .then(async (data) => {
        setListing(data);
        try {
          const prev: Array<{
            id: string;
            headline: string;
            neighbourhood: string;
            district: string;
            rent_amount: number;
            rent_frequency: string;
            image: string | null;
          }> = JSON.parse(localStorage.getItem("tuula_recently_viewed") || "[]");
          const next = [
            {
              id: data.id,
              headline: data.headline,
              neighbourhood: data.neighbourhood,
              district: data.district,
              rent_amount: data.rent_amount,
              rent_frequency: data.rent_frequency,
              image: data.media?.[0]?.storage_key || null,
            },
            ...prev.filter((p) => p.id !== data.id),
          ].slice(0, 6);
          localStorage.setItem("tuula_recently_viewed", JSON.stringify(next));
        } catch {
          // ignore
        }
        try {
          const adv = await apiFetch<{ listings: ListingItem[] }>(`/advertisers/${data.advertiser.user_id}/`);
          setOtherListings((adv.listings || []).filter((l) => l.id !== data.id).slice(0, 3));
        } catch {
          // ignore
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Listing unavailable."))
      .finally(() => setLoading(false));
  }, [id]);

  // Keyboard navigation for gallery / lightbox
  useEffect(() => {
    if (!lightboxOpen || !listing?.media?.length) return;
    const len = listing.media.length;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setZoomed(false);
      } else if (e.key === "ArrowRight") {
        setActiveImgIdx((i) => (i + 1) % len);
      } else if (e.key === "ArrowLeft") {
        setActiveImgIdx((i) => (i - 1 + len) % len);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, listing]);

  const handleApiAction = async (fn: () => Promise<void>) => {
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setNotice({ kind: "error", text: "Please log in or register to continue." });
      } else {
        setNotice({ kind: "error", text: err instanceof Error ? err.message : "Action failed." });
      }
    }
  };

  const sendEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    handleApiAction(async () => {
      await apiFetch(`/listings/${id}/enquiries/`, {
        method: "POST",
        body: JSON.stringify({ message: enquiryMsg }),
      });
      setEnquiryMsg("");
      setNotice({ kind: "success", text: "Enquiry sent to the authorised advertiser." });
    });
  };

  const requestViewing = (e: React.FormEvent) => {
    e.preventDefault();
    handleApiAction(async () => {
      await apiFetch(`/listings/${id}/viewings/`, {
        method: "POST",
        body: JSON.stringify({ proposed_at: new Date(viewingDate).toISOString() }),
      });
      setViewingDate("");
      setNotice({ kind: "success", text: "Viewing request submitted. Track it in your Tenant Portal." });
    });
  };

  const submitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    handleApiAction(async () => {
      await apiFetch(`/listings/${id}/applications/`, {
        method: "POST",
        body: JSON.stringify({
          preferred_move_in: moveInDate,
          occupants_count: Number(occupantsCount) || 1,
          notes: appNotes,
        }),
      });
      setAppNotes("");
      setNotice({ kind: "success", text: "Rental application submitted. Track status in your Tenant Portal." });
    });
  };

  const handleSave = () =>
    handleApiAction(async () => {
      await apiFetch("/me/saved-listings/", { method: "POST", body: JSON.stringify({ listing: id }) });
      setNotice({ kind: "success", text: "Saved to your shortlist." });
    });

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing?.headline || "Tuula Listing", url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice({ kind: "info", text: "Listing link copied to clipboard." });
      }
    } catch {
      // cancelled
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ reference_code: string }>(`/listings/${id}/reports/`, {
        method: "POST",
        body: JSON.stringify({ reason_code: reportReason, details: reportDetails }),
      });
      setReportRef(res.reference_code);
      setReportDetails("");
    } catch (err) {
      setNotice({ kind: "error", text: err instanceof Error ? err.message : "Could not submit report." });
    }
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 28 }}>
        <div className="skeleton" style={{ height: 420, marginBottom: 20 }} />
        <div className="tuula-grid tuula-grid-2">
          <div className="skeleton" style={{ height: 220 }} />
          <div className="skeleton" style={{ height: 220 }} />
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="tuula-container" style={{ paddingTop: 56, maxWidth: 540 }}>
        <div className="tuula-card" style={{ padding: 36, textAlign: "center" }}>
          <h2 style={{ marginTop: 0 }}>Listing unavailable</h2>
          <p className="tuula-muted">{error || "This listing could not be found."}</p>
          <Link href="/" className="tuula-btn-primary">Back to Discovery</Link>
        </div>
      </div>
    );
  }

  const { advertiser } = listing;
  const media = listing.media || [];
  const activeMedia = media[activeImgIdx];
  const badgeKind = inferTrustBadge(advertiser.verification);
  const initials = advertiser.display_name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || media.length < 2) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 40) setActiveImgIdx((i) => (i + 1) % media.length);
    if (diff < -40) setActiveImgIdx((i) => (i - 1 + media.length) % media.length);
    touchStartX.current = null;
  };

  return (
    <div className="tuula-container" style={{ paddingTop: 20, paddingBottom: 92 }}>
      {/* Breadcrumb & Quick Actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <Link href="/" style={{ fontSize: 13.5, color: "var(--brand-primary)", textDecoration: "none", fontWeight: 700 }}>
          &larr; Back to Kampala Listings
        </Link>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={handleSave} className="tuula-btn-secondary tuula-btn-sm">
            <Bookmark size={14} /> Save
          </button>
          <button type="button" onClick={handleShare} className="tuula-btn-secondary tuula-btn-sm">
            <Share2 size={14} /> Share
          </button>
        </div>
      </div>

      {/* Main Layout: Gallery + Details (Left) | Advertiser & Action Panel (Right) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(300px, 1fr)",
          gap: 22,
          alignItems: "start",
        }}
        className="tuula-listing-detail-grid"
      >
        <style>{`@media (max-width: 960px) { .tuula-listing-detail-grid { grid-template-columns: 1fr !important; } }`}</style>

        {/* Left Column */}
        <div style={{ display: "grid", gap: 20, minWidth: 0 }}>
          {/* Interactive Gallery Card */}
          <div className="tuula-card" style={{ padding: 14 }}>
            {media.length > 0 && activeMedia ? (
              <>
                <div
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                  style={{
                    position: "relative",
                    borderRadius: 12,
                    overflow: "hidden",
                    background: "#0B1220",
                    aspectRatio: "16 / 10",
                  }}
                >
                  <img
                    src={mediaUrl(activeMedia.storage_key)}
                    alt={activeMedia.caption || listing.headline}
                    onClick={() => setLightboxOpen(true)}
                    style={{ width: "100%", height: "100%", objectFit: "cover", cursor: "zoom-in", display: "block" }}
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Open fullscreen gallery"
                    style={{
                      position: "absolute",
                      top: 12,
                      right: 12,
                      background: "rgba(11,18,32,0.78)",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: 8,
                      padding: "6px 11px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    <Maximize2 size={14} /> Fullscreen
                  </button>
                  <span
                    style={{
                      position: "absolute",
                      bottom: 12,
                      right: 12,
                      background: "rgba(11,18,32,0.82)",
                      color: "#FFFFFF",
                      padding: "4px 10px",
                      borderRadius: 9999,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {activeImgIdx + 1} / {media.length}
                  </span>
                  {media.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveImgIdx((i) => (i - 1 + media.length) % media.length)}
                        aria-label="Previous photo"
                        style={{
                          position: "absolute",
                          left: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 40,
                          height: 40,
                          borderRadius: 9999,
                          border: "none",
                          background: "rgba(255,255,255,0.92)",
                          color: "#102A56",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveImgIdx((i) => (i + 1) % media.length)}
                        aria-label="Next photo"
                        style={{
                          position: "absolute",
                          right: 12,
                          top: "50%",
                          transform: "translateY(-50%)",
                          width: 40,
                          height: 40,
                          borderRadius: 9999,
                          border: "none",
                          background: "rgba(255,255,255,0.92)",
                          color: "#102A56",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <ChevronRight size={20} />
                      </button>
                    </>
                  )}
                </div>

                {activeMedia.caption && (
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 8 }}>{activeMedia.caption}</div>
                )}

                {media.length > 1 && (
                  <div className="tuula-scroll-row" style={{ marginTop: 10 }}>
                    {media.map((m, idx) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        aria-label={`View photo ${idx + 1}`}
                        style={{
                          padding: 0,
                          border: idx === activeImgIdx ? "2.5px solid var(--brand-primary)" : "1px solid var(--border-subtle)",
                          borderRadius: 8,
                          overflow: "hidden",
                          width: 92,
                          height: 62,
                          flexShrink: 0,
                          cursor: "pointer",
                          background: "var(--bg-surface-muted)",
                          opacity: idx === activeImgIdx ? 1 : 0.78,
                        }}
                      >
                        <img
                          src={mediaUrl(m.storage_key)}
                          alt={m.caption || `Photo ${idx + 1}`}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div
                style={{
                  aspectRatio: "16 / 9",
                  borderRadius: 12,
                  background: "linear-gradient(135deg, #102A56 0%, #1677FF 100%)",
                  color: "#FFFFFF",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Building2 size={42} />
                <div style={{ marginTop: 8, fontSize: 14, fontWeight: 600 }}>Photos not uploaded yet</div>
              </div>
            )}
          </div>

          {/* Property Details Card */}
          <div className="tuula-card" style={{ padding: 24, display: "grid", gap: 20 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: "var(--brand-primary)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {listing.property_type.replace("_", " ")} &bull; {listing.property_title}
                </span>
                <span className="tuula-badge tuula-badge-success">{listing.status}</span>
              </div>
              <h1 style={{ margin: "0 0 8px", fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 800, lineHeight: 1.2 }}>
                {listing.headline}
              </h1>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: 14 }}>
                <MapPin size={15} style={{ color: "var(--brand-orange)" }} />
                {listing.neighbourhood}, {listing.district}, Uganda
              </div>
            </div>

            {/* Key Specs Row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))",
                gap: 10,
              }}
            >
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg-surface-muted)" }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Monthly Rent</div>
                <div className="money-tabular" style={{ fontSize: 17, fontWeight: 800, color: "var(--brand-primary)", marginTop: 2 }}>
                  {formatUGX(listing.rent_amount)}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg-surface-muted)" }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Security Deposit</div>
                <div className="money-tabular" style={{ fontSize: 17, fontWeight: 800, marginTop: 2 }}>
                  {formatUGX(listing.deposit_amount)}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg-surface-muted)" }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Layout</div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4, display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><BedDouble size={15} /> {listing.bedrooms}</span>
                  <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><Bath size={15} /> {listing.bathrooms}</span>
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg-surface-muted)" }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600 }}>Available From</div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4, display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={14} /> {listing.available_from}
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 800 }}>About this property</h2>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.68, color: "var(--text-secondary)" }}>
                {listing.description || "Contact the authorised advertiser for full unit details and viewing schedule."}
              </p>
            </div>

            {/* Amenities & Utilities */}
            {listing.amenities && listing.amenities.length > 0 && (
              <div>
                <h2 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 800 }}>Amenities &amp; Utilities</h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {listing.amenities.map((am) => {
                    const meta = AMENITY_META[am];
                    const Icon = meta?.Icon || ShieldCheck;
                    return (
                      <span
                        key={am}
                        className="tuula-badge tuula-badge-neutral"
                        style={{ padding: "7px 12px", fontSize: 12.5, fontWeight: 600 }}
                      >
                        <Icon size={14} style={{ color: "var(--brand-primary)" }} />
                        {meta?.label || am.replace("_", " ")}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* House Rules */}
            {listing.house_rules && (
              <div>
                <h2 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800 }}>House Rules &amp; Terms</h2>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" }}>
                  {listing.house_rules}
                </p>
              </div>
            )}

            {/* Report Suspicious Listing */}
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 16 }}>
              <button
                type="button"
                onClick={() => setShowReportForm((s) => !s)}
                className="tuula-btn-danger tuula-btn-sm"
              >
                <Flag size={14} /> {showReportForm ? "Hide Report Form" : "Report Suspicious Listing"}
              </button>
              {reportRef && (
                <div className="tuula-badge tuula-badge-success" style={{ marginTop: 10, display: "inline-flex" }}>
                  Report submitted — Reference: {reportRef}
                </div>
              )}
              {showReportForm && (
                <form onSubmit={submitReport} style={{ marginTop: 14, display: "grid", gap: 10 }}>
                  <div>
                    <label htmlFor="report-reason" className="tuula-label">Reason for report</label>
                    <select id="report-reason" className="tuula-select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                      {REPORT_REASONS.map((r) => (
                        <option key={r.code} value={r.code}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="report-details" className="tuula-label">Details / evidence</label>
                    <textarea
                      id="report-details"
                      className="tuula-textarea"
                      placeholder="Describe what seems inaccurate or suspicious..."
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="tuula-btn-danger" style={{ justifySelf: "start" }}>
                    Submit Report to Trust &amp; Safety
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Advertiser Panel & Action Tabs */}
        <aside id="contact-panel" style={{ display: "grid", gap: 16, position: "sticky", top: 88 }}>
          {/* Advertiser Card */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", color: "var(--text-secondary)", marginBottom: 12 }}>
              RESPONSIBLE ADVERTISER
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 9999,
                  background: "linear-gradient(135deg, #102A56 0%, #1677FF 100%)",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: 16,
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{advertiser.display_name}</div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                  {ROLE_LABELS[advertiser.advertiser_type] || "Advertiser"} &bull; {advertiser.active_listings_count} active listing{advertiser.active_listings_count === 1 ? "" : "s"}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <TrustBadge kind={badgeKind} label={advertiser.verification.label} />
              <p style={{ margin: "8px 0 0", fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Tuula clearly separates identity checks, advertising authority checks, and property checks. Inspect before paying any deposit.
              </p>
            </div>

            <Link href={advertiser.public_profile_path} className="tuula-btn-secondary tuula-btn-sm" style={{ width: "100%" }}>
              View Advertiser Profile
            </Link>
          </div>

          {/* Interactive Contact / Viewing / Application Card */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 14 }}>
              {[
                { id: "enquire", label: "Enquire", Icon: MessageSquare },
                { id: "viewing", label: "Viewing", Icon: Calendar },
                { id: "apply", label: "Apply", Icon: FileCheck },
              ].map(({ id: tId, label, Icon }) => {
                const active = actionTab === tId;
                return (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => { setActionTab(tId as "enquire" | "viewing" | "apply"); setNotice(null); }}
                    className={active ? "tuula-btn-primary tuula-btn-sm" : "tuula-btn-secondary tuula-btn-sm"}
                    style={{ fontSize: 12.5, padding: "0 8px" }}
                  >
                    <Icon size={13} /> {label}
                  </button>
                );
              })}
            </div>

            {notice && (
              <div
                role="status"
                className={`tuula-badge ${
                  notice.kind === "success"
                    ? "tuula-badge-success"
                    : notice.kind === "error"
                      ? "tuula-badge-danger"
                      : "tuula-badge-info"
                }`}
                style={{ width: "100%", justifyContent: "flex-start", whiteSpace: "normal", padding: "10px 12px", borderRadius: 10, marginBottom: 12, fontWeight: 600 }}
              >
                {notice.text}
              </div>
            )}

            {!authenticated && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: "var(--brand-primary-soft)",
                  border: "1px solid var(--status-info-border)",
                  marginBottom: 12,
                  fontSize: 12.5,
                  color: "var(--text-primary)",
                }}
              >
                Sign in to send enquiries, book viewings, or apply.{" "}
                <Link href="/login" style={{ color: "var(--brand-primary)", fontWeight: 700 }}>Log in</Link> or{" "}
                <Link href="/register" style={{ color: "var(--brand-orange)", fontWeight: 700 }}>Register</Link>.
              </div>
            )}

            {actionTab === "enquire" && (
              <form onSubmit={sendEnquiry} style={{ display: "grid", gap: 10 }}>
                <label htmlFor="enq-msg" className="tuula-label">Message to advertiser</label>
                <textarea
                  id="enq-msg"
                  required
                  className="tuula-textarea"
                  placeholder="Hi, is this unit still available for viewing this week?"
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                />
                <button type="submit" className="tuula-btn-orange">
                  <MessageSquare size={15} /> Contact Advertiser
                </button>
              </form>
            )}

            {actionTab === "viewing" && (
              <form onSubmit={requestViewing} style={{ display: "grid", gap: 10 }}>
                <label htmlFor="view-dt" className="tuula-label">Preferred viewing date &amp; time</label>
                <input
                  id="view-dt"
                  type="datetime-local"
                  required
                  className="tuula-input"
                  value={viewingDate}
                  onChange={(e) => setViewingDate(e.target.value)}
                />
                <button type="submit" className="tuula-btn-primary">
                  <Calendar size={15} /> Request Viewing
                </button>
              </form>
            )}

            {actionTab === "apply" && (
              <form onSubmit={submitApplication} style={{ display: "grid", gap: 10 }}>
                <div className="tuula-form-row-2">
                  <div>
                    <label htmlFor="app-movein" className="tuula-label">Move-in Date</label>
                    <input id="app-movein" type="date" required className="tuula-input" value={moveInDate} onChange={(e) => setMoveInDate(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="app-occ" className="tuula-label">Occupants</label>
                    <input id="app-occ" type="number" min={1} max={15} required className="tuula-input" value={occupantsCount} onChange={(e) => setOccupantsCount(e.target.value)} />
                  </div>
                </div>
                <label htmlFor="app-notes" className="tuula-label">Notes for landlord / manager</label>
                <textarea id="app-notes" className="tuula-textarea" placeholder="Introduce yourself briefly..." value={appNotes} onChange={(e) => setAppNotes(e.target.value)} />
                <button type="submit" className="tuula-btn-orange">
                  <FileCheck size={15} /> Submit Application
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* More from Advertiser */}
      {otherListings.length > 0 && (
        <section style={{ marginTop: 36 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 800 }}>More from {advertiser.display_name}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(285px, 100%), 1fr))", gap: 18 }}>
            {otherListings.map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Mobile CTA Bar */}
      <div className="tuula-sticky-mobile-bar">
        <div>
          <div className="money-tabular" style={{ fontWeight: 800, fontSize: 15, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>per {listing.rent_frequency}</div>
        </div>
        <a href="#contact-panel" className="tuula-btn-orange tuula-btn-sm">
          Contact / Apply
        </a>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && activeMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen property photo viewer"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxOpen(false);
              setZoomed(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 120,
            background: "rgba(5, 10, 20, 0.94)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div style={{ position: "absolute", top: 16, right: 16, display: "flex", gap: 8 }}>
            <button type="button" onClick={() => setZoomed((z) => !z)} className="tuula-btn-secondary tuula-btn-sm" aria-label="Toggle zoom">
              <ZoomIn size={15} /> {zoomed ? "Fit" : "Zoom"}
            </button>
            <button type="button" onClick={() => { setLightboxOpen(false); setZoomed(false); }} className="tuula-btn-secondary tuula-btn-sm" aria-label="Close fullscreen">
              <X size={16} /> Close
            </button>
          </div>
          <img
            src={mediaUrl(activeMedia.storage_key)}
            alt={activeMedia.caption || listing.headline}
            onClick={() => setZoomed((z) => !z)}
            style={{
              maxWidth: zoomed ? "none" : "92vw",
              maxHeight: zoomed ? "none" : "82vh",
              transform: zoomed ? "scale(1.5)" : "none",
              transition: "transform 180ms ease",
              borderRadius: 8,
              cursor: zoomed ? "zoom-out" : "zoom-in",
            }}
          />
          {media.length > 1 && (
            <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14, color: "#FFFFFF" }}>
              <button type="button" onClick={() => setActiveImgIdx((i) => (i - 1 + media.length) % media.length)} className="tuula-btn-secondary tuula-btn-sm">
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{activeImgIdx + 1} / {media.length}</span>
              <button type="button" onClick={() => setActiveImgIdx((i) => (i + 1) % media.length)} className="tuula-btn-secondary tuula-btn-sm">
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
