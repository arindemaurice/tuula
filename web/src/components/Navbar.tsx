"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Briefcase, Building2, Home, LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from "lucide-react";
import { apiFetch, bffAuth } from "@/lib/api";

export function Navbar() {
  const [dark, setDark] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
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
            const me = await apiFetch<{ profile: { display_name: string }; platform_roles: string[] }>("/me/");
            setDisplayName(me.profile.display_name);
            setIsAdmin((me.platform_roles || []).some((r) => r === "moderator" || r === "platform_admin"));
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
        background: "var(--brand-navy)",
        color: "#ffffff",
        position: "sticky",
        top: 0,
        zIndex: 50,
        boxShadow: "0 2px 12px rgba(15, 37, 68, 0.18)",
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
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "#ffffff" }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: "var(--brand-primary)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Building2 size={20} />
          </span>
          <div>
            <div style={{ fontWeight: 700, fontSize: 19, lineHeight: 1.1 }}>Tuula</div>
            <div style={{ fontSize: 11, color: "var(--brand-cyan)" }}>Smarter Renting. Better Living.</div>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="tuula-desktop-only" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/" style={{ color: "#e2e8f0", textDecoration: "none", padding: "8px 12px", fontSize: 14, fontWeight: 600 }}>
            Discover
          </Link>
          <Link href="/#categories" style={{ color: "#e2e8f0", textDecoration: "none", padding: "8px 12px", fontSize: 14, fontWeight: 600 }}>
            Categories
          </Link>
          <Link href="/saved" style={{ color: "#e2e8f0", textDecoration: "none", padding: "8px 12px", fontSize: 14, fontWeight: 600 }}>
            Saved
          </Link>
          <Link
            href="/tenant"
            style={{ color: "#ffffff", textDecoration: "none", padding: "8px 12px", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.1)", borderRadius: 8 }}
          >
            <Home size={14} /> Tenant
          </Link>
          <Link
            href="/business"
            style={{ color: "#ffffff", textDecoration: "none", padding: "8px 12px", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.1)", borderRadius: 8 }}
          >
            <Briefcase size={14} /> Business
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              style={{ color: "#22d3ee", textDecoration: "none", padding: "8px 12px", fontSize: 13, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(6,182,212,0.15)", borderRadius: 8 }}
            >
              <ShieldCheck size={14} /> Admin
            </Link>
          )}
          {loggedIn && (
            <Link
              href="/tenant?tab=notifications"
              aria-label="Notifications"
              style={{ position: "relative", color: "#ffffff", padding: "8px 10px", display: "inline-flex", alignItems: "center" }}
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    right: 3,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 9999,
                    background: "var(--brand-cyan)",
                    color: "#0f2544",
                    fontSize: 10,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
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
            style={{ background: "rgba(255,255,255,0.12)", color: "#ffffff", border: "none", borderRadius: 8, width: 38, height: 38, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {loggedIn ? (
            <button
              type="button"
              onClick={handleLogout}
              title={displayName || "Account"}
              style={{ background: "rgba(255,255,255,0.14)", color: "#ffffff", border: "none", borderRadius: 8, height: 38, padding: "0 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <LogOut size={15} /> Log out
            </button>
          ) : (
            <>
              <Link href="/login" style={{ color: "#ffffff", textDecoration: "none", padding: "8px 12px", fontSize: 13, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <User size={15} /> Log in
              </Link>
              <Link href="/register" className="tuula-btn-primary" style={{ minHeight: 38, padding: "0 14px" }}>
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
            style={{ background: "rgba(255,255,255,0.14)", color: "#ffffff", border: "none", borderRadius: 8, width: 38, height: 38, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            style={{ background: "rgba(255,255,255,0.14)", color: "#ffffff", border: "none", borderRadius: 8, width: 38, height: 38, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="tuula-container" style={{ paddingBottom: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          <Link href="/" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Discover Rentals</Link>
          <Link href="/saved" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Saved Properties</Link>
          <Link href="/tenant" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Buyer / Tenant Portal</Link>
          <Link href="/business" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Business &amp; Landlord Portal</Link>
          {isAdmin && (
            <Link href="/admin" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Central Administration</Link>
          )}
          {loggedIn ? (
            <button type="button" onClick={handleLogout} className="tuula-btn-secondary">Log out</button>
          ) : (
            <div style={{ display: "flex", gap: 8 }}>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ flex: 1 }}>Log in</Link>
              <Link href="/register" onClick={() => setMenuOpen(false)} className="tuula-btn-primary" style={{ flex: 1 }}>Register</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
