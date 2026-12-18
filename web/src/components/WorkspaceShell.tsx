"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { TuulaLogo } from "@/components/TuulaLogo";

export interface WorkspaceNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface WorkspaceShellProps {
  variant: "business" | "tenant" | "admin";
  workspaceLabel: string;
  workspaceSubtitle?: string;
  navItems: WorkspaceNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkspaceShell({
  variant,
  workspaceLabel,
  workspaceSubtitle,
  navItems,
  activeId,
  onSelect,
  sidebarFooter,
  children,
}: WorkspaceShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDarkRail = variant === "business" || variant === "admin";
  const activeItem = navItems.find((n) => n.id === activeId);

  useEffect(() => {
    try {
      localStorage.setItem("tuula_last_workspace", variant);
    } catch {
      // ignore storage errors
    }
  }, [variant]);

  return (
    <div style={{ width: "100%", maxWidth: "100%", overflowX: "clip" }}>
      {/* Mobile Workspace Switcher Bar */}
      <div className="tuula-ws-mobile-bar">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="tuula-btn-secondary tuula-btn-sm"
          aria-label="Open workspace menu"
        >
          <Menu size={16} />
          <span>{activeItem?.label || workspaceLabel}</span>
        </button>
        <span
          className="tuula-badge"
          style={{
            background:
              variant === "admin"
                ? "var(--status-danger-bg)"
                : variant === "business"
                  ? "var(--brand-primary-soft)"
                  : "var(--brand-cyan-soft)",
            color:
              variant === "admin"
                ? "var(--status-danger-fg)"
                : variant === "business"
                  ? "var(--brand-primary)"
                  : "var(--brand-cyan)",
          }}
        >
          {workspaceLabel}
        </span>
      </div>

      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(11, 18, 32, 0.55)",
            zIndex: 85,
          }}
        />
      )}

      <div className="tuula-ws-layout">
        <aside
          className={`tuula-ws-sidebar tuula-ws-sidebar-${variant} ${drawerOpen ? "tuula-ws-sidebar-open" : ""}`}
          aria-label={`${workspaceLabel} navigation`}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              padding: "4px 8px 14px",
              marginBottom: 8,
              borderBottom: isDarkRail
                ? "1px solid rgba(255,255,255,0.12)"
                : "1px solid var(--border-subtle)",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <Link href="/" style={{ textDecoration: "none", display: "inline-flex" }}>
                <TuulaLogo
                  variant={isDarkRail ? "dark" : "auto"}
                  height={28}
                  showTagline={false}
                />
              </Link>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  marginTop: 8,
                  color:
                    variant === "admin"
                      ? "#FF9438"
                      : variant === "business"
                        ? "#00BCEB"
                        : "var(--brand-primary)",
                }}
              >
                {workspaceLabel}
              </div>
              {workspaceSubtitle && (
                <div
                  style={{
                    fontSize: 12,
                    marginTop: 2,
                    color: isDarkRail ? "rgba(244,247,252,0.68)" : "var(--text-secondary)",
                    overflowWrap: "anywhere",
                  }}
                >
                  {workspaceSubtitle}
                </div>
              )}
            </div>
            {drawerOpen && (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close workspace menu"
                style={{
                  background: "transparent",
                  border: "none",
                  color: isDarkRail ? "#ffffff" : "var(--text-primary)",
                  cursor: "pointer",
                  padding: 4,
                }}
              >
                <X size={20} />
              </button>
            )}
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`tuula-ws-nav-item ${active ? "tuula-ws-nav-item-active" : ""}`}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <Icon size={17} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.label}
                    </span>
                  </span>
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span
                      style={{
                        minWidth: 20,
                        height: 20,
                        padding: "0 6px",
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: active
                          ? "rgba(255,255,255,0.22)"
                          : isDarkRail
                            ? "rgba(255,255,255,0.14)"
                            : "var(--bg-surface-muted)",
                        color: active
                          ? variant === "tenant"
                            ? "var(--brand-primary)"
                            : "#ffffff"
                          : isDarkRail
                            ? "#ffffff"
                            : "var(--text-secondary)",
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {sidebarFooter && (
            <div
              style={{
                marginTop: 14,
                paddingTop: 14,
                borderTop: isDarkRail
                  ? "1px solid rgba(255,255,255,0.12)"
                  : "1px solid var(--border-subtle)",
              }}
            >
              {sidebarFooter}
            </div>
          )}
        </aside>

        <div className="tuula-ws-main">{children}</div>
      </div>
    </div>
  );
}
