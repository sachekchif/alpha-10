# Backend MVP API Handoff — General Admin and Retail

**Audience:** Backend engineering
**Purpose:** Identify the APIs needed for the General and Retail admin areas to use live data for MVP, while avoiding duplicate implementations of existing endpoints.

## Scope and implementation rule

This handoff covers the shared General admin dashboard and Retail admin operations. It does not request a new implementation of endpoints already present in the Admin or Retail Swagger specifications.

Before creating an endpoint, compare it with the current specifications:

- `admin_swagger.json`
- `retail_swagger.json`

If an endpoint already exists, extend it only where a filter or response field required by the MVP is missing. If it already supplies the required data, no backend change is requested.

Endpoint paths below are proposed contracts for missing functionality; they are not claims that those routes already exist.

## 1. General Admin APIs needed for MVP

These are proposed only where no existing API already supplies the required data.

### 1.1 General dashboard overview

**Proposed:** `GET /api/admin/dashboard/overview`

The General dashboard needs live account/customer totals, transaction totals, inflow/outflow, and trend comparisons. It should support the dashboard's reporting period and product-segment selection.

Suggested parameters:

- `period`: `today`, `week`, `month`, or `custom`.
- `from`, `to`: date-time boundaries for a custom range.
- `segment`: `all`, `retail`, or `corporate`, limited to products enabled for the admin.

### 1.2 General transaction-flow chart

**Proposed:** `GET /api/admin/dashboard/transaction-flow`

The General dashboard chart needs time-bucketed transaction inflow and outflow for the selected period and segment.

Suggested parameters:

- `from`, `to`: chart date range.
- `interval`: `hour`, `day`, `week`, or `month`.
- `segment`: `all`, `retail`, or `corporate`.

The UI's `24H`, `7D`, `30D`, and `90D` selections can be translated into date ranges and intervals.

### 1.3 General transaction ledger and details

**Proposed:**

- `GET /api/admin/transactions`
- `GET /api/admin/transactions/{id}`

The General ledger needs a unified list and detail view. The existing Retail transfers endpoint is not a replacement for a General ledger if the General view is expected to include multiple enabled products.

The list should provide pagination, search, date range, status, type, segment, amount range, and sorting as needed by the screen. It should return stable transaction identifiers, customer/reference information, amount, status, timestamp, and failure details where available.

Do not include a product in `segment=all` unless its transactions are actually included in the response.

### 1.4 General activity feed

Use the existing audit/event API if it already contains the operational events needed by the dashboard. Otherwise, propose:

**Proposed:** `GET /api/admin/activity`

The feed should support pagination, date range, category, segment, actor, status, and search where needed. It should provide event time, actor, affected customer or entity, summary, and a linkable reference.

## 2. Existing Retail APIs — use them; do not recreate them

### 2.1 Retail customers

**Existing:** `GET /api/retail/users`
Documented in `retail_swagger.json`.

The endpoint already supports:

- `page`, `pageSize`: paginated results.
- `status`: customer account status.
- `kycStatus`: customer KYC status.
- `search`: customer lookup.

No new customer-list endpoint is requested. Please confirm that `search` covers the identifiers staff need: customer name, BVN, phone, email, and customer ID. Add a separate customer-ID parameter only if the existing search does not support it.

### 2.2 Retail transfers

**Existing:** `GET /api/retail/transfers`
Documented in `retail_swagger.json`.

The endpoint already supports:

- `page`, `pageSize`: paginated results.
- `status`: filter by transfer status.
- `search`: find a transfer by supported text fields.
- `from`, `to`: filter by date range.

No new Retail transfer-list endpoint is requested. The MVP does not need `currency`, `direction`, or `channel` filters.

If the Retail Transactions screen requires additional filters, agree on those individually before adding them. Possible examples are transaction type, customer ID, amount range, or sorting, but request these only if the screen actually exposes and needs them.

## 3. Global Retail Wallets and Virtual Accounts — required admin screens

The admin UI needs separate platform-wide search pages for wallets and virtual accounts. These lists are distinct from the per-customer wallet and virtual-account details already available through Retail customer records.

### 3.1 Global wallets

If no suitable list endpoint exists, add:

**Proposed:** `GET /api/retail/wallets`

Suggested filters: `page`, `pageSize`, `search` (wallet/customer ID, customer name/email/phone, or account number), `status`, `minBalance`, `maxBalance`, `from`, `to`, `sortBy`, and `sortDirection`.

The response should include wallet/customer identifiers, balance, status, and relevant timestamps. The admin page will show the API-provided total and paginated wallet records; it will not infer platform-wide balances or status totals from the current page.

### 3.2 Global virtual accounts

If no suitable list endpoint exists, add:

**Proposed:** `GET /api/retail/virtual-accounts`

Suggested filters: `page`, `pageSize`, `search` (customer, account number, or bank), `status`, `customerId`, `from`, `to`, `sortBy`, and `sortDirection`.

The response should include virtual-account/customer identifiers, account number, bank/provider, status, and created/updated timestamps. The admin page will show the API-provided total and paginated account records.

## 4. Bill payments — admin monitoring

The MVP admin panel needs a bill-payment ledger so support and operations staff can search and inspect payment outcomes without using the provider's portal for routine investigation.

If bill payments are provided by an external service, the backend should continue owning that integration and expose the records it receives or stores. The admin panel does not connect directly to the provider.

If no suitable list/detail endpoints exist, add:

- `GET /api/admin/bill-payments`
- `GET /api/admin/bill-payments/{id}`

The list should support pagination, search by reference/customer/biller/service, status, provider, date range, amount range, and stable sorting. Return the customer and transaction references, service/provider, amount/currency, status, timestamp, and provider failure details where available. The details endpoint should provide the same fields plus any safe diagnostic fields useful to staff. No payment initiation, reversal, or provider-management action is requested by this screen.

## 5. Shared requirements for any new or extended list API

Where new backend work is confirmed:

- Apply filtering before pagination and return accurate totals.
- Set a maximum page size and use stable sorting.
- Document date-boundary and timezone behavior.
- Validate filter values and return clear validation errors.
- Enforce permissions on the server.
- Avoid exposing unnecessary sensitive customer or payment information.

## Existing API references

- Admin: `admin_swagger.json`
- Retail: `retail_swagger.json`
- Corporate: `corporate_swagger.json` (reference only; this handoff does not request Corporate product work)
