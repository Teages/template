import { defineEventHandler, HTTPError, readBody } from 'nitro/h3'
import { useDrizzle } from '#server/utils/db'

interface DrizzleProxyQuery {
  sql: string
  params: unknown[]
  method: 'all' | 'get' | 'run'
  rowMode?: 'array' | 'object'
}

/**
 * Drizzle proxy endpoint for the e2e suite (client: test/e2e/utils/db).
 * Only mounted by the e2e global setup via its `nitro.handlers` override —
 * `pnpm dev` and production builds never register this route. Executes raw
 * parameterized queries against the same local Miniflare D1 database the app
 * runs on, so tests can seed and verify database state without touching server
 * code.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody<DrizzleProxyQuery>(event)
  if (typeof body?.sql !== 'string' || !Array.isArray(body.params)) {
    throw HTTPError.status(400)
  }

  const { db } = useDrizzle()
  const statement = db.$client.prepare(body.sql).bind(...body.params)

  switch (body.method) {
    case 'all': {
      // drizzle's sqlite-proxy expects positional arrays in `array` row mode.
      const rows = body.rowMode === 'object'
        ? (await statement.all()).results
        : await statement.raw()
      return { rows }
    }
    case 'get': {
      const rows = body.rowMode === 'object'
        ? await statement.first()
        : (await statement.raw())[0]
      return { rows }
    }
    case 'run': {
      const result = await statement.run()
      return {
        rows: {
          changes: result.meta.changes,
          lastInsertRowid: result.meta.last_row_id,
        },
      }
    }
    default:
      throw HTTPError.status(400)
  }
})
