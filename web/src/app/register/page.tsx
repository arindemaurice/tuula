"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, AuthTokens, setStoredTokens } from "@/lib/api";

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
      const res = await apiFetch<{ tokens: AuthTokens }>("/auth/register/", {
        method: "POST",
        body: JSON.stringify({
          display_name: displayName,
          email: email.trim() || undefined,
          phone_number: phone.trim() || undefined,
          password,
        }),
      });
      setStoredTokens(res.tokens);
      window.location.href = "/workspace";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tuula-container" style={{ maxWidth: 460, paddingTop: 40 }}>
      <div className="tuula-card" style={{ padding: 28 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>Create your Tuula account</h1>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "var(--text-secondary)" }}>
          One unified identity for tenants, landlords, property managers, and agents.
        </p>

        {error && (
          <div
            role="alert"
            style={{
              padding: 12,
              borderRadius: 8,
              background: "var(--status-danger-bg)",
              color: "var(--status-danger-fg)",
              fontSize: 13,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label htmlFor="displayName" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Full Name
            </label>
            <input
              id="displayName"
              required
              className="tuula-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="email" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Email (optional if phone provided)
            </label>
            <input
              id="email"
              type="email"
              className="tuula-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="phone" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Ugandan Phone Number (+256 / 07...)
            </label>
            <input
              id="phone"
              className="tuula-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0772123456"
            />
          </div>
          <div>
            <label htmlFor="password" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Password (minimum 10 characters)
            </label>
            <input
              id="password"
              type="password"
              minLength={10}
              required
              className="tuula-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading} className="tuula-btn-primary">
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p style={{ margin: "18px 0 0", fontSize: 13, color: "var(--text-secondary)", textAlign: "center" }}>
          Already registered? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
