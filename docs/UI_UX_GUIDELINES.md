# Tuula UI/UX Guidelines

**Canonical Reference:** Design tokens, navigation, layouts, advertiser identity presentation, and screen state requirements for Next.js (Web) and Flutter (Android, iOS, Windows).

---

## 1. Design Tokens (Light & Dark Mode, WCAG 2.1 AA)

- **Canvas / Surface:** Light `#F8F9FA` / `#FFFFFF` / `#F1F4F2`; Dark `#0F1412` / `#171F1C` / `#1F2925`.
- **Borders:** Light `#DCE3DF` / `#B7C4BD`; Dark `#2C3A34` / `#40524A`.
- **Text:** Primary `#121C17` (Dark `#F1F5F3`), Secondary `#4A5952` (Dark `#A9B8B0`), Muted `#6B7A73` (Dark `#7F8F87`).
- **Brand:** Primary `#0E6B4E` (Dark `#2AA87E`), Hover `#0A543D` (Dark `#3BC093`), Accent `#C85A17` (Dark `#E87B35`).
- **Status:** Success `#0D5E43`/`#E6F4EE` (Dark `#6CE0B5`/`#133326`), Warning `#9A5B08`/`#FEF3E2`, Danger `#B42318`/`#FDECEC`, Info `#155EEF`/`#E8F2FC`.
- **Typography:** `Plus Jakarta Sans` (headings/UI), `Inter` (tables/forms), `JetBrains Mono` (receipts, unit codes, tabular UGX figures). Minimum `44x44px` touch targets, `8px` input/button radius, `12px–16px` card radius.
- **Accessibility & Motion:** Respect `prefers-reduced-motion` / `MediaQuery.disableAnimations`, full keyboard tab order, visible `:focus-visible` ring, semantic landmarks.

---

## 2. Navigation & Workspace Switcher (`ADR-001`)

- **Web (Next.js):** Public header (Logo, quick Kampala/UGX search, Saved, List a Property, Auth/Workspace Switcher). Authenticated sidebar scoped by active workspace (Tenant, Landlord/Org, Trust & Safety/Admin).
- **Flutter Mobile:** 5-tab bottom navigation in Tenant mode (`Discover`, `Saved`, `Inbox`, `My Home`, `Account`) and Landlord/Manager mode (`Dashboard`, `Properties`, `Pipeline`, `Operations`, `Account`).
- **Flutter Windows:** Collapsible `240px` left rail + master-detail split panes for Properties/Units, Enquiries, Applications, Rent Ledgers, and Moderation Queues.

---

## 3. Property Discovery & Advertiser Identity Presentation

Every `PropertyListingCard` and Property Detail page must connect property photos to the responsible authorised advertiser (`AdvertiserIdentityStrip`):
- **Allowed public fields:** Avatar, Display Name, Advertiser Type (`Landlord`, `Property Manager`, `Agent`), Verification Status & exact check scope/date (never implying legal ownership guarantee), Active Listings count, Public Profile link, and **Enquire** / **Request Viewing** / **Save** / **Report Listing** actions.
- **Strict privacy:** Never expose private phone numbers, email addresses, identity documents, or home addresses on public cards or detail pages.

---

## 4. Mandatory UI States (All Screens)

Every interactive screen across Web and Flutter must implement:
1. **Loading state:** Skeleton loaders (cards, tables, detail panels) or button spinners.
2. **Empty state:** Clear icon/message + primary next action (e.g., *"Add your first unit"*).
3. **Success state:** Updated UI + non-blocking toast (`aria-live="polite"`).
4. **Error state:** Inline field validation or recoverable banner with Retry + `request_id` correlation reference.
5. **Confirmation dialogs:** Mandatory for sensitive/destructive/financial actions (listing suspension, payment reversal, tenancy termination).
