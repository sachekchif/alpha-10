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

## 3. Global Wallets and Virtual Accounts — optional for MVP

The global pages are useful only if staff need to search wallets or virtual accounts across all customers, rather than opening an individual customer record.

### 3.1 Global wallets

If platform-wide wallet search is needed at launch and no suitable list endpoint exists, add:

**Proposed:** `GET /api/retail/wallets`

Suggested filters: `page`, `pageSize`, `search` (wallet/customer ID, customer name/email/phone, or account number), `status`, `minBalance`, `maxBalance`, `from`, `to`, `sortBy`, and `sortDirection`.

The response should include wallet/customer identifiers, balance, status, and relevant timestamps. If staff can handle the required work through customer records, defer this endpoint and keep the global page out of MVP navigation.

### 3.2 Global virtual accounts

If platform-wide virtual-account search is needed at launch and no suitable list endpoint exists, add:

**Proposed:** `GET /api/retail/virtual-accounts`

Suggested filters: `page`, `pageSize`, `search` (customer, account number, or bank), `status`, `customerId`, `from`, `to`, `sortBy`, and `sortDirection`.

The response should include virtual-account/customer identifiers, account number, bank/provider, status, and created/updated timestamps. If staff can handle the required work through customer records, defer this endpoint and keep the global page out of MVP navigation.

## 4. Bill payments — depends on the operating model

If bill payments are provided by an external service and staff will use that provider's portal to investigate issues for MVP, no bill-payment admin API is requested for launch.

If staff need to investigate payments from this admin panel, expose the bill-payment records the backend already receives or stores from the provider. The admin screen could then show the customer, reference, service/provider, amount, status, and failure details.

The admin panel does not need to connect directly to the external provider if the backend already integrates with it.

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
