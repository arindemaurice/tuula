"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Building2, LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from "lucide-react";
import { apiFetch, bffAuth } from "@/lib/api";

export function Navbar() {
  const [dark, setDark] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then(async (d) => {
        const authed = Boolean(d.authenticated);
        setLoggedIn(authed);
        if (authed) {
          try {
            const me = await apiFetch<{ platform_roles: string[] }>("/me/");
            setIsModerator(
              (me.platform_roles || []).some((r) => r === "moderator" || r === "platform_admin")
            );
            const notifs = await apiFetch<Array<{ read_at: string | null }>>("/notifications/");
            setUnreadCount(notifs.filter((n) => !n.read_at).length);
          } catch {
            // ignore
          }
        }
      })
      .catch(() => setLoggedIn(false));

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
    try {
      await bffAuth("/api/auth/logout");
    } catch {
      // ignore
    }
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
          gap: 12,
        }}
      >
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "var(--text-primary)" }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "var(--brand-primary)",
              color: "var(--brand-on-primary)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Building2 size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18, lineHeight: 1.1 }}>Tuula</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Smarter Renting. Better Living.</div>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="tuula-desktop-only" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/" className="tuula-btn-secondary" style={{ borderColor: "transparent" }}>
            Discover
          </Link>
          <Link href="/saved" className="tuula-btn-secondary" style={{ borderColor: "transparent" }}>
            Saved
          </Link>
          <Link href="/workspace" className="tuula-btn-secondary">
            Portal
          </Link>
          {isModerator && (
            <Link href="/moderation" className="tuula-btn-secondary">
              <ShieldCheck size={15} /> Admin
            </Link>
          )}
          {loggedIn && (
            <Link href="/workspace?tab=notifications" aria-label="Notifications" className="tuula-btn-secondary" style={{ position: "relative", padding: "0 12px" }}>
              <Bell size={17} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 6,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 9999,
                    background: "var(--brand-accent)",
                    color: "#ffffff",
                    fontSize: 10,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 4px",
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="tuula-btn-secondary"
            style={{ padding: "0 12px" }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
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

        <div className="tuula-mobile-only" style={{ gap: 8 }}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="tuula-btn-secondary"
            style={{ padding: "0 12px" }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="tuula-btn-secondary"
            style={{ padding: "0 12px" }}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="tuula-container" style={{ paddingBottom: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          <Link href="/" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">
            Discover Kampala Rentals
          </Link>
          <Link href="/saved" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">
            Saved Properties
          </Link>
          <Link href="/workspace" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">
            Landlord &amp; Tenant Portal
          </Link>
          {isModerator && (
            <Link href="/moderation" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">
              Trust &amp; Safety Admin
            </Link>
          )}
          {loggedIn ? (
            <button type="button" onClick={handleLogout} className="tuula-btn-secondary">
              Log out
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ flex: 1 }}>
                Log in
              </Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} className="tuula-btn-primary" style={{ flex: 1 }}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
