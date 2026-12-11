import { definePlugin } from 'nitro'
import { applyDevMigrations } from './dev-migrate'

let migrated = false

/**
 * Applies pending Drizzle SQL migrations to the local Miniflare D1 database
 * on the `request` hook — before any middleware (including auth) or route runs.
 * Registered only in dev via `hooks['nitro:config']`, so production builds
 * never include or register this plugin.
 *
 * Intentionally avoids sharing an in-flight I/O promise across requests:
 * workerd cancels continuations that await another request's I/O context.
 */
export default definePlugin((nitroApp) => {
  nitroApp.hooks.hook('request', async () => {
    if (migrated)
      return

    try {
      if (await applyDevMigrations())
        migrated = true
    }
    catch (error) {
      console.error('Failed to apply dev D1 migrations:', error)
      throw error
    }
  })
})
