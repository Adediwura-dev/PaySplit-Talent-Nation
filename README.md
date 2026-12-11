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

The API issues one bearer access token and no refresh token. The token lives in Redux memory
only, never in localStorage or cookies, so a page reload requires signing in again. Any 401
clears all client state and returns to sign-in.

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
