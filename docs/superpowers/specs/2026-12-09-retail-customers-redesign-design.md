# Retail admin redesign: Customers, Customer 360, shared design system

Date: 2026-12-09. Status: draft, awaiting approval.

## Intent and why

Alpha10 is an investment platform. Its retail admin panel is where support, KYC and compliance staff look up a customer and check their money and standing. Today the panel feels outdated and confusing:

- The customer detail page is one 3,606-line file with six tabs and 11px dense text. Staff must know which tab holds what.
- Symplus (the external investment system) is its own tab with its own "Unavailable" state, though it holds the customer's net worth, position and ID, which belong in the main view.
- Labels, enums and display-order values leak from the API into the UI. Images appear as videos and videos as images in media screens. Some names do not match the API response or the task the user is doing.
- The sidebar has flaws: dividers render when the sections around them are hidden by role, the logout control and confirmation are weak, and many menu items point to routes that do not exist.

Success means a staff member opens a customer and, within seconds, knows who they are, what state the account is in, what needs attention, how much they hold, and what they can do next.

## Goals

1. Rebuild Retail Customers (list) and Customer Details as a "Customer 360" view.
2. Build a small shared design system and use it across the other retail pages (KYC, wallets, virtual accounts, transactions, mutual funds, education, stock catalog, settings).
3. Fix the sidebar flaws without changing its look: hidden-section dividers, logout button and confirmation, dead links.
4. Make every label match the API field or the user's task. Never show raw ordering numbers or internal enums.
5. Show images as images and videos as videos, by detecting the real media type.

## Non-goals

- Auth pages (login, 2FA, reset) stay as they are.
- The sidebar's visual design stays. Only the flaws listed above are fixed.
- Corporate, General dashboard and Reports are not in scope. They may adopt the shared components later.
- No backend changes. Backend gaps are recorded in `BACKEND_ISSUES_REPORT.md`, not worked around in the UI.
- No new UI library. Ant Design, Tailwind, lucide-react, recharts and framer-motion stay.

## Anti-goals

- A page that looks new but still needs staff to hunt across tabs.
- One failing upstream call (for example Symplus) blanking the whole page.
- Showing a value that is missing as "0" or blank as if it were real.

## Constraints

- Next.js 16.2.4 with breaking changes from older versions: read `node_modules/next/dist/docs/` before writing routing or data code (per `AGENTS.md`).
- Swagger response bodies are untyped, so field names must be confirmed from live responses. Until we have them, the existing `RetailUser` and related types in `src/auth/services/retailApi.ts` are the reference, and components must tolerate missing fields.
- Existing RTK Query hooks in `retailApi.ts` are reused. No parallel data layer.
- Behavior of existing actions (suspend, activate, block, reset PIN and password, unlock, KYC approve/reject, Symplus edit) must be preserved.

## Approaches considered

- A. Reskin in place. Fast, but keeps the tab maze and the monolith. Rejected.
- B. Customer 360 rebuild of Customers and Customer Details. Chosen.
- C. B plus a design system applied to all retail pages. Chosen as phase two, built on the components B produces.

Decision: B first, then C in phases (the user said "go for it").

## Design

### Customer list (`/dashboard/retail/customers`)

- Header with title, total count, export, refresh.
- Filter bar: search (name, email, phone, BVN, customer ID), account status (Active, Pending, Suspended, Deleted), KYC status (Pending, Approved, Rejected), risk (Low, Medium, High). Filters live in the URL so views can be shared.
- Table: avatar and name with email, status chip, KYC chip, risk chip, wallet balance if available, joined date. Whole row opens the customer. Row menu holds the actions, each with a confirm step that states the effect.
- Loading skeletons, a helpful empty state, and an error state with retry.
- Replaces the current status gradient cards.

### Customer details (`/dashboard/retail/customers/[id]`)

- Header: avatar, full name, contact, copyable customer IDs (platform and Symplus), status chips, and an Actions menu. A banner row lists what needs attention, such as KYC pending review, PEP review pending, account locked, or Symplus unavailable.
- Summary row: net worth, wallet balance, total invested, open items. Values show "Not available" when the source failed, with a retry, never zero.
- Sections (replace the six tabs, shown as a left or top section nav that is linkable via URL):
  1. Overview: profile, contact, referral, risk profile, recent activity.
  2. Portfolio: groups (mutual funds, fixed returns, bonds, stocks) with totals and a chart, drill into holdings, statements, accrued interest and penalty previews. Symplus position and net worth are part of this section, marked "Synced from Symplus" with last-sync time and a refresh.
  3. Money: wallet, virtual account and inflows/transfers, cash accounts, transactions with filters.
  4. Identity and KYC: BVN/NIN validation, KYC profile, documents (approve/reject per document), next of kin, PEP review.
  5. Security and devices: devices (revoke), login logs, biometrics, security questions, lock/unlock, PIN and password resets.
- Each section loads its own data. A failed call shows an inline error inside that section only.
- The 3,606-line file is split into per-section components plus small hooks, in `src/app/dashboard/retail/customers/[id]/_components/`.

### Shared components (`src/components/ui/`)

PageHeader, StatCard, StatusChip (single mapping from API enum to label and colour), DataTable wrapper, FilterBar, SectionCard, EmptyState, ErrorState with retry, ConfirmDialog (states the consequence; danger variant), CopyField, MediaPreview.

MediaPreview decides image versus video from the file's MIME type or extension, not from the field name, which fixes the image/video mix-ups.

### Sidebar fixes (`src/app/dashboard/layout.tsx`)

- Build the nav from one data structure where each section carries its allowed roles. A divider renders only between sections that both render, so no orphan lines when a role cannot see a section.
- Remove or hide items whose routes do not exist (reports, monitoring, integrations and others referenced in commented or live nav entries). Only routes with a page are linked.
- Logout: replace the hand-rolled modal with ConfirmDialog, show a pending state while the call runs, and always clear local auth even if the network call fails. Style it as a distinct footer control.

### Labels and data hygiene

- A single label map per enum (UserStatus, KycStatus, CustomerRiskCategory and the equivalents for transactions and funds). No raw enum text in the UI.
- Never render display-order, sort-order or internal ID fields to staff, except IDs presented as copyable references.
- Names follow the API and the task, for example "Symplus customer ID" rather than a generic "Customer ID".

## Delivery plan, in order

1. Capture live sample responses (user logs in, we read them) and record real field names.
2. Shared components.
3. Sidebar fixes.
4. Customer list.
5. Customer details, split into sections.
6. Phase two: apply shared components and label and media fixes to the other retail pages, one page per step, starting with KYC, wallets and transactions.

## Open items and builder's calls

- Exact response fields for networth, position, portfolio groups and wallet are unknown until live samples exist. Builder's call: build against existing types with defensive reads, then tighten.
- Light and dark themes are both supported today. Builder's call: keep both.
- Which retail pages carry image/video and display-order problems is unconfirmed. Found during phase two by reading each page.
- No automated test setup exists in the repo. Builder's call: verify with `tsc`, lint, build, and a manual pass in the browser against real data. Add tests only for pure helpers such as the label maps and MediaPreview type detection.
