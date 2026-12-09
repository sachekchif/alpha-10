# Retail Customers Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the retail Customers list and Customer Details as a "Customer 360" view, add shared UI components, and fix the sidebar's divider, logout and dead-link flaws.

**Architecture:** Shared presentational components in `src/components/ui/`, pure label and media helpers in `src/lib/`, and the existing RTK Query hooks in `src/auth/services/retailApi.ts` reused unchanged. The 3,606-line detail page becomes a thin page plus one component per section, each fetching its own data so a failure stays inside its section.

**Tech Stack:** Next.js 16.2.4 (App Router, breaking changes: read `node_modules/next/dist/docs/` before routing or data code), React 19, Ant Design 6, Tailwind 4, lucide-react, recharts, RTK Query, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-09-retail-customers-redesign-design.md`

**Phase two (other retail pages: KYC, wallets, virtual accounts, transactions, mutual funds, education, stock catalog, settings) is a separate plan**, written after this one ships.

## Global Constraints

- Auth pages are untouched. The sidebar keeps its current look; only divider logic, logout and dead links change.
- No new UI library. Ant Design, Tailwind, lucide-react, recharts, framer-motion only.
- No backend changes. Preserve behavior of: suspend, activate, block, reset PIN, reset password, unlock login, KYC approve/reject, per-document approve/reject, device revoke, Symplus edit, wallet activate/suspend.
- Never render raw enums, display-order or sort-order values. IDs appear only as copyable references.
- A missing value renders as "Not available", never `0` or blank.
- Light and dark themes both stay working.
- BVN is always shown through `maskBvn` from `src/lib/mask.ts`.
- Response bodies are untyped in Swagger. Read fields defensively (optional chaining) and use only field names confirmed in Task 1's field notes or already present in `retailApi.ts` types.
- Enum values: UserStatus = Active, Pending, Suspended, Deleted. KycStatus = Pending, Approved, Rejected. CustomerRiskCategory = Low, Medium, High (AML/CFT risk, not investment appetite).
- Verification for every task: `npx tsc --noEmit` and `npm run lint` pass with no new errors. Pure helpers are covered by `node --test` (no extra dependency).

## Review Focus

- Customer has no Symplus ID or Symplus is down: header and summary show "Not available" with retry; other sections still load.
- Customer name fields all empty: avatar, list row and header fall back to email, then "Unnamed customer".
- Role sees zero sections of a nav group: no group title and no divider render for it.
- Media URL with no extension or a query string (`.../clip.mp4?x=1`, or a base64 data URI): classified by MIME or extension, otherwise "unknown" rendered as a download link, never a broken `<img>`.
- Logout API fails or hangs: local auth is still cleared and the user lands on `/auth/login`.

---

### Task 1: Capture live response field notes

**Files:**
- Create: `docs/superpowers/specs/2026-12-09-retail-api-fields.md`

**Interfaces:**
- Produces: a field reference per endpoint (field names, types, nullable, example shape with all personal data replaced by placeholders) that Tasks 6–11 build against.

- [ ] **Step 1: Ask the user to sign in to the admin panel in the built-in browser pane** (they type the password themselves) and open one customer. Do not enter credentials.
- [ ] **Step 2: Read the real responses** via `read_network_requests` for: `/api/retail/users` (list), `/users/{id}`, `/full`, `/networth`, `/position`, `/portfolio/groups`, `/kyc`, `/wallet`, `/virtual-account`, `/transactions`, `/devices`, `/login-logs`, `/identity-validation`, `/risk-profile`, `/symplus`.
- [ ] **Step 3: Write the field notes file** using placeholders for names, emails, phones, BVNs and account numbers. Note where `retailApi.ts` types disagree with real responses and list them under a "Type mismatches" heading.
- [ ] **Step 4: Commit** `docs: record retail customer API field notes`

### Task 2: Label and media helpers

**Files:**
- Create: `src/lib/labels.ts`, `src/lib/media.ts`, `src/lib/labels.test.ts`, `src/lib/media.test.ts`
- Modify: `tsconfig.json` (add `"allowImportingTsExtensions": true` under `compilerOptions` so tests can import `.ts` files)

**Interfaces:**
- Produces in `labels.ts`:
  - `type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'`
  - `type Labelled = { label: string; tone: Tone }`
  - `userStatusLabel(status?: string | null): Labelled` (Active→success, Pending→warning, Suspended→danger, Deleted→neutral, unknown/empty→`{label:'Unknown',tone:'neutral'}`)
  - `kycStatusLabel(status?: string | null): Labelled` (Approved→success "Verified", Pending→warning "Awaiting review", Rejected→danger "Rejected")
  - `riskLabel(risk?: string | null): Labelled` (Low→success, Medium→warning, High→danger, each labelled "Low risk" / "Medium risk" / "High risk")
  - `fullName(u?: { firstName?: string; middleName?: string; lastName?: string; email?: string } | null): string` (joins non-empty parts; falls back to email, then "Unnamed customer")
  - `initials(name: string): string` (max 2 letters, upper case)
  - `formatNaira(value?: number | string | null): string` (returns "Not available" for null/undefined/NaN, else `₦1,234.50`)
  - `transactionTypeLabel(type?: string | null): { label: string; direction: 'in' | 'out' | 'neutral' }` — observed values: CashInflow→"Deposit" in; WalletDebit→"Wallet debit" out; WalletTransfer→"Wallet transfer" out; FixedDepositPlacement→"Fixed return placement" out; MutualFundSubscription→"Fund subscription" out; MutualFundTopUpSubscription→"Fund top-up" out; unknown values are humanised from PascalCase ("SomeNewType" → "Some new type", direction neutral)
  - `transactionCategoryLabel(category?: string | null): string` — FixedDeposit→"Fixed returns", CashDeposit→"Cash deposit", Wallet→"Wallet", MutualFund→"Mutual funds"; unknown humanised
  - `transactionStatusLabel(status?: string | null): Labelled` — Successful→success, Pending→warning, Failed→danger
  - `humanizeEnum(value?: string | null): string` — PascalCase/snake_case to sentence case; "" for empty
- Produces in `media.ts`:
  - `type MediaKind = 'image' | 'video' | 'unknown'`
  - `detectMediaKind(src?: string | null, mimeType?: string | null): MediaKind` (MIME type wins; then data-URI prefix; then extension on the path ignoring query and hash; else `'unknown'`)

- [ ] **Step 1: Write failing tests** in `labels.test.ts`: `userStatusLabel('Active')` equals `{label:'Active',tone:'success'}`; `userStatusLabel(undefined).label === 'Unknown'`; `fullName({firstName:'',lastName:'',email:'a@b.co'}) === 'a@b.co'`; `fullName({}) === 'Unnamed customer'`; `initials('Ada Obi') === 'AO'`; `formatNaira(undefined) === 'Not available'`; `formatNaira(1234.5) === '₦1,234.50'`; `transactionTypeLabel('CashInflow')` is `{label:'Deposit',direction:'in'}`; `transactionTypeLabel('WalletTransfer').direction === 'out'`; `transactionTypeLabel('SomeNewType').label === 'Some new type'`; `transactionCategoryLabel('FixedDeposit') === 'Fixed returns'`; `humanizeEnum('MutualFundTopUpSubscription') === 'Mutual fund top up subscription'`. In `media.test.ts`: `detectMediaKind('https://x/y/clip.mp4?x=1') === 'video'`; `detectMediaKind('https://x/y/p.PNG') === 'image'`; `detectMediaKind('data:image/jpeg;base64,AAA') === 'image'`; `detectMediaKind('https://x/y/file') === 'unknown'`; `detectMediaKind('https://x/y/file', 'video/webm') === 'video'`; MIME `image/png` beats a `.mp4` extension.
- [ ] **Step 2: Run** `node --test src/lib/` — Expected: FAIL (modules missing).
- [ ] **Step 3: Implement both modules** with the signatures above; no imports so Node runs them directly.
- [ ] **Step 4: Run** `node --test src/lib/` — Expected: PASS. Run `npx tsc --noEmit` — Expected: no errors.
- [ ] **Step 5: Commit** `feat: add status label and media detection helpers`

### Task 3: Shared UI components

**Files:**
- Create in `src/components/ui/`: `PageHeader.tsx`, `StatCard.tsx`, `StatusChip.tsx`, `SectionCard.tsx`, `EmptyState.tsx`, `ErrorState.tsx`, `ConfirmDialog.tsx`, `CopyField.tsx`, `MediaPreview.tsx`, `FilterBar.tsx`

**Interfaces:**
- Consumes: `Tone`, `Labelled`, `detectMediaKind` from Task 2.
- Produces (all default-styled for light and dark, Tailwind classes, brand red `#961A1C` as primary):
  - `PageHeader({ title, description?, actions?, backHref? })`
  - `StatCard({ label, value, hint?, loading?, error?, onRetry?, icon? })` — `value: React.ReactNode`; when `error` it shows "Not available" and a Retry button calling `onRetry`; `loading` shows a skeleton
  - `StatusChip({ label, tone, title? })`
  - `SectionCard({ title, description?, actions?, children })`
  - `EmptyState({ title, description?, action? })`
  - `ErrorState({ title?, message?, onRetry? })`
  - `ConfirmDialog({ open, title, message, confirmText, danger?, loading?, onConfirm, onCancel })` — built on antd `Modal`; `onConfirm: () => void | Promise<void>`; buttons disabled while `loading`
  - `CopyField({ label, value })` — shows value with copy button, "Not available" when empty
  - `MediaPreview({ src, mimeType?, alt, className? })` — `<img>` for image, `<video controls>` for video, download link for unknown
  - `FilterBar({ children })` — layout wrapper only

- [ ] **Step 1: Implement each component** to the signatures above; one component per file, named exports.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint` — Expected: no new errors.
- [ ] **Step 3: Commit** `feat: add shared UI components`

### Task 4: Sidebar divider, dead-link and logout fixes

**Files:**
- Modify: `src/app/dashboard/layout.tsx` (nav block around lines 160–360, logout modal around lines 430–470)
- Create: `src/app/dashboard/navConfig.ts`

**Interfaces:**
- Consumes: `hasFullAccess`, `getRoleLabel` from `@/auth/types/auth.types`; `ConfirmDialog` from Task 3.
- Produces in `navConfig.ts`:
  - `type NavLeaf = { label: string; href: string; exact?: boolean }`
  - `type NavEntry = { label: string; iconKey: string; href?: string; exact?: boolean; items?: NavLeaf[] }`
  - `type NavGroup = { id: string; title?: string; entries: NavEntry[]; visible: (role: string | undefined) => boolean }`
  - `NAV_GROUPS: NavGroup[]` — contains only routes that have a `page.tsx` today (verify each `href` against `src/app/dashboard/**/page.tsx`; drop any that do not resolve)
  - `visibleGroups(role: string | undefined): NavGroup[]` — groups where `visible(role)` is true and `entries.length > 0`

- [ ] **Step 1: Write a failing test** `src/app/dashboard/navConfig.test.ts`: every `href` in `NAV_GROUPS` maps to an existing `src/app/dashboard/**/page.tsx` (use `node:fs`); `visibleGroups(undefined)` returns the same groups the current layout shows when `!userRole`.
- [ ] **Step 2: Run** `node --test src/app/dashboard/` — Expected: FAIL.
- [ ] **Step 3: Implement `navConfig.ts`** by moving the existing nav entries out of `layout.tsx` (keeping labels and order), dropping entries with no page and the commented-out blocks.
- [ ] **Step 4: Render the nav in `layout.tsx` from `visibleGroups(userRole)`**, drawing one divider between consecutive rendered groups only (never at the start or end). Keep `NavItem` and its styling untouched.
- [ ] **Step 5: Replace the hand-built logout modal** with `ConfirmDialog` (title "Log out", message "You will need to sign in again.", `danger`), a `loggingOut` state passed as `loading`, and `try { await logoutApi().unwrap() } catch {} finally { dispatch(clearAuth()); router.push('/auth/login') }`. Style the footer control distinctly from nav items.
- [ ] **Step 6: Run** `node --test src/app/dashboard/ && npx tsc --noEmit && npm run lint` — Expected: PASS.
- [ ] **Step 7: Manual check** in the browser pane as SuperAdmin and as Control: no orphan divider, no dead links, logout works and also works with the network blocked.
- [ ] **Step 8: Commit** `fix: sidebar dividers, dead links and logout confirmation`

### Task 5: Customers list

**Files:**
- Modify: `src/app/dashboard/retail/customers/page.tsx` (rewrite)
- Create: `src/app/dashboard/retail/customers/_components/CustomerRow.tsx`, `CustomerActions.tsx`

**Interfaces:**
- Consumes: `useGetRetailUsersQuery`, the suspend/activate/block/reset-pin/reset-password/unlock hooks and `RetailUser` from `retailApi.ts`; labels from Task 2; components from Task 3.
- Produces: `CustomerActions({ customer: RetailUser, onDone: () => void })` — the row menu; each action opens `ConfirmDialog` stating its effect (reuse the effect wording from the current `confirmCustomerAction`).

- [ ] **Step 1: Implement filter state in the URL** with `useSearchParams` and `router.replace`: `q`, `status`, `kyc`, `page`, `size`. Debounce search 300 ms. (Risk filter only if Task 1 shows the list endpoint returns risk; otherwise omit and note it in the field notes.)
- [ ] **Step 2: Implement the page**: `PageHeader` (title "Customers", total count from `totalCount`, Export, Refresh), `FilterBar`, antd `Table` with columns Customer (avatar, `fullName`, email, username), Contact (phone, masked BVN), Status (`StatusChip` via `userStatusLabel`), Security (biometrics on/off, failed logins when over 0), Joined (date). The list endpoint has no KYC status or balance (see `2026-12-09-retail-api-fields.md`), so there is no KYC or balance column; the KYC filter still narrows results. Drop the page-local stat cards (Active, Pending KYC, Dormant, Suspended) and the `#` row-number column; keep only the total. Whole row links to `/dashboard/retail/customers/{id}`; row menu is `CustomerActions`; keep the existing page-size and pagination behaviour.
- [ ] **Step 3: Add states**: skeleton rows while loading, `EmptyState` for no results with a "Clear filters" action, `ErrorState` with retry.
- [ ] **Step 4: Run** `npx tsc --noEmit && npm run lint` — Expected: no new errors.
- [ ] **Step 5: Manual check**: each filter narrows results and survives refresh; a customer with empty names shows the email; each action confirms then toasts.
- [ ] **Step 6: Commit** `feat: redesign retail customers list`

### Task 6: Customer 360 shell, header and summary

**Files:**
- Modify: `src/app/dashboard/retail/customers/[id]/page.tsx` (replace with thin page)
- Create: `src/app/dashboard/retail/customers/[id]/_components/CustomerHeader.tsx`, `AttentionBanner.tsx`, `SummaryRow.tsx`, `SectionNav.tsx`
- Keep the old file as `page.legacy.tsx.bak` outside the build until Task 12 (rename so Next does not route it).

**Interfaces:**
- Consumes: `useGetRetailUserByIdQuery`, networth, position, wallet hooks from `retailApi.ts` (names confirmed in Task 1 notes); components from Task 3.
- Produces:
  - `type SectionId = 'overview' | 'portfolio' | 'money' | 'identity' | 'security'`
  - `SectionNav({ active: SectionId, onChange(id: SectionId) })` — active section is stored in the `?section=` query param, default `overview`
  - `CustomerHeader({ user: RetailUser, symplusId?: string, onAction... })` using `CustomerActions` from Task 5
  - `AttentionBanner({ items: { id: string; tone: Tone; text: string; actionLabel?: string; onAction?: () => void }[] })` — renders nothing when empty; items for KYC Pending, PEP review pending, `loginAttempts` over the lock threshold (use what Task 1 shows), Symplus unavailable
  - `SummaryRow({ userId: string })` — four `StatCard`s: Net worth (Symplus), Wallet balance, Total invested (sum of portfolio groups), Open items (count of banner items); each fetches independently

- [ ] **Step 0: Read the detail response as nested** (`data.profile`, `data.kycStatus`, `data.wallet`, `data.customerId`, `data.virtualAccount`); KYC status and wallet balance for the header and summary come from here. The risk category comes from `/kyc` (`kyc.customerRiskCategory`); a customer with no KYC (the `/kyc` 404) shows risk and KYC as "Not submitted", not as an error. Symplus calls (`/networth`, `/position`) fail routinely in the test environment: the summary cards show "Not available" with a "Details" toggle holding the upstream message.
- [ ] **Step 1: Implement** the thin page: loading skeleton, `ErrorState` if the customer fetch fails, otherwise header, banner, summary, section nav, and a `switch` that renders a placeholder per section.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint`.
- [ ] **Step 3: Manual check**: header shows the right chips; breaking the Symplus call (block the request) leaves the rest of the page working and shows "Not available" plus Retry.
- [ ] **Step 4: Commit** `feat: customer 360 shell, header and summary`

### Task 7: Overview section

**Files:**
- Create: `.../[id]/_components/sections/OverviewSection.tsx`

**Interfaces:**
- Consumes: `SectionCard`, `CopyField`, labels, `risk-profile`, `referrals`, `referred-by` hooks, `maskBvn`.
- Produces: `OverviewSection({ userId: string })`.

- [ ] **Step 1: Port** from the old "Profile & KYC" tab only the profile, contact, address, referral and risk profile blocks, as `SectionCard`s with `CopyField` for IDs and the masked BVN. Remove raw field names and any ordering values.
- [x] **Step 2 (changed): no profile edit.** The old page had no profile-edit flow (the `useUpdateRetailProfileMutation` hook was never used), so there was nothing to keep. Editing personal data (`PATCH /users/{id}`) is a new capability and stays out of scope unless requested.
- [ ] **Step 3: Run** `npx tsc --noEmit && npm run lint`; **manual check** against a real customer.
- [ ] **Step 4: Commit** `feat: customer overview section`

### Task 8: Portfolio section (includes Symplus data)

**Files:**
- Create: `.../sections/PortfolioSection.tsx`, `.../sections/portfolio/GroupCard.tsx`, `.../sections/portfolio/HoldingsTable.tsx`, `.../sections/portfolio/SymplusPanel.tsx`

**Interfaces:**
- Consumes: portfolio groups, mutual funds, fixed returns, bonds, stocks, networth, position, symplus hooks; the Symplus edit modal logic from the old page.
- Produces: `PortfolioSection({ userId: string })`; `SymplusPanel({ userId: string })` showing Symplus customer ID (`CopyField`), net worth, position, "Synced from Symplus" with last-sync time, Refresh, and "Edit Symplus details".

- [ ] **Step 1: Implement** group cards (mutual funds, fixed returns, bonds, stocks) with total and a recharts allocation chart; selecting a group shows `HoldingsTable`.
- [ ] **Step 2: Port per-holding actions** from the old Investments tab: fund transactions, statement download, accrued interest, penalty calculator.
- [ ] **Step 3: Port `SymplusPanel`** from the old Symplus tab, including the edit modal and the pull-by-customer-ID flow; failures show `ErrorState` inside the panel only.
- [ ] **Step 4: Run** `npx tsc --noEmit && npm run lint`; **manual check**: each group opens, statements download, Symplus failure does not affect the groups.
- [ ] **Step 5: Commit** `feat: customer portfolio section with Symplus panel`

### Task 9: Money section

**Files:**
- Create: `.../sections/MoneySection.tsx`, `.../sections/money/WalletCard.tsx`, `VirtualAccountCard.tsx`, `TransactionsTable.tsx`

**Interfaces:**
- Consumes: wallet, wallet activate/suspend, virtual account (+ inflows, transfers), cash accounts, transactions hooks; `formatNaira`.
- Produces: `MoneySection({ userId: string })`.

- [ ] **Step 1: Port** wallet (with activate/suspend through `ConfirmDialog`), virtual account with inflows and transfers, and cash accounts from the old Accounts tab.
- [ ] **Step 2: Port transactions** with filters for category (values Wallet, FixedDeposit, CashDeposit, MutualFund), status (Successful, Pending, Failed) and date, plus the reset control. Replace the old "Credit / Debit" type filter, which matches no real `transactionType`, with a Money in / Money out filter driven by `transactionTypeLabel(...).direction`. Display labels from Task 2 instead of enum text. Also label the mutual-funds `localAccounts` list "Fund accounts" (it has the cash-account shape, not holdings).
- [ ] **Step 3: Run** `npx tsc --noEmit && npm run lint`; **manual check** filters and pagination against real data.
- [ ] **Step 4: Commit** `feat: customer money section`

### Task 10: Identity and KYC section

**Files:**
- Create: `.../sections/IdentitySection.tsx`, `.../sections/identity/KycDocuments.tsx`

**Interfaces:**
- Consumes: kyc, kyc documents (single document fetch, approve, reject), next-of-kin, identity-validation, KYC approve/reject hooks; `MediaPreview`, `maskBvn`.
- Produces: `IdentitySection({ userId: string })`; `KycDocuments({ userId: string })`.

- [ ] **Step 1: Port** KYC profile, next of kin and BVN/NIN validation as `SectionCard`s.
- [ ] **Step 2: Implement `KycDocuments`**: list `documentTypeDescription` (never the `documentType` code such as SIG, UBL, PIX, IDN) with its status and points, open a document through `MediaPreview` using `documentMimeType` (not the field name), per-document approve/reject with `ConfirmDialog` and a reject reason.
- [ ] **Step 3: Port KYC-level approve and reject** (the reject reason field is required).
- [ ] **Step 4: Run** `npx tsc --noEmit && npm run lint`; **manual check** that a PDF, an image and a video-type document each render correctly.
- [ ] **Step 5: Commit** `feat: customer identity and KYC section`

### Task 11: Security and devices section

**Files:**
- Create: `.../sections/SecuritySection.tsx`

**Interfaces:**
- Consumes: devices (+ revoke), login logs, security questions, disable biometrics, reset security questions, reset PIN, reset password, unlock login hooks.
- Produces: `SecuritySection({ userId: string })`.

- [ ] **Step 1: Port** devices with revoke, login history table, biometric status with disable, security questions status with reset, and the credential actions (reset PIN, reset password, unlock), each behind `ConfirmDialog`.
- [ ] **Step 2: Run** `npx tsc --noEmit && npm run lint`; **manual check** that the device list and logs paginate and revoke updates the row.
- [ ] **Step 3: Commit** `feat: customer security section`

### Task 12: Remove legacy page and final verification

**Files:**
- Delete: `src/app/dashboard/retail/customers/[id]/page.legacy.tsx.bak`
- Modify: any import of removed helpers (search for leftovers)

- [ ] **Step 1: Confirm parity**: walk every action listed in Global Constraints once against a real customer.
- [ ] **Step 2: Delete the legacy file** and run `npx tsc --noEmit && npm run lint && node --test src/ && npm run build` — Expected: all pass.
- [ ] **Step 3: Check Review Focus items** by hand: no-Symplus customer, empty-name customer, role with an empty nav group, extension-less media URL, logout with network blocked.
- [ ] **Step 4: Commit** `chore: remove legacy customer detail page`
