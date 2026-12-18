import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@/styles/tokens.css";
import { Navbar } from "@/components/Navbar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Tuula — Smarter Renting. Better Living.",
  description: "Uganda's connected rental marketplace and property management ecosystem, starting in Kampala.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main style={{ minHeight: "calc(100vh - 220px)", paddingBottom: 64, width: "100%", maxWidth: "100%", overflowX: "clip" }}>{children}</main>
        <footer
          style={{
            background: "var(--brand-navy)",
            color: "#e2e8f0",
            padding: "40px 16px 28px",
            marginTop: 48,
          }}
        >
          <div
            className="tuula-container"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))",
              gap: 24,
              marginBottom: 28,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 20, color: "#ffffff" }}>Tuula</div>
              <div style={{ fontSize: 13, color: "var(--brand-cyan)", marginTop: 4 }}>
                Smarter Renting. Better Living.
              </div>
              <p style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.6, marginTop: 10 }}>
                Uganda-first rental ecosystem connecting tenants, landlords, property managers, and authorised agents.
              </p>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#ffffff", marginBottom: 10 }}>Marketplace</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
                <Link href="/#search" style={{ color: "#cbd5e1", textDecoration: "none" }}>Browse Kampala Rentals</Link>
                <Link href="/#categories" style={{ color: "#cbd5e1", textDecoration: "none" }}>Property Categories</Link>
                <Link href="/saved" style={{ color: "#cbd5e1", textDecoration: "none" }}>Saved Properties</Link>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#ffffff", marginBottom: 10 }}>Workspaces</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
                <Link href="/tenant" style={{ color: "#cbd5e1", textDecoration: "none" }}>Buyer / Tenant Portal</Link>
                <Link href="/business" style={{ color: "#cbd5e1", textDecoration: "none" }}>Business &amp; Landlord Portal</Link>
                <Link href="/admin" style={{ color: "#cbd5e1", textDecoration: "none" }}>Central Administration</Link>
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#ffffff", marginBottom: 10 }}>Trust &amp; Safety</div>
              <p style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
                Identity, advertising authority, and property checks are clearly distinguished. Report suspicious listings directly from any property page.
              </p>
            </div>
          </div>
          <div className="tuula-container" style={{ borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 18, fontSize: 12, color: "#94a3b8", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <span>&copy; {new Date().getFullYear()} Tuula Uganda. All rights reserved.</span>
            <span>Kampala &bull; Wakiso &bull; Entebbe &bull; Mukono</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
