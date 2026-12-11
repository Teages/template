import type { D1Database } from '@cloudflare/workers-types'
import type { PlatformProxy } from 'wrangler'
import { resolve } from 'node:path'
import process from 'node:process'
import { drizzle } from 'drizzle-orm/d1'
import { migrate } from 'drizzle-orm/d1/migrator'
import { serverFetch } from 'nitro/app'
import { getPlatformProxy } from 'wrangler'
import { relations } from '#server/database/relations'

interface TestCloudflareState {
  proxy: PlatformProxy<{ DB: D1Database }>
}

const TEST_CF_KEY = Symbol.for('app.test.cloudflare')
const globalWithTestCf = globalThis as Record<PropertyKey, unknown>

async function ensureTestD1(): Promise<void> {
  if (globalWithTestCf[TEST_CF_KEY])
    return

  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    persist: false,
    remoteBindings: false,
  })
  const db = drizzle(proxy.env.DB, { relations })
  await migrate(db, {
    migrationsFolder: resolve(import.meta.dirname, '../../server/database/migrations'),
  })

  Reflect.set(globalThis, '__env__', proxy.env)
  const state: TestCloudflareState = { proxy }
  globalWithTestCf[TEST_CF_KEY] = state

  process.once('beforeExit', () => {
    void proxy.dispose()
  })
}

// eslint-disable-next-line antfu/no-top-level-await
await ensureTestD1()

// warm up the nitro server
try {
  // eslint-disable-next-line antfu/no-top-level-await
  await serverFetch('/api/health', { method: 'HEAD' })
}
finally {
  // ignore
}
