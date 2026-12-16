# Tuula Navigation & Responsive Layout Specification

**Stage:** 2 — Complete UI/UX Design  
**Clients:** Next.js Website + Flutter (Android, iOS, Windows)

---

## 1. Responsive Breakpoints

| Breakpoint | Width | Layout Strategy |
|---|---|---|
| `mobile` | `< 640px` | Single column, bottom navigation bar (4–5 items), sticky filter bar, full-width drawers. |
| `tablet` | `640px – 1023px` | 2-column property grid, collapsible navigation rail/drawer, split-pane forms. |
| `desktop` | `1024px – 1279px` | Persistent left sidebar (`240px`) in workspace portals; 3-column discovery grid. |
| `wide` | `>= 1280px` | Max container `1280px` (discovery) or fluid master-detail (Windows/Admin/Manager). |

---

## 2. Unified Workspace / Role Switcher (`ADR-001`)

Because one user may be both a Tenant and a Landlord/Manager/Agent, every authenticated client provides a **Workspace Switcher** in the top header (Web/Windows) or Profile/Drawer header (Mobile):
- **Discover & Tenant Portal** (always available to any user)
- **Landlord / Organisation Workspace** (listed per `OrganisationMembership`, e.g., *"Personal Portfolio"*, *"Kampala Homes Ltd"*)
- **Service Provider Jobs** (if assigned)
- **Trust & Safety / Admin Console** (visible only to `PlatformRoleAssignment` holders)

Switching workspaces updates the active navigation menu and scopes API queries to the selected organisation/context.

---

## 3. Website (Next.js) Navigation Structure

### 3.1 Public Discovery Header
- **Left:** Tuula logo + *"Smarter Renting. Better Living."*
- **Center:** Quick location/budget search bar (Kampala neighbourhood + max UGX).
- **Right:** `Saved`, `List a Property`, `Log in` / `Register` (or User Avatar + Workspace Switcher when authenticated).

### 3.2 Authenticated Workspace Sidebar
- **Tenant Workspace:** Overview, Saved Listings, Enquiries & Viewings, Applications, My Tenancy & Agreements, Rent & Receipts, Maintenance, Notifications, Profile & Security.
- **Landlord / Manager / Agent Workspace:** Dashboard, Properties & Units, Listings, Enquiries & Viewings, Applications, Tenancies & Agreements, Rent & Payments, Expenses, Maintenance & Inspections, Team & Permissions, Reports & Analytics.
- **Trust & Safety / Admin Workspace:** Moderation Queue, Listing Reports, Verification Reviews, Users & Organisations, Audit Log, System Health.

---

## 4. Flutter Mobile (Android & iOS) Navigation

### 4.1 Tenant Mode (Bottom Navigation Bar)
1. **Discover** (Search, filters, property cards)
2. **Saved** (Shortlist & comparisons)
3. **Inbox** (Enquiries, viewings, notifications)
4. **My Home** (Active tenancy, rent due, receipts, maintenance)
5. **Account** (Profile, verification, workspace switcher, settings)

### 4.2 Landlord / Manager Mode (Bottom Navigation Bar)
1. **Dashboard** (Occupancy, rent collected, arrears, alerts)
2. **Properties** (Properties, units, listings, inspections)
3. **Pipeline** (Enquiries, viewings, applications)
4. **Operations** (Rent ledger, payments, maintenance)
5. **Account** (Team/permissions, workspace switcher, settings)

---

## 5. Flutter Windows Desktop Navigation

Prioritises landlord, property manager, and moderator productivity:
- **Left Navigation Rail / Sidebar (`240px` collapsible):** Mirrors the authenticated workspace sidebar.
- **Master-Detail Split Panes:** Used for Properties -> Units, Enquiries -> Thread, Applications -> Document Viewer, Tenancy -> Rent Ledger + Receipts, and Moderation Queue -> Evidence Panel.
- **Keyboard Shortcuts:** `Ctrl+K` quick search (properties/units/tenants), `Esc` close modal/drawer, tabular data grids with sortable columns and CSV export (permission-scoped).
