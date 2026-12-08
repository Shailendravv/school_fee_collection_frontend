# EduLedger frontend

Next.js (App Router) + TypeScript + Tailwind CSS 4 + shadcn/ui. The product specs and design system live in the parent folder (`docs/`, `DESIGN.md`).

## Run locally

Needs Node 22.12 or later, and the backend running (see `backend/README.md`).

```bash
npm install
npm run dev        # http://localhost:3000
```

Open `localhost`, not `127.0.0.1`: the backend only accepts the exact origin in its `CORS_ORIGINS`.

The browser only talks to this app. `/api/v1/*` is forwarded to the backend (`API_ORIGIN`, default `http://127.0.0.1:8000`), which keeps the sign-in cookie first-party. It is read when the app is built, so set it for Production and Preview on Vercel and redeploy after changing it.

## Check

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Use `npm test`, not `npx vitest`: on Windows, a terminal opened as `d:\` instead of `D:\` makes Vitest fail with "failed to find the runner". `scripts/test.mjs` avoids that.

## Browser test

Run it against a **throwaway database**, never your development data: it changes passwords and creates accounts. Each spec file needs its own fresh admin (`npm run test:e2e -- users`, then `-- auth`, then `-- fees`). The `fees` spec also needs a database with no fee setup in it yet. `counter-collection` instead needs sample data (`uv run python -m app.seed_sample`) and the `sample.cashier@example.test` password it prints.

1. Start the backend on that database and the app.
2. Create an account: `uv run python -m app.cli create-admin --email sample.admin@example.test --name "Sample Admin"`.
3. Run:

```bash
npx playwright install chromium   # once
E2E_EMAIL=sample.admin@example.test E2E_TEMP_PASSWORD=<printed password> npm run test:e2e
```

Without those two variables the test is skipped.

## API types

`lib/api/schema.d.ts` is generated from the backend. After the API changes, with the backend running: `npm run api:types`.

## How sign-in works

The access token is kept in memory only. After a reload the app trades the `HttpOnly` refresh cookie for a new one (`lib/api/client.ts`). The cookie works once, so refreshes are shared between callers and locked across tabs.
