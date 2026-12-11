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

## Split rules and runs (verified on the sandbox 2026-12-11)

The contract contradicts itself (`CreateSplitRuleDto.value`: "percent of salary"; `POST
/split-runs`: "percentage rules apply to the current balance"). Both are true, for different
calculations. Experiment on the dev account with wallets only (no beneficiaries, so nothing left
the sandbox): income set to ₦1,000,000, balance ₦850,000, six "TEST" wallets, rules created and
run with `POST /split-runs`, everything deleted afterwards (wallets delete only when empty, so
money was moved back first). Raw numbers are in the samples named below; `src/lib/split.ts`
replays each one in `split.test.ts`.

| #   | Question                       | Observed behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Sample                                                                                                                                                                                                            |
| --- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Percentage base                | A run takes the salary-account **balance at the start of the run** (`baseAmount`). 10% with salary ₦1,000,000 and balance ₦850,000 moved ₦85,000. The rule's `plannedAmount` and the summary said ₦100,000 (salary-based, see 8).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `split-runs.run-now.percentage-base.json`, `split-rules.create.json`                                                                                                                                              |
| 2   | Running balance                | Percentages are taken from the **base amount, not from what is left**. Fixed ₦200,000 (priority 1) then 10% (2) then 10% (3) on ₦850,000 moved ₦200,000 / ₦85,000 / ₦85,000, not ₦65,000 / ₦58,500.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `split-runs.run-now.running-balance.json`                                                                                                                                                                         |
| 3   | Rounding                       | Fractional kobo are **rounded down** (floor), never to nearest: 33.33% of 100,000,003 kobo → 33,330,000 (not …001); 12.5% → 12,500,000; 33.33% of 54,170,003 → 18,054,861; 33.33% of 33,406,642 → 11,134,433. Leftover kobo simply stay in the salary account (balance 54,170,003 after the run). Confirmed on four runs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `split-runs.run-now.rounding.json`, `…skipped.json`, `…second.json`                                                                                                                                               |
| 4   | Over-allocation at create time | Checked against the **expected monthly salary**, never the balance, on create and PATCH: 422 `ALLOCATION_EXCEEDS_SALARY` "Your split rules would add up to more than 100% of your salary." with `unallocatedAmount` (kobo) and `unallocatedPercent` = the room left. Rejected: fixed ₦2,000,000 (> salary), 70% when 45.83% existed, fixed ₦700,000 when ₦458,300 existed. Accepted: fixed ₦600,000 while the balance was ₦541,700 (fits the salary), and a rule that lands on exactly 100%. Value limits: percentage 0.01–100 with ≤ 2 decimals (3 decimals → 400 "value must be a number conforming to the specified constraints"; 100.01 → 422 `INVALID_RULE_VALUE` "A percentage must be between 0.01 and 100."); fixed = whole kobo ≥ ₦1.00 (100.5 or 1 kobo → 422 "A fixed amount must be a whole number of kobo of at least ₦1.00."); value 0 → 400 "value must be a positive number"; priority 1–100 (0 / 101 → 400). | `errors.422-allocation-exceeds-salary.json`, `….percent.json`, `….patch.json`, `errors.422-invalid-rule-value.json`, `split-rules.create.fixed-above-balance.json`, `split-rules.create.exactly-100-percent.json` |
| 5   | Skipped rules                  | A rule whose amount exceeds what is **left** at its turn is skipped **whole** (no partial fill); later rules still run and the run's `status` is `partial`. `skipped: [{ ruleId, ruleName, amount, reason: "insufficient_funds" }]` where `amount` is what the rule asked for. Seen for a fixed rule above the balance and for a 40% rule after a fixed rule had used most of the balance (the 5% rule behind it still ran).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `split-runs.run-now.skipped.json`, `split-runs.run-now.percentage-skipped.json`                                                                                                                                   |
| 6   | Priority                       | Duplicate priorities are **allowed** (201). Lists and runs order by `priority` ascending, then **`createdAt`** ascending (renaming a rule to "AAA…" did not move it; with two rules on the same priority that together exceed the balance, the earlier-created one ran and the later one was skipped: `split-runs.run-now.same-priority.json`). PATCH `priority` re-orders immediately (the list is sorted on read; there is no renumbering). PATCH accepts partial bodies (`value` alone worked despite the contract's note).                                                                                                                                                                                                                                                                                                                                                                                                | `split-rules.create.duplicate-priority.json`, `split-rules.update.priority.json`, `split-rules.list.populated.json`                                                                                               |
| 7   | Paused rules                   | Ignored by runs and by the summary (`activeRules`, `totalAllocated`, `segments` all exclude them); `GET /split-rules?status=paused` lists them. `destination.paused` on a rule refers to the destination, not the rule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `split-rules.update.pause.json`, `split-rules.summary.with-paused.json`                                                                                                                                           |
| 8   | Summary baseline               | `baselineSalary` = `/setup/income` monthly amount. `totalAllocated` = every active rule planned against that salary (fixed value, or floor(percent × salary)); `remainder` = salary − total; `allocatedPercent` / segment `percent` are rounded to **1 decimal** (33.33% shows 33.3). `overAllocated` stayed `false` even at exactly 100% (the API rejects anything above). Lowering the income below the plan made it `true` with `allocatedPercent` 200 and `remainder` clamped to 0 (`split-rules.summary.over-allocated.json`); existing rules are not rejected or paused, so the UI must warn.                                                                                                                                                                                                                                                                                                                           | `split-rules.summary.populated.json`, `….fully-allocated.json`                                                                                                                                                    |
| 9   | Run twice                      | No 409. The second run splits **whatever is left** again as a new base (percentages re-apply, fixed rules that fit run again). With a zero balance the run is refused: 422 `NOTHING_TO_SPLIT` "Your salary account is empty." (`errors.422-nothing-to-split.json`); with no active rules: 422 `NO_ACTIVE_RULES` "Add or resume a split rule first." (`errors.422-no-active-rules.json`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `split-runs.run-now.second.json`, `split-runs.list.populated.json`                                                                                                                                                |

Also observed:

- `POST /split-runs` returns **200** (not 201) with the full run including `transactions`
  (newest first) and `skipped`. `trigger` is `manual`; `status` is `completed` or `partial`.
- `POST /split-rules` → 201 `{ rule, onboarding }`; the rule carries `destination { type, id,
name, label "TEST A (wallet)", color, paused }`, `displayValue` ("10%" / "₦200,000"),
  `plannedAmount` (salary-based) and `allocatedThisMonth`. PATCH and GET return the bare rule.
- 409 `DESTINATION_HAS_RULE` "This destination already has a split rule. Edit that rule instead.":
  **one rule per wallet / beneficiary**. The builder must hide destinations that already have one.
- `POST /wallets/{id}/move` success: 200 `{ message, transaction, wallet }` (`wallets.move.json`).
- `DELETE /split-rules/{id}` and `DELETE /wallets/{id}` → 200 `{ message }`; deleting a wallet
  with a balance is refused, so Move first.
- Simulate-credit below half the expected salary: 201 with `autoSplit: false, splitRun: null`
  (`salary-account.simulate-credit.no-auto-split.json`).

**Not observed in the sandbox** (handled defensively, covered by mocked tests only):

- A run whose beneficiary transfers finish later (`status: processing` / `pending`): the Run Now
  result shows "Processing: transfers still settling"; all sandbox runs used wallets and completed
  synchronously.
- 409 `SALARY_ACCOUNT_NOT_ACTIVE` on `POST /split-runs` (the test account's salary account is
  active): the modal explains that nothing can be split until the account is active.
- 422 `DESTINATION_NOT_FOUND` on create (the builder only offers destinations from the API): mapped
  onto the destination field and the destination list is refetched.
- The `linkedRule` shape on `GET /wallets/{id}` / `GET /beneficiaries/{id}` while a rule is
  attached (the samples were taken before and after, never during): typed as `unknown | null`
  until seen.

**Consequence for the UI:** the summary card and the rule's "planned" amount describe the plan
against the expected salary; the run preview must use the balance. Both are shown, labelled, and
`GET /split-rules/summary` stays the source of truth for the card. The client warns (not
blocks) when a rule fits the salary but not the current balance, because the API only skips it
at run time.

## Transactions (verified on the sandbox 2026-12-11)

Probed with the dev account after a 10% wallet rule and one Run Now, then the money was moved
back and the rule deleted. Samples: `transactions.list.*.json`, `transactions.get.*.json`,
`transactions.export*.json`, `errors.400-*.json`, `errors.404-transaction.json`.

| Topic         | Observed behaviour                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Row fields    | `id, reference ("PAY-YYYYMMDD-XXXXXX"), type, status, title, direction, amount, signedAmount, fee, currency, category, destination { type, id, name }, narration, createdAt, completedAt`. `signedAmount` is negative for money leaving the salary account. Wallet moves show the category of the wallet; salary credits have `category: null`.                                                                                              |
| Types seen    | `salary_credit` (in), `wallet_allocation` (out, a split), `wallet_withdrawal` (in, money moved back from a wallet; title "Moved from <wallet>"). `beneficiary_transfer` is in the contract but could not be produced (no payouts were triggered). The CSV labels them "Salary credit" / "Split to wallet" / "Moved back to salary".                                                                                                          |
| Statuses seen | Only `success`. Wallet moves settle synchronously; `pending` (shown as "Processing") / `failed` / `reversed` are contract values handled from mocks only.                                                                                                                                                                                                                                                                                    |
| Filters       | `type=wallet` includes both allocations and move-backs; `type=salary` = credits only; `type=beneficiary` returned nothing (none exist). `direction=out`, `status=success`, `search=trip` (matched the narration / title) and `from=…&to=…` (inclusive, Lagos) all worked. `page` beyond the last page returns an empty `data` with the real `total`.                                                                                         |
| 400s          | `from=yesterday` → 400 "from must be YYYY-MM-DD" (validation array, no code); `from` after `to` → 400 `INVALID_DATE_RANGE` "\`from\` must be on or before \`to\`." (the UI checks this before sending); `limit=101` → 400; `type=nope` → 400; a non-UUID id → 400 "Validation failed (uuid is expected)". The reference cannot be used as the id.                                                                                            |
| Detail        | `GET /transactions/{id}` = the row plus `recipient { name, type, bankName, maskedAccountNumber }`, `settlementReference` (= `reference` so far), `providerReference` ("sim:…" on the sandbox, never shown) and `splitRuleId` (set on allocations, null otherwise). There is no split-run id on a transaction. 404 `TRANSACTION_NOT_FOUND` "Transaction not found.".                                                                          |
| Export        | `GET /transactions/export` → 200 `text/csv; charset=utf-8`, `content-disposition: attachment; filename="paysplit-statement-YYYYMMDD.csv"`, CRLF rows, columns Reference, Date (WAT), Type, Description, Destination, Category, Status, Direction, Amount (NGN), Fee (NGN), Narration. Same filters as the list (no page / limit). No matches → the header row only. A bad date → 400 JSON. The 5,000-row cap could not be reached (26 rows). |

The file is saved exactly as received (fetched through the axios client with the bearer token as
a blob, saved via an object URL that is revoked afterwards). No CSV is generated client-side, so
there is no formula-injection surface in the app; the API's own quoting is its responsibility.

## Settings and notifications (verified on the sandbox 2026-12-11)

Samples: `users.me.profile.approved`, `users.me.patch.*`, `users.me.notification-preferences.put`,
`users.me.profile-image.*`, `setup.income.put.*`, `auth.password.change`, `auth.logout`,
`notifications.*` and the matching `errors.*` files.

| Endpoint                                         | Observed                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /users/me/profile`                          | `{ user, accountId "USER…", memberSince, tier, namesLocked, salaryAccount { accountNumber, maskedAccountNumber, bankName, accountName, accounts[], balance, … }, income \| null, security { passwordLastUpdated }, notificationPreferences, onboarding }`. `namesLocked` is true once KYC is approved.                                                              |
| `PATCH /users/me`                                | Returns the full profile. Accepts `+2348031234567` and the local `08031234567`; `12` → 422 `INVALID_PHONE` "Enter a valid phone number."; any first / last name while locked → 409 `NAME_LOCKED` "Your name is verified against your ID and can no longer be changed. Contact support if it is wrong."; sending the unchanged name or an empty body is a 200 no-op. |
| `GET` / `PUT /users/me/notification-preferences` | `{ preferences: { push, sms, email } × { salaryReceived, splitCompleted, transferUpdates, accountUpdates }, topics: { <topic>: description }, deliveredChannels: ["email"] }`. PUT is partial: `{ sms: { splitCompleted: false } }` changes only that flag. Non-boolean → 400 with the class-validator message list.                                                |
| `PUT /users/me/profile-image`                    | multipart field `image`; 200 `{ message: "Profile picture updated", profileImageUrl }` (a Google Cloud Storage URL). SVG → 422 `INVALID_IMAGE` "Image must be a PNG, JPG or WebP"; no file → 422 `INVALID_IMAGE` "An image file is required"; > 5 MB → 413 "File too large" (no `code`).                                                                            |
| `DELETE /users/me/profile-image`                 | 200 `{ message: "Profile picture removed", profileImageUrl: null }`, idempotent.                                                                                                                                                                                                                                                                                    |
| `PUT /setup/income`                              | `{ income, onboarding }`; `paydayDay: 31` is accepted and labelled "31st". 400 list for empty employer (min 2), `monthlyAmount` < 100 kobo, `paydayDay` > 31.                                                                                                                                                                                                       |
| `POST /auth/password/change`                     | 200 returns a full session (`accessToken`, `expiresIn: 86400`, `user`, `onboarding`); the previous token gets 401 immediately. Wrong current → 401 `INVALID_CURRENT_PASSWORD`; same as current → 409 `PASSWORD_UNCHANGED`; weak or mismatched → 400 message list. Rate limited: 5 per minute (`x-ratelimit-*` headers, 429 beyond).                                 |
| `POST /auth/logout`                              | 200 `{ message: "You have been signed out." }`; the token gets 401 afterwards. Login is rate limited to 10 per minute.                                                                                                                                                                                                                                              |
| `GET /notifications`                             | Newest first, `{ data, pagination, unreadCount }`; `unreadOnly=true` filters. Types seen: `salary_received` (`data.transactionId`, `data.autoSplit`), `split_completed` / `split_partial` (`data.splitRunId`), plus `salary_account_issued` (`data.status`) and `kyc_approved` (`data.nextStep`) from Phase 4.                                                      |
| `POST /notifications/{id}/read`                  | Returns the notification with `read: true, readAt`; idempotent. Unknown id → 404 `NOTIFICATION_NOT_FOUND`.                                                                                                                                                                                                                                                          |
| `POST /notifications/read-all`                   | `{ updated: n }`.                                                                                                                                                                                                                                                                                                                                                   |

**Consequences for the UI:** the password change keeps the user signed in with the returned token
(no forced sign-out); there is no split-run page, so `splitRunId` notifications link to the
transactions ledger; push and SMS toggles are saved but labelled as not delivered yet.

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
