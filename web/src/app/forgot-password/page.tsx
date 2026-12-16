"use client";

import { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ status: string }>("/auth/password-reset/request/", {
        method: "POST",
        body: JSON.stringify({ identifier }),
      });
      setNotice(res.status);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/auth/password-reset/confirm/", {
        method: "POST",
        body: JSON.stringify({ identifier, code, new_password: newPassword }),
      });
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    }
  };

  return (
    <div className="tuula-container" style={{ maxWidth: 440, paddingTop: 48 }}>
      <div className="tuula-card" style={{ padding: 28 }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 22 }}>Password Recovery</h1>
        {error && (
          <div role="alert" style={{ padding: 10, borderRadius: 8, background: "var(--status-danger-bg)", color: "var(--status-danger-fg)", fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}
        {notice && (
          <div style={{ padding: 10, borderRadius: 8, background: "var(--status-info-bg)", color: "var(--status-info-fg)", fontSize: 13, marginBottom: 14 }}>
            {notice}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequest} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              required
              className="tuula-input"
              placeholder="Email or Ugandan phone"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <button type="submit" className="tuula-btn-primary">
              Request Reset Code
            </button>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input required className="tuula-input" placeholder="6-digit verification code" value={code} onChange={(e) => setCode(e.target.value)} />
            <input
              required
              type="password"
              minLength={10}
              className="tuula-input"
              placeholder="New password (min 10 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button type="submit" className="tuula-btn-primary">
              Reset Password
            </button>
          </form>
        )}

        {step === "done" && (
          <div>
            <p style={{ fontSize: 14 }}>Password updated and all prior sessions revoked.</p>
            <Link href="/login" className="tuula-btn-primary">
              Log in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
