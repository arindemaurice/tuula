"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Building2, LogOut, Moon, Sun, User } from "lucide-react";
import { apiFetch, getStoredTokens, setStoredTokens } from "@/lib/api";

export function Navbar() {
  const [dark, setDark] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(Boolean(getStoredTokens()));
    const savedTheme = localStorage.getItem("tuula_theme");
    if (savedTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      setDark(true);
    }
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute("data-theme", next ? "dark" : "light");
    localStorage.setItem("tuula_theme", next ? "dark" : "light");
  };

  const handleLogout = async () => {
    const tokens = getStoredTokens();
    if (tokens) {
      try {
        await apiFetch("/auth/logout/", {
          method: "POST",
          body: JSON.stringify({ refresh: tokens.refresh }),
        });
      } catch {
        // clear locally even if token already expired
      }
    }
    setStoredTokens(null);
    setLoggedIn(false);
    window.location.href = "/";
  };

  return (
    <header
      style={{
        background: "var(--bg-surface)",
        borderBottom: "1px solid var(--border-subtle)",
        position: "sticky",
        top: 0,
        zIndex: 40,
      }}
    >
      <div
        className="tuula-container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 68,
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "var(--text-primary)" }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "var(--brand-primary)",
              color: "var(--brand-on-primary)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
            }}
          >
            <Building2 size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, lineHeight: 1.1 }}>Tuula</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Smarter Renting. Better Living.</div>
          </div>
        </Link>

        <nav aria-label="Primary navigation" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Link href="/" className="tuula-btn-secondary" style={{ borderColor: "transparent" }}>
            Discover
          </Link>
          <Link href="/saved" className="tuula-btn-secondary" style={{ borderColor: "transparent" }}>
            Saved
          </Link>
          <Link href="/workspace" className="tuula-btn-secondary">
            Landlord &amp; Tenant Portal
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="tuula-btn-secondary"
            style={{ padding: "0 12px" }}
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {loggedIn ? (
            <button type="button" onClick={handleLogout} className="tuula-btn-secondary">
              <LogOut size={16} /> Log out
            </button>
          ) : (
            <>
              <Link href="/login" className="tuula-btn-secondary">
                <User size={16} /> Log in
              </Link>
              <Link href="/register" className="tuula-btn-primary">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
