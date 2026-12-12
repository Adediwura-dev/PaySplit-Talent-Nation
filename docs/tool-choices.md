# Tool choices

Why each framework, library and tool was chosen over its alternatives. The brief fixed the
broad stack (React, Redux Toolkit, Tailwind, Axios, React Hook Form, Vitest); the choices below
are the ones made within and around it, with the alternative that was turned down.

## Build and language

- **Vite 8** (over Create React App / Next.js): the app is a pure client-side SPA against an
  existing API, so there is nothing to render on a server. Vite gives sub-second HMR, native
  ESM, first-party Vitest integration and a Tailwind plugin. Next.js would add a server runtime
  and routing conventions the project does not use.
- **TypeScript 5.9** (over JavaScript): the assessment grades money logic and API integration,
  which is exactly where types pay off: a branded `Kobo` integer type makes naira arithmetic a
  compile error, API modules mirror the contract and slices and selectors are typed end to end.
  Pinned to 5.9.x because `typescript-eslint` 8 does not yet support TypeScript 7.

## UI

- **React 19**: function components, `ref` as a prop (no `forwardRef`), `useId` for every
  label / description association, `React.lazy` route pages.
- **Tailwind CSS v4** (over CSS Modules / styled-components): the design tokens from the
  official style guide live in one `@theme` block and every component reads them by name, so
  there is one place to change a colour. v4 drops the config file and generates only the classes
  used. Class composition goes through a tiny `cx()` helper instead of `clsx` + `tailwind-merge`,
  because no component merges arbitrary caller classes into conflicting utilities.
- **No component library** (over Headless UI / Radix / MUI): the Figma frames define the look,
  the native `<dialog>` element already provides the modal focus trap, Escape and inert
  backdrop, and the remaining primitives (Button, Input, Select, Switch, Toast, Skeleton) are
  small. A library would have meant restyling someone else's markup to match the frames.
- **Inline SVG icons** in one file (over an icon package): about forty-five icons, tree-shaken by
  construction, no extra dependency.
- **Arimo Variable, self-hosted** via `@fontsource-variable/arimo` (over Google Fonts): no
  third-party request, which also keeps the Content Security Policy to `'self'`.

## State and data

- **Redux Toolkit + React Redux** (brief): one slice per feature, `createAsyncThunk` for every
  request, a shared `Resource<T>` / `Mutation` shape and a `withApiError` wrapper so every
  thunk fails with the same normalised `ApiError`. Server state is the user's money, which many
  screens read (balance on the dashboard, the rules page and the run preview), so a single
  store beats per-screen fetching. RTK Query was considered and turned down: its cache
  invalidation would have hidden the explicit "refetch summary after a rule changes" rules
  that the money logic depends on.
- **Axios** (brief; over `fetch`): interceptors give one place for the bearer header, the
  401 handler, the GET retry policy, the Blob-error decoding for the CSV export and the
  normalisation of every failure into `ApiError`.
- **UI-only feedback outside Redux**: toasts and the open / closed state of modals are React
  context or local state. Putting them in the store would make the store non-serialisable and
  every test heavier for no benefit.

## Forms and validation

- **React Hook Form + Zod 4** (brief): uncontrolled inputs keep typing cheap, Zod schemas are
  reused for the client-side rules the API also enforces (password policy, 10-digit account
  number, allocation limits), and `@hookform/resolvers` joins the two. Server field errors are
  mapped back onto the same fields with `setError`, so the user sees one error channel.

## Routing

- **React Router 7 (data router, lazy route modules)**: pages export `Component` and load on
  demand, guards (`RequireAuth`, `RequireGuest`, `KycGate`) are plain components, and the
  Transactions page keeps its filters in the URL so a filtered view can be shared or reloaded.
  TanStack Router was considered for its typed search params but the project needed only one
  URL-backed query, which a small parse / serialise module covers.

## Testing

- **Vitest + React Testing Library + user-event** (brief): the same Vite pipeline runs the
  tests, so aliases and env handling match the app. Tests render real pages with a real store
  and a memory router, mock the API at the axios layer, and reject any unmocked request so a
  stray call fails the test instead of hitting the sandbox. Money helpers and the split
  evaluator have table-driven unit tests that replay runs recorded on the sandbox.
- **axe-core in a headless browser** for the accessibility pass (not in the unit suite):
  contrast, target size and overflow need real layout, which jsdom does not have.

## Code quality

- **ESLint 9 flat config** with `typescript-eslint`, `react-hooks` 7, `react-refresh` and
  **`eslint-plugin-jsx-a11y`**, zero warnings allowed. ESLint stays on 9.x because the a11y
  plugin declares `eslint <= 9`. `no-console` is an error so tokens and PII cannot be logged by
  accident.
- **Prettier** (no semicolons, single quotes, 100 columns), checked with `--check` before every
  push.
- **No hosted CI**: the lint, typecheck, format, test and build gate runs locally before each
  push (a GitHub Actions workflow existed during development and was removed before publishing).

## Deployment

- **Vercel** (over Netlify / Cloudflare Pages): zero-config Vite builds, preview deployments per
  branch, and `vercel.json` carries the SPA rewrite and the security headers (Content Security
  Policy, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`,
  `Cross-Origin-Opener-Policy`, HSTS). `vite preview` reads the same file so the CSP is tested
  locally. Netlify would need the same headers in a `_headers` file; nothing else is
  host-specific.
