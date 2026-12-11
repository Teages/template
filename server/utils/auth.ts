import type { D1Database } from '@cloudflare/workers-types'
import type { DrizzleDatabase } from './db'
import process from 'node:process'
import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2'
import { betterAuth } from 'better-auth'
import { testUtils } from 'better-auth/plugins'
import * as schema from '../database/schema'
import { resolveCloudflareEnv, useDrizzle } from './db'
import { hashPassword, verifyPassword } from './password'

type Auth = ReturnType<typeof initAuth>

function readRuntimeEnv(key: string): string | undefined {
  const cfValue = resolveCloudflareEnv()?.[key]
  if (typeof cfValue === 'string' && cfValue.length > 0)
    return cfValue

  const nodeValue = process.env[key]
  return typeof nodeValue === 'string' && nodeValue.length > 0
    ? nodeValue
    : undefined
}

function trustedOrigins(): string[] {
  const configured = readRuntimeEnv('BETTER_AUTH_TRUSTED_ORIGINS')
    ?.split(',')
    .map(origin => origin.trim())
    .filter(Boolean) ?? []

  return [
    'http://localhost:20397',
    ...configured,
  ]
}

export function initAuth(db: DrizzleDatabase, options?: { skipSecretCheck?: boolean }) {
  const isTest = Boolean(import.meta.env.TEST) || process.env.NODE_ENV === 'test' || !!process.env.VITEST
  const secret = readRuntimeEnv('BETTER_AUTH_SECRET')

  if (!options?.skipSecretCheck && !import.meta.dev && !isTest && !secret) {
    throw new Error('BETTER_AUTH_SECRET is required in production.')
  }

  return betterAuth({
    appName: 'TODOs',
    ...(secret
      ? { secret }
      : {}),
    emailAndPassword: {
      enabled: true,
      password: {
        hash: hashPassword,
        verify: verifyPassword,
      },
    },
    advanced: {
      ipAddress: {
        // Cloudflare sets `cf-connecting-ip` at the edge; fall back to x-forwarded-for locally.
        ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'],
      },
    },
    trustedOrigins: trustedOrigins(),
    baseURL: {
      allowedHosts: readRuntimeEnv('BETTER_AUTH_ALLOWED_HOSTS')
        ?.split(',')
        .map(host => host.trim())
        .filter(Boolean) ?? ['localhost', 'localhost:*'],
      fallback: readRuntimeEnv('BETTER_AUTH_URL') ?? 'http://localhost:20397',
    },
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema,
      usePlural: true,
    }),
    plugins: [
      // keep non-mock enticement safe
      ...(import.meta.dev
        ? [
            testUtils(),
          ]
        : []) as [ReturnType<typeof testUtils>],
    ],
  })
}

const authInstances = new WeakMap<D1Database, Auth>()
/**
 * Returns a Better Auth instance bound to the current D1 binding.
 * Keyed by D1 binding via WeakMap to avoid repeated construction while keeping
 * separate bindings (e.g. different Workers environments or test proxies) isolated.
 */
export function useAuth(): Auth {
  const { db } = useDrizzle()
  let instance = authInstances.get(db.$client)
  if (!instance) {
    instance = initAuth(db)
    authInstances.set(db.$client, instance)
  }
  return instance
}
