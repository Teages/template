import type { D1Database } from '@cloudflare/workers-types'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import { drizzle } from 'drizzle-orm/d1'
import { useRequest } from 'nitro/context'
import { relations } from '../database/relations'
import * as schema from '../database/schema'

export type DrizzleDatabase = DrizzleD1Database<typeof relations> & {
  $client: D1Database
}

export interface DrizzleContext {
  readonly db: DrizzleDatabase
  readonly schema: typeof schema
  readonly relations: typeof relations
}

const clients = new WeakMap<D1Database, DrizzleDatabase>()

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isD1Database(value: unknown): value is D1Database {
  return isRecord(value)
    && 'prepare' in value
    && typeof value.prepare === 'function'
    && 'batch' in value
    && typeof value.batch === 'function'
}

function readDbFromEnv(env: unknown): D1Database | undefined {
  if (!isRecord(env) || !('DB' in env))
    return undefined
  return isD1Database(env.DB)
    ? env.DB
    : undefined
}

/**
 * Resolves the Cloudflare `env` bindings object from the active Nitro request
 * context (Miniflare dev and Cloudflare Workers production), falling back to
 * `globalThis.__env__` (internal SSR subrequests, non-HTTP Workers entries,
 * and Vitest API tests).
 */
export function resolveCloudflareEnv(): Record<string, unknown> | undefined {
  try {
    const env = useRequest().runtime?.cloudflare?.env
    if (isRecord(env))
      return env
  }
  catch {
    // No active HTTP request context (e.g. direct calls in Vitest API tests).
  }

  const globalEnv: unknown = Reflect.get(globalThis, '__env__')
  return isRecord(globalEnv)
    ? globalEnv
    : undefined
}

export function resolveD1Binding(): D1Database | undefined {
  try {
    const binding = readDbFromEnv(useRequest().runtime?.cloudflare?.env)
    if (binding)
      return binding
  }
  catch {
    // No active HTTP request context (e.g. direct calls in Vitest API tests).
  }

  return readDbFromEnv(Reflect.get(globalThis, '__env__'))
}

export function useDrizzle(d1?: D1Database): DrizzleContext {
  const binding = d1 ?? resolveD1Binding()
  if (!binding)
    throw new Error('Cloudflare D1 binding `DB` is not available.')

  let db = clients.get(binding)
  if (!db) {
    db = drizzle(binding, { relations })
    clients.set(binding, db)
  }

  return { db, schema, relations }
}

export { relations, schema }
