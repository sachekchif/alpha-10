# Backend API issues for the Alpha10 admin panel

Tested 2026-12-10 against `https://mobile-test.alpha10group.com/alphaten-admin/api`,
signed in as Super Admin. Method: opened every dashboard page and recorded each request.

## 1. Transactions list: endpoint does not exist

`GET /admin/transactions` returns **404** "The requested endpoint does not exist."

Query sent: `page=1&pageSize=20&segment=all&sortBy=createdAt&sortDirection=desc`
Optional: `search`, `type`, `status` (Successful, Pending, Failed), `from`, `to`,
`minAmount`, `maxAmount`.

Response the panel expects in `data`:

```
{ "items": [ { "id", "segment", "type", "status", "amount", "createdAt",
               "transactionRef", "customerId", "customerName", "accountNumber",
               "counterparty", "currency", "failureReason" } ],
  "totalCount": 0, "page": 1, "pageSize": 20 }
```

The Details button also calls `GET /admin/transactions/{id}` (one item). Not tested,
because the list is empty.

## 2. Bill payments list: endpoint does not exist

`GET /admin/bill-payments` returns **404** "The requested endpoint does not exist."

Query sent: `page=1&pageSize=20&sortBy=createdAt&sortDirection=desc`
Optional: `search`, `status` (Successful, Pending, Failed, Reversed), `provider`,
`from`, `to`, `minAmount`, `maxAmount`.

Response the panel expects in `data`:

```
{ "items": [ { "id", "amount", "status", "createdAt", "transactionRef", "customerId",
               "customerName", "service", "provider", "currency", "failureReason" } ],
  "totalCount": 0, "page": 1, "pageSize": 20 }
```

The Details button also calls `GET /admin/bill-payments/{id}`. Not tested.

## 3. To confirm (not a failed request)

- Support tickets (`GET /admin/support/cases`) show "Customer / No email provided" on
  every row. Please confirm each item includes `customerName` and `customerEmail`.

## 4. Found on the customer and support pages

- Support ticket `SUP-20261108-0002` has a `userId` that `GET /retail/users/{userId}` answers with
  404 "Retail customer not found." The panel cannot show that customer's email or phone.
- `GET /admin/support/cases` and `/{id}` return no customer name or email (`customer` is null).
- `GET /retail/users/{id}/portfolio/groups` listed only mutual funds for a customer who also has
  11 open fixed return placements. The panel now adds them from the fixed returns list.

## What was not tested

Only the calls made when a page opens. Create, update, delete, approve and upload calls
were not run, so that test data was not changed.
