# PaySplit

Automatically routes a user's incoming salary into savings, wallets and transfers to other
people, according to split rules the user defines. Rules run every pay cycle and every money
movement is recorded.

> Interim README. The full write-up (architecture, money logic, security notes, live URL)
> is produced at the end of the project.

## Getting started

```bash
npm install
cp .env.example .env   # then set VITE_API_BASE_URL
npm run dev
```

## Design decisions

### Colour contrast

The style guide's brand blue (`#33A7F5`) fails WCAG AA for text on white, so a deeper shade is
used wherever contrast matters, and the brand blue is kept for decorative elements and large
areas where it meets the rules. Ratios against white:

| Token    | Hex       | Contrast | Use                                             |
| -------- | --------- | -------- | ----------------------------------------------- |
| blue-500 | `#33A7F5` | 2.6:1    | Decorative only (fails AA text)                 |
| blue-600 | `#2986C4` | 4.0:1    | Large text / graphics only (fails AA normal)    |
| blue-700 | `#1F6493` | 6.4:1    | **`primary`**: text, buttons, links, focus ring |

### Sessions

The API issues one bearer access token (24h, or 30 days with "Remember for 30 days") and no
refresh token or cookie. The token is kept in `sessionStorage` by default (survives reloads,
dies with the tab) and in `localStorage` only when the user opts in to being remembered. Any
401 clears all client state and returns to sign-in. See `CLAUDE.md` for the full trade-off.

### Split rules: two calculations

The API verifies rules against the **expected salary** (the "Planned split" card, from
`GET /split-rules/summary`), but a run splits the **salary-account balance at the start of the
run**: rules execute by priority, a percentage is taken from that base with fractional kobo
rounded down, a rule that no longer fits is skipped whole and later rules still run. The
"If split now" card and the Run Now confirmation reproduce this in `src/lib/split.ts` from
runs recorded on the sandbox (`docs/api-notes.md`), and are labelled as estimates.

### Known limitations

- Split rules cannot be reordered by drag or Up / Down buttons. Each rule's priority is edited
  in the Edit Split Rule modal instead; the API has no atomic multi-rule reorder, so a reorder
  would be several `PATCH` calls that could partially fail.

### Not observed in the sandbox

These behaviours could not be triggered on the sandbox and are handled defensively with mocked
tests only: a split run that stays `processing` while beneficiary transfers settle, 409
`SALARY_ACCOUNT_NOT_ACTIVE` on Run Now, 422 `DESTINATION_NOT_FOUND` on create, the
`linkedRule` shape on a wallet or beneficiary detail while a rule is attached, transactions in
the `pending` / `failed` / `reversed` states and of type `beneficiary_transfer` (no payouts
were triggered), and a statement export hitting the 5,000-row cap.

### Statements and receipts

"Export Statement CSV" downloads `GET /transactions/export` for the active filters through the
authenticated client (a plain link cannot carry the bearer token) and saves it unchanged through a
temporary object URL. Up to 5,000 rows are included; the page says so when the filters match more.
Receipts use the browser's print dialog (save as PDF there) instead of a PDF library.

## Scripts

| Command              | What it does                      |
| -------------------- | --------------------------------- |
| `npm run dev`        | Start the dev server              |
| `npm test`           | Run unit and component tests once |
| `npm run test:watch` | Run tests in watch mode           |
| `npm run lint`       | ESLint (zero warnings allowed)    |
| `npm run typecheck`  | TypeScript project check          |
| `npm run format`     | Prettier write                    |
| `npm run build`      | Typecheck then production build   |
