"use client";

import { useState } from "react";
import Link from "next/link";
import { bffAuth } from "@/lib/api";
import { TuulaLogo } from "@/components/TuulaLogo";

export default function RegisterPage() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await bffAuth("/api/auth/register", {
        display_name: displayName,
        email: email.trim() || undefined,
        phone_number: phone.trim() || undefined,
        password,
      });
      window.location.href = "/workspace";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tuula-container" style={{ maxWidth: 480, padding: "44px 16px 72px" }}>
      <div className="tuula-card-elevated" style={{ padding: 32 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <TuulaLogo variant="auto" height={40} />
        </div>
        <h1 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, textAlign: "center" }}>Create your Tuula account</h1>
        <p className="tuula-muted" style={{ margin: "0 0 22px", fontSize: 13.5, textAlign: "center" }}>
          One account for tenants, landlords, property managers, and authorised agents.
        </p>

        {error && (
          <div role="alert" className="tuula-badge tuula-badge-danger" style={{ width: "100%", padding: "10px 12px", borderRadius: 10, marginBottom: 16, whiteSpace: "normal" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label htmlFor="displayName" className="tuula-label">Full Name</label>
            <input id="displayName" required className="tuula-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </div>
          <div>
            <label htmlFor="email" className="tuula-label">Email (optional if phone provided)</label>
            <input id="email" type="email" className="tuula-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label htmlFor="phone" className="tuula-label">Ugandan Phone Number (+256 / 07...)</label>
            <input id="phone" className="tuula-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0772123456" />
          </div>
          <div>
            <label htmlFor="password" className="tuula-label">Password (minimum 10 characters)</label>
            <input id="password" type="password" minLength={10} required className="tuula-input" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="tuula-btn-orange" style={{ marginTop: 4 }}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
          <p className="tuula-muted" style={{ margin: 0, fontSize: 11.5, textAlign: "center", lineHeight: 1.5 }}>
            By registering, you agree to Tuula&apos;s{" "}
            <Link href="/verification-and-terms" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
              Verification Rules, Terms &amp; Enforcement Policy
            </Link>
            . Fake or misleading listings result in immediate removal and permanent ban.
          </p>
        </form>

        <p className="tuula-muted" style={{ margin: "18px 0 0", fontSize: 13, textAlign: "center" }}>
          Already registered? <Link href="/login" style={{ color: "var(--brand-primary)", fontWeight: 700 }}>Log in</Link>
        </p>
      </div>
    </div>
  );
}
