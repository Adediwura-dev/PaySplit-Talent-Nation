# CLAUDE.md — PaySplit

## Project

PaySplit is a fintech web app that automatically routes a user's incoming salary into savings,
wallets and transfers to other people, according to split rules the user defines. Rules run every
pay cycle and every money movement is recorded. Graded assessment: correctness (money logic and
edge cases), clean code, security/robustness, API integration quality, documentation/judgement.

## Stack and commands

React 19 + Vite 8 (TypeScript), Tailwind CSS v4, Redux Toolkit, React Router 7, React Hook Form +
Zod 4, Axios, Vitest + React Testing Library, ESLint 9 (+ jsx-a11y) + Prettier. Node >= 20.

```bash
npm install
cp .env.example .env     # set VITE_API_BASE_URL (sandbox URL)
npm run dev              # dev server
npm test                 # vitest run      | npm run test:watch
npm run lint             # eslint, zero warnings allowed
npm run typecheck        # tsc -b
npm run format           # prettier --write .
npm run build            # tsc -b && vite build
```

Run `npm run lint && npm run typecheck && npm test` before declaring a phase done.

## Folder structure

```
docs/            openapi.yaml (API contract, source of truth), tool-choices.md, demo-script.md
                 design/ = local Figma exports, git-ignored (Figma is the source of truth);
                 brief.* / prd.* = confidential assessment material, git-ignored
src/app/         store.ts, router.tsx, providers.tsx
src/api/         client.ts (single axios instance) + one module per API resource (auth.ts, rules.ts ...)
src/features/    auth, kyc, dashboard, rules, beneficiaries, wallets, transactions, settings, notifications
                 each: <name>Slice.ts, components/, pages/, hooks/, *.test.tsx
src/components/ui/  design-system only: Button, Input, Select, Modal, Card, Badge, Toast, Skeleton,
                 EmptyState, ErrorState, Spinner. No feature logic here.
src/lib/         money.ts, formatters, zod schemas, helpers (all pure, all unit-tested)
src/styles/      index.css: Tailwind import + @theme design tokens (the only place tokens are defined)
src/test/        setup.ts, shared render helpers
```

Path alias: `@/` -> `src/`.

## Conventions

- **Naming:** components `PascalCase.tsx`; hooks `useThing.ts`; slices `thingSlice.ts`; API modules
  `src/api/<resource>.ts`; tests next to the file as `*.test.ts(x)`.
- **Components:** function components, props typed with an `interface`, React 19 `ref` as a prop
  (no forwardRef), no default exports except route pages (needed for `React.lazy`). Import UI
  primitives from `@/components/ui` (barrel). Non-component helpers live in separate files
  (`fieldUtils.ts`, `toastContext.ts`) so fast refresh works. Class names via `cx()` from
  `src/lib/cx.ts`. Form controls: `Input` / `Select` own their visible label, hint and error
  (`aria-describedby`, `aria-invalid`, `aria-live`), so features never render raw inputs.
- **Feedback:** `useToast()` (context from `ToastProvider`, not Redux: UI-only state) for
  success / error toasts; `Modal` is the native `<dialog>` (focus trap, inert page, Escape, focus
  return for free); `Skeleton` for loading, `EmptyState`, `ErrorState` (with retry) for the
  other screen states. Shared focus style is the `focus-ring` utility.
- **Slices:** one per feature. `createSlice` + `createAsyncThunk`; async state is
  `{ status: 'idle' | 'loading' | 'succeeded' | 'failed', error: ApiError | null }`. Selectors live
  in the slice file. No API calls inside components; thunks call `src/api/*`.
- **API modules:** plain async functions returning typed data via the shared client. Request and
  response types mirror `docs/openapi.yaml` exactly; never invent endpoints or fields. If the UI
  needs something the contract lacks, stop and ask.
- **Errors:** every failure is normalised in the axios interceptor to one `ApiError` shape
  (`{ status, code, message, fieldErrors? }`). Components only ever see `ApiError`. Field errors
  from the server are mapped onto the matching form fields.
- **Money in kobo:** all amounts are integers in minor units (kobo). No floats, no `number`
  arithmetic on naira. Helpers and formatting live in `src/lib/money.ts` only; format to ₦ at
  render time only.
- **Screens:** every data screen handles loading (skeleton), empty, error (with retry), success.
- **Text colour (Phase 9):** body text `text-gray-900` / `text-gray-800`, secondary text
  `text-gray-700`; `text-gray-600` and lighter fail AA on white and are for borders / icons only.
- **Security:** no secrets in the client (`VITE_` vars are public); never log tokens or PII
  (`no-console` is an ESLint error); never `dangerouslySetInnerHTML` with user content; mask
  account numbers / BVN / NIN in the UI.
- **Unframed screens (user rule, 2026-12-11):** screens with no Figma frame are designed from the
  existing frames: reuse only existing tokens and components (no new colours, fonts or spacing),
  modals follow the frames' structure (header, body, footer buttons) with focus trap, Escape and
  focus return (all free with `Modal`), every modal and form has loading, error and success states,
  and every such screen is listed under "Designed without Figma" below for the README.
- **Mobile (user rule, 2026-12-11):** no mobile frames exist; derive layouts from the desktop
  frames, mobile-first, and check at 360px, 768px and 1280px. Navigation collapses to the bottom
  tab pill (style guide); touch targets are at least 44px (the `touch-target` utility enlarges the
  hit area on coarse pointers only); `Modal` becomes a bottom sheet below the `sm` breakpoint.
- **Raster assets (user rule, 2026-12-12):** if a Figma frame contains a raster image or
  illustration, ask for the exported asset in `docs/design/`. Never recreate it with CSS silently.
  If you substitute something, say so and add it to "Deviations from Figma".
- **Accessibility:** WCAG 2.2 AA. Visible labels, `aria-describedby` for errors, keyboard
  operable, focus trapped in modals, 4.5:1 contrast, status never by colour alone.
- **Commits:** small and focused, conventional-commit style (`feat:`, `fix:`, `chore:`, `docs:`).
- **Secrets and confidential material (user rule, 2026-12-12):** Never commit secrets or
  confidential assessment material. Run a secret check before every push: scan the tree and the
  full history (`git log --all -p`) for the admin login, passwords, tokens, the throwaway
  account's email and password, real identity numbers, real emails and private URLs; confirm
  `.env`, `.sandbox-account.local`, `docs/brief.*` and `docs/prd.*` are ignored and that
  `.env.example` holds no real values.

## Key decisions

- **TypeScript** over JavaScript: a typed kobo unit, API types derived from the contract and typed
  slices catch the exact class of bugs this assessment grades on.
- **ESLint pinned to 9.x** (not 10): `eslint-plugin-jsx-a11y` 6.10 declares `eslint <= 9` and has
  not been released since Oct 2024. Pinning avoids `--legacy-peer-deps`.
- **TypeScript pinned to 5.9.x**: `typescript-eslint` 8.x does not yet support TS 7 (current npm
  `latest`).
- **Colours come from the official style guide** (`docs/design/style-guide/colors.png`): Blue 50–850,
  Gray 50–850, accents red #FF383C / green #34C759 / orange #FF9538, whites #F7F7F7 / #FBFBFB.
  Status _text_ uses derived darker -700 shades because the accents fail AA on white.
- **Colour contrast (decided with the user, 2026-12-11):** AA-compliant deeper blue for all
  text, buttons, links and focus rings; the brand blue only for decorative elements and large
  areas where it meets contrast rules. Ratios against white: blue-500 #33A7F5 = 2.6:1 (fails AA
  text), blue-600 #2986C4 = 4.0:1 (fails AA text, passes large-text 3:1), blue-700 #1F6493 = 6.4:1
  (passes). The semantic token `primary` in `src/styles/index.css` = blue-700. Also in README.
- **Buttons (style guide):** Primary (white on primary), Inactive = disabled (blue-50 bg, blue
  text), Outline (brand text on white), Textlink. Sizes Large 56px (`lg`) and Small 48px (`md`);
  `sm` 36px is ours for dense rows only.
- **Navigation (style guide):** desktop top bar: Dashboard, Transactions, Destination, Split Rules
  - search, bell, avatar. Mobile: bottom tab bar pill with Home, History, Wallet, Split Rules
    (active item: blue icon in a white circle + blue label).
- **Font (user confirmed 2026-12-12):** Arimo Variable, self-hosted via `@fontsource-variable/arimo`
  (no third-party request). Inter was used until then because the SVG exports outline text.
  The SVG exports outline text, so the family is inferred from the renders; swap the token if the
  Figma file says otherwise.
- **Icons:** small inline SVG set in `src/components/ui/icons.tsx`; no icon library dependency.
- **Token storage (decided with the user, 2026-12-11):** the API issues one bearer access token
  (24h, or 30 days with `rememberMe`), no refresh token, no httpOnly cookie, so "stay signed in
  across reloads" means the browser stores the token where JavaScript can read it. The choice
  limits exposure rather than eliminating it:
  - Default (Remember me unticked): **sessionStorage**. Survives reloads, dies with the tab, not
    shared across tabs (a new tab asks to sign in again).
  - Remember me ticked: **localStorage**, matching the 30-day server token. Helper text under the
    checkbox: "Don't use on shared devices."
  - Only `{ token, expiresAt }` is stored (key `paysplit.session`), never user data. Exactly one
    storage holds a session at a time. The signup `setupToken` is Redux memory only and is cleared
    as soon as the password is set.
  - Expiry comes from the login response `expiresIn`, falling back to the JWT `exp` claim; nothing
    else in the JWT is read or trusted (the server is the only authority on validity).
  - Boot: `makeStore` restores the session synchronously from storage (no sign-in flicker), then
    `App` calls `GET /auth/me` to confirm it and load user + onboarding.
  - Sign-out calls `POST /auth/logout` (revokes all tokens) but clears Redux and both storages even
    if that request fails or the user is offline. Any 401 does the same and redirects to sign-in.
  - Cross-tab: a `storage` event for the session key signs out other tabs when the remembered
    session is removed (sign-out or 401 elsewhere). sessionStorage is per tab, so nothing to sync.
  - Trade-offs: XSS is the real risk for either storage; mitigations are no
    `dangerouslySetInnerHTML`, no third-party scripts, React escaping, strict lint, and a Content
    Security Policy plus basic security headers in `vercel.json` (Phase 10).
    sessionStorage limits the blast radius to one tab's lifetime; localStorage is weaker and only
    used on explicit opt-in. Memory-only was rejected because every reload would sign the user out.
    Cookies are not an option: the API expects a bearer header and sets none.
- **Sandbox test account & API samples:** a throwaway account exists on the sandbox (credentials
  are NOT in the repo; the user holds them). Real responses are saved, sanitised, in
  `docs/api-samples/<resource>.<action>.json` and are the source for response types, because the
  contract defines no response schemas (see `docs/api-notes.md`). Never commit emails, names,
  phone numbers, account numbers, tokens or codes. Admin endpoints are never used by the web app.
- **Sandbox KYC behaviour (observed 2026-12-11):** BVN 22222222222 passed the name match for the
  test account; the liveness endpoint approved a 1x1 blank PNG, so the sandbox does not run a real
  face check. The test account is now KYC-approved with an active salary account (Wema / Sterling
  virtual accounts). Real failure copy (422 codes) is therefore untested against the sandbox.
- **Identity data (user decision, 2026-12-11):** never use real BVN / NIN / documents. Nigeria is
  verified via Dojah; use Dojah sandbox values **BVN 22222222222**, **NIN 70123456789** (any other
  number exercises the failure path). If the name match fails, report the name the API expects and
  the user will create a matching test account. International = passport / driver's licence file
  uploads; use any test image. Liveness = selfie upload. Admin account and admin endpoints are
  never needed or used.
- **Rule evaluation (verified on the sandbox 2026-12-11, table in `docs/api-notes.md`):** a run
  uses the salary-account balance at the start of the run as its base; rules execute by priority
  (ties by `createdAt`); a percentage rule takes its share of the **base** (not of what is left,
  not of the salary) with fractional kobo **rounded down**; a rule that exceeds what is left is
  skipped whole (`insufficient_funds`) and later rules still run; paused rules are ignored; a
  second run splits the remainder again. The summary card and `plannedAmount` are a different
  calculation against the **expected salary**, and the API rejects rules that would plan more than
  100% of it (422 `ALLOCATION_EXCEEDS_SALARY` with `unallocatedAmount`). One rule per destination
  (409 `DESTINATION_HAS_RULE`). `src/lib/split.ts` (`previewRun`, `planAllocation`,
  `allocationRoom`, `ruleValueError`) models all of this; `split.test.ts` replays the experiments.
  `GET /split-rules/summary` stays the source of truth for the card; the run preview is labelled
  an estimate and warns when a rule fits the salary but not the current balance.
- **KYC flow (user decision, 2026-12-11):** `GET /kyc/status` drives the stepper and resume point
  (`currentStep`); `GET /kyc/countries` supplies the country list and allowed ID methods per
  country (never hardcode). International uploads: validate PNG/JPG and max 2MB client-side,
  show a preview, show the "back of document" field only for documents that have one. Liveness:
  camera capture (`getUserMedia`) where available, file upload fallback; on success show the
  "Identity Approved" modal; 409 (identity step not done) and 422 (no face / not live / mismatch,
  see `code`) get clear messages.
- **Boot (2026-12-12, after a hang on the first deploy):** a signed-out visitor renders the
  landing page with no request. A restored session runs `GET /auth/me` with an 8 s timeout
  (`BOOT_TIMEOUT_MS`), no automatic retry (`noRetry`), and the body is validated (`user.id`
  present) because a build without `VITE_API_BASE_URL` sends the request to the site itself and
  the SPA rewrite answers 200 with index.html, which left "Checking your session" spinning
  forever. On failure `HomeRoute` shows a retry screen (Retry re-dispatches `fetchMe`, Sign out
  clears the session); `App` shows a "PaySplit is not configured" screen when the base URL is
  blank (`isApiBaseUrlConfigured`). Vite inlines `VITE_` vars at build time: set them on the
  host, then redeploy.
- **Verification code attempts:** a code is invalidated after 5 wrong attempts
  (`POST /auth/email/verify`). Show remaining attempts / lockout messaging and offer resend.
- **Simulate salary credit:** a "Simulate salary credit" control (`POST /salary-account/simulate-credit`)
  is rendered only when `VITE_ENABLE_SIMULATION=true`, clearly labelled as a sandbox / testing
  feature. It is enabled on the deployed demo so graders can watch a split happen. Backend returns
  403 `SIMULATION_DISABLED` or `KYC_REQUIRED` otherwise.

## Feature status

| Screen                                    | Status                                                    |
| ----------------------------------------- | --------------------------------------------------------- |
| Landing page ("/")                        | done (hero from frame; rest designed)                     |
| Sign up / sign in (+ forgot password)     | done (Phase 2; re-matched to the modal frames 2026-12-11) |
| KYC verification flow                     | done (Phase 3)                                            |
| Dashboard                                 | done (Phase 4; setup modal steps 1–3)                     |
| Split-rule builder (+ money tests)        | done (Phase 6)                                            |
| Beneficiaries and wallets                 | done (Phase 5)                                            |
| Transactions, detail, receipts/statements | done (Phase 7)                                            |
| Settings and notifications                | done (Phase 8)                                            |
| A11y / responsive / error-state pass      | done (Phase 9)                                            |
| README, tool choices, deploy config + CSP | done (Phase 10; live at https://paysplit-psi.vercel.app)  |

Phase 1 (setup, design tokens, UI components): done. Phase 2 (API client, auth, protected routing,
app shell with nav + sign-out modal): done. Phase 3 (KYC stepper: profile, Nigeria BVN/NIN,
international uploads, liveness with camera + upload fallback, Identity Approved modal): done.
Phase 4 (dashboard: hero + notification carousel, onboarding banner / setup-progress card,
balance with show/hide + account-details modal, stat cards, cash-flow chart, partition donut,
recent activity, wallets panel, sandbox simulate-credit modal, "Configure your Salary Partitions"
modal with the Income step live): done. Phase 5 (Destinations: wallet cards + activity table,
beneficiary table, wallet / beneficiary detail pages, Create / Edit Wallet, Add / Edit
Beneficiary, Move and Delete modals, setup modal steps 2–3 wired to the real forms): done.
Phase 6 (Split Rules: planned-split summary card, "If split now" estimate, rules table with
pause / edit / delete, Create / Edit Split Rule modal, Run Now confirmation + result, setup modal
step 4): done. Phase 7 (Transactions: URL-backed filters, shared rows + mobile cards, receipt modal with print
CSS, CSV statement download): done. Landing page at "/" (added 2026-12-11): done. The Phase 1 dev gallery was removed when the router landed.

Phase 2 notes: `src/api/client.ts` exposes `configureClient({ getToken, onUnauthorized })` which
`makeStore()` wires up (no store import inside the client). `retryPolicy` (GET-only, max 2, 300ms
× 3^n) is mutable for tests. Requests that must not trigger the global 401 handler (login, verify,
set password) pass `skipAuthHandling: true`. The root reducer resets every slice on
`auth/sessionExpired` and `auth/logout/fulfilled`. `KycGate` wraps KYC-gated features. Route pages
export `Component` (React Router `lazy`), which is the only allowed non-default page export.

Phase 4 notes: `src/lib/money.ts` exports a branded `Kobo` type; `kobo()` throws on non-integers,
`percentOfKobo` works in basis points and rounds down (confirmed against the sandbox, Phase 6), `parseNaira` parses strings without floats, `formatNaira` shows kobo only when
non-zero (`showKobo: true` for the hero balance). `MoneyInput` keeps the naira string in the form
and converts with `parseNaira` on submit. Date wording follows the frames ("Nov 21, 2025", en-US
order) in Lagos time via `src/lib/format.ts`. `dashboardSlice` holds one `Resource<T>` per panel so
each loads / errors independently; a stale activity-tab response is discarded. The setup modal
auto-opens once per page load for KYC-approved users with an unfinished checklist; steps 2–4 link
to Destination / Split Rules until Phases 5–6 drop their forms in. The cash-flow chart is inline
SVG (wallets = blue-600, beneficiaries = gray-900 on a shared zero line, hover/focus tooltip, "View
as table" twin); on narrow screens it scrolls horizontally at 600px rather than shrinking labels.

Phase 5 notes: `src/app/resource.ts` holds the shared `Resource<T>` / `Mutation` helpers and the
`withApiError` thunk wrapper used by every slice from here on. `referenceSlice` caches categories,
banks and wallet accent colours once per session (`condition` skips refetches). `walletsSlice` /
`beneficiariesSlice` keep list query state (page, filter, search) in Redux so pages, detail pages
and modals share it; stale detail / lookup responses are discarded by id or key. Creating the first
wallet or beneficiary refetches `GET /setup/progress` so the dashboard checklist advances. Shared
pieces: `TransactionTable` + `TableToolbar` (`src/features/transactions/components`), `Pagination`,
`Checkbox`, `ConfirmModal`, `PageHeader` (breadcrumb + h1 + actions). The account-name lookup fires
when a bank is chosen and the 10th digit is typed; lists show `maskedAccountNumber` only.
Destinations keeps the active tab in `?tab=beneficiaries`. Test setup rejects any unmocked API
request (`src/test/setup.ts`): a late real 401 once reset the next test's store.

Phase 6 notes: `rulesSlice` holds the paginated list (+ query), the summary, the salary account
and `destinations` (all rules + wallets + beneficiaries in one `Resource`, used by the form to
hide destinations that already have a rule, to disable used priorities and by the run preview).
`createRule` applies the `onboarding` returned by the API, so the dashboard checklist advances
without a refetch; `runSplitNow` refetches rules, summary, balance and the dashboard panels.
Labels (user decision): "Planned split (based on your expected salary)" for API numbers,
"If split now (based on your current balance)" + an "Estimate" badge for the client preview;
percentages read "of your expected salary" in the plan and "of the amount being split" in the
preview, never "of what is left". `RuleForm` blocks over-allocation client-side ("This rule would
exceed your salary by ₦X", via `allocationRoom`) and only warns when the rule fits the salary but
not today's balance; it maps 422 `ALLOCATION_EXCEEDS_SALARY` (using `details.unallocatedAmount`),
409 `DESTINATION_HAS_RULE`, 422 `DESTINATION_NOT_FOUND` / `INVALID_RULE_VALUE` onto fields. New
rules default to the lowest free priority (`nextFreePriority`); used priorities are disabled in
the select, so duplicates cannot be created from the UI. Reordering was not added (PATCH priority
is possible, but a multi-PATCH reorder has no atomic API). `paths.splitRuleFor(type, id)`
(2026-12-12) links a wallet / beneficiary page ("Create a rule" / "Reconfigure Rule") and the
create modals' "Save and create split rule" button to `/split-rules?destination=<type>:<id>`;
the page refetches destinations, opens the existing rule for editing or the create modal
preselected, and removes the param with `replace` so Back / reload do not reopen it. The Run Now confirm button is disabled
while the request is in flight; `runMessages.ts` holds the 409 / 422 copy. Slow multi-step page
tests raise their own file timeout with `vi.setConfig({ testTimeout })`; the global default stays
at 5 s so hangs are not hidden.

Phase 7 notes: the Transactions page keeps tab / direction / status / search (`q`) / from / to /
page in the URL (`transactionsQuery.ts`: parse with fallbacks, serialise without defaults, map to
the API query); the search box is debounced and written with `replace` so typing does not pile up
history. `transactionsSlice` discards stale list / detail responses by query key / id.
`TransactionTable` (shared by Transactions, wallet / beneficiary detail, wallet activity and the
dashboard's Recent Activity via `variant="compact"`) renders `TransactionRow`s on `md`+ and
`TransactionCard`s below (`useMediaQuery`, desktop fallback in jsdom); every amount carries its
sign, a colour and an sr-only "Money in / out". `pending` reads "Processing"; while any row is
processing the page shows a banner with a Refresh button and re-fetches every 30 s (visible tab
only). The receipt is a modal at `/transactions/:id` (same lazy page; closing navigates back to
the list with the query string kept); 404 → "Transaction not found". "Export receipt" calls
`window.print()` and `src/styles/index.css` prints only the `.print-area` (no PDF library).
"Export Statement CSV" goes through `exportStatement` (blob via axios, filename from
`content-disposition`, `downloadBlob` with a revoked object URL; a header-only CSV is reported
as "Nothing to export", a total above 5,000 is flagged as truncated). The axios interceptor decodes
Blob error bodies so blob requests still yield `ApiError`. An inverted date range is blocked
client-side (the API's `INVALID_DATE_RANGE`). The frame's row checkboxes were dropped (see
"Deviations from Figma").

Phase 8 notes: `src/api/users.ts` (profile, personal details, notification preferences, profile
image) and the rewritten `src/api/notifications.ts` are typed from the Phase 8 samples. The
Settings page follows `docs/design/settings/settings.png` (two columns, stacking below `lg`).
`settingsSlice` holds the profile `Resource` plus one `Mutation` per form; personal details
sends only the changed fields (`changedFields`), maps 409 `NAME_LOCKED` / 422 `INVALID_PHONE` onto
the fields and locks the name inputs when `namesLocked`; the income form converts naira with
`parseNaira`, flags a salary change in the hint and, after `PUT /setup/income`, reads
`GET /split-rules/summary` and shows an inline over-allocation warning linking to Split Rules.
Notification toggles are the new `Switch` (native checkbox with `role="switch"`, visible On / Off
text), optimistic with per-request rollback in the slice; the channel tabs use short labels below
`sm` so the card fits 360px. Profile image: `validateImageFile` now takes the allowed types (PNG /
JPG / WebP, 5MB for avatars), one object URL at a time (revoked on replace, close and unmount),
remove behind `ConfirmModal`, `Avatar` falls back to initials. Change password: live checklist
from `passwordRequirements`, `PasswordInput` with `current-password` / `new-password`, and the
`changePassword` auth thunk persists the fresh token the API returns (the old one is revoked at
once, verified on the sandbox), so the user stays signed in here and other devices drop. The
"Sign out of Paysplit?" modal moved to `SignOutModal` (shared by the header menu and Settings).
`notificationsSlice` is the single store for notifications: `AppShell` fetches once per app load
for the bell badge (`aria-label="Notifications, N unread"`), the dashboard hero reads the three
newest from it, the page refetches on open and pages with "Load more"; mark-read / mark-all are
optimistic with snapshot rollback (plain copies, since the drafts are mutated in place). No
polling anywhere. `notificationLinks.ts` derives a destination only from `data`
(`transactionId` → receipt, `splitRunId` → ledger, `nextStep` → KYC / dashboard); unknown
shapes get no link. `withApiError` now passes `{ dispatch, getState }` to payload creators.
`formatRelativeTime` ("5 min ago" … "Yesterday", then the date) pairs with `<time dateTime>`.

Phase 9 notes (accessibility / responsive pass, 2026-12-12): every route was audited with axe-core
(WCAG 2.0/2.1/2.2 A + AA + best-practice tags) at 1440, 768 and 360 px in headless Edge, in its
populated, empty, error and modal states (37 screens, 67 captures, 0 violations, no horizontal
overflow at the end). Fixes: **secondary text is `text-gray-700`**, never `text-gray-600`
(#7c7c7c is 4.17:1 on white and fails AA; `gray-600` stays for borders, icons and large text
only) and the placeholder colour follows; a `prefers-reduced-motion` block in `index.css`
collapses all transitions and animations; the Salary Partition legend is a list of links (a
`<dl>` cannot contain `<a>` children); the cash-flow chart is `role="group"` (a `role="img"`
cannot contain focusable bars) and its bars show a focus ring; the hero carousel dots are 24 px
targets; `EmptyState` / `ErrorState` titles are `<h2>` (`titleAs="h1"` on the 404 page) and
wallet cards use `<h2>`, so no screen skips a heading level; `KycGate` renders a link styled
as a button instead of a button inside a link. Responsive: table wrappers are `relative` so
their sr-only cells cannot widen the page (the absolutely positioned "Money in / out" text
leaked past the viewport at 768 px) and the dashboard side column lets its cards shrink below
360 px. Keyboard: every page sets its title (`usePageMeta`) and `AppShell` moves focus to
`<main tabIndex={-1}>` on route changes; modals (native `<dialog>`) open with focus on the
Close button, trap Tab, close on Escape and return focus. Known limits: axe cannot judge the
colour-only meaning of chart bars (the legend, direct labels and "View as table" cover it) and
no screen-reader session was run; the audit harness lives outside the repo (see
"Screenshotting authenticated screens").

Phase 10 notes (docs and deployment, 2026-12-12): `README.md` is the full write-up (demo
walkthrough with the Dojah sandbox values, architecture, money logic, security, API notes,
a11y, testing, design fidelity, limitations, deployment) and `docs/tool-choices.md` gives the
alternative turned down for each choice. Deployment target is **Vercel**: `vercel.json` holds
the SPA rewrite, immutable caching for `/assets` and the security headers. The CSP is
`default-src 'self'`, `script-src 'self'`, `style-src 'self'` (React sets inline styles via the
CSSOM, which CSP does not block, and Vite emits no inline script), `img-src 'self' data: blob:
https://storage.googleapis.com` (profile images are served from that bucket; verified by
uploading and removing a 1px avatar on the sandbox), `font-src 'self'` (the font is self-hosted),
`media-src 'self' blob:`, `connect-src 'self' <API origin>` (update when the API moves),
`frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`,
`upgrade-insecure-requests`; plus nosniff, `X-Frame-Options: DENY`,
`Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` with only
`camera=(self)` (liveness capture), COOP `same-origin` and HSTS. `vite.config.ts` reads
`vercel.json` and applies the same headers to `vite preview`, so a CSP violation shows locally;
the dev server is left alone because HMR needs inline scripts. Verified in headless Edge: every
main screen loads under the headers with no violation, and a positive control (injected inline
`<style>`, foreign image) is blocked. The GitHub Actions workflow was removed from the repo and
its history on 2026-12-12 (the push token lacked the `workflow` scope); the same gate runs
locally before every push: lint, typecheck, format check, tests, build. Deployed by the user on 2026-12-12 at
https://paysplit-psi.vercel.app (Vercel project `paysplit`; the user owns the account).

Landing notes: "/" is `HomeRoute` (`src/features/auth/components/guards.tsx`): visitors get the
lazy `LandingPage`; a restored session shows a spinner until `GET /auth/me` confirms it
(`auth.sessionCheck`), then redirects to the dashboard; a 401 clears the session and the landing
page renders. All redirects live in `guards.tsx` + `router.tsx`. `homeFor(onboarding)` in `guards.tsx`
(2026-12-12) is the only place the post-login destination is decided: `nextStep === 'kyc'` goes
to `/kyc` unless the review is `pending`, everything else (`setup`, `dashboard`, unknown values,
a missing or still-loading object) goes to `/dashboard`. Sign-in (after a deep-link `from`),
`HomeRoute` and `RedirectIfAuthenticated` all call it; both destinations are protected routes
that never redirect a signed-in user, so no loop is possible (`guards.test.tsx` covers every
`nextStep` value and a signed-in user visiting "/" and each auth page). The welcome modal's two
buttons are explicit user choices and navigate directly. The 404 page links home. The hero
matches `docs/design/auth/landing-page.png`; the frame's app-store badges became the two CTAs (no
mobile apps exist) and "Blog" / "Contact" were dropped (no pages). The laptop is the frame's render:
`docs/design/landing/macbook-13.png` (1360×801, alpha) exported to `src/assets/landing/` as
WebP at 1360 and 680 px wide (top 169 transparent rows trimmed, 51 KB / 19 KB), served with
`srcset` + `sizes`, explicit `width` / `height`, `loading="eager"`, `fetchPriority="high"`
and a React 19 `preload()` at module scope. A 2x (2720 px) variant needs a 2x export from Figma;
the PNG is 1x. Placement at `lg`: absolute, bottom-aligned, left 5.5 % of the container, width
94.4 % (the frame's 80 px / 1360 px at 1440), clipped by the section; below `lg` it stacks under
the text, and below `sm` it is 220 px tall with `object-cover` so the lid stays visible without
horizontal scroll. Headline: Arimo 66 px / 0.91 line-height / 0.02em tracking, weight 400, max width 520 px; the
landing uses the frame's 52 px gutter at `lg` (other screens keep 36 px). Measured headline box
53–532 × 276–514 px against the frame's 57–543 × 272–516. The ₦600,000 example (`exampleSplit.ts`) now only feeds the
example section. Page title / meta description via `usePageMeta`.

## Designed without Figma

Screens and parts built from tokens + components with no frame (listed for the README; re-match
if a frame arrives in `docs/design/`, named by screen):

- Sign-up "Create a password" step and the forgot / reset password flow (same auth card as
  the framed sign-in / sign-up / verify-code screens), "Sign out of Paysplit?" modal
- The KYC left-panel illustration (an icon stands in)
- Create Wallet / Edit Wallet / Add Beneficiary / Edit Beneficiary / Move money / Delete confirm
  modals (the create / add forms reuse the onboarding-modal step frames; the rest follow the same
  header, body, footer structure), Destinations empty states, 404 page
- Landing page below the hero (How it works, What PaySplit does, ₦600,000 example, final CTA,
  footer)
- Dashboard: receipt-less "Export" button (links to Transactions until Phase 7), account-details
  modal, notification carousel, setup modal steps 2–4 (placeholders), simulate-credit modal
- Split Rules: Edit Split Rule modal (reuses the Create Split Rule frame), "Run split now"
  button + confirmation / result modal, the "If split now" estimate card, the rules empty state,
  the delete confirm, the "Priority N" sub-line and "Paused" badge in the table
- The "Save and create split rule" button on the Create Wallet / Add Beneficiary modals and the
  `?destination=` hand-off that opens the rule modal preselected (PRD FR-09 / FR-12 / FR-14)
- Transactions: direction / status / date filters row, mobile card list, processing banner,
  first-time and filtered empty states, "Transaction not found" state, print layout of the receipt
- Settings: Change password modal, Change profile photo modal + remove confirm, the salary
  over-allocation warning, the "salary account not issued yet" and empty-wallets states, the
  loading skeleton and error state (the frame shows the populated page only)
- Notifications page (list, "Load more", empty "You're all caught up", error with retry) and the
  header bell's unread badge
- All mobile layouts (360 / 768 / 1280 derived from the desktop frames): bottom tab pill,
  bottom-sheet modals, stacked dashboard and settings cards, horizontally scrolling chart and tables

## Deviations from Figma

Frame elements changed on purpose (reused in the README):

- Transactions list: the per-row checkboxes were dropped because the contract has no bulk
  action (no multi-select delete, export or mark), so they would do nothing.
- Receipt modal: "Export" became "Export receipt" with the helper text "Opens the print dialog.
  Choose Save as PDF to download.", because there is no receipt-file endpoint and the browser's
  print dialog is the download.
- Sign-up modal: "Email or phone number" is "Email address" because the signup contract takes
  email only.
- Buttons use the AA-compliant `primary` blue instead of the frames' brand blue (contrast).
- Landing page: the dark hero (`landing-page.png`) is the final design, not the light
  "Manage Your Finances Easier Than Ever" page (`landing-page-alt.png`): the dark hero is the
  backdrop of all four auth modal frames and of the user-flow overview, its copy is real while
  the light page is lorem ipsum with a template nav (Company / Pricing / Pages), the light page's
  payment-card visual has no API behind it, and the required MacBook render belongs to the dark
  hero.
- Landing hero: the App Store / Google Play badges became "Get started" and "Sign in" buttons
  (PaySplit is a web app, so store badges would be a false claim); "Blog" and "Contact" nav links
  were replaced by "How it works" and "Example" because no such pages exist, while "About
  PaySplit" is kept and scrolls to the "What PaySplit does" section; the header's "Login" reads
  "Sign in" to match the auth pages; a one-paragraph subtext sits under the headline (the frame
  has none). Rule: no dead links anywhere in the app; every link targets a route in
  `src/app/routes.ts` or an in-page section.
- Landing hero image: the MacBook render was received on 2026-12-11 (`macbook-13.png`) but the
  first build replaced it with a CSS/SVG dashboard mockup and did not record the substitution.
  Fixed 2026-12-12: the hero now uses the export (see "Landing notes"). The text inside the render
  (name, dates, amounts, lorem ipsum) is baked into the picture and is labelled an illustration.
- Settings: the frame's notification toggle copy is lorem ipsum, so the labels and descriptions
  come from the contract's four topics and the API's `topics` text; the "Here to help" card links
  to a mailto (no support endpoint or page exists); the title reads "Profile & Settings".
- Settings: the Account ID is shown in full (it is a public handle, not a bank detail); the salary
  account number is masked to its last 4 digits with a copy button for the full number.

## Known issues / TODOs

- `docs/openapi.yaml` was extracted on 2026-12-11 from the sandbox's own Swagger UI
  (`<base>/docs`, NestJS). Diffed 2026-12-11 against the user's `/docs-json` export: identical (67 paths,
  27 schemas), so the YAML is the single copy.
- **`docs/design/` is local only (user decision 2026-12-12):** the Figma exports were purged from
  git history before the first push and the folder is git-ignored, so every `docs/design/...` path
  in this file and in code comments names a local file, not one in the repository. The Figma
  file is the source of truth; re-export from it if the local copies are lost.
- Design exports received (all 1440px desktop, SVG source + PNG render):
  - `docs/design/auth/`: `landing-page.png` (hero only: dark backdrop, nav About PaySplit / Blog /
    Contact, Login, Get Started, four-line headline, App Store / Google Play badges, MacBook with
    the dashboard; the render alone is `landing/macbook-13.png`), `landing-page-1/2.png` blurred
    backdrops, and (received 2026-12-11) the auth modals shown over that blur: `sign-in-modal.png`
    ("Welcome back!", Email, Password + eye, "Remember for 30 days", Forgot password, Confirm,
    "Don't have an account? Create One"), `sign-up-modal.png` ("Create an account": First / Last
    Name, "Email or phone number", Confirm, "Already have an account? Sign in"),
    `verify-code-modal.png` ("Please check your email", six code boxes, "Didn't get a code? Click to
    resend.", Verify email) and `welcome-modal.png` ("Welcome to PaySplit, <name>", starburst +
    check, Step 1 Profile & Identity Verification / Step 2 Setup Checklist cards, Go to Dashboard /
    Continue to KYC). Matched 2026-12-11: `AuthLayout` renders the card over a blurred, inert
    `LandingHero` (bottom sheet below `sm`), `CodeInput` is the six-box code field, `WelcomeModal`
    and the KYC "Identity Approved" modal share `CelebrationMark` via `Modal`'s hero
    `illustration` slot. Deviations: the sign-up frame's "Email or phone number" is "Email
    address" (the signup contract takes email only); buttons use the AA `primary` blue. The auth
    card uses the black logo mark (`LogoMark tone="dark"`, user decision 2026-12-11); every other
    frame keeps the brand-blue mark. `landing-page-alt.png` (received 2026-12-12) is the unused
    light marketing concept, kept for reference only (see "Deviations from Figma").
  - `docs/design/landing/`: `macbook-13.png`, the MacBook render used by the hero (moved from
    `auth/` 2026-12-12; the duplicate `MacBook #13.png` was removed, identical bytes).
  - `docs/design/kyc/`: 5 KYC wizard frames (Profile Basics, Nigeria / International identity, Liveness)
    and `identity-approved-modal.png` (received 2026-12-11): starburst backdrop, large check in a
    dark-to-blue circle, centred "Identity Approved" + the API `detail` copy, full-width "Continue to
    Setup Checklist". `Modal` gained `layout="hero"` for this centred title-under-illustration form.
  - `docs/design/onboarding-modal/`: 4 frames of the "Configure your Salary Partitions" modal
    (Income, Wallets, Recipients, Rules) over a dimmed dashboard; `income-step-modal.png`
    (received 2026-12-12) is the Income step cropped to the modal, same design.
  - `docs/design/components/wallet-row-list.png` (received 2026-12-12): three wallet rows (icon,
    name, category, balance) with one row in a selected blue state. The row design is the
    dashboard Wallets panel; the selected state is unused because the setup modal's wallet step
    is a create form, not a picker, and no screen selects a wallet from a list. Modal copy says "5 steps" but
    shows 4; contract says 4-step. Use 4.
  - `docs/design/style-guide/`: colours, navigation and button sheets (official).
  - `docs/design/dashboard/`: `overview-stats.png` (1440x208 crop of the stat row: "Salary Account
    Balance" with eye + masked account + "View Account Details", "Split Allocation" / "6 Split
    running" / "72% of Salary", "Total in Wallets" / "Active wallets" / "4 Target wallets",
    "Expected Next Split Run" / "Fund Status: Unavailable"), `dashboard.png` populated dashboard (2x, 1440 logical), `dashboard-2.png`
    empty new-user dashboard with the "Complete Onboarding" banner and empty states, `dashboard-1.png`
    the same blurred (modal backdrop). SVG sources for the first two.
  - `docs/design/transactions/`: `transactions` list page (Reference, Destination, Category,
    Date | time, Status, Amount; All / Wallet / Beneficiary tabs; search; pagination; "Export
    Statement CSV"). `receipt` is the dimmed backdrop; `receipt-modal` (+ `@2x`, received 2026-12-11)
    is the "Transaction Details" modal: Total Disbursed Amount, status badge, then Recipient /
    Destination, Destination Type, Timestamp ("Oct 25, 2026 at 09:00 AM"), Settlement Reference
    ("Ref: PAY-…"), footer "Export" button.
  - `docs/design/destinations/`: `destinations` wallets tab (cards with target progress + "All
    Wallet Activity" Money in / Money out), `destinations-1` wallet detail (balance, allocated,
    moved back, goal, linked rule, history All / Allocated / Moved, Edit Wallet, Move),
    `destinations-2` beneficiary tab (All / Active / Paused, masked account, view / edit / delete),
    `destinations-3` beneficiary detail (full account number + copy, linked rule, transfer history
    with per-row receipt download). `create-new-wallet` and `destinations-4` are dimmed backdrops
    only; the Create Wallet, Add Beneficiary, Edit Wallet and Move modals are missing (reuse the
    onboarding-modal step forms for create / add).
  - `docs/design/split-rules/` (received 2026-12-11): `split-rules` list page (summary card: Monthly
    Salary Baseline, Total Allocated, Spend Account Remainder in green, "Allocation Progress: 72% of
    Salary" stacked bar with one colour per rule + "Spend Balance" remainder; "All Salary Rules"
    table: Rule Name, Destination "(wallet)" / "(GTBank)", Method (₦ or %), Date Created, Allocated
    This Month, Action = pause / edit / delete icons; search; All / Active / Paused; "+ Add New
    Rule"). `split-rules-1` is a dimmed alternative with extra Condition / Mode columns ("Apex Digital
    Solutions Ltd", "Monthly Target" / "As Money Arrives") that the contract has no fields for: ignore.
    `create-rule-modal` (cropped at 1:1 from the Figma canvas) is the "Create Split Rule" modal: Rule
    Name, Priority select (default 10), Destination Type cards Move to Wallet / Send to Beneficiary,
    Select Wallet "(current bal: ₦0.00)", "Allocation Method & Value" segmented Fix Amount (₦) /
    Percentage (%) + value input, full-width "Activate Split Rule".
  - `docs/design/settings/` (received 2026-12-11): "Profile & Setting" page. Left column: avatar,
    name, "Tier 2", Account ID + copy, Member since, "Change profile photo" outline button; Account
    Details card (Account Number large + copy, Account Name, Bank Name); Wallets list; "Here to help"
    with "Contact support". Right column: Personal details (first / last name, email, phone with dial
    code), Salary Income Source (Employer, Monthly Salary Amount with NGN prefix, Expected Payday
    select), Notifications (Push / SMS / Email tabs, four toggles, copy is lorem ipsum: use the
    contract's `salaryReceived` / `splitCompleted` / `transferUpdates` / `accountUpdates`), Security
    (Password, last updated, "Change password" outline button). Maps to `GET /users/me/profile`,
    `PATCH /users/me`, `PUT /users/me/notification-preferences`, `PUT /users/me/profile-image`,
    `PUT /setup/income`, `POST /auth/password/change`. First / last name lock after KYC approval.
  - `docs/design/flow/user-flow-overview.png`: the whole Figma canvas at 3600px (the 32676px original
    is 12 MB and stays out of the repo). It shows a dimmed 5-step onboarding variant with a "Link
    Account / Payout Source" card step and a payment-methods card list (Visa / Mastercard) near
    settings; neither has an API, so the 4-step modal and the settings frame above stand.
  - Nav label differs between frames: KYC frames say "My Wallet", dashboard frames say "Destination"
    (wallets + beneficiaries). Use "Destination" (newer frames) unless the user says otherwise.
  - Balance has a show/hide eye toggle; account number is masked to its last 4 digits.
    Still missing: forgot / reset password, set-password step, Edit Wallet / Edit Beneficiary /
    Move modals, Edit Rule modal, Run Now modal, transaction filters, notifications page, and any
    mobile frames.
- Figma SVG exports outline all text, so font family/size must be measured from the render.
  To rasterise an SVG frame: headless Edge, `--window-size=1440,951 --screenshot=out.png file:///...svg`.
- Most 2xx responses in the contract have no response schema (only a description). Verify the
  real response shape against the sandbox before typing each API module, and record it in the
  module's doc comment.
- Vitest runs with `pool: 'vmThreads'` (jsdom created once per worker); the dialog polyfill in
  `src/test/setup.ts` is idempotent for that reason.
- **Screenshotting authenticated screens:** `scratchpad/shots/cdp-shot.mjs` (not in repo; recreate
  if lost) drives headless Edge over the DevTools protocol. Since Phase 10 the preview must be
  started with a header-less config for the harness (`vite preview --config
scratchpad/vite.preview-noheaders.config.mjs`: `{ root, configFile: false, preview: { headers: {} } }`),
  because the production CSP blocks the 360px iframe wrapper (`frame-ancestors 'none'`) and the
  inline axe injection (`script-src 'self'`); the CSP itself is checked separately with the real
  headers (see Phase 10 notes). It (widths < 500 are captured through a
  same-origin iframe wrapper written into `dist/`, because Edge clamps the emulated viewport): seeds a fake `paysplit.session` via
  `Page.addScriptToEvaluateOnNewDocument`, answers `/api/v1/*` (and CORS preflights) from a mocks
  JSON built from `docs/api-samples`, then captures 1440 and 360 widths against `vite preview`.
  Run it with `MSYS_NO_PATHCONV=1` or Git Bash turns the `/kyc` argument into a Windows path.
- Headless Edge clamps `--window-size` below ~500px; to screenshot a 360px viewport, embed the page
  in a 360px iframe (see scratch approach used in Phase 1) rather than trusting a 360px window.
