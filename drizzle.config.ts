import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { defineConfig } from 'drizzle-kit'

function resolveLocalD1Sqlite(): string | undefined {
  const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject'
  if (!existsSync(dir))
    return undefined

  const files = readdirSync(dir)
    .filter(entry => entry.endsWith('.sqlite'))
    .map(entry => ({
      path: join(dir, entry),
      mtimeMs: statSync(join(dir, entry)).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)

  return files[0]?.path
}

const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID
const token = process.env.CLOUDFLARE_D1_API_TOKEN

export default accountId && databaseId && token
  ? defineConfig({
      dialect: 'sqlite',
      driver: 'd1-http',
      schema: './server/database/index.ts',
      out: './server/database/migrations',
      dbCredentials: {
        accountId,
        databaseId,
        token,
      },
    })
  : defineConfig({
      dialect: 'sqlite',
      schema: './server/database/index.ts',
      out: './server/database/migrations',
      dbCredentials: {
        url: resolveLocalD1Sqlite() ?? '',
      },
    })
