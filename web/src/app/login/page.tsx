"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch, bffAuth } from "@/lib/api";
import { TuulaLogo } from "@/components/TuulaLogo";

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
      await bffAuth("/api/auth/login", { identifier, password });
      try {
        const me = await apiFetch<{ workspaces?: Array<unknown>; platform_roles?: string[] }>("/me/");
        const last = localStorage.getItem("tuula_last_workspace");
        const isAdmin = (me.platform_roles || []).some((r) => r === "platform_admin" || r === "moderator");
        const hasBiz = (me.workspaces || []).length > 0;
        if (last === "admin" && isAdmin) window.location.href = "/admin";
        else if (last === "business" && hasBiz) window.location.href = "/business";
        else if (last === "tenant") window.location.href = "/tenant";
        else if (!hasBiz && !isAdmin) window.location.href = "/tenant";
        else window.location.href = "/workspace";
      } catch {
        window.location.href = "/workspace";
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tuula-container" style={{ maxWidth: 460, padding: "52px 16px 72px" }}>
      <div className="tuula-card-elevated" style={{ padding: 32 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <TuulaLogo variant="auto" height={40} />
        </div>
        <h1 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 800, textAlign: "center" }}>Welcome back</h1>
        <p className="tuula-muted" style={{ margin: "0 0 22px", fontSize: 13.5, textAlign: "center" }}>
          Sign in with your email or Ugandan phone number (+256 / 07...).
        </p>

        {error && (
          <div role="alert" className="tuula-badge tuula-badge-danger" style={{ width: "100%", padding: "10px 12px", borderRadius: 10, marginBottom: 16, whiteSpace: "normal" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label htmlFor="identifier" className="tuula-label">Email or Phone</label>
            <input id="identifier" required className="tuula-input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="name@example.com or 0772123456" />
          </div>
          <div>
            <label htmlFor="password" className="tuula-label">Password</label>
            <input id="password" type="password" required className="tuula-input" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="tuula-btn-primary" style={{ marginTop: 4 }}>
            {loading ? "Signing in..." : "Log in to Tuula"}
          </button>
        </form>

        <p className="tuula-muted" style={{ margin: "18px 0 0", fontSize: 13, textAlign: "center" }}>
          <Link href="/forgot-password" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>Forgot password?</Link>
          {" "}&bull;{" "}
          <Link href="/register" style={{ color: "var(--brand-orange)", fontWeight: 700 }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
