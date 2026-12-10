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
