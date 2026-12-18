import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@/styles/tokens.css";
import { Navbar } from "@/components/Navbar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TuulaLogo } from "@/components/TuulaLogo";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Tuula — Smarter Renting. Better Living.",
  description: "Uganda's connected rental marketplace and property management ecosystem, launching in Kampala.",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('tuula_theme');var t=(s==='dark'||s==='light')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <Navbar />
          <main style={{ minHeight: "calc(100vh - 220px)", width: "100%", maxWidth: "100%", overflowX: "clip" }}>
            {children}
          </main>
          <footer
            style={{
              background: "#102A56",
              color: "#E2E8F0",
              padding: "48px 0 28px",
              marginTop: 56,
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div
              className="tuula-container"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(210px, 100%), 1fr))",
                gap: 28,
                marginBottom: 32,
              }}
            >
              <div>
                <Link href="/" style={{ textDecoration: "none", display: "inline-flex" }}>
                  <TuulaLogo variant="dark" height={38} />
                </Link>
                <p style={{ fontSize: 13, color: "#B8C7DC", lineHeight: 1.65, marginTop: 14, maxWidth: 280 }}>
                  A connected Ugandan rental ecosystem uniting tenants, landlords, property managers, and authorised agents.
                </p>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "#00BCEB", marginBottom: 12 }}>
                  Marketplace
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
                  <Link href="/#search" style={{ color: "#D6E0EE", textDecoration: "none" }}>Browse Kampala Rentals</Link>
                  <Link href="/#categories" style={{ color: "#D6E0EE", textDecoration: "none" }}>Property Categories</Link>
                  <Link href="/saved" style={{ color: "#D6E0EE", textDecoration: "none" }}>Saved Properties</Link>
                  <Link href="/#how-it-works" style={{ color: "#D6E0EE", textDecoration: "none" }}>How Tuula Works</Link>
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "#00BCEB", marginBottom: 12 }}>
                  Workspaces
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
                  <Link href="/tenant" style={{ color: "#D6E0EE", textDecoration: "none" }}>Tenant Portal</Link>
                  <Link href="/business" style={{ color: "#D6E0EE", textDecoration: "none" }}>Business &amp; Landlord Portal</Link>
                  <Link href="/workspace" style={{ color: "#D6E0EE", textDecoration: "none" }}>Switch Workspace</Link>
                  <Link href="/admin" style={{ color: "#D6E0EE", textDecoration: "none" }}>Central Administration</Link>
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "#FF8A24", marginBottom: 12 }}>
                  Trust &amp; Safety
                </div>
                <p style={{ fontSize: 13, color: "#B8C7DC", lineHeight: 1.65, margin: 0 }}>
                  Tuula separates identity checks, advertising authority checks, and property checks. Report suspicious or unavailable listings from any property page.
                </p>
                <Link href="/verification-and-terms" style={{ display: "inline-block", marginTop: 10, color: "#FFAA5E", fontSize: 13, fontWeight: 700, textDecoration: "none" }}>
                  Verification, Terms &amp; Enforcement &rarr;
                </Link>
              </div>
            </div>
            <div
              className="tuula-container"
              style={{
                borderTop: "1px solid rgba(255,255,255,0.12)",
                paddingTop: 18,
                fontSize: 12,
                color: "#9DB0CC",
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <span>&copy; {new Date().getFullYear()} Tuula Uganda. Smarter Renting. Better Living.</span>
              <span>Kampala &bull; Wakiso &bull; Entebbe &bull; Mukono</span>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
