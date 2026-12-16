import type { Metadata } from "next";
import "@/styles/tokens.css";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Tuula — Smarter Renting. Better Living.",
  description: "Uganda-first connected rental ecosystem for Kampala and beyond.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main style={{ minHeight: "calc(100vh - 140px)", paddingBottom: 48 }}>{children}</main>
        <footer
          style={{
            borderTop: "1px solid var(--border-subtle)",
            padding: "20px 16px",
            textAlign: "center",
            fontSize: 13,
            color: "var(--text-muted)",
          }}
        >
          Tuula &mdash; Smarter Renting. Better Living. &bull; Kampala, Uganda
        </footer>
      </body>
    </html>
  );
}
