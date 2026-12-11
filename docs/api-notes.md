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
