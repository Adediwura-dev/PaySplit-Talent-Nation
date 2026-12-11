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
docs/            openapi.yaml (API contract, source of truth), design/ (Figma exports), tool-choices.md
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
- **Security:** no secrets in the client (`VITE_` vars are public); never log tokens or PII
  (`no-console` is an ESLint error); never `dangerouslySetInnerHTML` with user content; mask
  account numbers / BVN / NIN in the UI.
- **Accessibility:** WCAG 2.2 AA. Visible labels, `aria-describedby` for errors, keyboard
  operable, focus trapped in modals, 4.5:1 contrast, status never by colour alone.
- **Commits:** small and focused, conventional-commit style (`feat:`, `fix:`, `chore:`, `docs:`).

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
- **Font:** Inter Variable, self-hosted via `@fontsource-variable/inter` (no third-party request).
  The SVG exports outline text, so the family is inferred from the renders; swap the token if the
  Figma file says otherwise.
- **Icons:** small inline SVG set in `src/components/ui/icons.tsx`; no icon library dependency.
- **Token storage:** the contract has no refresh token (login returns one bearer access token;
  `rememberMe` makes it 30-day). The access token lives in Redux memory only, never
  localStorage / cookies. A page reload therefore requires signing in again; that is the accepted
  trade-off for not persisting a bearer token in web storage. 401 → clear all state, go to sign-in.
- **Sandbox test account & API samples:** a throwaway account exists on the sandbox (credentials
  are NOT in the repo; the user holds them). Real responses are saved, sanitised, in
  `docs/api-samples/<resource>.<action>.json` and are the source for response types, because the
  contract defines no response schemas (see `docs/api-notes.md`). Never commit emails, names,
  phone numbers, account numbers, tokens or codes. Admin endpoints are never used by the web app.
- **Identity data:** never use real BVN / NIN / documents. Use sandbox test values only; if none
  are documented, stop and ask the user.
- **Rule evaluation order and rounding:** to be decided after reading the split-rules section of
  the contract. Candidate: fixed amounts first, then percentages of the original income; fractional
  kobo rounded down; remainder stays in the main wallet. Must match what the API does.

## Feature status

| Screen                                    | Status                                 |
| ----------------------------------------- | -------------------------------------- |
| Sign up / sign in (+ forgot password)     | done (Phase 2; visuals pending frames) |
| KYC verification flow                     | not started                            |
| Dashboard                                 | not started                            |
| Split-rule builder (+ money tests)        | not started                            |
| Beneficiaries and wallets                 | not started                            |
| Transactions, detail, receipts/statements | not started                            |
| Settings and notifications                | not started                            |

Phase 1 (setup, design tokens, UI components): done. Phase 2 (API client, auth, protected routing,
app shell with nav + sign-out modal): done. Other routes render `PlaceholderPage` until their phase.
The Phase 1 dev gallery was removed when the router landed.

Phase 2 notes: `src/api/client.ts` exposes `configureClient({ getToken, onUnauthorized })` which
`makeStore()` wires up (no store import inside the client). `retryPolicy` (GET-only, max 2, 300ms
× 3^n) is mutable for tests. Requests that must not trigger the global 401 handler (login, verify,
set password) pass `skipAuthHandling: true`. The root reducer resets every slice on
`auth/sessionExpired` and `auth/logout/fulfilled`. `KycGate` wraps KYC-gated features. Route pages
export `Component` (React Router `lazy`), which is the only allowed non-default page export.

## Needs Figma check

Screens built from tokens + components without a frame; re-match when the frame arrives
(frames land in `docs/design/` named by screen, e.g. `sign-in.png`, `split-rules.png`,
`mobile-dashboard.png`):

- Sign in, sign up (names + email, 6-digit code, create password), forgot / reset password
- "Welcome to PaySplit" modal after password set, "Sign out of Paysplit?" modal
- Receipt modal, Create Wallet / Add Beneficiary / Edit Wallet / Move modals (standalone)
- Split rules page, Settings, Notifications, all mobile layouts

## Known issues / TODOs

- `docs/openapi.yaml` was extracted on 2026-12-11 from the sandbox's own Swagger UI
  (`<base>/docs`, NestJS). If the user supplies an official copy, replace it and diff.
- Design exports received (all 1440px desktop, SVG source + PNG render):
  - `docs/design/auth/`: landing page + blurred backdrop.
  - `docs/design/kyc/`: 5 KYC wizard frames (Profile Basics, Nigeria / International identity, Liveness).
  - `docs/design/onboarding-modal/`: 4 frames of the "Configure your Salary Partitions" modal
    (Income, Wallets, Recipients, Rules) over a dimmed dashboard. Modal copy says "5 steps" but
    shows 4; contract says 4-step. Use 4.
  - `docs/design/style-guide/`: colours, navigation and button sheets (official).
  - `docs/design/dashboard/`: `dashboard.png` populated dashboard (2x, 1440 logical), `dashboard-2.png`
    empty new-user dashboard with the "Complete Onboarding" banner and empty states, `dashboard-1.png`
    the same blurred (modal backdrop). SVG sources for the first two.
  - `docs/design/transactions/`: `transactions` list page (Reference, Destination, Category,
    Date | time, Status, Amount; All / Wallet / Beneficiary tabs; search; pagination; "Export
    Statement CSV"). `receipt` is only the dimmed backdrop; the receipt modal itself is missing.
  - `docs/design/destinations/`: `destinations` wallets tab (cards with target progress + "All
    Wallet Activity" Money in / Money out), `destinations-1` wallet detail (balance, allocated,
    moved back, goal, linked rule, history All / Allocated / Moved, Edit Wallet, Move),
    `destinations-2` beneficiary tab (All / Active / Paused, masked account, view / edit / delete),
    `destinations-3` beneficiary detail (full account number + copy, linked rule, transfer history
    with per-row receipt download). `create-new-wallet` and `destinations-4` are dimmed backdrops
    only; the Create Wallet, Add Beneficiary, Edit Wallet and Move modals are missing (reuse the
    onboarding-modal step forms for create / add).
  - Nav label differs between frames: KYC frames say "My Wallet", dashboard frames say "Destination"
    (wallets + beneficiaries). Use "Destination" (newer frames) unless the user says otherwise.
  - Balance has a show/hide eye toggle; account number is masked to its last 4 digits.
    Still missing: sign-in / sign-up, "Identity Approved" modal, receipt modal, Create Wallet /
    Add Beneficiary / Edit Wallet / Move modals, split-rules page, settings, notifications, and any
    mobile frames.
- Figma SVG exports outline all text, so font family/size must be measured from the render.
  To rasterise an SVG frame: headless Edge, `--window-size=1440,951 --screenshot=out.png file:///...svg`.
- Most 2xx responses in the contract have no response schema (only a description). Verify the
  real response shape against the sandbox before typing each API module, and record it in the
  module's doc comment.
- Vitest runs with `pool: 'vmThreads'` (jsdom created once per worker); the dialog polyfill in
  `src/test/setup.ts` is idempotent for that reason.
- Headless Edge clamps `--window-size` below ~500px; to screenshot a 360px viewport, embed the page
  in a 360px iframe (see scratch approach used in Phase 1) rather than trusting a 360px window.
