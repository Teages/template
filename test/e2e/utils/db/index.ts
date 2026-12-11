import { d1Codecs } from 'drizzle-orm/d1'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import * as raw from '../../../../server/database'
import { E2E_BASE_URL } from '../../constants'

const proxyURL = new URL('/_test/db', E2E_BASE_URL)

interface DrizzleProxyRequest {
  sql: string
  params: unknown[]
  method: 'all' | 'get' | 'run'
  rowMode?: 'array' | 'object'
}

async function request<TRows>(query: DrizzleProxyRequest): Promise<TRows> {
  const response = await fetch(proxyURL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(query),
  })

  if (!response.ok) {
    throw new Error(`Drizzle proxy failed: ${response.status} ${response.statusText}`)
  }

  const { rows } = await response.json() as { rows: TRows }
  return rows
}

/**
 * Drizzle client bound to the dev server's local Miniflare D1 database through
 * the e2e-only proxy handler (test/e2e/utils/db/handler.ts, mounted by the
 * global setup) — same schema as the app. Use per-test unique users for
 * isolation.
 */
export function useDrizzle() {
  const { relations, ...schema } = raw

  // The proxy speaks to a D1 database, so its read/write codecs (booleans,
  // timestamps, json) must match that driver.
  const db = drizzle({
    all: async (sql, params, rowMode) => await request({ sql, params, method: 'all', rowMode }),
    get: async (sql, params, rowMode) => await request({ sql, params, method: 'get', rowMode }),
    run: async (sql, params) => await request({ sql, params, method: 'run' }),
  }, { relations, codecs: d1Codecs })

  return { relations, schema, db }
}
