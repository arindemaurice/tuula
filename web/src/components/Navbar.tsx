"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Briefcase, ChevronDown, Home, LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from "lucide-react";
import { apiFetch, bffAuth } from "@/lib/api";
import { useTheme } from "@/components/ThemeProvider";
import { TuulaLogo } from "@/components/TuulaLogo";

export function Navbar() {
  const { dark, toggleTheme } = useTheme();
  const [loggedIn, setLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Array<{ organisation_id: string; display_name: string; roles: string[] }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then(async (d) => {
        const authed = Boolean(d.authenticated);
        setLoggedIn(authed);
        if (authed) {
          try {
            const me = await apiFetch<{
              profile: { display_name: string };
              platform_roles: string[];
              workspaces?: Array<{ organisation_id: string; display_name: string; roles: string[] }>;
            }>("/me/");
            setDisplayName(me.profile.display_name);
            setWorkspaces(me.workspaces || []);
            setIsAdmin((me.platform_roles || []).some((r) => r === "moderator" || r === "platform_admin"));
            const notifs = await apiFetch<Array<{ read_at: string | null }>>("/notifications/");
            setUnreadCount(Array.isArray(notifs) ? notifs.filter((n) => !n.read_at).length : 0);
          } catch {
            // ignore
          }
        }
      })
      .catch(() => setLoggedIn(false));
  }, []);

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
        background: "var(--bg-header)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--border-subtle)",
        color: "var(--text-primary)",
        position: "sticky",
        top: 0,
        zIndex: 50,
        boxShadow: "var(--shadow-xs)",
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
        <Link href="/" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
          <TuulaLogo variant="auto" height={38} showTagline={true} />
        </Link>

        {/* Primary Desktop Links */}
        <nav
          aria-label="Primary navigation"
          className="tuula-desktop-only"
          style={{ display: "flex", alignItems: "center", gap: 4 }}
        >
          {[
            { href: "/", label: "Discover" },
            { href: "/#categories", label: "Categories" },
            { href: "/saved", label: "Saved" },
            { href: "/#how-it-works", label: "How it works" },
            { href: "/#for-businesses", label: "For businesses" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="tuula-btn-ghost tuula-btn-sm"
              style={{ fontWeight: 600, fontSize: 13.5 }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="tuula-desktop-only" style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          <Link href="/tenant" className="tuula-btn-secondary tuula-btn-sm" style={{ gap: 5 }}>
            <Home size={14} /> Tenant
          </Link>
          <Link href="/business" className="tuula-btn-secondary tuula-btn-sm" style={{ gap: 5 }}>
            <Briefcase size={14} /> Business
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="tuula-btn-sm"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                textDecoration: "none",
                background: "var(--status-danger-bg)",
                color: "var(--status-danger-fg)",
                border: "1px solid var(--status-danger-border)",
                fontWeight: 700,
              }}
            >
              <ShieldCheck size={14} /> Admin
            </Link>
          )}
          {loggedIn && (
            <Link
              href="/tenant?tab=account"
              aria-label="Notifications"
              className="tuula-btn-ghost"
              style={{ position: "relative", width: 36, height: 36, minHeight: 36, padding: 0 }}
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: 3,
                    right: 3,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 9999,
                    background: "var(--brand-orange)",
                    color: "#FFFFFF",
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
            title={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="tuula-btn-secondary"
            style={{ width: 36, height: 36, minHeight: 36, padding: 0 }}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {loggedIn ? (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                onClick={() => setSwitcherOpen((o) => !o)}
                className="tuula-btn-secondary tuula-btn-sm"
                aria-expanded={switcherOpen}
                aria-label="Account and workspace switcher"
                style={{ gap: 6 }}
              >
                <User size={14} />
                <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {displayName?.split(" ")[0] || "Account"}
                </span>
                <ChevronDown size={13} />
              </button>
              {switcherOpen && (
                <div
                  className="tuula-card-elevated"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 8px)",
                    width: 248,
                    padding: 10,
                    zIndex: 80,
                    display: "grid",
                    gap: 4,
                  }}
                >
                  <div style={{ padding: "6px 8px 8px", borderBottom: "1px solid var(--border-subtle)", marginBottom: 4 }}>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{displayName || "Tuula Member"}</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                      {workspaces.length > 0 ? `${workspaces.length} business org${workspaces.length > 1 ? "s" : ""}` : "Tenant account"}
                      {isAdmin ? " · Admin" : ""}
                    </div>
                  </div>
                  <Link href="/tenant" onClick={() => setSwitcherOpen(false)} className="tuula-btn-ghost tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                    <Home size={14} /> Tenant Portal
                  </Link>
                  <Link href="/business" onClick={() => setSwitcherOpen(false)} className="tuula-btn-ghost tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                    <Briefcase size={14} /> Business Workspace
                  </Link>
                  {isAdmin && (
                    <Link href="/admin" onClick={() => setSwitcherOpen(false)} className="tuula-btn-ghost tuula-btn-sm" style={{ justifyContent: "flex-start", color: "var(--status-danger-fg)" }}>
                      <ShieldCheck size={14} /> Central Administration
                    </Link>
                  )}
                  <Link href="/workspace" onClick={() => setSwitcherOpen(false)} className="tuula-btn-ghost tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                    All Workspaces
                  </Link>
                  <Link href="/verification-and-terms" onClick={() => setSwitcherOpen(false)} className="tuula-btn-ghost tuula-btn-sm" style={{ justifyContent: "flex-start" }}>
                    Verification &amp; Terms
                  </Link>
                  <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 4, paddingTop: 4 }}>
                    <button type="button" onClick={handleLogout} className="tuula-btn-ghost tuula-btn-sm" style={{ width: "100%", justifyContent: "flex-start", color: "var(--status-danger-fg)" }}>
                      <LogOut size={14} /> Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="tuula-btn-ghost tuula-btn-sm">
                <User size={14} /> Log in
              </Link>
              <Link href="/register" className="tuula-btn-orange tuula-btn-sm">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="tuula-mobile-only" style={{ gap: 6, alignItems: "center", flexShrink: 0 }}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="tuula-btn-secondary"
            style={{ width: 38, height: 38, minHeight: 38, padding: 0 }}
          >
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="tuula-btn-secondary"
            style={{ width: 38, height: 38, minHeight: 38, padding: 0 }}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {menuOpen && (
        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            background: "var(--bg-surface)",
            padding: "14px 14px 18px",
          }}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <Link href="/" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              Discover Rentals
            </Link>
            <Link href="/#categories" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              Property Categories
            </Link>
            <Link href="/saved" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              Saved Properties
            </Link>
            <Link href="/#how-it-works" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              How It Works
            </Link>
            <Link href="/verification-and-terms" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              Verification &amp; Terms
            </Link>
            <Link href="/tenant" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              <Home size={15} /> Tenant Workspace
            </Link>
            <Link href="/business" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary" style={{ justifyContent: "flex-start" }}>
              <Briefcase size={15} /> Business Workspace
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setMenuOpen(false)} className="tuula-btn-danger" style={{ justifyContent: "flex-start" }}>
                <ShieldCheck size={15} /> Central Administration
              </Link>
            )}
            {loggedIn ? (
              <button type="button" onClick={handleLogout} className="tuula-btn-secondary">
                <LogOut size={15} /> Log out
              </button>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="tuula-btn-secondary">Log in</Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="tuula-btn-orange">Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
