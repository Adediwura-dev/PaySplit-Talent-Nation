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
- **Components:** function components, props typed with an `interface`, no default exports except
  route pages (needed for `React.lazy`). UI primitives accept `className` and forward refs where a
  form library needs them.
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
- **Token storage:** to be decided after reading the auth section of the contract (prefer access
  token in Redux memory; persist a refresh token only if the API requires it, and record the
  trade-off here).
- **Rule evaluation order and rounding:** to be decided after reading the split-rules section of
  the contract. Candidate: fixed amounts first, then percentages of the original income; fractional
  kobo rounded down; remainder stays in the main wallet. Must match what the API does.

## Feature status

| Screen                                    | Status      |
| ----------------------------------------- | ----------- |
| Sign up / sign in                         | not started |
| KYC verification flow                     | not started |
| Dashboard                                 | not started |
| Split-rule builder (+ money tests)        | not started |
| Beneficiaries and wallets                 | not started |
| Transactions, detail, receipts/statements | not started |
| Settings and notifications                | not started |

Phase 1 (setup, design tokens, UI components): setup done; tokens and UI components pending.

## Known issues / TODOs

- `docs/openapi.yaml` was extracted on 2026-12-11 from the sandbox's own Swagger UI
  (`<base>/docs`, NestJS). If the user supplies an official copy, replace it and diff.
- Design exports received (all 1440px desktop, SVG source + PNG render):
  - `docs/design/auth/`: landing page + blurred backdrop.
  - `docs/design/kyc/`: 5 KYC wizard frames (Profile Basics, Nigeria / International identity, Liveness).
  - `docs/design/dashboard/`: 4 frames of the "Configure your Salary Partitions" onboarding modal
    (Income, Wallets, Recipients, Rules) over a dimmed dashboard. `dashboard-3` is tallest and
    shows Recent Activity table + Wallets list underneath. Modal copy says "5 steps" but shows 4;
    contract says 4-step. Use 4.
    Still missing: an un-dimmed dashboard, sign-in / sign-up, "Identity Approved" modal, split-rules
    page, wallets, beneficiaries, transactions, settings, notifications, and any mobile frames.
- Figma SVG exports outline all text, so font family/size must be measured from the render.
  To rasterise an SVG frame: headless Edge, `--window-size=1440,951 --screenshot=out.png file:///...svg`.
- Most 2xx responses in the contract have no response schema (only a description). Verify the
  real response shape against the sandbox before typing each API module, and record it in the
  module's doc comment.
- `.env` must be created locally from `.env.example` with the sandbox base URL.
