# API notes

## Response types come from real sandbox responses

`docs/openapi.yaml` (extracted from the sandbox's Swagger UI) fully describes request bodies,
query parameters and error codes, but defines **no response schemas** for any user-facing
endpoint. The TypeScript response types in `src/api/*.ts` were therefore derived from real
responses captured against the sandbox and saved, sanitised, in `docs/api-samples/` (one file per
endpoint and action, e.g. `auth.login.json`). Each sample records the request, the HTTP status
and the response with tokens, codes, emails, names, phone numbers, account numbers and IDs
replaced by fake values.

When the backend changes a response shape, re-capture the sample and update the type.

## Conventions observed

- Base path: `/api/v1`. Bearer JWT; no refresh token.
- Error bodies: see `errors.*.json` samples. The client normalises every failure to `ApiError`.
- Money is integer kobo everywhere (`₦850,000` = `85000000`).
- Pagination envelope: `{ data: T[], pagination: { total, page, limit, pages } }`
  (notifications adds `unreadCount`).
- Validation errors (400) carry `message` as a **string array** of class-validator sentences
  (`"firstName should not be empty"`). The client splits each on the first word to map it onto the
  matching form field (`errors.400-validation.json`).
- Business errors carry a `code` (`ACCOUNT_SETUP_INCOMPLETE`, `WALLET_NOT_FOUND`, …). The sample
  scrubber redacts any key named `code`; bank / country / error codes were restored by hand because
  they are not secrets. Request-body verification codes stay redacted.
- Login with an unfinished signup returns 401 `ACCOUNT_SETUP_INCOMPLETE` and re-sends the
  verification code; the sign-in page then resumes the signup wizard at the code step.
- Sessions: login returns one bearer token (`expiresIn` seconds; `rememberMe` → 30 days).
  `POST /auth/logout` revokes every token for the user, so sign-out is global.
- `GET /auth/me`, `/setup/progress`, `/dashboard/summary` and `/kyc/status` all return the same
  `onboarding` object (see `src/api/types.ts`), which drives the KYC gate and setup checklist.

## Captured samples

| File                                                                                                                                    | Notes                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `auth.*`                                                                                                                                | Full signup → verify → set password → login → me chain                        |
| `errors.*`                                                                                                                              | 400 validation, 401 unauthorized / bad credentials, 404, 409                  |
| `dashboard.*`, `setup.*`, `salary-account.*`, `wallets.list` / `wallets.create`, `transactions.*`, `split-runs.*`, `notifications.list` | Populated (KYC approved, income set, one wallet, one simulated salary credit) |
| `split-rules.*`, `beneficiaries.list`, `wallets.activity`                                                                               | Still empty lists (Phases 5–6 will populate them)                             |
| `banks.list`, `categories.list`, `kyc.countries`, `wallets.accent-colors`                                                               | Reference data                                                                |

Populated shapes were captured on 2026-12-11 after KYC approval, `PUT /setup/income`, one
`POST /wallets` and one `POST /salary-account/simulate-credit`. Still provisional: `SplitRun.skipped`
item shape (no run has skipped a rule yet) and split-rule / beneficiary responses.

## Dashboard (Phase 4)

- `GET /dashboard/summary`: `salaryAccount` (status, account list with full numbers, masked number,
  balance), `income` (null until set), `splitAllocation`, `wallets` (`total` is kobo; counts are
  wallets), `nextSplitRun` (`date` null without income; `fundStatus` 'available' | 'unavailable'),
  `partition` (`baselineSalary` null without income, `remainingPercent` 0–100), `unreadNotifications`,
  `onboarding`. The response's `onboarding` is pushed into the auth slice.
- `GET /dashboard/cash-flow?from&to`: default last 9 months, monthly buckets; daily when the window
  is ≤ 62 days. `monthOverMonth.changePercent` is null when the previous month is 0.
- `GET /wallets` returns a bare array (not paginated). `GET /transactions` is paginated with
  `type=all|wallet|beneficiary|salary`, `direction`, `status`, `search`, `from`, `to`.
- `GET /notifications` adds `unreadCount` to the page; mark-read endpoints are `POST`.
- `PUT /setup/income` returns `{ income, onboarding }`; `income.nextPayday` is computed server-side.

## KYC (decided 2026-12-11)

- Steps: `PUT /kyc/profile` (country + phone) → identity → `POST /kyc/liveness` (selfie,
  multipart). `GET /kyc/status` returns `currentStep` plus per-step status, `attemptsRemaining`
  and `retryAvailableAt`; the stepper resumes from it. `GET /kyc/countries` lists countries with
  `region` (`nigeria` | `international`) and allowed `methods`; never hardcode.
- Nigeria: `POST /kyc/identity/nigeria` `{ method: 'bvn' | 'nin', idNumber }`, checked with Dojah
  and name-matched to the account. **Sandbox test values: BVN `22222222222`, NIN `70123456789`**;
  any other number tests the failure path. Errors: 422 (not found / name mismatch, see `code`),
  429 daily attempt limit, 503 provider unavailable.
- International: `POST /kyc/identity/international` multipart `{ documentType: 'passport' |
'drivers_license', front, back? }`, PNG/JPG max 2MB each. Any test image is fine in development.
  Client validates type and size before upload and shows a preview; `back` only when relevant.
- Liveness: `POST /kyc/liveness` multipart `{ selfie }`. 409 = identity step not completed;
  422 = no face / not live / face mismatch (`code`). Success approves KYC and feeds the
  "Identity Approved" modal.
- `POST /salary-account/identity` adds a BVN/NIN later when the salary account shows
  `actionRequired: 'add_bvn_or_nin'` (international users).
- Admin endpoints are never used.
- Samples: `kyc.status.json` (fresh account), `kyc.profile.put.json`, `kyc.identity.nigeria.json`
  (BVN passed), `kyc.liveness.json` (approved; carries `message` + `detail` for the modal) and
  `kyc.status.completed.json`. Each step returns the full status object, so the stepper re-renders
  from the response without a second request. Sandbox note: liveness approved a blank 1x1 PNG, so
  no real face check runs there; attempts still decrement (identity 3/day, liveness 5).

## Wallets and beneficiaries (Phase 5, observed 2026-12-11)

- Updates are `PATCH` for both `/wallets/{id}` and `/beneficiaries/{id}` (the contract and
  Swagger agree; `PUT` is not accepted).
- `GET /wallets` is a bare array; `GET /wallets/activity`, `/wallets/{id}/transactions`,
  `GET /beneficiaries` and `/beneficiaries/{id}/transactions` are paginated
  (`{ data, pagination }`). `GET /wallets/{id}` adds `stats { availableBalance, totalAllocated,
  totalMovedBack }` and `linkedRule` (observed `null`; its shape is typed provisionally as
  `LinkedRule` in `src/api/beneficiaries.ts` until Phase 6 links a rule).
- `POST /wallets/{id}/move` with more than the balance: 422 `INSUFFICIENT_BALANCE` with an extra
  `available` (kobo) field, which the error normaliser keeps in `details.available` and the Move
  modal shows. The success shape is not captured yet (the test wallet had no balance); the detail
  page refetches after a successful move instead of trusting the response.
- `POST /beneficiaries/resolve` is called as soon as a bank is chosen and the 10th digit is typed
  (debounced through the slice, stale lookups discarded by `bankCode:accountNumber` key). 422
  `ACCOUNT_NOT_FOUND` for an unknown account; `BENEFICIARY_EXISTS` is a 409 on create.
- List rows carry `maskedAccountNumber` (`*****6789`); only `GET /beneficiaries/{id}` returns the
  full `accountNumber`, so lists never show it and the detail page offers a copy button.
- `GET /banks` returns 374 banks sorted by name (cached 24h server-side); `GET /categories` 11
  slugs; `GET /wallets/accent-colors` 8 keys with hex values (used for the wallet swatches).
- Sandbox lookup: the only account that resolved was Flutterwave's documented Access Bank (044)
  test account; the number is kept out of the repo (samples show a fake one). Creating it twice
  reproduces the 409.
- `GET /setup/progress` is refetched after the first wallet / beneficiary is created so the
  dashboard checklist and the setup modal advance without a reload.

## Split rules and runs (to verify)

The contract is inconsistent about percentages: `CreateSplitRuleDto.value` says "percent of
salary", `POST /split-runs` says "Rules run by priority (lower first). Percentage rules apply to
the current balance." Before building the preview, test on the sandbox (income → mixed rules →
simulate-credit → run → compare) and record the result here:

- **Observed behaviour:** _pending_.
- Rounding of fractional kobo: _pending_.
- `GET /split-rules/summary` is the source of truth for allocated / remainder; the client preview
  is an estimate until saved. Runs list `skipped` rules with a reason; show them.

## Auth details

- `POST /auth/email/verify`: a code is invalidated after 5 wrong attempts; show remaining attempts
  / lockout messaging. `resendAvailableInSeconds` drives the resend countdown.
- Token storage: proposal pending user approval (see CLAUDE.md). 401 → clear session, sign-in.

## Simulate credit

`POST /salary-account/simulate-credit` `{ amount (kobo), senderName?, narration? }` runs the real
credit flow and auto-splits when the amount is at least half the expected salary. The UI exposes
it only when `VITE_ENABLE_SIMULATION=true`, labelled as a sandbox / testing feature. 403 codes:
`SIMULATION_DISABLED`, `KYC_REQUIRED`.

Observed 2026-12-11 (`salary-account.simulate-credit.json`): 201 with `{ transaction, autoSplit,
splitRun }`. With income ₦850,000 and a credit of the same amount, `autoSplit: true` and a run was
created immediately; with no split rules its `status` is `failed`, `toWallets`/`toBeneficiaries` 0,
`skipped: []`, `transactions: []`. The UI explains that case ("add an active split rule first").
Below half the expected salary no run is created (`splitRun: null`, per the contract; not yet
observed).
