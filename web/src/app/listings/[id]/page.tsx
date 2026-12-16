"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Bookmark, Flag, MapPin, MessageSquare, ShieldAlert } from "lucide-react";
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

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [listing, setListing] = useState<ListingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);

  const [enquiryMsg, setEnquiryMsg] = useState("");
  const [enquiryNotice, setEnquiryNotice] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [reportReason, setReportReason] = useState("property-does-not-exist");
  const [reportDetails, setReportDetails] = useState("");
  const [reportRef, setReportRef] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => setAuthenticated(Boolean(d.authenticated)))
      .catch(() => setAuthenticated(false));

    apiFetch<ListingItem>(`/listings/${id}/`)
      .then(setListing)
      .catch((err) => setError(err instanceof Error ? err.message : "Listing unavailable."))
      .finally(() => setLoading(false));
  }, [id]);

  const sendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryNotice(null);
    try {
      await apiFetch(`/listings/${id}/enquiries/`, {
        method: "POST",
        body: JSON.stringify({ message: enquiryMsg }),
      });
      setEnquiryMsg("");
      setEnquiryNotice("Enquiry sent to the authorised advertiser.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setEnquiryNotice("Please log in or register to send an enquiry.");
      } else {
        setEnquiryNotice(err instanceof Error ? err.message : "Could not send enquiry.");
      }
    }
  };

  const handleSaveListing = async () => {
    setSavedNotice(null);
    try {
      await apiFetch("/me/saved-listings/", {
        method: "POST",
        body: JSON.stringify({ listing: id }),
      });
      setSavedNotice("Saved to your shortlist.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setSavedNotice("Please log in to save listings.");
      } else {
        setSavedNotice(err instanceof Error ? err.message : "Already saved or unavailable.");
      }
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
      setEnquiryNotice(err instanceof Error ? err.message : "Could not submit report.");
    }
  };

  if (loading) {
    return (
      <div className="tuula-container" style={{ paddingTop: 32 }}>
        <div className="skeleton" style={{ height: 320 }} />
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
    <div className="tuula-container" style={{ paddingTop: 28 }}>
      <Link href="/" style={{ fontSize: 14, color: "var(--brand-primary)", textDecoration: "none", fontWeight: 600 }}>
        &larr; Back to Kampala Listings
      </Link>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          marginTop: 16,
          alignItems: "start",
        }}
      >
        <section className="tuula-card" style={{ padding: 24 }}>
          {listing.media.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 18 }}>
              {listing.media.map((m) => (
                <img
                  key={m.id}
                  src={mediaUrl(m.storage_key)}
                  alt={m.caption || listing.headline}
                  style={{ width: "100%", height: 200, objectFit: "cover", borderRadius: 12, border: "1px solid var(--border-subtle)" }}
                />
              ))}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--brand-accent)", textTransform: "uppercase" }}>
              {listing.property_type.replace("_", " ")}
            </div>
            <button type="button" onClick={handleSaveListing} className="tuula-btn-secondary" style={{ minHeight: 36, padding: "0 12px" }}>
              <Bookmark size={15} /> Save
            </button>
          </div>
          {savedNotice && (
            <div style={{ fontSize: 12, marginTop: 8, color: "var(--brand-primary)", fontWeight: 600 }}>{savedNotice}</div>
          )}

          <h1 style={{ margin: "6px 0 8px", fontSize: 26 }}>{listing.headline}</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", fontSize: 14 }}>
            <MapPin size={16} />
            {listing.neighbourhood}, {listing.district}
          </div>

          <div className="money-tabular" style={{ marginTop: 16, fontSize: 24, fontWeight: 700, color: "var(--brand-primary)" }}>
            {formatUGX(listing.rent_amount)} / {listing.rent_frequency}
          </div>
          <div className="money-tabular" style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
            Security deposit: {formatUGX(listing.deposit_amount)} &bull; Available from {listing.available_from}
          </div>

          <h2 style={{ marginTop: 24, fontSize: 17 }}>Description</h2>
          <p style={{ lineHeight: 1.6, color: "var(--text-secondary)" }}>{listing.description}</p>

          {listing.amenities.length > 0 && (
            <>
              <h2 style={{ marginTop: 20, fontSize: 17 }}>Amenities</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {listing.amenities.map((a) => (
                  <span
                    key={a}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 9999,
                      background: "var(--bg-surface-muted)",
                      fontSize: 13,
                    }}
                  >
                    {a}
                  </span>
                ))}
              </div>
            </>
          )}
        </section>

        <aside style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Advertiser Identity Panel */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}>
              RESPONSIBLE ADVERTISER
            </div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{advertiser.display_name}</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
              Role: {advertiser.advertiser_type.replace("_", " ")} &bull; {advertiser.active_listings_count} active listings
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
          </div>

          {/* Enquiry Form */}
          <div className="tuula-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 10px", fontSize: 17, display: "flex", alignItems: "center", gap: 8 }}>
              <MessageSquare size={18} /> Contact Advertiser
            </h2>
            {enquiryNotice && (
              <div style={{ fontSize: 13, padding: 10, borderRadius: 8, background: "var(--status-info-bg)", color: "var(--status-info-fg)", marginBottom: 12 }}>
                {enquiryNotice}
              </div>
            )}
            {!authenticated ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                  Sign in or create a free Tuula account to message {advertiser.display_name} and keep your contact details private.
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
            ) : (
              <form onSubmit={sendEnquiry} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <textarea
                  required
                  rows={3}
                  className="tuula-input"
                  placeholder="Ask about water, security, photos, or schedule a viewing..."
                  value={enquiryMsg}
                  onChange={(e) => setEnquiryMsg(e.target.value)}
                />
                <button type="submit" className="tuula-btn-primary">
                  Send Enquiry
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
              Do not include passwords, PINs, or sensitive payment credentials.
            </p>
            {reportRef ? (
              <div style={{ padding: 12, borderRadius: 8, background: "var(--status-success-bg)", color: "var(--status-success-fg)", fontSize: 13 }}>
                Report submitted. Reference: <strong>{reportRef}</strong>
              </div>
            ) : (
              <form onSubmit={submitReport} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <select
                  className="tuula-input"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                >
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
