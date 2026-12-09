# Retail customer API: observed response shapes

Captured 2026-12-09 from the test API (`/alphaten-admin`) with a SuperAdmin session, read-only GETs. Shapes only; no personal data. All responses use the envelope `{ statusCode, statusMessage, data }`. Failures return a non-200 status with `statusMessage` text and no `data`.

## Important findings

1. **Symplus calls often fail upstream.** In the test environment `/networth`, `/position`, `/symplus` and `/fixed-returns` returned HTTP 500 with a message like "Failed to fetch net worth: ... 401 (Unauthorized)". `/mutual-funds` and `/bonds` return HTTP 200 but with `data.symplusHoldings = { error: "<text>" }` next to `data.localAccounts`. The UI must treat "Symplus unavailable" as a normal state, shown per panel, with the raw upstream text hidden behind a "Details" toggle.
2. **Some 404s are normal, not errors.** `/kyc` returns 404 "KYC profile not found" when the customer never submitted KYC. `/referred-by` returns 404 "No referrer found". Show "Not submitted" and "No referrer", not an error state.
3. **The list does not include `kycStatus` or wallet balance.** Only the detail endpoint carries them (and `kycStatus` was `null` for the sampled customer). The list filter `kycStatus` still works as a query parameter.
4. **The detail endpoint is nested**, not flat (see below). Existing code reading `RetailUser` fields directly from `/users/{id}` must read `data.profile`.
5. **Risk profile uses snake_case** for some fields: `edd_required`, `edd_remarks`, `risk_appetite`, `investment_horizon`; others are camelCase (`isPep`, `createdAt`). The `CustomerRiskCategory` (Low/Medium/High) value was not present on the sampled customer.
6. **`identity-validation.photo`** is a long string (likely base64 image). Render with an `<img>` data URI, never as text.

## GET /api/retail/users?page&pageSize&status&kycStatus&search

`data: { users: User[], totalCount, page, pageSize }`

User: `id, firstName, lastName, middleName(null), dateOfBirth, email, username, status, gender, phoneNumber, bvn, photoUrl(null), addressStreet/City/State/Country (often null), biometricLoginEnabled, biometricForTransactionsEnabled, hasSecurityQuestionsConfigured, referralCode, loginAttempts, createdAt, updatedAt`

## GET /api/retail/users/{id}

`data: { profile: User, notificationPreferences, kycStatus (null possible), customerId, wallet, customerAccount, virtualAccount }`

- notificationPreferences: `pushEnabled, emailEnabled, smsEnabled, marketingEnabled, loginAlertsEnabled, transactionAlertsEnabled, loginAlertsLocked, transactionAlertsLocked, deliveryFrequency, deliveryFrequencyOptions[string]`
- wallet: `id, userId, currency, walletNumber, balance(number), status, createdAt, updatedAt`
- customerAccount: `id, userId, customerId, customerSourceReference, gender, phoneNumber, primaryEmail, accountOfficerName, accountOfficerId, createdAt, updatedAt`
- virtualAccount (summary): `id, vNuban, accountName, status`

## GET /api/retail/users/{id}/full

Everything above plus: `kyc(null), kycDocuments[], nextOfKin[], identityValidation, riskProfile, cashAccounts[], transactions[], virtualAccount (full), virtualAccountInflows[], virtualAccountTransfers[], referrals[], referredBy(null), devices[], loginLogs[], portfolios[], securityQuestions[]`

## Other endpoints (data shape)

| Endpoint | `data` |
|---|---|
| `/wallet` | wallet object (above) |
| `/virtual-account` | `id, userId, accountName, productType, vNuban, customerReference, type, status, singleDepositLimit, expireAt, merchantCode, metaProductCode, bvn, firstName, lastName, middleName, email, phone, createdAt, updatedAt, inflows[]` |
| `/cash-accounts` | `[]` (empty for sample) |
| `/transactions?page&pageSize` | `{ transactions[], totalCount, page, pageSize }` |
| `/devices` | `[ { id, userId, deviceName, deviceId, platform, osVersion, manufacturer, model, appVersion, buildNumber, timezone, locale, ipAddress, userAgent, status, lastActiveAt, createdAt, updatedAt } ]` |
| `/login-logs?page&pageSize` | `[]` for sample |
| `/identity-validation` | `id, userId, type, number, email, firstName, status, lastName, middleName, isValid, dateOfBirth, gender, phoneNumber, photo, identificationDocumentUrl(null)` |
| `/risk-profile` | `id, userId, isPep, edd_required, edd_remarks(null), risk_appetite, investment_horizon, version, createdAt, updatedAt` |
| `/security-questions` | `[]` |
| `/kyc/next-of-kin`, `/kyc/documents` | `[]` |
| `/portfolio/groups` | `{ currency, total, groups[] }` |
| `/portfolios` | `[]` |
| `/mutual-funds`, `/bonds` | `{ localAccounts[], symplusHoldings: { error } or holdings }` |
| `/stocks` | `{ stockAccount: null }` with message "No stocks account yet." (200) |
| `/referrals` | `[]` |

## Not yet observed (needs a customer with data)

Shapes of populated `groups[]`, `localAccounts[]`, `transactions[]`, `kyc`, `kycDocuments[]`, `nextOfKin[]`, `loginLogs[]` and `networth` / `position` when Symplus responds. Re-check these when a customer with data is available or Symplus auth works, and extend this file.

## Populated shapes (from a customer with KYC, documents, transactions, cash accounts)

- **`/kyc`** returns `{ profile, kyc, nextOfKin[], documents[] }`, not a flat KYC record.
  - `kyc`: `id, userId, customerId, status (Pending|Approved|Rejected), kycLevel(number), customerRiskCategory (Low|Medium|High), title, motherMaidenName, nationality, maritalStatus, addressStreet/City/State/Country/ZipCode, stateOfOrigin, lga, occupation, employerName, employmentJobTitle, employmentType, estimatedAnnualIncome, sourceOfFunds, sourceOfIncome, bankName, bankAccountName, bankAccountNumber, bankBranchName, identityDocType, identityDocName, identityDocNumber, identityDocIssueDate, identityDocExpiryDate, identityDocIssueAuthority, nationalId, remarks, dateCreated, dateUpdated`
  - **Risk category lives here** (`kyc.customerRiskCategory`), not in `/risk-profile`.
  - `nextOfKin[]`: `id, kycId, userId, title, firstName, lastName, otherNames, gender, relationship, phoneNumber, emailAddress, addressStreet/City/Country/ZipCode, createdAt, updatedAt`
  - `documents[]`: `id, kycId, userId, documentType, documentMimeType, documentTypeDescription, remarks, status, kycPoints, createdAt, updatedAt`
- **Document types are codes** (`SIG`, `UBL`, `PIX`, `IDN` seen). Always show `documentTypeDescription`, never the code. `documentMimeType` decides image vs video vs PDF.
- **`/full` and `/users/{id}` carry `kycStatus`/`kyc` too**, so the detail header can read KYC status from `/users/{id}`.
- **`/cash-accounts[]`**: `id, userId, customerId, customerSourceReference, accountNumber, accountType, fundAccountNo, fundAccountId, externalReference, subscriptionReference, accountName, gender, phoneNumber, primaryEmail, accountOfficerName, accountOfficerId, createdAt, updatedAt`
- **`/mutual-funds` `localAccounts[]` has the same shape as cash accounts** (48 entries on a customer with 48 cash accounts). It is not a list of fund holdings; real holdings are in `symplusHoldings`, which was an error here. Label this "Fund accounts", not "Holdings".
- **`/transactions` `transactions[]`**: `id, customerId, userId, category, transactionType, status, debitAccount, debitAccountName, creditAccount, creditAccountName, amount, currency, fundAccountId, fundId, quantity, interest, transactionNo, penaltyAmount, description, reference, externalReference, sessionId, transactionDate`
  - `category` values seen: `FixedDeposit`, `CashDeposit`, `Wallet`, `MutualFund`
  - `transactionType` values seen: `FixedDepositPlacement`, `CashInflow`, `WalletDebit`, `WalletTransfer`, `MutualFundSubscription`, `MutualFundTopUpSubscription`
  - `status` values seen: `Successful`, `Pending`, `Failed`
  - The existing page's type filter offers "Credit / Debit", which matches none of the real `transactionType` values. Money in/out must be derived (for example `CashInflow` = in; `WalletDebit`, `WalletTransfer` = out), not filtered on that value.
- **`/login-logs[]`**: `id, userId, continuationId, status, isNewDevice, deviceId, deviceName, platform, osVersion, manufacturer, model, appVersion, buildNumber, timezone, locale, ipAddress, userAgent, failureReason, createdAt, completedAt`
- **`/full` grows with history** (206 login logs and 50 transactions for one customer). Use the per-section endpoints with paging; use `/full` only when everything is truly needed.
- **List page statistics are page-local.** The current list page computes "Active", "Pending KYC", "Dormant" etc. from the current page of results only, and the list data has no KYC field, so those cards are misleading. Only `totalCount` is trustworthy.

## Symplus shapes when Symplus responds (customer with data)

These differ from what the app's older types assumed:

- **`/networth`** `data: { customerId, netWorthAmount, positions: [ { module_name, customer_id, currency_id, currency_name, net_worth_amount, session_id } ] }`. The total is `netWorthAmount`; there is no `totalNetworth`, `cashBalance` or `investmentsBalance`.
- **`/position`** `data: { customerId, positions: [ { customer_id, customer_name, product_id, product_name, account_id, currency_id, currency_name, current_balance, current_value, session_id } ] }`. Rows are snake_case and live under `positions`, not `assets`.
- **`/portfolio/groups`** `data: { currency, total, groups: [ { code, title, currentValue, investmentCount } ] }`. An object with `groups`, not an array. The group name is `title`, and the value is `currentValue`.
- Symplus availability varies by customer and over time: the same endpoints failed with an upstream 401 for another customer in the same session.
