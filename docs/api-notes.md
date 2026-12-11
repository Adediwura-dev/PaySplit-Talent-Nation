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

| File                                                                                            | Notes                                                        |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `auth.*`                                                                                        | Full signup → verify → set password → login → me chain       |
| `errors.*`                                                                                      | 400 validation, 401 unauthorized / bad credentials, 404, 409 |
| `dashboard.*`, `split-rules.*`, `setup.*`, `kyc.status`, `salary-account.get`                   | Empty new-user shapes (no KYC yet)                           |
| `wallets.*`, `beneficiaries.list`, `transactions.list`, `split-runs.list`, `notifications.list` | Empty paginated lists                                        |
| `banks.list`, `categories.list`, `kyc.countries`, `wallets.accent-colors`                       | Reference data                                               |

Populated shapes (wallets with balances, rules, transactions) will be captured once the sandbox
account passes KYC and has data; types marked `// TODO verify populated shape` are provisional.
