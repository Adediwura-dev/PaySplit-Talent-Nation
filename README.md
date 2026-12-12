# PaySplit

PaySplit routes a user's incoming salary into savings wallets and transfers to other people,
according to split rules the user defines. Rules run every pay cycle, every money movement is
recorded, and the user can watch, pause, edit and replay the split from one dashboard.

This repository is the web client for the PaySplit API (TalentNation assessment). It is a
React + TypeScript single-page app that talks to the sandbox API over a typed Axios client.

## Live demo and status

- **Demo video:** to be added.
- **Live deployment:** the app built successfully on Vercel, but the live URL could not be
  reached from my network at submission time, so the demo was recorded on localhost. Vercel
  project URL (may not load for everyone): <https://paysplit-psi.vercel.app>. I will update this
  line as soon as I can confirm a working link.
- **Run it locally:** `npm install`, copy `.env.example` to `.env` (set `VITE_API_BASE_URL` to
  the sandbox API URL and `VITE_ENABLE_SIMULATION=true`), then `npm run dev` and open
  <http://localhost:5173>.

## Contents

- [Live demo and status](#live-demo-and-status)
- [Getting started](#getting-started)
- [Using the demo](#using-the-demo)
- [Architecture](#architecture)
- [Money logic](#money-logic)
- [Security](#security)
- [API integration](#api-integration)
- [Accessibility and responsive design](#accessibility-and-responsive-design)
- [Testing](#testing)
- [Design fidelity](#design-fidelity)
- [Known limitations](#known-limitations)
- [Deployment](#deployment)
- [Tool choices](#tool-choices)

## Getting started

Requires Node 20 or newer.

```bash
npm install
cp .env.example .env      # set VITE_API_BASE_URL to the API origin
npm run dev               # http://localhost:5173
```

| Variable                 | Purpose                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`      | API origin, with or without `/api/v1` (the client adds it). Required.                       |
| `VITE_ENABLE_SIMULATION` | `true` shows the "Simulate salary credit" sandbox control on the dashboard. Off by default. |

Everything prefixed `VITE_` is embedded in the public bundle, so no secret ever goes in `.env`.

| Command                | What it does                                          |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Dev server with hot reload                            |
| `npm test`             | Unit and component tests once (`test:watch` to watch) |
| `npm run lint`         | ESLint with jsx-a11y, zero warnings allowed           |
| `npm run typecheck`    | `tsc -b` over the app and config projects             |
| `npm run format:check` | Prettier check (`format` to write)                    |
| `npm run build`        | Typecheck, then production build to `dist/`           |
| `npm run preview`      | Serve `dist/` with the production security headers    |

Before every push, run `npm run lint && npm run typecheck && npm run format:check && npm test &&
npm run build` (the same gate a CI workflow would run; the repo has no hosted CI).

## Using the demo

1. **Sign up** with any email you can read: the API emails a six-digit code, then asks for a
   password. Sign-in offers "Remember for 30 days" (see [Security](#security) for what that
   stores).
2. **Verify your identity (KYC).** The sandbox verifies Nigerian identities through Dojah's test
   mode, so use the Dojah sandbox values: BVN `22222222222` or NIN `70123456789`. Any other
   number exercises the failure path. The name on the account must match what Dojah returns,
   and the UI reports the expected name when it does not. For the international route upload any
   PNG or JPG under 2 MB; for liveness, use the camera or upload any selfie-sized image (the
   sandbox does not run a real face check). Never enter real identity data on the sandbox.
3. **Set up the split.** The "Configure your Salary Partitions" modal walks through expected
   salary, a wallet, a beneficiary and a first rule. Everything can also be done from the
   Destination and Split Rules pages.
4. **Watch a split run.** On a deployment with `VITE_ENABLE_SIMULATION=true`, "Simulate salary
   credit" on the dashboard credits the salary account, which triggers the split. "Run split
   now" on Split Rules replays the rules against the current balance. Transactions shows every
   movement, with a printable receipt per row and a CSV statement for the active filters.

No test account credentials are kept in this repository.

## Architecture

```
src/app/          store (root reducer, session restore), router (lazy routes + guards), providers
src/api/          client.ts (one axios instance) + one module per API resource, typed from the contract
src/features/     auth, kyc, dashboard, rules, beneficiaries, wallets, transactions, settings, notifications
                  each: <name>Slice.ts, components/, pages/, hooks/, *.test.tsx next to the code
src/components/   ui/ (design-system primitives only) and layout/ (app shell, page header, 404)
src/lib/          money.ts, split.ts, format.ts, files.ts, validation.ts ... (pure, unit-tested)
src/styles/       index.css: Tailwind import + @theme design tokens, the only place tokens live
docs/             openapi.yaml (contract), api-notes.md, api-samples/ (sanitised real responses),
                  tool-choices.md, demo-script.md; design/ = Figma exports kept locally, not in
                  the repo (Figma is the source of truth)
```

**Data flow.** Components never call the API. A page dispatches a thunk, the thunk calls a
function in `src/api/*`, the slice stores the result as a `Resource<T>` (`idle | loading |
succeeded | failed` plus data and a normalised error) and selectors feed the page. Form
submissions use the same path through a `Mutation` shape, so every screen has loading, empty,
error (with retry) and success states by construction. Server state that several screens read
(balance, rules, summary, notifications) lives in one store so the dashboard, the rules page and
the run preview never disagree; UI-only state (toasts, open modals) stays in React.

**API layer.** `src/api/client.ts` is a single axios instance configured by the store at boot
(`configureClient({ getToken, onUnauthorized })`), which avoids a circular import. Interceptors
add the bearer header, retry safe GETs on network failure (max 2, 300 ms × 3ⁿ), decode Blob
error bodies for the CSV export, and normalise every failure into one `ApiError`
(`{ status, code, message, fieldErrors? }`). Field errors are mapped onto the matching form
fields; everything else surfaces as an inline error state or a toast.

**Routing.** React Router 7 data router with lazy route modules. `RequireAuth`, `RequireGuest`
and `KycGate` are plain guard components; the landing page at `/` redirects a restored session
to the dashboard once `GET /auth/me` confirms it. Transactions keeps its filters in the URL.

**Design system.** Tokens come from the official style guide and live in one `@theme` block.
Primitives (`Button`, `Input`, `Select`, `Switch`, `Modal`, `Card`, `Badge`, `Toast`,
`Skeleton`, `EmptyState`, `ErrorState`, `Spinner`, `Pagination`, `FileDropzone`) own their
accessibility wiring, so feature code never renders a raw input or dialog.

## Money logic

**Kobo everywhere.** Every amount is an integer in kobo behind a branded `Kobo` type
(`src/lib/money.ts`). `kobo()` throws on non-integers, `parseNaira` parses typed strings without
touching floats, `percentOfKobo` works in basis points and rounds down, and `formatNaira` is the
only place a number becomes "₦850,000.00", at render time. `MoneyInput` keeps the naira string
in the form and converts once on submit.

**Two calculations, both shown.** The API validates rules against the **expected salary**
(the "Planned split" card, from `GET /split-rules/summary`, and the 422
`ALLOCATION_EXCEEDS_SALARY` guard). A split run, however, uses the **salary-account balance at
the start of the run** as its base. Verified on the sandbox and recorded in
`docs/api-notes.md`:

- rules execute by priority (ties by creation time);
- a percentage rule takes its share of the base, not of what is left, with fractional kobo
  rounded down;
- a rule that exceeds what remains is skipped whole (`insufficient_funds`) and later rules
  still run;
- paused rules are ignored; a second run splits the remainder again.

`src/lib/split.ts` models this (`previewRun`, `planAllocation`, `allocationRoom`,
`ruleValueError`) and `split.test.ts` replays the recorded runs. The UI labels the two clearly:
"Planned split (based on your expected salary)" for API numbers and "If split now (based on
your current balance)" with an "Estimate" badge for the client preview, which also warns when a
rule fits the salary but not today's balance.

**Edge cases handled.** Over-allocation is blocked client-side with the exact shortfall
("This rule would exceed your salary by ₦X") and mapped from the server's `unallocatedAmount`
if it slips through; one rule per destination (409 `DESTINATION_HAS_RULE`) and duplicate
priorities are prevented in the form; zero and non-integer inputs are rejected before they reach
the API; a salary change in Settings re-reads the summary and warns when existing rules now
exceed it.

## Security

- **Session storage.** The API issues one bearer token (24 h, or 30 days with "Remember for 30
  days"), no refresh token and no cookie, so the client has to hold it. By default it is kept in
  `sessionStorage` (survives reloads, dies with the tab, not shared across tabs). Ticking
  "Remember" moves it to `localStorage`, with the helper text "Don't use on shared devices".
  Only `{ token, expiresAt }` is stored, never user data; the signup `setupToken` stays in
  memory. Any 401 clears Redux and both storages and returns to sign-in; sign-out also calls
  `POST /auth/logout`, which revokes every token, and other tabs sign out through the `storage`
  event. Memory-only storage was rejected because every reload would sign the user out.
- **Content Security Policy and headers** (`vercel.json`, mirrored by `vite preview` so they
  are tested locally): `default-src 'self'`, scripts and styles from `'self'` only (no inline
  scripts, no third-party scripts, fonts self-hosted), images additionally from the API's
  storage bucket and `blob:` for upload previews, `connect-src` limited to the API origin,
  `frame-ancestors 'none'`, plus `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy` (camera allowed for liveness, everything else off),
  `Cross-Origin-Opener-Policy` and HSTS.
- **XSS surface.** No `dangerouslySetInnerHTML`, React escaping everywhere, `no-console` is a
  lint error so tokens and PII cannot be logged, and the CSP above is the backstop.
- **PII in the UI.** Account numbers show their last four digits with a copy button for the
  full number; BVN / NIN are never echoed back; the Account ID is shown in full because it is a
  public handle.
- **Repository hygiene.** No credentials, tokens, emails, phone numbers or account numbers in
  the code, docs or history; API samples are sanitised before they are saved. Admin endpoints
  are never called.

## API integration

- `docs/openapi.yaml` is the contract, extracted from the sandbox's own Swagger UI. It defines
  request bodies, query parameters and error codes but **no response schemas**, so every
  response type in `src/api/*.ts` was derived from a real sandbox response, saved sanitised in
  `docs/api-samples/<resource>.<action>.json` (136 files). `docs/api-notes.md` records the
  conventions observed and the behaviours verified by experiment (split evaluation order,
  rounding, code-attempt limits, token rotation on password change).
- Pagination, the error envelope, class-validator messages (mapped onto fields by the first
  word), business error codes and the `onboarding` object returned by mutations are all handled
  in one place each.
- Known contract gaps are handled truthfully rather than invented: no receipt file endpoint
  (receipts print; "Save as PDF" in the dialog), no bulk transaction actions (row checkboxes
  dropped), no atomic rule reorder (priority is edited per rule), no support endpoint (the
  "Here to help" card is a mailto).

## Accessibility and responsive design

WCAG 2.2 AA was the target. Every route was audited with axe-core in a headless browser at
1440, 768 and 360 px in populated, empty, error and modal states (37 screens, 67 captures, zero
violations, no horizontal overflow). Highlights:

- visible labels on every control, errors linked with `aria-describedby` and announced with
  `aria-live`, `aria-invalid` on failing fields;
- modals are the native `<dialog>`: focus trap, Escape, inert page and focus return for free;
  focus moves to the main region on route changes and every page sets its title;
- the brand blue fails AA on white, so a deeper `primary` blue is used for text, buttons, links
  and focus rings; secondary text uses a gray that passes 4.5:1; status is never colour alone;
- `prefers-reduced-motion` disables transitions; touch targets are at least 44 px on coarse
  pointers and 24 px everywhere;
- no mobile frames exist, so layouts are derived from the desktop frames mobile-first: the
  navigation collapses to the bottom tab pill from the style guide, modals become bottom sheets,
  tables become cards or scroll horizontally, and the chart scrolls rather than shrinking its
  labels.

## Testing

43 test files, 220 tests (`npm test`). Pure logic has table-driven unit tests (`money.ts`,
`split.ts`, formatters, file validation, the URL query codec). Pages are rendered with a real
store, a memory router and the API mocked at the axios layer; the test setup rejects any
unmocked request so nothing reaches the sandbox from a test. Covered end to end: sign-in and
signup resumption, KYC provider errors and upload validation, wallet and beneficiary creation
(including the account-name lookup on the tenth digit), rule creation with over-allocation and
duplicate-destination errors, Run Now, transaction filters and the receipt, settings forms,
notification mark-read with rollback, and the 401 sign-out path.

## Design fidelity

The Figma file is the source of truth; its frames were exported locally at 1440 px (the exports
are not in the repository) and matched against the build. Where the file has no frame, the
screen was designed from the existing tokens and components only.

**Designed without Figma:** the "Create a password" step and the forgot / reset password flow;
the "Sign out of Paysplit?" modal; the KYC left-panel illustration; the Create / Edit Wallet,
Add / Edit Beneficiary, Move money and Delete confirm modals and the Destinations empty states;
the landing page below the hero; the dashboard's account-details
modal, notification carousel, setup modal steps 2 to 4 and simulate-credit modal; the Edit
Split Rule modal, "Run split now" confirmation and result, the "If split now" estimate card and
the rules empty state and the "Save and create split rule" shortcut from the wallet and
beneficiary forms; the Transactions filters, mobile cards, processing banner, empty and
not-found states and the print layout; the Settings change-password and profile-photo modals,
the over-allocation warning and the loading / error states; the Notifications page and the bell
badge; the 404 page; and every mobile layout.

**Deviations from the frames, each on purpose:**

- Transactions: the per-row checkboxes were dropped because the contract has no bulk action.
- Receipt modal: "Export" became "Export receipt" with "Opens the print dialog. Choose Save as
  PDF to download." because there is no receipt-file endpoint.
- Sign-up: "Email or phone number" is "Email address" because signup takes email only.
- Buttons use the AA-compliant `primary` blue instead of the brand blue (contrast).
- Landing hero: the App Store / Google Play badges became the two CTAs (no mobile apps) and the
  "Blog" / "Contact" nav items were dropped (no pages).
- Settings: the frame's toggle copy is lorem ipsum, so labels come from the contract's four
  notification topics; "Contact support" is a mailto; the title reads "Profile & Settings".
- Settings: the Account ID is shown in full (a public handle); the salary account number is
  masked to its last four digits with a copy button.

## Known limitations

- The admin dashboard in the PRD (admin sign-in, user list, salary pay-ins) is out of scope:
  this repository is the customer web app only and never calls the admin endpoints.
- Split rules cannot be reordered by drag; priority is edited per rule because a multi-rule
  reorder would be several `PATCH` calls that could partially fail.

### Not observed in the sandbox

- Behaviours that could not be triggered on the sandbox are handled defensively with mocked
  tests only: a run that stays `processing` while transfers settle, 409
  `SALARY_ACCOUNT_NOT_ACTIVE` on Run Now, 422 `DESTINATION_NOT_FOUND` on create, the
  `linkedRule` shape while a rule is attached, `pending` / `failed` / `reversed` transactions and
  `beneficiary_transfer` rows, the 5,000-row statement cap, and the real KYC failure copy (the
  sandbox approved a blank liveness image).
- The sandbox KYC provider is Dojah's test mode; the production name-match and face-check rules
  were not observable.
- No screen-reader session was run; the accessibility pass relied on axe-core, keyboard
  walkthroughs and the native `<dialog>` semantics.

## Deployment

The app is a static build. On Vercel: import the repository, framework "Vite", set
`VITE_API_BASE_URL` (and `VITE_ENABLE_SIMULATION=true` for the demo) in the project's
environment variables **before the first build** (Vite inlines them at build time, so add a
variable and redeploy, a restart is not enough), deploy. A build without `VITE_API_BASE_URL`
shows a "PaySplit is not configured" screen rather than hanging. `vercel.json` provides the SPA rewrite, immutable caching for
hashed assets and the security headers. If the API moves, update `connect-src` in the CSP there.
Any other static host works with the same headers (Netlify: a `_headers` file).

To check the headers locally: `npm run build && npm run preview`, then open the preview; the
browser console reports any CSP violation.

## Tool choices

See [`docs/tool-choices.md`](docs/tool-choices.md) for why each framework, library and tool was
chosen over its alternatives, and `CLAUDE.md` for the working conventions and the decision log.
