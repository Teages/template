import { definePlugin } from 'nitro'

/**
 * Exposes Cloudflare's live `env` proxy (from `cloudflare:workers`) on
 * `globalThis.__env__` in workerd runtimes (Miniflare dev and Cloudflare
 * Workers production). This lets `useDrizzle()` and `useAuth()` resolve
 * bindings even inside internal SSR subrequests (`$fetch('/api/...')`) where
 * `req.runtime.cloudflare` is not forwarded onto the synthetic `Request`.
 */
export default definePlugin(async () => {
  if (globalThis.navigator?.userAgent !== 'Cloudflare-Workers')
    return

  const cf = await import('cloudflare:workers')
  Reflect.set(globalThis, '__env__', cf.env)
})
