# Retail Pages Phase Two Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the remaining retail admin pages up to the Customer 360 standard: shared components, honest labels, confirmation on every consequential action, no raw enums, and lint-clean code.

**Architecture:** Reuse what phase one built (`src/components/ui/*`, `src/lib/labels.ts`, `src/lib/media.ts`, `ConfirmDialog`, `MediaPreview`, `FilterBar`, the KYC document and reason-dialog components). Each page is rebuilt as a thin page plus `_components/`, loads each section independently, and keeps its filters in the URL. Pages are rebuilt one at a time so each task ships working software.

**Tech Stack:** Next.js 16.2.4 App Router (read `node_modules/next/dist/docs/` first, per AGENTS.md), React 19 + React Compiler, antd 6, Tailwind 4, RTK Query (`src/auth/services/retailApi.ts`), Node `node --test` for pure helpers.

**Spec:** `docs/superpowers/specs/2026-12-09-retail-customers-redesign-design.md` (design principles), `docs/superpowers/specs/2026-12-09-retail-api-fields.md` (real response shapes). Phase one plan: `docs/superpowers/plans/2026-12-09-retail-customers-redesign.md`.

## Global Constraints

- Brand colour `#961A1C`; auth pages and sidebar design stay as they are.
- API envelope `{statusCode,statusMessage,data}`; base URL `https://mobile-test.alpha10group.com/alphaten-admin`.
- Never show a raw enum, a code (SIG, UBL, ...), or an ordering number to staff. Use `labels.ts`.
- "Not available" (failed to load) is different from "Not provided" (never filled in). Use `Field`/`FieldGrid`.
- Every destructive or outward-facing action goes through `ConfirmDialog` and states its consequence; rejections require a reason.
- Media type comes from the MIME type or file, never the field name (`detectMediaKind`, `MediaPreview`).
- Typed interfaces in `retailApi.ts` predate the real responses. Check the real shape with a live read-only call before trusting a type, and extend `2026-12-09-retail-api-fields.md`.
- Line endings are CRLF. Edit with the Edit tool, or normalise in scripts.
- Never enter passwords or click real destructive actions against the test environment. Sign in is done by the user.
- Commit only when the user asks.
- Verification per task: `npx tsc --noEmit`, `npx eslint <touched files>`, `node --test src/`, and a browser check with real data.

## Review Focus

1. **A customer with no wallet, no virtual account or no KYC (404 responses):** list rows and deep links show "No wallet yet" style text, never an error banner.
2. **Symplus down or returning `{ error }` inside a 200:** the page shows a section-level notice and the rest still works.
3. **Large result sets (118 transactions, 206 sign-ins, 48 cash accounts):** paging, filters and CSV export act on the whole filtered set, not just the loaded page, or say plainly that they do not.
4. **Filters that match nothing, and a stale URL (`?page=99`, unknown `status`):** an empty state with a clear-filters control, never a blank table or a crash.
5. **Deleting or rejecting while a request is in flight (double click):** the confirm dialog locks, one request is sent.

---

## File Structure

- Create `src/lib/useUrlState.ts` (+ `.test.ts`): parse and serialise list filters to the URL.
- Create `src/components/kyc/` (move `KycDocuments.tsx`, `ReasonDialog.tsx` from the customer page's `identity/`): shared by the customer page and the KYC queue.
- Rebuild per page under `src/app/dashboard/retail/<page>/_components/`.
- `src/lib/labels.ts` gains labels as new enums appear (fund status, product type, education status), each with a test.

---

### Task 1: Shared URL filter state

**Files:**
- Create: `src/lib/useUrlState.ts`, `src/lib/useUrlState.test.ts`
- Modify: `src/app/dashboard/retail/customers/page.tsx` (use it instead of its inline copy)

**Interfaces:**
- Produces: `parseListParams(search: URLSearchParams, defaults: { size: number }): { page: number; size: number; q: string; filters: Record<string,string> }` (pure; clamps `page` to >= 1 and `size` to one of 10/25/50/100; ignores unknown keys), `buildListQuery(state): string` (omits defaults), and `useUrlList(defaults)` returning `{ state, set(patch), clear() }` with 300 ms debounced `q`.

- [ ] **Step 1: Write failing tests** `useUrlState.test.ts`: `parseListParams(new URLSearchParams('page=-3&size=7'), {size:10})` gives `page 1, size 10`; `buildListQuery` of the default state is `''`; round trip of `q=samuel&status=Active&page=2` is lossless.
- [ ] **Step 2: Run** `node --test src/lib/useUrlState.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the pure functions and the hook in `src/lib/useUrlState.ts`; the hook wraps `useRouter`, `usePathname`, `useSearchParams` and uses `router.replace` with `{ scroll:false }`.
- [ ] **Step 4: Refactor** the customers list onto the hook, behaviour unchanged.
- [ ] **Step 5: Run** tsc, eslint on touched files, `node --test src/`. Browser: `?q=samuel&status=Active` still restores filters.
- [ ] **Step 6: Commit** `refactor: shared URL list state`

### Task 2: Move KYC components to a shared place

**Files:**
- Move: `customers/[id]/_components/sections/identity/KycDocuments.tsx`, `ReasonDialog.tsx` to `src/components/kyc/`
- Modify: `IdentitySection.tsx` imports

**Interfaces:**
- Produces: unchanged exports `KycDocuments({ userId })`, `ReasonDialog`, `dataUri(base64, mime)`.

- [ ] **Step 1: Move** with `git mv`, fix imports (`errorMessage`, `isNotFound` come from `useCustomer`; move those two helpers to `src/lib/apiError.ts` and re-export from `useCustomer`).
- [ ] **Step 2: Run** tsc and eslint. Browser: `?section=identity` still opens a document image.
- [ ] **Step 3: Commit** `refactor: share KYC components`

### Task 3: KYC review queue (`retail/kyc`, 942 lines)

**Files:**
- Rewrite: `src/app/dashboard/retail/kyc/page.tsx` as a thin page; create `kyc/_components/QueueTable.tsx`, `KycReviewDrawer.tsx`

**Interfaces:**
- Consumes: `useGetPendingKycQuery` (items are `{ profile, kyc }`), `KycDocuments`, `ReasonDialog`, `useApproveKycMutation`, `useRejectKycMutation`, `kycStatusLabel`, `riskLabel`, `maskBvn`, `useUrlList`.
- Produces: queue page; a row opens a drawer with the KYC summary, `KycDocuments` and approve/reject; a "Open customer" link goes to `/dashboard/retail/customers/{id}?section=identity`.

- [ ] **Step 1: Read** the current page and call `GET /retail/users/kyc/pending` live; record the shape (KPI counts, paging) in the fields spec.
- [ ] **Step 2: Build** the queue with status filter (Pending, Approved, Rejected), search and URL paging; show waiting time ("3 days") instead of raw timestamps.
- [ ] **Step 3: Drawer** with approve (ConfirmDialog) and reject (ReasonDialog, required reason); invalidate the queue after either.
- [ ] **Step 4: Remove** the page's 5 `any` casts and its own modal code.
- [ ] **Step 5: Verify** tsc, eslint, browser with a pending customer if one exists; otherwise confirm empty state and that Approve/Reject dialogs open and cancel. Do not confirm real approvals.
- [ ] **Step 6: Commit** `feat: kyc review queue`

### Task 4: Transactions (`retail/transactions`, 407 lines)

**Files:**
- Rewrite: `retail/transactions/page.tsx`; create `transactions/_components/TransactionsList.tsx`, reuse `customers/[id]/_components/sections/money/TransactionsTable.tsx` columns by moving the column builder to `src/components/transactions/columns.tsx`.

**Interfaces:**
- Consumes: the retail-wide transactions endpoint already used by this page (confirm name and params from `retailApi.ts`), `transactionTypeLabel`, `transactionCategoryLabel`, `transactionStatusLabel`, `formatNaira`, `useUrlList`.
- Produces: `buildTransactionColumns(opts: { showCustomer: boolean })`.

- [ ] **Step 1: Read** page and endpoint; live-call it and write down real filter names and `type` values.
- [ ] **Step 2: Move** the column builder out of the customer money table; both pages use it.
- [ ] **Step 3: Build** filters (product, type, status, date range, search by reference) in the URL; customer name links to the customer's Money tab.
- [ ] **Step 4: Replace** any "Credit / Debit" style filter that matches no real `transactionType`.
- [ ] **Step 5: Verify** filters against real data, plus the empty state; tsc, eslint.
- [ ] **Step 6: Commit** `feat: transactions page on shared components`

### Task 5: Wallets and virtual accounts

**Files:**
- Rewrite: `retail/wallets/page.tsx`, `retail/virtual-accounts/page.tsx`
- Replace: `retail/wallets/[id]/page.tsx` (a stub with a capability notice) with a server redirect to the owner's customer Money tab when the wallet carries `userId`, else a clear "not found" state.

**Interfaces:**
- Consumes: `useGetRetailWalletsQuery(filter)`, the virtual accounts list hook, `useSuspendWalletMutation`, `useActivateWalletMutation`, `ConfirmDialog`, `StatusChip`, `formatNaira`.

- [ ] **Step 1: Read** both pages and live-call the list endpoints; note totals and status values.
- [ ] **Step 2: Wallets**: table with owner, wallet number (copy), balance, status; suspend/activate through `ConfirmDialog` stating the consequence; row opens the customer Money tab.
- [ ] **Step 3: Virtual accounts**: same pattern; show account number, name, status, deposit limit.
- [ ] **Step 4: Remove** the unreachable "wallet details" stub or redirect it.
- [ ] **Step 5: Verify** tsc, eslint, browser; open a suspend dialog and cancel.
- [ ] **Step 6: Commit** `feat: wallets and virtual accounts pages`

### Task 6: Mutual funds admin (`mutual-funds`, `mutual-funds/[id]`, about 1,800 lines, 16 `any`)

**Files:**
- Rewrite both pages as thin pages with `_components/` (`FundForm.tsx`, `FundList.tsx`, `FundDetail.tsx`).

**Interfaces:**
- Consumes: the fund catalogue hooks in `retailApi.ts`, `MediaPreview` for the cover image, `ConfirmDialog` for publish/unpublish/delete.

- [ ] **Step 1: Read** both pages and the fund catalogue types; live-call the list and one detail; note which fields are really returned.
- [ ] **Step 2: Type** the form and payloads (no `any`); keep auto-assigned ordering internal and expose "Move up / Move down" only if ordering matters to staff, never a number input.
- [ ] **Step 3: Cover image** through `MediaPreview` (the page uses a bare `<img>` with opacity); validate type and size before upload.
- [ ] **Step 4: Destructive actions** (delete, deactivate) behind `ConfirmDialog`.
- [ ] **Step 5: Verify** create and edit forms open, validation messages appear, tsc and eslint clean. Do not save changes to real catalogue entries without the user's go-ahead.
- [ ] **Step 6: Commit** `feat: mutual funds admin on shared components`

### Task 7: Portfolio settings and stock catalog (`portfolio` 805 lines, `stock-catalog` 1,919 lines, 19 `any`)

**Files:**
- Rewrite `retail/portfolio/page.tsx`; split `retail/stock-catalog/page.tsx` into `_components/` (list, form drawer, image upload, bulk actions).

**Interfaces:**
- Consumes: category and product hooks, `MediaPreview`, `ConfirmDialog`, `FilterBar`.

- [ ] **Step 1: Read** both pages; list every place `displayOrder` is shown or edited (20 references in stock catalog, 10 in portfolio) and decide per place: hide it, or replace with move up/down.
- [ ] **Step 2: Stock catalog**: split the file first with no behaviour change, then remove `any`, then restyle.
- [ ] **Step 3: Images** through `MediaPreview`; any logo/banner field accepts images only and says so.
- [ ] **Step 4: Portfolio settings**: categories and products as separate `SectionCard`s with active toggle behind `ConfirmDialog`.
- [ ] **Step 5: Verify** tsc, eslint, browser; open a form, validate required fields, cancel.
- [ ] **Step 6: Commit** `feat: portfolio settings and stock catalog`

### Task 8: Education (`education` 1,097 lines, `education/[id]` 717 lines)

**Files:**
- Rewrite both as thin pages with `_components/`.

**Interfaces:**
- Consumes: education hooks, `MediaPreview`, `detectMediaKind`, `ConfirmDialog`, `humanizeEnum` (replace the two `.replace(/_/g` calls).

- [ ] **Step 1: Read** both pages and call the list and one detail live; record whether each media field is an image or a video.
- [ ] **Step 2: Display each asset by its real kind** (the original complaint was videos shown as images and the reverse); the upload control states what it accepts and rejects other types before upload.
- [ ] **Step 3: Status labels** via `labels.ts` with a test for any new enum.
- [ ] **Step 4: Verify** with an item that has a video and one with an image.
- [ ] **Step 5: Commit** `feat: education pages on shared components`

### Task 9: Retail dashboard, settings, and the duplicates

**Files:**
- Modify: `retail/page.tsx` (5 lines), `retail/settings/page.tsx` (357 lines), `retail/users/page.tsx` (392), `retail/users/[id]/page.tsx` (621), stubs `devices`, `compliance`, `investments`, `products`, `referrals` (13 to 23 lines, not in the nav).

- [ ] **Step 1: Ask the user** whether `retail/users` and the five unreachable stubs may be removed. `users` looks like an older copy of Customers; nothing in the nav links to it. Do not delete before the answer.
- [ ] **Step 2: If yes**, replace `users` and `users/[id]` with redirects to the matching customer routes, delete the stubs, and extend `navConfig.test.ts` so every remaining route has a nav entry or an explicit "redirect" note.
- [ ] **Step 3: Settings** onto `PageHeader` and `SectionCard`, with `ConfirmDialog` for any save that affects customers.
- [ ] **Step 4: Dashboard** (`retail/page.tsx` is a 5-line shell): decide with the user what it should show (see Open Questions), then build with `StatCard`s that fail independently.
- [ ] **Step 5: Verify** tsc, eslint, `npm run build`.
- [ ] **Step 6: Commit** `chore: remove duplicate retail user pages`

### Task 10: Lint-clean the repo and make it a gate

**Files:**
- Modify: `src/lib/normalize.ts` and every file `npx eslint src` still reports (about 19 errors outside this work at the end of phase one).
- Modify: `package.json` only if the user agrees to add a `lint` check to their workflow.

- [ ] **Step 1: Run** `npx eslint src -f unix` and list files by error count.
- [ ] **Step 2: Replace each `any`** with the real type or `unknown` plus narrowing; where a type is wrong, fix it in `retailApi.ts` using live shapes.
- [ ] **Step 3: Re-run** until `npx eslint src` exits 0 (warnings about `<img>` in the sidebar may stay if the user prefers).
- [ ] **Step 4: Commit** `chore: lint-clean`

### Task 11: Final verification

- [ ] **Step 1: Run** `npx tsc --noEmit`, `npx eslint src`, `node --test src/`, `npm run build`. All must pass.
- [ ] **Step 2: Walk** every page in the nav in the browser (light and dark) and the Review Focus items; record anything unverified.
- [ ] **Step 3: Update** `2026-12-09-retail-api-fields.md` with every new shape found.

---

## Open Questions for the User

1. May `retail/users`, `retail/users/[id]` and the five stub pages (`devices`, `compliance`, `investments`, `products`, `referrals`) be removed or redirected?
2. What should the retail dashboard (`/dashboard/retail`) show? Today it is a 5-line shell.
3. Is "KYC level 40" a level or a points score? Is "Total in naira" on the Symplus net worth really a naira total?
4. Which pages matter most to your team? The tasks are independent after Tasks 1 and 2, so I can reorder.
5. Out of scope unless you add them: Customer Education "Learn" pages (articles, topics, glossary, quiz, webinars), Admin Management, Customer Support (1,329 lines), Activity Logs, Bill Payments, and the PEP review queue.

## Self-Review Notes

- Spec coverage: the user's original complaints map to Task 6 to 8 (images, videos, ordering numbers, raw labels), Task 3 to 5 (labels that do not match the API), and Task 10 (code quality).
- Weakness to be honest about: I have not read these pages yet, so each task begins by reading and live-checking before design, as phase one did. Line counts and `any` counts come from a grep, not a review.
- Proportion: Tasks 6 to 8 are written as outlines because the right design depends on what the pages actually contain.
