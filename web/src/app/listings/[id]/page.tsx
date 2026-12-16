"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Bookmark,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileCheck,
  Flag,
  MapPin,
  MessageSquare,
  Share2,
  ShieldAlert,
  X,
} from "lucide-react";
import { ApiError, apiFetch, formatUGX, ListingItem, mediaUrl } from "@/lib/api";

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

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<ListingItem | null>(null);
  const [otherListings, setOtherListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [actionTab, setActionTab] = useState<"enquire" | "viewing" | "apply">("enquire");
  const [notice, setNotice] = useState<string | null>(null);

  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [viewingDate, setViewingDate] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [occupantsCount, setOccupantsCount] = useState("1");
  const [appNotes, setAppNotes] = useState("");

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
          const adv = await apiFetch<{ listings: ListingItem[] }>(`/advertisers/${data.advertiser.user_id}/`);
          setOtherListings((adv.listings || []).filter((l) => l.id !== data.id).slice(0, 3));
        } catch {
          // ignore
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Listing unavailable."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApiAction = async (fn: () => Promise<void>) => {
    setNotice(null);
    try {
      await fn();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setNotice("Please log in or register to continue.");
      } else {
        setNotice(err instanceof Error ? err.message : "Action failed.");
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
      setNotice("Enquiry sent to the authorised advertiser.");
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
      setNotice("Viewing request submitted. Track it in your Portal.");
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
      setNotice("Rental application submitted. Upload documents or track status in your Portal.");
    });
  };

  const handleSave = () =>
    handleApiAction(async () => {
      await apiFetch("/me/saved-listings/", { method: "POST", body: JSON.stringify({ listing: id }) });
      setNotice("Saved to your shortlist.");
    });

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing?.headline || "Tuula Listing", url });
      } else {
        await navigator.clipboard.writeText(url);
        setNotice("Listing link copied to clipboard.");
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
      setNotice(err instanceof Error ? err.message : "Could not submit report.");
    }
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 340 }} />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="tuula-container" style={{ paddingTop: 48 }}>
        <div className="tuula-card" style={{ padding: 32, textAlign: "center" }}>
          <h2>Listing unavailable</h2>
          <p style={{ color: "var(--text-secondary)" }}>{error || "This listing could not be found."}</p>
          <Link href="/" className="tuula-btn-primary">
            Back to Discovery
          </Link>
        </div>
      </div>
    );
  }

  const { advertiser } = listing;

  return (
    <div className="tuula-container" style={{ paddingTop: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <Link href="/" style={{ fontSize: 14, color: "var(--brand-primary)", textDecoration: "none", fontWeight: 600 }}>
          &larr; Back to Kampala Listings
        </Link>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" onClick={handleSave} className="tuula-btn-secondary" style={{ minHeight: 38 }}>
            <Bookmark size={15} /> Save
          </button>
          <button type="button" onClick={handleShare} className="tuula-btn-secondary" style={{ minHeight: 38 }}>
            <Share2 size={15} /> Share
          </button>
        </div>
      </div>

      {/* Image Gallery */}
      {listing.media.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 16 }}>
          {listing.media.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              style={{ padding: 0, border: "none", background: "none", cursor: "pointer" }}
            >
              <img
                src={mediaUrl(m.storage_key)}
                alt={m.caption || listing.headline}
                style={{ width: "100%", height: 240, objectFit: "cover", borderRadius: 14, border: "1px solid var(--border-subtle)" }}
              />
            </button>
          ))}
        </div>
      )}

      {/* Full-Screen Lightbox */}
      {lightboxIdx !== null && listing.media[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(9, 15, 12, 0.92)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close full-screen viewer"
            style={{ position: "absolute", top: 20, right: 20, background: "#ffffff", border: "none", borderRadius: 9999, width: 40, height: 40, cursor: "pointer" }}
          >
            <X size={20} />
          </button>
          <button
            type="button"
            onClick={() => setLightboxIdx((lightboxIdx - 1 + listing.media.length) % listing.media.length)}
            aria-label="Previous photo"
            style={{ position: "absolute", left: 20, background: "#ffffff", border: "none", borderRadius: 9999, width: 40, height: 40, cursor: "pointer" }}
          >
            <ChevronLeft size={20} />
          </button>
          <img
            src={mediaUrl(listing.media[lightboxIdx].storage_key)}
            alt={listing.headline}
            style={{ maxWidth: "90vw", maxHeight: "85vh", borderRadius: 12, objectFit: "contain" }}
          />
          <button
            type="button"
            onClick={() => setLightboxIdx((lightboxIdx + 1) % listing.media.length)}
            aria-label="Next photo"
            style={{ position: "absolute", right: 20, background: "#ffffff", border: "none", borderRadius: 9999, width: 40, height: 40, cursor: "pointer" }}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
          gap: 24,
          marginTop: 18,
          alignItems: "start",
        }}
      >
        <section className="tuula-card" style={{ padding: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "var(--brand-accent)", textTransform: "uppercase" }}>
              {listing.property_type.replace("_", " ")} &bull; {listing.property_title}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 10px", borderRadius: 9999, background: "var(--status-success-bg)", color: "var(--status-success-fg)" }}>
              {listing.status}
            </span>
          </div>

          <h1 style={{ margin: "8px 0", fontSize: 28 }}>{listing.headline}</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: 14 }}>
            <MapPin size={16} />
            {listing.neighbourhood}, {listing.district}
          </div>

          <div className="money-tabular" style={{ marginTop: 16, fontSize: 26, fontWeight: 700, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)} / {listing.rent_frequency}
          </div>
          <div className="money-tabular" style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
            Security deposit: {formatUGX(listing.deposit_amount)} &bull; Available from {listing.available_from}
          </div>

          <div style={{ display: "flex", gap: 18, marginTop: 16, padding: "12px 0", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)", fontSize: 14 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <BedDouble size={16} /> <strong>{listing.bedrooms}</strong> Bedrooms
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Bath size={16} /> <strong>{listing.bathrooms}</strong> Bathrooms
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Calendar size={16} /> Move-in {listing.available_from}
            </span>
          </div>

          <h2 style={{ marginTop: 20, fontSize: 17 }}>Property Description</h2>
          <p style={{ lineHeight: 1.65, color: "var(--text-secondary)", whiteSpace: "pre-line" }}>{listing.description}</p>

          {listing.house_rules && (
            <>
              <h2 style={{ marginTop: 18, fontSize: 17 }}>House Rules</h2>
              <p style={{ lineHeight: 1.6, color: "var(--text-secondary)" }}>{listing.house_rules}</p>
            </>
          )}

          {listing.amenities.length > 0 && (
            <>
              <h2 style={{ marginTop: 20, fontSize: 17 }}>Amenities &amp; Facilities</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {listing.amenities.map((a) => (
                  <span key={a} style={{ padding: "5px 12px", borderRadius: 9999, background: "var(--bg-surface-muted)", fontSize: 13 }}>
                    {a.replace("_", " ")}
                  </span>
                ))}
              </div>
            </>
          )}

          {otherListings.length > 0 && (
            <div style={{ marginTop: 26, paddingTop: 18, borderTop: "1px solid var(--border-subtle)" }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 17 }}>Other Properties from {advertiser.display_name}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                {otherListings.map((ol) => (
                  <Link
                    key={ol.id}
                    href={`/listings/${ol.id}`}
                    style={{ padding: 12, borderRadius: 12, border: "1px solid var(--border-subtle)", textDecoration: "none", color: "inherit" }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{ol.headline}</div>
                    <div className="money-tabular" style={{ fontSize: 13, color: "var(--brand-primary)", fontWeight: 700, marginTop: 4 }}>
                      {formatUGX(ol.rent_amount)}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        <aside style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Advertiser Identity Panel */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.04em", marginBottom: 8 }}>
              RESPONSIBLE ADVERTISER
            </div>
            <div style={{ fontSize: 19, fontWeight: 700 }}>{advertiser.display_name}</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
              {ROLE_LABELS[advertiser.advertiser_type] || "Advertiser"} &bull; {advertiser.active_listings_count} active listing{advertiser.active_listings_count === 1 ? "" : "s"}
            </div>
            <div
              style={{
                marginTop: 12,
                padding: 10,
                borderRadius: 10,
                background: advertiser.verification.is_verified ? "var(--status-success-bg)" : "var(--status-warning-bg)",
                color: advertiser.verification.is_verified ? "var(--status-success-fg)" : "var(--status-warning-fg)",
                fontSize: 13,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {advertiser.verification.is_verified ? <BadgeCheck size={16} /> : <ShieldAlert size={16} />}
              <span>{advertiser.verification.label}</span>
            </div>
            <Link href={advertiser.public_profile_path} className="tuula-btn-secondary" style={{ width: "100%", marginTop: 12 }}>
              View Advertiser Profile
            </Link>
          </div>

          {/* Enquire / Request Viewing / Apply */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => setActionTab("enquire")}
                className={`tuula-pill ${actionTab === "enquire" ? "tuula-pill-active" : ""}`}
              >
                <MessageSquare size={14} /> Enquire
              </button>
              <button
                type="button"
                onClick={() => setActionTab("viewing")}
                className={`tuula-pill ${actionTab === "viewing" ? "tuula-pill-active" : ""}`}
              >
                <Calendar size={14} /> Viewing
              </button>
              <button
                type="button"
                onClick={() => setActionTab("apply")}
                className={`tuula-pill ${actionTab === "apply" ? "tuula-pill-active" : ""}`}
              >
                <FileCheck size={14} /> Apply
              </button>
            </div>

            {notice && (
              <div style={{ fontSize: 13, padding: 10, borderRadius: 8, background: "var(--status-info-bg)", color: "var(--status-info-fg)", marginBottom: 12 }}>
                {notice}
              </div>
            )}

            {!authenticated ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                  Sign in or create a free Tuula account to message {advertiser.display_name}, book a viewing, or submit an application.
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <Link href="/login" className="tuula-btn-primary" style={{ flex: 1 }}>
                    Log in
                  </Link>
                  <Link href="/register" className="tuula-btn-secondary" style={{ flex: 1 }}>
                    Register
                  </Link>
                </div>
              </div>
            ) : actionTab === "enquire" ? (
              <form onSubmit={sendEnquiry} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <textarea
                  required
                  rows={3}
                  className="tuula-input"
                  placeholder="Ask about water, security, photos, or lease terms..."
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                />
                <button type="submit" className="tuula-btn-primary">
                  Send Enquiry
                </button>
              </form>
            ) : actionTab === "viewing" ? (
              <form onSubmit={requestViewing} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Preferred Date &amp; Time</label>
                <input
                  required
                  type="datetime-local"
                  className="tuula-input"
                  value={viewingDate}
                  onChange={(e) => setViewingDate(e.target.value)}
                />
                <button type="submit" className="tuula-btn-primary">
                  Request Viewing
                </button>
              </form>
            ) : (
              <form onSubmit={submitApplication} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Preferred Move-in Date</label>
                <input
                  required
                  type="date"
                  className="tuula-input"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                />
                <label style={{ fontSize: 12, fontWeight: 600 }}>Number of Occupants</label>
                <input
                  required
                  type="number"
                  min={1}
                  className="tuula-input"
                  value={occupantsCount}
                  onChange={(e) => setOccupantsCount(e.target.value)}
                />
                <textarea
                  rows={2}
                  className="tuula-input"
                  placeholder="Optional introduction or notes..."
                  value={appNotes}
                  onChange={(e) => setAppNotes(e.target.value)}
                />
                <button type="submit" className="tuula-btn-primary">
                  Submit Rental Application
                </button>
              </form>
            )}
          </div>

          {/* Trust & Safety Report Listing */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <Flag size={16} /> Report Suspicious Listing
            </h2>
            <p style={{ margin: "0 0 12px", fontSize: 12, color: "var(--text-muted)" }}>
              Reports trigger human review and never expose your identity to the advertiser.
            </p>
            {reportRef ? (
              <div style={{ padding: 12, borderRadius: 8, background: "var(--status-success-bg)", color: "var(--status-success-fg)", fontSize: 13 }}>
                Report submitted. Reference: <strong>{reportRef}</strong>
              </div>
            ) : (
              <form onSubmit={submitReport} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <select className="tuula-input" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                  {REPORT_REASONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  className="tuula-input"
                  placeholder="Optional details..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                />
                <button type="submit" className="tuula-btn-secondary">
                  Submit Report
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
