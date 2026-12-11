## Use this template

```bash
npx giget@latest gh:teages/template#fullstack-nuxt5-d1 package-name
```

# Fullstack App (Cloudflare Workers + D1)

Single Nuxt 5 app targeting Cloudflare Workers (`cloudflare-module`) and Cloudflare D1: the Nitro 3 server serves the UI, `/api/graphql`, and `/api/auth/**` from one origin. `pnpm dev` runs inside Nitro's built-in Miniflare (`workerd`) runtime against a local D1 database stored in `.wrangler/state/v3/d1/`, and applies pending SQL migrations automatically on first request.

## Imports

Nuxt auto-imports are disabled ([`nuxt-explicit-imports`](https://github.com/antfu/nuxt-explicit-imports), strict mode): every composable, Nuxt UI component and server helper is imported explicitly, and the build fails on an implicit use. `pnpm exec nuxt-explicit-imports check` reports leftovers, `pnpm exec nuxt-explicit-imports migrate` adds the missing imports.

## Database (Cloudflare D1)

```bash
pnpm db:generate       # create a SQLite migration from schema changes
pnpm db:migrate        # apply migrations (remote D1 when CLOUDFLARE_* vars are set, else local Miniflare D1)
pnpm db:studio         # inspect local Miniflare D1 or remote D1
```

Migrations use a single `__drizzle_migrations` table across dev (`dev-migrate`), Vitest API tests (`drizzle-orm/d1/migrator`), and remote deployments (`drizzle-kit migrate` via `d1-http`).

## Cloudflare Workers Preview & Deploy

1. Create a D1 database and set `database_id` in `wrangler.jsonc`:

```bash
pnpm wrangler d1 create nuxt-app
```

2. Configure secrets:
   - Local preview (`pnpm preview`): add `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` to `.dev.vars`.
   - Production: upload `BETTER_AUTH_SECRET` via `pnpm wrangler secret put BETTER_AUTH_SECRET`, and set `BETTER_AUTH_URL` / `BETTER_AUTH_ALLOWED_HOSTS` / `BETTER_AUTH_TRUSTED_ORIGINS` as Worker variables.

3. Build, migrate, and deploy:

```bash
pnpm build
pnpm preview           # runs `wrangler dev` against the built Worker
pnpm db:migrate        # with CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_D1_DATABASE_ID / CLOUDFLARE_D1_API_TOKEN set
pnpm deploy            # runs `wrangler deploy`
```
