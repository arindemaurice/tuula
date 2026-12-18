"use client";

import { BadgeCheck, Clock, ShieldAlert, ShieldCheck, AlertTriangle } from "lucide-react";

export type TrustBadgeKind =
  | "identity_checked"
  | "authority_checked"
  | "property_checked"
  | "pending"
  | "needs_review"
  | "stale";

interface TrustBadgeProps {
  kind: TrustBadgeKind;
  label?: string;
  compact?: boolean;
  title?: string;
}

const CONFIG: Record<
  TrustBadgeKind,
  { defaultLabel: string; className: string; Icon: typeof BadgeCheck; description: string }
> = {
  identity_checked: {
    defaultLabel: "Identity checked",
    className: "tuula-badge tuula-badge-success",
    Icon: BadgeCheck,
    description: "Advertiser contact and identity details checked by Tuula. Does not independently guarantee legal land ownership.",
  },
  authority_checked: {
    defaultLabel: "Authority checked",
    className: "tuula-badge tuula-badge-info",
    Icon: ShieldCheck,
    description: "Supporting evidence confirms authority to advertise this property.",
  },
  property_checked: {
    defaultLabel: "Property checked",
    className: "tuula-badge tuula-badge-success",
    Icon: ShieldCheck,
    description: "Available records support the property's existence and advertised details.",
  },
  pending: {
    defaultLabel: "Pending review",
    className: "tuula-badge tuula-badge-warning",
    Icon: Clock,
    description: "Verification submission is awaiting review by Tuula Trust & Safety.",
  },
  needs_review: {
    defaultLabel: "Needs review",
    className: "tuula-badge tuula-badge-warning",
    Icon: ShieldAlert,
    description: "Verification is incomplete or requires updated evidence before being marked checked.",
  },
  stale: {
    defaultLabel: "Needs reconfirmation",
    className: "tuula-badge tuula-badge-danger",
    Icon: AlertTriangle,
    description: "Availability has not been reconfirmed recently. Confirm with the advertiser before paying any fee.",
  },
};

export function inferTrustBadge(verification?: {
  is_verified?: boolean;
  label?: string;
  check_type?: string | null;
}): TrustBadgeKind {
  if (!verification?.is_verified) return "needs_review";
  const ct = (verification.check_type || "").toLowerCase();
  const lbl = (verification.label || "").toLowerCase();
  if (ct.includes("property") || lbl.includes("property")) return "property_checked";
  if (ct.includes("authority") || lbl.includes("authority")) return "authority_checked";
  return "identity_checked";
}

export function TrustBadge({ kind, label, compact = false, title }: TrustBadgeProps) {
  const cfg = CONFIG[kind];
  const Icon = cfg.Icon;
  return (
    <span
      className={cfg.className}
      title={title || cfg.description}
      style={{
        fontSize: compact ? 11 : 12,
        padding: compact ? "3px 8px" : "4px 10px",
      }}
    >
      <Icon size={compact ? 12 : 13} />
      <span>{label || cfg.defaultLabel}</span>
    </span>
  );
}
