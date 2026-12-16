"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, AuthTokens, setStoredTokens } from "@/lib/api";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ tokens: AuthTokens }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      setStoredTokens(res.tokens);
      window.location.href = "/workspace";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tuula-container" style={{ maxWidth: 440, paddingTop: 48 }}>
      <div className="tuula-card" style={{ padding: 28 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: 24 }}>Log in to Tuula</h1>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "var(--text-secondary)" }}>
          Use your email or Ugandan phone number (+256 / 07...).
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
            <label htmlFor="identifier" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Email or Phone
            </label>
            <input
              id="identifier"
              required
              className="tuula-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com or 0772123456"
            />
          </div>
          <div>
            <label htmlFor="password" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              className="tuula-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading} className="tuula-btn-primary">
            {loading ? "Signing in..." : "Log in"}
          </button>
        </form>

        <p style={{ margin: "18px 0 0", fontSize: 13, color: "var(--text-secondary)", textAlign: "center" }}>
          New to Tuula? <Link href="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
