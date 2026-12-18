"use client";

import Link from "next/link";
import { BadgeCheck, CheckCircle2, FileText, Gavel, ShieldAlert, ShieldCheck } from "lucide-react";

const VERIFICATION_STEPS = [
  {
    step: "1. Identity Verification",
    badge: "Identity checked",
    who: "All landlords, property managers, and agents",
    items: [
      "Submit your full legal name matching your government ID (National ID / Passport).",
      "Provide a verified Ugandan phone number (+256) and active email address.",
      "Ensure your account profile reflects the real person or registered business operating the listing.",
    ],
  },
  {
    step: "2. Authority to Advertise",
    badge: "Authority checked",
    who: "Property managers, agencies, and rental agents",
    items: [
      "Obtain a written, active PropertyManagementGrant from the verified property owner inside Tuula.",
      "Never advertise a unit you do not hold current written permission to market.",
      "Keep agency authorisation documents ready for moderator inspection if requested.",
    ],
  },
  {
    step: "3. Property Verification",
    badge: "Property checked",
    who: "Owners & authorised businesses seeking highest tenant trust",
    items: [
      "Upload clear, original, recent photographs of the actual rentable unit (no stolen or edited stock photos).",
      "Provide exact Kampala district, neighbourhood, unit code, monthly rent, security deposit, and utilities (Yaka/NWSC).",
      "Confirm the unit is genuinely vacant and available — never advertise occupied homes.",
    ],
  },
];

const STRICT_RULES = [
  "Every advertised property MUST physically exist and match the uploaded photos, location, rent, and deposit.",
  "No duplicate, copied, or misleading listings across unrelated accounts or fake unit codes.",
  "Disclose ALL mandatory fees upfront — no hidden viewing charges, bait-and-switch pricing, or deceptive deposits.",
  "Reconfirm listing availability promptly (recommended every 14 days). Unconfirmed or already-occupied units must be paused immediately.",
  "Do not demand advance rent or deposits before a tenant has had a fair opportunity to inspect the property and review written terms.",
  "Ordinary Tuula payment receipts are NOT official URA EFRIS fiscal receipts and must never be misrepresented as such.",
  "Tenancy terms, security deposit caps, and deductions must respect applicable Uganda law (including the Landlord and Tenant Act 2022) and protect personal data under the Data Protection and Privacy Act 2019 (PDPO).",
];

const ENFORCEMENT = [
  {
    level: "Tier 1 — Warning & Correction",
    color: "var(--status-warning-fg)",
    bg: "var(--status-warning-bg)",
    detail: "Minor inaccuracies or stale availability: listing marked Needs Review and hidden from prominence until corrected with proof.",
  },
  {
    level: "Tier 2 — Immediate Listing Suspension / Removal",
    color: "var(--brand-orange)",
    bg: "var(--brand-orange-soft)",
    detail: "Misleading pricing, already-occupied ads, unauthorised agent advertising, or copied photos: listing suspended/removed and verification badge revoked.",
  },
  {
    level: "Tier 3 — Account Suspension",
    color: "var(--status-danger-fg)",
    bg: "var(--status-danger-bg)",
    detail: "Repeated violations, ignoring moderator requests, or attempting to bypass moderation by re-posting removed listings: account suspended across all roles.",
  },
  {
    level: "Tier 4 — Permanent Ban & Evidence Preservation",
    color: "var(--status-danger-fg)",
    bg: "var(--status-danger-bg)",
    detail: "Fake properties, forged documents, impersonation, or deposit/payment fraud: permanent ban, audit-locked listing snapshots, blacklisting of violating identifiers from re-onboarding, and escalation/cooperation with relevant Ugandan authorities where required.",
  },
];

export default function VerificationAndTermsPage() {
  return (
    <div className="tuula-container" style={{ paddingTop: 32, paddingBottom: 64, maxWidth: 1000 }}>
      {/* Header Banner */}
      <div
        className="tuula-card"
        style={{
          padding: "32px 28px",
          marginBottom: 24,
          background: "linear-gradient(115deg, #0B1220 0%, #102A56 100%)",
          color: "#FFFFFF",
          border: "none",
        }}
      >
        <span className="tuula-badge" style={{ background: "rgba(255,138,36,0.2)", color: "#FFAA5E", border: "1px solid rgba(255,138,36,0.35)", marginBottom: 10 }}>
          STRICT TRUST &amp; SAFETY POLICY
        </span>
        <h1 style={{ margin: "0 0 10px", fontSize: "clamp(24px, 3.6vw, 34px)", fontWeight: 900, lineHeight: 1.15 }}>
          Property Verification, Terms &amp; Enforcement Policy
        </h1>
        <p style={{ margin: 0, fontSize: 14.5, color: "#D6E2F2", lineHeight: 1.6, maxWidth: 740 }}>
          Tuula exists to eliminate fake listings, unauthorised brokers, and rental fraud in Uganda. Every owner, manager, and agent publishing on Tuula is strictly bound by these verification rules and terms.
        </p>
      </div>

      {/* Section 1: How to Get Verified */}
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 21, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
          <BadgeCheck size={22} style={{ color: "var(--status-success-fg)" }} /> How to Get Your Property &amp; Account Verified
        </h2>
        <div className="tuula-grid tuula-grid-3">
          {VERIFICATION_STEPS.map((s) => (
            <div key={s.step} className="tuula-card" style={{ padding: 20, display: "grid", gap: 10, alignContent: "start" }}>
              <span className="tuula-badge tuula-badge-success" style={{ justifySelf: "start" }}>{s.badge}</span>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{s.step}</h3>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>{s.who}</div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: "var(--text-secondary)" }}>
                {s.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="tuula-card" style={{ padding: 16, marginTop: 14, display: "flex", gap: 10, alignItems: "flex-start", borderLeft: "4px solid var(--brand-primary)" }}>
          <ShieldCheck size={18} style={{ color: "var(--brand-primary)", flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            <strong>Important distinction:</strong> Verification confirms what Tuula actually checked (Identity, Authority to Advertise, or Property Details). It does <em>not</em> constitute a government guarantee of legal land ownership. Moderators issue badges via the audited Central Administration review queue after evidence checks.
          </div>
        </div>
      </section>

      {/* Section 2: Strict Terms & Conditions */}
      <section className="tuula-card" style={{ padding: 24, marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
          <FileText size={20} style={{ color: "var(--brand-primary)" }} /> Strict Terms &amp; Conditions for Advertisers
        </h2>
        <p className="tuula-muted" style={{ margin: "0 0 14px", fontSize: 13.5 }}>
          By registering an account or publishing any listing on Tuula, you certify under strict penalty of account termination that:
        </p>
        <div style={{ display: "grid", gap: 10 }}>
          {STRICT_RULES.map((rule) => (
            <div key={rule} style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13.5, lineHeight: 1.55 }}>
              <CheckCircle2 size={17} style={{ color: "var(--brand-primary)", flexShrink: 0, marginTop: 2 }} />
              <span>{rule}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Repercussions & Enforcement Ladder */}
      <section style={{ marginBottom: 28 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
          <Gavel size={20} style={{ color: "var(--status-danger-fg)" }} /> Repercussions for Fake or Misleading Listings
        </h2>
        <p className="tuula-muted" style={{ margin: "0 0 14px", fontSize: 13.5 }}>
          Zero tolerance applies to fraudulent, non-existent, unauthorised, or deceptive listings. Every listing report preserves an immutable snapshot for Trust &amp; Safety review and audit logging:
        </p>
        <div className="tuula-grid tuula-grid-2">
          {ENFORCEMENT.map((e) => (
            <div key={e.level} className="tuula-card" style={{ padding: 18, borderLeft: `4px solid ${e.color}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span className="tuula-badge" style={{ background: e.bg, color: e.color }}>{e.level}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: "var(--text-secondary)" }}>{e.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Fair Appeals & Notice */}
      <section className="tuula-card" style={{ padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, background: "var(--bg-surface-muted)" }}>
        <div style={{ maxWidth: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 14, marginBottom: 4 }}>
            <ShieldAlert size={16} style={{ color: "var(--brand-orange)" }} /> Fair Review &amp; Appeals
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            A report is an allegation, not automatic proof. Moderators review preserved snapshots and evidence before acting. Authorised advertisers may submit an appeal with supporting proof if they believe a moderation decision was made in error.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/business" className="tuula-btn-primary tuula-btn-sm">Open Business Workspace</Link>
          <Link href="/" className="tuula-btn-secondary tuula-btn-sm">Browse Listings</Link>
        </div>
      </section>
    </div>
  );
}
