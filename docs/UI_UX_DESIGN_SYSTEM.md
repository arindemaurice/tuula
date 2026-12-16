# Tuula UI/UX Design System

**Stage:** 2 — Complete UI/UX Design  
**Applies to:** Website (Next.js + TypeScript) and Native Clients (Flutter: Android, iOS, Windows)  
**Design Principles:** Trustworthy, warm, mobile-first, low-bandwidth friendly, WCAG 2.1 AA accessible, zero generic dashboard clutter.

---

## 1. Colour Tokens (Light & Dark Mode)

Tuula's palette balances **Kampala Warmth** (terracotta/ochre accents) with **Institutional Trust** (deep forest/slate greens and clean neutrals).

### 1.1 Semantic Colour Tokens

| Token | Light Mode Hex | Dark Mode Hex | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F8F9FA` | `#0F1412` | App background |
| `--bg-surface` | `#FFFFFF` | `#171F1C` | Cards, panels, modals |
| `--bg-surface-muted` | `#F1F4F2` | `#1F2925` | Skeletons, secondary panels, table headers |
| `--border-subtle` | `#DCE3DF` | `#2C3A34` | Card borders, dividers |
| `--border-strong` | `#B7C4BD` | `#40524A` | Focused inputs, active cards |
| `--text-primary` | `#121C17` | `#F1F5F3` | Headings, body copy (Contrast >= 12:1) |
| `--text-secondary` | `#4A5952` | `#A9B8B0` | Captions, metadata, labels (Contrast >= 5.5:1) |
| `--text-muted` | `#6B7A73` | `#7F8F87` | Placeholders, timestamps |
| `--brand-primary` | `#0E6B4E` | `#2AA87E` | Primary CTAs, active nav, brand trust |
| `--brand-primary-hover` | `#0A543D` | `#3BC093` | Hover/pressed state |
| `--brand-on-primary` | `#FFFFFF` | `#091A13` | Text/icons on primary button |
| `--brand-accent` | `#C85A17` | `#E87B35` | Highlighted badges, Kampala/featured accents |
| `--status-success-bg` | `#E6F4EE` | `#133326` | Verified badge, paid rent, approved |
| `--status-success-fg` | `#0D5E43` | `#6CE0B5` | Success text/icon |
| `--status-warning-bg` | `#FEF3E2` | `#382710` | Partial payment, pending review, freshness due |
| `--status-warning-fg` | `#9A5B08` | `#F7B955` | Warning text/icon |
| `--status-danger-bg` | `#FDECEC` | `#3B1618` | Arrears, suspended, report/error |
| `--status-danger-fg` | `#B42318` | `#F98078` | Danger text/icon |
| `--status-info-bg` | `#E8F2FC` | `#13283D` | Viewing scheduled, info notice |
| `--status-info-fg` | `#155EEF` | `#75B3FF` | Info text/icon |

---

## 2. Typography

- **Web Font Stack:** `Plus Jakarta Sans` (headings/UI) + `Inter` (dense tables/forms) + `JetBrains Mono` (receipt numbers, unit codes, UGX tabular figures).
- **Flutter Font Stack:** `Plus Jakarta Sans` / system fallback (`Roboto` on Android, `SF Pro` on iOS, `Segoe UI` on Windows) with `fontFeatures: [FontFeature.tabularFigures()]` for all UGX amounts.

| Scale Token | Size / Line-Height | Weight | Usage |
|---|---|---|---|
| `display-lg` | `32px / 40px` (`2rem`) | 700 | Hero search heading (Web) |
| `heading-lg` | `24px / 32px` (`1.5rem`) | 700 | Page titles |
| `heading-md` | `20px / 28px` (`1.25rem`) | 600 | Section & card headers |
| `heading-sm` | `16px / 24px` (`1rem`) | 600 | Property card title, widget title |
| `body-md` | `15px / 22px` (`0.9375rem`) | 400 | Standard body text |
| `body-sm` | `13px / 18px` (`0.8125rem`) | 400 | Secondary metadata, helper text |
| `label-sm` | `12px / 16px` (`0.75rem`) | 600 | Badges, table headers, uppercase tags |
| `money-lg` | `22px / 28px` | 700 (tabular) | Rent/balance totals (`UGX 1,200,000`) |

---

## 3. Spacing, Radius & Elevation

- **Base grid:** `4px` (`4, 8, 12, 16, 24, 32, 48, 64`).
- **Touch targets:** Minimum `44x44px` on mobile/web interactive controls.
- **Border radius:** `8px` (inputs, buttons), `12px` (cards, alerts), `16px` (modals, property cards), `9999px` (pills, avatars).
- **Elevation:** Flat bordered cards (`1px solid var(--border-subtle)`) with subtle shadow `0 2px 8px rgba(18,28,23,0.06)` on hover/floating bars—fast rendering on low-end devices.

---

## 4. Core Component Library

1. **Buttons:** Primary, Secondary, Ghost, Destructive (always requires confirmation dialog for sensitive actions like suspending a listing, reversing a payment, or terminating a tenancy).
2. **Inputs & Selectors:** Text, Ugandan Phone Input (`+256` prefix + normalisation preview), UGX Integer Currency Input (auto-formatted `1,200,000`, no decimals), District/Neighbourhood Combobox, Date/Time Picker.
3. **Property Discovery Card (`PropertyListingCard`):**
   - `16:10` responsive image carousel/cover with lazy loading & blurhash/placeholder.
   - Top-left: Availability/Category pill (`Bedsitter`, `Muzigo`, `2BR Apartment`).
   - Top-right: Save/Shortlist heart button (`44x44px` hit target).
   - **Bottom Image Overlay / Attached Identity Panel (`AdvertiserIdentityStrip`):**
     - Circular avatar (36px) + Display Name.
     - Role badge (`Landlord`, `Property Manager`, `Agent`).
     - Verification pill (`Identity Checked` / `Authority Verified` / `Unverified`) with tooltip/drawer showing **exact check scope & date** (never implying legal ownership guarantee).
   - Card body: Rent in `UGX / month` (plus deposit note), Neighbourhood + District, key specs (beds/baths/units), and quick **View Details** / **Enquire** action.
4. **Data Display:** KPI Stat Cards (with period comparison), Financial Ledger Table (debit/credit/allocation rows, immutable badge), Status Timeline (applications, maintenance, moderation).
5. **Feedback & Overlays:**
   - **Skeleton Loaders:** Card skeletons, table row skeletons, detail page skeletons.
   - **Empty States:** Illustration/icon, clear explanation, and single primary action (e.g., *"No units added yet — Add your first unit"*).
   - **Error States:** Inline field errors, recoverable banner with Retry button, and Correlation ID (`request_id`) display for support.
   - **Toast Notifications:** Non-blocking top-right (web/desktop) or bottom-above-nav (mobile) with `aria-live="polite"`.
   - **Confirmation Modals:** Explicit consequence summary + typed/checkbox confirmation for destructive or financial actions.

---

## 5. Icons, Motion & Accessibility

- **Icons:** `Lucide` icons on Next.js; `Material Symbols` / `Lucide` icon pack on Flutter for consistent visual language.
- **Motion:** Transitions `150ms–220ms cubic-bezier(0.2, 0, 0, 1)`. Respect `@media (prefers-reduced-motion: reduce)` (web) and `MediaQuery.disableAnimations` (Flutter) by disabling non-essential transitions.
- **Keyboard & Screen Readers:** Full tab order, visible `:focus-visible` ring (`2px solid var(--brand-primary)`), semantic landmarks (`header`, `nav`, `main`, `aside`), `alt` text on listing photos, and `aria-label` on icon buttons.
