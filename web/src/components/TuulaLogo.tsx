"use client";

import { useId } from "react";

interface TuulaLogoProps {
  variant?: "auto" | "light" | "dark";
  showTagline?: boolean;
  height?: number;
  iconOnly?: boolean;
}

/**
 * Official Tuula brand logo rendered as a crisp vector SVG so it stays razor-sharp
 * with zero white-box artifacts on both light and dark surfaces.
 *
 * - Navy house roof + 4 orange window panes (#FF8A24)
 * - Electric blue (#1677FF) skyscraper silhouette rising behind the roof
 * - Blue-to-cyan (#00BCEB) flowing swoosh
 * - Bold "Tuula" wordmark with orange location pin inside the final "a"
 * - Optional "Smarter Renting. Better Living." tagline with orange arc
 */
export function TuulaLogo({
  variant = "auto",
  showTagline = true,
  height = 38,
  iconOnly = false,
}: TuulaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradSky = `tuulaSky-${uid}`;
  const gradSwoosh = `tuulaSwoosh-${uid}`;

  // Use CSS custom properties for auto mode so the SVG swaps instantly with data-theme
  const wordmarkFill =
    variant === "dark" ? "#F4F7FC" : variant === "light" ? "#102A56" : "var(--text-primary, #102A56)";
  const roofFill =
    variant === "dark" ? "#E8F0FF" : variant === "light" ? "#102A56" : "var(--brand-logo-roof, #102A56)";
  const taglineFill =
    variant === "dark" ? "#00BCEB" : variant === "light" ? "#102A56" : "var(--text-secondary, #102A56)";
  const towerDarkFill =
    variant === "dark" ? "#0F4BB8" : "#102A56";

  if (iconOnly) {
    return (
      <svg
        width={height}
        height={height}
        viewBox="0 0 88 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Tuula"
        style={{ display: "block", flexShrink: 0 }}
      >
        <defs>
          <linearGradient id={gradSky} x1="20" y1="6" x2="72" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00BCEB" />
            <stop offset="100%" stopColor="#1677FF" />
          </linearGradient>
          <linearGradient id={gradSwoosh} x1="6" y1="74" x2="84" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#102A56" />
            <stop offset="55%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#00BCEB" />
          </linearGradient>
        </defs>
        {/* Skyscrapers rising behind the house */}
        <path d="M24 31V18L36 12V24L24 31Z" fill={`url(#${gradSky})`} />
        <path d="M39 24V8L52 2V30L39 24Z" fill={towerDarkFill} />
        <path d="M47 5L62 11V39L47 31V5Z" fill={`url(#${gradSky})`} />
        <path d="M64 20L76 26V48L64 41V20Z" fill="#1677FF" />
        {/* House roofline */}
        <path
          d="M6 48L44 22L82 48L77 52L44 30L11 52L6 48Z"
          fill={variant === "auto" ? "#1677FF" : roofFill}
        />
        {/* House pillars */}
        <rect x="19" y="47" width="5.5" height="20" rx="1" fill={variant === "auto" ? "#1677FF" : roofFill} />
        <rect x="63.5" y="47" width="5.5" height="14" rx="1" fill={variant === "auto" ? "#1677FF" : roofFill} />
        {/* 4 warm orange window panes */}
        <rect x="35" y="42" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="45.5" y="42" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="35" y="52.5" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="45.5" y="52.5" width="8" height="8" rx="1.2" fill="#FF8A24" />
        {/* Flowing blue-to-cyan swoosh */}
        <path
          d="M4 75C22 61 52 54 84 62C58 59 32 65 4 75Z"
          fill={`url(#${gradSwoosh})`}
        />
      </svg>
    );
  }

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.round(height * 0.2),
        lineHeight: 1,
        userSelect: "none",
      }}
    >
      <svg
        width={Math.round(height * 1.1)}
        height={height}
        viewBox="0 0 88 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ display: "block", flexShrink: 0 }}
      >
        <defs>
          <linearGradient id={gradSky} x1="20" y1="6" x2="72" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00BCEB" />
            <stop offset="100%" stopColor="#1677FF" />
          </linearGradient>
          <linearGradient id={gradSwoosh} x1="6" y1="74" x2="84" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={variant === "dark" ? "#1677FF" : "#102A56"} />
            <stop offset="55%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#00BCEB" />
          </linearGradient>
        </defs>
        <path d="M24 31V18L36 12V24L24 31Z" fill={`url(#${gradSky})`} />
        <path d="M39 24V8L52 2V30L39 24Z" fill={towerDarkFill} />
        <path d="M47 5L62 11V39L47 31V5Z" fill={`url(#${gradSky})`} />
        <path d="M64 20L76 26V48L64 41V20Z" fill="#1677FF" />
        <path d="M6 48L44 22L82 48L77 52L44 30L11 52L6 48Z" fill={variant === "dark" ? "#F4F7FC" : "#102A56"} />
        <rect x="19" y="47" width="5.5" height="20" rx="1" fill={variant === "dark" ? "#F4F7FC" : "#102A56"} />
        <rect x="63.5" y="47" width="5.5" height="14" rx="1" fill={variant === "dark" ? "#F4F7FC" : "#102A56"} />
        <rect x="35" y="42" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="45.5" y="42" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="35" y="52.5" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <rect x="45.5" y="52.5" width="8" height="8" rx="1.2" fill="#FF8A24" />
        <path d="M4 75C22 61 52 54 84 62C58 59 32 65 4 75Z" fill={`url(#${gradSwoosh})`} />
      </svg>

      <span style={{ display: "inline-flex", flexDirection: "column", justifyContent: "center" }}>
        <span
          style={{
            display: "inline-flex",
            alignItems: "baseline",
            fontWeight: 900,
            fontSize: Math.round(height * 0.62),
            letterSpacing: "-0.04em",
            lineHeight: 0.95,
            color: wordmarkFill,
          }}
        >
          <span>Tuul</span>
          <span style={{ position: "relative", display: "inline-block" }}>
            <span>a</span>
            {/* Signature orange location pin nestled inside the final "a" */}
            <svg
              width={Math.round(height * 0.25)}
              height={Math.round(height * 0.3)}
              viewBox="0 0 18 22"
              fill="none"
              aria-hidden="true"
              style={{
                position: "absolute",
                right: Math.round(height * 0.055),
                bottom: Math.round(height * 0.04),
                pointerEvents: "none",
              }}
            >
              <path
                d="M9 1C4.6 1 1 4.5 1 8.8C1 14.3 9 21 9 21C9 21 17 14.3 17 8.8C17 4.5 13.4 1 9 1Z"
                fill="#FF8A24"
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
              <circle cx="9" cy="8.6" r="3" fill="#FFFFFF" />
            </svg>
          </span>
        </span>
        {showTagline && (
          <span
            style={{
              fontSize: Math.max(9.5, Math.round(height * 0.24)),
              fontStyle: "italic",
              fontWeight: 600,
              color: taglineFill,
              letterSpacing: "-0.01em",
              marginTop: 2,
              whiteSpace: "nowrap",
              position: "relative",
              paddingBottom: 2,
            }}
          >
            Smarter Renting. Better Living.
            <svg
              width="52%"
              height="4"
              viewBox="0 0 100 8"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ position: "absolute", right: 2, bottom: -2, display: "block" }}
            >
              <path d="M0 7 Q50 -2 100 4 Q55 3 0 7Z" fill="#FF8A24" />
            </svg>
          </span>
        )}
      </span>
    </span>
  );
}
